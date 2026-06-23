import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth";
import { SessionRequest } from "../middleware/sessionValidator";
import { SessionService } from "../services/SessionService";
import { ResponseService } from "../services/ResponseService";
import { ProctorService } from "../services/ProctorService";
import { AnalyticsService } from "../services/AnalyticsService";
import { db, isDbConnected } from "../db/db";
import { users, sessions, traitScores, traitConfidence, reports, responses, questions, contradictions, interviewQuestions, validityScores, proctorEvents } from "../db/schema";
import { eq, and } from "drizzle-orm";
import { inMemoryDb } from "../services/InMemoryStore";
import { AdaptiveEngine } from "../engines/AdaptiveEngine";
import { TraitEngine } from "../engines/TraitEngine";
import { QuestionEngine } from "../engines/QuestionEngine";
import { ReportEngine } from "../engines/ReportEngine";
import { z } from "zod";
import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";
import { ENV } from "../config/env";
import { v4 as uuidv4 } from "uuid";
import { logAuditEvent } from "../middleware/logger";
import { BehavioralTrait, BEHAVIORAL_TRAITS, PROCTOR_EVENT_TYPES } from "../types";

// ==========================================
// ZOD VALIDATION SCHEMAS
// ==========================================

export const signupSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(6),
  role: z.enum(["candidate", "recruiter", "admin"]).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const resumeSessionSchema = z.object({
  sessionId: z.string().uuid(),
});

export const endSessionSchema = z.object({
  sessionId: z.string().uuid(),
});

export const nextQuestionSchema = z.object({
  sessionId: z.string().uuid(),
});

export const submitResponseSchema = z.object({
  sessionId: z.string().uuid(),
  questionId: z.string().uuid(),
  selectedOption: z.preprocess(
    (val) => (typeof val === "string" ? val.toUpperCase() : val),
    z.enum(["A", "B", "C", "D"])
  ),
  timeTaken: z.number().int().nonnegative(),
  interactionData: z.record(z.any()).optional(),
});

export const proctorEventSchema = z.object({
  sessionId: z.string().uuid(),
  event: z.enum(PROCTOR_EVENT_TYPES as [string, ...string[]]),
  timestamp: z.string().datetime(),
  metadata: z.record(z.any()).optional(),
});

export const updateTraitsSchema = z.object({
  sessionId: z.string().uuid(),
  weights: z.record(z.string(), z.number()),
});

// ==========================================
// CONTROLLERS IMPLEMENTATION
// ==========================================

export class AuthController {
  static async signup(req: AuthenticatedRequest, res: Response) {
    const { email, name, password, role } = signupSchema.parse(req.body);

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    const assignedRole = role || "candidate";
    const newUser = {
      id: userId,
      email,
      name,
      role: assignedRole,
      passwordHash,
      createdAt: new Date(),
    };

    // Check if user exists
    let existingUser = null;
    if (isDbConnected && db) {
      try {
        const results = await db.select().from(users).where(eq(users.email, email)).limit(1);
        if (results.length > 0) existingUser = results[0];
      } catch (err: any) {
        console.error("DB error in signup lookup, falling back to memory:", err.message);
        existingUser = inMemoryDb.users.find((u) => u.email === email);
      }
    } else {
      existingUser = inMemoryDb.users.find((u) => u.email === email);
    }

    if (existingUser) {
      if (existingUser.role === "candidate") {
        const token = jwt.sign({ id: existingUser.id, sub: existingUser.id, email: existingUser.email, role: existingUser.role }, ENV.JWT_SECRET, { expiresIn: "24h" });
        await logAuditEvent(existingUser.id, "USER_LOGIN", "users", { email, role: existingUser.role });
        return res.status(200).json({
          message: "User already exists. Logged in successfully.",
          token,
          user: { id: existingUser.id, email: existingUser.email, name: existingUser.name, role: existingUser.role },
        });
      }
      return res.status(400).json({ error: "User already exists with this email." });
    }

    // Persist
    if (isDbConnected && db) {
      try {
        await db.insert(users).values(newUser);
      } catch (err: any) {
        console.error("DB error in signup insert, falling back to memory:", err.message);
        inMemoryDb.users.push(newUser);
      }
    } else {
      inMemoryDb.users.push(newUser);
    }

    await logAuditEvent(userId, "USER_SIGNUP", "users", { email, role: assignedRole });

    const token = jwt.sign({ id: userId, sub: userId, email, role: assignedRole }, ENV.JWT_SECRET, { expiresIn: "24h" });

    return res.status(201).json({
      message: "User registered successfully.",
      token,
      user: { id: userId, email, name, role: assignedRole },
    });
  }

