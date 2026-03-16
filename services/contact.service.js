


const sanitizeHtml = require('sanitize-html');
const Contact = require('../models/Contact');
const AppError = require('../errors/appError');
const transporter = require('../config/nodemailer');



const sanitizeUserInput = (input = '') =>
  sanitizeHtml(input.trim(), {
    allowedTags: ['p', 'br', 'strong', 'em', 'u', 'a', 'ul', 'ol', 'li', 'blockquote'],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
  });

const getClientIP = (req) =>
  req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
  req.ip ||
  req.connection?.remoteAddress ||
  null;


//Email Template         


const buildConfirmationEmail = ({ name, message }) => {
  const safeName = sanitizeUserInput(name) || 'there';
  const safeMessage = sanitizeUserInput(message);

  return {
    subject: 'Thanks for reaching out — Gaurab Khadka',
    html: `
      <div style="background-color:#f9fafb;padding:40px 0;">
        <div style="
          max-width:600px;
          margin:0 auto;
          background:#ffffff;
          border-radius:8px;
          padding:32px;
          font-family:Arial,Helvetica,sans-serif;
          color:#111827;
          line-height:1.6;
        ">
          <h2 style="margin-top:0;">Hi ${safeName},</h2>

          <p>
            Thank you for reaching out through my portfolio website.
            I’ve received your message and will review it shortly.
          </p>

          <div style="
            margin:24px 0;
            padding:16px;
            background:#f3f4f6;
            border-left:4px solid #2563eb;
            color:#374151;
          ">
            ${safeMessage}
          </div>

          <p>
            I appreciate you taking the time to connect.
          </p>

          <p style="margin-top:32px;">
            Best regards,<br />
            <strong>Gaurab Khadka</strong><br />
            Frontend Developer<br />
            <a href="https://prakashtimalsina.com.np" style="color:#2563eb;">
              prakashtimalsina.com.np
            </a>
          </p>

          <hr style="margin:32px 0;border:none;border-top:1px solid #e5e7eb;" />

          <p style="font-size:12px;color:#6b7280;">
            This email was sent from my portfolio contact form.
            If you did not submit this message, you can safely ignore it.
          </p>
        </div>
      </div>
    `,
    text: `
Hi ${safeName},

Thank you for reaching out through my portfolio website.
I've received your message and will review it shortly.

Your message:
${safeMessage}

Best regards,
Gaurab Khadka
Developer
https://prakashtimalsina.com.np
    `,
  };
};



exports.createContact = async (body, useragent, ip) => {
  const { name, email, phone, subject, message } = body;

  if (!name || !email || !subject || !message) {
    throw new AppError('All required fields must be provided', 400);
  }

  const contact = await Contact.create({
    name: sanitizeUserInput(name),
    email: email.toLowerCase().trim(),
    phone: phone?.trim() ? sanitizeUserInput(phone) : null,
    subject: sanitizeUserInput(subject),
    message: sanitizeUserInput(message),
    browserInfo: useragent ? `${useragent.browser} on ${useragent.os}` : null,
    ipAddress: getClientIP({ headers: {}, ip }),
    read: false,
  });

  // Fire-and-forget confirmation email 
  const emailContent = buildConfirmationEmail({ name, message });


  // Add connection verification and timeout handling
const sendContactEmail = async () => {
  try {
    await transporter.sendMail({
      to: email,
      from: `"Gaurab Khadka" <${process.env.EMAIL_FROM}>`,
      replyTo: process.env.EMAIL_FROM,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
    });
  } catch (err) {
    console.error('Contact email failed:', err.message);
    
  }
};

// Call it properly
sendContactEmail().catch(() => {}); // Silent catch

  // transporter
  //   .sendMail({
  //     to: email,
  //     from: `"Gaurab Khadka" <${process.env.EMAIL_FROM}>`,
  //     replyTo: process.env.EMAIL_FROM,
  //     subject: emailContent.subject,
  //     html: emailContent.html,
  //     text: emailContent.text,
  //   })
  //   .catch((err) => {
  //     console.error('Contact confirmation email failed:', err.message);
  //   });

  return contact;
};

/*  */
/* Admin Queries                                                              */
/*  */

exports.getAdminList = async ({ search, read, page = 1, limit = 10 }) => {
  const skip = (page - 1) * limit;
  const filter = {};

  if (read !== undefined) {
    filter.read = read === 'true';
  }

  if (search) {
    filter.$or = ['name', 'email', 'subject', 'message'].map((field) => ({
      [field]: { $regex: search, $options: 'i' },
    }));
  }

  const [total, contacts] = await Promise.all([
    Contact.countDocuments(filter),
    Contact.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
  ]);

  return {
    contacts,
    pagination: {
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      limit: Number(limit),
    },
  };
};

exports.getById = async (id) => {
  const contact = await Contact.findById(id).lean();
  if (!contact) throw new AppError('Message not found', 404);
  return contact;
};

exports.markAsRead = async (id) => {
  const contact = await Contact.findById(id);
  if (!contact) throw new AppError('Message not found', 404);
  contact.read = true;
  await contact.save();
};

exports.deleteById = async (id) => {
  const contact = await Contact.findByIdAndDelete(id);
  if (!contact) throw new AppError('Message not found', 404);
};
