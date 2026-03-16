// services/skill.service.js
const { Skill } = require('../models/Skill');
const AppError = require('../errors/appError');
const notifyAdmin = require('../utils/notifyAdmin');

const validCategories = ['frontend', 'backend', 'tools', 'languages', 'other'];

/** 
 * Create skill (admin only)
 */
exports.create = async (userId, data) => {
  const { name, proficiency, category, icon, order } = data;

  if (!name?.trim()) throw new AppError('Skill name is required', 400);

  if (proficiency !== undefined && (proficiency < 0 || proficiency > 100))
    throw new AppError('Proficiency must be between 0 and 100', 400);

  if (category && !validCategories.includes(category))
    throw new AppError('Invalid category', 400);

  const skill = new Skill({
    userId, 
    name: name.trim(),
    proficiency: proficiency ?? 80,
    category: category || 'other',
    icon: icon?.trim() || '',
    order: order ?? 0,
  });

  const saved = await skill.save();
  await notifyAdmin(userId, 'create', 'Skill', saved.name);
  return saved;
};

/**
 * Update skill (no ownership check)
 */
exports.update = async (id, data) => {
  const skill = await Skill.findById(id);
  if (!skill) throw new AppError('Skill not found', 404);

  const { name, proficiency, category, icon, order } = data;

  if (proficiency !== undefined && (proficiency < 0 || proficiency > 100))
    throw new AppError('Proficiency must be between 0 and 100', 400);

  if (category && !validCategories.includes(category))
    throw new AppError('Invalid category', 400);

  if (name !== undefined) skill.name = name.trim();
  if (proficiency !== undefined) skill.proficiency = proficiency;
  if (category !== undefined) skill.category = category;
  if (icon !== undefined) skill.icon = icon.trim();
  if (order !== undefined) skill.order = Number(order);

  const updated = await skill.save();
  return updated;
};

/**
 * Delete skill (no ownership check)
 */
exports.remove = async (id) => {
  const skill = await Skill.findById(id);
  if (!skill) throw new AppError('Skill not found', 404);

  await skill.deleteOne();
};

/**
 * Public: all skills
 */
exports.getAllPublic = async () => {
  return Skill.find()
    .select('name proficiency category icon order')
    .sort({ order: 1, name: 1 })
    .lean();
};

/**
 * Public: by category
 */
exports.getByCategory = async (category) => {
  if (!validCategories.includes(category))
    throw new AppError('Invalid category', 400);

  return Skill.find({ category })
    .select('name proficiency category icon order')
    .sort({ order: 1, name: 1 })
    .lean();
};

/**
 * Public: by id
 */
exports.getById = async (id) => {
  const skill = await Skill.findById(id)
    .select('name proficiency category icon order')
    .lean();

  if (!skill) throw new AppError('Skill not found', 404);
  return skill;
};

/**
 * Admin: all skills (no user filter)
 */
exports.getAllAdmin = async () => {
  return Skill.find()
    .sort({ order: 1, name: 1 })
    .lean();
};

/**
 * Admin: search skills
 */
exports.searchAdmin = async ({ q = '', page = 1, limit = 20 }) => {
  const skip = (Number(page) - 1) * Number(limit);
  const regex = new RegExp(q.trim(), 'i');

  const filter = {
    $or: [{ name: regex }, { category: regex }],
  };

  const [total, items] = await Promise.all([
    Skill.countDocuments(filter),
    Skill.find(filter)
      .select('name proficiency category icon order updatedAt')
      .sort({ order: 1, name: 1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
  ]);

  return {
    items,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
  };
};

/**
 * Admin: get skill by id
 */
exports.getByIdAdmin = async (id) => {
  const skill = await Skill.findById(id).lean();
  if (!skill) throw new AppError('Skill not found', 404);
  return skill;
};
