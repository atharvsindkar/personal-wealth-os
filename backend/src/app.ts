import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env.js';
import apiRouter from './routes/index.js';
import { errorHandler } from './middleware/error.middleware.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';

export const app = express();

// Security HTTP headers
app.use(
  helmet({
    contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false,
    crossOriginEmbedderPolicy: false,
  })
);

// CORS configuration supporting credentials (cookies)
app.use(
  cors({
    origin: [env.CORS_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Body parsing with safe size limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Cookie parser for secure HTTP-only sessions
app.use(cookieParser(env.COOKIE_SECRET));

// Request logging (skip during automated test runs)
if (env.NODE_ENV !== 'test') {
  app.use(morgan('short'));
}

// API rate limiting
app.use('/api/v1', apiRateLimiter);

// Mount API v1 router
app.use('/api/v1', apiRouter);

// Central error handling
app.use(errorHandler);

export default app;
