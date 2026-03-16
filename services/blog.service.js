
// services/blog.service.js
const sanitizeHtml = require('sanitize-html');
const cloudinary = require('cloudinary').v2;
const { Blog } = require('../models/Blog');
const { Series } = require('../models/Series');
const AppError = require('../errors/appError');
const { uploadToCloudinary } = require('../utils/cloudinary');
const { processEmbeddedImages } = require('../utils/processImages');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const getCustomImageUrl = (publicId) =>
  `${process.env.API_BASE_URL}/api/image/${publicId}`;

// Helper: Replace data-public-id with full src URL when returning content
const injectImageUrlsInContent = (content) => {
  if (!content) return content;

  return content.replace(
    /data-public-id="([^"]+)"/g,
    (match, publicId) => `src="${getCustomImageUrl(publicId)}" data-public-id="${publicId}"`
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

  const calculateReadingTime = (content) => {
  const text = content.replace(/<[^>]*>/g, '');
  const words = text.trim().split(/\s+/).length;
  return Math.ceil(words / 200);
};


const formatThumbnail = (thumbnail) => {
  if (!thumbnail?.public_id) return null;
  return {
    ...thumbnail,
    url: getCustomImageUrl(thumbnail.public_id),
  };
};

const populateSeries = () => [
  {
    path: 'series',
    select: 'title slug description thumbnail category totalParts author publishedAt',
  },
];

// Reusable formatter for blog responses
const formatBlogResponse = (blog) => ({
  ...blog,
  content: blog.content ? injectImageUrlsInContent(blog.content) : blog.content,
  thumbnail: formatThumbnail(blog.thumbnail),
  series: blog.series
    ? {
        ...blog.series,
        thumbnail: formatThumbnail(blog.series.thumbnail),
      }
    : null,
});

//  CREATE 
exports.create = async (req) => {
  const {
    title, slug, summary, content: rawContent, metaDescription, category, tags: tagsRaw,
    author, isPublished, isFeatured, seriesId, seriesPart, thumbnailAlt
  } = req.body;

  if (!title || !rawContent || !category || !author) {
    throw new AppError('Title, content, category, and author are required', 400);
  }

  const embeddedFiles = Array.isArray(req.files?.embeddedImages)
    ? req.files.embeddedImages.map((f, i) => ({
        buffer: f.buffer,
        placeholder: `__UPLOAD_${i}__`,
      }))
    : [];

  let processedContent = await processEmbeddedImages(rawContent, embeddedFiles);
  const cleanContent = sanitizeRichText(processedContent);

  let thumbnail = null;
  const thumbnailFile = req.files?.thumbnail?.[0];
  if (thumbnailFile) {
    const altText = thumbnailAlt || title;
    const uploaded = await uploadToCloudinary(thumbnailFile.buffer, altText, 'blog');
    thumbnail = {
      public_id: uploaded.public_id,
      url: getCustomImageUrl(uploaded.public_id),
      altText,
    };
  }

  const blog = new Blog({
    title: title.trim(),
    slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    summary: summary || '',
    content: cleanContent,
    metaDescription: metaDescription || summary || '',
    thumbnail,
    category,
    tags: tagsRaw ? JSON.parse(tagsRaw) : [],
    author: author.trim(),
    readingTime: calculateReadingTime(cleanContent),
    isPublished: isPublished === 'true',
    isFeatured: isFeatured === 'true',
    publishedAt: isPublished === 'true' ? new Date() : null,
    series: seriesId || null,
    seriesPart: seriesPart ? Number(seriesPart) : null,
  });

  return await blog.save();
};

