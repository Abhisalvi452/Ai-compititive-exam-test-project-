import test from "node:test";
import assert from "node:assert/strict";
import {
  countPaletteStatuses,
  formatTimer,
  getPaletteStatus,
  isValidActiveSession,
  scoreTestAttempt,
} from "./testEngine";
import {
  evaluateQuestionAuditGate,
  formatDecisionLabel,
  getNormalizedScore,
  getTopScoreLevel,
} from "./decisionParsing";
import type { ActiveTestSession, ExamQuestion, MockTestConfig } from "../types/exam";

const sampleQuestions: ExamQuestion[] = [
  {
    id: "q1",
    exam: "UPSC",
    subject: "Polity",
    topic: "Fundamental Rights",
    difficulty: "Moderate",
    marks: 2,
    negativeMarks: 0.66,
    stem: { en: "Q1", hi: "Q1" },
    options: { en: ["A", "B", "C", "D"], hi: ["A", "B", "C", "D"] },
    correctIndex: 1,
    explanation: { en: "Exp", hi: "Exp" },
  },
  {
    id: "q2",
    exam: "UPSC",
    subject: "Polity",
    topic: "Parliament",
    difficulty: "Hard",
    marks: 2,
    negativeMarks: 0.66,
    stem: { en: "Q2", hi: "Q2" },
    options: { en: ["A", "B", "C", "D"], hi: ["A", "B", "C", "D"] },
    correctIndex: 0,
    explanation: { en: "Exp", hi: "Exp" },
  },
  {
    id: "q3",
    exam: "UPSC",
    subject: "Economy",
    topic: "Monetary Policy",
    difficulty: "Easy",
    marks: 2,
    negativeMarks: 0.66,
    stem: { en: "Q3", hi: "Q3" },
    options: { en: ["A", "B", "C", "D"], hi: ["A", "B", "C", "D"] },
    correctIndex: 2,
    explanation: { en: "Exp", hi: "Exp" },
  },
];

const sampleTest: MockTestConfig = {
  id: "t1",
  title: "Sample UPSC Mini",
  titleHi: "सैंपल UPSC मिनी",
  exam: "UPSC",
  subject: "General Studies",
  durationMinutes: 10,
  totalMarks: 6,
  passingMarks: 2,
  negativeMarkingLabel: "-0.66",
  language: "EN / HI",
  questionIds: ["q1", "q2", "q3"],
  description: "Test",
};

test("palette status transitions cover all five exam states", () => {
  assert.equal(getPaletteStatus(undefined), "not_visited");
  assert.equal(
    getPaletteStatus({ selectedOption: null, visited: true, markedForReview: false, bookmarked: false }),
    "not_answered",
  );
  assert.equal(
    getPaletteStatus({ selectedOption: 1, visited: true, markedForReview: false, bookmarked: false }),
    "answered",
  );
  assert.equal(
    getPaletteStatus({ selectedOption: null, visited: true, markedForReview: true, bookmarked: false }),
    "marked",
  );
  assert.equal(
    getPaletteStatus({ selectedOption: 2, visited: true, markedForReview: true, bookmarked: true }),
    "answered_marked",
  );

  const counts = countPaletteStatuses(["q1", "q2", "q3"], {
    q1: { selectedOption: 1, visited: true, markedForReview: false, bookmarked: false },
    q2: { selectedOption: null, visited: true, markedForReview: true, bookmarked: false },
  });
  assert.equal(counts.answered, 1);
  assert.equal(counts.marked, 1);
  assert.equal(counts.not_visited, 1);
});

test("timer formatter handles minutes and hours", () => {
  assert.equal(formatTimer(0), "00:00");
  assert.equal(formatTimer(125), "02:05");
  assert.equal(formatTimer(3661), "01:01:01");
  assert.equal(formatTimer(-12), "00:00");
});

