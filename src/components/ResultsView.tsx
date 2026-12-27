import { callLocalAiTutor, hasUsableLocalAiConfig, loadLocalAiConfig } from "../utils/localAiClient";
import { CheckCircle2, Loader2, MinusCircle, Printer, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { useState } from "react";
import type {
  AppLanguage,
  ExamQuestion,
  MockTestConfig,
  TestAttemptSummary,
} from "../types/exam";
import { formatTimer } from "../utils/testEngine";

interface ResultsViewProps {
  attempt: TestAttemptSummary;
  test: MockTestConfig | undefined;
  questions: ExamQuestion[];
  language: AppLanguage;
  onRetake: () => void;
  onBackToTests: () => void;
}

type ReviewFilter = "all" | "correct" | "wrong" | "unanswered";

export function ResultsView({
  attempt,
  test,
  questions,
  language,
  onRetake,
  onBackToTests,
}: ResultsViewProps) {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const handleAnalyzeWithAi = async () => {
    setAiLoading(true);
    try {
      const breakdownLines = attempt.subjectBreakdown
        .map((s) => `- ${s.subject}: ${s.correct}/${s.attempted} correct (${s.accuracyPercent}% accuracy, ${s.marksEarned.toFixed(1)}/${s.maxMarks} marks)`)
        .join("\n");
      const localCfg = loadLocalAiConfig();
      if (hasUsableLocalAiConfig(localCfg)) {
        const localRes = await callLocalAiTutor({
          workflow: "doubt_solver",
          targetExam: attempt.exam,
          language,
          prompt: `Analyze my ${attempt.exam} mock test "${attempt.testTitle}" attempt and give concise coaching on weak areas, time management, negative marking mistakes, and next revision plan:\nScore: ${attempt.score.toFixed(2)}/${attempt.maxMarks} (${attempt.percentage}%)\nAccuracy: ${attempt.accuracyPercent}%\nNegative Deduction: -${attempt.negativeDeduction.toFixed(2)}\nTime Taken: ${formatTimer(attempt.timeTakenSeconds)}\nRight/Wrong/Skip: ${attempt.correct}/${attempt.wrong}/${attempt.unanswered}\nSubject Breakdown:\n${breakdownLines}`,
          config: localCfg,
        });
        setAiAnalysis(localRes.text);
        return;
      }
      const res = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflow: "doubt_solver",
          targetExam: attempt.exam,
          language,
          prompt: `Analyze my ${attempt.exam} mock test "${attempt.testTitle}" attempt and give concise coaching on weak areas, time management, negative marking mistakes, and next revision plan:\nScore: ${attempt.score.toFixed(2)}/${attempt.maxMarks} (${attempt.percentage}%)\nAccuracy: ${attempt.accuracyPercent}%\nNegative Deduction: -${attempt.negativeDeduction.toFixed(2)}\nTime Taken: ${formatTimer(attempt.timeTakenSeconds)}\nRight/Wrong/Skip: ${attempt.correct}/${attempt.wrong}/${attempt.unanswered}\nSubject Breakdown:\n${breakdownLines}`,
        }),
      });
      const json = await res.json();
      setAiAnalysis(
        res.ok ? String(json.text || "") : json.error || "Could not analyze performance right now.",
      );
    } catch {
      setAiAnalysis("Offline: AI performance analysis requires an active connection.");
    } finally {
      setAiLoading(false);
    }
  };

  const filteredQuestions = questions.filter((q) => {
    const resp = attempt.responses[q.id];
    const selected = resp?.selectedOption ?? null;
    if (filter === "all") return true;
    if (filter === "unanswered") return selected === null;
    if (filter === "correct") return selected === q.correctIndex;
    return selected !== null && selected !== q.correctIndex;
  });

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-6 dark:border-[#1F2937]">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
            {attempt.exam} · {attempt.mode === "exam" ? "Exam Mode" : "Practice Mode"} ·{" "}
            {attempt.passed ? "Pass Threshold Met" : "Below Pass Threshold"}
          </p>
          <h1 className="font-display text-3xl font-bold text-[#111827] dark:text-[#F8FAFC]">
            {attempt.testTitle}
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Completed in {formatTimer(attempt.timeTakenSeconds)} · Negative penalty deducted:{" "}
            <span className="font-mono tabular-nums">-{attempt.negativeDeduction.toFixed(2)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#D1D5DB]"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={onBackToTests}
            className="rounded-lg border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#D1D5DB]"
          >
            All Tests
          </button>
          {test && (
            <button
              type="button"
              onClick={onRetake}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retake Test
            </button>
          )}
        </div>
      </section>

      {/* Score Summary Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5 border-b border-[#E2E6EC] pb-6 dark:border-[#1F2937]">
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Final Score</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {attempt.score.toFixed(2)}
            <span className="text-sm font-normal text-[#6B7280]"> / {attempt.maxMarks}</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Percentage</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {attempt.percentage}%
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Accuracy</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#047857] dark:text-[#34D399]">
            {attempt.accuracyPercent}%
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Attempt Rate</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {attempt.attemptRatePercent}%
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Breakdown</p>
          <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {attempt.correct} right · {attempt.wrong} wrong · {attempt.unanswered} skip
          </p>
        </div>
      </section>

      {/* AI Performance Analysis (Part 11) */}
      <section className="rounded-xl border border-[#E2E6EC] bg-white p-5 space-y-3 dark:border-[#1F2937] dark:bg-[#111827] print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              AI Performance Analysis
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Diagnose weak areas, negative-marking loss, time management, and next revision steps.
            </p>
          </div>
          <button
            type="button"
            disabled={aiLoading}
            onClick={() => void handleAnalyzeWithAi()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {aiLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {aiAnalysis ? "Re-run AI Analysis" : "Analyze My Attempt"}
          </button>
        </div>
        {aiAnalysis && (
          <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4 text-sm leading-relaxed whitespace-pre-wrap text-[#1E293B] dark:border-[#1E40AF] dark:bg-[#1E3A8A]/20 dark:text-[#E2E8F0]">
            {aiAnalysis}
          </div>
        )}
      </section>

      {/* Subject Breakdown */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
          Subject Breakdown
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[#E2E6EC] bg-white dark:border-[#1F2937] dark:bg-[#111827]">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#6B7280] dark:border-[#1F2937] dark:text-[#9CA3AF]">
                <th className="px-5 py-3">Subject</th>
                <th className="px-4 py-3 text-right">Attempted</th>
                <th className="px-4 py-3 text-right">Correct</th>
                <th className="px-4 py-3 text-right">Wrong</th>
                <th className="px-4 py-3 text-right">Marks</th>
                <th className="px-5 py-3 text-right">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
              {attempt.subjectBreakdown.map((sub) => (
                <tr key={sub.subject}>
                  <td className="px-5 py-3.5 font-medium text-[#111827] dark:text-[#F8FAFC]">
                    {sub.subject}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
                    {sub.attempted}/{sub.total}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#047857] dark:text-[#34D399]">
                    {sub.correct}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#B91C1C] dark:text-[#F87171]">
                    {sub.wrong}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums font-medium text-[#111827] dark:text-[#F8FAFC]">
                    {sub.marksEarned.toFixed(2)} / {sub.maxMarks}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                    {sub.accuracyPercent}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Question Review */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Question-by-Question Review
          </h2>
          <div className="flex items-center gap-1 rounded-lg bg-[#EAECEF] p-1 dark:bg-[#1F2937]">
            {(["all", "correct", "wrong", "unanswered"] as ReviewFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize cursor-pointer ${
                  filter === key
                    ? "bg-white text-[#111827] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]"
                    : "text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF]"
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredQuestions.map((q) => {
            const resp = attempt.responses[q.id];
            const selected = resp?.selectedOption ?? null;
            const status =
              selected === null
                ? "unanswered"
                : selected === q.correctIndex
                  ? "correct"
                  : "wrong";

            return (
              <article
                key={q.id}
                className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                    {q.subject} · {q.topic} · {q.difficulty}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    {status === "correct" ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                        <span className="text-[#047857] dark:text-[#34D399]">Correct (+{q.marks})</span>
                      </>
                    ) : status === "wrong" ? (
                      <>
                        <XCircle className="h-4 w-4 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
                        <span className="text-[#B91C1C] dark:text-[#F87171]">Incorrect (-{q.negativeMarks})</span>
                      </>
                    ) : (
                      <>
                        <MinusCircle className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
                        <span className="text-[#6B7280] dark:text-[#9CA3AF]">Unanswered</span>
                      </>
                    )}
                  </span>
                </div>

                <p className="text-sm sm:text-base font-medium leading-relaxed text-[#111827] dark:text-[#F8FAFC]">
                  {q.stem[language]}
                </p>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                  {q.options[language].map((opt, idx) => {
                    const isKey = idx === q.correctIndex;
                    const isUser = idx === selected;
                    return (
                      <div
                        key={idx}
                        className={`rounded-lg border px-3 py-2 ${
                          isKey
                            ? "border-[#047857] bg-[#ECFDF5] text-[#065F46] font-medium dark:border-[#10B981] dark:bg-[#064E3B]/30 dark:text-[#6EE7B7]"
                            : isUser
                              ? "border-[#B91C1C] bg-[#FEF2F2] text-[#991B1B] dark:border-[#EF4444] dark:bg-[#450A0A]/30 dark:text-[#FCA5A5]"
                              : "border-[#E2E6EC] text-[#4B5563] dark:border-[#1F2937] dark:text-[#9CA3AF]"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}. {opt}
                      </div>
                    );
                  })}
                </div>

                <p className="border-t border-[#F1F5F9] pt-3 text-sm leading-relaxed text-[#374151] dark:border-[#1F2937] dark:text-[#D1D5DB]">
                  <span className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    Explanation:{" "}
                  </span>
                  {q.explanation[language]}
                </p>
              </article>
            );
          })}
          {filteredQuestions.length === 0 && (
            <p className="py-8 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              No questions match this filter.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
