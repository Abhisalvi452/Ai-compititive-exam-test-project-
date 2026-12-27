import type {
  ActiveTestSession,
  ExamQuestion,
  MockTestConfig,
  PaletteStatus,
  QuestionResponseState,
  SubjectBreakdownItem,
  TestAttemptSummary,
} from "../types/exam";

export function createEmptyResponseState(visited = false): QuestionResponseState {
  return {
    selectedOption: null,
    visited,
    markedForReview: false,
    bookmarked: false,
  };
}

export function getPaletteStatus(state: QuestionResponseState | undefined): PaletteStatus {
  if (!state || !state.visited) {
    return "not_visited";
  }
  const hasAnswer = state.selectedOption !== null && state.selectedOption !== undefined;
  if (hasAnswer && state.markedForReview) {
    return "answered_marked";
  }
  if (state.markedForReview) {
    return "marked";
  }
  if (hasAnswer) {
    return "answered";
  }
  return "not_answered";
}

export function countPaletteStatuses(
  questionIds: string[],
  responses: Record<string, QuestionResponseState>,
): Record<PaletteStatus, number> {
  const counts: Record<PaletteStatus, number> = {
    not_visited: 0,
    not_answered: 0,
    answered: 0,
    marked: 0,
    answered_marked: 0,
  };

  for (const id of questionIds) {
    const status = getPaletteStatus(responses[id]);
    counts[status] += 1;
  }
  return counts;
}

export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function scoreTestAttempt(
  test: MockTestConfig,
  questions: ExamQuestion[],
  session: ActiveTestSession,
  submittedAt = Date.now(),
): TestAttemptSummary {
  const totalQuestions = questions.length;
  let attempted = 0;
  let correct = 0;
  let wrong = 0;
  let markedCount = 0;
  let rawMarks = 0;
  let negativeDeduction = 0;
  let maxMarks = 0;

  const subjectMap = new Map<
    string,
    {
      total: number;
      attempted: number;
      correct: number;
      wrong: number;
      unanswered: number;
      marksEarned: number;
      maxMarks: number;
    }
  >();

  for (const q of questions) {
    maxMarks += q.marks;
    const resp = session.responses[q.id];
    if (resp?.markedForReview) {
      markedCount += 1;
    }

    const bucket = subjectMap.get(q.subject) ?? {
      total: 0,
      attempted: 0,
      correct: 0,
      wrong: 0,
      unanswered: 0,
      marksEarned: 0,
      maxMarks: 0,
    };
    bucket.total += 1;
    bucket.maxMarks += q.marks;

    if (resp && resp.selectedOption !== null && resp.selectedOption !== undefined) {
      attempted += 1;
      bucket.attempted += 1;
      if (resp.selectedOption === q.correctIndex) {
        correct += 1;
        rawMarks += q.marks;
        bucket.correct += 1;
        bucket.marksEarned += q.marks;
      } else {
        wrong += 1;
        negativeDeduction += q.negativeMarks;
        rawMarks -= q.negativeMarks;
        bucket.wrong += 1;
        bucket.marksEarned -= q.negativeMarks;
      }
    } else {
      bucket.unanswered += 1;
    }

    subjectMap.set(q.subject, bucket);
  }

  const unanswered = totalQuestions - attempted;
  const finalScore = roundToTwo(rawMarks);
  const effectiveMax = maxMarks > 0 ? maxMarks : test.totalMarks;
  const percentage = effectiveMax > 0 ? roundToTwo((finalScore / effectiveMax) * 100) : 0;
  const accuracyPercent = attempted > 0 ? roundToTwo((correct / attempted) * 100) : 0;
  const attemptRatePercent =
    totalQuestions > 0 ? roundToTwo((attempted / totalQuestions) * 100) : 0;

  const totalAllowedSeconds = test.durationMinutes * 60;
  const timeTakenSeconds = Math.max(
    1,
    Math.min(totalAllowedSeconds, totalAllowedSeconds - Math.max(0, session.remainingSeconds)),
  );

  const subjectBreakdown: SubjectBreakdownItem[] = Array.from(subjectMap.entries()).map(
    ([subject, stats]) => ({
      subject,
      total: stats.total,
      attempted: stats.attempted,
      correct: stats.correct,
      wrong: stats.wrong,
      unanswered: stats.unanswered,
      marksEarned: roundToTwo(stats.marksEarned),
      maxMarks: roundToTwo(stats.maxMarks),
      accuracyPercent:
        stats.attempted > 0 ? roundToTwo((stats.correct / stats.attempted) * 100) : 0,
    }),
  );

  return {
    attemptId: `${test.id}-${submittedAt}`,
    testId: test.id,
    testTitle: test.title,
    exam: test.exam,
    mode: session.mode,
    submittedAt,
    timeTakenSeconds,
    totalQuestions,
    attempted,
    correct,
    wrong,
    unanswered,
    markedCount,
    score: finalScore,
    maxMarks: roundToTwo(effectiveMax),
    percentage,
    accuracyPercent,
    attemptRatePercent,
    passed: finalScore >= test.passingMarks,
    negativeDeduction: roundToTwo(negativeDeduction),
    subjectBreakdown,
    responses: { ...session.responses },
  };
}

export function isValidActiveSession(raw: unknown): raw is ActiveTestSession {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.testId === "string" &&
    obj.testId.length > 0 &&
    (obj.mode === "practice" || obj.mode === "exam") &&
    typeof obj.remainingSeconds === "number" &&
    Number.isFinite(obj.remainingSeconds) &&
    obj.remainingSeconds >= 0 &&
    typeof obj.currentIndex === "number" &&
    obj.currentIndex >= 0 &&
    typeof obj.confirmedInstructions === "boolean" &&
    Boolean(obj.responses && typeof obj.responses === "object")
  );
}
