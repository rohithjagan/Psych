import { BehavioralTrait, QuestionData, ScenarioCategory, SCENARIO_CATEGORIES } from "../types";
import { db, isDbConnected } from "../db/db";
import { questions, sessions, questionTemplates } from "../db/schema";
import { eq } from "drizzle-orm";
import { inMemoryDb, SEED_TEMPLATES } from "../services/InMemoryStore";
import { AiService } from "../services/AiService";
import { QuestionValidationEngine } from "./QuestionValidationEngine";
import { v4 as uuidv4 } from "uuid";

export class QuestionEngine {
  /**
   * Delivery Priority (fully dynamic-first):
   *
   * TIER 1 — Dynamic Generation (Primary)
   *   AiService generates a fresh question on every call.
   *   If a GEMINI_API_KEY or OPENAI_API_KEY is set in .env → real LLM question.
   *   Otherwise → Synthetic Dynamic Generator (unique, trait-targeted, never repeats).
   *   Each result passes through QuestionValidationEngine before use.
   *   Up to MAX_GENERATION_RETRIES attempts are made before giving up.
   *
   * TIER 2 — Static Template Bank (Fallback only)
   *   Used ONLY when all TIER 1 attempts fail (network error, validation failure, etc.).
   *   Picks any unused template from the 30-template seed bank.
   *
   * TIER 3 — Repeat (Last Resort)
   *   If all 30 templates have been used AND generation failed, repeats a random template.
   */

  private static readonly MAX_GENERATION_RETRIES = 5;

  static async selectNextQuestion(
    sessionId: string,
    targetTrait: BehavioralTrait
  ): Promise<QuestionData> {
    console.log(`\n[QUESTION ENGINE] ▶ Selecting question | Session: ${sessionId} | Trait: ${targetTrait}`);

    const askedScenarios = await this.getAskedScenarios(sessionId);
    let generatedQuestion: Omit<QuestionData, "id"> | null = null;

    // ─────────────────────────────────────────────────────
    // TIER 1: Dynamic Generation — always attempted first
    // ─────────────────────────────────────────────────────
    for (let attempt = 1; attempt <= this.MAX_GENERATION_RETRIES; attempt++) {
      try {
        const category = this.getRandomCategory();
        console.log(`[QUESTION ENGINE] Tier 1 — Dynamic generation attempt ${attempt}/${this.MAX_GENERATION_RETRIES} | Trait: ${targetTrait} | Category: ${category}`);

        const aiResult = await AiService.generateScenarioQuestion(targetTrait, category);

        if (!aiResult) {
          console.warn(`[QUESTION ENGINE] Tier 1 — AiService returned null on attempt ${attempt}`);
          continue;
        }

        // Reject if identical scenario was already asked in this session
        if (askedScenarios.has(aiResult.scenario)) {
          console.warn(`[QUESTION ENGINE] Tier 1 — Duplicate scenario detected, retrying (attempt ${attempt})`);
          continue;
        }

        // Run through the full validation pipeline
        const validation = await QuestionValidationEngine.validateQuestion(aiResult, sessionId);

        if (validation.approved) {
          console.log(`[QUESTION ENGINE] Tier 1 ✓ — Question approved (quality=${validation.qualityScore.toFixed(2)})`);
          generatedQuestion = aiResult;
          break;
        } else {
          console.warn(
            `[QUESTION ENGINE] Tier 1 ✗ — Validation failed (attempt ${attempt}, quality=${validation.qualityScore.toFixed(2)})`,
            validation.reasons
          );
        }
      } catch (err: any) {
        console.error(`[QUESTION ENGINE] Tier 1 — Exception on attempt ${attempt}:`, err.message);
      }
    }

    // ─────────────────────────────────────────────────────
    // TIER 2: Static template bank — emergency fallback only
    // ─────────────────────────────────────────────────────
    if (!generatedQuestion) {
      console.warn(`[QUESTION ENGINE] Tier 2 — All dynamic generation attempts failed. Falling back to template bank.`);

      // Try trait-specific unused templates first
      const traitTemplates = await this.getTemplatesForTrait(targetTrait);
      let chosen = traitTemplates.find((t) => !askedScenarios.has(t.scenario));

      // Then try any unused template regardless of trait
      if (!chosen) {
        const allTemplates = await this.getAllTemplates();
        chosen = allTemplates.find((t) => !askedScenarios.has(t.scenario));
      }

      if (chosen) {
        console.log(`[QUESTION ENGINE] Tier 2 ✓ — Using static template: "${chosen.scenario.slice(0, 60)}..."`);
        generatedQuestion = {
          scenario: chosen.scenario,
          targetTrait: chosen.targetTrait as BehavioralTrait,
          difficulty: chosen.difficulty as "easy" | "medium" | "hard",
          options: chosen.options,
          category: chosen.category as ScenarioCategory,
        };
      }
    }

    // ─────────────────────────────────────────────────────
    // TIER 3: Last resort — repeat any random template
    // ─────────────────────────────────────────────────────
    if (!generatedQuestion) {
      console.warn(`[QUESTION ENGINE] Tier 3 — All templates exhausted. Repeating a random template.`);
      const pool = SEED_TEMPLATES;
      const t = pool[Math.floor(Math.random() * pool.length)];
      generatedQuestion = {
        scenario: t.scenario,
        targetTrait: t.targetTrait as BehavioralTrait,
        difficulty: t.difficulty as "easy" | "medium" | "hard",
        options: t.options,
        category: t.category as ScenarioCategory,
      };
    }

    // Persist to session question history
    const finalQuestion = await this.saveQuestionToDb(sessionId, generatedQuestion);
    await this.updateSessionCurrentQuestion(sessionId, finalQuestion.id);

    console.log(`[QUESTION ENGINE] ✅ Question ready | ID: ${finalQuestion.id} | "${finalQuestion.scenario.slice(0, 70)}..."\n`);
    return finalQuestion;
  }

