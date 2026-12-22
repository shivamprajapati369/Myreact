require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { testDbConnection } = require('./config/db');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Required behind Render/cloud reverse proxies so rate limiting gets the real client IP.
app.set('trust proxy', 1);

const normalizeOrigin = (value) => value.trim().replace(/\/+$/, '');

const allowedOrigins = (
  process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      return callback(new Error(`Origin not allowed by CORS policy: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Root route for quick uptime/browser checks on Render
app.get('/', (req, res) => {
  res.status(200).json({
    service: 'Meridian ERM API',
    status: 'running',
    health: '/api/health',
  });
});

// Health & MySQL/TiDB connectivity check
app.get('/api/health', async (req, res) => {
  try {
    await testDbConnection();
    res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      message: err.message,
    });
  }
});

// Auth routes
app.use('/api/auth', authRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error('[Meridian ERM API Error]', err.message);

  if (
    err.code === 'ECONNREFUSED' ||
    err.code === 'ER_ACCESS_DENIED_ERROR' ||
    err.code === 'ER_BAD_DB_ERROR' ||
    err.code === 'HANDSHAKE_SSL_ERROR'
  ) {
    return res.status(503).json({
      message: 'Database connection failed. Verify DB credentials and DB_SSL settings.',
    });
  }

  return res.status(err.statusCode || 500).json({
    message: err.message || 'An unexpected server error occurred.',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Meridian ERM API server running on port ${PORT}`);
});
