import { db, isDbConnected } from "../db/db";
import { proctorEvents } from "../db/schema";
import { inMemoryDb } from "./InMemoryStore";
import { ValidityEngine } from "../engines/ValidityEngine";
import { ProctorEventType } from "../types";
import { v4 as uuidv4 } from "uuid";

export interface ProctorEventInput {
  sessionId: string;
  event: ProctorEventType;
  timestamp: string; // ISO string
  metadata?: Record<string, any>;
}

export class ProctorService {
  private static sanitizeMetadata(meta?: Record<string, any>): Record<string, any> {
    if (!meta) return {};
    const clean: Record<string, any> = {};
    for (const [key, value] of Object.entries(meta)) {
      const keyLower = key.toLowerCase();
      if (
        keyLower.includes("frame") ||
        keyLower.includes("image") ||
        keyLower.includes("embedding") ||
        keyLower.includes("video") ||
        keyLower.includes("audio") ||
        keyLower.includes("biometric")
      ) {
        continue;
      }
      if (typeof value === "string") {
        if (value.startsWith("data:") || value.length > 500) {
          continue;
        }
      }
      clean[key] = value;
    }
    return clean;
  }

  /**
   * Logs a proctor event and triggers a validity score update
   */
  static async logProctorEvent(payload: ProctorEventInput): Promise<any> {
    const { sessionId, event, timestamp, metadata } = payload;
    console.log(`[PROCTOR SERVICE] Logged event: ${event} for session: ${sessionId}`);

    const record = {
      id: uuidv4(),
      sessionId,
      event,
      timestamp: new Date(timestamp),
      metadata: this.sanitizeMetadata(metadata),
    };

    // 1. Persist the log entry (text/category metrics only, NO biometric data)
    if (isDbConnected && db) {
      try {
        await db.insert(proctorEvents).values(record);
      } catch (err: any) {
        console.error("DB insert proctor event failed, fallback to memory:", err.message);
        inMemoryDb.proctorEvents.push(record);
      }
    } else {
      inMemoryDb.proctorEvents.push(record);
    }

    // 2. Recalculate Validity Index to incorporate the new proctor event
    const validityResult = await ValidityEngine.updateValidityIndex(sessionId);

    return {
      success: true,
      event: record.event,
      validityIndex: validityResult.validityIndex,
      validityLevel: validityResult.level,
    };
  }

  /**
   * Retrieves all proctor events logged for a specific session
   */
  static async getSessionEvents(sessionId: string): Promise<any[]> {
    if (isDbConnected && db) {
      try {
        return await db
          .select()
          .from(proctorEvents)
          .where(eq(proctorEvents.sessionId, sessionId));
      } catch {
        // fallback
      }
    }
    return inMemoryDb.proctorEvents.filter((p) => p.sessionId === sessionId);
  }
}

// Simple eq helper function since we dynamically imported eq previously
import { eq } from "drizzle-orm";
