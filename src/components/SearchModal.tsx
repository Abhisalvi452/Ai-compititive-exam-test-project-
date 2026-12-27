import { ArrowRight, Clock, Pin, Search, Sparkles, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  AppView,
  CurrentAffairItem,
  ExamDetail,
  ExamQuestion,
  FlashcardItem,
  MockTestConfig,
  StudyPack,
  UnifiedBookmark,
} from "../types/exam";
import { searchKnowledgeBase, type UniversalSearchResult } from "../utils/platformLogic";

interface SearchModalProps {
  open: boolean;
  exams?: ExamDetail[];
  tests: MockTestConfig[];
  questions: ExamQuestion[];
  packs: StudyPack[];
  affairs: CurrentAffairItem[];
  flashcards: FlashcardItem[];
  savedPackIds?: string[];
  bookmarks?: UnifiedBookmark[];
  recentQueries: string[];
  pinnedQueries?: string[];
  onClose: () => void;
  onSaveRecentQuery: (query: string) => void;
  onTogglePinQuery?: (query: string) => void;
  onDeleteRecentQuery?: (query: string) => void;
  onClearRecentQueries?: () => void;
  onAskAiSearch?: (prompt: string) => void;
  onNavigate: (view: AppView) => void;
}

const KIND_FILTERS: Array<"All" | UniversalSearchResult["kind"]> = [
  "All",
  "Exam",
  "Chapter",
  "Test",
  "Study Note",
  "Current Affair",
  "Flashcard",
  "Question",
];

