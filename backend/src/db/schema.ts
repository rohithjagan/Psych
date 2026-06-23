import { pgTable, uuid, text, varchar, integer, boolean, timestamp, jsonb, real, index, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// 1. Users Table
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  role: varchar("role", { length: 50 }).default("candidate").notNull(),
  passwordHash: varchar("password_hash", { length: 255 }), // for custom testing signup/login
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 2. Sessions Table
export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  currentQuestionId: uuid("current_question_id"), // NULL if no active question
  currentQuestionIndex: integer("current_question_index").default(1).notNull(),
  attemptedCount: integer("attempted_count").default(0).notNull(),
  completed: boolean("completed").default(false).notNull(),
  metadata: jsonb("metadata").$type<Record<string, any>>().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("idx_sessions_user_id").on(table.userId),
}));

// 3. Questions Table (session-specific generated questions)
export const questions = pgTable("questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }).notNull(),
  scenario: text("scenario").notNull(),
  targetTrait: varchar("target_trait", { length: 100 }).notNull(),
  difficulty: varchar("difficulty", { length: 50 }).notNull(), // easy, medium, hard
  options: jsonb("options").$type<Array<{
    key: string; // A, B, C, D
    text: string;
    weights: Record<string, number>; // e.g. { "Integrity": 2, "Ownership": 1 }
  }>>().notNull(),
  validationScore: real("validation_score").default(1.0).notNull(),
  approved: boolean("approved").default(true).notNull(),
  category: varchar("category", { length: 100 }).notNull(), // e.g. Trust, Ethics
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  sessionIdIdx: index("idx_questions_session_id").on(table.sessionId),
}));

// 4. Question Templates Table (static template bank for fallback)
export const questionTemplates = pgTable("question_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  scenario: text("scenario").notNull(),
  targetTrait: varchar("target_trait", { length: 100 }).notNull(),
  difficulty: varchar("difficulty", { length: 50 }).default("medium").notNull(),
  options: jsonb("options").$type<Array<{
    key: string;
    text: string;
    weights: Record<string, number>;
  }>>().notNull(),
  category: varchar("category", { length: 100 }).notNull(),
});

// 5. Responses Table
export const responses = pgTable("responses", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }).notNull(),
  questionId: uuid("question_id").references(() => questions.id).notNull(),
  selectedOption: varchar("selected_option", { length: 10 }).notNull(), // A, B, C, D
  timeTaken: integer("time_taken").notNull(), // milliseconds
  interactionData: jsonb("interaction_data").$type<Record<string, any>>().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  sessionIdIdx: index("idx_responses_session_id").on(table.sessionId),
  questionIdIdx: index("idx_responses_question_id").on(table.questionId),
}));

// 6. Trait Scores Table
export const traitScores = pgTable("trait_scores", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }).notNull(),
  traitName: varchar("trait_name", { length: 100 }).notNull(),
  score: real("score").default(50.0).notNull(), // 0.0 to 100.0
  evidenceCount: integer("evidence_count").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  sessionIdIdx: index("idx_trait_scores_session_id").on(table.sessionId),
  uniqueSessionTrait: unique("unique_session_trait").on(table.sessionId, table.traitName),
}));

// 7. Trait Confidence Table
export const traitConfidence = pgTable("trait_confidence", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }).notNull(),
  traitName: varchar("trait_name", { length: 100 }).notNull(),
  confidence: real("confidence").default(0.1).notNull(), // 0.0 to 1.0
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  sessionIdIdx: index("idx_trait_confidence_session_id").on(table.sessionId),
  uniqueSessionTraitConf: unique("unique_session_trait_conf").on(table.sessionId, table.traitName),
}));

// 8. Contradictions Table
export const contradictions = pgTable("contradictions", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }).notNull(),
  traitName: varchar("trait_name", { length: 100 }).notNull(),
  description: text("description").notNull(),
  score: real("score").default(0.0).notNull(), // discrepancy level
  responseIdA: uuid("response_id_a").references(() => responses.id, { onDelete: "cascade" }),
  responseIdB: uuid("response_id_b").references(() => responses.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  sessionIdIdx: index("idx_contradictions_session_id").on(table.sessionId),
  responseIdAIdx: index("idx_contradictions_response_id_a").on(table.responseIdA),
  responseIdBIdx: index("idx_contradictions_response_id_b").on(table.responseIdB),
}));

