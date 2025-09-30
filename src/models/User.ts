import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Prisma, User } from '@prisma/client';

import config from '@/config';
import database from '@/config/database';
import logger from '@/utils/logger';
import { AuthTokens, LoginCredentials, RegisterData, UserRole, Permission } from '@/types';

/**
 * User Model
 * Best Practices Demonstrated:
 * - Password hashing with bcrypt
 * - JWT token management
 * - Account lockout
 * - Role-based access control (RBAC)
 * - Data validation and sanitization
 */

class UserModel {
  /**
   * Register a new user
   */
  async register({ username, email, password, firstName, lastName }: RegisterData): Promise<User> {
    // Hash password
    const hashedPassword = await bcrypt.hash(password, config.security.bcryptSaltRounds);

    try {
      const newUser = await database.getClient().user.create({
        data: {
          username,
          email,
          password: hashedPassword,
          firstName,
          lastName,
        },
      });

      logger.info('User registered successfully', { userId: newUser.id, email: newUser.email });

      return newUser;
    } catch (error) {
      logger.error('Error registering user', { error, email });
      throw error;
    }
  }

  /**
   * Authenticate user with credentials
   */
  async authenticate({ username, password }: LoginCredentials): Promise<User | null> {
    try {
      const user = await database.getClient().user.findUnique({ where: { username } });

      if (!user || !(await bcrypt.compare(password, user.password))) {
        return null;
      }

      if (user.lockUntil && user.lockUntil > new Date()) {
        throw new Error('Account is currently locked. Please try again later.');
      }

      // Clear login attempts and lock
      await this.clearLoginAttempts(user.id);

      // Return authenticated user
      return user;
    } catch (error) {
      logger.error('Error authenticating user', { error, username });
      throw error;
    }
  }

  /**
   * Generate authentication tokens
   */
  generateAuthTokens(userId: string, role: UserRole): AuthTokens {
    const jwtPayload = { id: userId, role }; // Include additional payload here as needed

    const accessToken = jwt.sign(jwtPayload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });

    const refreshToken = jwt.sign(jwtPayload, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpiresIn,
    });

    return { accessToken, refreshToken };
  }

  /**
   * Update user login attempts and lock if necessary
   */
  async handleFailedLogin(userId: string): Promise<void> {
    try {
      const user = await database.getClient().user.findUnique({ where: { id: userId } });
      if (!user) return;

      let { loginAttempts, lockUntil } = user;

      if (lockUntil && lockUntil <= new Date()) {
        // If lock expired, reset attempts
        loginAttempts = 1;
        lockUntil = null;
      } else {
        loginAttempts++;
      }

      if (loginAttempts >= config.security.maxLoginAttempts) {
        const lockDuration = config.security.lockTime * 60 * 60 * 1000; // Convert hours to milliseconds
        lockUntil = new Date(Date.now() + lockDuration);
      }

      await database.getClient().user.update({
        where: { id: userId },
        data: { loginAttempts, lockUntil },
      });

      logger.warn('User failed login attempt', { userId, loginAttempts });
    } catch (error) {
      logger.error('Error handling failed login', { error, userId });
      throw error;
    }
  }

  /**
   * Clear user login attempts
   */
  async clearLoginAttempts(userId: string): Promise<void> {
    try {
      await database.getClient().user.update({
        where: { id: userId },
        data: { loginAttempts: 0, lockUntil: null },
      });
    } catch (error) {
      logger.error('Error clearing login attempts', { error, userId });
      throw error;
    }
  }

  /**
   * Find user by id
   */
  async findById(userId: string): Promise<User | null> {
    return await database.getClient().user.findUnique({
      where: { id: userId },
    });
  }

  /**
   * Get user with role verification
   */
  async hasPermission(userId: string, requiredPermission: Permission): Promise<boolean> {
    const user = await this.findById(userId);
    if (!user) return false;

    return user.permissions.includes(requiredPermission);
  }
}

export default new UserModel();