function renderHighlighted(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-[#FEF08A] px-0.5 text-[#111827] dark:bg-[#854D0E] dark:text-[#FEF9C3]">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function SearchModal({
  open,
  exams,
  tests,
  questions,
  packs,
  affairs,
  flashcards,
  savedPackIds = [],
  bookmarks = [],
  recentQueries,
  pinnedQueries = [],
  onClose,
  onSaveRecentQuery,
  onTogglePinQuery,
  onDeleteRecentQuery,
  onClearRecentQueries,
  onAskAiSearch,
  onNavigate,
}: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<"All" | UniversalSearchResult["kind"]>("All");
  const [examFilter, setExamFilter] = useState<string>("All");
  const [downloadedOnly, setDownloadedOnly] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery("");
      setKindFilter("All");
      setExamFilter("All");
      setDownloadedOnly(false);
      setBookmarkedOnly(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const rawResults = useMemo(
    () =>
      searchKnowledgeBase(query, {
        exams,
        tests,
        questions,
        packs,
        affairs,
        flashcards,
      }),
    [query, exams, tests, questions, packs, affairs, flashcards],
  );

  const bookmarkedRefSet = useMemo(
    () => new Set(bookmarks.map((b) => b.refId)),
    [bookmarks],
  );

  const results = useMemo(() => {
    return rawResults.filter((hit) => {
      if (kindFilter !== "All" && hit.kind !== kindFilter) return false;
      if (examFilter !== "All" && hit.exam !== examFilter) return false;
      if (downloadedOnly) {
        if (hit.kind !== "Study Note" || !hit.refId || !savedPackIds.includes(hit.refId)) {
          return false;
        }
      }
      if (bookmarkedOnly) {
        if (!hit.refId || !bookmarkedRefSet.has(hit.refId)) {
          return false;
        }
      }
      return true;
    });
  }, [rawResults, kindFilter, examFilter, downloadedOnly, bookmarkedOnly, savedPackIds, bookmarkedRefSet]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Universal Search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-16"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-2xl dark:border-[#374151] dark:bg-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#E2E6EC] px-4 py-3.5 dark:border-[#1F2937]">
          <Search className="h-4 w-4 shrink-0 text-[#6B7280]" aria-hidden="true" />
          <label htmlFor="universal-search-input" className="sr-only">
            Search tests, questions, study notes, current affairs, and flashcards
          </label>
          <input
            ref={inputRef}
            id="universal-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search exams, chapters, tests, notes, articles, formulas..."
            className="w-full bg-transparent text-sm text-[#111827] placeholder-[#9CA3AF] focus:outline-none dark:text-[#F8FAFC]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer dark:hover:bg-[#1F2937]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Hybrid Filters Row (Part 14) */}
        <div className="space-y-2 border-b border-[#F1F5F9] bg-[#F8FAFC] px-4 py-2.5 dark:border-[#1F2937] dark:bg-[#0B1120]">
          <div className="flex flex-wrap gap-1.5">
            {KIND_FILTERS.map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setKindFilter(kind)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  kindFilter === kind
                    ? "bg-[#1D4ED8] text-white"
                    : "border border-[#E2E6EC] bg-white text-[#4B5563] dark:border-[#374151] dark:bg-[#111827] dark:text-[#D1D5DB]"
                }`}
              >
                {kind}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
            <label className="inline-flex items-center gap-1.5">
              <span>Exam:</span>
              <select
                aria-label="Filter search by exam"
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                className="rounded-md border border-[#D1D5DB] bg-white px-2 py-1 text-xs text-[#111827] dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="All">All Exams</option>
                {["UPSC", "SSC", "Banking", "Railways", "State PSC", "CUET"].map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={downloadedOnly}
                onChange={(e) => setDownloadedOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1D4ED8]"
              />
              <span>Downloaded Only</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={bookmarkedOnly}
                onChange={(e) => setBookmarkedOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1D4ED8]"
              />
              <span>Bookmarked Only</span>
            </label>
          </div>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-3">
          {!query.trim() ? (
            <div className="space-y-4 p-2">
              {pinnedQueries.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                    Pinned Searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {pinnedQueries.map((pq) => (
                      <div
                        key={pq}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-xs text-[#1E40AF] dark:border-[#1E40AF] dark:bg-[#1E3A8A]/30 dark:text-[#93C5FD]"
                      >
                        <button
                          type="button"
                          onClick={() => setQuery(pq)}
                          className="inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pin className="h-3 w-3" aria-hidden="true" />
                          {pq}
                        </button>
                        {onTogglePinQuery && (
                          <button
                            type="button"
                            onClick={() => onTogglePinQuery(pq)}
                            aria-label={`Unpin ${pq}`}
                            className="ml-1 opacity-70 hover:opacity-100 cursor-pointer"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {recentQueries.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                      Recent Searches
                    </p>
                    {onClearRecentQueries && (
                      <button
                        type="button"
                        onClick={onClearRecentQueries}
                        className="text-[11px] text-[#6B7280] hover:text-[#B91C1C] cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentQueries.map((rq) => (
                      <div
                        key={rq}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6EC] px-2.5 py-1 text-xs text-[#374151] dark:border-[#374151] dark:text-[#D1D5DB]"
                      >
                        <button
                          type="button"
                          onClick={() => setQuery(rq)}
                          className="inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {rq}
                        </button>
                        {onTogglePinQuery && (
                          <button
                            type="button"
                            onClick={() => onTogglePinQuery(rq)}
                            aria-label={`Pin ${rq}`}
                            className="ml-1 text-[#6B7280] hover:text-[#1D4ED8] cursor-pointer"
                          >
                            <Pin className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                        {onDeleteRecentQuery && (
                          <button
                            type="button"
                            onClick={() => onDeleteRecentQuery(rq)}
                            aria-label={`Delete recent query ${rq}`}
                            className="text-[#6B7280] hover:text-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Try searching for{" "}
                <button type="button" onClick={() => setQuery("Article")} className="underline cursor-pointer">
                  Article
                </button>
                ,{" "}
                <button type="button" onClick={() => setQuery("RBI")} className="underline cursor-pointer">
                  RBI
                </button>
                ,{" "}
                <button type="button" onClick={() => setQuery("Narmada")} className="underline cursor-pointer">
                  Narmada
                </button>
                , or{" "}
                <button type="button" onClick={() => setQuery("Compound")} className="underline cursor-pointer">
                  Compound
                </button>
                . Works 100% offline.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {onAskAiSearch && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveRecentQuery(query.trim());
                    onAskAiSearch(
                      `Explain "${query.trim()}" clearly for Indian competitive exams with key facts, memory hooks, and 1 practice MCQ.`,
                    );
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-left text-xs font-medium text-[#1E3A8A] cursor-pointer hover:bg-[#DBEAFE] dark:border-[#1E40AF] dark:bg-[#1E3A8A]/25 dark:text-[#BFDBFE]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Ask AI Tutor about &ldquo;{query.trim()}&rdquo;
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}

              {results.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                  No matches found for &ldquo;{query}&rdquo; with the selected filters.
                </p>
              ) : (
                <ul className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
                  {results.map((hit) => (
                    <li key={hit.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSaveRecentQuery(query.trim());
                          onNavigate(hit.targetView);
                          onClose();
                        }}
                        className="flex w-full items-center justify-between gap-4 rounded-lg px-3 py-3 text-left cursor-pointer hover:bg-[#F9FAFB] dark:hover:bg-[#1F2937]/60"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                            {hit.kind}
                            {hit.exam ? ` · ${hit.exam}` : ""}
                          </p>
                          <p className="truncate text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                            {renderHighlighted(hit.title, query)}
                          </p>
                          <p className="truncate text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                            {renderHighlighted(hit.subtitle, query)}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