test("scoreTestAttempt computes negative marking, accuracy, and subject breakdown accurately", () => {
  const session: ActiveTestSession = {
    testId: "t1",
    mode: "exam",
    startedAt: 1000,
    remainingSeconds: 420,
    currentIndex: 2,
    paused: false,
    confirmedInstructions: true,
    responses: {
      q1: { selectedOption: 1, visited: true, markedForReview: false, bookmarked: false }, // correct (+2)
      q2: { selectedOption: 3, visited: true, markedForReview: true, bookmarked: false }, // wrong (-0.66)
      q3: { selectedOption: null, visited: true, markedForReview: false, bookmarked: false }, // skipped
    },
  };

  const result = scoreTestAttempt(sampleTest, sampleQuestions, session, 5000);
  assert.equal(result.attempted, 2);
  assert.equal(result.correct, 1);
  assert.equal(result.wrong, 1);
  assert.equal(result.unanswered, 1);
  assert.equal(result.markedCount, 1);
  assert.equal(result.score, 1.34);
  assert.equal(result.negativeDeduction, 0.66);
  assert.equal(result.accuracyPercent, 50);
  assert.equal(result.attemptRatePercent, 66.67);
  assert.equal(result.timeTakenSeconds, 180);
  assert.equal(result.passed, false);
  assert.equal(result.subjectBreakdown.length, 2);
  assert.equal(result.subjectBreakdown[0].subject, "Polity");
  assert.equal(result.subjectBreakdown[0].marksEarned, 1.34);
});

test("isValidActiveSession rejects malformed payloads", () => {
  assert.equal(isValidActiveSession(null), false);
  assert.equal(isValidActiveSession({ testId: "" }), false);
  assert.equal(
    isValidActiveSession({
      testId: "t1",
      mode: "practice",
      startedAt: 10,
      remainingSeconds: 100,
      currentIndex: 0,
      paused: false,
      confirmedInstructions: true,
      responses: {},
    }),
    true,
  );
});

test("decision parsing normalizes scores and extracts top probability level", () => {
  assert.equal(formatDecisionLabel("polity_constitution"), "Polity & Constitution");
  assert.equal(formatDecisionLabel("upsc"), "UPSC");

  const scoreAns = {
    type: "score" as const,
    score: 2.25,
    legend: {
      "0": "Easy: quick recall",
      "1": "Moderate: standard prelims",
      "2": "Hard: multi-step",
      "3": "Expert: synthesis",
    },
    probabilities: { "0": 0.05, "1": 0.15, "2": 0.55, "3": 0.25 },
    confidence: 0.71,
  };
  assert.equal(getNormalizedScore(scoreAns, 4), 0.75);
  const top = getTopScoreLevel(scoreAns);
  assert.equal(top.label, "Hard");
  assert.equal(top.probability, 0.55);
});

test("evaluateQuestionAuditGate routes publish, review, and rewrite properly", () => {
  const publishGate = evaluateQuestionAuditGate({
    is_exam_ready: { type: "noul", noul: 0.91, confidence: 0.91 },
    has_unambiguous_answer: { type: "noul", noul: 0.95, confidence: 0.95 },
    has_sufficient_explanation: { type: "noul", noul: 0.88, confidence: 0.88 },
    quality_rubric: { type: "score", score: 2.6, legend: {}, probabilities: {}, confidence: 0.8 },
  });
  assert.equal(publishGate.outcome, "publish");

  const rewriteGate = evaluateQuestionAuditGate({
    is_exam_ready: { type: "noul", noul: 0.2, confidence: 0.8 },
    has_unambiguous_answer: { type: "noul", noul: 0.3, confidence: 0.7 },
    has_sufficient_explanation: { type: "noul", noul: 0.2, confidence: 0.8 },
    quality_rubric: { type: "score", score: 0.7, legend: {}, probabilities: {}, confidence: 0.75 },
  });
  assert.equal(rewriteGate.outcome, "rewrite");

  const reviewGate = evaluateQuestionAuditGate({
    is_exam_ready: { type: "noul", noul: 0.62, confidence: 0.62 },
    has_unambiguous_answer: { type: "noul", noul: 0.82, confidence: 0.82 },
    has_sufficient_explanation: { type: "noul", noul: 0.4, confidence: 0.6 },
    quality_rubric: { type: "score", score: 1.7, legend: {}, probabilities: {}, confidence: 0.65 },
  });
  assert.equal(reviewGate.outcome, "review");
});
