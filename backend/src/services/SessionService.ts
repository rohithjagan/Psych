import { db, isDbConnected } from "../db/db";
import { sessions, users, questions } from "../db/schema";
import { eq, and } from "drizzle-orm";
import { inMemoryDb } from "./InMemoryStore";
import { TraitEngine } from "../engines/TraitEngine";
import { AdaptiveEngine } from "../engines/AdaptiveEngine";
import { QuestionEngine } from "../engines/QuestionEngine";
import { ReportEngine } from "../engines/ReportEngine";
import { v4 as uuidv4 } from "uuid";
import { QuestionData } from "../types";

export class SessionService {
  /**
   * Starts a new assessment session for a candidate user
   */
  static async startSession(userId: string): Promise<any> {
    console.log(`[SESSION SERVICE] Starting session for user: ${userId}`);

    // Automatically close/complete any existing active sessions for this user to allow a new attempt
    if (isDbConnected && db) {
      try {
        await db
          .update(sessions)
          .set({ completed: true, currentQuestionId: null, updatedAt: new Date() })
          .where(and(eq(sessions.userId, userId), eq(sessions.completed, false)));
      } catch (err: any) {
        console.error("DB error closing existing active sessions:", err.message);
      }
    } else {
      const activeSessions = inMemoryDb.sessions.filter((s) => s.userId === userId && !s.completed);
      activeSessions.forEach((s) => {
        s.completed = true;
        s.currentQuestionId = null;
        s.updatedAt = new Date();
      });
    }

    const sessionId = uuidv4();
    const sessionRecord = {
      id: sessionId,
      userId,
      currentQuestionId: null as string | null,
      currentQuestionIndex: 1,
      attemptedCount: 0,
      completed: false,
      metadata: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 1. Insert session record
    if (isDbConnected && db) {
      try {
        await db.insert(sessions).values(sessionRecord);
      } catch (err: any) {
        console.error("DB insert session failed, fallback to memory:", err.message);
        inMemoryDb.sessions.push(sessionRecord);
      }
    } else {
      inMemoryDb.sessions.push(sessionRecord);
    }

    // 2. Initialize Trait Score & Confidence tables
    await TraitEngine.initializeSessionTraits(sessionId);

    // 3. Adaptive selection of target trait
    const targetTrait = await AdaptiveEngine.selectNextTrait(sessionId);

    // 4. Generate first question
    const firstQuestion = await QuestionEngine.selectNextQuestion(sessionId, targetTrait);

    // Refresh currentQuestionId in record locally
    sessionRecord.currentQuestionId = firstQuestion.id;

    return {
      session: sessionRecord,
      firstQuestion,
    };
  }

  /**
   * Resumes an incomplete assessment session
   */
  static async resumeSession(sessionId: string): Promise<any> {
    console.log(`[SESSION SERVICE] Resuming session: ${sessionId}`);

    let session: any = null;

    if (isDbConnected && db) {
      try {
        const results = await db.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1);
        if (results && results.length > 0) {
          session = results[0];
        }
      } catch (err: any) {
        console.error("DB query in resumeSession failed, checking memory:", err.message);
      }
    }

    if (!session) {
      session = inMemoryDb.sessions.find((s) => s.id === sessionId);
    }

    if (!session) {
      throw new Error("Session not found.");
    }

    if (session.completed) {
      throw new Error("Session is already completed and cannot be resumed.");
    }

    let activeQuestion: QuestionData | null = null;

    // Load active question if one is set on the session
    if (session.currentQuestionId) {
      activeQuestion = await this.getQuestionById(session.currentQuestionId);
    }

    // If no active question is currently set, select the next one
    if (!activeQuestion) {
      const targetTrait = await AdaptiveEngine.selectNextTrait(sessionId);
      activeQuestion = await QuestionEngine.selectNextQuestion(sessionId, targetTrait);
    }

    return {
      session,
      activeQuestion,
    };
  }

  /**
   * Ends an active session and compiles the psychometric report
   */
  static async endSession(sessionId: string): Promise<any> {
    console.log(`[SESSION SERVICE] Ending session: ${sessionId}`);

    // 1. Mark session completed
    if (isDbConnected && db) {
      try {
        await db
          .update(sessions)
          .set({
            completed: true,
            currentQuestionId: null,
            updatedAt: new Date(),
          })
          .where(eq(sessions.id, sessionId));
      } catch (err: any) {
        console.error("DB update failed in endSession, fallback to memory:", err.message);
      }
    }

    const sessionObj = inMemoryDb.sessions.find((s) => s.id === sessionId);
    if (sessionObj) {
      sessionObj.completed = true;
      sessionObj.currentQuestionId = null;
      sessionObj.updatedAt = new Date();
    }

    // 2. Generate final report portfolio
    const reportData = await ReportEngine.generateReport(sessionId);

    return {
      completed: true,
      report: reportData.report,
      interviewQuestions: reportData.interviewQuestions,
    };
  }

  private static async getQuestionById(questionId: string): Promise<QuestionData | null> {
    if (isDbConnected && db) {
      try {
        const results = await db
          .select()
          .from(questions)
          .where(eq(questions.id, questionId))
          .limit(1);
        if (results && results.length > 0) {
          // Cast Drizzle output back to standard types
          return {
            id: results[0].id,
            scenario: results[0].scenario,
            targetTrait: results[0].targetTrait as any,
            difficulty: results[0].difficulty as any,
            options: results[0].options as any,
            category: results[0].category as any,
          };
        }
      } catch {
        // fallback
      }
    }

    const q = inMemoryDb.questions.find((quest) => quest.id === questionId);
    if (q) return q;
    return null;
  }
}
