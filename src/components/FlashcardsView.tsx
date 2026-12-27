import { ChevronLeft, ChevronRight, Plus, RotateCw, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ExamCategory, FlashcardItem } from "../types/exam";

interface FlashcardsViewProps {
  cards: FlashcardItem[];
  onUpdateMastery: (id: string, mastery: FlashcardItem["mastery"]) => void;
  onAddCard: (card: FlashcardItem) => void;
  onDeleteCard: (id: string) => void;
}

export function FlashcardsView({
  cards,
  onUpdateMastery,
  onAddCard,
  onDeleteCard,
}: FlashcardsViewProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [subject, setSubject] = useState("Polity & Constitution");
  const [exam, setExam] = useState<Exclude<ExamCategory, "All">>("UPSC");

  const safeIndex = cards.length > 0 ? Math.min(index, cards.length - 1) : 0;
  const activeCard = cards[safeIndex];
  const masteredCount = cards.filter((c) => c.mastery === "mastered").length;
  const pct = cards.length > 0 ? Math.round((masteredCount / cards.length) * 100) : 0;

  const handleRate = (mastery: FlashcardItem["mastery"]) => {
    if (!activeCard) return;
    onUpdateMastery(activeCard.id, mastery);
    setFlipped(false);
    if (safeIndex < cards.length - 1) {
      setIndex(safeIndex + 1);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    onAddCard({
      id: `fc-user-${Date.now()}`,
      subject: subject.trim() || "General Studies",
      exam,
      front: front.trim(),
      back: back.trim(),
      mastery: "new",
    });
    setFront("");
    setBack("");
    setShowAddForm(false);
    setIndex(cards.length);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            Flashcards & Revision Deck
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Active recall cards with mastery tracking. Mastering each card earns +15 XP.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New Flashcard
        </button>
      </div>

      {/* Mastery Progress Bar */}
      <div className="space-y-2 rounded-xl border border-[#E2E6EC] bg-white p-4 dark:border-[#1F2937] dark:bg-[#111827]">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#374151] dark:text-[#D1D5DB]">
            Deck Mastery Progress
          </span>
          <span className="font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {masteredCount} / {cards.length} mastered ({pct}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F6] dark:bg-[#1F2937]">
          <div
            className="h-full rounded-full bg-[#047857] transition-all duration-300 dark:bg-[#10B981]"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1F2937] dark:bg-[#111827]"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fc-exam" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Exam
              </label>
              <select
                id="fc-exam"
                value={exam}
                onChange={(e) => setExam(e.target.value as Exclude<ExamCategory, "All">)}
                className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
              >
                {["UPSC", "SSC", "Banking", "Railways", "State PSC", "CUET"].map((x) => (
                  <option key={x} value={x}>{x}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fc-subject" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Subject
              </label>
              <input
                id="fc-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="fc-front" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Front (Question / Prompt)
            </label>
            <input
              id="fc-front"
              type="text"
              required
              value={front}
              onChange={(e) => setFront(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="fc-back" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Back (Concise Answer)
            </label>
            <textarea
              id="fc-back"
              rows={2}
              required
              value={back}
              onChange={(e) => setBack(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-[#D1D5DB] px-3.5 py-2 text-xs font-medium cursor-pointer dark:border-[#374151]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Save Card
            </button>
          </div>
        </form>
      )}

      {activeCard && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E2E6EC] bg-white p-8 text-center min-h-[240px] flex flex-col justify-between dark:border-[#1F2937] dark:bg-[#111827]">
            <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              <span>
                {activeCard.exam} · {activeCard.subject} · {activeCard.mastery}
              </span>
              <span className="font-mono tabular-nums">
                {safeIndex + 1} / {cards.length}
              </span>
            </div>

            <div className="py-8">
              <p className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
                {flipped ? "Answer" : "Prompt"}
              </p>
              <p className="mx-auto max-w-xl font-display text-xl font-semibold leading-snug text-[#111827] dark:text-[#F8FAFC]">
                {flipped ? activeCard.back : activeCard.front}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setFlipped((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-4 py-2 text-xs font-semibold text-[#111827] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#F8FAFC] dark:hover:bg-[#1F2937]"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                {flipped ? "Show Prompt" : "Flip Card"}
              </button>
              <button
                type="button"
                onClick={() => handleRate("review")}
                className="rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-3.5 py-2 text-xs font-semibold text-[#92400E] cursor-pointer dark:border-[#78350F] dark:bg-[#451A03]/40 dark:text-[#FCD34D]"
              >
                Needs Review
              </button>
              <button
                type="button"
                onClick={() => handleRate("mastered")}
                className="rounded-lg bg-[#047857] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#065F46]"
              >
                Mark Mastered
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => {
                setFlipped(false);
                setIndex(safeIndex - 1);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-40 dark:border-[#374151]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>
            <button
              type="button"
              onClick={() => {
                onDeleteCard(activeCard.id);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1 text-xs text-[#B91C1C] hover:underline cursor-pointer dark:text-[#F87171]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete card
            </button>
            <button
              type="button"
              disabled={safeIndex >= cards.length - 1}
              onClick={() => {
                setFlipped(false);
                setIndex(safeIndex + 1);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-40 dark:border-[#374151]"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
