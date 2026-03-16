const catchAsync = require('../utils/catchAsync');
const ContactService = require('../services/contact.service');

exports.submitContact = catchAsync(async (req, res) => {
  await ContactService.createContact(req.body, req.useragent, req.ip);

  res.status(201).json({
    success: true,
    message: 'Message submitted successfully',
  });
});

exports.getAdminContacts = catchAsync(async (req, res) => {
  const result = await ContactService.getAdminList(req.query);
  res.json(result);
});

exports.getAdminContactById = catchAsync(async (req, res) => {
  const contact = await ContactService.getById(req.params.id);
  res.json(contact);
});

exports.markAsRead = catchAsync(async (req, res) => {
  await ContactService.markAsRead(req.params.id);
  res.json({ success: true, message: 'Message marked as read' });
});

exports.deleteContact = catchAsync(async (req, res) => {
  await ContactService.deleteById(req.params.id);
  res.json({ success: true, message: 'Message deleted successfully' });
});