import type {
  ChoiceDecisionAnswer,
  DecisionAnswer,
  NoulDecisionAnswer,
  ScoreDecisionAnswer,
} from "../types/exam";

export function isNoul(answer: DecisionAnswer | undefined): answer is NoulDecisionAnswer {
  return Boolean(answer && answer.type === "noul" && typeof answer.noul === "number");
}

export function isChoice(answer: DecisionAnswer | undefined): answer is ChoiceDecisionAnswer {
  return Boolean(answer && answer.type === "choice" && typeof answer.choice === "string");
}

export function isScore(answer: DecisionAnswer | undefined): answer is ScoreDecisionAnswer {
  return Boolean(answer && answer.type === "score" && typeof answer.score === "number");
}

export function formatDecisionLabel(key: string): string {
  const map: Record<string, string> = {
    upsc: "UPSC",
    ssc: "SSC",
    state_psc: "State PSC",
    cuet: "CUET",
    banking: "Banking",
    railways: "Railways",
    quantitative_aptitude: "Quantitative Aptitude",
    reasoning_ability: "Reasoning Ability",
    polity_constitution: "Polity & Constitution",
    economy: "Indian Economy",
    history_geography: "History & Geography",
    science_technology: "Science & Technology",
    current_affairs: "Current Affairs",
    english_language: "English Language",
    recall: "Recall",
    comprehension: "Comprehension",
    application: "Application",
    analysis: "Analysis",
    relevance: "Relevance",
    factual_depth: "Factual Depth",
    structure: "Structure",
    analytical_balance: "Analytical Balance",
    conciseness: "Conciseness",
    other: "Other",
  };
  if (map[key]) return map[key];
  return key
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getNormalizedScore(answer: ScoreDecisionAnswer, criteriaLength: number): number {
  if (criteriaLength <= 1) return 0;
  return Math.max(0, Math.min(1, answer.score / (criteriaLength - 1)));
}

export function getTopScoreLevel(answer: ScoreDecisionAnswer): {
  levelIndex: string;
  probability: number;
  label: string;
} {
  const entries = Object.entries(answer.probabilities).sort(([, a], [, b]) => b - a);
  const top = entries[0];
  if (!top) {
    return { levelIndex: "0", probability: 0, label: answer.legend["0"] ?? "Unrated" };
  }
  const [levelIndex, probability] = top;
  const full = answer.legend[levelIndex] ?? `Level ${Number(levelIndex) + 1}`;
  const shortLabel = full.split(":")[0]?.trim() || full;
  return { levelIndex, probability, label: shortLabel };
}

export function getSortedProbabilities(
  probabilities: Record<string, number>,
): Array<{ key: string; probability: number }> {
  return Object.entries(probabilities)
    .map(([key, probability]) => ({ key, probability }))
    .sort((a, b) => b.probability - a.probability);
}

export type AuditGateOutcome = "publish" | "review" | "rewrite";

export function evaluateQuestionAuditGate(
  answers: Record<string, DecisionAnswer>,
): {
  outcome: AuditGateOutcome;
  label: string;
  reason: string;
} {
  const ready = answers.is_exam_ready;
  const unambiguous = answers.has_unambiguous_answer;
  const explanation = answers.has_sufficient_explanation;
  const quality = answers.quality_rubric;

  const readyP = isNoul(ready) ? ready.noul : 0;
  const unambigP = isNoul(unambiguous) ? unambiguous.noul : 0;
  const expP = isNoul(explanation) ? explanation.noul : 0;
  const qualityScore = isScore(quality) ? quality.score : 0;

  if (readyP >= 0.72 && unambigP >= 0.78 && qualityScore >= 2.0) {
    return {
      outcome: "publish",
      label: "Ready to Publish",
      reason: "Passes readiness, answer uniqueness, and quality rubric thresholds.",
    };
  }
  if (unambigP < 0.45 || readyP < 0.35 || qualityScore < 1.1) {
    return {
      outcome: "rewrite",
      label: "Needs Rewrite",
      reason: "Low answer clarity or draft quality score. Revise the stem, options, or answer key before publishing.",
    };
  }
  return {
    outcome: "review",
    label: "Editorial Review",
    reason:
      expP < 0.55
        ? "Item may be usable, but the explanation needs stronger reasoning before student release."
        : "Borderline confidence on readiness or rubric quality. Route to a subject reviewer.",
  };
}
