import winston from 'winston';
import * as path from 'path';
import { Request, Response, NextFunction } from 'express';

import config from '../config';

/**
 * Logging Configuration
 * Best Practices Demonstrated:
 * - Structured logging
 * - Multiple log levels
 * - Different transports (file, console)
 * - Log rotation
 * - Environment-specific configurations
 * - Request correlation IDs
 */

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss',
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

// Define console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'HH:mm:ss',
  }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let log = `${timestamp} [${level}]: ${message}`;

    // Add metadata if present
    if (Object.keys(meta).length > 0) {
      log += ` ${JSON.stringify(meta, null, 2)}`;
    }

    return log;
  })
);

// Create transports array
const transports = [];

// Console transport (always active in development)
if (config.server.env === 'development') {
  transports.push(
    new winston.transports.Console({
      format: consoleFormat,
      level: 'debug',
    })
  );
} else {
  transports.push(
    new winston.transports.Console({
      format: logFormat,
      level: config.logging.level,
    })
  );
}

// File transport for persistent logging
transports.push(
  new winston.transports.File({
    filename: path.join(process.cwd(), 'logs/error.log'),
    level: 'error',
    format: logFormat,
    maxsize: 10485760, // 10MB
    maxFiles: 5,
    tailable: true,
  }),
  new winston.transports.File({
    filename: path.join(process.cwd(), 'logs/combined.log'),
    format: logFormat,
    maxsize: 10485760, // 10MB
    maxFiles: 5,
    tailable: true,
  })
);

// Create the logger
const logger = winston.createLogger({
  level: config.logging.level,
  format: logFormat,
  defaultMeta: {
    service: 'api-best-practices',
    environment: config.server.env,
  },
  transports,
  // Don't exit on handled exceptions
  exitOnError: false,
});

/**
 * Add request correlation ID to logs
 * Best Practice: Track requests across microservices
 */
const addRequestId = (req: Request, res: Response, next: NextFunction): void => {
  const requestId = (req.headers['x-request-id'] as string) || 
    (req.headers['x-correlation-id'] as string) || 
    generateRequestId();

  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  // Create child logger with request ID
  req.logger = logger.child({ requestId });

  next();
};

/**
 * Generate unique request ID
 */
function generateRequestId() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

/**
 * Enhanced logging methods with metadata support
 */
const enhancedLogger = {
  error: (message, meta = {}) => {
    logger.error(message, meta);
  },

  warn: (message, meta = {}) => {
    logger.warn(message, meta);
  },

  info: (message, meta = {}) => {
    logger.info(message, meta);
  },

  debug: (message, meta = {}) => {
    logger.debug(message, meta);
  },

  // HTTP request logging
  http: (req, res, responseTime) => {
    const logData = {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      userAgent: req.headers['user-agent'],
      ip: req.ip || req.connection.remoteAddress,
      requestId: req.requestId,
    };

    if (res.statusCode >= 400) {
      logger.error('HTTP Request Error', logData);
    } else {
      logger.info('HTTP Request', logData);
    }
  },

  // Database operation logging
  database: (operation, collection, query = {}, responseTime) => {
    logger.info('Database Operation', {
      operation,
      collection,
      query: JSON.stringify(query),
      responseTime: responseTime ? `${responseTime}ms` : undefined,
    });
  },

  // Authentication logging
  auth: (event, userId, details = {}) => {
    logger.info('Authentication Event', {
      event,
      userId,
      timestamp: new Date().toISOString(),
      ...details,
    });
  },

  // Performance logging
  performance: (operation, duration, metadata = {}) => {
    const level = duration > 1000 ? 'warn' : 'info';
    logger[level]('Performance Metric', {
      operation,
      duration: `${duration}ms`,
      ...metadata,
    });
  },

  // Security logging
  security: (event, severity = 'info', details = {}) => {
    logger[severity]('Security Event', {
      event,
      severity,
      timestamp: new Date().toISOString(),
      ...details,
    });
  },

  // Business logic logging
  business: (event, details = {}) => {
    logger.info('Business Event', {
      event,
      timestamp: new Date().toISOString(),
      ...details,
    });
  },
};

// Add original winston methods
Object.setPrototypeOf(enhancedLogger, logger);

// Export enhanced logger
export default {
  ...enhancedLogger,
  addRequestId,
};
