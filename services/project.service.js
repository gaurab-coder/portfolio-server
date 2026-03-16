

const sanitizeHtml = require('sanitize-html');
const cloudinary = require('cloudinary').v2;
const { Project } = require('../models/Project');
const AppError = require('../errors/appError');
const { uploadToCloudinary } = require('../utils/cloudinary');
const { processEmbeddedImages } = require('../utils/processImages'); 

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const getImageUrl = (publicId) => `${process.env.API_BASE_URL}/api/image/${publicId}`;

// Inject full src URLs into embedded images for frontend rendering
const injectImageUrlsInContent = (content) => {
  if (!content) return content;

  return content.replace(
    /data-public-id="([^"]+)"/g,
    (match, publicId) => `src="${getImageUrl(publicId)}" data-public-id="${publicId}"`
  );
};
const sanitizeRichText = (html = '') =>
  sanitizeHtml(html, {
    allowedTags: [
      'p', 'br', 'strong', 'em', 'u', 's', 'del', 'mark',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'a', 'img', 'blockquote',
      'code', 'pre', 'span',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'div', 'iframe', 'figure', 'figcaption',
      'hr', 'sup', 'sub'
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel', 'class', 'style'],
      img: ['src', 'alt', 'width', 'height', 'loading', 'style', 'class', 'data-public-id'],
      iframe: ['src', 'width', 'height', 'frameborder', 'allowfullscreen', 'class', 'style'],
      code: ['class', 'data-language'],
      pre: ['class', 'data-language'],
      span: [
        'class', 'style',
        
        'data-type', 'data-latex', 'data-reader'
      ],
      div: [
        'data-type', 'data-slot', 'data-url', 'data-title', 'data-language',
        'data-chart-type', 'data-chart-data', 'data-callout-type', 'data-code',
        'data-collapsible', 'data-summary', 'data-quote-type', 'data-author',
        'data-role', 'data-status', 'data-label', 'data-source', 'data-variant',
        'data-caption', 'class', 'style',
        
        'data-latex', 'data-reader'
      ],
      table: ['class', 'style', 'border-collapse', 'border-spacing', 'width'],
      thead: ['class', 'style'],
      tbody: ['class', 'style'],
      tr: ['class', 'style'],
      th: ['class', 'style', 'colspan', 'rowspan'],
      td: ['class', 'style', 'colspan', 'rowspan'],
      '*': ['class', 'style', 'id'],
    },
    allowedStyles: {
      '*': {
        'text-align': [/^left$/, /^right$/, /^center$/, /^justify$/],
        'margin': [/^\d+(\.\d+)?(px|em|rem|%)$/, /^0$/],
        'padding': [/^\d+(\.\d+)?(px|em|rem|%)$/],
        'width': [/^\d+(\.\d+)?(px|%|em|rem)$/],
        'height': [/^\d+(\.\d+)?(px|%|em|rem|auto)$/],
        'color': [/^#[0-9a-f]{3,6}$/i, /^rgb\(/, /^rgba\(/],
        'background-color': [/^#[0-9a-f]{3,6}$/i, /^rgb\(/, /^rgba\(/],
        'border': [/.*/],
        'border-radius': [/^\d+(\.\d+)?(px|em|rem|%)$/],
        'font-size': [/^\d+(\.\d+)?(px|em|rem|%)$/],
        'font-weight': [/^\d{3}$/, /^bold$/, /^normal$/],
        'display': [/^block$/, /^inline$/, /^inline-block$/, /^flex$/],
        'border-collapse': [/^collapse$/, /^separate$/],
        'border-spacing': [/^\d+(\.\d+)?(px|em|rem)$/],
      },
    },
    allowedSchemes: ['http', 'https', 'data'], 
    allowedIframeHostnames: ['www.youtube.com', 'youtube.com', 'player.vimeo.com', 'codepen.io', 'codesandbox.io'],
    allowDataAttributes: true,
  });


// Format thumbnail
const formatThumbnail = (thumbnail) => {
  if (!thumbnail) return null;
  return getImageUrl(thumbnail);
};

// Unified response formatter
const formatProjectResponse = (project) => ({
  ...project,
  description: project.description ? injectImageUrlsInContent(project.description) : project.description,
  thumbnail: formatThumbnail(project.thumbnail),
});

//  SERVICE METHODS 

exports.create = async (userId, req) => {
  const {
    title,
    description: rawDescription,
    liveUrl,
    repoUrl,
    technologies,
    featured,
    order,
    isPublished,
  } = req.body;

  if (!title || !rawDescription) {
    throw new AppError('Title and description are required', 400);
  }

  // Process embedded images (Base64 + uploaded files) in rich text
  const embeddedFiles = Array.isArray(req.files?.embeddedImages)
    ? req.files.embeddedImages.map((f, i) => ({
        buffer: f.buffer,
        placeholder: `__UPLOAD_${i}__`,
      }))
    : [];

  const processedDescription = await processEmbeddedImages(rawDescription, embeddedFiles);
  const sanitizedDescription = sanitizeRichText(processedDescription);

  // Handle thumbnail separately (simple public_id string)
  let thumbnail = null;
  const thumbnailFile = req.files?.thumbnail?.[0];
  if (thumbnailFile) {
    const folder = 'projects';
    const publicIdPrefix = title.trim().replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
    const result = await uploadToCloudinary(thumbnailFile.buffer, `${publicIdPrefix}-thumbnail`, folder);
    thumbnail = result.public_id;
  }

  const project = new Project({
    userId,
    title: sanitizeHtml(title.trim(), { allowedTags: [], allowedAttributes: {} }),
    description: sanitizedDescription,
    thumbnail,
    liveUrl: liveUrl?.trim() || null,
    repoUrl: repoUrl?.trim() || null,
    technologies: technologies ? JSON.parse(technologies) : [],
    featured: featured === 'true',
    order: parseInt(order) || 0,
    isPublished: isPublished === 'true',
  });

  const saved = await project.save();
  return formatProjectResponse(saved.toObject());
};

exports.update = async (id, userId, req) => {
  const project = await Project.findById(id);
  if (!project) throw new AppError('Project not found', 404);

  const {
    title,
    description: rawDescription,
    liveUrl,
    repoUrl,
    technologies,
    featured,
    order,
    isPublished,
    removeThumbnail,
  } = req.body;

  if (title !== undefined) {
    project.title = sanitizeHtml(title.trim(), { allowedTags: [], allowedAttributes: {} });
  }
  if (liveUrl !== undefined) project.liveUrl = liveUrl?.trim() || null;
  if (repoUrl !== undefined) project.repoUrl = repoUrl?.trim() || null;
  if (technologies !== undefined) project.technologies = JSON.parse(technologies);
  if (featured !== undefined) project.featured = featured === 'true';
  if (order !== undefined) project.order = parseInt(order) || 0;
  if (isPublished !== undefined) project.isPublished = isPublished === 'true';

  // Update description with embedded images
  if (rawDescription !== undefined) {
    const embeddedFiles = Array.isArray(req.files?.embeddedImages)
      ? req.files.embeddedImages.map((f, i) => ({
          buffer: f.buffer,
          placeholder: `__UPLOAD_${i}__`,
        }))
      : [];

    const processed = await processEmbeddedImages(rawDescription, embeddedFiles);
    project.description = sanitizeRichText(processed);
  }

  // Handle thumbnail (replace or remove)
  const thumbnailFile = req.files?.thumbnail?.[0];
  if (thumbnailFile) {
    if (project.thumbnail) {
      await cloudinary.uploader.destroy(project.thumbnail).catch(() => {});
    }
    const publicIdPrefix = project.title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
    const result = await uploadToCloudinary(thumbnailFile.buffer, `${publicIdPrefix}-thumbnail`, 'projects');
    project.thumbnail = result.public_id;
  } else if (removeThumbnail === 'true') {
    if (project.thumbnail) {
      await cloudinary.uploader.destroy(project.thumbnail).catch(() => {});
    }
    project.thumbnail = null;
  }

  const updated = await project.save();
  return formatProjectResponse(updated.toObject());
};

exports.delete = async (id, userId) => {
  const project = await Project.findById(id);
  if (!project) throw new AppError('Project not found', 404);

  if (project.thumbnail) {
    await cloudinary.uploader.destroy(project.thumbnail).catch(() => {});
  }

  await project.deleteOne();
};

exports.getPublished = async () => {
  const projects = await Project.find({ isPublished: true })
    .select('title slug description thumbnail liveUrl repoUrl technologies featured order')
    .sort({ order: 1, createdAt: -1 })
    .lean();

  return projects.map(formatProjectResponse);
};

exports.getBySlug = async (slug) => {
  const project = await Project.findOne({ slug, isPublished: true }).lean();
  if (!project) throw new AppError('Project not found', 404);

  return formatProjectResponse(project);
};

exports.getAllAdmin = async () => {
  const projects = await Project.find()
    .sort({ order: 1, updatedAt: -1 })
    .lean();

  return projects.map(formatProjectResponse);
};

exports.searchAdmin = async (query) => {
  const { q = '', page = 1, limit = 10 } = query;
  const skip = (Number(page) - 1) * Number(limit);

  const searchRegex = new RegExp(q.trim(), 'i');

  const [total, projects] = await Promise.all([
    Project.countDocuments({
      $or: [
        { title: searchRegex },
        { description: { $regex: searchRegex } },
        { technologies: { $in: [searchRegex] } },
      ],
    }),
    Project.find({
      $or: [
        { title: searchRegex },
        { description: { $regex: searchRegex } },
        { technologies: { $in: [searchRegex] } },
      ],
    })
      .select('title slug description thumbnail technologies featured order isPublished updatedAt')
      .sort({ order: 1, updatedAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
  ]);

  return {
    items: projects.map(formatProjectResponse),
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)) || 1,
  };
};

exports.getByIdAdmin = async (id) => {
  const project = await Project.findById(id).lean();
  if (!project) throw new AppError('Project not found', 404);

  return formatProjectResponse(project);
};