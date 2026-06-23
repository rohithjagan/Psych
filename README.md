# AdaptAssess — Adaptive Psychometric Assessment Engine

A real-time, AI-augmented psychometric assessment platform that evaluates candidates across **10 behavioral dimensions** using adaptive question selection, multi-signal proctoring, and explainable scoring.

Built with a decoupled **React + Vite** frontend and a **Node.js + Express + TypeScript** backend, backed by **Supabase PostgreSQL** and orchestrated through a purpose-built engine pipeline.

---

## System Architecture

```mermaid
graph TB
    subgraph Client["Frontend — React + Vite"]
        UI["Assessment UI"]
        VP["Vision Proctor"]
        AP["Audio Proctor"]
        GM["Ghost Metrics"]
        NM["Network Monitor"]
    end

    subgraph Gateway["API Gateway — Express"]
        AUTH["JWT Auth Middleware"]
        RL["Rate Limiter"]
        SV["Session Validator"]
        HC["Health Check"]
    end

    subgraph Core["Engine Pipeline"]
        AE["Adaptive Engine"]
        QE["Question Engine"]
        QV["Validation Engine"]
        TE["Trait Engine"]
        CE["Contradiction Engine"]
        VE["Validity Engine"]
        RE["Report Engine"]
    end

    subgraph AI["AI Layer"]
        GEM["Gemini 2.0 Flash"]
        OAI["GPT-4o-mini"]
        SYN["Synthetic Generator"]
    end

    subgraph Data["Persistence"]
        PG["Supabase PostgreSQL"]
        MEM["In-Memory Store"]
    end

    UI -->|REST API| AUTH
    VP -->|Text Labels Only| AUTH
    AP -->|Text Labels Only| AUTH
    GM -->|Interaction Data| AUTH
    AUTH --> RL --> SV

    SV --> AE
    AE -->|Select Trait| QE
    QE -->|Generate| AI
    QE -->|Validate| QV
    SV --> TE
    TE --> CE
    CE --> VE
    VE --> RE

    GEM -.->|Primary| QE
    OAI -.->|Fallback| QE
    SYN -.->|Offline Fallback| QE

    Core --> PG
    Core -.->|Graceful Fallback| MEM
```

---

## Engine Pipeline — Per-Response Lifecycle

Every candidate response triggers a deterministic, transactional pipeline. No batch jobs. No async queues. Every state mutation happens within a single database transaction with `SELECT ... FOR UPDATE` row locking.

```mermaid
sequenceDiagram
    participant C as Candidate
    participant API as Express API
    participant RE as Response Service
    participant TE as Trait Engine
    participant CE as Contradiction Engine
    participant VE as Validity Engine
    participant AE as Adaptive Engine
    participant QE as Question Engine
    participant AI as AI Service
    participant DB as PostgreSQL

    C->>API: POST /response {sessionId, questionId, selectedOption, timeTaken}
    API->>RE: submitResponse()

    Note over RE,DB: BEGIN TRANSACTION (SELECT FOR UPDATE on session row)

    RE->>DB: INSERT response record
    RE->>TE: updateTraits(sessionId, weights)
    TE->>DB: Atomic score += delta, confidence recalc

    RE->>CE: evaluateContradictions(sessionId)
    CE->>DB: Pairwise weight comparison across same-trait responses
    CE-->>DB: INSERT contradiction (if detected)

    RE->>VE: updateValidityIndex(sessionId)
    VE->>DB: Compute deductions → store validity score

    RE->>DB: Increment session progress counters

    Note over RE,DB: COMMIT TRANSACTION

    RE-->>API: {validityIndex, attemptedCount}
    API-->>C: 200 OK

    C->>API: POST /question/next {sessionId}
    API->>AE: selectNextTrait(sessionId)
    AE->>DB: Fetch scores, confidence, contradictions
    AE-->>QE: targetTrait (highest priority)

    QE->>AI: generateScenarioQuestion(trait, category)
    AI-->>QE: Generated question
    QE->>QE: QuestionValidationEngine.validate()
    QE->>DB: INSERT validated question
    QE-->>API: question payload
    API-->>C: 200 OK {question}
```

