/**
 * @desc Configures and exports a Nodemailer transporter
 * @usage Used to send emails throughout the application
 * @requires EMAIL_SERVICE, EMAIL_USER, EMAIL_PASS environment variables
 */
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'Gmail', 
  auth: {
    user: process.env.EMAIL_USER, 
    pass: process.env.EMAIL_PASS, 
  },
});

module.exports = transporter;
