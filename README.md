# ClassPulse

ClassPulse is a voice-first classroom learning check-in for Indian Science and Mathematics classes (6–10). A student joins with a class code and pseudonym, explains a concept aloud in English, Hindi, Marathi, or Konkani, reviews the editable transcript, and submits it. The teacher sees an alphabetical, per-checkpoint concept-coverage view—not marks, ranks, or a claim of certainty.

> **Honest Operational Status:** The local `rules-v1` deterministic assessment engine always works; OpenAI structured assessment requires `OPENAI_API_KEY`; server-side transcription requires `DEEPGRAM_API_KEY`. Konkani falls back transparently to Hindi backend transcription support and must be reviewed. No raw audio is stored by default.

---

## Design System & UI

ClassPulse features a modern, light-themed EdTech SaaS interface inspired by Linear and Notion:
- **Application Background:** `#F7F9FC`
- **Card Background:** `#FFFFFF`
- **Primary Action Green:** `#65BD45` (hover: `#54A937`)
- **Soft Green Accents:** `#EAF7E5` (borders: `#D1EFC9`)
- **Accessible Typography:** High-contrast text using *Plus Jakarta Sans* and *DM Sans*, 44px minimum touch targets, and full screen-reader ARIA labeling.

---

## Architecture Overview

```text
Android / Browser PWA (Light SaaS UI)
  ├─ Voice Checkpoint Creator (Teacher speaks lesson goal → question & objective)
  ├─ Student MediaRecorder (24kbps Opus WebM) → POST /api/voice/transcribe
  ├─ Editable Transcript (Web Speech fallback or typing) → POST /api/student/responses
  ├─ Interactive Teach-Back Loop (Fixed explanation → transfer scenario → attempt 2)
  └─ Offline LocalStorage Queue → automatic sync on reconnect
                                  │
React 18 + Vite ────────────── FastAPI ─────────── PostgreSQL (Production)
Teacher Dashboard               ├─ OpenAI Responses API + rules-v1 fallback
Ask ClassPulse (Voice)          ├─ Fixed read-only teacher tools (No free-form SQL)
Responses & Overrides           └─ Session Cookies + CSRF + cascading deletion
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full dataflow diagrams and security boundaries.

---

## Core Capabilities

1. **Teacher Creates a Voice-First Checkpoint:**
   - Tap one prominent microphone button and speak: *“Ask students why we need a common denominator.”*
   - Live editable transcript appears immediately.
   - Converts teacher speech into a student-friendly question and learning objective.
   - Auto-generates expected concepts and common misconceptions.
   - Generates a 6-character class code automatically.
2. **Minimal Voice-First Student Flow:**
   - Pseudonymous student IDs (e.g. `S01`, `Blue Kite`) without exposing real names on shared devices.
   - Large question text with Text-to-Speech replay button (`🔊`).
   - Large green microphone button with live recording animation.
   - Live editable transcript with clear Re-record, Edit, and Submit controls.
   - Clear typing fallback for noisy classrooms.
   - Multilingual support for English, Hindi, Marathi, and Konkani (with disclosed fallback).
   - Raw audio is discarded immediately after transcription; no student audio is retained on disk.
3. **Structured Explanation Assessment (Not Keyword Matching):**
   - OpenAI `gpt-4.1-mini` with strict JSON schema: `understanding_level` (`understood`, `partial`, `needs_support`), `concepts_understood`, `concepts_missing`, `misconception`, `evidence` (exact quotes from student transcript only), `confidence`, `needs_teacher_help`, `language_detected`, and `model_version`.
   - Never sends student names or IDs to LLMs.
   - Multilingual prompt injection defense.
   - Fallback to `rules-v1` on timeout, quota, or rate-limit.
   - Teacher can manually override any assessment with an audit reason note.
4. **Interactive Teach-Back Loop:**
   - For `partial` or `needs_support` students, immediately serves a short hand-authored explanation (e.g., pizza slices / measuring cups for fractions).
   - "Read aloud" text-to-speech option.
   - New transfer question testing the same concept in a different situation.
   - Captures a second voice explanation and shows resolution status (`resolved`, `partly_resolved`, `still_needs_support`).
   - Honestly labeled as template-based, not adaptively invented.
5. **Action-Driven Teacher Dashboard:**
   - Per-checkpoint switcher with deduplicated student counts.
   - Understood / Partly / Needs Support breakdown.
   - Top classroom misconceptions highlighted with counts.
   - Student explanations listed alphabetically (never ranked).
   - Single-tap actions: *Re-teach misconception*, *Start teach-back*, *Export CSV/PDF report*, *Close checkpoint*, *New voice checkpoint*.
6. **Ask ClassPulse (Voice & Text Assistant):**
   - Speaks answers aloud via Web Speech Synthesis.
   - Fixed, parameterized, read-only ORM queries (zero dynamic SQL).
   - Scoped strictly to the logged-in teacher’s own classrooms.
   - Handles queries such as:
     - *“Who needs help with fractions?”*
     - *“What was the biggest misconception?”*
     - *“How did Class 8 A do today?”*
     - *“Read the three biggest misconceptions.”*
7. **Mobile & Offline Reality:**
   - 360px minimum width layout with no horizontal table traps.
   - 44px minimum touch targets on all interactive controls.
   - Offline queue in localStorage automatically flushes pending answers on reconnect.

---

## Local Development Setup

Prerequisites: Node 20+, Python 3.13+, and modern browser.

```bash
# 1. Install frontend dependencies
npm ci

# 2. Install backend dependencies
python -m pip install -r backend/requirements.txt

# 3. Apply database schema migrations
cd backend
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

In a separate terminal:

```bash
# 4. Start frontend Vite development server (proxies /api to 8000)
npm run dev
```

---

## Environment Configuration

Copy `.env.example` to `.env` (never commit keys to git):

```env
ENVIRONMENT=development
DATABASE_URL=sqlite:///./classpulse.db
JWT_SECRET=replace-with-a-unique-64-character-random-secret-before-production
JWT_EXPIRY_MINUTES=120
CORS_ORIGINS=http://localhost:5173,http://localhost:8080
MAX_AUDIO_BYTES=6000000
STT_PROVIDER=deepgram
DEEPGRAM_API_KEY=
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4.1-mini
AI_TIMEOUT_SECONDS=12
AI_RETRIES=1
AI_CALLS_PER_CLASS_PER_HOUR=60
AI_MAX_COST_PER_CLASS_PER_DAY_USD=1.00
VITE_API_URL=/api
```

---

## Testing & Verification

Run the verified test suites:

```bash
# Frontend Unit Tests (Node native runner)
npm run test

# Frontend Production Build (Vite)
npm run build

# Backend Tests (Pytest with Python 3.13)
python -m pytest backend/tests -q
```

---

## Documentation & Pilot Links

- **Pitch & Product Story:** [docs/PITCH.md](docs/PITCH.md)
- **Four-Week Classroom Pilot Plan:** [docs/PILOT.md](docs/PILOT.md)
- **System Architecture:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Synthetic Evaluation Harness:** [docs/EVALUATION.md](docs/EVALUATION.md)
- **Security & Privacy Governance:** [SECURITY.md](SECURITY.md)
