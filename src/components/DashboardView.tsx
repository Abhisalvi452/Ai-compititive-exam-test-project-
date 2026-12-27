import { ArrowRight, BookOpen, Moon, Play, RotateCcw, Sun } from "lucide-react";
import type {
  ActiveTestSession,
  AppLanguage,
  AppView,
  ExamCategory,
  MockTestConfig,
  TestAttemptSummary,
  TestMode,
  ThemeMode,
} from "../types/exam";
import { UI_COPY } from "../data/i18n";
import { formatTimer } from "../utils/testEngine";

interface DashboardViewProps {
  language: AppLanguage;
  theme: ThemeMode;
  targetExam: ExamCategory;
  tests: MockTestConfig[];
  attempts: TestAttemptSummary[];
  savedPackIds: string[];
  activeSession: ActiveTestSession | null;
  onChangeLanguage: (lang: AppLanguage) => void;
  onToggleTheme: () => void;
  onChangeTargetExam: (exam: ExamCategory) => void;
  onStartTest: (test: MockTestConfig, mode: TestMode) => void;
  onResumeSession: () => void;
  onDiscardSession: () => void;
  onNavigate: (view: AppView) => void;
  onInspectAttempt: (attempt: TestAttemptSummary) => void;
}

const EXAM_FILTERS: ExamCategory[] = [
  "All",
  "UPSC",
  "SSC",
  "Banking",
  "Railways",
  "State PSC",
  "CUET",
];

const HERO_IMAGE_PATH = "/src/assets/images/hero_exam_study_desk_1798289654453.jpg";

