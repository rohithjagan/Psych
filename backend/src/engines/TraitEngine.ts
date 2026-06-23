import { BehavioralTrait, BEHAVIORAL_TRAITS } from "../types";
import { db, isDbConnected } from "../db/db";
import { traitScores, traitConfidence } from "../db/schema";
import { eq, and, sql } from "drizzle-orm";
import { inMemoryDb } from "../services/InMemoryStore";
import { v4 as uuidv4 } from "uuid";

export class TraitEngine {
  /**
   * Initializes trait score and confidence records for a new session.
   */
  static async initializeSessionTraits(sessionId: string): Promise<void> {
    console.log(`[TRAIT ENGINE] Initializing scores for session: ${sessionId}`);

    if (isDbConnected && db) {
      try {
        const scoreInserts = BEHAVIORAL_TRAITS.map((trait) => ({
          id: uuidv4(),
          sessionId,
          traitName: trait,
          score: 50.0,
          evidenceCount: 0,
        }));

        const confidenceInserts = BEHAVIORAL_TRAITS.map((trait) => ({
          id: uuidv4(),
          sessionId,
          traitName: trait,
          confidence: 0.1,
        }));

        await db.insert(traitScores).values(scoreInserts);
        await db.insert(traitConfidence).values(confidenceInserts);
        return;
      } catch (err: any) {
        console.error("DB trait initialization failed, writing to memory:", err.message);
      }
    }

    // In-memory fallback
    BEHAVIORAL_TRAITS.forEach((trait) => {
      inMemoryDb.traitScores.push({
        id: uuidv4(),
        sessionId,
        traitName: trait,
        score: 50.0,
        evidenceCount: 0,
        updatedAt: new Date(),
      });

      inMemoryDb.traitConfidence.push({
        id: uuidv4(),
        sessionId,
        traitName: trait,
        confidence: 0.1,
        updatedAt: new Date(),
      });
    });
  }

  /**
   * Applies the weight changes to traits for a given question response.
   */
  static async updateTraits(
    sessionId: string,
    weights: Partial<Record<BehavioralTrait, number>>,
    tx?: any
  ): Promise<void> {
    console.log(`[TRAIT ENGINE] Applying weights for session: ${sessionId}`, JSON.stringify(weights));

    for (const [traitNameStr, delta] of Object.entries(weights)) {
      const trait = traitNameStr as BehavioralTrait;
      if (!BEHAVIORAL_TRAITS.includes(trait) || delta === undefined) {
        continue;
      }

      // If DB is connected, apply atomic score adjustment directly on update
      if (isDbConnected && db) {
        try {
          const client = tx || db;
          await client.execute(sql`
            UPDATE trait_scores 
            SET score = GREATEST(0.0, LEAST(100.0, score + ${delta})),
                evidence_count = evidence_count + 1,
                updated_at = NOW()
            WHERE session_id = ${sessionId} AND trait_name = ${trait}
          `);

          await client.execute(sql`
            UPDATE trait_confidence
            SET confidence = GREATEST(0.1, LEAST(1.0, 0.1 + (
                  SELECT evidence_count FROM trait_scores 
                  WHERE session_id = ${sessionId} AND trait_name = ${trait}
                ) * 0.18)),
                updated_at = NOW()
            WHERE session_id = ${sessionId} AND trait_name = ${trait}
          `);

          continue; // Successfully handled atomically in DB
        } catch (err: any) {
          console.error("DB atomic update in updateTraits failed, falling back to memory:", err.message);
        }
      }

      // Fallback: JS in-memory update logic (for testing or local in-memory fallback runs)
      let currentScore = 50.0;
      let currentEvidence = 0;

      const memScore = inMemoryDb.traitScores.find(
        (s) => s.sessionId === sessionId && s.traitName === trait
      );
      if (memScore) {
        currentScore = memScore.score;
        currentEvidence = memScore.evidenceCount;
      }

      const updatedScore = Math.max(0.0, Math.min(100.0, currentScore + delta));
      const updatedEvidence = currentEvidence + 1;
      const updatedConfidence = Math.max(0.1, Math.min(1.0, 0.1 + updatedEvidence * 0.18));

      if (memScore) {
        memScore.score = updatedScore;
        memScore.evidenceCount = updatedEvidence;
        memScore.updatedAt = new Date();
      } else {
        inMemoryDb.traitScores.push({
          id: uuidv4(),
          sessionId,
          traitName: trait,
          score: updatedScore,
          evidenceCount: updatedEvidence,
          updatedAt: new Date(),
        });
      }

      const memConf = inMemoryDb.traitConfidence.find(
        (c) => c.sessionId === sessionId && c.traitName === trait
      );
      if (memConf) {
        memConf.confidence = updatedConfidence;
        memConf.updatedAt = new Date();
      } else {
        inMemoryDb.traitConfidence.push({
          id: uuidv4(),
          sessionId,
          traitName: trait,
          confidence: updatedConfidence,
          updatedAt: new Date(),
        });
      }
    }
  }
}
