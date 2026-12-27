import { Check, Clock, Download, FileCheck2, Share2, ShieldAlert } from "lucide-react";
import { useState } from "react";
import type {
  AppLanguage,
  ExamCategory,
  MockTestConfig,
  TestAttemptSummary,
  TestMode,
} from "../types/exam";
import { UI_COPY } from "../data/i18n";
import { exportAttemptsToCsv } from "../utils/platformLogic";

interface MockTestsViewProps {
  language: AppLanguage;
  targetExam: ExamCategory;
  tests: MockTestConfig[];
  attempts: TestAttemptSummary[];
  onChangeTargetExam: (exam: ExamCategory) => void;
  onStartTest: (test: MockTestConfig, mode: TestMode) => void;
}

const CATEGORIES: ExamCategory[] = [
  "All",
  "UPSC",
  "SSC",
  "Banking",
  "Railways",
  "State PSC",
  "CUET",
];

export function MockTestsView({
  language,
  targetExam,
  tests,
  attempts,
  onChangeTargetExam,
  onStartTest,
}: MockTestsViewProps) {
  const copy = UI_COPY[language];
  const [sharedId, setSharedId] = useState<string | null>(null);

  const filtered =
    targetExam === "All"
      ? tests
      : tests.filter((t) => {
          if (targetExam === "State PSC" || targetExam === "CUET") {
            return t.exam === targetExam || t.id === "rrb-psc-cuet-1";
          }
          return t.exam === targetExam;
        });

  const handleShareLink = async (testId: string) => {
    const url = `${window.location.origin}${window.location.pathname}?test=${encodeURIComponent(testId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setSharedId(testId);
      window.setTimeout(() => setSharedId(null), 1800);
    } catch {
      setSharedId(testId);
      window.setTimeout(() => setSharedId(null), 1800);
    }
  };

  const handleExportHistoryCsv = () => {
    const csv = exportAttemptsToCsv(attempts);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ai-exam-studio-test-history.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-6 dark:border-[#1F2937]">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            {copy.nav.tests}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            Choose Exam Mode for a strict timed simulation with results revealed only after submission, or Practice Mode for instant explanations, AI hints, and pause support.
          </p>

          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            {CATEGORIES.map((exam) => {
              const active = targetExam === exam;
              return (
                <button
                  key={exam}
                  type="button"
                  onClick={() => onChangeTargetExam(exam)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? "bg-[#111827] text-white dark:bg-[#F8FAFC] dark:text-[#0B1120]"
                      : "text-[#4B5563] hover:bg-[#EAECEF] dark:text-[#9CA3AF] dark:hover:bg-[#1F2937]"
                  }`}
                >
                  {exam}
                </button>
              );
            })}
          </div>
        </div>

        {attempts.length > 0 && (
          <button
            type="button"
            onClick={handleExportHistoryCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export History CSV ({attempts.length})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {filtered.map((test) => {
          const testAttempts = attempts.filter((a) => a.testId === test.id);
          const best =
            testAttempts.length > 0
              ? Math.max(...testAttempts.map((a) => a.score))
              : null;

          return (
            <article
              key={test.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    {test.exam} · {test.subject} · {test.language}
                  </p>
                  <button
                    type="button"
                    aria-label={`Copy shareable link for ${test.title}`}
                    onClick={() => void handleShareLink(test.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B7280] hover:text-[#1D4ED8] cursor-pointer shrink-0 dark:text-[#9CA3AF] dark:hover:text-[#60A5FA]"
                  >
                    {sharedId === test.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                        Link Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Share Link
                      </>
                    )}
                  </button>
                </div>
                <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {language === "hi" ? test.titleHi : test.title}
                </h2>
                <p className="text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                  {test.description}
                </p>

                <dl className="grid grid-cols-3 gap-3 border-t border-[#F1F5F9] pt-4 text-xs dark:border-[#1F2937]">
                  <div>
                    <dt className="flex items-center gap-1 text-[#6B7280] dark:text-[#9CA3AF]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Duration
                    </dt>
                    <dd className="mt-1 font-mono font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                      {test.durationMinutes} min
                    </dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1 text-[#6B7280] dark:text-[#9CA3AF]">
                      <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Marks
                    </dt>
                    <dd className="mt-1 font-mono font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                      {test.totalMarks} ({test.questionIds.length} Q)
                    </dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1 text-[#6B7280] dark:text-[#9CA3AF]">
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      Penalty
                    </dt>
                    <dd className="mt-1 font-mono font-semibold text-[#111827] dark:text-[#F8FAFC]">
                      {test.negativeMarkingLabel}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-4 dark:border-[#1F2937]">
                <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                  {best !== null
                    ? `Best: ${best.toFixed(2)} / ${test.totalMarks} · ${testAttempts.length} attempt${testAttempts.length === 1 ? "" : "s"}`
                    : `Passing mark: ${test.passingMarks}`}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStartTest(test, "practice")}
                    className="rounded-lg border border-[#D1D5DB] px-3.5 py-2 text-xs font-medium text-[#374151] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
                  >
                    {copy.actions.practiceMode}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartTest(test, "exam")}
                    className="rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1E40AF] dark:bg-[#2563EB]"
                  >
                    {copy.actions.startExam}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
