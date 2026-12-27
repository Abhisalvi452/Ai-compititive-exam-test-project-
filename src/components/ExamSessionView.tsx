import { callLocalAiTutor, hasUsableLocalAiConfig, loadLocalAiConfig } from "../utils/localAiClient";
import {
  Bookmark,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Lightbulb,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import type {
  ActiveTestSession,
  AppLanguage,
  ExamQuestion,
  MockTestConfig,
  PaletteStatus,
} from "../types/exam";
import {
  countPaletteStatuses,
  createEmptyResponseState,
  formatTimer,
  getPaletteStatus,
} from "../utils/testEngine";
import { shuffleIdsWithSeed } from "../utils/platformLogic";

interface ExamSessionViewProps {
  test: MockTestConfig;
  questions: ExamQuestion[];
  session: ActiveTestSession;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onUpdateSession: (next: ActiveTestSession) => void;
  onSubmit: (session: ActiveTestSession) => void;
  onExitToDashboard: () => void;
  onToggleBookmarkQuestion?: (question: ExamQuestion) => void;
}

function evaluateSafeArithmetic(expr: string): string {
  const cleaned = expr.replace(/[^0-9+\-*/.() ]/g, "").trim();
  if (!cleaned) return "0";
  const tokens = cleaned.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
  if (!tokens) return "Err";
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parsePrimary = (): number => {
    const t = peek();
    if (t === "(") {
      consume();
      const v = parseExpr();
      if (peek() === ")") consume();
      return v;
    }
    if (t === "-") {
      consume();
      return -parsePrimary();
    }
    const n = Number(consume());
    return Number.isFinite(n) ? n : NaN;
  };
  const parseMulDiv = (): number => {
    let left = parsePrimary();
    while (peek() === "*" || peek() === "/") {
      const op = consume();
      const right = parsePrimary();
      left = op === "*" ? left * right : right === 0 ? NaN : left / right;
    }
    return left;
  };
  const parseExpr = (): number => {
    let left = parseMulDiv();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseMulDiv();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };
  const result = parseExpr();
  if (!Number.isFinite(result) || pos < tokens.length) return "Err";
  return Number.isInteger(result) ? String(result) : result.toFixed(4).replace(/\.?0+$/, "");
}

const PALETTE_STYLE: Record<PaletteStatus, string> = {
  not_visited:
    "border-[#D1D5DB] bg-white text-[#374151] dark:border-[#374151] dark:bg-[#111827] dark:text-[#D1D5DB]",
  not_answered:
    "border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#450A0A]/50 dark:text-[#FCA5A5]",
  answered:
    "border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46] dark:border-[#065F46] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7]",
  marked:
    "border-[#FCD34D] bg-[#FFFBEB] text-[#92400E] dark:border-[#78350F] dark:bg-[#451A03]/50 dark:text-[#FCD34D]",
  answered_marked:
    "border-[#93C5FD] bg-[#EFF6FF] text-[#1E40AF] dark:border-[#1E40AF] dark:bg-[#1E3A8A]/50 dark:text-[#93C5FD]",
};

export function ExamSessionView({
  test,
  questions,
  session,
  language,
  onChangeLanguage,
  onUpdateSession,
  onSubmit,
  onExitToDashboard,
  onToggleBookmarkQuestion,
}: ExamSessionViewProps) {
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcExpr, setCalcExpr] = useState("");
  const [hintsByQ, setHintsByQ] = useState<Record<string, string>>({});
  const [hintLoading, setHintLoading] = useState(false);
  const [shuffleOrder, setShuffleOrder] = useState(Boolean(session.questionOrder?.length));

  // Countdown timer with auto-submit when it reaches zero
  useEffect(() => {
    if (!session.confirmedInstructions || session.paused) return;
    const id = window.setInterval(() => {
      if (session.remainingSeconds <= 1) {
        onSubmit({ ...session, remainingSeconds: 0 });
      } else {
        onUpdateSession({ ...session, remainingSeconds: session.remainingSeconds - 1 });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [session, onUpdateSession, onSubmit]);

  // Keyboard shortcuts during active exam session: 1-4 select, ArrowLeft/Right navigate, m mark review
  useEffect(() => {
    if (!session.confirmedInstructions || session.paused || confirmSubmitOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const q = questions[session.currentIndex];
      if (!q) return;
      const resp = session.responses[q.id] ?? createEmptyResponseState(true);
      if (e.key >= "1" && e.key <= "4") {
        const optIdx = Number(e.key) - 1;
        if (optIdx < q.options[language].length) {
          e.preventDefault();
          onUpdateSession({
            ...session,
            responses: {
              ...session.responses,
              [q.id]: { ...resp, selectedOption: optIdx, visited: true },
            },
          });
        }
      } else if (e.key === "ArrowRight" && session.currentIndex < questions.length - 1) {
        e.preventDefault();
        const nextIdx = session.currentIndex + 1;
        const nextId = questions[nextIdx].id;
        onUpdateSession({
          ...session,
          currentIndex: nextIdx,
          responses: {
            ...session.responses,
            [nextId]: {
              ...(session.responses[nextId] ?? createEmptyResponseState(true)),
              visited: true,
            },
          },
        });
      } else if (e.key === "ArrowLeft" && session.currentIndex > 0) {
        e.preventDefault();
        const prevIdx = session.currentIndex - 1;
        const prevId = questions[prevIdx].id;
        onUpdateSession({
          ...session,
          currentIndex: prevIdx,
          responses: {
            ...session.responses,
            [prevId]: {
              ...(session.responses[prevId] ?? createEmptyResponseState(true)),
              visited: true,
            },
          },
        });
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        onUpdateSession({
          ...session,
          responses: {
            ...session.responses,
            [q.id]: { ...resp, markedForReview: !resp.markedForReview, visited: true },
          },
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [session, questions, language, confirmSubmitOpen, onUpdateSession]);

  const currentQuestion = questions[session.currentIndex] ?? questions[0];
  if (!currentQuestion) return null;

  const currentResp =
    session.responses[currentQuestion.id] ?? createEmptyResponseState(true);
  const statusCounts = countPaletteStatuses(
    questions.map((q) => q.id),
    session.responses,
  );

  // Instruction Confirmation Screen
  if (!session.confirmedInstructions) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-[#E2E6EC] bg-white p-8 dark:border-[#1F2937] dark:bg-[#111827]">
        <div className="space-y-2 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
          <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
            {test.exam} · {session.mode === "exam" ? "Exam Mode" : "Practice Mode"} ·{" "}
            {test.language}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
            {language === "hi" ? test.titleHi : test.title}
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">{test.description}</p>
        </div>

        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
          <div>
            <dt className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Questions</dt>
            <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
              {questions.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Duration</dt>
            <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
              {test.durationMinutes} min
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Total Marks</dt>
            <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
              {test.totalMarks}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Negative Marking</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              {test.negativeMarkingLabel}
            </dd>
          </div>
        </dl>

        <ul className="space-y-2 border-t border-[#F1F5F9] pt-5 text-sm text-[#374151] dark:border-[#1F2937] dark:text-[#D1D5DB]">
          <li>
            1. Answers, review flags, and remaining time auto-save locally after every action so you can recover cleanly.
          </li>
          <li>
            2.{" "}
            {session.mode === "exam"
              ? "In Exam Mode, correct answers, explanations, and pause controls are locked until final submission."
              : "In Practice Mode, instant answer feedback, explanations, and timer pause are enabled."}
          </li>
          <li>
            3. Use the Question Palette on the right or keyboard shortcuts (<span className="font-mono">1–4</span> answer, <span className="font-mono">←/→</span> navigate, <span className="font-mono">M</span> mark review).
          </li>
        </ul>

        <label className="flex items-center gap-2.5 rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] px-4 py-3 text-sm text-[#111827] cursor-pointer dark:border-[#1F2937] dark:bg-[#0B1120] dark:text-[#F8FAFC]">
          <input
            type="checkbox"
            checked={shuffleOrder}
            onChange={(e) => setShuffleOrder(e.target.checked)}
            className="h-4 w-4 accent-[#1D4ED8]"
          />
          <span>Shuffle question order for this attempt</span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onExitToDashboard}
            className="rounded-lg border border-[#D1D5DB] px-4 py-2.5 text-sm font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => {
              const orderedIds = shuffleOrder
                ? shuffleIdsWithSeed(test.questionIds, session.startedAt)
                : [...test.questionIds];
              const firstId = orderedIds[0];
              const nextResponses = { ...session.responses };
              if (firstId) {
                nextResponses[firstId] = {
                  ...(nextResponses[firstId] ?? createEmptyResponseState(true)),
                  visited: true,
                };
              }
              onUpdateSession({
                ...session,
                questionOrder: orderedIds,
                confirmedInstructions: true,
                responses: nextResponses,
              });
            }}
            className="rounded-lg bg-[#1D4ED8] px-6 py-2.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#1E40AF] dark:bg-[#2563EB]"
          >
            Begin {session.mode === "exam" ? "Exam" : "Practice"}
          </button>
        </div>
      </div>
    );
  }

  const updateCurrentResponse = (patch: Partial<typeof currentResp>) => {
    onUpdateSession({
      ...session,
      responses: {
        ...session.responses,
        [currentQuestion.id]: {
          ...currentResp,
          ...patch,
          visited: true,
        },
      },
    });
  };

  const goToIndex = (index: number) => {
    const safeIdx = Math.max(0, Math.min(questions.length - 1, index));
    const targetId = questions[safeIdx].id;
    onUpdateSession({
      ...session,
      currentIndex: safeIdx,
      responses: {
        ...session.responses,
        [targetId]: {
          ...(session.responses[targetId] ?? createEmptyResponseState(true)),
          visited: true,
        },
      },
    });
  };

  const isLowTime = session.remainingSeconds <= 60;
  const showPracticeFeedback =
    session.mode === "practice" && currentResp.selectedOption !== null;

  return (
    <div className="space-y-6">
      {/* Test Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E6EC] bg-white px-5 py-3.5 dark:border-[#1F2937] dark:bg-[#111827]">
        <div className="min-w-0">
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            {test.exam} · {session.mode === "exam" ? "Exam Mode" : "Practice Mode"}
          </p>
          <h1 className="truncate font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            {language === "hi" ? test.titleHi : test.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex rounded-lg border border-[#E2E6EC] p-0.5 dark:border-[#374151]">
            <button
              type="button"
              onClick={() => onChangeLanguage("en")}
              className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer ${
                language === "en"
                  ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/50 dark:text-[#93C5FD]"
                  : "text-[#6B7280]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage("hi")}
              className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer ${
                language === "hi"
                  ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/50 dark:text-[#93C5FD]"
                  : "text-[#6B7280]"
              }`}
            >
              हिंदी
            </button>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums ${
              isLowTime
                ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]"
                : "border-[#E2E6EC] bg-[#F8FAFC] text-[#111827] dark:border-[#374151] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
            }`}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            {formatTimer(session.remainingSeconds)}
          </div>

          {session.mode === "practice" && (
            <button
              type="button"
              onClick={() => onUpdateSession({ ...session, paused: !session.paused })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
            >
              {session.paused ? (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setCalcOpen((v) => !v)}
            aria-pressed={calcOpen}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              calcOpen
                ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#3B82F6] dark:bg-[#1E3A8A]/40 dark:text-[#93C5FD]"
                : "border-[#D1D5DB] text-[#374151] hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
            }`}
          >
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            Calc
          </button>

          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="rounded-lg bg-[#047857] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#065F46] dark:bg-[#059669]"
          >
            Submit Test
          </button>
        </div>
      </div>

      {/* Floating Calculator Drawer */}
      {calcOpen && (
        <div
          role="dialog"
          aria-label="Quick Calculator"
          className="ml-auto w-full max-w-[260px] rounded-xl border border-[#CBD5E1] bg-white p-4 shadow-xl space-y-2.5 lg:fixed lg:right-8 lg:top-24 lg:z-40 dark:border-[#374151] dark:bg-[#111827]"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
            <span>Quick Calculator</span>
            <button
              type="button"
              onClick={() => setCalcOpen(false)}
              aria-label="Close calculator"
              className="text-[#6B7280] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <input
            type="text"
            value={calcExpr}
            onChange={(e) => setCalcExpr(e.target.value)}
            placeholder="0"
            aria-label="Calculator expression"
            className="w-full rounded-lg border border-[#D1D5DB] bg-[#F8FAFC] px-3 py-2 text-right font-mono text-sm dark:border-[#374151] dark:bg-[#0B1120]"
          />
          <div className="grid grid-cols-4 gap-1.5 font-mono text-xs">
            {["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "C", "+"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setCalcExpr((prev) => (k === "C" ? "" : prev + k))}
                className="rounded-md border border-[#E2E6EC] bg-[#F8FAFC] py-2 font-medium hover:bg-[#EAECEF] cursor-pointer dark:border-[#374151] dark:bg-[#0B1120] dark:hover:bg-[#1F2937]"
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCalcExpr((prev) => evaluateSafeArithmetic(prev))}
              className="col-span-4 rounded-md bg-[#1D4ED8] py-2 font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
            >
              = Evaluate
            </button>
          </div>
        </div>
      )}

      {/* Main Split: Question Card + Palette Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-5 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-8 dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-4 dark:border-[#1F2937]">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="font-mono font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Question {session.currentIndex + 1} of {questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                +{currentQuestion.marks} / -{currentQuestion.negativeMarks}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                updateCurrentResponse({ bookmarked: !currentResp.bookmarked });
                onToggleBookmarkQuestion?.(currentQuestion);
              }}
              aria-pressed={currentResp.bookmarked}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                currentResp.bookmarked
                  ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/40 dark:text-[#93C5FD]"
                  : "text-[#6B7280] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:bg-[#1F2937]"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={currentResp.bookmarked ? "currentColor" : "none"} aria-hidden="true" />
              {currentResp.bookmarked ? "Bookmarked" : "Bookmark"}
            </button>
          </div>

          {session.paused ? (
            <div className="py-16 text-center space-y-3">
              <p className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Practice Timer Paused
              </p>
              <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                Your selected answers and review marks are safely saved.
              </p>
              <button
                type="button"
                onClick={() => onUpdateSession({ ...session, paused: false })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Resume Practice
              </button>
            </div>
          ) : (
            <>
              <p className="text-base sm:text-lg font-medium leading-relaxed text-[#111827] dark:text-[#F8FAFC]">
                {currentQuestion.stem[language]}
              </p>

              <div className="space-y-3" role="radiogroup" aria-label="Answer options">
                {currentQuestion.options[language].map((optionText, optIdx) => {
                  const isSelected = currentResp.selectedOption === optIdx;
                  const isCorrect = optIdx === currentQuestion.correctIndex;
                  const labelChar = String.fromCharCode(65 + optIdx);

                  let optionTone =
                    "border-[#E2E6EC] bg-white hover:border-[#93C5FD] dark:border-[#374151] dark:bg-[#0B1120] dark:hover:border-[#60A5FA]";
                  if (showPracticeFeedback) {
                    if (isCorrect) {
                      optionTone =
                        "border-[#047857] bg-[#ECFDF5] dark:border-[#10B981] dark:bg-[#064E3B]/35";
                    } else if (isSelected && !isCorrect) {
                      optionTone =
                        "border-[#B91C1C] bg-[#FEF2F2] dark:border-[#EF4444] dark:bg-[#450A0A]/40";
                    }
                  } else if (isSelected) {
                    optionTone =
                      "border-[#1D4ED8] bg-[#EFF6FF] dark:border-[#3B82F6] dark:bg-[#1E3A8A]/35";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => updateCurrentResponse({ selectedOption: optIdx })}
                      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm cursor-pointer transition-colors ${optionTone}`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                          isSelected
                            ? "bg-[#1D4ED8] text-white dark:bg-[#3B82F6]"
                            : "bg-[#F3F4F6] text-[#374151] dark:bg-[#1F2937] dark:text-[#D1D5DB]"
                        }`}
                      >
                        {labelChar}
                      </span>
                      <span className="pt-0.5 leading-relaxed text-[#111827] dark:text-[#F1F5F9]">
                        {optionText}
                      </span>
                    </button>
                  );
                })}
              </div>

              {session.mode === "practice" && !showPracticeFeedback && (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={hintLoading}
                    onClick={async () => {
                      if (hintsByQ[currentQuestion.id]) return;
                      setHintLoading(true);
                      try {
                        const localCfg = loadLocalAiConfig();
                        if (hasUsableLocalAiConfig(localCfg)) {
                          const localRes = await callLocalAiTutor({
                            workflow: "doubt_solver",
                            prompt: `Give ONLY a 1-sentence subtle hint (do NOT reveal the final option letter or answer) for this ${currentQuestion.exam} MCQ:\n${currentQuestion.stem[language]}`,
                            targetExam: currentQuestion.exam,
                            language,
                            config: localCfg,
                          });
                          setHintsByQ((prev) => ({
                            ...prev,
                            [currentQuestion.id]: localRes.text.slice(0, 320),
                          }));
                          return;
                        }
                        const res = await fetch("/api/ai/tutor", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            workflow: "doubt_solver",
                            prompt: `Give ONLY a 1-sentence subtle hint (do NOT reveal the final option letter or answer) for this ${currentQuestion.exam} MCQ:\n${currentQuestion.stem[language]}`,
                            targetExam: currentQuestion.exam,
                            language,
                          }),
                        });
                        const data = await res.json();
                        setHintsByQ((prev) => ({
                          ...prev,
                          [currentQuestion.id]: res.ok
                            ? String(data.text || "").slice(0, 320)
                            : data.error || "Could not load AI hint right now.",
                        }));
                      } catch {
                        setHintsByQ((prev) => ({
                          ...prev,
                          [currentQuestion.id]: "Offline: AI hint unavailable without internet.",
                        }));
                      } finally {
                        setHintLoading(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer disabled:opacity-60 dark:text-[#60A5FA]"
                  >
                    {hintLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Get AI Hint
                  </button>
                  {hintsByQ[currentQuestion.id] && (
                    <p className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-xs leading-relaxed text-[#1E3A8A] dark:border-[#1E40AF] dark:bg-[#1E3A8A]/25 dark:text-[#BFDBFE]">
                      {hintsByQ[currentQuestion.id]}
                    </p>
                  )}
                </div>
              )}

              {showPracticeFeedback && (
                <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 dark:border-[#374151] dark:bg-[#0B1120]">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <CheckCircle2
                      className={`h-4 w-4 ${
                        currentResp.selectedOption === currentQuestion.correctIndex
                          ? "text-[#047857] dark:text-[#34D399]"
                          : "text-[#B91C1C] dark:text-[#F87171]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-[#111827] dark:text-[#F8FAFC]">
                      {currentResp.selectedOption === currentQuestion.correctIndex
                        ? "Correct Answer"
                        : `Incorrect · Correct Option is ${String.fromCharCode(65 + currentQuestion.correctIndex)}`}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                    {currentQuestion.explanation[language]}
                  </p>
                </div>
              )}

              {/* Bottom Navigation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-5 dark:border-[#1F2937]">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrentResponse({
                        markedForReview: !currentResp.markedForReview,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                      currentResp.markedForReview
                        ? "border-[#D97706] bg-[#FFFBEB] text-[#92400E] dark:border-[#B45309] dark:bg-[#451A03]/40 dark:text-[#FCD34D]"
                        : "border-[#D1D5DB] text-[#374151] hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    {currentResp.markedForReview ? "Marked for Review" : "Mark for Review"}
                  </button>

                  <button
                    type="button"
                    onClick={() => updateCurrentResponse({ selectedOption: null })}
                    disabled={currentResp.selectedOption === null}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => goToIndex(session.currentIndex - 1)}
                    disabled={session.currentIndex === 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] px-3.5 py-2 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => goToIndex(session.currentIndex + 1)}
                    disabled={session.currentIndex >= questions.length - 1}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF] disabled:opacity-40 disabled:cursor-not-allowed dark:bg-[#2563EB]"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Question Palette */}
        <aside className="space-y-5 rounded-xl border border-[#E2E6EC] bg-white p-5 lg:col-span-4 h-fit dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="space-y-1">
            <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Question Palette
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Shortcuts: <span className="font-mono">1–4</span> select · <span className="font-mono">←/→</span> move · <span className="font-mono">M</span> review
            </p>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const status = getPaletteStatus(session.responses[q.id]);
              const isCurrent = idx === session.currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  aria-label={`Question ${idx + 1}, ${status.replace("_", " ")}`}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex h-10 w-full items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums cursor-pointer transition-transform ${
                    PALETTE_STYLE[status]
                  } ${isCurrent ? "ring-2 ring-[#1D4ED8] ring-offset-1 dark:ring-[#60A5FA] dark:ring-offset-[#111827]" : ""}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <dl className="space-y-2 border-t border-[#F1F5F9] pt-4 text-xs dark:border-[#1F2937]">
            <div className="flex items-center justify-between">
              <dt className="text-[#4B5563] dark:text-[#9CA3AF]">Answered</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#047857] dark:text-[#34D399]">
                {statusCounts.answered}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#4B5563] dark:text-[#9CA3AF]">Answered & Marked</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                {statusCounts.answered_marked}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#4B5563] dark:text-[#9CA3AF]">Marked for Review</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                {statusCounts.marked}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#4B5563] dark:text-[#9CA3AF]">Not Answered</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#B91C1C] dark:text-[#F87171]">
                {statusCounts.not_answered}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#4B5563] dark:text-[#9CA3AF]">Not Visited</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                {statusCounts.not_visited}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="w-full rounded-lg bg-[#047857] py-2.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#065F46] dark:bg-[#059669]"
          >
            Finish & Submit
          </button>
        </aside>
      </div>

      {/* Submission Confirmation Modal */}
      {confirmSubmitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md space-y-5 rounded-2xl border border-[#E2E6EC] bg-white p-6 shadow-xl dark:border-[#374151] dark:bg-[#111827]">
            <h2
              id="submit-dialog-title"
              className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]"
            >
              Submit this test?
            </h2>
            <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              Review your status summary before finalizing your attempt.
            </p>
            <dl className="grid grid-cols-3 gap-3 rounded-xl bg-[#F8FAFC] p-4 text-center dark:bg-[#0B1120]">
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Answered</dt>
                <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#047857] dark:text-[#34D399]">
                  {statusCounts.answered + statusCounts.answered_marked}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Unanswered</dt>
                <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#B91C1C] dark:text-[#F87171]">
                  {statusCounts.not_answered + statusCounts.not_visited + statusCounts.marked}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Marked</dt>
                <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                  {statusCounts.marked + statusCounts.answered_marked}
                </dd>
              </div>
            </dl>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="rounded-lg border border-[#D1D5DB] px-4 py-2 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB]"
              >
                Continue Test
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmitOpen(false);
                  onSubmit(session);
                }}
                className="rounded-lg bg-[#047857] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#065F46]"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
