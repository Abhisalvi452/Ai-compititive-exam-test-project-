import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";
import type {
  AppView,
  ExamCategory,
  ExamDetail,
  FlashcardItem,
  RevisionEntry,
  TestAttemptSummary,
} from "../types/exam";
import { getIsoDateKey } from "../utils/platformLogic";

interface StudyJourneyViewProps {
  targetExam: ExamCategory;
  exams: ExamDetail[];
  completedChapterIds: string[];
  revisionEntries: RevisionEntry[];
  attempts: TestAttemptSummary[];
  flashcards: FlashcardItem[];
  dailyStudyMinutes: number;
  onToggleChapterComplete: (chapterId: string, title: string, subject: string) => void;
  onToggleRevisionDone: (revisionId: string) => void;
  onAskAiExplain: (prompt: string) => void;
  onNavigate: (view: AppView) => void;
}

export function StudyJourneyView({
  targetExam,
  exams,
  completedChapterIds,
  revisionEntries,
  attempts,
  flashcards,
  dailyStudyMinutes,
  onToggleChapterComplete,
  onToggleRevisionDone,
  onAskAiExplain,
  onNavigate,
}: StudyJourneyViewProps) {
  const todayKey = getIsoDateKey();
  const focusExam =
    targetExam !== "All"
      ? exams.find((e) => e.id === targetExam) ?? exams[0]
      : exams[0];

  const allChapters = focusExam.subjects.flatMap((s) =>
    s.chapters.map((ch) => ({ ...ch, subject: s.name })),
  );
  const nextChapter = allChapters.find((c) => !completedChapterIds.includes(c.id)) ?? allChapters[0];
  const dueRevisions = revisionEntries.filter(
    (r) => !r.completed && r.dueDateKey <= todayKey,
  );
  const pendingReviewCards = flashcards.filter((f) => f.mastery !== "mastered").length;

  const dailyPlan = [
    {
      step: "1",
      title: nextChapter ? `Read chapter: ${nextChapter.title}` : "Review completed notes",
      meta: nextChapter ? `${nextChapter.subject} · ~${nextChapter.estimatedMinutes} min` : "All chapters checked",
      actionLabel: "Open Notes",
      onAction: () => onNavigate("packs"),
      done: nextChapter ? completedChapterIds.includes(nextChapter.id) : true,
    },
    {
      step: "2",
      title: "Practice 1 timed mock test sprint",
      meta: `${attempts.length} completed so far · ${focusExam.shortName}`,
      actionLabel: "Go to Tests",
      onAction: () => onNavigate("tests"),
      done: attempts.some((a) => getIsoDateKey(a.submittedAt) === todayKey),
    },
    {
      step: "3",
      title: "Clear active-recall flashcards",
      meta: `${pendingReviewCards} cards pending mastery`,
      actionLabel: "Review Deck",
      onAction: () => onNavigate("flashcards"),
      done: pendingReviewCards === 0,
    },
    {
      step: "4",
      title: "Read today's Current Affairs brief",
      meta: "Stay prelims-ready in 5 min",
      actionLabel: "Open Briefs",
      onAction: () => onNavigate("affairs"),
      done: false,
    },
    {
      step: "5",
      title: "Run an AI Tutor doubt check",
      meta: "Ask a trap question or request a quick quiz",
      actionLabel: "Ask AI Tutor",
      onAction: () =>
        onAskAiExplain(
          nextChapter
            ? `Give me a 2-minute high-yield revision summary and 1 exam trap on: ${nextChapter.title}`
            : `Create a quick revision strategy for ${focusExam.shortName}`,
        ),
      done: false,
    },
  ];

  const completedCount = allChapters.filter((c) => completedChapterIds.includes(c.id)).length;
  const pct = allChapters.length ? Math.round((completedCount / allChapters.length) * 100) : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            Study Journey & Revision Planner
          </h1>
          <p className="max-w-2xl text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Daily guided study path for <strong className="font-semibold text-[#111827] dark:text-[#F8FAFC]">{focusExam.shortName}</strong> ({dailyStudyMinutes} min/day target) with automatic 1-3-7-30 day spaced revision scheduling.
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Syllabus Completion</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
            {pct}% <span className="text-xs font-normal text-[#6B7280]">({completedCount}/{allChapters.length})</span>
          </p>
        </div>
      </div>

      {/* Today's Guided Journey */}
      <section className="space-y-3 rounded-2xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Today&apos;s Study Journey
          </h2>
          <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            {todayKey}
          </span>
        </div>

        <ol className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
          {dailyPlan.map((task) => (
            <li
              key={task.step}
              className="flex flex-wrap items-center justify-between gap-4 py-3.5"
            >
              <div className="flex items-start gap-3">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                    task.done
                      ? "bg-[#ECFDF5] text-[#047857] dark:bg-[#064E3B]/40 dark:text-[#34D399]"
                      : "bg-[#F3F4F6] text-[#374151] dark:bg-[#1F2937] dark:text-[#D1D5DB]"
                  }`}
                >
                  {task.step}
                </span>
                <div>
                  <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                    {task.title}
                  </p>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    {task.meta}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={task.onAction}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
              >
                {task.actionLabel}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Chapter Checklist */}
        <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-7 dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Chapter Progress Tracker
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Checking a chapter complete automatically creates 1, 3, 7, and 30-day revision reminders.
            </p>
          </div>

          <ul className="space-y-2.5">
            {allChapters.map((ch) => {
              const done = completedChapterIds.includes(ch.id);
              return (
                <li
                  key={ch.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F1F5F9] bg-[#F8FAFC] p-3.5 dark:border-[#1F2937] dark:bg-[#0B1120]"
                >
                  <button
                    type="button"
                    onClick={() => onToggleChapterComplete(ch.id, ch.title, ch.subject)}
                    className="flex items-start gap-2.5 text-left cursor-pointer min-w-0 flex-1"
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        done
                          ? "text-[#047857] dark:text-[#34D399]"
                          : "text-[#CBD5E1] dark:text-[#4B5563]"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          done
                            ? "line-through text-[#6B7280]"
                            : "text-[#111827] dark:text-[#F8FAFC]"
                        }`}
                      >
                        {ch.title}
                      </p>
                      <p className="flex items-center gap-2 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                        <span>{ch.subject}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {ch.estimatedMinutes} min
                        </span>
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAskAiExplain(`Explain "${ch.title}" (${ch.subject}) for ${focusExam.shortName} with key articles/formulas and common traps.`)
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline shrink-0 cursor-pointer dark:text-[#60A5FA]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    AI Explain
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 1-3-7-30 Day Spaced Revision Queue */}
        <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-5 h-fit dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              <CalendarClock className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              1-3-7-30 Revision Queue
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#6B7280]">
              {dueRevisions.length} due
            </span>
          </div>

          {revisionEntries.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Mark any chapter complete on the left to auto-generate its 1-day, 3-day, 7-day, and 30-day revision milestones.
            </p>
          ) : (
            <ul className="space-y-2 max-h-[420px] overflow-y-auto">
              {[...revisionEntries]
                .sort((a, b) => a.dueDateKey.localeCompare(b.dueDateKey))
                .slice(0, 16)
                .map((rev) => (
                  <li
                    key={rev.id}
                    className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-2.5 last:border-b-0 dark:border-[#1F2937]"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleRevisionDone(rev.id)}
                      className="flex items-start gap-2 text-left cursor-pointer"
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          rev.completed
                            ? "text-[#047857] dark:text-[#34D399]"
                            : "text-[#CBD5E1] dark:text-[#4B5563]"
                        }`}
                        aria-hidden="true"
                      />
                      <div>
                        <p className={`text-xs font-medium ${rev.completed ? "line-through text-[#6B7280]" : "text-[#111827] dark:text-[#F8FAFC]"}`}>
                          {rev.chapterTitle}
                        </p>
                        <p className="text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                          Day +{rev.intervalDays} · Due {rev.dueDateKey}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
