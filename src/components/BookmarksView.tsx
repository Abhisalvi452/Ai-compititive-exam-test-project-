import { ArrowRight, Bookmark, Trash2 } from "lucide-react";
import { useState } from "react";
import type {
  AppView,
  BookmarkEntityType,
  UnifiedBookmark,
} from "../types/exam";

interface BookmarksViewProps {
  bookmarks: UnifiedBookmark[];
  onRemoveBookmark: (id: string) => void;
  onNavigate: (view: AppView) => void;
}

const FILTER_LABELS: Array<[BookmarkEntityType | "all", string]> = [
  ["all", "All Saved"],
  ["exam", "Exams"],
  ["chapter", "Chapters"],
  ["note", "Notes"],
  ["question", "Questions"],
  ["test", "Tests"],
  ["affair", "Current Affairs"],
];

export function BookmarksView({
  bookmarks,
  onRemoveBookmark,
  onNavigate,
}: BookmarksViewProps) {
  const [filter, setFilter] = useState<BookmarkEntityType | "all">("all");

  const visible =
    filter === "all"
      ? bookmarks
      : bookmarks.filter((b) => b.type === filter);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
          Saved Bookmarks Hub
        </h1>
        <p className="max-w-2xl text-sm text-[#4B5563] dark:text-[#9CA3AF]">
          All exams, syllabus chapters, study notes, mock test questions, and current affairs briefs bookmarked for quick revision—grouped by type.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter bookmarks by type">
        {FILTER_LABELS.map(([key, label]) => {
          const count =
            key === "all"
              ? bookmarks.length
              : bookmarks.filter((b) => b.type === key).length;
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-[#111827] text-white dark:bg-[#F8FAFC] dark:text-[#0B1120]"
                  : "border border-[#E2E6EC] bg-white text-[#4B5563] dark:border-[#374151] dark:bg-[#111827] dark:text-[#9CA3AF]"
              }`}
            >
              {label} ({count})
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center space-y-2 dark:border-[#374151] dark:bg-[#111827]">
          <Bookmark className="mx-auto h-6 w-6 text-[#9CA3AF]" aria-hidden="true" />
          <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
            No bookmarks in this category yet
          </p>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Tap the Bookmark button on any exam, chapter, note section, mock question, or current affairs brief to save it here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#E2E6EC] rounded-xl border border-[#E2E6EC] bg-white dark:divide-[#1F2937] dark:border-[#1F2937] dark:bg-[#111827]">
          {visible.map((bm) => (
            <li
              key={bm.id}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-[11px] font-medium capitalize text-[#1D4ED8] dark:text-[#60A5FA]">
                  {bm.type}
                </p>
                <p className="truncate text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                  {bm.title}
                </p>
                <p className="truncate text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {bm.subtitle}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate(bm.targetView)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove bookmark ${bm.title}`}
                  onClick={() => onRemoveBookmark(bm.id)}
                  className="text-[#9CA3AF] hover:text-[#B91C1C] cursor-pointer dark:hover:text-[#F87171]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
