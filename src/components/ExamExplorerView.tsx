import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Search,
  Star,
} from "lucide-react";
import { useMemo, useState } from "react";
import type {
  AppView,
  ExamCategory,
  ExamDetail,
  UnifiedBookmark,
} from "../types/exam";

interface ExamExplorerViewProps {
  exams: ExamDetail[];
  favoriteExamIds: string[];
  recentExamIds: string[];
  completedChapterIds: string[];
  bookmarks: UnifiedBookmark[];
  onToggleFavoriteExam: (examId: string) => void;
  onSelectTargetExam: (exam: ExamCategory) => void;
  onRecordRecentExam: (examId: string) => void;
  onToggleChapterComplete: (chapterId: string, title: string, subject: string) => void;
  onToggleBookmark: (entry: Omit<UnifiedBookmark, "id" | "createdAt">) => void;
  onNavigate: (view: AppView) => void;
}

export function ExamExplorerView({
  exams,
  favoriteExamIds,
  recentExamIds,
  completedChapterIds,
  bookmarks,
  onToggleFavoriteExam,
  onSelectTargetExam,
  onRecordRecentExam,
  onToggleChapterComplete,
  onToggleBookmark,
  onNavigate,
}: ExamExplorerViewProps) {
  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(exams[0]?.id ?? "UPSC");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exams.filter((ex) => {
      if (onlyFavorites && !favoriteExamIds.includes(ex.id)) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.shortName.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q) ||
        ex.subjects.some((s) => s.name.toLowerCase().includes(q))
      );
    });
  }, [exams, query, onlyFavorites, favoriteExamIds]);

  const activeExam = exams.find((e) => e.id === selectedId) ?? filtered[0] ?? exams[0];

  const isBookmarked = (type: UnifiedBookmark["type"], refId: string) =>
    bookmarks.some((b) => b.type === type && b.refId === refId);

  const countExamProgress = (ex: ExamDetail) => {
    const allChapters = ex.subjects.flatMap((s) => s.chapters);
    const done = allChapters.filter((c) => completedChapterIds.includes(c.id)).length;
    return { done, total: allChapters.length, pct: allChapters.length ? Math.round((done / allChapters.length) * 100) : 0 };
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            All Exams & Syllabus Explorer
          </h1>
          <p className="max-w-2xl text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Compare eligibility, age limits, selection stages, and subject-wise chapter progress across India&apos;s major government exams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
            <label htmlFor="exam-explorer-search" className="sr-only">Search exams</label>
            <input
              id="exam-explorer-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exam or subject..."
              className="rounded-lg border border-[#D1D5DB] bg-white py-2 pl-8 pr-3 text-xs text-[#111827] dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
              onlyFavorites
                ? "border-[#D97706] bg-[#FFFBEB] text-[#92400E] dark:border-[#B45309] dark:bg-[#451A03]/40 dark:text-[#FCD34D]"
                : "border-[#D1D5DB] bg-white text-[#374151] dark:border-[#374151] dark:bg-[#111827] dark:text-[#D1D5DB]"
            }`}
          >
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
            Favorites ({favoriteExamIds.length})
          </button>
        </div>
      </div>

      {recentExamIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#6B7280] dark:text-[#9CA3AF]">Recently viewed:</span>
          {recentExamIds.map((rid) => {
            const match = exams.find((e) => e.id === rid);
            if (!match) return null;
            return (
              <button
                key={rid}
                type="button"
                onClick={() => setSelectedId(rid)}
                className="rounded-md border border-[#E2E6EC] bg-white px-2.5 py-1 font-medium text-[#111827] cursor-pointer hover:border-[#93C5FD] dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC]"
              >
                {match.shortName}
              </button>
            );
          })}
        </div>
      )}

      {/* Exam Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((ex) => {
          const isFav = favoriteExamIds.includes(ex.id);
          const isActive = activeExam?.id === ex.id;
          const prog = countExamProgress(ex);
          return (
            <article
              key={ex.id}
              onClick={() => {
                setSelectedId(ex.id);
                onRecordRecentExam(ex.id);
              }}
              className={`flex flex-col justify-between rounded-xl border p-5 cursor-pointer transition-colors ${
                isActive
                  ? "border-[#1D4ED8] bg-[#EFF6FF]/60 dark:border-[#3B82F6] dark:bg-[#1E3A8A]/20"
                  : "border-[#E2E6EC] bg-white hover:border-[#CBD5E1] dark:border-[#1F2937] dark:bg-[#111827]"
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                    {ex.category}
                  </p>
                  <button
                    type="button"
                    aria-label={isFav ? `Remove ${ex.shortName} from favorites` : `Favorite ${ex.shortName}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavoriteExam(ex.id);
                    }}
                    className={`cursor-pointer p-0.5 ${
                      isFav ? "text-[#D97706] dark:text-[#FBBF24]" : "text-[#9CA3AF] hover:text-[#4B5563]"
                    }`}
                  >
                    <Star className="h-4 w-4" fill={isFav ? "currentColor" : "none"} aria-hidden="true" />
                  </button>
                </div>
                <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {ex.name}
                </h2>
                <p className="text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                  {ex.description}
                </p>
              </div>

              <div className="mt-4 space-y-2 border-t border-[#E2E6EC]/70 pt-3 dark:border-[#1F2937]">
                <div className="flex items-center justify-between text-xs tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                  <span>{prog.done}/{prog.total} chapters</span>
                  <span className="font-mono font-medium text-[#111827] dark:text-[#F8FAFC]">{prog.pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EB] dark:bg-[#1F2937]">
                  <div
                    className="h-full rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA]"
                    style={{ width: `${prog.pct}%` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Selected Exam Detail Drawer Panel */}
      {activeExam && (
        <section className="space-y-6 rounded-2xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                Exam Overview · {activeExam.languages}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                {activeExam.name}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onToggleBookmark({
                    type: "exam",
                    refId: activeExam.id,
                    title: activeExam.name,
                    subtitle: activeExam.category,
                    targetView: "exams",
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB]"
              >
                <Bookmark
                  className="h-3.5 w-3.5"
                  fill={isBookmarked("exam", activeExam.id) ? "currentColor" : "none"}
                  aria-hidden="true"
                />
                {isBookmarked("exam", activeExam.id) ? "Saved" : "Bookmark Exam"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectTargetExam(activeExam.id);
                  onNavigate("tests");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
              >
                Start Preparation
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div>
              <dt className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Eligibility</dt>
              <dd className="mt-1 text-xs leading-relaxed font-medium text-[#111827] dark:text-[#F8FAFC]">
                {activeExam.eligibility}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Age Limit</dt>
              <dd className="mt-1 text-xs leading-relaxed font-medium text-[#111827] dark:text-[#F8FAFC]">
                {activeExam.ageLimit}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Selection Process</dt>
              <dd className="mt-1 text-xs leading-relaxed font-medium text-[#111827] dark:text-[#F8FAFC]">
                {activeExam.selectionProcess.join(" → ")}
              </dd>
            </div>
          </dl>

          {/* Subjects & Chapter Checklist */}
          <div className="space-y-4 border-t border-[#F1F5F9] pt-5 dark:border-[#1F2937]">
            <h3 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Subjects & Syllabus Chapters
            </h3>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {activeExam.subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-4 space-y-3 dark:border-[#1F2937] dark:bg-[#0B1120]"
                >
                  <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {sub.name}
                  </p>
                  <ul className="space-y-2">
                    {sub.chapters.map((ch) => {
                      const done = completedChapterIds.includes(ch.id);
                      const bm = isBookmarked("chapter", ch.id);
                      return (
                        <li
                          key={ch.id}
                          className="flex items-start justify-between gap-3 rounded-lg bg-white p-3 text-xs dark:bg-[#111827]"
                        >
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => onToggleChapterComplete(ch.id, ch.title, sub.name)}
                              className="flex items-start gap-2 text-left cursor-pointer"
                            >
                              <CheckCircle2
                                className={`mt-0.5 h-4 w-4 shrink-0 ${
                                  done
                                    ? "text-[#047857] dark:text-[#34D399]"
                                    : "text-[#CBD5E1] dark:text-[#4B5563]"
                                }`}
                                aria-hidden="true"
                              />
                              <span
                                className={`font-medium ${
                                  done
                                    ? "line-through text-[#6B7280]"
                                    : "text-[#111827] dark:text-[#F8FAFC]"
                                }`}
                              >
                                {ch.title}
                              </span>
                            </button>
                            <p className="flex items-center gap-2 pl-6 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {ch.estimatedMinutes} min
                              </span>
                              <span>·</span>
                              <span>{ch.difficulty}</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label={`Bookmark chapter ${ch.title}`}
                            onClick={() =>
                              onToggleBookmark({
                                type: "chapter",
                                refId: ch.id,
                                title: ch.title,
                                subtitle: `${activeExam.shortName} · ${sub.name}`,
                                targetView: "journey",
                              })
                            }
                            className={`shrink-0 cursor-pointer p-1 ${
                              bm ? "text-[#1D4ED8] dark:text-[#60A5FA]" : "text-[#9CA3AF] hover:text-[#4B5563]"
                            }`}
                          >
                            <Bookmark className="h-3.5 w-3.5" fill={bm ? "currentColor" : "none"} aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
