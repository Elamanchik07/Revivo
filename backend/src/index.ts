import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';

import config from './config';
import connectDB from './config/database';
import { logger } from './utils/logger';
import { notFound, errorHandler } from './middleware/error';
import { initializeSocket } from './sockets/chatSocket';
import { setIO } from './utils/socketRegistry';

// Route imports
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import listingRoutes from './routes/listings';
import messageRoutes from './routes/messages';
import paymentRoutes from './routes/payments';
import reviewRoutes from './routes/reviews';
import notificationRoutes from './routes/notifications';
import adminRoutes from './routes/admin';

// ── Initialize Express ──────────────────────
const app = express();
const server = http.createServer(app);

// ── CORS origin helper ──────────────────────
// Supports wildcard '*' from env, or a list of origins
const corsOrigin: string | string[] | true =
  config.cors.origin.length === 1 && config.cors.origin[0] === '*'
    ? '*'
    : config.cors.origin;

// ── Socket.IO ───────────────────────────────
const io = new SocketIOServer(server, {
  cors: {
    origin: corsOrigin === '*' ? true : corsOrigin,
    methods: ['GET', 'POST'],
    credentials: corsOrigin !== '*',
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// ── Security Middleware ─────────────────────
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({
  origin: corsOrigin,
  credentials: corsOrigin !== '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(mongoSanitize());
app.use(compression());

// ── Rate Limiting ───────────────────────────
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: { success: false, error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Auth rate limiter (stricter)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, error: 'Too many auth attempts.' },
});
app.use('/api/v1/auth', authLimiter);

// ── Body Parsing ────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Logging ─────────────────────────────────
if (config.env === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// ── Health Check ────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'REVIVO API is running',
    version: '1.0.0',
    environment: config.env,
    timestamp: new Date().toISOString(),
  });
});

// ── API Routes ──────────────────────────────
const apiPrefix = `/api/${config.apiVersion}`;

app.use(`${apiPrefix}/auth`, authRoutes);
app.use(`${apiPrefix}/users`, userRoutes);
app.use(`${apiPrefix}/listings`, listingRoutes);
app.use(`${apiPrefix}/messages`, messageRoutes);
app.use(`${apiPrefix}/payments`, paymentRoutes);
app.use(`${apiPrefix}/reviews`, reviewRoutes);
app.use(`${apiPrefix}/notifications`, notificationRoutes);
app.use(`${apiPrefix}/admin`, adminRoutes);

// ── Error Handling ──────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Initialize Socket ──────────────────────
setIO(io);
initializeSocket(io);

// ── Start Server ────────────────────────────
const startServer = async (): Promise<void> => {
  try {
    // Connect to MongoDB
    await connectDB();

    server.listen(config.port, () => {
      logger.info('==============================================');
      logger.info('          REVIVO Marketplace API              ');
      logger.info('==============================================');
      logger.info(`  Environment: ${config.env}`);
      logger.info(`  Port:        ${config.port}`);
      logger.info(`  API:         ${apiPrefix}`);
      logger.info(`  Health:      http://localhost:${config.port}/health`);
      logger.info('==============================================');
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export { app, server, io };
