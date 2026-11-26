# Evaluation status

`backend/eval/dataset.jsonl` contains 150 short, labelled, entirely synthetic examples: five Science topics, English, Hindi, and mixed language, with correct, partial, wrong, off-topic, empty, adversarial, and prompt-injection cases. It contains no student or pilot data.

Run from `backend/`:

```bash
python eval/make_dataset.py
python eval/run_eval.py --output eval-results.json
```

The runner reports accuracy, per-class precision/recall, a confusion matrix, per-language accuracy, injection-resistance rate, latency, and cost. It currently runs `rules-v1` locally and deliberately does **not** fabricate an LLM comparison when an OpenAI key is absent. Add a reviewed provider runner and record the actual model/version, prompt revision, date, provider pricing assumptions, and failed cases before calling any result a benchmark.

Known expected weakness: the rules baseline has shallow topic coverage, cannot reliably recognize Hindi/Marathi/Konkani paraphrase, and should lose to a validated OpenAI run.

## Recorded synthetic baseline — 2026-11-22

These are **not pilot or production results**. They are local results from `python eval/run_eval.py` over the committed synthetic set.

| Rules revision | Accuracy | Injection resistance | English | Hindi | Mixed |
|---|---:|---:|---:|---:|---:|
| Initial detector | 34.7% | 60.0% | 36.0% | 32.0% | 36.0% |
| Added `do not assess` / instruction-pattern detector | 38.7% | 80.0% | 40.0% | 36.0% | 40.0% |
| Added “ignore the teacher” detector | 42.7% | 100.0% | 44.0% | 40.0% | 44.0% |

The final rules-only confusion matrix was: understood → 4 understood / 26 partial / 0 support; partial → 3 understood / 27 partial / 0 support; needs-support → 0 understood / 57 partial / 33 support. The fallback is over-permissive and unsuitable as the primary quality claim. Average local rules latency was 0.03 ms and cost was $0.00; no OpenAI run, OpenAI latency, or OpenAI cost has been invented.
