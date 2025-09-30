import { PrismaClient, AuditAction, RelationChangeType } from '@prisma/client';
import { Request } from 'express';

import database from '@/config/database';
import logger from '@/utils/logger';

/**
 * Comprehensive Audit Service
 * Handles tracking of data changes including relations
 * 
 * Features:
 * - Tracks before/after states
 * - Handles nested relations
 * - Records user context
 * - Supports complex operations
 */

interface AuditContext {
  userId?: string;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
}

interface AuditableChange {
  tableName: string;
  recordId: string;
  action: AuditAction;
  oldValues?: any;
  newValues?: any;
  changedFields?: string[];
  relatedChanges?: RelatedChange[];
}

interface RelatedChange {
  relationName: string;
  relatedTable: string;
  relatedRecordId: string;
  changeType: RelationChangeType;
  oldValues?: any;
  newValues?: any;
}

class AuditService {
  private prisma: PrismaClient;
  private auditableModels: Set<string>;

  constructor() {
    this.prisma = database.getClient();
    // Configure which models should be audited
    this.auditableModels = new Set(['User', 'Post', 'RefreshToken']);
  }

  /**
   * Create audit context from Express request
   */
  createContextFromRequest(req: Request): AuditContext {
    return {
      userId: req.user?.id,
      sessionId: req.sessionID,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent'],
      requestId: req.requestId,
    };
  }

  /**
   * Main audit logging method
   */
  async logChange(change: AuditableChange, context: AuditContext): Promise<void> {
    try {
      // Skip if model is not auditable
      if (!this.auditableModels.has(change.tableName)) {
        return;
      }

      const auditLog = await this.prisma.auditLog.create({
        data: {
          userId: context.userId,
          sessionId: context.sessionId,
          action: change.action,
          tableName: change.tableName.toLowerCase(),
          recordId: change.recordId,
          oldValues: change.oldValues ? JSON.parse(JSON.stringify(change.oldValues)) : null,
          newValues: change.newValues ? JSON.parse(JSON.stringify(change.newValues)) : null,
          changedFields: change.changedFields || [],
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
          requestId: context.requestId,
          relatedChanges: {
            create: change.relatedChanges?.map(rc => ({
              relationName: rc.relationName,
              relatedTable: rc.relatedTable.toLowerCase(),
              relatedRecordId: rc.relatedRecordId,
              changeType: rc.changeType,
              oldValues: rc.oldValues ? JSON.parse(JSON.stringify(rc.oldValues)) : null,
              newValues: rc.newValues ? JSON.parse(JSON.stringify(rc.newValues)) : null,
            })) || [],
          },
        },
      });

      logger.info('Audit log created', {
        auditLogId: auditLog.id,
        action: change.action,
        tableName: change.tableName,
        recordId: change.recordId,
        userId: context.userId,
      });
    } catch (error) {
      logger.error('Failed to create audit log', { error, change, context });
      // Don't throw error to avoid breaking the main operation
    }
  }

  /**
   * Track CREATE operations
   */
  async trackCreate(
    tableName: string,
    recordId: string,
    newValues: any,
    context: AuditContext,
    relatedChanges?: RelatedChange[]
  ): Promise<void> {
    await this.logChange(
      {
        tableName,
        recordId,
        action: AuditAction.CREATE,
        newValues,
        relatedChanges,
      },
      context
    );
  }

  /**
   * Track UPDATE operations with before/after comparison
   */
  async trackUpdate(
    tableName: string,
    recordId: string,
    oldValues: any,
    newValues: any,
    context: AuditContext,
    relatedChanges?: RelatedChange[]
  ): Promise<void> {
    const changedFields = this.getChangedFields(oldValues, newValues);

    if (changedFields.length === 0 && (!relatedChanges || relatedChanges.length === 0)) {
      return; // No changes to track
    }

    await this.logChange(
      {
        tableName,
        recordId,
        action: AuditAction.UPDATE,
        oldValues,
        newValues,
        changedFields,
        relatedChanges,
      },
      context
    );
  }

  /**
   * Track DELETE operations
   */
  async trackDelete(
    tableName: string,
    recordId: string,
    oldValues: any,
    context: AuditContext,
    relatedChanges?: RelatedChange[]
  ): Promise<void> {
    await this.logChange(
      {
        tableName,
        recordId,
        action: AuditAction.DELETE,
        oldValues,
        relatedChanges,
      },
      context
    );
  }

  /**
   * Get changed fields between old and new values
   */
  private getChangedFields(oldValues: any, newValues: any): string[] {
    const changedFields: string[] = [];
    const allKeys = new Set([...Object.keys(oldValues || {}), ...Object.keys(newValues || {})]);

    for (const key of allKeys) {
      if (this.isFieldChanged(oldValues?.[key], newValues?.[key])) {
        changedFields.push(key);
      }
    }

    return changedFields;
  }

  /**
   * Check if a field value has changed
   */
  private isFieldChanged(oldValue: any, newValue: any): boolean {
    // Handle null/undefined
    if (oldValue === null || oldValue === undefined) {
      return newValue !== null && newValue !== undefined;
    }
    if (newValue === null || newValue === undefined) {
      return oldValue !== null && oldValue !== undefined;
    }

    // Handle dates
    if (oldValue instanceof Date && newValue instanceof Date) {
      return oldValue.getTime() !== newValue.getTime();
    }

    // Handle objects/arrays
    if (typeof oldValue === 'object' && typeof newValue === 'object') {
      return JSON.stringify(oldValue) !== JSON.stringify(newValue);
    }

    // Handle primitives
    return oldValue !== newValue;
  }

  /**
   * Get audit history for a specific record
   */
  async getAuditHistory(
    tableName: string,
    recordId: string,
    options: {
      limit?: number;
      offset?: number;
      includeRelated?: boolean;
    } = {}
  ) {
    return this.prisma.auditLog.findMany({
      where: {
        tableName: tableName.toLowerCase(),
        recordId,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        relatedChanges: options.includeRelated ? true : false,
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: options.limit || 50,
      skip: options.offset || 0,
    });
  }

  /**
   * Get audit history for a user
   */
  async getUserAuditHistory(
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      tableName?: string;
      action?: AuditAction;
    } = {}
  ) {
    return this.prisma.auditLog.findMany({
      where: {
        userId,
        ...(options.tableName && { tableName: options.tableName.toLowerCase() }),
        ...(options.action && { action: options.action }),
      },
      include: {
        relatedChanges: true,
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: options.limit || 50,
      skip: options.offset || 0,
    });
  }

  /**
   * Search audit logs
   */
  async searchAuditLogs(filters: {
    userId?: string;
    tableName?: string;
    action?: AuditAction;
    recordId?: string;
    dateFrom?: Date;
    dateTo?: Date;
    limit?: number;
    offset?: number;
  }) {
    return this.prisma.auditLog.findMany({
      where: {
        ...(filters.userId && { userId: filters.userId }),
        ...(filters.tableName && { tableName: filters.tableName.toLowerCase() }),
        ...(filters.action && { action: filters.action }),
        ...(filters.recordId && { recordId: filters.recordId }),
        ...(filters.dateFrom || filters.dateTo
          ? {
              timestamp: {
                ...(filters.dateFrom && { gte: filters.dateFrom }),
                ...(filters.dateTo && { lte: filters.dateTo }),
              },
            }
          : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        relatedChanges: true,
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: filters.limit || 50,
      skip: filters.offset || 0,
    });
  }
}

export default new AuditService();
