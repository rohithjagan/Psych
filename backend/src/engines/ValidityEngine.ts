import { db, isDbConnected } from "../db/db";
import { responses, contradictions, proctorEvents, validityScores } from "../db/schema";
import { eq, and } from "drizzle-orm";
import { inMemoryDb } from "../services/InMemoryStore";
import { v4 as uuidv4 } from "uuid";
import { ValidityLevel } from "../types";

export class ValidityEngine {
  /**
   * Recalculates and stores the Validity Index for a session
   */
  static async updateValidityIndex(sessionId: string, tx?: any): Promise<{ validityIndex: number; level: ValidityLevel }> {
    console.log(`[VALIDITY ENGINE] Recalculating index for session: ${sessionId}`);

    // 1. Gather all inputs
    const userResponses = await this.getResponses(sessionId, tx);
    const userContradictions = await this.getContradictions(sessionId, tx);
    const userProctors = await this.getProctorEvents(sessionId, tx);

    // 2. Compute Deductions
    let deductions = 0.0;

    // A. Contradictions Deduction: 0.15 per contradiction, cap at 0.45
    const contradictionDeduction = Math.min(0.45, userContradictions.length * 0.15);
    deductions += contradictionDeduction;

    // B. Speed/Rapid Responses: 0.1 per question answered in < 3 seconds, cap at 0.30
    const rapidResponsesCount = userResponses.filter((r: any) => r.timeTaken < 3000).length;
    const speedDeduction = Math.min(0.3, rapidResponsesCount * 0.1);
    deductions += speedDeduction;

    // C. Proctor Events Deduction:
    // TAB_SWITCH / WINDOW_BLUR: 0.05 each, cap at 0.15
    const tabSwitchCount = userProctors.filter((p: any) => p.event === "TAB_SWITCH" || p.event === "WINDOW_BLUR").length;
    const tabDeduction = Math.min(0.15, tabSwitchCount * 0.05);
    
    // PHONE_DETECTED / BOOK_DETECTED: 0.1 each, cap at 0.20
    const equipmentDetectCount = userProctors.filter((p: any) => p.event === "PHONE_DETECTED" || p.event === "BOOK_DETECTED").length;
    const equipmentDeduction = Math.min(0.2, equipmentDetectCount * 0.1);

    // LOOK_AWAY / NO_FACE / MULTI_FACE: 0.05 each, cap at 0.15
    const gazeCount = userProctors.filter((p: any) => p.event === "LOOK_AWAY" || p.event === "NO_FACE" || p.event === "MULTI_FACE").length;
    const gazeDeduction = Math.min(0.15, gazeCount * 0.05);

    deductions += (tabDeduction + equipmentDeduction + gazeDeduction);

    // D. Option Repetition pattern check: check if the user chose the exact same letter for the last 5 questions in a row
    let isRepetitive = false;
    if (userResponses.length >= 5) {
      // Sort responses by createdAt
      const sorted = [...userResponses].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      const lastFive = sorted.slice(-5);
      const firstOption = lastFive[0].selectedOption;
      isRepetitive = lastFive.every((r: any) => r.selectedOption === firstOption);
    }
    const patternDeduction = isRepetitive ? 0.2 : 0.0;
    deductions += patternDeduction;

    // 3. Final Validity Calculation
    const validityIndex = Math.max(0.0, Math.min(1.0, 1.0 - deductions));

    // 4. Map to Level
    let level: ValidityLevel = "High";
    if (validityIndex < 0.50) {
      level = "Low";
    } else if (validityIndex <= 0.75) {
      level = "Moderate";
    }

    console.log(
      `[VALIDITY ENGINE] Result: ${validityIndex.toFixed(2)} | Level: ${level} | Deductions details: Contradictions: ${contradictionDeduction}, Rapid: ${speedDeduction}, Proctor: ${tabDeduction + equipmentDeduction + gazeDeduction}, Pattern: ${patternDeduction}`
    );

    // 5. Persist record
    await this.saveValidityScore(sessionId, validityIndex, level, {
      contradictionCount: userContradictions.length,
      proctorAlertCount: userProctors.length,
      timingFlagsCount: rapidResponsesCount,
    }, tx);

    return { validityIndex, level };
  }

  private static async getResponses(sessionId: string, tx?: any) {
    const client = tx || db;
    if (isDbConnected && client) {
      try {
        const results = await client.select().from(responses).where(eq(responses.sessionId, sessionId));
        return results.map((r: any) => ({
          ...r,
          createdAt: new Date(r.createdAt),
        }));
      } catch {
        // fail-through
      }
    }
    return inMemoryDb.responses.filter((r: any) => r.sessionId === sessionId).map((r: any) => ({
      ...r,
      createdAt: new Date(r.createdAt),
    }));
  }

  private static async getContradictions(sessionId: string, tx?: any) {
    const client = tx || db;
    if (isDbConnected && client) {
      try {
        return await client.select().from(contradictions).where(eq(contradictions.sessionId, sessionId));
      } catch {
        // fail-through
      }
    }
    return inMemoryDb.contradictions.filter((c) => c.sessionId === sessionId);
  }

  private static async getProctorEvents(sessionId: string, tx?: any) {
    const client = tx || db;
    if (isDbConnected && client) {
      try {
        return await client.select().from(proctorEvents).where(eq(proctorEvents.sessionId, sessionId));
      } catch {
        // fail-through
      }
    }
    return inMemoryDb.proctorEvents.filter((p) => p.sessionId === sessionId);
  }

  private static async saveValidityScore(
    sessionId: string,
    validityIndex: number,
    level: ValidityLevel,
    counts: { contradictionCount: number; proctorAlertCount: number; timingFlagsCount: number },
    tx?: any
  ) {
    let existingRecordId = "";
    const client = tx || db;

    if (isDbConnected && client) {
      try {
        const existing = await client
          .select()
          .from(validityScores)
          .where(eq(validityScores.sessionId, sessionId))
          .limit(1);

        if (existing && existing.length > 0) {
          existingRecordId = existing[0].id;
        }

        if (existingRecordId) {
          await client
            .update(validityScores)
            .set({
              validityIndex,
              level,
              contradictionCount: counts.contradictionCount,
              proctorAlertCount: counts.proctorAlertCount,
              timingFlagsCount: counts.timingFlagsCount,
              updatedAt: new Date(),
            })
            .where(eq(validityScores.id, existingRecordId));
        } else {
          await client.insert(validityScores).values({
            id: uuidv4(),
            sessionId,
            validityIndex,
            level,
            contradictionCount: counts.contradictionCount,
            proctorAlertCount: counts.proctorAlertCount,
            timingFlagsCount: counts.timingFlagsCount,
          });
        }
        return;
      } catch (err: any) {
        console.error("DB operations in saveValidityScore failed, falling back to memory:", err.message);
      }
    }

    // Memory update
    const memScore = inMemoryDb.validityScores.find((v) => v.sessionId === sessionId);
    if (memScore) {
      memScore.validityIndex = validityIndex;
      memScore.level = level;
      memScore.contradictionCount = counts.contradictionCount;
      memScore.proctorAlertCount = counts.proctorAlertCount;
      memScore.timingFlagsCount = counts.timingFlagsCount;
      memScore.updatedAt = new Date();
    } else {
      inMemoryDb.validityScores.push({
        id: uuidv4(),
        sessionId,
        validityIndex,
        level,
        contradictionCount: counts.contradictionCount,
        proctorAlertCount: counts.proctorAlertCount,
        timingFlagsCount: counts.timingFlagsCount,
        updatedAt: new Date(),
      });
    }
  }
}
