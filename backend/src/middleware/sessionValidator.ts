import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "./auth";
import { db, isDbConnected } from "../db/db";
import { sessions } from "../db/schema";
import { eq } from "drizzle-orm";
import { inMemoryDb } from "../services/InMemoryStore";

export interface SessionRequest extends AuthenticatedRequest {
  session?: {
    id: string;
    userId: string;
    currentQuestionId: string | null;
    currentQuestionIndex: number;
    attemptedCount: number;
    completed: boolean;
    metadata: Record<string, any>;
    createdAt: Date;
    updatedAt: Date;
  };
}

export async function sessionValidator(
  req: SessionRequest,
  res: Response,
  next: NextFunction
) {
  // Extract sessionId from parameter, body, or query
  const sessionId =
    req.params.sessionId ||
    req.body.sessionId ||
    (req.query.sessionId as string);

  if (!sessionId) {
    return res.status(400).json({ error: "sessionId is required for this operation." });
  }

  let sessionData: any = null;

  if (isDbConnected && db) {
    try {
      const results = await db
        .select()
        .from(sessions)
        .where(eq(sessions.id, sessionId))
        .limit(1);

      if (results && results.length > 0) {
        sessionData = results[0];
      }
    } catch (err: any) {
      console.error("Session lookup DB query failed, falling back to memory:", err.message);
    }
  }

  // Fallback to InMemory check
  if (!sessionData) {
    sessionData = inMemoryDb.sessions.find((s) => s.id === sessionId);
  }

  if (!sessionData) {
    return res.status(404).json({ error: "Session not found." });
  }

  // Verify ownership (allow recruiters and admins to bypass)
  if (req.user && sessionData.userId !== req.user.id && req.user.role !== "recruiter" && req.user.role !== "admin") {
    return res.status(403).json({ error: "Access denied. You do not own this session." });
  }

  // If attempting to write data, block completed sessions
  const isWriteRoute =
    req.path.endsWith("/end") ||
    req.path.endsWith("/response") ||
    req.path.endsWith("/next") ||
    req.path.includes("/proctor/event");

  if (isWriteRoute && sessionData.completed) {
    return res.status(400).json({ error: "Cannot modify state. This assessment session has already ended." });
  }

  req.session = sessionData;
  next();
}