  // ─── Private Helpers ───────────────────────────────────

  private static getRandomCategory(): ScenarioCategory {
    return SCENARIO_CATEGORIES[Math.floor(Math.random() * SCENARIO_CATEGORIES.length)];
  }

  private static async getTemplatesForTrait(targetTrait: BehavioralTrait): Promise<any[]> {
    if (isDbConnected && db) {
      try {
        const rows = await db
          .select()
          .from(questionTemplates)
          .where(eq(questionTemplates.targetTrait, targetTrait));
        if (rows.length > 0) return rows;
      } catch (err: any) {
        console.error("[QUESTION ENGINE] DB getTemplatesForTrait failed:", err.message);
      }
    }
    return inMemoryDb.questionTemplates.filter((t) => t.targetTrait === targetTrait);
  }

  private static async getAllTemplates(): Promise<any[]> {
    if (isDbConnected && db) {
      try {
        const rows = await db.select().from(questionTemplates);
        if (rows.length > 0) return rows;
      } catch (err: any) {
        console.error("[QUESTION ENGINE] DB getAllTemplates failed:", err.message);
      }
    }
    return inMemoryDb.questionTemplates;
  }

  private static async getAskedScenarios(sessionId: string): Promise<Set<string>> {
    const list = new Set<string>();
    if (isDbConnected && db) {
      try {
        const results = await db
          .select({ scenario: questions.scenario })
          .from(questions)
          .where(eq(questions.sessionId, sessionId));
        results.forEach((r) => list.add(r.scenario));
        return list;
      } catch {
        // fall-through to memory
      }
    }
    inMemoryDb.questions
      .filter((q) => q.sessionId === sessionId)
      .forEach((q) => list.add(q.scenario));
    return list;
  }

  private static async saveQuestionToDb(
    sessionId: string,
    q: Omit<QuestionData, "id">
  ): Promise<QuestionData> {
    const record = {
      id: uuidv4(),
      sessionId,
      scenario: q.scenario,
      targetTrait: q.targetTrait,
      difficulty: q.difficulty,
      options: q.options,
      category: q.category,
      validationScore: 1.0,
      approved: true,
      createdAt: new Date(),
    };

    if (isDbConnected && db) {
      try {
        await db.insert(questions).values(record);
        return record;
      } catch (err: any) {
        console.error("[QUESTION ENGINE] DB saveQuestionToDb failed, using memory:", err.message);
      }
    }
    inMemoryDb.questions.push(record);
    return record;
  }

  private static async updateSessionCurrentQuestion(sessionId: string, questionId: string): Promise<void> {
    if (isDbConnected && db) {
      try {
        await db
          .update(sessions)
          .set({ currentQuestionId: questionId, updatedAt: new Date() })
          .where(eq(sessions.id, sessionId));
        return;
      } catch (err: any) {
        console.error("[QUESTION ENGINE] DB session update failed, using memory:", err.message);
      }
    }
    const sessionObj = inMemoryDb.sessions.find((s) => s.id === sessionId);
    if (sessionObj) {
      sessionObj.currentQuestionId = questionId;
      sessionObj.updatedAt = new Date();
    }
  }
}
