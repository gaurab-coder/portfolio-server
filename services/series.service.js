// services/series.service.js

const { Series } = require('../models/Series');
const AppError = require('../errors/appError');
const { uploadToCloudinary } = require('../utils/cloudinary');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * SAME as in blog.service.js
 */
const getCustomImageUrl = (publicId) =>
  `${process.env.API_BASE_URL}/api/image/${publicId}`;

/**
 * SAME as in blog.service.js — format on response if needed
 * (We keep it for consistency and future safety)
 */
const formatThumbnail = (thumbnail) => {
  if (!thumbnail?.public_id) return null;
  return {
    ...thumbnail,
    url: getCustomImageUrl(thumbnail.public_id),
  };
};

exports.create = async (req) => {
  const { title, description, category, author, totalParts, thumbnailAlt, isPublished } = req.body;

  if (!title || !category || !author) {
    throw new AppError('Title, category, and author are required', 400);
  }

  let thumbnail = null;
  const thumbnailFile = req.files?.thumbnail?.[0];

  if (thumbnailFile) {
    const altText = thumbnailAlt || title;
    const uploaded = await uploadToCloudinary(thumbnailFile.buffer, altText, 'series');

    thumbnail = {
      public_id: uploaded.public_id,
      url: getCustomImageUrl(uploaded.public_id), // ← EXACTLY like blogs: save proxy URL
      altText,
    };
  }

  const series = new Series({
    title: title.trim(),
    slug: title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, ''),
    description: description || '',
    category,
    author: author.trim(),
    totalParts: totalParts ? Number(totalParts) : null,
    thumbnail,
    isPublished: isPublished === 'true',
    publishedAt: isPublished === 'true' ? new Date() : null,
  });

  return await series.save();
};

exports.update = async (id, req) => {
  const series = await Series.findById(id);
  if (!series) throw new AppError('Series not found', 404);

  const { title, description, category, author, totalParts, thumbnailAlt, isPublished } = req.body;

  if (title !== undefined) {
    series.title = title.trim();
    series.slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  if (description !== undefined) series.description = description || '';
  if (category) series.category = category;
  if (author) series.author = author.trim();
  if (totalParts !== undefined) series.totalParts = totalParts ? Number(totalParts) : null;

  const thumbnailFile = req.files?.thumbnail?.[0];
  if (thumbnailFile) {
    // Delete old image if exists
    if (series.thumbnail?.public_id) {
      await cloudinary.uploader.destroy(series.thumbnail.public_id).catch(() => {});
    }

    const altText = thumbnailAlt || series.title;
    const uploaded = await uploadToCloudinary(thumbnailFile.buffer, altText, 'series');

    series.thumbnail = {
      public_id: uploaded.public_id,
      url: getCustomImageUrl(uploaded.public_id), // ← Save proxy URL directly
      altText,
    };
  }

  if (isPublished !== undefined) {
    const willPublish = isPublished === 'true';
    series.isPublished = willPublish;
    series.publishedAt = willPublish ? new Date() : null;
  }

  return await series.save();
};

// === RESPONSE METHODS — KEEP formatThumbnail for consistency ===

exports.getPublishedList = async (queryParams) => {
  const { page = 1, limit = 12, category, search } = queryParams;

  const query = { isPublished: true };
  if (category) query.category = category;
  if (search) query.$text = { $search: search };

  const seriesList = await Series.find(query)
    .select('title slug description thumbnail category author totalParts publishedAt')
    .sort({ publishedAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit))
    .lean();

  const total = await Series.countDocuments(query);

  const formatted = seriesList.map((s) => ({
    ...s,
    thumbnail: formatThumbnail(s.thumbnail), // Ensures consistency even if DB has wrong URL
  }));

  return {
    series: formatted,
    total,
    page: Number(page),
    pages: Math.ceil(total / limit) || 1,
  };
};

exports.getBySlug = async (slug) => {
  const series = await Series.findOne({ slug, isPublished: true }).lean();
  if (!series) throw new AppError('Series not found', 404);

  return {
    ...series,
    thumbnail: formatThumbnail(series.thumbnail),
  };
};

exports.getAllAdmin = async (queryParams) => {
  const { page = 1, limit = 12, category, search } = queryParams;

  const query = {};
  if (category) query.category = category;
  if (search) query.$text = { $search: search };

  const seriesList = await Series.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit))
    .lean();

  const total = await Series.countDocuments(query);

  const formatted = seriesList.map((s) => ({
    ...s,
    thumbnail: formatThumbnail(s.thumbnail),
  }));

  return {
    series: formatted,
    total,
    page: Number(page),
    pages: Math.ceil(total / limit) || 1,
  };
};
 
exports.getAdminById = async (id) => {
  const series = await Series.findById(id).lean();
  if (!series) throw new AppError('Series not found', 404);

  return {
    ...series,
    thumbnail: formatThumbnail(series.thumbnail),
  };
};

exports.delete = async (id) => {
  const series = await Series.findById(id);
  if (!series) throw new AppError('Series not found', 404);

  if (series.thumbnail?.public_id) {
    await cloudinary.uploader.destroy(series.thumbnail.public_id).catch(() => {});
  }

  await Series.findByIdAndDelete(id);
};