---

## Adaptive Trait Selection

The system does not follow a fixed question order. The `AdaptiveEngine` computes a priority score for each of the 10 behavioral traits on every question cycle:

```
Priority = Uncertainty × Evidence Gap × Contradiction Potential
```

| Factor | Formula | Purpose |
|--------|---------|---------|
| **Uncertainty** | `max(0.1, 1.0 − confidence)` | Traits with low confidence get more questions |
| **Evidence Gap** | `max(0.5, limit − evidenceCount)` | Traits with fewer data points are prioritized |
| **Contradiction Potential** | `1.0 + contradictionScore` | Contradicted traits trigger follow-up probing |

The trait with the highest composite priority is targeted next. This guarantees that the assessment converges on stable trait profiles within 30 questions, rather than requiring 50–100 questions with linear delivery.

---

## Implementation Analysis — Why This Architecture

There are multiple valid approaches to building a psychometric assessment system. Below is a comparison of the three most common architectures and why the current approach was chosen.

### Approach 1: MCP-Based (Model Context Protocol) Tool Orchestration

In an MCP architecture, you'd expose assessment functions as tools (e.g., `get_next_question`, `score_response`, `generate_report`) and let an LLM orchestrate the entire session flow through tool-calling.

**Why it was not chosen:**
- Every single interaction (question selection, scoring, contradiction checking) would require an LLM round-trip. At 30 questions per session, that's 90–120 LLM calls per candidate — at roughly $0.01–0.03 per call, that's $0.90–3.60 per assessment. At 10,000 candidates/month, you're looking at $9,000–36,000/month in inference costs alone.
- MCP tool orchestration introduces non-deterministic latency (500ms–3s per tool call). Psychometric assessments require sub-200ms response times to avoid disrupting candidate flow.
- The LLM becomes a single point of failure. If the provider has an outage (which happens), every active session stalls.
- Psychometric scoring must be deterministic and auditable. An LLM deciding whether to apply a +3 or +2 weight based on "context" would violate test-retest reliability — a hard requirement in industrial/organizational psychology.

### Approach 2: Fine-Tuned LLM for Question Generation + Scoring

You'd fine-tune a model on psychometric question banks and use it both to generate questions and to evaluate responses, essentially replacing the engine pipeline with a single model.

**Why it was not chosen:**
- Fine-tuning requires 5,000–50,000 labeled psychometric scenarios with validated trait weights. Creating this dataset requires licensed I/O psychologists at $150–300/hour. The dataset alone could cost $50,000–200,000.
- A fine-tuned model can still hallucinate weights, produce biased scenarios, or generate clinically inappropriate content. You'd need the same validation pipeline we already have — so the fine-tuned model adds cost without removing complexity.
- Model retraining is required every time you add a new trait, modify weight ranges, or update the scenario category list. With the engine approach, these are config changes.
- Regulatory compliance (EEOC, GDPR) requires explainable scoring. A fine-tuned model's internal reasoning is opaque; our engine pipeline produces a full audit trail with explicit formulas.

### Approach 3: Static Question Bank (Traditional CBT)

Pre-author 300–500 questions, store them in a database, and serve them in a fixed or semi-random order. Score using a static key.

**Why it was not chosen:**
- Static banks are trivially defeated. Once a candidate shares the question set (and they will), every subsequent assessment is compromised.
- No adaptivity means every candidate gets the same questions regardless of their emerging trait profile. This wastes 40–60% of questions on traits where confidence is already high.
- Adding new scenarios requires manual authoring, expert review, and redeployment. The current system generates unlimited unique questions on-demand.

### Current Approach: Deterministic Engine Pipeline + LLM-Augmented Generation

