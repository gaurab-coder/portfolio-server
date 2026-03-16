const catchAsync = require('../utils/catchAsync');
const BlogService = require('../services/blog.service');

exports.createBlog = catchAsync(async (req, res) => {
  const blog = await BlogService.create(req);
  res.status(201).json({
    message: 'Blog post created successfully',
    blog,
  });
});

exports.updateBlog = catchAsync(async (req, res) => {
  const blog = await BlogService.update(req.params.id, req);
  res.json({
    message: 'Blog post updated successfully',
    blog,
  });
});

exports.getPublishedBlogs = catchAsync(async (req, res) => {
  const result = await BlogService.getPublishedList(req.query, req.user);
  res.json(result);
});

exports.getBlogBySlug = catchAsync(async (req, res) => {
  const blog = await BlogService.getBySlug(req.params.slug, req.user);
  res.json(blog);
});

exports.getAllBlogsAdmin = catchAsync(async (req, res) => {
  const result = await BlogService.getAllAdmin(req.query);
  res.json(result);
});

exports.getBlogAdminById = catchAsync(async (req, res) => {
  const blog = await BlogService.getAdminById(req.params.id);
  res.json(blog);
});

exports.deleteBlog = catchAsync(async (req, res) => {
  await BlogService.delete(req.params.id);
  res.status(204).send();
});