// config/swagger.js
const { NotificationSchema } = require('../models/Notification');
const { mongooseToOpenApi } = require('../utils/mongooseToOpenApi');

const notificationsDocs = require('../docs/notifications.docs');

const aboutMeDocs = require('../docs/aboutMe.docs');
const { AboutMeSchema } = require('../models/AboutMe');



const profileDocs = require('../docs/profile.docs');
const { ProfileSchema } = require('../models/Profile');

const blogDocs = require('../docs/blog.docs');  
const { BlogSchema } = require('../models/Blog');  

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Samachar API Documentation',
    version: '1.0.0',
    description: 'API documentation for Samachar - News portal',
  },
  servers: [
    { url: 'http://localhost:5000', description: 'Local Server' },
    { url: 'https://aawas.onrender.com', description: 'Production Server' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Notification: mongooseToOpenApi(NotificationSchema, {
        exclude: ['__v'],
      }),
      AboutMe: mongooseToOpenApi(AboutMeSchema, { 
        exclude: ['__v'],
      }),
     
      Profile: mongooseToOpenApi(ProfileSchema, {
        exclude: ['__v'],
      }),
      Blog: mongooseToOpenApi(BlogSchema, {  
        exclude: ['__v'],
      }),
    }, 
  },
};

const swaggerSpec = {
  ...swaggerDefinition,
  paths: {
    ...notificationsDocs,
    ...aboutMeDocs,
  
    ...profileDocs,
    ...blogDocs,  
  },
};

module.exports = swaggerSpec;