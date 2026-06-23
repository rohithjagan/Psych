import { db, isDbConnected } from "../db/db";
import { responses, questions, sessions } from "../db/schema";
import { eq, and } from "drizzle-orm";
import { inMemoryDb } from "./InMemoryStore";
import { TraitEngine } from "../engines/TraitEngine";
import { ContradictionEngine } from "../engines/ContradictionEngine";
import { ValidityEngine } from "../engines/ValidityEngine";
import { v4 as uuidv4 } from "uuid";
import { BehavioralTrait } from "../types";

export interface SubmitResponsePayload {
  sessionId: string;
  questionId: string;
  selectedOption: "A" | "B" | "C" | "D";
  timeTaken: number; // ms
  interactionData?: Record<string, any>;
}

export class ResponseService {
  private static activeSessionLocks = new Set<string>();

  /**
   * Processes a candidate response submission
   */
  static async submitResponse(payload: SubmitResponsePayload): Promise<any> {
    const { sessionId, questionId, selectedOption, timeTaken, interactionData } = payload;
    console.log(`[RESPONSE SERVICE] Submitting answer for Session: ${sessionId}, Question: ${questionId}`);

    if (this.activeSessionLocks.has(sessionId)) {
      console.warn(`[RESPONSE SERVICE] Session ${sessionId} has an active response submission lock in progress. Rejecting request.`);
      throw new Error("Concurrent submission request already in progress.");
    }
    this.activeSessionLocks.add(sessionId);

    try {
      // 1. Fetch the question to retrieve hidden weights
      const question = await this.getQuestion(questionId);
      if (!question) {
        throw new Error("Question not found.");
      }

      // 2. Concurrency check: Ensure question has not been answered yet in this session
      const responseExists = await this.checkResponseExists(sessionId, questionId);
      if (responseExists) {
        console.warn(`[RESPONSE SERVICE] Question ${questionId} already answered for session ${sessionId}. Skipping duplicate write.`);
        return { success: true, message: "Response already stored." };
      }

      // 3. Find the selected option weights
      const chosenOption = (question.options as any[]).find((o: any) => o.key === selectedOption);
      if (!chosenOption) {
        throw new Error(`Invalid option selected: ${selectedOption}`);
      }

      const weights = chosenOption.weights as Partial<Record<BehavioralTrait, number>>;

      const responseId = uuidv4();
      const responseRecord = {
        id: responseId,
        sessionId,
        questionId,
        selectedOption,
        timeTaken,
        interactionData: interactionData || {},
        createdAt: new Date(),
      };

      // 4. Save Response & trigger engines inside a transaction
      let progress = { currentQuestionIndex: 1, attemptedCount: 0 };
      let validityResult = { validityIndex: 1.0, level: "High" as any };

      if (isDbConnected && db) {
        try {
          await db.transaction(async (tx) => {
            // Lock session row to prevent race conditions across concurrent DB clients
            await tx.select().from(sessions).where(eq(sessions.id, sessionId)).for("update");

            // A. Save Response
            await tx.insert(responses).values(responseRecord);

            // B. Update candidate behavioral traits scores & confidence values
            await TraitEngine.updateTraits(sessionId, weights, tx);

            // C. Trigger contradiction evaluation
            await ContradictionEngine.evaluateContradictions(sessionId, tx);

            // D. Update Validity Index
            validityResult = await ValidityEngine.updateValidityIndex(sessionId, tx);

            // E. Update Session Progress counters
            progress = await this.incrementSessionProgress(sessionId, tx);
          });
        } catch (err: any) {
          console.error("DB transaction in submitResponse failed, rolling back and falling back to memory:", err.message);
          // In-memory fallback
          inMemoryDb.responses.push(responseRecord);
          await TraitEngine.updateTraits(sessionId, weights);
          await ContradictionEngine.evaluateContradictions(sessionId);
          validityResult = await ValidityEngine.updateValidityIndex(sessionId);
          progress = await this.incrementSessionProgress(sessionId);
        }
      } else {
        inMemoryDb.responses.push(responseRecord);
        await TraitEngine.updateTraits(sessionId, weights);
        await ContradictionEngine.evaluateContradictions(sessionId);
        validityResult = await ValidityEngine.updateValidityIndex(sessionId);
        progress = await this.incrementSessionProgress(sessionId);
      }

      return {
        success: true,
        message: "Response processed successfully.",
        currentQuestionIndex: progress.currentQuestionIndex,
        attemptedCount: progress.attemptedCount,
        validityIndex: validityResult.validityIndex,
        validityLevel: validityResult.level,
      };
    } finally {
      this.activeSessionLocks.delete(sessionId);
    }
  }

  private static async getQuestion(questionId: string) {
    if (isDbConnected && db) {
      try {
        const results = await db.select().from(questions).where(eq(questions.id, questionId)).limit(1);
        if (results && results.length > 0) {
          return results[0];
        }
      } catch {
        // fallback
      }
    }
    return inMemoryDb.questions.find((q) => q.id === questionId);
  }

  private static async checkResponseExists(sessionId: string, questionId: string): Promise<boolean> {
    if (isDbConnected && db) {
      try {
        const results = await db
          .select()
          .from(responses)
          .where(and(eq(responses.sessionId, sessionId), eq(responses.questionId, questionId)))
          .limit(1);
        return results && results.length > 0;
      } catch {
        // fallback
      }
    }
    return inMemoryDb.responses.some((r) => r.sessionId === sessionId && r.questionId === questionId);
  }

  private static async incrementSessionProgress(sessionId: string, tx?: any) {
    let currentIdx = 1;
    let attempted = 0;
    const client = tx || db;

    if (isDbConnected && client) {
      try {
        const results = await client.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1);
        if (results && results.length > 0) {
          currentIdx = results[0].currentQuestionIndex + 1;
          attempted = results[0].attemptedCount + 1;

          await client
            .update(sessions)
            .set({
              currentQuestionIndex: currentIdx,
              attemptedCount: attempted,
              currentQuestionId: null, // Clear active question until next generation
              updatedAt: new Date(),
            })
            .where(eq(sessions.id, sessionId));

          return { currentQuestionIndex: currentIdx, attemptedCount: attempted };
        }
      } catch (err: any) {
        console.error("DB incrementSessionProgress failed, fallback to memory:", err.message);
      }
    }

    // Memory update
    const sessionObj = inMemoryDb.sessions.find((s) => s.id === sessionId);
    if (sessionObj) {
      sessionObj.currentQuestionIndex += 1;
      sessionObj.attemptedCount += 1;
      sessionObj.currentQuestionId = null;
      sessionObj.updatedAt = new Date();
      currentIdx = sessionObj.currentQuestionIndex;
      attempted = sessionObj.attemptedCount;
    }

    return { currentQuestionIndex: currentIdx, attemptedCount: attempted };
  }
}
