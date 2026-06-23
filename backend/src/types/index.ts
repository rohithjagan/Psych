// Core Behavioral Traits to Model
export type BehavioralTrait =
  | "Integrity"
  | "Ownership"
  | "Adaptability"
  | "Resilience"
  | "Communication"
  | "Teamwork"
  | "CriticalThinking"
  | "DecisionQuality"
  | "LearningAgility"
  | "EmotionalRegulation";

export const BEHAVIORAL_TRAITS: BehavioralTrait[] = [
  "Integrity",
  "Ownership",
  "Adaptability",
  "Resilience",
  "Communication",
  "Teamwork",
  "CriticalThinking",
  "DecisionQuality",
  "LearningAgility",
  "EmotionalRegulation"
];

// Subtraits for reference or detailed tracking
export type SubTrait =
  | "Accountability"
  | "Empathy"
  | "ConflictResolution"
  | "StressTolerance"
  | "Initiative"
  | "Cooperation"
  | "Persistence"
  | "Honesty"
  | "Responsibility"
  | "AmbiguityHandling";

// Scenario Categories
export type ScenarioCategory =
  | "Family"
  | "Friends"
  | "Financial Decisions"
  | "Ethics"
  | "Promises"
  | "Community"
  | "Responsibilities"
  | "Unexpected Problems"
  | "Conflict Resolution"
  | "Helping Others"
  | "Decision Making"
  | "Time Management"
  | "Trust"
  | "Cooperation"
  | "Resource Sharing";

export const SCENARIO_CATEGORIES: ScenarioCategory[] = [
  "Family",
  "Friends",
  "Financial Decisions",
  "Ethics",
  "Promises",
  "Community",
  "Responsibilities",
  "Unexpected Problems",
  "Conflict Resolution",
  "Helping Others",
  "Decision Making",
  "Time Management",
  "Trust",
  "Cooperation",
  "Resource Sharing"
];

// Question Structure
export interface QuestionOption {
  key: "A" | "B" | "C" | "D";
  text: string;
  weights: Partial<Record<BehavioralTrait, number>>; // Hidden weights, e.g., { Integrity: 2, Ownership: 1 }
}

export interface QuestionData {
  id: string;
  scenario: string;
  targetTrait: BehavioralTrait;
  difficulty: "easy" | "medium" | "hard";
  options: QuestionOption[];
  category: ScenarioCategory;
}

// Psychometric States
export interface TraitScoreState {
  score: number;        // Clamped 0.0 - 100.0
  evidenceCount: number; // Increment count
}

export interface TraitConfidenceState {
  confidence: number;   // Clamped 0.0 - 1.0
}

export interface PsychometricSessionState {
  traits: Record<BehavioralTrait, TraitScoreState>;
  confidence: Record<BehavioralTrait, TraitConfidenceState>;
}

// Validity Ratings
export type ValidityLevel = "Low" | "Moderate" | "High";

export interface ValidityIndexState {
  validityIndex: number; // 0.0 - 1.0
  level: ValidityLevel;
}

// Proctoring Categories (Text event logging only, strictly non-biometric)
export type ProctorEventType =
  | "MULTI_FACE"
  | "PHONE_DETECTED"
  | "BOOK_DETECTED"
  | "LOOK_AWAY"
  | "NO_FACE"
  | "TAB_SWITCH"
  | "WINDOW_BLUR"
  | "BACKGROUND_SPEECH";

export const PROCTOR_EVENT_TYPES: ProctorEventType[] = [
  "MULTI_FACE",
  "PHONE_DETECTED",
  "BOOK_DETECTED",
  "LOOK_AWAY",
  "NO_FACE",
  "TAB_SWITCH",
  "WINDOW_BLUR",
  "BACKGROUND_SPEECH"
];

export interface ProctorEventPayload {
  event: ProctorEventType;
  timestamp: string; // ISO String
  metadata?: Record<string, any>;
}

// Question Validation Result
export interface QuestionValidationResult {
  approved: boolean;
  qualityScore: number;
  reasons?: string[];
}

// Recruiter Analytics Types
export interface RecruiterAnalytics {
  averageValidity: number;
  averageIntegrity: number;
  topStrengths: string[];
  commonDevelopmentAreas: string[];
  assessmentCompletionRate: number;
}
