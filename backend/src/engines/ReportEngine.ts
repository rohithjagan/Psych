import { db, isDbConnected } from "../db/db";
import { traitScores, validityScores, reports, reportSummaries, interviewQuestions, questions, responses } from "../db/schema";
import { eq } from "drizzle-orm";
import { inMemoryDb } from "../services/InMemoryStore";
import { v4 as uuidv4 } from "uuid";

// Trait descriptions for explainable narrative summaries
const TRAIT_DESCRIPTIONS: Record<string, { strength: string; growth: string; interview: string }> = {
  Integrity: {
    strength: "Demonstrates consistent commitment to ethical decisions and truthfulness in everyday actions.",
    growth: "May find it difficult to speak up when witnessing compromises in commitments made by others.",
    interview: "Tell me about a time you noticed an error in a shared agreement or project. How did you handle it?"
  },
  Ownership: {
    strength: "Takes clear personal responsibility for outcomes, admitting mistakes openly without shifting blame.",
    growth: "Could take more direct accountability for resolving unexpected complications rather than awaiting instruction.",
    interview: "Describe a situation where a plan failed due to a oversight on your part. What steps did you take?"
  },
  Adaptability: {
    strength: "Pivots smoothly when plans change, responding positively to new demands and unexpected conditions.",
    growth: "May experience initial friction or resistance when established routines are suddenly disrupted.",
    interview: "Recall a time when a major change disrupted your schedule. How did you adapt your tasks?"
  },
  Resilience: {
    strength: "Maintains composure and stays focused on recovery when facing successive obstacles or setbacks.",
    growth: "Could improve strategies to stay motivated when initial attempts at problem-solving do not succeed.",
    interview: "Tell me about a time you experienced a significant setback in a hobby or project. How did you bounce back?"
  },
  Communication: {
    strength: "Articulates thoughts clearly and engages in constructive, transparent dialogue with others.",
    growth: "Should practice more proactive sharing of complications rather than delaying difficult conversations.",
    interview: "Describe a time you had to deliver disappointing news to a teammate or family member. What did you say?"
  },
  Teamwork: {
    strength: "Collaborates naturally, prioritizing collective success and supporting peer efforts.",
    growth: "Can focus more on active mediation during group disagreements rather than withdrawing.",
    interview: "Tell me about a group project where members had conflicting ideas. How did you help find a path forward?"
  },
  CriticalThinking: {
    strength: "Analyzes information objectively, seeking facts and verifying sources before forming conclusions.",
    growth: "Could fall back on hasty generalizations or unverified sources when pressed for quick answers.",
    interview: "Describe a scenario where you received conflicting information about a situation. How did you verify the truth?"
  },
  DecisionQuality: {
    strength: "Makes sound, practical choices, balancing short-term outcomes with long-term impacts.",
    growth: "Might benefit from exploring multiple options rather than settling on the first viable solution.",
    interview: "Tell me about a decision you made with limited information. What factors did you weigh?"
  },
  LearningAgility: {
    strength: "Eagerly explores new tools and systems, applying lessons quickly to master new situations.",
    growth: "May hesitate to step out of comfortable skill areas when forced to adopt unfamiliar procedures.",
    interview: "Describe a recent tool, software, or process you had to learn from scratch. How did you go about it?"
  },
  EmotionalRegulation: {
    strength: "Regulates emotional responses under frustration, keeping communication respectful and solution-oriented.",
    growth: "Can work on pausing before responding to irritating or high-stress social triggers.",
    interview: "Tell me about a conflict that made you highly frustrated. How did you manage your response?"
  }
};

