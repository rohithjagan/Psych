import { Request, Response, NextFunction } from "express";
import { db, isDbConnected } from "../db/db";
import { auditLogs } from "../db/schema";
import { AuthenticatedRequest } from "./auth";

// Temporary in-memory log list for fallback mode
export const inMemoryAuditLogs: any[] = [];

/**
 * Audit Logger helper to persist critical actions
 */
export async function logAuditEvent(
  userId: string | null,
  action: string,
  targetTable?: string,
  details?: Record<string, any>,
  ipAddress?: string
) {
  const logEntry = {
    userId,
    action,
    targetTable: targetTable || null,
    details: details || {},
    ipAddress: ipAddress || "127.0.0.1",
    timestamp: new Date(),
  };

  console.log(`[AUDIT LOG] ${action} | User: ${userId} | Details:`, JSON.stringify(details));

  if (isDbConnected && db) {
    try {
      await db.insert(auditLogs).values(logEntry);
    } catch (err: any) {
      console.error("Failed to write audit log to DB:", err.message);
      inMemoryAuditLogs.push(logEntry);
    }
  } else {
    inMemoryAuditLogs.push(logEntry);
  }
}

/**
 * Express Request Logger Middleware
 */
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const { method, url } = req;
  const ip = req.ip || req.socket.remoteAddress || "unknown";

  res.on("finish", () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    console.log(`[API] ${method} ${url} ${statusCode} - ${duration}ms - IP: ${ip}`);
  });

  next();
}
