import {
  Award,
  Download,
  Flame,
  Plus,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import type {
  ExamQuestion,
  FlashcardItem,
  NotificationPrefs,
  StudyGoal,
  TestAttemptSummary,
} from "../types/exam";
import {
  buildHeatmapCells,
  buildPersonalMentorMessage,
  calculateXpAndLevel,
  computeReadinessForecast,
  computeStudyStreak,
  exportAttemptsToCsv,
  getIsoDateKey,
} from "../utils/platformLogic";

interface AnalyticsViewProps {
  studentName?: string;
  syllabusPercent?: number;
  dueRevisionsCount?: number;
  attempts: TestAttemptSummary[];
  questions: ExamQuestion[];
  savedPackIds: string[];
  flashcards: FlashcardItem[];
  readAffairIds: string[];
  activityByDate: Record<string, number>;
  dailyGoalTarget: number;
  goals?: StudyGoal[];
  prefs?: NotificationPrefs;
  onAddGoal?: (title: string, cadence: StudyGoal["cadence"], targetCount: number) => void;
  onStepGoal?: (id: string, delta: number) => void;
  onDeleteGoal?: (id: string) => void;
  onUpdatePrefs?: (patch: Partial<NotificationPrefs>) => void;
  onAskAiMentor?: (prompt: string) => void;
  onStartRevisionTests: () => void;
}

export function AnalyticsView({
  studentName = "Aspirant",
  syllabusPercent = 0,
  dueRevisionsCount = 0,
  attempts,
  questions,
  savedPackIds,
  flashcards,
  readAffairIds,
  activityByDate,
  dailyGoalTarget,
  goals = [],
  prefs,
  onAddGoal,
  onStepGoal,
  onDeleteGoal,
  onUpdatePrefs,
  onAskAiMentor,
  onStartRevisionTests,
}: AnalyticsViewProps) {
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCadence, setGoalCadence] = useState<StudyGoal["cadence"]>("Daily");
  const [goalTarget, setGoalTarget] = useState(5);

  const todayKey = getIsoDateKey();
  const masteredCardsCount = flashcards.filter((c) => c.mastery === "mastered").length;
  const xp = calculateXpAndLevel({
    attempts,
    savedPacksCount: savedPackIds.length,
    masteredCardsCount,
    readAffairsCount: readAffairIds.length,
  });
  const streak = computeStudyStreak(Object.keys(activityByDate), todayKey);
  const heatmap = buildHeatmapCells(activityByDate, todayKey, 56);

  // Aggregate subject analytics across all attempts
  const subjectStatsMap = new Map<
    string,
    { correct: number; wrong: number; attempted: number; total: number }
  >();
  const mistakeIds = new Set<string>();

  for (const att of attempts) {
    for (const s of att.subjectBreakdown) {
      const cur = subjectStatsMap.get(s.subject) ?? {
        correct: 0,
        wrong: 0,
        attempted: 0,
        total: 0,
      };
      cur.correct += s.correct;
      cur.wrong += s.wrong;
      cur.attempted += s.attempted;
      cur.total += s.total;
      subjectStatsMap.set(s.subject, cur);
    }
    for (const [qid, resp] of Object.entries(att.responses)) {
      const qObj = questions.find((q) => q.id === qid);
      if (qObj && resp.selectedOption !== null && resp.selectedOption !== qObj.correctIndex) {
        mistakeIds.add(qid);
      }
    }
  }

  const subjectRows = Array.from(subjectStatsMap.entries())
    .map(([subject, st]) => ({
      subject,
      ...st,
      accuracy: st.attempted > 0 ? Math.round((st.correct / st.attempted) * 100) : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy);

  const mistakeQuestions = Array.from(mistakeIds)
    .map((id) => questions.find((q) => q.id === id))
    .filter((q): q is ExamQuestion => Boolean(q));

  const todayCount = activityByDate[todayKey] ?? 0;
  const avgAccuracy =
    attempts.length > 0
      ? Math.round(attempts.reduce((s, a) => s + a.accuracyPercent, 0) / attempts.length)
      : null;
  const weakestSubject = subjectRows[0]?.subject ?? null;

  const mentor = buildPersonalMentorMessage({
    studentName,
    streakDays: streak,
    avgAccuracy,
    weakestSubject,
    dueRevisionsCount,
    dailyGoal: dailyGoalTarget,
    todayCount,
  });

  const forecast = computeReadinessForecast({
    syllabusPercent,
    avgAccuracy,
    streakDays: streak,
    attemptsCount: attempts.length,
  });

  const achievements = [
    {
      title: "First Mock Completed",
      unlocked: attempts.length >= 1,
      detail: "Finish your first timed test attempt.",
    },
    {
      title: "Offline Prepared",
      unlocked: savedPackIds.length >= 2,
      detail: "Cache at least 2 study packs locally.",
    },
    {
      title: "Active Recall Builder",
      unlocked: masteredCardsCount >= 2,
      detail: "Mark 2+ flashcards as mastered.",
    },
    {
      title: "Current Affairs Reader",
      unlocked: readAffairIds.length >= 2,
      detail: "Read 2+ daily current affairs briefs.",
    },
  ];

  const handleExportReport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      xp,
      streakDays: streak,
      readinessForecast: forecast,
      totalAttempts: attempts.length,
      subjectMastery: subjectRows,
      recentAttempts: attempts.map((a) => ({
        testTitle: a.testTitle,
        exam: a.exam,
        score: a.score,
        maxMarks: a.maxMarks,
        accuracyPercent: a.accuracyPercent,
        submittedAt: new Date(a.submittedAt).toISOString(),
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ai-exam-studio-analytics-${todayKey}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = exportAttemptsToCsv(attempts);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ai-exam-studio-attempts-${todayKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            Analytics, Streaks & Mentor
          </h1>
          <p className="max-w-2xl text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Track XP progression, readiness forecast, custom study goals, subject mastery, and recurring mistakes across every test attempt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={attempts.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] cursor-pointer hover:bg-[#F9FAFB] disabled:opacity-50 dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Report JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF] print:hidden"
          >
            Print / PDF Report
          </button>
        </div>
      </div>

      {/* AI Personal Mentor & Readiness Forecast (Part 15) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-6 lg:col-span-8 dark:border-[#1E40AF] dark:bg-[#1E3A8A]/20">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Personal Study Mentor
            </p>
            <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F8FAFC]">
              {mentor.headline}
            </h2>
            <p className="text-sm leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
              {mentor.body}
            </p>
          </div>
          {onAskAiMentor && (
            <div>
              <button
                type="button"
                onClick={() =>
                  onAskAiMentor(
                    `Act as my personal competitive exam mentor. Current stats: streak ${streak} days, average accuracy ${avgAccuracy ?? "not yet measured"}%, syllabus completed ${syllabusPercent}%, weakest subject ${weakestSubject ?? "TBD"}, due revisions ${dueRevisionsCount}. Give me a crisp 3-step action plan for today.`,
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF] dark:bg-[#2563EB]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Get Live AI Study Plan
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-4 dark:border-[#1F2937] dark:bg-[#111827]">
          <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            Exam Readiness Estimate
          </p>
          <p className="font-mono text-3xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {forecast.score}%
          </p>
          <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
            {forecast.label}
          </p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F6] dark:bg-[#1F2937]">
            <div
              className="h-full rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA]"
              style={{ width: `${forecast.score}%` }}
            />
          </div>
          <p className="pt-1 text-xs leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">
            {forecast.guidance}
          </p>
        </div>
      </section>

      {/* Top 4 KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4 border-b border-[#E2E6EC] pb-6 dark:border-[#1F2937]">
        <div>
          <p className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            Level & Rank
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            Lv. {xp.level}
          </p>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            {xp.levelTitle} · <span className="font-mono tabular-nums">{xp.totalXp} XP</span> ({xp.xpInCurrentLevel}/{xp.xpNeededForNext})
          </p>
        </div>

        <div>
          <p className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Study Streak
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {streak} {streak === 1 ? "day" : "days"}
          </p>
        </div>

        <div>
          <p className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            Today&apos;s Activity
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {todayCount}
            <span className="text-sm font-normal text-[#6B7280]"> / {dailyGoalTarget} actions</span>
          </p>
        </div>

        <div>
          <p className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            Mistakes to Revise
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#B91C1C] dark:text-[#F87171]">
            {mistakeQuestions.length}
          </p>
        </div>
      </section>

      {/* Custom Goal Tracker (Part 15) */}
      {onAddGoal && (
        <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Custom Study Goals
            </h2>
            <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Daily, weekly, and monthly milestones saved locally
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!goalTitle.trim()) return;
              onAddGoal(goalTitle.trim(), goalCadence, Math.max(1, goalTarget));
              setGoalTitle("");
            }}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
          >
            <input
              type="text"
              aria-label="Goal title"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g., Solve 10 Polity PYQs"
              className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs sm:col-span-6 dark:border-[#374151] dark:bg-[#0B1120]"
            />
            <select
              aria-label="Goal cadence"
              value={goalCadence}
              onChange={(e) => setGoalCadence(e.target.value as StudyGoal["cadence"])}
              className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs sm:col-span-2 dark:border-[#374151] dark:bg-[#0B1120]"
            >
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
            </select>
            <input
              type="number"
              aria-label="Goal target count"
              min={1}
              max={200}
              value={goalTarget}
              onChange={(e) => setGoalTarget(Number(e.target.value))}
              className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs font-mono sm:col-span-2 dark:border-[#374151] dark:bg-[#0B1120]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF] sm:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Goal
            </button>
          </form>

          {goals.length === 0 ? (
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              No custom study goals yet. Create your first daily, weekly, or monthly goal above.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
              {goals.map((g) => {
                const pct = Math.min(100, Math.round((g.currentCount / Math.max(1, g.targetCount)) * 100));
                const done = g.currentCount >= g.targetCount;
                return (
                  <div key={g.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                    <div className="min-w-[200px] flex-1 space-y-1">
                      <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                        {g.title}{" "}
                        <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF]">
                          · {g.cadence}
                        </span>
                      </p>
                      <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-[#EEF2F6] dark:bg-[#1F2937]">
                        <div
                          className={`h-full rounded-full ${done ? "bg-[#047857]" : "bg-[#1D4ED8]"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                        {g.currentCount}/{g.targetCount}
                      </span>
                      {onStepGoal && (
                        <>
                          <button
                            type="button"
                            onClick={() => onStepGoal(g.id, -1)}
                            disabled={g.currentCount <= 0}
                            className="rounded border border-[#D1D5DB] px-2 py-0.5 cursor-pointer disabled:opacity-40 dark:border-[#374151]"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => onStepGoal(g.id, 1)}
                            className="rounded bg-[#1D4ED8] px-2 py-0.5 font-semibold text-white cursor-pointer"
                          >
                            +1
                          </button>
                        </>
                      )}
                      {onDeleteGoal && (
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(g.id)}
                          aria-label={`Delete goal ${g.title}`}
                          className="ml-1 text-[#B91C1C] cursor-pointer dark:text-[#F87171]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 8-Week Activity Heatmap */}
      <section className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            56-Day Study Activity Heatmap
          </h2>
          <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Tests, flashcards, and briefs logged locally
          </span>
        </div>
        <div className="grid grid-cols-14 sm:grid-cols-28 gap-1.5 pt-1" aria-label="Study activity grid">
          {heatmap.map((cell) => {
            const tone =
              cell.level === 0
                ? "bg-[#F1F5F9] dark:bg-[#1E293B]"
                : cell.level === 1
                  ? "bg-[#BFDBFE] dark:bg-[#1E3A8A]"
                  : cell.level === 2
                    ? "bg-[#60A5FA] dark:bg-[#2563EB]"
                    : "bg-[#1D4ED8] dark:bg-[#60A5FA]";
            return (
              <div
                key={cell.dateKey}
                title={`${cell.dateKey}: ${cell.count} study actions`}
                className={`h-4 w-full rounded-sm ${tone}`}
              />
            );
          })}
        </div>
      </section>

      {/* Subject Mastery & Weak Area Detection */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-7 dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Subject Mastery & Weak Topics
            </h2>
            <button
              type="button"
              onClick={onStartRevisionTests}
              className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
            >
              Practice Mock Tests
            </button>
          </div>

          {subjectRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Complete a mock test to generate subject-level accuracy bars and weak topic alerts.
            </p>
          ) : (
            <div className="space-y-3">
              {subjectRows.map((row) => (
                <div key={row.subject} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#111827] dark:text-[#F8FAFC]">
                      {row.subject}
                    </span>
                    <span className="font-mono tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
                      {row.correct}/{row.attempted} correct · {row.accuracy}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F6] dark:bg-[#1F2937]">
                    <div
                      className={`h-full rounded-full ${
                        row.accuracy >= 75
                          ? "bg-[#047857] dark:bg-[#10B981]"
                          : row.accuracy >= 50
                            ? "bg-[#D97706] dark:bg-[#F59E0B]"
                            : "bg-[#B91C1C] dark:bg-[#EF4444]"
                      }`}
                      style={{ width: `${Math.max(4, row.accuracy)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-5 dark:border-[#1F2937] dark:bg-[#111827]">
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Achievements
          </h2>
          <div className="space-y-3">
            {achievements.map((ach) => (
              <div
                key={ach.title}
                className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-3 last:border-b-0 last:pb-0 dark:border-[#1F2937]"
              >
                <div>
                  <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                    {ach.title}
                  </p>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    {ach.detail}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 ${
                    ach.unlocked
                      ? "text-[#047857] dark:text-[#34D399]"
                      : "text-[#9CA3AF]"
                  }`}
                >
                  {ach.unlocked ? "Unlocked" : "Locked"}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Privacy & Leaderboard Preferences (Part 15) */}
      {prefs && onUpdatePrefs && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E6EC] bg-white px-5 py-4 text-xs dark:border-[#1F2937] dark:bg-[#111827]">
          <span className="font-medium text-[#111827] dark:text-[#F8FAFC]">
            Privacy & Sharing Preferences
          </span>
          <div className="flex flex-wrap items-center gap-6 text-[#4B5563] dark:text-[#9CA3AF]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.analyticsOptIn}
                onChange={(e) => onUpdatePrefs({ analyticsOptIn: e.target.checked })}
                className="h-4 w-4 accent-[#1D4ED8]"
              />
              <span>Enable local study analytics & mentor hints</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.leaderboardOptIn}
                onChange={(e) => onUpdatePrefs({ leaderboardOptIn: e.target.checked })}
                className="h-4 w-4 accent-[#1D4ED8]"
              />
              <span>Opt in to leaderboard participation (when synced)</span>
            </label>
          </div>
        </section>
      )}

      {/* Mistake Review Bank */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
          Mistake Review Bank
        </h2>
        {mistakeQuestions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-8 text-center text-xs text-[#6B7280] dark:border-[#374151] dark:bg-[#111827] dark:text-[#9CA3AF]">
            Wrong answers from your mock tests will automatically collect here for rapid revision.
          </p>
        ) : (
          <div className="space-y-3">
            {mistakeQuestions.map((q) => (
              <article
                key={q.id}
                className="rounded-xl border border-[#E2E6EC] bg-white p-5 space-y-2 dark:border-[#1F2937] dark:bg-[#111827]"
              >
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {q.exam} · {q.subject} · {q.topic}
                </p>
                <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                  {q.stem.en}
                </p>
                <p className="text-xs text-[#047857] dark:text-[#34D399]">
                  Correct: {String.fromCharCode(65 + q.correctIndex)}. {q.options.en[q.correctIndex]}
                </p>
                <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                  {q.explanation.en}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