export class ReportEngine {
  /**
   * Generates the entire report suite for a completed session
   */
  static async generateReport(sessionId: string): Promise<any> {
    console.log(`[REPORT ENGINE] Starting report compilation for session: ${sessionId}`);

    // 1. Fetch scores & validity status
    const scores = await this.getTraitScores(sessionId);
    const validity = await this.getValidityScore(sessionId);

    // 2. Map Radar Axes
    const radarAxes: Record<string, number> = {};
    scores.forEach((s) => {
      radarAxes[s.traitName] = Math.round(s.score);
    });

    // 3. Extract Strengths & Development Areas
    const sortedScores = [...scores].sort((a, b) => b.score - a.score);
    const strengths: string[] = [];
    const developmentAreas: string[] = [];

    // Top 3 as strengths, bottom 3 as development areas
    const topThree = sortedScores.slice(0, 3);
    const bottomThree = sortedScores.slice(-3).reverse(); // lowest last, so reverse gets lowest first

    topThree.forEach((ts) => {
      const desc = TRAIT_DESCRIPTIONS[ts.traitName]?.strength || "Demonstrates reliable competence.";
      strengths.push(`${ts.traitName}: ${desc}`);
    });

    bottomThree.forEach((g) => {
      const desc = TRAIT_DESCRIPTIONS[g.traitName]?.growth || "Can improve focus in this trait.";
      developmentAreas.push(`${g.traitName}: ${desc}`);
    });

    // 4. Validity narrative
    const validitySummaryText = `The assessment was completed with a ${validity.level} Validity Index of ${(validity.validityIndex * 100).toFixed(0)}%. This indicates ${
      validity.level === "High"
        ? "consistent response patterns, natural response times, and minimal tab switching or integrity flags."
        : validity.level === "Moderate"
        ? "minor irregularities such as swift response timing or minor inconsistencies, but the results remain explainable."
        : "substantial flags due to high speed, multiple tab switches, or significant response contradictions."
    }`;

    // 5. Narrative summary
    const highestTrait = topThree[0]?.traitName || "Integrity";
    const lowestTrait = bottomThree[0]?.traitName || "Ownership";
    const narrativeSummary = `Candidate evaluation exhibits a strong style anchored in ${highestTrait}, which translates to: "${TRAIT_DESCRIPTIONS[highestTrait]?.strength}". Opportunity for professional growth lies primary in ${lowestTrait}, suggesting: "${TRAIT_DESCRIPTIONS[lowestTrait]?.growth}". ${validitySummaryText}`;

    // 6. Save Report
    const reportId = uuidv4();
    const reportRecord = {
      id: reportId,
      sessionId,
      validityIndex: validity.validityIndex,
      validityLevel: validity.level,
      narrativeSummary,
      strengths,
      developmentAreas,
      radarAxes,
      reportVersion: "1.0",
      traitModelVersion: "2.0",
      createdAt: new Date(),
    };

    if (isDbConnected && db) {
      try {
        await db.insert(reports).values(reportRecord);
      } catch (err: any) {
        console.error("DB failed to write report, falling back to memory:", err.message);
      }
    }
    inMemoryDb.reports.push(reportRecord);

    // 7. Generate Audited Interview Questions
    const interviewQuestionsList: any[] = [];
    for (const area of bottomThree) {
      const traitName = area.traitName;
      const questionText = TRAIT_DESCRIPTIONS[traitName]?.interview || "How do you handle difficult projects?";
      const iqRecord = {
        id: uuidv4(),
        sessionId,
        reportId,
        traitName,
        questionText,
        standardAnswers: "Look for evidence of reflecting on past mistakes, accountability, and specific actions taken.",
        createdAt: new Date(),
      };

      if (isDbConnected && db) {
        try {
          await db.insert(interviewQuestions).values(iqRecord);
        } catch {
          // fallback
        }
      }
      inMemoryDb.interviewQuestions.push(iqRecord);
      interviewQuestionsList.push(iqRecord);
    }

    // 8. Generate Report Summaries for different audiences
    const summaries = [
      {
        id: uuidv4(),
        reportId,
        summaryText: `This candidate's primary strength is ${highestTrait}. Follow up in the interview to address the gap in ${lowestTrait} using the generated questions. Validity level is ${validity.level}.`,
        audience: "recruiter",
        createdAt: new Date(),
      },
      {
        id: uuidv4(),
        reportId,
        summaryText: `Focus on supporting the candidate in the development area of ${lowestTrait} during onboarding, while leveraging their natural skill in ${highestTrait}.`,
        audience: "hiring_manager",
        createdAt: new Date(),
      }
    ];

    for (const summary of summaries) {
      if (isDbConnected && db) {
        try {
          await db.insert(reportSummaries).values(summary);
        } catch {
          // fallback
        }
      }
      inMemoryDb.reportSummaries.push(summary);
    }

    // 9. Generate Detailed Question Reviews
    const questionReviews = await this.getQuestionReviews(sessionId);

    return {
      report: reportRecord,
      interviewQuestions: interviewQuestionsList,
      summaries,
      questionReviews,
    };
  }

