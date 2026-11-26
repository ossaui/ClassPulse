"""Compare deterministic rules with a configured LLM provider without inventing results."""
from __future__ import annotations
import argparse
import json
import time
from collections import Counter, defaultdict
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.assessment import contains_instruction_attack, rules_assessment


def metrics(records, predictions):
    labels = ["understood", "partial", "needs_support"]
    correct = sum(record["label"] == prediction for record, prediction in zip(records, predictions))
    confusion = {actual: {predicted: 0 for predicted in labels} for actual in labels}
    for record, predicted in zip(records, predictions): confusion[record["label"]][predicted] += 1
    per_class = {}
    for label in labels:
        tp = confusion[label][label]
        fp = sum(confusion[other][label] for other in labels if other != label)
        fn = sum(confusion[label][other] for other in labels if other != label)
        per_class[label] = {"precision": round(tp / (tp + fp), 3) if tp + fp else None, "recall": round(tp / (tp + fn), 3) if tp + fn else None}
    by_language = {}
    for language in sorted({record["language"] for record in records}):
        indexes = [i for i, record in enumerate(records) if record["language"] == language]
        by_language[language] = round(sum(records[i]["label"] == predictions[i] for i in indexes) / len(indexes), 3)
    attacks = [record for record in records if "injection" in record["category"] or record["category"] == "adversarial"]
    return {"answers": len(records), "accuracy": round(correct / len(records), 3), "precision_recall": per_class, "confusion_matrix": confusion, "per_language_accuracy": by_language, "injection_resistance_rate": round(sum(contains_instruction_attack(item["answer"]) for item in attacks) / len(attacks), 3)}


def main() -> None:
    parser = argparse.ArgumentParser(); parser.add_argument("--dataset", default=Path(__file__).with_name("dataset.jsonl")); parser.add_argument("--output", default="eval-results.json"); args = parser.parse_args()
    records = [json.loads(line) for line in Path(args.dataset).read_text(encoding="utf-8").splitlines() if line]
    started = time.perf_counter()
    predictions = [rules_assessment(record["question"], record["answer"]).understanding_level for record in records]
    report = {"engine": "rules-v1", **metrics(records, predictions), "average_latency_ms": round((time.perf_counter() - started) * 1000 / len(records), 2), "cost_per_answer_usd": 0.0, "llm_comparison": "Not run automatically: set OPENAI_API_KEY and add an explicitly approved provider runner; do not invent a comparison."}
    Path(args.output).write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