The system uses a **deterministic engine pipeline** for all scoring, validation, and session management, while using LLMs **only** for question text generation — a task where hallucination risk is contained by the `QuestionValidationEngine`.

| Concern | How it's handled |
|---------|-----------------|
| **Cost** | LLM is used only for question text generation (~1 call per question). Scoring, contradiction detection, and validity computation are pure math. Total LLM cost: ~$0.03/assessment |
| **Reliability** | Three-tier fallback: Gemini → OpenAI → Synthetic Generator → Static Templates. The system works fully offline |
| **Determinism** | All trait scores use explicit formulas (`score += delta`, `confidence = 0.1 + evidenceCount × 0.18`). Same inputs always produce same outputs |
| **Auditability** | Every response, weight application, contradiction flag, and validity deduction is persisted with timestamps |
| **Scalability** | Stateless Express API. Session state lives in PostgreSQL. Horizontal scaling is trivial |

---

## Tech Stack

### Backend
| Layer | Technology | Role |
|-------|-----------|------|
| Runtime | Node.js + TypeScript | Type-safe server logic |
| Framework | Express 4 | REST API routing, middleware pipeline |
| ORM | Drizzle ORM | Type-safe PostgreSQL queries, migrations |
| Database | Supabase PostgreSQL | Primary persistence with RLS policies |
| Auth | JWT (jsonwebtoken) + bcryptjs | Stateless authentication, password hashing |
| Validation | Zod | Runtime request schema validation |
| AI Providers | Gemini 2.0 Flash, GPT-4o-mini | Question text generation (not scoring) |
| Security | Helmet, CORS, express-rate-limit | HTTP hardening, brute-force protection |

### Frontend
| Layer | Technology | Role |
|-------|-----------|------|
| Framework | React 19 + Vite 7 | Component rendering, HMR dev server |
| Styling | Tailwind CSS 4 | Utility-first responsive layout |
| Charts | Recharts | Radar charts, bar charts for trait visualization |
| Animation | Framer Motion | Page transitions, micro-interactions |
| Vision | MediaPipe Tasks Vision | Client-side face detection, gaze tracking |
| PDF | jsPDF + html2canvas | Client-side report export |
| Icons | Lucide React | Consistent icon system |

### Infrastructure
| Concern | Solution |
|---------|----------|
| Hosting (Backend) | Render / Railway / AWS App Runner |
| Hosting (Frontend) | Vercel / Netlify (static build) |
| Database | Supabase (managed PostgreSQL) |
| Migrations | Drizzle Kit (`drizzle-kit push`) |

---

## The 10 Behavioral Dimensions

| # | Trait | What It Measures |
|---|-------|-----------------|
| 1 | Integrity | Ethical decision-making and honesty under pressure |
| 2 | Ownership | Accountability and initiative when things go wrong |
| 3 | Adaptability | Response to unexpected change and disrupted plans |
| 4 | Resilience | Recovery from setbacks and sustained motivation |
| 5 | Communication | Clarity, transparency, and constructive dialogue |
| 6 | Teamwork | Collaboration, conflict mediation, and collective focus |
| 7 | Critical Thinking | Fact-verification, source evaluation, and bias awareness |
| 8 | Decision Quality | Balancing short-term outcomes with long-term impact |
| 9 | Learning Agility | Speed and willingness to acquire new skills |
| 10 | Emotional Regulation | Composure and constructive response under frustration |

---

## Privacy-First Proctoring

All proctoring runs **client-side**. Raw camera frames and audio streams are never uploaded. The backend receives only text-classification labels:

```
TAB_SWITCH | WINDOW_BLUR | LOOK_AWAY | NO_FACE | MULTI_FACE
PHONE_DETECTED | BOOK_DETECTED | BACKGROUND_SPEECH
```

Each event type carries a specific validity deduction (e.g., `TAB_SWITCH = −0.05`, `PHONE_DETECTED = −0.10`), capped per category to prevent a single anomaly from invalidating the entire assessment.

