# ClassPulse — Architecture Specification

## System Architecture Diagram

```text
┌────────────────────────────────────────────────────────────────────────┐
│                     Client Tier (Mobile PWA & Web)                     │
│  - React 18 + Vite (Production Light-Themed SaaS Design)               │
│  - Web Audio / MediaRecorder (24kbps Opus WebM voice capture)          │
│  - Browser Web Speech Recognition & SpeechSynthesis TTS                │
│  - LocalStorage Offline Sync Queue (auto-retry on reconnection)        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTPS (JSON / FormData)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│               FastAPI Application Tier (Port 8000 / Proxy)             │
│  ├── Security & Auth Boundary:                                         │
│  │   - HTTP-only JWT Cookie Session + CSRF double-submit token         │
│  │   - Teacher-owned class scoping & student pseudonymous sessions     │
│  │   - Security Headers (CSP, Permissions-Policy, HSTS, No-Sniff)      │
│  │                                                                     │
│  ├── Voice & Transcription Pipeline:                                   │
│  │   - In-memory audio validation (WebM/WAV/OGG, <=6MB cap)            │
│  │   - Deepgram Nova-3 REST integration / Browser fallback             │
│  │   - Audio discarded immediately after transcription (no raw audio) │
│  │                                                                     │
│  ├── Concept Assessment Engine:                                        │
│  │   - Primary: OpenAI Structured Output (`gpt-4.1-mini`)              │
│  │   - Fallback: Deterministic `rules-v1` regex & keyword engine       │
│  │   - Multilingual injection defense (EN, HI, MR, KOK)                │
│  │   - Teacher override with required reason note                      │
│  │                                                                     │
│  ├── Pedagogical Teach-Back Loop:                                      │
│  │   - Template-based fixed explanations (Fractions, Photosynthesis)   │
│  │   - Transfer scenario presentation + attempt 2 capture              │
│  │   - Resolution status (`resolved`, `partly`, `needs_support`)       │
│  │                                                                     │
│  └── Read-Only Teacher Voice Assistant:                                │
│      - Whitelisted parameterized queries only (No dynamic SQL)         │
│      - Teacher class scope isolation                                   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ SQLAlchemy 2.0 ORM
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    Persistence Tier (Database)                         │
│  - SQLite (Development) / PostgreSQL (Production)                      │
│  - Alembic migrations with cascade deletion                            │
│  - Zero raw-audio storage; deduplicated student pulse metrics          │
└────────────────────────────────────────────────────────────────────────┘
```

## Security & Data Privacy Flow
1. **Student Ingress:** Students supply only a class code + pseudonym (e.g. `S01`, `Blue Kite`). Real student names and roll numbers are rejected by policy.
2. **Audio Processing:** Audio bytes are accepted via streaming multipart form upload, verified for length (max 6MB) and MIME type. Audio is buffered strictly in memory, sent to STT, and freed immediately. No audio blobs are written to disk.
3. **Assessment Isolation:** Transcripts are wrapped in `<untrusted_student_response>` tags when submitted to LLMs. Instructions attempting to alter grading criteria are intercepted by injection detectors and flagged for teacher follow-up (`rules-v1-safety`).
4. **Data Purging:** Teachers can delete single student records or entire classroom trees. SQLAlchemy `cascade="all, delete-orphan"` guarantees all dependent responses, assessments, interventions, and metrics are wiped simultaneously.
