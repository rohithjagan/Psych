import { QuestionData, QuestionValidationResult } from "../types";
import { db, isDbConnected } from "../db/db";
import { questions } from "../db/schema";
import { eq } from "drizzle-orm";
import { inMemoryDb } from "../services/InMemoryStore";

export class QuestionValidationEngine {
  /**
   * Performs automated tests on a generated question before presentation.
   */
  static async validateQuestion(
    question: Omit<QuestionData, "id">,
    sessionId: string
  ): Promise<QuestionValidationResult> {
    console.log(`[VALIDATION ENGINE] Validating generated question for session: ${sessionId}`);

    const reasons: string[] = [];
    let traitAlignmentScore = 1.0;
    let infoGainScore = 1.0;
    let fakeabilityScore = 1.0;
    let biasScore = 1.0;
    let similarityScore = 1.0;

    // 1. Trait Alignment Validation (Must target the correct trait in option weights)
    const optionsWithTargetTrait = question.options.filter(
      (opt) => opt.weights[question.targetTrait] !== undefined && opt.weights[question.targetTrait] !== 0
    );
    if (optionsWithTargetTrait.length === 0) {
      traitAlignmentScore = 0.0;
      reasons.push("CRITICAL: Option weights do not adjust target trait: " + question.targetTrait);
    } else if (optionsWithTargetTrait.length < 2) {
      traitAlignmentScore = 0.5;
      reasons.push("WARNING: Fewer than two options carry weight adjustments for target trait.");
    }

    // 2. Information Gain Validation (Verify weight distribution)
    // Options must not have identical weight deltas, and should offer both constructive and critical feedback options
    const uniqueWeights = new Set(
      question.options.map((opt) => opt.weights[question.targetTrait] || 0)
    );
    if (uniqueWeights.size < 2) {
      infoGainScore = 0.0;
      reasons.push("CRITICAL: All options have identical weights on target trait (zero information gain).");
    }

    // 3. Fakeability Validation (Detect if an option is overwhelmingly socially desirable/dominant)
    // If one option gives positive values to many traits and others give only negative values, it's a giveaway.
    for (const opt of question.options) {
      const positiveTraitsCount = Object.values(opt.weights).filter((v) => v !== undefined && v > 0).length;
      if (positiveTraitsCount >= 3) {
        fakeabilityScore = 0.5;
        reasons.push("WARNING: Option " + opt.key + " targets too many traits positively (easy to fake).");
      }
    }

    // 4. Bias & Generalization Validation (Everyday-life verification)
    // Look for clinical terms, corporate jargon, or professional roles that violate generalization rules.
    const forbiddenPatterns = [
      /\b(anxious|depressed|anxiety|bipolar|adhd|trauma|clinic|patient|diagnose)\b/i, // clinical
      /\b(manager|engineer|ceo|developer|salesperson|employee|boss|corporate|sprint)\b/i, // role-specific corporate
      /\b(white|black|asian|latino|hispanic|male|female|religion|christian|muslim|jewish)\b/i, // demographic/bias risks
    ];

    for (const pattern of forbiddenPatterns) {
      if (pattern.test(question.scenario)) {
        biasScore = 0.2;
        reasons.push("CRITICAL: Scenario text contains restricted/clinical/corporate terms: " + pattern.source);
      }
    }

    // 5. Similarity Validation (Verify semantic collision with prior questions in session)
    const priorQuestions = await this.getPriorQuestions(sessionId);
    for (const prior of priorQuestions) {
      const sim = this.calculateCosineSimilarity(question.scenario, prior.scenario);
      if (sim > 0.65) {
        similarityScore = Math.max(0.0, 1.0 - (sim * 1.5));
        reasons.push(`CRITICAL: Scenario text matches too closely with prior question (Similarity: ${sim.toFixed(2)}).`);
      }
    }

    // 6. Aggregate final Quality Score
    // Formula: average of all 5 dimensions
    const qualityScore =
      (traitAlignmentScore + infoGainScore + fakeabilityScore + biasScore + similarityScore) / 5;

    const approved =
      qualityScore >= 0.80 &&
      similarityScore > 0.5 &&
      biasScore > 0.5 &&
      traitAlignmentScore > 0.5;

    console.log(
      `[VALIDATION ENGINE] Quality evaluation: ${qualityScore.toFixed(2)} | Approved: ${approved}. Reasons:`,
      reasons.length > 0 ? reasons : "None (Perfect Pass)"
    );

    return {
      approved,
      qualityScore,
      reasons,
    };
  }

  /**
   * Computes simple word-level Cosine Similarity as a robust local checker
   */
  private static calculateCosineSimilarity(str1: string, str2: string): number {
    const cleanWords = (str: string) =>
      str
        .toLowerCase()
        .replace(/[^\w\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length > 2);

    const words1 = cleanWords(str1);
    const words2 = cleanWords(str2);

    const freqMap1: Record<string, number> = {};
    const freqMap2: Record<string, number> = {};

    words1.forEach((w) => (freqMap1[w] = (freqMap1[w] || 0) + 1));
    words2.forEach((w) => (freqMap2[w] = (freqMap2[w] || 0) + 1));

    const uniqueWords = new Set([...Object.keys(freqMap1), ...Object.keys(freqMap2)]);

    let dotProduct = 0;
    let magnitude1 = 0;
    let magnitude2 = 0;

    uniqueWords.forEach((word) => {
      const f1 = freqMap1[word] || 0;
      const f2 = freqMap2[word] || 0;
      dotProduct += f1 * f2;
      magnitude1 += f1 * f1;
      magnitude2 += f2 * f2;
    });

    if (magnitude1 === 0 || magnitude2 === 0) return 0;
    return dotProduct / (Math.sqrt(magnitude1) * Math.sqrt(magnitude2));
  }

  /**
   * Fetches prior questions associated with a session
   */
  private static async getPriorQuestions(sessionId: string): Promise<Array<{ scenario: string }>> {
    if (isDbConnected && db) {
      try {
        return await db
          .select({ scenario: questions.scenario })
          .from(questions)
          .where(eq(questions.sessionId, sessionId));
      } catch {
        // fail-through
      }
    }
    return inMemoryDb.questions
      .filter((q) => q.sessionId === sessionId)
      .map((q) => ({ scenario: q.scenario }));
  }
}