---

## Report Output

The report engine compiles:

- **Executive Summary** — Archetype classification (e.g., "The Ethical Guardian"), verdict (Strong Match / Conditional / Weak Match), and composite score
- **10-Axis Trait Radar** — Visual distribution of all behavioral scores
- **Big Five Mapping** — Computed Conscientiousness, Agreeableness, Neuroticism, Openness, Extraversion from the 10-trait model
- **MBTI Indicator** — Derived from trait score thresholds
- **Emotional Intelligence Score** — Based on Emotional Regulation evidence
- **Situational Judgment Score** — Average of Decision Quality and Critical Thinking
- **Question-by-Question Review** — Government-exam style: candidate's choice vs. ideal choice, with psychometric explanation
- **AI-Generated Follow-Up Questions** — Behavioral interview questions targeting the 3 weakest traits
- **Proctoring Summary** — Focus breaches, audio anomalies, gaze deviations, device detections

---

## Folder Structure

```
Psych/
├── backend/                  # Node.js + Express TypeScript API
│   ├── src/
│   │   ├── config/           # Environment variable loader
│   │   ├── controllers/      # Route handlers (Auth, Session, Question, Response, Report, Admin)
│   │   ├── db/               # Drizzle schema, connection, seed scripts
│   │   ├── engines/          # Core psychometric engines (Adaptive, Trait, Contradiction, Validity, Report, QuestionValidation)
│   │   ├── middleware/       # JWT auth, rate limiting, session validation, Supabase adapter
│   │   ├── routes/           # REST API route definitions
│   │   ├── services/         # AI, Mail, Session, Response, Proctor, Analytics services
│   │   ├── tests/            # Integration and simulation tests
│   │   ├── types/            # TypeScript type definitions
│   │   └── app.ts            # Server entrypoint
│   ├── drizzle/              # SQL migration files
│   ├── supabase/             # Supabase edge function config
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                 # React + Vite SPA
│   ├── src/
│   │   ├── components/       # LiveTest, ResultsDashboard, RecruiterDashboard, Login, Proctors
│   │   ├── hooks/            # useGhostMetrics, useVisionSurveillance, useNetworkMonitor
│   │   ├── services/         # HTTP API client
│   │   ├── workers/          # Vision processing web worker
│   │   ├── assets/           # Static assets
│   │   └── App.jsx           # Root component and routing
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

---

## Local Development

### Prerequisites
- Node.js ≥ 18
- PostgreSQL (via Supabase or local)
- Gemini API key (optional — system works without it)

### Setup

```bash
# Backend
cd backend
cp .env.example .env    # Configure DATABASE_URL, JWT_SECRET, etc.
npm install
npm run db:push         # Apply schema to database
npx tsx src/db/seed.ts  # Seed question templates
npm run dev             # Starts on :4000

# Frontend
cd frontend
npm install
npm run dev             # Starts on :5173
```

### Environment Variables

**Backend (`backend/.env`):**
```env
PORT=4000
NODE_ENV=development
DATABASE_URL=postgresql://...
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_key        # Optional
OPENAI_API_KEY=your_openai_key        # Optional fallback
SUPABASE_URL=https://...supabase.co
SUPABASE_SECRET_KEY=your_secret_key
```

**Frontend (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:4000/api/v1
```

### Run Integration Test
```bash
cd backend
npm run simulate
```

---

## Deployment

| Phase | Target | Command | Output |
|-------|--------|---------|--------|
| Database | Supabase | `npm run db:push` + `npx tsx src/db/seed.ts` | Schema + seed data |
| Backend | Render / Railway | Build: `npm run build` → Start: `npm start` | `node dist/app.js` on PORT |
| Frontend | Vercel / Netlify | Build: `npm run build` → Output: `dist/` | Static SPA |

Set `VITE_API_URL` on the frontend deployment to point to the production backend URL.

---

## License

MIT