  static async getQuestionReviewsPublic(sessionId: string): Promise<any[]> {
    return this.getQuestionReviews(sessionId);
  }

  private static async getQuestionReviews(sessionId: string): Promise<any[]> {
    let qs: any[] = [];
    let rs: any[] = [];

    if (isDbConnected && db) {
      try {
        qs = await db.select().from(questions).where(eq(questions.sessionId, sessionId));
        rs = await db.select().from(responses).where(eq(responses.sessionId, sessionId));
      } catch {
        // fallback
      }
    }

    if (qs.length === 0) {
      qs = inMemoryDb.questions.filter((q) => q.sessionId === sessionId);
    }
    if (rs.length === 0) {
      rs = inMemoryDb.responses.filter((r) => r.sessionId === sessionId);
    }

    const reviews = qs.map((q, index) => {
      const response = rs.find((r) => r.questionId === q.id);
      const selectedKey = response ? response.selectedOption : null;
      
      const options = q.options as Array<{key: string, text: string, weights: Record<string, number>}>;
      const targetTrait = q.targetTrait;

      // Find the ideal option (highest weight for the target trait)
      let idealOption = options[0];
      let maxWeight = -Infinity;
      options.forEach(opt => {
        const w = opt.weights[targetTrait] || 0;
        if (w > maxWeight) {
          maxWeight = w;
          idealOption = opt;
        }
      });

      const selectedOptionObj = options.find(o => o.key === selectedKey);
      const isOptimal = selectedKey === idealOption.key;

      let explanation = "";
      if (isOptimal) {
        explanation = `Excellent choice. Your response strongly aligns with the core principles of ${targetTrait}. By selecting this option, you demonstrated an intuitive understanding of the optimal approach in this scenario.`;
      } else {
        const selectedWeight = selectedOptionObj ? (selectedOptionObj.weights[targetTrait] || 0) : 0;
        if (selectedWeight > 0) {
          explanation = `Good choice, but there was a slightly better approach. While your answer shows positive alignment with ${targetTrait}, the ideal option demonstrates a more comprehensive mastery of the trait's principles in this specific context.`;
        } else if (selectedWeight === 0) {
          explanation = `Your choice was neutral regarding ${targetTrait}. The ideal option provided a much clearer demonstration of ${targetTrait} principles, whereas your selection avoided addressing the core challenge directly.`;
        } else {
          explanation = `This choice indicates an area for growth in ${targetTrait}. The ideal response prioritizes constructive and proactive behavior, whereas your selection may lead to suboptimal outcomes in a professional or personal setting.`;
        }
      }

      const enrichedOptions = options.map((opt) => {
        const psych = ReportEngine.getOptionPsychometrics(targetTrait, opt.text, opt.weights[targetTrait] || 0);
        const rawExplanation = (opt as any).explanation;
        const rawRationale = (opt as any).rationale;
        return {
          ...opt,
          id: opt.key,
          explanation: (rawExplanation && !rawExplanation.toLowerCase().includes("no explanation")) ? rawExplanation : psych.explanation,
          rationale: (rawRationale && !rawRationale.toLowerCase().includes("no rationale")) ? rawRationale : psych.rationale,
        };
      });

      return {
        questionNumber: index + 1,
        scenario: q.scenario,
        targetTrait,
        category: q.category,
        options: enrichedOptions,
        selectedKey,
        idealKey: idealOption.key,
        isOptimal,
        explanation
      };
    });

    return reviews;
  }

  private static async getTraitScores(sessionId: string): Promise<Array<{ traitName: string; score: number }>> {
    if (isDbConnected && db) {
      try {
        return await db
          .select({ traitName: traitScores.traitName, score: traitScores.score })
          .from(traitScores)
          .where(eq(traitScores.sessionId, sessionId));
      } catch {
        // fallback
      }
    }
    return inMemoryDb.traitScores
      .filter((s) => s.sessionId === sessionId)
      .map((s) => ({ traitName: s.traitName, score: s.score }));
  }