export function DashboardView({
  language,
  theme,
  targetExam,
  tests,
  attempts,
  savedPackIds,
  activeSession,
  onChangeLanguage,
  onToggleTheme,
  onChangeTargetExam,
  onStartTest,
  onResumeSession,
  onDiscardSession,
  onNavigate,
  onInspectAttempt,
}: DashboardViewProps) {
  const copy = UI_COPY[language];

  const totalSolvedQuestions = attempts.reduce((acc, a) => acc + a.attempted, 0);
  const avgAccuracy =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((acc, a) => acc + a.accuracyPercent, 0) / attempts.length,
        )
      : 0;
  const dailyGoalTarget = 25;
  const dailyGoalPct = Math.min(100, Math.round((totalSolvedQuestions / dailyGoalTarget) * 100));

  const filteredTests =
    targetExam === "All"
      ? tests
      : tests.filter((t) => {
          if (targetExam === "State PSC" || targetExam === "CUET") {
            return t.exam === targetExam || t.id === "rrb-psc-cuet-1";
          }
          return t.exam === targetExam;
        });

  const activeTestMeta = activeSession
    ? tests.find((t) => t.id === activeSession.testId)
    : undefined;

  const weakestSubject = (() => {
    const subjectTotals = new Map<string, { correct: number; attempted: number }>();
    for (const att of attempts) {
      for (const s of att.subjectBreakdown) {
        const cur = subjectTotals.get(s.subject) ?? { correct: 0, attempted: 0 };
        cur.correct += s.correct;
        cur.attempted += s.attempted;
        subjectTotals.set(s.subject, cur);
      }
    }
    let worst: { subject: string; acc: number } | null = null;
    for (const [subject, st] of subjectTotals.entries()) {
      if (st.attempted === 0) continue;
      const acc = Math.round((st.correct / st.attempted) * 100);
      if (!worst || acc < worst.acc) {
        worst = { subject, acc };
      }
    }
    return worst;
  })();

  const guidanceMessage =
    attempts.length === 0
      ? language === "hi"
        ? "अपना पहला मॉक टेस्ट शुरू करें ताकि विषय-वार सटीकता और सुधार क्षेत्र तैयार हो सकें।"
        : "Complete your first mock test to unlock subject-wise accuracy insights and revision recommendations."
      : weakestSubject && weakestSubject.acc < 75
        ? language === "hi"
          ? `${weakestSubject.subject} में आपकी सटीकता ${weakestSubject.acc}% है। आज इस विषय के अभ्यास सेट को प्राथमिकता दें।`
          : `Your accuracy in ${weakestSubject.subject} is ${weakestSubject.acc}%. Prioritize one focused revision pack and practice drill today.`
        : language === "hi"
          ? `शानदार प्रदर्शन — औसत सटीकता ${avgAccuracy}% है। अब मुख्य परीक्षा उत्तर मूल्यांकन में एक वर्णनात्मक उत्तर का अभ्यास करें।`
          : `Strong consistency at ${avgAccuracy}% average accuracy. Try evaluating a Mains descriptive answer in the Answer Grader next.`;

  return (
    <div className="space-y-10">
      {/* Workspace Toolbar: Exam Filter + Language + Theme (kept out of top nav bar) */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E6EC] pb-4 dark:border-[#1F2937]">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={copy.targetExamLabel}>
          {EXAM_FILTERS.map((exam) => {
            const active = targetExam === exam;
            return (
              <button
                key={exam}
                type="button"
                onClick={() => onChangeTargetExam(exam)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                  active
                    ? "bg-[#111827] text-white dark:bg-[#F8FAFC] dark:text-[#0B1120]"
                    : "text-[#4B5563] hover:bg-[#EAECEF] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:bg-[#1F2937] dark:hover:text-[#F8FAFC]"
                }`}
              >
                {exam}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            className="inline-flex rounded-lg border border-[#E2E6EC] bg-white p-0.5 dark:border-[#374151] dark:bg-[#111827]"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage("en")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                language === "en"
                  ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/50 dark:text-[#93C5FD]"
                  : "text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage("hi")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                language === "hi"
                  ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/50 dark:text-[#93C5FD]"
                  : "text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF]"
              }`}
            >
              हिंदी
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E6EC] bg-white text-[#374151] cursor-pointer transition-colors hover:bg-[#F3F4F6] dark:border-[#374151] dark:bg-[#111827] dark:text-[#E5E7EB] dark:hover:bg-[#1F2937]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Recovery banner when an unfinished test session exists in localStorage */}
      {activeSession && activeTestMeta && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 dark:border-[#1E40AF] dark:bg-[#1E3A8A]/25">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[#1E3A8A] dark:text-[#BFDBFE]">
              {copy.actions.resumeTest}: {activeTestMeta.title}
            </p>
            <p className="text-xs text-[#1E40AF]/80 dark:text-[#93C5FD]">
              {activeSession.mode === "exam" ? "Exam Mode" : "Practice Mode"} ·{" "}
              <span className="font-mono tabular-nums">
                {formatTimer(activeSession.remainingSeconds)}
              </span>{" "}
              remaining · Auto-saved locally
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onResumeSession}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1E40AF]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Resume
            </button>
            <button
              type="button"
              onClick={onDiscardSession}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-xs font-medium text-[#1E3A8A] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#F8FAFC] dark:border-[#1E40AF] dark:bg-[#0B1120] dark:text-[#93C5FD]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.actions.discardSession}
            </button>
          </div>
        </div>
      )}

      {/* Hero Split — items-stretch so text column and image align cleanly */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between gap-6 lg:col-span-6 py-2">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wide text-[#1D4ED8] dark:text-[#60A5FA]">
              UPSC · SSC · Banking · Railways · State PSC · CUET
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.12] tracking-tight text-[#111827] dark:text-[#F8FAFC]">
              {copy.heroHeadline}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              {copy.heroSubhead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate("tests")}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
            >
              {copy.heroPrimaryCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("lab")}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-5 py-2.5 text-sm font-medium text-[#111827] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC] dark:hover:bg-[#1F2937]"
            >
              {copy.heroSecondaryCta}
            </button>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E2E6EC] bg-gradient-to-br from-[#EFF6FF] to-[#E2E8F0] lg:col-span-6 min-h-[260px] dark:border-[#1F2937] dark:from-[#1E293B] dark:to-[#0F172A]">
          <img
            src={HERO_IMAGE_PATH}
            alt="Minimalist study desk with Indian Polity and Economics textbooks, open notebook, and fountain pen"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Full-width 4-column metric strip below hero split */}
      <section
        aria-label="Study progress metrics"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4 border-y border-[#E2E6EC] py-6 dark:border-[#1F2937]"
      >
        <div>
          <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            {copy.metrics.attempts}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {attempts.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            {copy.metrics.accuracy}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {attempts.length > 0 ? `${avgAccuracy}%` : "—"}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            {copy.metrics.offlinePacks}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {savedPackIds.length}
            <span className="text-sm font-normal text-[#6B7280] dark:text-[#9CA3AF]"> / 4</span>
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            {copy.metrics.dailyGoal}
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
              {totalSolvedQuestions}
            </span>
            <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
              / {dailyGoalTarget} ({dailyGoalPct}%)
            </span>
          </div>
        </div>
      </section>

      {/* Study Guidance Strip */}
      <section className="rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1 max-w-3xl">
            <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
              {copy.studyCoachTitle}
            </p>
            <p className="text-sm leading-relaxed text-[#111827] dark:text-[#E5E7EB]">
              {guidanceMessage}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("grader")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer dark:text-[#60A5FA]"
            >
              Open Answer Grader
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Recommended Mock Tests */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F8FAFC]">
            {copy.sections.mockTests}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("tests")}
            className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer dark:text-[#60A5FA]"
          >
            View all tests
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredTests.map((test) => (
            <article
              key={test.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E6EC] bg-white p-6 transition-colors hover:border-[#CBD5E1] dark:border-[#1F2937] dark:bg-[#111827] dark:hover:border-[#374151]"
            >
              <div className="space-y-2">
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {test.exam} · {test.subject} · {test.language}
                </p>
                <h3 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {language === "hi" ? test.titleHi : test.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                  {test.description}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-4 dark:border-[#1F2937]">
                <p className="font-mono text-xs text-[#4B5563] tabular-nums dark:text-[#9CA3AF]">
                  {test.questionIds.length} Q · {test.durationMinutes} min · {test.totalMarks} marks
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStartTest(test, "practice")}
                    className="rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium text-[#374151] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
                  >
                    {copy.actions.practiceMode}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartTest(test, "exam")}
                    className="rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1E40AF] dark:bg-[#2563EB]"
                  >
                    {copy.actions.startExam}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Recent Attempts Table */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F8FAFC]">
          {copy.sections.recentAttempts}
        </h2>
        {attempts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-10 text-center dark:border-[#374151] dark:bg-[#111827]">
            <BookOpen className="mx-auto h-6 w-6 text-[#9CA3AF]" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-[#374151] dark:text-[#E5E7EB]">
              No completed attempts yet
            </p>
            <p className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Start any mock test above. Completed results are saved automatically in your browser.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E2E6EC] bg-white dark:border-[#1F2937] dark:bg-[#111827]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#6B7280] dark:border-[#1F2937] dark:text-[#9CA3AF]">
                  <th className="px-5 py-3">Test</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-4 py-3 text-right">Accuracy</th>
                  <th className="px-4 py-3 text-right">Time</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
                {attempts.slice(0, 6).map((att) => (
                  <tr
                    key={att.attemptId}
                    className="hover:bg-[#F9FAFB] dark:hover:bg-[#1F2937]/40"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#111827] dark:text-[#F8FAFC]">
                        {att.testTitle}
                      </p>
                      <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        {att.exam} · {att.correct}/{att.totalQuestions} correct
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#4B5563] dark:text-[#9CA3AF] capitalize">
                      {att.mode}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums font-medium text-[#111827] dark:text-[#F8FAFC]">
                      {att.score.toFixed(2)} / {att.maxMarks}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#374151] dark:text-[#D1D5DB]">
                      {att.accuracyPercent}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                      {formatTimer(att.timeTakenSeconds)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onInspectAttempt(att)}
                        className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer dark:text-[#60A5FA]"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
