const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const swaggerUI = require('swagger-ui-express');

const swaggerSpec = require('./config/swagger.config'); 

const rateLimitMiddleware = require('./middleware/rateLimit');
const errorHandler = require('./middleware/errorHandler');

const app = express();

/**
 * CORS config
 */
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:3000',
  'http://localhost:5000',
  'https://prakashtimalsina.com.np',
 'https://www.prakashtimalsina.com.np',
  'https://ok.prakashtimalsina.com.np',
].filter(Boolean);

const isVercelDomain = (origin) => origin && /\.vercel\.app$/.test(origin);

app.use(cookieParser());

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    },
  })
);



app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || isVercelDomain(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
  })
);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: [
          "'self'",
          ...allowedOrigins,
          'ws://localhost:5000',
          'wss://prakashtimalsina.com.np',
           'https://www.prakashtimalsina.com.np',
          'wss://ok.prakashtimalsina.com.np',
          'wss://*.vercel.app',
        ],
        fontSrc: ["'self'", 'https:', 'data:'],
      },
    },
  })
);

app.use(morgan('combined'));
app.use(rateLimitMiddleware);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

/**
 * Swagger UI
 */
app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerSpec));

/**
 * Routes (consider moving route imports into routes/index.js later)
 */
app.use('/api', require('./routes'));

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.use(errorHandler);

module.exports = app;