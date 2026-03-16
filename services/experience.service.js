// // services/experience.service.js
// const { Experience } = require('../models/Experience');
// const AppError = require('../errors/appError');
// const notifyAdmin = require('../utils/notifyAdmin');

// /**
//  * Create experience (admin only)
//  */
// exports.create = async (userId, data) => {
//   const experience = new Experience({
//     ...data,
//     userId, 
//   });

//   const saved = await experience.save();
//   await notifyAdmin(userId, 'create', 'Experience', saved.title);
//   return saved;
// };

// /**
//  * Update experience (NO ownership check)
//  */
// exports.update = async (id, data) => {
//   const experience = await Experience.findById(id);
//   if (!experience) throw new AppError('Experience not found', 404);

//   Object.assign(experience, data);

//   const updated = await experience.save();
//   return updated;
// };

// /**
//  * Delete experience (NO ownership check)
//  */
// exports.remove = async (id) => {
//   const experience = await Experience.findById(id);
//   if (!experience) throw new AppError('Experience not found', 404);

//   await experience.deleteOne();
// };
 
// /**
//  * Public: all experiences 
//  */
// exports.getAllPublic = async () => {
//   return Experience.find()
//     .sort({ order: 1, startDate: -1 }) 
//     .lean();
// };

// /**
//  * Public: get by id
//  */
// exports.getById = async (id) => {
//   const experience = await Experience.findById(id).lean();
//   if (!experience) throw new AppError('Experience not found', 404);
//   return experience;
// };

// /**
//  * Admin: all experiences (no user filter)
//  */
// exports.getAllAdmin = async () => {
//   return Experience.find()
//     .sort({ order: 1, startDate: -1 })
//     .lean();
// };

// /**
//  * Admin: search experiences
//  */
// exports.searchAdmin = async ({ q = '', page = 1, limit = 10 }) => {
//   const skip = (Number(page) - 1) * Number(limit);
//   const regex = new RegExp(q.trim(), 'i');

//   const filter = {
//     $or: [
//       { title: regex },
//       { company: regex },
//       { description: regex },
//     ],
//   };

//   const [total, items] = await Promise.all([
//     Experience.countDocuments(filter),
//     Experience.find(filter)
//       .select(
//         'title company location type current startDate endDate description order updatedAt'
//       )
//       .sort({ order: 1, startDate: -1 })
//       .skip(skip)
//       .limit(Number(limit))
//       .lean(),
//   ]);

//   return {
//     items,
//     total,
//     page: Number(page),
//     pages: Math.ceil(total / Number(limit)),
//   };
// };

// /**
//  * Admin: get experience by id
//  */
// exports.getByIdAdmin = async (id) => {
//   const experience = await Experience.findById(id).lean();
//   if (!experience) throw new AppError('Experience not found', 404);
//   return experience;
// };





// services/experience.service.js

const { Experience } = require('../models/Experience');
const AppError = require('../errors/appError');
const notifyAdmin = require('../utils/notifyAdmin');
const sanitizeHtml = require('sanitize-html');

// Reusable sanitization config (same as your blog, but slightly simplified if desired)
// You can also extract this to a shared utils file
const sanitizeRichText = (html = '') =>
  sanitizeHtml(html, {
    allowedTags: [
      'p', 'br', 'strong', 'em', 'u', 's', 'del', 'mark',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'a', 'blockquote',
      'code', 'pre', 'span',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'div', 'hr', 'sup', 'sub'
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      table: ['border', 'cellpadding', 'cellspacing'],
      '*': ['style', 'class'],
    },
    allowedStyles: {
      '*': {
        'text-align': [/^left$/, /^right$/, /^center$/, /^justify$/],
        'color': [/^#(0-9a-f]{3}){1,2}$/i, /^rgb\(/, /^rgba\(/],
        'background-color': [/^#(0-9a-f]{3}){1,2}$/i, /^rgb\(/, /^rgba\(/],
        'font-weight': [/^bold$/, /^\d{3,}$/],
      },
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedIframeHostnames: [], // no iframes in experience descriptions
  });

/**
 * Create experience (admin only)
 */
exports.create = async (userId, data) => {
  const {
    title,
    company,
    location,
    type,
    current,
    startDate,
    endDate,
    description,
    order,
  } = data;

  if (!title || !company || !description) {
    throw new AppError('Title, company, and description are required', 400);
  }

  const experience = new Experience({
    title: title.trim(),
    company: company.trim(),
    location: location?.trim() || '',
    type: type || 'full-time',
    current: current || false,
    startDate: startDate ? new Date(startDate) : null,
    endDate: endDate ? new Date(endDate) : null,
    description: sanitizeRichText(description),
    order: order !== undefined ? Number(order) : null,
    userId,
  });

  const saved = await experience.save();
  await notifyAdmin(userId, 'create', 'Experience', saved.title);
  return saved;
};

/**
 * Update experience
 */
exports.update = async (id, data) => {
  const experience = await Experience.findById(id);
  if (!experience) throw new AppError('Experience not found', 404);

  const {
    title,
    company,
    location,
    type,
    current,
    startDate,
    endDate,
    description,
    order,
  } = data;

  if (title !== undefined) experience.title = title.trim();
  if (company !== undefined) experience.company = company.trim();
  if (location !== undefined) experience.location = location?.trim() || '';
  if (type !== undefined) experience.type = type;
  if (current !== undefined) experience.current = !!current;
  if (startDate !== undefined) experience.startDate = startDate ? new Date(startDate) : null;
  if (endDate !== undefined) experience.endDate = endDate ? new Date(endDate) : null;
  if (order !== undefined) experience.order = order !== null ? Number(order) : null;

  if (description !== undefined) {
    experience.description = sanitizeRichText(description);
  }

  return await experience.save();
};

/**
 * Delete experience
 */
exports.remove = async (id) => {
  const experience = await Experience.findById(id);
  if (!experience) throw new AppError('Experience not found', 404);

  await experience.deleteOne();
};

/**
 * Public: Get all experiences (sorted)
 */
exports.getAllPublic = async () => {
  return await Experience.find()
    .sort({ order: 1, startDate: -1 })
    .lean();
};

/**
 * Public: Get by ID
 */
exports.getById = async (id) => {
  const experience = await Experience.findById(id).lean();
  if (!experience) throw new AppError('Experience not found', 404);
  return experience;
};

/**
 * Admin: Get all experiences
 */
exports.getAllAdmin = async () => {
  return await Experience.find()
    .sort({ order: 1, startDate: -1 })
    .lean();
};

/**
 * Admin: Search experiences with pagination
 */
exports.searchAdmin = async ({ q = '', page = 1, limit = 10 }) => {
  const skip = (Number(page) - 1) * Number(limit);
  const regex = new RegExp(q.trim(), 'i');

  const filter = q
    ? {
        $or: [
          { title: regex },
          { company: regex },
          { description: { $regex: regex.source, $options: 'i' } },
        ],
      }
    : {};

  const [total, items] = await Promise.all([
    Experience.countDocuments(filter),
    Experience.find(filter)
      .select('title company location type current startDate endDate order updatedAt')
      .sort({ order: 1, startDate: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
  ]);

  return {
    items,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)) || 1,
  };
};

/**
 * Admin: Get experience by ID (full details)
 */
exports.getByIdAdmin = async (id) => {
  const experience = await Experience.findById(id).lean();
  if (!experience) throw new AppError('Experience not found', 404);
  return experience;
};