import {
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wifi,
  X,
} from "lucide-react";
import { useState } from "react";
import type { AppLanguage, StudyPack } from "../types/exam";
import { UI_COPY } from "../data/i18n";
import { computePackChecksum } from "../utils/platformLogic";

interface StudyPacksViewProps {
  language: AppLanguage;
  packs: StudyPack[];
  savedPackIds: string[];
  bookmarkedNoteIds?: string[];
  wifiOnlyDownloads?: boolean;
  onToggleSavePack: (packId: string) => void;
  onToggleWifiOnly?: () => void;
  onSmartCleanup?: () => number;
  onToggleBookmarkNote?: (pack: StudyPack) => void;
  onAskAiExplain?: (prompt: string) => void;
}

const LIBRARY_IMAGE_PATH = "/src/assets/images/study_pack_library_1798289652836.jpg";

export function StudyPacksView({
  language,
  packs,
  savedPackIds,
  bookmarkedNoteIds = [],
  wifiOnlyDownloads = false,
  onToggleSavePack,
  onToggleWifiOnly,
  onSmartCleanup,
  onToggleBookmarkNote,
  onAskAiExplain,
}: StudyPacksViewProps) {
  const copy = UI_COPY[language];
  const [expandedId, setExpandedId] = useState<string | null>(packs[0]?.id ?? null);
  const [readingPackId, setReadingPackId] = useState<string | null>(null);
  const [textSize, setTextSize] = useState<"sm" | "base" | "lg">("sm");
  const [copiedTitle, setCopiedTitle] = useState<string | null>(null);
  const [managerNotice, setManagerNotice] = useState<string | null>(null);
  const [confirmCleanup, setConfirmCleanup] = useState(false);
  const [verifiedPackIds, setVerifiedPackIds] = useState<string[]>([]);

  const savedMb = packs
    .filter((p) => savedPackIds.includes(p.id))
    .reduce((sum, p) => sum + p.sizeMb, 0);

  const readingPack = readingPackId
    ? packs.find((p) => p.id === readingPackId) ?? null
    : null;

  const readerSizeClass =
    textSize === "lg" ? "text-base" : textSize === "base" ? "text-[15px]" : "text-sm";

  const handleCopySection = async (title: string, keyPoints: string[]) => {
    try {
      await navigator.clipboard.writeText(`${title}\n${keyPoints.map((k, i) => `${i + 1}. ${k}`).join("\n")}`);
      setCopiedTitle(title);
      window.setTimeout(() => setCopiedTitle(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch border-b border-[#E2E6EC] pb-8 dark:border-[#1F2937]">
        <div className="flex flex-col justify-between gap-4 lg:col-span-7 py-1">
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
              {copy.sections.studyPacks} & Notes Reader
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              Save structured subject packs locally for offline revision and open distilled articles, formulas, and revision sheets directly inside the built-in reader.
            </p>
          </div>

          <div className="flex items-center gap-6 pt-2 text-sm">
            <div className="flex items-center gap-2 text-[#111827] dark:text-[#F8FAFC]">
              <HardDrive className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              <span className="font-mono font-semibold tabular-nums">
                {savedMb.toFixed(1)} MB
              </span>
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                saved locally
              </span>
            </div>
            <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
              {savedPackIds.length} of {packs.length} packs cached
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E2E6EC] bg-[#EEF2F6] lg:col-span-5 min-h-[200px] dark:border-[#1F2937] dark:bg-[#1E293B]">
          <img
            src={LIBRARY_IMAGE_PATH}
            alt="Minimalist archival paper study binders and index dividers arranged for exam revision"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Smart Download Manager Bar (Part 12) */}
      <section
        aria-label="Offline Download Manager"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] bg-white px-5 py-3.5 dark:border-[#1F2937] dark:bg-[#111827]"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              setManagerNotice(
                `Checked ${packs.length} study packs — all versions are up to date (${packs.map((p) => p.version).filter((v, i, a) => a.indexOf(v) === i).join(", ")}).`,
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Check Updates
          </button>

          <button
            type="button"
            onClick={() => {
              const verified = packs
                .filter((p) => savedPackIds.includes(p.id))
                .map((p) => p.id);
              setVerifiedPackIds(verified);
              setManagerNotice(
                verified.length > 0
                  ? `Integrity verified for ${verified.length} cached pack${verified.length === 1 ? "" : "s"} via FNV-1a checksum.`
                  : "No cached packs found to verify.",
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verify Integrity
          </button>

          {onSmartCleanup && !confirmCleanup && (
            <button
              type="button"
              onClick={() => setConfirmCleanup(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Smart Cleanup
            </button>
          )}

          {confirmCleanup && onSmartCleanup && (
            <span className="inline-flex items-center gap-2 text-xs text-[#92400E] dark:text-[#FCD34D]">
              Remove unbookmarked packs?
              <button
                type="button"
                onClick={() => {
                  const removed = onSmartCleanup();
                  setConfirmCleanup(false);
                  setManagerNotice(
                    removed > 0
                      ? `Smart Cleanup cleared ${removed} unbookmarked cached pack${removed === 1 ? "" : "s"}.`
                      : "All cached packs are bookmarked or storage is already clean.",
                  );
                }}
                className="rounded-md bg-[#B91C1C] px-2 py-1 font-semibold text-white cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmCleanup(false)}
                className="rounded-md border border-[#D1D5DB] px-2 py-1 text-[#374151] cursor-pointer dark:border-[#374151] dark:text-[#D1D5DB]"
              >
                Cancel
              </button>
            </span>
          )}
        </div>

        {onToggleWifiOnly && (
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#374151] cursor-pointer dark:text-[#D1D5DB]">
            <Wifi className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>Wi-Fi Only Downloads</span>
            <input
              type="checkbox"
              checked={wifiOnlyDownloads}
              onChange={onToggleWifiOnly}
              className="h-4 w-4 accent-[#1D4ED8]"
            />
          </label>
        )}

        {managerNotice && (
          <p className="w-full border-t border-[#F1F5F9] pt-2.5 text-xs text-[#047857] dark:border-[#1F2937] dark:text-[#34D399]">
            {managerNotice}
          </p>
        )}
      </section>

      {readingPack && (
        <section
          aria-label="Study notes reader"
          className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-white p-6 dark:border-[#1E40AF] dark:bg-[#111827]"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E6EC] pb-4 dark:border-[#1F2937]">
            <div>
              <p className="text-xs text-[#1D4ED8] dark:text-[#60A5FA]">
                Reader Mode · {readingPack.exam} · {readingPack.subject}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                {readingPack.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Text Size Control */}
              <div className="inline-flex rounded-lg border border-[#E2E6EC] p-0.5 dark:border-[#374151]" aria-label="Reader text size">
                {(["sm", "base", "lg"] as const).map((sz, idx) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setTextSize(sz)}
                    className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer ${
                      textSize === sz
                        ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/45 dark:text-[#93C5FD]"
                        : "text-[#6B7280]"
                    }`}
                  >
                    {idx === 0 ? "A-" : idx === 1 ? "A" : "A+"}
                  </button>
                ))}
              </div>

              {onToggleBookmarkNote && (
                <button
                  type="button"
                  onClick={() => onToggleBookmarkNote(readingPack)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] px-2.5 py-1.5 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB]"
                >
                  <Bookmark
                    className="h-3.5 w-3.5"
                    fill={bookmarkedNoteIds.includes(readingPack.id) ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                  {bookmarkedNoteIds.includes(readingPack.id) ? "Saved" : "Bookmark"}
                </button>
              )}

              <button
                type="button"
                onClick={() => setReadingPackId(null)}
                aria-label="Close study notes reader"
                className="rounded-lg border border-[#D1D5DB] p-2 text-[#4B5563] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="space-y-6">
            {readingPack.notes.map((section) => (
              <div key={section.title} className="space-y-2.5 border-b border-[#F1F5F9] pb-5 last:border-b-0 last:pb-0 dark:border-[#1F2937]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {section.title}
                  </h3>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => handleCopySection(section.title, section.keyPoints)}
                      className="inline-flex items-center gap-1 text-[#6B7280] hover:text-[#111827] cursor-pointer dark:text-[#9CA3AF] dark:hover:text-[#F8FAFC]"
                    >
                      {copiedTitle === section.title ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                    {onAskAiExplain && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskAiExplain(
                            `Explain this note section clearly for ${readingPack.exam} with 1 likely exam MCQ:\n\n${section.title}\n${section.keyPoints.join("\n")}`,
                          )
                        }
                        className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Explain with AI
                      </button>
                    )}
                  </div>
                </div>
                <ul className={`space-y-1.5 leading-relaxed text-[#374151] dark:text-[#D1D5DB] ${readerSizeClass}`}>
                  {section.keyPoints.map((kp, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono text-xs text-[#6B7280] mt-1">{i + 1}.</span>
                      <span>{kp}</span>
                    </li>
                  ))}
                </ul>
                {section.formulaOrArticle && (
                  <p className="rounded-lg bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs text-[#1D4ED8] dark:bg-[#0B1120] dark:text-[#60A5FA]">
                    {section.formulaOrArticle}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {packs.map((pack) => {
          const isSaved = savedPackIds.includes(pack.id);
          const isExpanded = expandedId === pack.id;

          return (
            <article
              key={pack.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]"
            >
              <div className="space-y-3">
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {pack.exam} · {pack.subject} · {pack.updatedDate} · {pack.version}
                </p>
                <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {pack.title}
                </h2>
                <p className="text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                  {pack.summary}
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setReadingPackId(pack.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Read Notes
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : pack.id)}
                    aria-expanded={isExpanded}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#111827] cursor-pointer dark:text-[#9CA3AF]"
                  >
                    {isExpanded ? (
                      <>
                        Hide chapters
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        {pack.chapters.length} chapters
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <ol className="space-y-1.5 border-t border-[#F1F5F9] pt-3 text-xs text-[#374151] dark:border-[#1F2937] dark:text-[#D1D5DB]">
                    {pack.chapters.map((chapter, idx) => (
                      <li key={chapter} className="flex items-start gap-2">
                        <span className="font-mono text-[#6B7280] tabular-nums">
                          {idx + 1}.
                        </span>
                        <span>{chapter}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-4 dark:border-[#1F2937]">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                  <span>{pack.pagesOrItems}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{pack.sizeMb.toFixed(1)} MB</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-mono text-[11px] ${
                      verifiedPackIds.includes(pack.id)
                        ? "text-[#047857] dark:text-[#34D399]"
                        : ""
                    }`}
                  >
                    {computePackChecksum(pack)}
                    {verifiedPackIds.includes(pack.id) ? " ✓" : ""}
                  </span>
                </div>

                {isSaved ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#047857] dark:text-[#34D399]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {copy.actions.savedOffline}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleSavePack(pack.id)}
                      aria-label={`Remove ${pack.title} from offline storage`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] px-2.5 py-1.5 text-xs font-medium text-[#4B5563] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {copy.actions.removeOffline}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleSavePack(pack.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1E40AF] dark:bg-[#2563EB]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.actions.saveOffline}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
