-- AdaptAssess Database Schema Setup
-- Run this in the Supabase SQL Editor to provision the database tables, indices, and RLS policies.

-- 1. Create Core Tables

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255),
  role VARCHAR(50) NOT NULL DEFAULT 'candidate',
  password_hash VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  current_question_id UUID,
  current_question_index INT NOT NULL DEFAULT 1,
  attempted_count INT NOT NULL DEFAULT 0,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  scenario TEXT NOT NULL,
  target_trait VARCHAR(100) NOT NULL,
  difficulty VARCHAR(50) NOT NULL,
  options JSONB NOT NULL,
  validation_score REAL NOT NULL DEFAULT 1.0,
  approved BOOLEAN NOT NULL DEFAULT TRUE,
  category VARCHAR(100) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS question_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario TEXT NOT NULL,
  target_trait VARCHAR(100) NOT NULL,
  difficulty VARCHAR(50) NOT NULL DEFAULT 'medium',
  options JSONB NOT NULL,
  category VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_option VARCHAR(10) NOT NULL,
  time_taken INT NOT NULL,
  interaction_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS trait_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  trait_name VARCHAR(100) NOT NULL,
  score REAL NOT NULL DEFAULT 50.0,
  evidence_count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS trait_confidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  trait_name VARCHAR(100) NOT NULL,
  confidence REAL NOT NULL DEFAULT 0.1,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS contradictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  trait_name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  score REAL NOT NULL DEFAULT 0.0,
  response_id_a UUID REFERENCES responses(id) ON DELETE SET NULL,
  response_id_b UUID REFERENCES responses(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS validity_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  validity_index REAL NOT NULL DEFAULT 1.0,
  level VARCHAR(50) NOT NULL DEFAULT 'High',
  contradiction_count INT NOT NULL DEFAULT 0,
  proctor_alert_count INT NOT NULL DEFAULT 0,
  timing_flags_count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS proctor_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  event VARCHAR(100) NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  validity_index REAL NOT NULL,
  validity_level VARCHAR(50) NOT NULL,
  narrative_summary TEXT NOT NULL,
  strengths JSONB NOT NULL,
  development_areas JSONB NOT NULL,
  radar_axes JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS report_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  summary_text TEXT NOT NULL,
  audience VARCHAR(50) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS interview_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  trait_name VARCHAR(100) NOT NULL,
  question_text TEXT NOT NULL,
  standard_answers TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(255) NOT NULL,
  target_table VARCHAR(100),
  details JSONB DEFAULT '{}'::jsonb,
  ip_address VARCHAR(100),
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Indices for Performance Tuning

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_questions_session_id ON questions(session_id);
CREATE INDEX IF NOT EXISTS idx_responses_session_id ON responses(session_id);
CREATE INDEX IF NOT EXISTS idx_trait_scores_session_id ON trait_scores(session_id);
CREATE INDEX IF NOT EXISTS idx_trait_confidence_session_id ON trait_confidence(session_id);
CREATE INDEX IF NOT EXISTS idx_contradictions_session_id ON contradictions(session_id);
CREATE INDEX IF NOT EXISTS idx_validity_scores_session_id ON validity_scores(session_id);
CREATE INDEX IF NOT EXISTS idx_proctor_events_session_id ON proctor_events(session_id);
CREATE INDEX IF NOT EXISTS idx_reports_session_id ON reports(session_id);
CREATE INDEX IF NOT EXISTS idx_interview_questions_session_id ON interview_questions(session_id);

-- 3. Enable Supabase Row Level Security (RLS)

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE trait_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE trait_confidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE contradictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE validity_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE proctor_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- 4. Declare RLS Access Policies

-- Users: Users can read and update their own user profile rows
CREATE POLICY user_self_access ON users
  FOR ALL
  USING (auth.uid() = id);

-- Sessions: Candidates can query/insert their own sessions, admin role/recruiters can read all
CREATE POLICY session_candidate_access ON sessions
  FOR ALL
  USING (auth.uid() = user_id OR auth.jwt() ->> 'role' = 'recruiter');

-- Questions: Candidates can read questions assigned to their own sessions
CREATE POLICY question_session_access ON questions
  FOR ALL
  USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid()) 
    OR auth.jwt() ->> 'role' = 'recruiter'
  );

-- Responses: Candidates can submit and view answers to their sessions
CREATE POLICY response_session_access ON responses
  FOR ALL
  USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid())
    OR auth.jwt() ->> 'role' = 'recruiter'
  );

-- Trait Scores & Confidence: Candidates and recruiters can read trait data
CREATE POLICY trait_scores_session_access ON trait_scores
  FOR ALL
  USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid())
    OR auth.jwt() ->> 'role' = 'recruiter'
  );

CREATE POLICY trait_confidence_session_access ON trait_confidence
  FOR ALL
  USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid())
    OR auth.jwt() ->> 'role' = 'recruiter'
  );

-- Contradictions: Recruiters can view all contradictions, candidates can read their own
CREATE POLICY contradictions_session_access ON contradictions
  FOR ALL
  USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid())
    OR auth.jwt() ->> 'role' = 'recruiter'
  );

-- Validity Scores: Recruiters can view all validity records, candidates can read their own
CREATE POLICY validity_scores_session_access ON validity_scores
  FOR ALL
  USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid())
    OR auth.jwt() ->> 'role' = 'recruiter'
  );

-- Proctor Events: Candidates can write logs, recruiters can read them
CREATE POLICY proctor_events_session_access ON proctor_events
  FOR ALL
  USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid())
    OR auth.jwt() ->> 'role' = 'recruiter'
  );

-- Reports & Summaries & Interview Questions: Accessible to owners and recruiters
CREATE POLICY reports_session_access ON reports
  FOR ALL
  USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid())
    OR auth.jwt() ->> 'role' = 'recruiter'
  );

CREATE POLICY interview_questions_session_access ON interview_questions
  FOR ALL
  USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid())
    OR auth.jwt() ->> 'role' = 'recruiter'
  );
