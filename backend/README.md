# AdaptAssess Backend Engine

AdaptAssess is a generalized, adaptive psychometric assessment platform. This is the production-grade, highly secure TypeScript backend engine designed to run independently or connect to a Supabase PostgreSQL instance.

It manages the assessment lifecycle, implements dynamic question generation, validates questions for bias/desirability, calculates latent behavioral traits, maps patterns to identify response contradictions, evaluates response validity, handles strictly non-biometric proctoring logs, and creates explainable recruiter dashboards.

---

## Technical Stack & Architecture

- **Core**: Node.js, Express.js, TypeScript
- **Database**: Supabase PostgreSQL + Drizzle ORM
- **Security**: JWT Validation, CORS, Helmet, express-rate-limit, Zod schemas, Supabase Row Level Security (RLS)
- **AI Integrations**: Native fetch integrations for Google Gemini 1.5 Flash or OpenAI GPT models, with a template-driven fallback bank.

---

## Dynamic Psychometric Engines

### 1. Adaptive Question Selection (`AdaptiveEngine.ts`)
Avoids random question sequences. It selects the next behavioral trait to evaluate using:
$$\text{Priority} = \text{Uncertainty} \times \text{Evidence Gap} \times \text{Contradiction Potential}$$
- **Uncertainty**: $1.0 - \text{Confidence}$ (prioritizes areas where scores are unestablished).
- **Evidence Gap**: $\max(0.5, \text{Target Quota} - \text{Evidence Count})$ (favors under-sampled traits).
- **Contradiction Potential**: $1.0 + \text{Contradiction Score}$ (prioritizes traits exhibiting patterns of inconsistency).

### 2. Trait Score Increments (`TraitEngine.ts`)
Maintains scores (0–100) and confidence values (0.0–1.0) for ten core behavioral traits. Option selections carry hidden weight indicators (e.g., `A -> Integrity +2, Ownership +1`). Updates are applied incrementally, and all results are clamped.

### 3. Contradiction Evaluator (`ContradictionEngine.ts`)
Compares candidate response weights on the same trait. A contradiction is flagged when a candidate selects a highly positive option ($\ge 1.5$) in one scenario and a highly negative option ($\le -1.5$) in another.

### 4. Validity Index Indicator (`ValidityEngine.ts`)
Applies deterministic, explainable deductions starting from 1.0 down to 0.0:
- **Contradictions**: $-0.15$ per flag (capped at $0.45$).
- **Response Speed**: $-0.10$ for rapid submissions under 3 seconds (capped at $0.30$).
- **Proctor events**: Deducts $-0.05$ for look-away/tab-switch, and $-0.10$ for mobile device detection (capped at $0.50$ total).
- **Uniformity pattern**: $-0.20$ if the candidate picks the exact same option letter 5 times in a row.
- **Index levels**: Low (0.0–0.49), Moderate (0.50–0.75), High (0.76–1.00). *No emotional or clinical labels are ever generated.*

### 5. Proctor Logger (`ProctorService.ts`)
Stores only text logs of anomalies (e.g., `TAB_SWITCH`, `LOOK_AWAY`). In compliance with strict privacy regulations, **no raw video, raw audio, screenshots, face embeddings, or image frames are accepted or persisted.**

---

## Directory Map

```
src/
├── config/             # Environment setup and configurations
├── db/                 # Drizzle Schemas, DB connection, and seed scripts
├── middleware/         # Auth, Rate limiting, Session checker, Logging, Errors
├── types/              # Unified TypeScript types and enums
├── engines/            # Psychometric, Adaptive, Validator, and Report engines
├── services/           # DB wrapper transactions, AI generators, and Analytics
├── controllers/        # Express REST API handlers (Zod validated)
├── routes/             # REST Route mappings
└── app.ts              # Main Express server bootstrapper
```

---

## Local Setup & Installation

### 1. Clone & Install Dependencies
Ensure you have Node.js (v18+) installed.
```bash
npm install
```

### 2. Set Environment Variables
Copy `.env.example` to `.env` and adjust the variables:
```bash
cp .env.example .env
```
*Note: If no database or AI key is supplied, the server automatically boots in a resilient In-Memory + Local Template fallback mode, allowing you to run, test, and demonstrate immediately.*

### 3. Seed Database templates (If database is connected)
```bash
npm run db:push
npx tsx src/db/seed.ts
```

### 4. Start Development Server
```bash
npm run dev
```

---

## Verification & Simulation

We provide an end-to-end integration and simulation script that runs a complete candidate test journey from signup to final evaluation report.

To run the simulation:
```bash
npm run simulate
```
This script will:
1. Start a temporary Express server.
2. Sign up a new user via `/api/auth/signup`.
3. Start an assessment session via `/api/session/start`.
4. Loop through 5 adaptive questions using `/api/question/next` and `/api/response`.
5. Trigger proctor events via `/api/proctor/event` (monitoring tab-switches).
6. Complete the session via `/api/session/end`.
7. Retrieve the compiled psychometric report and follow-up recruiter questions.
8. Fetch administrative dashboard analytics.
9. Shutdown the temporary server.