  static async login(req: AuthenticatedRequest, res: Response) {
    const { email, password } = loginSchema.parse(req.body);

    let user = null;
    if (isDbConnected && db) {
      try {
        const results = await db.select().from(users).where(eq(users.email, email)).limit(1);
        if (results.length > 0) user = results[0];
      } catch (err: any) {
        console.error("DB error in login, falling back to memory:", err.message);
        user = inMemoryDb.users.find((u) => u.email === email);
      }
    } else {
      user = inMemoryDb.users.find((u) => u.email === email);
    }

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    const token = jwt.sign({ id: user.id, sub: user.id, email: user.email, role: user.role }, ENV.JWT_SECRET, { expiresIn: "24h" });

    await logAuditEvent(user.id, "USER_LOGIN", "users", { email, role: user.role });

    return res.status(200).json({
      message: "Logged in successfully.",
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  }

  static async profile(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    return res.status(200).json({ user: req.user });
  }
}

export class SessionController {
  static async start(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });

    try {
      const result = await SessionService.startSession(req.user.id);
      await logAuditEvent(req.user.id, "SESSION_START", "sessions", { sessionId: result.session.id });
      return res.status(201).json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  static async resume(req: AuthenticatedRequest, res: Response) {
    const { sessionId } = resumeSessionSchema.parse(req.body);

    try {
      const result = await SessionService.resumeSession(sessionId);
      await logAuditEvent(req.user?.id || null, "SESSION_RESUME", "sessions", { sessionId });
      return res.status(200).json(result);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }

  static async getDetails(req: SessionRequest, res: Response) {
    // Session is pre-fetched by sessionValidator middleware
    return res.status(200).json({ session: req.session });
  }

  static async end(req: SessionRequest, res: Response) {
    const { sessionId } = endSessionSchema.parse(req.body);

    try {
      const result = await SessionService.endSession(sessionId);
      await logAuditEvent(req.user?.id || null, "SESSION_END", "sessions", { sessionId });
      return res.status(200).json(result);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }
}

export class QuestionController {
  static async next(req: SessionRequest, res: Response) {
    const { sessionId } = nextQuestionSchema.parse(req.body);

    try {
      // 1. Select the next trait using uncertainty/contradiction rules
      const nextTrait = await AdaptiveEngine.selectNextTrait(sessionId);

      // 2. Select or generate a question for this trait
      const question = await QuestionEngine.selectNextQuestion(sessionId, nextTrait);

      return res.status(200).json({ question });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  static async getDetails(req: AuthenticatedRequest, res: Response) {
    const { questionId } = req.params;

    let question = null;
    if (isDbConnected && db) {
      const results = await db.select().from(questions).where(eq(questions.id, questionId)).limit(1);
      if (results.length > 0) question = results[0];
    } else {
      question = inMemoryDb.questions.find((q) => q.id === questionId);
    }

    if (!question) {
      return res.status(404).json({ error: "Question not found." });
    }

    return res.status(200).json({ question });
  }
}

export class ResponseController {
  static async submit(req: SessionRequest, res: Response) {
    const parsed = submitResponseSchema.parse(req.body);

    try {
      const result = await ResponseService.submitResponse(parsed);
      return res.status(200).json(result);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }

  static async getSessionAnswers(req: SessionRequest, res: Response) {
    const { sessionId } = req.params;

    let list = [];
    if (isDbConnected && db) {
      list = await db.select().from(responses).where(eq(responses.sessionId, sessionId));
    } else {
      list = inMemoryDb.responses.filter((r) => r.sessionId === sessionId);
    }

    return res.status(200).json({ responses: list });
  }
}

export class TraitsController {
  static async getTraits(req: SessionRequest, res: Response) {
    const { sessionId } = req.params;

    let scoresList = [];
    let confidenceList = [];

    if (isDbConnected && db) {
      scoresList = await db.select().from(traitScores).where(eq(traitScores.sessionId, sessionId));
      confidenceList = await db.select().from(traitConfidence).where(eq(traitConfidence.sessionId, sessionId));
    } else {
      scoresList = inMemoryDb.traitScores.filter((s) => s.sessionId === sessionId);
      confidenceList = inMemoryDb.traitConfidence.filter((c) => c.sessionId === sessionId);
    }

    // Assemble unified JSON
    const traitsState: Record<string, any> = {};
    scoresList.forEach((s) => {
      const conf = confidenceList.find((c) => c.traitName === s.traitName)?.confidence || 0.1;
      traitsState[s.traitName] = {
        score: s.score,
        confidence: conf,
        evidenceCount: s.evidenceCount,
      };
    });

    return res.status(200).json({ sessionId, traits: traitsState });
  }

  static async update(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    if (req.user.role !== "recruiter") return res.status(403).json({ error: "Forbidden. Recruiter access required." });

    const { sessionId, weights } = updateTraitsSchema.parse(req.body);

    try {
      await TraitEngine.updateTraits(sessionId, weights);
      return res.status(200).json({ success: true, message: "Traits manually updated successfully." });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }
}

export class ProctorController {
  static async logEvent(req: SessionRequest, res: Response) {
    const parsed = proctorEventSchema.parse(req.body);

    try {
      const result = await ProctorService.logProctorEvent({
        ...parsed,
        event: parsed.event as any,
      });
      return res.status(201).json(result);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }

  static async getEvents(req: SessionRequest, res: Response) {
    const { sessionId } = req.params;
    const events = await ProctorService.getSessionEvents(sessionId);
    return res.status(200).json({ events });
  }
}

export class ReportController {
  static async compileReportPayload(sessionId: string): Promise<any> {
    let report: any = null;
    let followUp: any[] = [];
    let scoresList: any[] = [];
    let validityObj: any = null;
    let responsesList: any[] = [];
    let proctorList: any[] = [];

    if (isDbConnected && db) {
      try {
        const repResults = await db.select().from(reports).where(eq(reports.sessionId, sessionId)).limit(1);
        if (repResults.length > 0) {
          report = repResults[0];
          followUp = await db.select().from(interviewQuestions).where(eq(interviewQuestions.sessionId, sessionId));
          scoresList = await db.select().from(traitScores).where(eq(traitScores.sessionId, sessionId));
          
          const valResults = await db.select().from(validityScores).where(eq(validityScores.sessionId, sessionId)).limit(1);
          if (valResults.length > 0) validityObj = valResults[0];

          responsesList = await db
            .select({
              response: responses,
              question: questions,
            })
            .from(responses)
            .innerJoin(questions, eq(responses.questionId, questions.id))
            .where(eq(responses.sessionId, sessionId));

          proctorList = await db.select().from(proctorEvents).where(eq(proctorEvents.sessionId, sessionId));
        }
      } catch (err: any) {
        console.error("DB error in compileReportPayload enrichment, falling back to memory:", err.message);
      }
    }

    if (!report) {
      // Memory Fallback
      report = inMemoryDb.reports.find((r) => r.sessionId === sessionId);
      if (report) {
        followUp = inMemoryDb.interviewQuestions.filter((iq) => iq.sessionId === sessionId);
        scoresList = inMemoryDb.traitScores.filter((s) => s.sessionId === sessionId);
        validityObj = inMemoryDb.validityScores.find((v) => v.sessionId === sessionId);
        
        const memResponses = inMemoryDb.responses.filter((r) => r.sessionId === sessionId);
        responsesList = memResponses.map((r) => {
          const q = inMemoryDb.questions.find((quest) => quest.id === r.questionId);
          return { response: r, question: q };
        }).filter((item) => item.question !== undefined);

        proctorList = inMemoryDb.proctorEvents.filter((p) => p.sessionId === sessionId);
      }
    }

    let userDetails = { email: "", name: "" };
    if (isDbConnected && db) {
      try {
        const sessResults = await db.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1);
        if (sessResults.length > 0) {
          const uResults = await db.select().from(users).where(eq(users.id, sessResults[0].userId)).limit(1);
          if (uResults.length > 0) {
            userDetails = { email: uResults[0].email || "", name: uResults[0].name || "" };
          }
        }
      } catch (err: any) {
        console.error("DB error fetching user details in compileReportPayload:", err.message);
      }
    }
    if (!userDetails.email) {
      const sessionObj = inMemoryDb.sessions.find((s) => s.id === sessionId);
      if (sessionObj) {
        const uObj = inMemoryDb.users.find((u) => u.id === sessionObj.userId);
        if (uObj) {
          userDetails = { email: uObj.email || "", name: uObj.name || "" };
        }
      }
    }

    if (!report) {
      throw new Error("Report not found for this session. Has the session been ended?");
    }

    // Map Trait Scores to simple object key-values
    const traitMap: Record<string, number> = {};
    scoresList.forEach((s) => {
      traitMap[s.traitName] = s.score;
    });

    const getScore = (name: string, fallback = 50) => traitMap[name] !== undefined ? traitMap[name] : fallback;

    // Calculate Big Five metrics
    const conscientiousnessVal = Math.round(getScore("Integrity") * 0.4 + getScore("Ownership") * 0.4 + getScore("DecisionQuality") * 0.2);
    const agreeablenessVal = Math.round(getScore("Teamwork") * 0.6 + getScore("Communication") * 0.4);
    const stabilityVal = Math.round(getScore("EmotionalRegulation") * 0.7 + getScore("Resilience") * 0.3);
    const neuroticismVal = 100 - stabilityVal;
    const opennessVal = Math.round(getScore("Adaptability") * 0.5 + getScore("LearningAgility") * 0.3 + getScore("CriticalThinking") * 0.2);
    const extraversionVal = Math.round(getScore("Communication") * 0.5 + getScore("Teamwork") * 0.3 + 50 * 0.2);

    const bigFive = [
      { trait: "Conscientiousness", score: conscientiousnessVal, desc: "Organization, diligence, and responsibility." },
      { trait: "Agreeableness", score: agreeablenessVal, desc: "Cooperativeness, empathy, and social harmony." },
      { trait: "Neuroticism (Stability)", score: neuroticismVal, desc: "Emotional resilience and mood stability." },
      { trait: "Openness to Experience", score: opennessVal, desc: "Imagination, curiosity, and new ideas." },
      { trait: "Extraversion", score: extraversionVal, desc: "Sociability, assertiveness, and energy." }
    ];

    // MBTI, EI, SJT formulas
    const mbti = `${extraversionVal > 50 ? 'E' : 'I'}${opennessVal > 50 ? 'N' : 'S'}${agreeablenessVal > 50 ? 'F' : 'T'}${conscientiousnessVal > 50 ? 'J' : 'P'}`;
    const eiScore = Math.round(getScore("EmotionalRegulation"));
    const sjtScore = Math.round((getScore("DecisionQuality") + getScore("CriticalThinking")) / 2);

    // Dynamic Archetype calculation
    const sortedTraits = [...scoresList].sort((a, b) => b.score - a.score);
    const topTrait = sortedTraits[0]?.traitName || "Integrity";
    const archetypeMap: Record<string, string> = {
      Integrity: "The Ethical Guardian",
      Ownership: "The Accountability Champion",
      Adaptability: "The Agile Pivot",
      Resilience: "The Indomitable Anchor",
      Communication: "The Clear Articulator",
      Teamwork: "The Synergistic Collaborator",
      CriticalThinking: "The Fact-Driven Analyst",
      DecisionQuality: "The Sound Decision Maker",
      LearningAgility: "The Rapid Learner",
      EmotionalRegulation: "The Composed Equilibrium"
    };
    const archetype = archetypeMap[topTrait] || "The Balanced Strategist";

    const validityLevel = report.validityLevel || "High";
    const integrityRating = validityLevel === "High" ? "CLEAN" : validityLevel === "Moderate" ? "LOW RISK" : "HIGH RISK";

    // Format soft skills
    const softSkills = [
      {
        label: "Ethics & Integrity",
        score: Math.round(getScore("Integrity")),
        icon: "âš–ï¸",
        desc: "Moral reasoning, transparency, and principled decision-making under pressure.",
        color: "#5f7a9e",
      },
      {
        label: "Teamwork & Collaboration",
        score: Math.round(getScore("Teamwork")),
        icon: "ðŸ¤",
        desc: "Cooperative orientation, conflict resolution, and collective output focus.",
        color: "#6b8f7a",
      },
      {
        label: "Leadership Aptitude",
        score: Math.round((getScore("Communication") + getScore("EmotionalRegulation") + getScore("DecisionQuality")) / 3),
        icon: "ðŸŽ¯",
        desc: "Decisiveness, crisis resilience, vision, and influence over peer behavior.",
        color: "#8b6b7a",
      }
    ];

    // Format performance radar (10 traits mapped)
    const performanceRadar = scoresList.map((s) => ({
      axis: s.traitName,
      score: Math.round(s.score),
    }));

    // Format statistics
    const attemptedCount = responsesList.length;
    const TOTAL_QUESTIONS = 30; // Assessment always has 30 questions
    const unattemptedCount = Math.max(0, TOTAL_QUESTIONS - attemptedCount);
    const correctCount = responsesList.filter((item) => {
      const option = item.question.options.find((o: any) => o.key === item.response.selectedOption);
      const weight = option?.weights[item.question.targetTrait] || 0;
      return weight > 0;
    }).length;
    const wrongCount = attemptedCount - correctCount;

    // Compute trait-weighted overall score (0-100)
    const traitValues = Object.values(traitMap) as number[];
    const traitAvgScore = traitValues.length > 0
      ? Math.round(traitValues.reduce((a, b) => a + b, 0) / traitValues.length)
      : Math.round(report.validityIndex * 100);

    // Parse Proctoring Flags details
    const focusBreaches: string[] = [];
    const hesitationMarkers: string[] = [];
    const audioBreaches: string[] = [];
    const audioBreachWords: string[] = [];
    const gazeAnomalies: string[] = [];
    const multiPersonEvents: string[] = [];
    const deviceDetections: string[] = [];

    proctorList.forEach((p, idx) => {
      const qLabel = `Event #${idx + 1}`;
      if (p.event === "TAB_SWITCH" || p.event === "WINDOW_BLUR") {
        focusBreaches.push(`${qLabel}: Exit detected (${p.event}).`);
      } else if (p.event === "BACKGROUND_SPEECH") {
        audioBreaches.push(`${qLabel}: Audio breach detected.`);
        if (p.metadata?.words) {
          audioBreachWords.push(...(Array.isArray(p.metadata.words) ? p.metadata.words : [p.metadata.words]));
        }
      } else if (p.event === "LOOK_AWAY" || p.event === "NO_FACE") {
        gazeAnomalies.push(`${qLabel}: Iris deviation flag (${p.event}).`);
      } else if (p.event === "MULTI_FACE") {
        multiPersonEvents.push(`${qLabel}: Multiple faces detected.`);
      } else if (p.event === "PHONE_DETECTED" || p.event === "BOOK_DETECTED") {
        deviceDetections.push(`${qLabel}: Prohibited material detect (${p.event}).`);
      }
    });

    responsesList.forEach((item, idx) => {
      const hCount = item.response.interactionData?.hoverCount || 0;
      if (hCount > 25) {
        hesitationMarkers.push(`Question #${idx + 1}: High hesitation - hovered ${hCount} times.`);
      }
    });

    // Format Candidate Action Review list
    const actionReview = responsesList.map((item, idx) => {
      const chosenOption = item.question.options.find((o: any) => o.key === item.response.selectedOption);
      const targetTrait = item.question.targetTrait;
      const weight = chosenOption?.weights[targetTrait] || 0;
      
      const texts = [
        `Behavioral Marker: Candidate prioritized ${targetTrait}.`
      ];

      if (weight > 0) {
        texts.push(`State Analysis: Exhibited positive alignment with ${targetTrait} weights.`);
      } else if (weight < 0) {
        texts.push(`State Analysis: Exhibited counter-alignment or avoidance.`);
      } else {
        texts.push(`State Analysis: Neutral behavior.`);
      }

      return {
        qNum: idx + 1,
        status: weight > 0 ? "correct" : weight < 0 ? "wrong" : "warning",
        texts,
      };
    });

    return {
      report: {
        id: report.id,
        sessionId: report.sessionId,
        validityIndex: report.validityIndex,
        validityLevel: report.validityLevel,
        narrativeSummary: report.narrativeSummary,
        strengths: report.strengths,
        developmentAreas: report.developmentAreas,
        radarAxes: report.radarAxes,
      },
      meta: {
        sessionId: report.sessionId,
        date: new Date(report.createdAt).toLocaleDateString(),
        integrityRating,
        isPurePsych: true,
        candidateEmail: userDetails.email,
        candidateName: userDetails.name,
      },
      stats: {
        total: TOTAL_QUESTIONS,
        correct: correctCount,
        wrong: wrongCount,
        unattempted: unattemptedCount,
      },
      executiveSummary: {
        archetype,
        verdict: traitAvgScore >= 60 ? "STRONG MATCH" : traitAvgScore >= 40 ? "CONDITIONAL" : "WEAK MATCH",
        score: traitAvgScore,
        narrative: report.narrativeSummary,
      },
      actionReview: actionReview.length > 0 ? actionReview : [{ qNum: 1, status: "warning", texts: ["No responses recorded."] }],
      skillsMatrix: performanceRadar.map((s) => ({
        topic: s.axis,
        attempted: responsesList.filter((r) => r.question.targetTrait === s.axis).length,
        total: 10,
        score: s.score,
      })),
      advancedPsychometrics: {
        bigFive,
        mbti,
        eiScore,
        sjtScore,
      },
      softSkills,
      performanceRadar,
      focusBreaches,
      hesitationMarkers,
      audioBreaches,
      audioBreachWords,
      gazeAnomalies,
      multiPersonEvents,
      proofFrames: [], 
      deviceDetections,
      deviceFrames: [],
      interviewQuestions: followUp,
      questionReviews: await ReportEngine.getQuestionReviewsPublic(sessionId),
      questions: responsesList.map(item => ({
        id: item.question.id,
        category: item.question.category,
        text: item.question.scenario,
        options: (item.question.options as any[]).map((opt: any) => {
          const psych = ReportEngine.getOptionPsychometrics(item.question.targetTrait, opt.text, opt.weights[item.question.targetTrait] || 0);
          const rawExplanation = opt.explanation;
          const rawRationale = opt.rationale;
          return {
            id: opt.key,
            text: opt.text,
            explanation: (rawExplanation && !rawExplanation.toLowerCase().includes("no explanation")) ? rawExplanation : psych.explanation,
            rationale: (rawRationale && !rawRationale.toLowerCase().includes("no rationale")) ? rawRationale : psych.rationale,
            traitWeights: opt.weights || {}
          };
        }),
        correct: (item.question.options as any[]).find((o: any) => {
          return o.weights && Object.values(o.weights).some((w: any) => w > 0);
        })?.key || "A"
      })),
      answers: responsesList.map(item => ({
        questionId: item.response.questionId,
        selectedOption: item.response.selectedOption,
        timeTaken: item.response.timeTaken,
        interactionData: item.response.interactionData
      })),
    };
  }

  static async getReport(req: SessionRequest, res: Response) {
    const { sessionId } = req.params;
    try {
      const enrichedPayload = await ReportController.compileReportPayload(sessionId);
      return res.status(200).json(enrichedPayload);
    } catch (err: any) {
      return res.status(404).json({ error: err.message });
    }
  }

  static async forceGenerate(req: SessionRequest, res: Response) {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ error: "sessionId is required." });

    try {
      const result = await ReportEngine.generateReport(sessionId);
      return res.status(200).json({ message: "Report compiled successfully.", report: result.report });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  static async getInterviewQuestions(req: SessionRequest, res: Response) {
    const { sessionId } = req.params;

    let questionsList = [];
    if (isDbConnected && db) {
      questionsList = await db.select().from(interviewQuestions).where(eq(interviewQuestions.sessionId, sessionId));
    } else {
      questionsList = inMemoryDb.interviewQuestions.filter((iq) => iq.sessionId === sessionId);
    }

    return res.status(200).json({ sessionId, interviewQuestions: questionsList });
  }

}

export class AdminController {
  static async getAnalytics(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    if (req.user.role !== "recruiter") return res.status(403).json({ error: "Forbidden. Recruiter access required." });

    try {
      const analytics = await AnalyticsService.getRecruiterAnalytics();
      return res.status(200).json({ analytics });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  static async getReports(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    if (req.user.role !== "recruiter") return res.status(403).json({ error: "Forbidden. Recruiter access required." });

    let list = [];
    if (isDbConnected && db) {
      list = await db.select().from(reports);
    } else {
      list = inMemoryDb.reports;
    }
    return res.status(200).json({ reports: list });
  }

  static async getCandidates(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    if (req.user.role !== "recruiter") return res.status(403).json({ error: "Forbidden. Recruiter access required." });

    try {
      const list = await AnalyticsService.getCandidateReports();
      return res.status(200).json({ candidates: list });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }
}

