import { Bookmark, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import type { CurrentAffairItem } from "../types/exam";

interface CurrentAffairsViewProps {
  items: CurrentAffairItem[];
  readIds: string[];
  bookmarkedIds: string[];
  onToggleRead: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}

const CATEGORIES = [
  "All",
  "Polity",
  "Economy",
  "Science",
  "Environment",
  "International",
] as const;

export function CurrentAffairsView({
  items,
  readIds,
  bookmarkedIds,
  onToggleRead,
  onToggleBookmark,
}: CurrentAffairsViewProps) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [expandedId, setExpandedId] = useState<string | null>(items[0]?.id ?? null);

  const filtered =
    category === "All" ? items : items.filter((item) => item.category === category);

  return (
    <div className="space-y-6">
      <div className="space-y-2 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            Daily Current Affairs
          </h1>
          <span className="font-mono text-xs text-[#6B7280] tabular-nums dark:text-[#9CA3AF]">
            {readIds.length} / {items.length} read · {bookmarkedIds.length} bookmarked
          </span>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
          Exam-distilled current affairs briefs mapped directly to Prelims and Mains themes. Reading each brief earns +10 XP.
        </p>

        <div className="flex flex-wrap items-center gap-1.5 pt-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                category === cat
                  ? "bg-[#111827] text-white dark:bg-[#F8FAFC] dark:text-[#0B1120]"
                  : "text-[#4B5563] hover:bg-[#EAECEF] dark:text-[#9CA3AF] dark:hover:bg-[#1F2937]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((item) => {
          const isRead = readIds.includes(item.id);
          const isSaved = bookmarkedIds.includes(item.id);
          const expanded = expandedId === item.id;

          return (
            <article
              key={item.id}
              className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5 max-w-3xl">
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    {item.category} · {item.date} · {item.exams.join(" / ")}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {item.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(item.id)}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? "Remove bookmark" : "Bookmark article"}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      isSaved
                        ? "border-[#93C5FD] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#1E40AF] dark:bg-[#1E3A8A]/35 dark:text-[#93C5FD]"
                        : "border-[#D1D5DB] text-[#4B5563] dark:border-[#374151] dark:text-[#D1D5DB]"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    {isSaved ? "Saved" : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleRead(item.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                      isRead
                        ? "bg-[#ECFDF5] text-[#047857] dark:bg-[#064E3B]/40 dark:text-[#6EE7B7]"
                        : "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {isRead ? "Read" : "Mark Read"}
                  </button>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                {item.summary}
              </p>

              <button
                type="button"
                onClick={() => setExpandedId(expanded ? null : item.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
              >
                {expanded ? (
                  <>
                    Hide key takeaways
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    Show key takeaways & exam angle
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </button>

              {expanded && (
                <div className="space-y-3 border-t border-[#F1F5F9] pt-3 dark:border-[#1F2937]">
                  <ul className="space-y-1.5 text-sm text-[#374151] dark:text-[#D1D5DB]">
                    {item.keyTakeaways.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono text-xs text-[#6B7280] mt-1">{idx + 1}.</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="rounded-lg bg-[#F8FAFC] p-3 text-xs text-[#374151] dark:bg-[#0B1120] dark:text-[#D1D5DB]">
                    <span className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                      Prelims Angle:{" "}
                    </span>
                    {item.prelimsAngle}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