//  UPDATE 
exports.update = async (id, req) => {
  const blog = await Blog.findById(id);
  if (!blog) throw new AppError('Blog post not found', 404);

  const {
    title, slug, summary, content: rawContent, metaDescription, category, tags: tagsRaw,
    author, isPublished, isFeatured, seriesId, seriesPart, thumbnailAlt
  } = req.body;

  if (title) blog.title = sanitizeHtml(title.trim(), { allowedTags: [], allowedAttributes: {} });
  if (slug) blog.slug = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  if (summary !== undefined) blog.summary = summary;
  if (metaDescription !== undefined) blog.metaDescription = metaDescription;
  if (category) blog.category = category;
  if (tagsRaw) blog.tags = JSON.parse(tagsRaw).map(t => t.trim()).filter(Boolean);
  if (author) blog.author = sanitizeHtml(author.trim(), { allowedTags: [], allowedAttributes: {} });
  if (seriesId !== undefined) blog.series = seriesId || null;
  if (seriesPart !== undefined) blog.seriesPart = seriesPart ? Number(seriesPart) : null;

  if (rawContent !== undefined) {
    const embeddedFiles = Array.isArray(req.files?.embeddedImages)
      ? req.files.embeddedImages.map((f, i) => ({
          buffer: f.buffer,
          placeholder: `__UPLOAD_${i}__`,
        }))
      : [];

    let processedContent = await processEmbeddedImages(rawContent, embeddedFiles);
    blog.content = sanitizeRichText(processedContent);
    blog.readingTime = calculateReadingTime(blog.content);
  }

  const thumbnailFile = req.files?.thumbnail?.[0];
  if (thumbnailFile) {
    if (blog.thumbnail?.public_id) {
      await cloudinary.uploader.destroy(blog.thumbnail.public_id).catch(() => {});
    }
    const altText = thumbnailAlt || blog.title;
    const uploaded = await uploadToCloudinary(thumbnailFile.buffer, altText, 'blog');
    blog.thumbnail = {
      public_id: uploaded.public_id,
      url: getCustomImageUrl(uploaded.public_id),
      altText,
    };
  }

  if (isPublished !== undefined) {
    const willPublish = isPublished === 'true';
    blog.isPublished = willPublish;
    blog.publishedAt = willPublish ? new Date() : null;
  }
  if (isFeatured !== undefined) blog.isFeatured = isFeatured === 'true';

  return await blog.save();
};



//  GET PUBLISHED LIST (Public) 
exports.getPublishedList = async (queryParams) => {
  const { page = 1, limit = 12, category, tag, search, featured, series } = queryParams;

  const query = { isPublished: true };
  if (category) query.category = category;
  if (tag) query.tags = tag;
  if (search) query.$text = { $search: search };
  if (featured === 'true') query.isFeatured = true;

  if (series) {
    if (/^[0-9a-fA-F]{24}$/.test(series)) {
      query.series = series;
    } else {
      const seriesDoc = await Series.findOne({ slug: series, isPublished: true }).select('_id');
      if (!seriesDoc) {
        return {
          blogs: [],
          total: 0,
          page: 1,
          pages: 1,
        };
      }
      query.series = seriesDoc._id;
    }
  }

  let sortOptions = { publishedAt: -1, createdAt: -1 };
  if (series) {
    sortOptions = { seriesPart: 1 }; // Part 1 → 2 → 3...
  }

  const blogs = await Blog.find(query)
    .select('title slug summary thumbnail category tags author readingTime views isFeatured publishedAt createdAt series seriesPart')
    .populate(populateSeries())
    .sort(sortOptions)
    .skip((page - 1) * limit)
    .limit(Number(limit))
    .lean();

  const total = await Blog.countDocuments(query);

  const formatted = blogs.map(formatBlogResponse);

  return {
    blogs: formatted,
    total,
    page: Number(page),
    pages: Math.ceil(total / limit) || 1,
  };
};

//  GET SINGLE BLOG BY SLUG (Public - with view count) 
exports.getBySlug = async (slug) => {
  const blog = await Blog.findOne({ slug, isPublished: true })
    .populate(populateSeries())
    .lean();

  if (!blog) throw new AppError('Blog post not found', 404);

  // Increment views
  await Blog.findByIdAndUpdate(blog._id, { $inc: { views: 1 } });

  return formatBlogResponse(blog);
};

//  GET ALL BLOGS FOR ADMIN (includes drafts) 
exports.getAllAdmin = async (queryParams) => {
  const { page = 1, limit = 12, category, tag, search } = queryParams;

  const query = {};
  if (category) query.category = category;
  if (tag) query.tags = tag;
  if (search) query.$text = { $search: search };

  const blogs = await Blog.find(query)
    .populate(populateSeries())
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit))
    .lean();

  const total = await Blog.countDocuments(query);

  const formatted = blogs.map(formatBlogResponse);

  return {
    blogs: formatted,
    total,
    page: Number(page),
    pages: Math.ceil(total / limit) || 1,
  };
};

//  GET SINGLE BLOG FOR ADMIN BY ID (includes drafts) 
exports.getAdminById = async (id) => {
  const blog = await Blog.findById(id).populate(populateSeries()).lean();
  if (!blog) throw new AppError('Blog post not found', 404);

  return formatBlogResponse(blog);
};


exports.delete = async (id) => {
  const blog = await Blog.findById(id);
  if (!blog) throw new AppError('Blog post not found', 404);

  if (blog.thumbnail?.public_id) {
    await cloudinary.uploader.destroy(blog.thumbnail.public_id).catch(() => {});
  }

  await Blog.findByIdAndDelete(id);
};