// 9. Validity Scores Table
export const validityScores = pgTable("validity_scores", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }).notNull().unique(),
  validityIndex: real("validity_index").default(1.0).notNull(), // 0.0 to 1.0
  level: varchar("level", { length: 50 }).default("High").notNull(), // Low, Moderate, High
  contradictionCount: integer("contradiction_count").default(0).notNull(),
  proctorAlertCount: integer("proctor_alert_count").default(0).notNull(),
  timingFlagsCount: integer("timing_flags_count").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  sessionIdIdx: index("idx_validity_scores_session_id").on(table.sessionId),
}));

// 10. Proctor Events Table (strictly non-biometric event logging)
export const proctorEvents = pgTable("proctor_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }).notNull(),
  event: varchar("event", { length: 100 }).notNull(), // e.g. MULTI_FACE, TAB_SWITCH
  timestamp: timestamp("timestamp").notNull(),
  metadata: jsonb("metadata").$type<Record<string, any>>().default({}),
}, (table) => ({
  sessionIdIdx: index("idx_proctor_events_session_id").on(table.sessionId),
}));

// 11. Reports Table
export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }).notNull().unique(),
  validityIndex: real("validity_index").notNull(),
  validityLevel: varchar("validity_level", { length: 50 }).notNull(),
  narrativeSummary: text("narrative_summary").notNull(),
  strengths: jsonb("strengths").$type<string[]>().notNull(),
  developmentAreas: jsonb("development_areas").$type<string[]>().notNull(),
  radarAxes: jsonb("radar_axes").$type<Record<string, number>>().notNull(),
  reportVersion: varchar("report_version", { length: 20 }).default("1.0").notNull(),
  traitModelVersion: varchar("trait_model_version", { length: 20 }).default("2.0").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  sessionIdIdx: index("idx_reports_session_id").on(table.sessionId),
}));

// 12. Report Summaries Table
export const reportSummaries = pgTable("report_summaries", {
  id: uuid("id").primaryKey().defaultRandom(),
  reportId: uuid("report_id").references(() => reports.id, { onDelete: "cascade" }).notNull(),
  summaryText: text("summary_text").notNull(),
  audience: varchar("audience", { length: 50 }).notNull(), // recruiter, hiring_manager
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  reportIdIdx: index("idx_report_summaries_report_id").on(table.reportId),
}));

// 13. Interview Questions Table (recruiter follow-up recommendations)
export const interviewQuestions = pgTable("interview_questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }).notNull(),
  reportId: uuid("report_id").references(() => reports.id, { onDelete: "cascade" }).notNull(),
  traitName: varchar("trait_name", { length: 100 }).notNull(),
  questionText: text("question_text").notNull(),
  standardAnswers: text("standard_answers"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  sessionIdIdx: index("idx_interview_questions_session_id").on(table.sessionId),
  reportIdIdx: index("idx_interview_questions_report_id").on(table.reportId),
}));

// 14. Audit Logs Table
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id"),
  action: varchar("action", { length: 255 }).notNull(),
  targetTable: varchar("target_table", { length: 100 }),
  details: jsonb("details").$type<Record<string, any>>().default({}),
  ipAddress: varchar("ip_address", { length: 100 }),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("idx_audit_logs_user_id").on(table.userId),
}));

// --- Relations Setup ---

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
  questions: many(questions),
  responses: many(responses),
  traitScores: many(traitScores),
  traitConfidence: many(traitConfidence),
  contradictions: many(contradictions),
  validityScores: many(validityScores),
  proctorEvents: many(proctorEvents),
  reports: many(reports),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  session: one(sessions, { fields: [questions.sessionId], references: [sessions.id] }),
}));

export const responsesRelations = relations(responses, ({ one }) => ({
  session: one(sessions, { fields: [responses.sessionId], references: [sessions.id] }),
  question: one(questions, { fields: [responses.questionId], references: [questions.id] }),
}));

export const reportsRelations = relations(reports, ({ one, many }) => ({
  session: one(sessions, { fields: [reports.sessionId], references: [sessions.id] }),
  summaries: many(reportSummaries),
  interviewQuestions: many(interviewQuestions),
}));