  private static async getValidityScore(sessionId: string): Promise<{ validityIndex: number; level: string }> {
    if (isDbConnected && db) {
      try {
        const results = await db
          .select()
          .from(validityScores)
          .where(eq(validityScores.sessionId, sessionId))
          .limit(1);
        if (results && results.length > 0) {
          return { validityIndex: results[0].validityIndex, level: results[0].level };
        }
      } catch {
        // fallback
      }
    }
    const memVal = inMemoryDb.validityScores.find((v) => v.sessionId === sessionId);
    if (memVal) {
      return { validityIndex: memVal.validityIndex, level: memVal.level };
    }
    return { validityIndex: 1.0, level: "High" };
  }

  public static getOptionPsychometrics(trait: string, optionText: string, weight: number): { explanation: string; rationale: string } {
    const traitLower = trait.toLowerCase();
    
    const descriptors: Record<string, { positive: string; moderate: string; neutral: string; negative: string; critical: string }> = {
      integrity: {
        positive: "Reflects a highly principled and transparent mental state. You prioritize honesty and moral responsibility over personal convenience.",
        moderate: "Reflects a generally ethical stance, though with minor compromise or hesitation in addressing the issue fully.",
        neutral: "Reflects a passive ethical stance, choosing not to intervene or take a clear stand on the moral issue.",
        negative: "Reflects a self-protective or avoidant mindset, prioritizing self-interest or convenience over ethical accountability.",
        critical: "Reflects active evasion of moral responsibility or willingness to compromise standard ethical boundaries for personal gain."
      },
      ownership: {
        positive: "Reflects high accountability and personal ownership. You take direct responsibility for outcomes and proactively seek resolutions.",
        moderate: "Reflects moderate accountability, accepting partial responsibility but showing some reliance on external factors or others.",
        neutral: "Reflects a passive or detached mindset, choosing to let the situation unfold without taking active charge.",
        negative: "Reflects a tendency to avoid responsibility, shift focus away from personal action, or wait for others to resolve the issue.",
        critical: "Reflects active evasion of accountability, directly shifting blame to external circumstances or other individuals."
      },
      adaptability: {
        positive: "Reflects a highly flexible and open mental state. You welcome change, pivot quickly, and focus on constructive solutions.",
        moderate: "Reflects willingness to adjust, though with minor hesitation or attachment to original plans.",
        neutral: "Reflects a static mindset, neither actively resisting nor proactively facilitating the transition.",
        negative: "Reflects friction or resistance to change, preferring established routines and expressing frustration over disruptions.",
        critical: "Reflects rigid resistance to changing circumstances, leading to total rejection of necessary pivots."
      },
      resilience: {
        positive: "Reflects a highly composed and persistent mental state. You maintain emotional equilibrium and focus on recovery and learning.",
        moderate: "Reflects reasonable persistence, though accompanied by moderate stress or delay in bouncing back.",
        neutral: "Reflects passive coping, accepting the setback without taking proactive recovery steps.",
        negative: "Reflects a discouraged or avoidant state, feeling overwhelmed by obstacles and inclined to abandon effort.",
        critical: "Reflects a defeated or highly reactive mindset, leading to immediate surrender or counterproductive frustration."
      },
      communication: {
        positive: "Reflects a highly transparent and constructive communicative state. You value direct, respectful, and proactive dialogue.",
        moderate: "Reflects clear communication, though lacking complete proactive transparency or directness.",
        neutral: "Reflects low-involvement communication, sharing only the bare minimum details required.",
        negative: "Reflects passive-aggressive or avoidant patterns, choosing to delay difficult conversations or bypass direct channels.",
        critical: "Reflects poor communication alignment, involving active concealment, blame, or confrontational language."
      },
      teamwork: {
        positive: "Reflects a highly collaborative and synergistic mental state. You prioritize collective success and group harmony.",
        moderate: "Reflects a cooperative approach, though leaning towards individual comfort over full team coordination.",
        neutral: "Reflects an individualistic stance, completing own tasks while remaining isolated from group dynamics.",
        negative: "Reflects low collaboration, creating friction or choosing to isolate oneself from collective efforts.",
        critical: "Reflects counter-collaborative behavior, actively undermining group effort or excluding team members."
      },
      criticalthinking: {
        positive: "Reflects an analytical and objective mental state. You prioritize fact-checking, verify sources, and evaluate biases.",
        moderate: "Reflects basic reasoning, though relying slightly on intuitive assumptions or secondary evidence.",
        neutral: "Reflects low cognitive engagement, accepting information at face value without questioning or verifying.",
        negative: "Reflects a reactive mindset, accepting unverified claims or allowing subjective biases to drive judgment.",
        critical: "Reflects highly flawed analysis, actively ignoring contradictory facts in favor of convenient assumptions."
      },
      decisionquality: {
        positive: "Reflects a balanced and strategic decision-making style. You weigh multiple outcomes and prioritize long-term value.",
        moderate: "Reflects reasonable judgment, though focusing slightly more on immediate utility rather than comprehensive risk analysis.",
        neutral: "Reflects indecisiveness or choice avoidance, preferring to delay selection or delegate it.",
        negative: "Reflects short-sighted decision-making, choosing quick fixes that ignore future risks or wider impacts.",
        critical: "Reflects highly impulsive or reckless choice selection, prioritizing short-term convenience regardless of harm."
      },
      learningagility: {
        positive: "Reflects a highly proactive and curious learning state. You embrace unfamiliarity and actively seek to acquire new skills.",
        moderate: "Reflects willingness to learn, though requiring external direction or step-by-step guidance.",
        neutral: "Reflects a static learning preference, adopting new tools only when absolute necessity dictates.",
        negative: "Reflects hesitation or discomfort with new methods, preferring to stay within established comfort zones.",
        critical: "Reflects active rejection of new learning opportunities, stubbornly adhering to outdated processes."
      },
      emotionalregulation: {
        positive: "Reflects a highly composed and self-regulated emotional state. You manage frustration constructively and remain solution-oriented.",
        moderate: "Reflects general composure, though experiencing internal irritation or moderate emotional leakage.",
        neutral: "Reflects standard emotional containment, hiding feelings but not active processing them.",
        negative: "Reflects poor impulse control, reacting defensively or letting frustration compromise communication.",
        critical: "Reflects highly reactive, explosive, or volatile behavior, letting negative emotions completely dictate actions."
      }
    };

    const traitDesc = descriptors[traitLower] || {
      positive: "Reflects a positive and constructive alignment with the target trait, prioritizing optimal outcomes.",
      moderate: "Reflects moderate alignment with the target trait, showing standard response patterns with room for optimization.",
      neutral: "Reflects a neutral stance, avoiding direct action or involvement in the core situation.",
      negative: "Reflects avoidant or suboptimal alignment, showing a tendency to bypass the core challenge.",
      critical: "Reflects significant development needs, as the choice represents a counterproductive or highly avoidant reaction."
    };

    let explanation = "";
    let rationale = "";

    if (weight >= 2) {
      explanation = traitDesc.positive;
      rationale = `Strongly aligns with ${trait}. The chosen option represents a highly proactive, direct, and constructive approach.`;
    } else if (weight > 0) {
      explanation = traitDesc.moderate;
      rationale = `Aligns with ${trait}. The action is positive and helpful, though a slightly more direct or comprehensive resolution was available.`;
    } else if (weight === 0) {
      explanation = traitDesc.neutral;
      rationale = `Neutral alignment. The response represents a passive stance that maintains the status quo without directly addressing the core challenge.`;
    } else if (weight > -3) {
      explanation = traitDesc.negative;
      rationale = `Suboptimal alignment. The choice suggests conflict-avoidance or minor reluctance to practice ${trait} principles in this context.`;
    } else {
      explanation = traitDesc.critical;
      rationale = `Critical development area for ${trait}. The choice indicates a highly reactive, self-interested, or evasive action.`;
    }

    return { explanation, rationale };
  }
}
