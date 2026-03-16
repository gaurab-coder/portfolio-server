const sanitizeHtml = require('sanitize-html');
const { AboutMe } = require('../models/AboutMe');
const AppError = require('../errors/appError');
const { uploadToCloudinary } = require('../utils/cloudinary');

const getCustomImageUrl = (publicId) =>
  `${process.env.API_BASE_URL}/api/image/${publicId}`;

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
      img: ['src', 'alt', 'width', 'height', 'loading', 'style', 'class'],
      iframe: ['src', 'width', 'height', 'frameborder', 'allowfullscreen', 'class', 'style'],
      code: ['class', 'data-language'],
      pre: ['class', 'data-language'],
      span: ['class', 'style'],
      div: [
        'data-type', 'data-slot', 'data-url', 'data-title', 'data-language',
        'data-chart-type', 'data-chart-data', 'data-callout-type', 'data-code',
        'data-collapsible', 'data-summary', 'data-quote-type', 'data-author',
        'data-role', 'data-status', 'data-label', 'data-source', 'data-variant',
        'data-caption', 'class', 'style'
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
    allowedIframeHostnames: ['www.youtube.com', 'youtube.com', 'player.vimeo.com', 'codepen.io', 'codesandbox.io'],
    allowDataAttributes: true,
  });

const processEmbeddedImages = async (content, embeddedFiles = []) => {
  if (!content || typeof content !== 'string') return content;
  if (embeddedFiles.length === 0) return content;

  let processed = content;

  for (let i = 0; i < embeddedFiles.length; i++) {
    const file = embeddedFiles[i];
    const placeholder = `__IMAGE_PLACEHOLDER_${i}__`;

    try {
      // Upload to folder: about-me-embedded / subfolder about-me
      const result = await uploadToCloudinary(file.buffer, 'about-me-embedded', 'about-me');
      const imageUrl = getCustomImageUrl(result.public_id);

      processed = processed.replace(
        new RegExp(`src="${placeholder}"`, 'g'),
        `src="${imageUrl}"`
      );
    } catch (err) {
      console.error(`Failed to upload embedded image ${i}:`, err);
      // Remove failed image entirely
      processed = processed.replace(
        new RegExp(`<img[^>]*src="${placeholder}"[^>]*>`, 'g'),
        ''
      );
    }
  }

  return processed;
};

// Public: Get About Me content
exports.getPublic = async () => {
  const about = await AboutMe.findOne().lean();
  if (!about) throw new AppError('About Me page not found', 404);
  return about; // { content: "...", _id, createdAt, updatedAt }
};

// Admin: Get current content (with empty fallback)
exports.getForAdmin = async () => {
  const about = await AboutMe.findOne().lean();
  return about ? { content: about.content } : { content: '' };
};

// Admin: Update About Me content
exports.update = async (req) => {
  const { content } = req.body;

  if (!content?.trim() || content === '<p></p>') {
    throw new AppError('Content is required', 400);
  }

  const embeddedFiles = req.files || [];
  const processedContent = await processEmbeddedImages(content, embeddedFiles);
  const sanitizedContent = sanitizeRichText(processedContent);

  const result = await AboutMe.findOneAndUpdate(
    {},
    { content: sanitizedContent },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return result;
};