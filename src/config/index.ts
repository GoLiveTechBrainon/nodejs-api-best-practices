import * as dotenv from 'dotenv';

import { AppConfig } from '../types';

// Load environment variables
dotenv.config();

/**
 * Application Configuration
 * Centralized configuration management with environment-specific settings
 * Best Practice: Keep all configuration in one place with proper validation
 */
const config: AppConfig = {
  // Server Configuration
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    host: process.env.HOST || 'localhost',
    env: process.env.NODE_ENV || 'development',
  },

  // Database Configuration
  database: {
    url: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/api_best_practices',
    testUrl: process.env.DATABASE_URL_TEST || 'postgresql://user:password@localhost:5432/api_best_practices_test',
  },

  // JWT Configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'fallback-secret-key-change-this',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  // API Configuration
  api: {
    version: process.env.API_VERSION || 'v1',
    prefix: process.env.API_PREFIX || '/api',
  },

  // Security Configuration
  security: {
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10),
    maxLoginAttempts: parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5', 10),
    lockTime: parseInt(process.env.LOCK_TIME || '2', 10), // hours
  },

  // Rate Limiting Configuration
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },

  // CORS Configuration
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
    credentials: true,
  },

  // Logging Configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || 'logs/app.log',
  },
};

/**
 * Configuration Validation
 * Best Practice: Validate critical configuration on startup
 */
const validateConfig = (): void => {
  const requiredEnvVars: string[] = [];

  // Check for required environment variables based on environment
  if (config.server.env === 'production') {
    requiredEnvVars.push('JWT_SECRET', 'JWT_REFRESH_SECRET', 'DATABASE_URL');
  }

  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }

  // Validate JWT secrets are strong enough in production
  if (config.server.env === 'production') {
    if (config.jwt.secret.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters long in production');
    }
    if (config.jwt.refreshSecret.length < 32) {
      throw new Error('JWT_REFRESH_SECRET must be at least 32 characters long in production');
    }
  }

  // Validate database URL format
  if (!config.database.url.startsWith('postgresql://')) {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection string');
  }
};

// Validate configuration on module load
validateConfig();

export default config;

