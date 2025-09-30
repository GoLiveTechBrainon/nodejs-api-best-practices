import { PrismaClient } from '@prisma/client';

import config from './index';
import logger from '../utils/logger';
import { ConnectionStatus, DatabaseHealthCheck } from '../types';

/**
 * Database Connection Management with Prisma ORM
 * Best Practices Demonstrated:
 * - Connection pooling (handled by Prisma)
 * - Proper error handling
 * - Graceful disconnection
 * - Environment-specific configurations
 * - Connection monitoring
 * - Health checks
 */

class DatabaseService {
  private prisma: PrismaClient;
  private isConnected: boolean = false;
  private retryCount: number = 0;
  private readonly maxRetries: number = 5;
  private readonly retryDelay: number = 5000; // 5 seconds

  constructor() {
    const databaseUrl =
      config.server.env === 'test' ? config.database.testUrl : config.database.url;

    this.prisma = new PrismaClient({
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
      log: [
        {
          emit: 'event',
          level: 'query',
        },
        {
          emit: 'event',
          level: 'error',
        },
        {
          emit: 'event',
          level: 'info',
        },
        {
          emit: 'event',
          level: 'warn',
        },
      ],
    });

    this.setupEventListeners();
  }

  /**
   * Connect to PostgreSQL database
   * Best Practice: Implement retry logic and proper error handling
   */
  async connect(): Promise<void> {
    try {
      logger.info(`Connecting to database: ${config.database.url.replace(/:[^:@]*@/, ':****@')}`);

      // Test the connection
      await this.prisma.$connect();

      // Run a simple query to verify connection
      await this.prisma.$queryRaw`SELECT 1`;

      this.isConnected = true;
      this.retryCount = 0;

      logger.info('Database connected successfully');
    } catch (error) {
      logger.error('Database connection failed:', error);

      if (this.retryCount < this.maxRetries) {
        this.retryCount++;
        logger.info(
          `Retrying database connection (${this.retryCount}/${this.maxRetries}) in ${this.retryDelay}ms...`,
        );

        setTimeout(() => {
          this.connect();
        }, this.retryDelay);
      } else {
        logger.error('Max database connection retries reached. Exiting...');
        process.exit(1);
      }
    }
  }

  /**
   * Set up database event listeners
   * Best Practice: Monitor database connection health
   */
  private setupEventListeners(): void {
    // Log database queries in development
    if (config.server.env === 'development') {
      this.prisma.$on('query', e => {
        logger.debug('Database Query', {
          query: e.query,
          params: e.params,
          duration: `${e.duration}ms`,
        });
      });
    }

    this.prisma.$on('error', e => {
      logger.error('Database Error:', e);
      this.isConnected = false;
    });

    this.prisma.$on('info', e => {
      logger.info('Database Info:', e.message);
    });

    this.prisma.$on('warn', e => {
      logger.warn('Database Warning:', e.message);
    });

    // Handle application termination
    process.on('SIGINT', this.gracefulDisconnect.bind(this));
    process.on('SIGTERM', this.gracefulDisconnect.bind(this));
  }

  /**
   * Gracefully disconnect from database
   * Best Practice: Clean up resources on application shutdown
   */
  async gracefulDisconnect(): Promise<void> {
    try {
      await this.prisma.$disconnect();
      logger.info('Database connection closed gracefully');
      process.exit(0);
    } catch (error) {
      logger.error('Error during database disconnection:', error);
      process.exit(1);
    }
  }

  /**
   * Get connection status
   */
  getConnectionStatus(): ConnectionStatus {
    return {
      isConnected: this.isConnected,
    };
  }

  /**
   * Health check for database
   * Best Practice: Implement health checks for monitoring
   */
  async healthCheck(): Promise<DatabaseHealthCheck> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'healthy',
        message: 'Database is responding',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        message: error instanceof Error ? error.message : 'Unknown database error',
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Get Prisma client instance
   */
  getClient(): PrismaClient {
    return this.prisma;
  }

  /**
   * Execute transaction
   * Best Practice: Provide transaction support for complex operations
   */
  async transaction<T>(fn: (prisma: PrismaClient) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(fn);
  }

  /**
   * Execute raw query
   * Best Practice: Support for complex queries when needed
   */
  async executeRaw(query: string, ...values: any[]): Promise<any> {
    return this.prisma.$executeRawUnsafe(query, ...values);
  }

  /**
   * Query raw
   * Best Practice: Support for complex queries when needed
   */
  async queryRaw(query: string, ...values: any[]): Promise<any> {
    return this.prisma.$queryRawUnsafe(query, ...values);
  }
}

// Export singleton instance
const databaseService = new DatabaseService();

export default databaseService;
