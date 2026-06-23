import { BehavioralTrait, BEHAVIORAL_TRAITS } from "../types";
import { db, isDbConnected } from "../db/db";
import { traitScores, traitConfidence, contradictions } from "../db/schema";
import { eq, and } from "drizzle-orm";
import { inMemoryDb } from "../services/InMemoryStore";

// Psychometric constraints
const MAX_STANDARD_EVIDENCE = 5;
const MAX_FOLLOWUP_EVIDENCE = 7;

export interface TraitMetrics {
  score: number;
  confidence: number;
  evidenceCount: number;
  contradictionScore: number;
}

export class AdaptiveEngine {
  /**
   * Evaluates psychometric metrics for a session and chooses the next trait to target.
   */
  static async selectNextTrait(sessionId: string): Promise<BehavioralTrait> {
    // 1. Fetch current scores, confidence, and contradictions
    const metricsMap = await this.getTraitMetrics(sessionId);

    let selectedTrait: BehavioralTrait = "Integrity"; // fallback
    let maxPriority = -1;

    for (const trait of BEHAVIORAL_TRAITS) {
      const metric = metricsMap[trait];

      // If we already have sufficient evidence, skip to keep the test efficient
      const limit = metric.contradictionScore > 0 ? MAX_FOLLOWUP_EVIDENCE : MAX_STANDARD_EVIDENCE;
      if (metric.evidenceCount >= limit) {
        continue;
      }

      // Uncertainty = 1.0 - confidence (bounded at a minimum of 0.1 to avoid priority zeroing out)
      const uncertainty = Math.max(0.1, 1.0 - metric.confidence);

      // Evidence Gap = difference between limit and count, minimum 0.5 to keep weight positive
      const evidenceGap = Math.max(0.5, limit - metric.evidenceCount);

      // Contradiction Potential = 1.0 + contradiction score (0.0 to 1.0)
      const contradictionPotential = 1.0 + metric.contradictionScore;

      // Formula: Priority = Uncertainty * Evidence Gap * Contradiction Potential
      const priority = uncertainty * evidenceGap * contradictionPotential;

      if (priority > maxPriority) {
        maxPriority = priority;
        selectedTrait = trait;
      }
    }

    console.log(`[ADAPTIVE ENGINE] Session: ${sessionId} | Next selected trait: ${selectedTrait} (Priority: ${maxPriority.toFixed(3)})`);
    return selectedTrait;
  }

  /**
   * Aggregates database values or in-memory equivalents for a session
   */
  private static async getTraitMetrics(sessionId: string): Promise<Record<BehavioralTrait, TraitMetrics>> {
    const metrics: Partial<Record<BehavioralTrait, TraitMetrics>> = {};

    // Initialize map
    for (const trait of BEHAVIORAL_TRAITS) {
      metrics[trait] = {
        score: 50.0,
        confidence: 0.1,
        evidenceCount: 0,
        contradictionScore: 0.0,
      };
    }

    if (isDbConnected && db) {
      try {
        // Query scores
        const scores = await db.select().from(traitScores).where(eq(traitScores.sessionId, sessionId));
        for (const s of scores) {
          const t = s.traitName as BehavioralTrait;
          if (metrics[t]) {
            metrics[t]!.score = s.score;
            metrics[t]!.evidenceCount = s.evidenceCount;
          }
        }

        // Query confidence
        const confs = await db.select().from(traitConfidence).where(eq(traitConfidence.sessionId, sessionId));
        for (const c of confs) {
          const t = c.traitName as BehavioralTrait;
          if (metrics[t]) {
            metrics[t]!.confidence = c.confidence;
          }
        }

        // Query contradictions
        const contras = await db.select().from(contradictions).where(eq(contradictions.sessionId, sessionId));
        for (const ct of contras) {
          const t = ct.traitName as BehavioralTrait;
          if (metrics[t]) {
            // Pick max contradiction severity score
            metrics[t]!.contradictionScore = Math.max(metrics[t]!.contradictionScore, ct.score);
          }
        }

        return metrics as Record<BehavioralTrait, TraitMetrics>;
      } catch (err: any) {
        console.error("Failed to query trait metrics from DB, falling back to memory:", err.message);
      }
    }

    // In-Memory Fallback
    const scores = inMemoryDb.traitScores.filter((s) => s.sessionId === sessionId);
    for (const s of scores) {
      const t = s.traitName as BehavioralTrait;
      if (metrics[t]) {
        metrics[t]!.score = s.score;
        metrics[t]!.evidenceCount = s.evidenceCount;
      }
    }

    const confs = inMemoryDb.traitConfidence.filter((c) => c.sessionId === sessionId);
    for (const c of confs) {
      const t = c.traitName as BehavioralTrait;
      if (metrics[t]) {
        metrics[t]!.confidence = c.confidence;
      }
    }

    const contras = inMemoryDb.contradictions.filter((ct) => ct.sessionId === sessionId);
    for (const ct of contras) {
      const t = ct.traitName as BehavioralTrait;
      if (metrics[t]) {
        metrics[t]!.contradictionScore = Math.max(metrics[t]!.contradictionScore, ct.score);
      }
    }

    return metrics as Record<BehavioralTrait, TraitMetrics>;
  }
}
