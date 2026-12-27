import { FileText, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import type { AnswerGradeResponse } from "../types/exam";
import { DESCRIPTIVE_PROMPTS } from "../data/seedExams";
import { isChoice, isNoul, isScore } from "../utils/decisionParsing";
import {
  ApiErrorBanner,
  ChoiceDistributionCard,
  NoulCheckRow,
  ScoreRubricCard,
} from "./DecisionVisuals";

export function AnswerGraderView() {
  const [selectedPromptId, setSelectedPromptId] = useState(DESCRIPTIVE_PROMPTS[0].id);
  const currentPrompt =
    DESCRIPTIVE_PROMPTS.find((p) => p.id === selectedPromptId) ??
    DESCRIPTIVE_PROMPTS[0];

  const [answerText, setAnswerText] = useState(currentPrompt.sampleStrongAnswer);
  const [sheetImage, setSheetImage] = useState<{
    name: string;
    base64Data: string;
    mimeType: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [result, setResult] = useState<AnswerGradeResponse | null>(null);

  const wordCount = answerText.trim()
    ? answerText.trim().split(/\s+/).filter(Boolean).length
    : 0;

  const handlePromptSelect = (id: string) => {
    setSelectedPromptId(id);
    const next = DESCRIPTIVE_PROMPTS.find((p) => p.id === id);
    if (next) {
      setAnswerText(next.sampleStrongAnswer);
      setResult(null);
      setError(null);
    }
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const parts = dataUrl.split(",");
      if (parts.length === 2) {
        setSheetImage({
          name: file.name,
          base64Data: parts[1],
          mimeType: file.type || "image/jpeg",
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGrade = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/decisions/grade-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: currentPrompt.prompt,
          examType: currentPrompt.exam,
          wordLimit: currentPrompt.wordLimit,
          answerText,
          image: sheetImage
            ? {
                base64Data: sheetImage.base64Data,
                mimeType: sheetImage.mimeType,
              }
            : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResult(null);
        setError({
          message: json.error || `Request failed with HTTP ${res.status}`,
          code: json.code,
        });
        return;
      }
      setResult(json as AnswerGradeResponse);
    } catch (err) {
      setResult(null);
      setError({
        message: err instanceof Error ? err.message : "Network error contacting server.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2 border-b border-[#E2E6EC] pb-6 dark:border-[#1F2937]">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
          Descriptive Answer Rubric Grader
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
          Evaluate Mains-style written answers (or upload a photo of a handwritten sheet) against calibrated relevance, factual depth, structure, and overall band rubrics using Gemini Decision 2.
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-3">
          {DESCRIPTIVE_PROMPTS.map((item) => {
            const active = item.id === selectedPromptId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePromptSelect(item.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? "bg-[#111827] text-white dark:bg-[#F8FAFC] dark:text-[#0B1120]"
                    : "border border-[#E2E6EC] bg-white text-[#4B5563] hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#9CA3AF]"
                }`}
              >
                {item.exam} · {item.paper} ({item.marks}M)
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="space-y-5 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-6 h-fit dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="space-y-1.5 border-b border-[#F1F5F9] pb-4 dark:border-[#1F2937]">
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              {currentPrompt.exam} · {currentPrompt.wordLimit} words · {currentPrompt.marks} marks
            </p>
            <p className="font-display text-base font-semibold leading-snug text-[#111827] dark:text-[#F8FAFC]">
              {currentPrompt.prompt}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
              Word count: {wordCount} / {currentPrompt.wordLimit}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAnswerText(currentPrompt.sampleStrongAnswer)}
                className="font-medium text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
              >
                Load Strong Draft
              </button>
              <span className="text-[#CBD5E1]" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={() => setAnswerText(currentPrompt.sampleWeakAnswer)}
                className="font-medium text-[#B45309] hover:underline cursor-pointer dark:text-[#FBBF24]"
              >
                Load Weak Draft
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="mains-answer-text" className="sr-only">
              Written answer
            </label>
            <textarea
              id="mains-answer-text"
              rows={13}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Write or paste your descriptive answer here..."
              className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-3 text-sm leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 dark:border-[#374151] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="sheet-image-upload"
              className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[#94A3B8] px-3 py-2 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F8FAFC] dark:border-[#475569] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              Attach handwritten answer sheet photo (optional)
            </label>
            <input
              id="sheet-image-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageUpload}
              className="sr-only"
            />
            {sheetImage && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E6EC] p-2 text-xs dark:border-[#374151]">
                <span className="truncate text-[#374151] dark:text-[#D1D5DB]">
                  {sheetImage.name}
                </span>
                <button
                  type="button"
                  onClick={() => setSheetImage(null)}
                  aria-label="Remove handwritten sheet image"
                  className="text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleGrade}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Grading Against Rubric...
              </>
            ) : (
              "Grade Answer"
            )}
          </button>
        </section>

        <section className="space-y-6 lg:col-span-6 scroll-mt-24">
          {error && <ApiErrorBanner message={error.message} code={error.code} />}

          {!result && !error && !loading && (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-16 text-center dark:border-[#374151] dark:bg-[#111827]">
              <FileText className="mx-auto h-7 w-7 text-[#94A3B8]" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Rubric Evaluation Ready
              </p>
              <p className="mt-1 mx-auto max-w-sm text-xs leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">
                Click Grade Answer to receive calibrated scores for relevance, factual depth, structure, overall band, and your primary weakness to fix next.
              </p>
            </div>
          )}

          {result && (
            <>
              {isScore(result.answers.overall_band) && (
                <ScoreRubricCard
                  title="Overall Mains Quality Band"
                  answer={result.answers.overall_band}
                  criteria={result.criteria.overall_band}
                />
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {isScore(result.answers.relevance_score) && (
                  <ScoreRubricCard
                    title="Prompt Relevance"
                    answer={result.answers.relevance_score}
                    criteria={result.criteria.relevance_score}
                  />
                )}
                {isScore(result.answers.depth_score) && (
                  <ScoreRubricCard
                    title="Factual Depth & Examples"
                    answer={result.answers.depth_score}
                    criteria={result.criteria.depth_score}
                  />
                )}
                {isScore(result.answers.structure_score) && (
                  <ScoreRubricCard
                    title="Structure & Flow"
                    answer={result.answers.structure_score}
                    criteria={result.criteria.structure_score}
                  />
                )}
                {isChoice(result.answers.weakest_dimension) && (
                  <ChoiceDistributionCard
                    title="Priority Improvement Area"
                    answer={result.answers.weakest_dimension}
                  />
                )}
              </div>

              <div className="rounded-xl border border-[#E2E6EC] bg-white px-6 py-2 dark:border-[#1F2937] dark:bg-[#111827]">
                {isNoul(result.answers.answers_prompt) && (
                  <NoulCheckRow
                    label="Addresses Core Directive"
                    description="Directly answers what the question asks without drifting off-topic."
                    answer={result.answers.answers_prompt}
                  />
                )}
                {isNoul(result.answers.includes_examples) && (
                  <NoulCheckRow
                    label="Substantiated with Evidence"
                    description="Includes concrete articles, reports, data, schemes, or case examples."
                    answer={result.answers.includes_examples}
                  />
                )}
                {isNoul(result.answers.balanced_perspective) && (
                  <NoulCheckRow
                    label="Balanced & Nuanced View"
                    description="Covers strengths, challenges, or way forward objectively."
                    answer={result.answers.balanced_perspective}
                  />
                )}
                {isNoul(result.answers.tone_appropriate) && (
                  <NoulCheckRow
                    label="Formal Exam Tone"
                    description="Neutral, objective, concise register suited for competitive exams."
                    answer={result.answers.tone_appropriate}
                  />
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
