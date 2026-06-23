import { db, isDbConnected } from "../db/db";
import { responses, questions, contradictions } from "../db/schema";
import { eq, and } from "drizzle-orm";
import { inMemoryDb } from "../services/InMemoryStore";
import { v4 as uuidv4 } from "uuid";
import { BehavioralTrait } from "../types";

export interface ContradictionCheckResult {
  detected: boolean;
  traitName?: BehavioralTrait;
  description?: string;
  score?: number;
  responseIdA?: string;
  responseIdB?: string;
}

export class ContradictionEngine {
  /**
   * Scans a session's responses to check if a contradiction has been introduced
   */
  static async evaluateContradictions(sessionId: string, tx?: any): Promise<ContradictionCheckResult[]> {
    console.log(`[CONTRADICTION ENGINE] Evaluating session: ${sessionId}`);

    // 1. Gather all responses and their questions
    const answeredItems = await this.getAnsweredQuestions(sessionId, tx);
    if (answeredItems.length < 2) {
      return []; // not enough data to check for contradictions
    }

    // 2. Group answers by targeted trait
    const traitGroups: Record<string, typeof answeredItems> = {};
    for (const item of answeredItems) {
      const trait = item.question.targetTrait;
      if (!traitGroups[trait]) {
        traitGroups[trait] = [];
      }
      traitGroups[trait].push(item);
    }

    const detectedContradictions: ContradictionCheckResult[] = [];

    // 3. Compare pairs within each trait group
    for (const [trait, items] of Object.entries(traitGroups)) {
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const itemA = items[i];
          const itemB = items[j];

          const optionA = itemA.question.options.find((o: any) => o.key === itemA.response.selectedOption);
          const optionB = itemB.question.options.find((o: any) => o.key === itemB.response.selectedOption);

          if (!optionA || !optionB) continue;

          const weightA = optionA.weights[trait as BehavioralTrait] || 0;
          const weightB = optionB.weights[trait as BehavioralTrait] || 0;

          // Contradiction definition: One choice is highly positive (>= 1.5) and the other is highly negative (<= -1.5)
          const isContradictory =
            (weightA >= 1.5 && weightB <= -1.5) ||
            (weightB >= 1.5 && weightA <= -1.5);

          if (isContradictory) {
            const score = Math.min(1.0, Math.abs(weightA - weightB) / 6.0); // normalize discrepancy score
            const desc = `Candidate showed highly inconsistent choices regarding ${trait}. In one scenario ("${this.truncate(itemA.question.scenario)}"), the response option chosen indicated highly positive alignment (weight: ${weightA}). However, in a different scenario ("${this.truncate(itemB.question.scenario)}"), the option chosen indicated avoidance or counter-alignment (weight: ${weightB}).`;

            // Check if this specific pair of responses has already been flagged as a contradiction
            const alreadyFlaged = await this.isAlreadyFlagged(sessionId, itemA.response.id, itemB.response.id, tx);
            if (!alreadyFlaged) {
              detectedContradictions.push({
                detected: true,
                traitName: trait as BehavioralTrait,
                description: desc,
                score,
                responseIdA: itemA.response.id,
                responseIdB: itemB.response.id,
              });
            }
          }
        }
      }
    }

    // 4. Save newly found contradictions
    for (const c of detectedContradictions) {
      await this.saveContradiction(sessionId, c, tx);
    }

    return detectedContradictions;
  }

  private static truncate(text: string, len = 60): string {
    return text.length > len ? text.slice(0, len) + "..." : text;
  }

  /**
   * Fetches answered questions with details
   */
  private static async getAnsweredQuestions(sessionId: string, tx?: any) {
    const client = tx || db;
    if (isDbConnected && client) {
      try {
        const results = await client
          .select({
            response: responses,
            question: questions,
          })
          .from(responses)
          .innerJoin(questions, eq(responses.questionId, questions.id))
          .where(eq(responses.sessionId, sessionId))
          .orderBy(responses.createdAt);

        return results;
      } catch (err: any) {
        console.error("DB query in getAnsweredQuestions failed, falling back to memory:", err.message);
      }
    }

    // Fallback
    const memResponses = inMemoryDb.responses.filter((r) => r.sessionId === sessionId);
    return memResponses.map((r) => {
      const q = inMemoryDb.questions.find((quest) => quest.id === r.questionId);
      return { response: r, question: q };
    }).filter((item) => item.question !== undefined);
  }

  /**
   * Checks if contradiction is already stored
   */
  private static async isAlreadyFlagged(sessionId: string, resA: string, resB: string, tx?: any): Promise<boolean> {
    const client = tx || db;
    if (isDbConnected && client) {
      try {
        const results = await client
          .select()
          .from(contradictions)
          .where(
            and(
              eq(contradictions.sessionId, sessionId),
              eq(contradictions.responseIdA, resA),
              eq(contradictions.responseIdB, resB)
            )
          )
          .limit(1);
        return results && results.length > 0;
      } catch {
        // fail-through to memory check
      }
    }

    return inMemoryDb.contradictions.some(
      (c) => c.sessionId === sessionId && c.responseIdA === resA && c.responseIdB === resB
    );
  }

  /**
   * Saves contradiction to storage
   */
  private static async saveContradiction(sessionId: string, c: ContradictionCheckResult, tx?: any) {
    const record = {
      id: uuidv4(),
      sessionId,
      traitName: c.traitName!,
      description: c.description!,
      score: c.score!,
      responseIdA: c.responseIdA!,
      responseIdB: c.responseIdB!,
      createdAt: new Date(),
    };

    console.log(`[CONTRADICTION FLAG] ${c.traitName}: ${c.description}`);

    const client = tx || db;
    if (isDbConnected && client) {
      try {
        await client.insert(contradictions).values(record);
        return;
      } catch (err: any) {
        console.error("DB insert in saveContradiction failed, falling back to memory:", err.message);
      }
    }

    inMemoryDb.contradictions.push(record);
  }
}
