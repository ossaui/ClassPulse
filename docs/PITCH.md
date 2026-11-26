# ClassPulse — Product Truth & Pitch

## The Problem: The Universal Nod

In a typical classroom of 40+ students in India, a teacher finishes explaining a concept and asks:

> *“Samajh aaya?”* (Did everyone understand?)

Immediately, forty heads nod in unison.

Yet when test results arrive weeks later, conceptual gaps surface everywhere. Many children memorized mechanical steps without understanding the underlying principle. In large classrooms, a teacher simply cannot listen to forty separate explanations.

Worse, quiet students, shy students, and children who think in Hindi, Marathi, Konkani, or mixed colloquial language are routinely overlooked when lessons rely on fast English questions or manual written tests.

---

## Core Promise

> **A student explains a concept aloud in the language they are comfortable using; ClassPulse shows the teacher who understood, who partly understood, and who needs support — in seconds.**

ClassPulse does **not** grade, rank, diagnose, or mark students. It surfaces conceptual coverage signals to help teachers intervene *before* exams.

---

## The 3-Minute Live Walkthrough

1. **0:00–0:40 | Voice-First Teacher Creation:**
   - The teacher taps a large microphone button on mobile or desktop and says:  
     *“Ask students why we need a common denominator when adding fractions.”*
   - ClassPulse immediately creates a concise student-friendly question, defines learning objectives, assigns a 6-character class code, and sets up language options without tedious form-filling.

2. **0:40–1:40 | Minimal Voice-First Student Flow:**
   - A student joins on a shared classroom phone with code `8K2P` and pseudonym `S01` (never a real name).
   - The question appears in large readable typography with a text-to-speech replay button.
   - The student taps one large green microphone button and explains aloud in Hindi, Marathi, Konkani, or English.
   - The live editable transcript appears. The student checks their words, edits if necessary, and submits.

3. **1:40–2:20 | Immediate Diagnostic Action & Teach-Back:**
   - If the student shows the common misconception (`1/2 + 1/3 = 2/5`), ClassPulse immediately launches a guided **Teach-Back Loop**:
     - Plays a short fixed explanation using a pizza slice or measuring cup analogy.
     - Asks a new transfer question in a different situation.
     - Captures a second voice explanation to test whether the idea is resolved or still needs support.

4. **2:20–3:00 | Action-Driven Teacher Dashboard & Voice Assistant:**
   - The teacher glances at the live dashboard:
     - 18 Understood, 7 Partly, 11 Need Support (deduplicated per student).
     - Identifies the top misconception in 5 seconds.
     - Uses **Ask ClassPulse** by voice: *“Who needs help with fractions?”* — the assistant speaks back the exact student pseudonyms without running unconstrained SQL.
     - Single-tap actions: Re-teach misconception, Start teach-back, or Export PDF report.

---

## Ethical Boundaries

- **Not an exam scorer:** Concept coverage is an actionable teaching signal, not a mark.
- **Privacy by design:** No raw audio is retained by default. Transcripts are treated as untrusted student input.
- **Honest AI status:** When OpenAI is offline, rate-limited, or unconfigured, the application falls back safely to the deterministic `rules-v1` engine and explicitly notes the fallback.
- **No fabricated claims:** Results and impacts are evaluated empirically in structured pilots, without invented testimonials.
