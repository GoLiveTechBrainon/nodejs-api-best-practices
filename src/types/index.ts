import { Request } from 'express';
import { JwtPayload } from 'jsonwebtoken';

export interface DatabaseConfig {
  url: string;
  testUrl?: string;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
  refreshSecret: string;
  refreshExpiresIn: string;
}

export interface SecurityConfig {
  bcryptSaltRounds: number;
  maxLoginAttempts: number;
  lockTime: number;
}

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export interface CorsConfig {
  origin: string[];
  credentials: boolean;
}

export interface LoggingConfig {
  level: string;
  file: string;
}

export interface AppConfig {
  server: {
    port: number;
    host: string;
    env: string;
  };
  database: DatabaseConfig;
  jwt: JwtConfig;
  api: {
    version: string;
    prefix: string;
  };
  security: SecurityConfig;
  rateLimit: RateLimitConfig;
  cors: CorsConfig;
  logging: LoggingConfig;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload & {
    id: string;
    username: string;
    email: string;
    role: string;
  };
  requestId?: string;
  logger?: any;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: Array<{
    field?: string;
    message: string;
  }>;
  requestId?: string;
  timestamp?: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface UserPreferences {
  theme: 'LIGHT' | 'DARK';
  language: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
}

export type UserRole = 'USER' | 'ADMIN' | 'MODERATOR';
export type Permission = 'READ' | 'WRITE' | 'DELETE' | 'MANAGE_USERS' | 'MANAGE_ROLES';

export interface DatabaseHealthCheck {
  status: 'healthy' | 'unhealthy';
  message: string;
  timestamp: string;
}

export interface ConnectionStatus {
  isConnected: boolean;
  host?: string;
  port?: number;
  name?: string;
}

// Extend Express Request type globally
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload & {
        id: string;
        username: string;
        email: string;
        role: string;
      };
      requestId?: string;
      logger?: any;
    }
  }
}
