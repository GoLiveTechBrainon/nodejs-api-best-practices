import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import 'express-async-errors';

import database from './config/database';
import logger from './utils/logger';
import config from './config';

/**
 * Express Application Setup
 * Best Practices Demonstrated:
 * - Robust security defaults with Helmet
 * - Enable cross-origin resource sharing (CORS)
 * - Request logging
 * - Response compression
 * - Rate limiting for protection against brute force attacks
 */

const app = express();

// Security: Add security-related headers to responses
app.use(helmet());

// Enable CORS
app.use(cors(config.cors));

// Logger: Use morgan to log HTTP requests in a concise format
app.use(morgan('dev', {
  stream: {
    write: (message) => logger.http(message.trim())
  }
}));

// Compress responses
app.use(compression());

// Rate Limiting
const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs, // e.g., 15 minutes
  max: config.rateLimit.maxRequests, // max requests per window
  message: 'Too many requests, please try again later.'
});
app.use(config.api.prefix, apiLimiter);

// Middleware: Add JSON parsing to request handling
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request ID Middleware
app.use(logger.addRequestId);

// Connect to Database
async function startServer() {
  try {
    await database.connect();

    // Start the HTTP server with a defined port
    app.listen(config.server.port, config.server.host, () => {
      logger.info(`Server is running at http://${config.server.host}:${config.server.port}${config.api.prefix}`);
    });

  } catch (error) {
    logger.error('Failed to connect to database and start server:', error);
  }
}

// Handle errors
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error('Uncaught Express Error:', err);
  res.status(500).json({
    success: false,
    message: 'An internal server error occurred, please try again later.',
  });
});

// Export app for testing
export default app;

// Start the server
startServer();

