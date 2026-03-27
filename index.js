require('dotenv').config();
const express        = require('express');
const path           = require('path');
const helmet         = require('helmet');
const cors           = require('cors');
const morgan         = require('morgan');
const compression    = require('compression');
const rateLimit      = require('express-rate-limit');
const mongoSanitize  = require('express-mongo-sanitize');
const swaggerUi      = require('swagger-ui-express');
const swaggerSpec    = require('./src/config/swagger');
const connectDB      = require('./src/config/database');
const logger         = require('./src/utils/logger');

const app = express();

// ── Connect to MongoDB ────────────────────────────────────
connectDB();

// ── Security Middleware (Phase 3) ─────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // disabled so Swagger UI works
}));
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? process.env.FRONTEND_URL : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(mongoSanitize()); // prevent NoSQL injection
app.use(compression());   // gzip responses

// ── Rate Limiting ─────────────────────────────────────────
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
  max:      parseInt(process.env.RATE_LIMIT_MAX)        || 100,
  message:  { error: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 10,                   // stricter for login/register
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});

app.use('/api/', limiter);
app.use('/auth/login',    authLimiter);
app.use('/auth/register', authLimiter);

// ── General Middleware ────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(morgan('dev'));

// ── Swagger API Docs (Phase 5) ────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'PayVault API Docs',
  customCss: '.swagger-ui .topbar { background: #0d0f14; } .swagger-ui .topbar-wrapper img { display: none; }',
}));

// ── Serve Frontend ────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ────────────────────────────────────────────
app.use('/auth',     require('./src/routes/auth'));
app.use('/payments', require('./src/routes/payments'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// ── Frontend fallback ─────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Error Handler ─────────────────────────────────────────
app.use(require('./src/middleware/errorHandler'));

// ── Start Server ──────────────────────────────────────────
const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    logger.info('');
    logger.info('╔══════════════════════════════════════════════╗');
    logger.info('║   💳 PayVault API v2.0 — Started             ║');
    logger.info('║   http://localhost:' + PORT + '                      ║');
    logger.info('║   API Docs: http://localhost:' + PORT + '/api-docs  ║');
    logger.info('╚══════════════════════════════════════════════╝');
  });
}

module.exports = app;
