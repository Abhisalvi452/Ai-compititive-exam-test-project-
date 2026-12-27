import { CheckCircle2, ImagePlus, Layers, Loader2, ShieldAlert, Trash2, XCircle } from "lucide-react";
import { useEffect, useState, type ChangeEvent } from "react";
import type {
  ExamQuestion,
  QuestionAuditResponse,
  TriageBatchResponse,
} from "../types/exam";
import {
  evaluateQuestionAuditGate,
  formatDecisionLabel,
  getTopScoreLevel,
  isChoice,
  isNoul,
  isScore,
} from "../utils/decisionParsing";
import {
  ApiErrorBanner,
  ChoiceDistributionCard,
  NoulCheckRow,
  ScoreRubricCard,
} from "./DecisionVisuals";

const SAMPLE_STRONG = {
  stem: "With reference to the Constitution of India, which Article empowers the Supreme Court to issue writs for the enforcement of Fundamental Rights?",
  options: ["Article 21", "Article 32", "Article 226", "Article 136"],
  correctOptionIndex: 1,
  explanation:
    "Article 32 confers the right to constitutional remedies and empowers the Supreme Court to issue writs (Habeas Corpus, Mandamus, Prohibition, Quo Warranto, Certiorari) for enforcing Fundamental Rights. Article 226 applies to High Courts.",
  targetExam: "UPSC Prelims",
  language: "English",
};

const SAMPLE_FLAWED = {
  stem: "Which of the following is the best economic policy for India?",
  options: ["High taxes", "Low taxes", "Balanced budget", "All of the above"],
  correctOptionIndex: 1,
  explanation: "Low taxes are good.",
  targetExam: "SSC CGL",
  language: "English",
};

const SAMPLE_BATCH_TEXT = `Under which article is the Finance Commission constituted in India?
A train 180m long crosses a pole in 9 seconds. Find its speed in km/h.
Which committee recommended the three-tier Panchayati Raj system?
Recent RBI MPC policy repo rate unchanged in latest bi-monthly review.
Solve the syllogism: All pens are books. Some books are tables.`;

interface QuestionLabViewProps {
  prefillQuestion?: ExamQuestion | null;
}

export function QuestionLabView({ prefillQuestion }: QuestionLabViewProps) {
  const [tab, setTab] = useState<"audit" | "batch">("audit");

  // Single audit state
  const [stem, setStem] = useState(SAMPLE_STRONG.stem);
  const [options, setOptions] = useState<string[]>(SAMPLE_STRONG.options);
  const [correctIndex, setCorrectIndex] = useState(SAMPLE_STRONG.correctOptionIndex);
  const [explanation, setExplanation] = useState(SAMPLE_STRONG.explanation);
  const [targetExam, setTargetExam] = useState(SAMPLE_STRONG.targetExam);
  const [questionLang, setQuestionLang] = useState(SAMPLE_STRONG.language);
  const [imageAttachment, setImageAttachment] = useState<{
    name: string;
    base64Data: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);

  useEffect(() => {
    if (!prefillQuestion) return;
    setTab("audit");
    setStem(prefillQuestion.stem.en);
    setOptions([...prefillQuestion.options.en]);
    setCorrectIndex(prefillQuestion.correctIndex);
    setExplanation(prefillQuestion.explanation.en);
    setTargetExam(prefillQuestion.exam);
  }, [prefillQuestion]);

  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<{ message: string; code?: string } | null>(null);
  const [auditResult, setAuditResult] = useState<QuestionAuditResponse | null>(null);

  // Batch triage state
  const [batchText, setBatchText] = useState(SAMPLE_BATCH_TEXT);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchError, setBatchError] = useState<{ message: string; code?: string } | null>(null);
  const [batchResult, setBatchResult] = useState<TriageBatchResponse | null>(null);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const parts = dataUrl.split(",");
      if (parts.length === 2) {
        setImageAttachment({
          name: file.name,
          base64Data: parts[1],
          mimeType: file.type || "image/jpeg",
          previewUrl: dataUrl,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const runAudit = async () => {
    setAuditError(null);
    setAuditLoading(true);
    try {
      const res = await fetch("/api/decisions/audit-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stem,
          options,
          correctOptionIndex: correctIndex,
          explanation,
          targetExam,
          language: questionLang,
          image: imageAttachment
            ? {
                base64Data: imageAttachment.base64Data,
                mimeType: imageAttachment.mimeType,
              }
            : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuditResult(null);
        setAuditError({
          message: json.error || `Request failed with HTTP ${res.status}`,
          code: json.code,
        });
        return;
      }
      setAuditResult(json as QuestionAuditResponse);
    } catch (err) {
      setAuditResult(null);
      setAuditError({
        message: err instanceof Error ? err.message : "Network error contacting server.",
      });
    } finally {
      setAuditLoading(false);
    }
  };

  const runBatchTriage = async () => {
    setBatchError(null);
    setBatchLoading(true);
    const lines = batchText
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length >= 6)
      .slice(0, 8);
    try {
      const res = await fetch("/api/decisions/triage-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines.map((text, idx) => ({ id: `Q${idx + 1}`, text })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBatchResult(null);
        setBatchError({
          message: json.error || `Request failed with HTTP ${res.status}`,
          code: json.code,
        });
        return;
      }
      setBatchResult(json as TriageBatchResponse);
    } catch (err) {
      setBatchResult(null);
      setBatchError({
        message: err instanceof Error ? err.message : "Network error contacting server.",
      });
    } finally {
      setBatchLoading(false);
    }
  };

  const gate = auditResult ? evaluateQuestionAuditGate(auditResult.answers) : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-6 dark:border-[#1F2937]">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            Question Audit & Classification Lab
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            Run calibrated yes/no publish checks, subject and exam routing, and difficulty/quality rubric scoring over MCQ drafts or batches using Gemini Decision 2.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#EAECEF] p-1 dark:bg-[#1F2937]" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "audit"}
            onClick={() => setTab("audit")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              tab === "audit"
                ? "bg-white text-[#111827] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]"
                : "text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF]"
            }`}
          >
            Single Question Audit
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "batch"}
            onClick={() => setTab("batch")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              tab === "batch"
                ? "bg-white text-[#111827] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]"
                : "text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF]"
            }`}
          >
            Batch Triage
          </button>
        </div>
      </div>

      {tab === "audit" ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Input Column */}
          <section className="space-y-5 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-5 h-fit dark:border-[#1F2937] dark:bg-[#111827]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Question Draft
              </h2>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStem(SAMPLE_STRONG.stem);
                    setOptions([...SAMPLE_STRONG.options]);
                    setCorrectIndex(SAMPLE_STRONG.correctOptionIndex);
                    setExplanation(SAMPLE_STRONG.explanation);
                    setTargetExam(SAMPLE_STRONG.targetExam);
                  }}
                  className="font-medium text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
                >
                  Load Strong Sample
                </button>
                <span className="text-[#CBD5E1]" aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={() => {
                    setStem(SAMPLE_FLAWED.stem);
                    setOptions([...SAMPLE_FLAWED.options]);
                    setCorrectIndex(SAMPLE_FLAWED.correctOptionIndex);
                    setExplanation(SAMPLE_FLAWED.explanation);
                    setTargetExam(SAMPLE_FLAWED.targetExam);
                  }}
                  className="font-medium text-[#B45309] hover:underline cursor-pointer dark:text-[#FBBF24]"
                >
                  Load Flawed Sample
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="audit-stem"
                className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
              >
                Question Stem
              </label>
              <textarea
                id="audit-stem"
                rows={4}
                value={stem}
                onChange={(e) => setStem(e.target.value)}
                className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 dark:border-[#374151] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Options (select the marked correct key)
              </span>
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct-key"
                    id={`correct-opt-${idx}`}
                    checked={correctIndex === idx}
                    onChange={() => setCorrectIndex(idx)}
                    aria-label={`Mark option ${String.fromCharCode(65 + idx)} as correct`}
                    className="h-4 w-4 accent-[#1D4ED8]"
                  />
                  <label htmlFor={`opt-text-${idx}`} className="sr-only">
                    Option {String.fromCharCode(65 + idx)}
                  </label>
                  <input
                    id={`opt-text-${idx}`}
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = e.target.value;
                      setOptions(next);
                    }}
                    className="flex-1 rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none dark:border-[#374151] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="audit-explanation"
                className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
              >
                Explanation
              </label>
              <textarea
                id="audit-explanation"
                rows={3}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 dark:border-[#374151] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="audit-exam"
                  className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
                >
                  Target Exam
                </label>
                <input
                  id="audit-exam"
                  type="text"
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value)}
                  className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm text-[#111827] dark:border-[#374151] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="audit-lang"
                  className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
                >
                  Language
                </label>
                <select
                  id="audit-lang"
                  value={questionLang}
                  onChange={(e) => setQuestionLang(e.target.value)}
                  className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm text-[#111827] dark:border-[#374151] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Bilingual">Bilingual</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#F1F5F9] pt-4 dark:border-[#1F2937]">
              <label
                htmlFor="audit-image-input"
                className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[#94A3B8] px-3 py-2 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F8FAFC] dark:border-[#475569] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                Attach optional question photo / diagram
              </label>
              <input
                id="audit-image-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageChange}
                className="sr-only"
              />
              {imageAttachment && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E6EC] p-2 text-xs dark:border-[#374151]">
                  <span className="truncate text-[#374151] dark:text-[#D1D5DB]">
                    {imageAttachment.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setImageAttachment(null)}
                    aria-label="Remove attached image"
                    className="text-[#B91C1C] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={runAudit}
              disabled={auditLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#1E40AF] disabled:opacity-60 disabled:cursor-not-allowed dark:bg-[#2563EB]"
            >
              {auditLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Evaluating with Decision 2...
                </>
              ) : (
                "Evaluate with Decision 2"
              )}
            </button>
          </section>

          {/* Results Column */}
          <section className="space-y-6 lg:col-span-7 scroll-mt-24">
            {auditError && (
              <ApiErrorBanner message={auditError.message} code={auditError.code} />
            )}

            {!auditResult && !auditError && !auditLoading && (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-16 text-center dark:border-[#374151] dark:bg-[#111827]">
                <Layers className="mx-auto h-7 w-7 text-[#94A3B8]" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  Ready for calibrated evaluation
                </p>
                <p className="mt-1 mx-auto max-w-md text-xs leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">
                  Submit the question draft to evaluate 4 binary quality gates, 3 subject/exam classifications, and 2 ordered scoring rubrics in a single Gemini Decision 2 request.
                </p>
              </div>
            )}

            {auditResult && gate && (
              <>
                {/* Gate Banner */}
                <div
                  className={`rounded-xl border p-5 ${
                    gate.outcome === "publish"
                      ? "border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46] dark:border-[#065F46] dark:bg-[#064E3B]/30 dark:text-[#6EE7B7]"
                      : gate.outcome === "rewrite"
                        ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#450A0A]/30 dark:text-[#FCA5A5]"
                        : "border-[#FCD34D] bg-[#FFFBEB] text-[#92400E] dark:border-[#78350F] dark:bg-[#451A03]/30 dark:text-[#FCD34D]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {gate.outcome === "publish" ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    ) : gate.outcome === "rewrite" ? (
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    )}
                    <div className="space-y-1">
                      <p className="font-display text-lg font-semibold">
                        Editorial Gate: {gate.label}
                      </p>
                      <p className="text-sm opacity-90">{gate.reason}</p>
                    </div>
                  </div>
                </div>

                {/* Rubric Scores */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {isScore(auditResult.answers.difficulty_rubric) && (
                    <ScoreRubricCard
                      title="Difficulty Rubric"
                      answer={auditResult.answers.difficulty_rubric}
                      criteria={auditResult.criteria.difficulty_rubric}
                    />
                  )}
                  {isScore(auditResult.answers.quality_rubric) && (
                    <ScoreRubricCard
                      title="Editorial Quality Rubric"
                      answer={auditResult.answers.quality_rubric}
                      criteria={auditResult.criteria.quality_rubric}
                    />
                  )}
                </div>

                {/* Binary Checks */}
                <div className="rounded-xl border border-[#E2E6EC] bg-white px-6 py-2 dark:border-[#1F2937] dark:bg-[#111827]">
                  {isNoul(auditResult.answers.is_exam_ready) && (
                    <NoulCheckRow
                      label="Exam-Ready Without Edits"
                      description="Accurate, clear, self-contained item fit for live student mocks."
                      answer={auditResult.answers.is_exam_ready}
                    />
                  )}
                  {isNoul(auditResult.answers.has_unambiguous_answer) && (
                    <NoulCheckRow
                      label="Unambiguous Answer Key"
                      description="Exactly the marked option resolves the question stem cleanly."
                      answer={auditResult.answers.has_unambiguous_answer}
                    />
                  )}
                  {isNoul(auditResult.answers.has_sufficient_explanation) && (
                    <NoulCheckRow
                      label="Sufficient Self-Study Explanation"
                      description="Explains the underlying concept, article, or formula clearly."
                      answer={auditResult.answers.has_sufficient_explanation}
                    />
                  )}
                  {isNoul(auditResult.answers.is_pyq_style) && (
                    <NoulCheckRow
                      label="Authentic PYQ Framing"
                      description="Follows standard Indian competitive exam question phrasing."
                      answer={auditResult.answers.is_pyq_style}
                    />
                  )}
                </div>

                {/* Classification Cards */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {isChoice(auditResult.answers.subject_category) && (
                    <ChoiceDistributionCard
                      title="Subject Routing"
                      answer={auditResult.answers.subject_category}
                    />
                  )}
                  {isChoice(auditResult.answers.exam_fit) && (
                    <ChoiceDistributionCard
                      title="Best Exam Fit"
                      answer={auditResult.answers.exam_fit}
                    />
                  )}
                  {isChoice(auditResult.answers.cognitive_level) && (
                    <ChoiceDistributionCard
                      title="Cognitive Level"
                      answer={auditResult.answers.cognitive_level}
                    />
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      ) : (
        /* Batch Triage Tab */
        <div className="space-y-6">
          <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="batch-items"
                className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]"
              >
                Paste up to 8 questions or revision doubts (one per line)
              </label>
              <button
                type="button"
                onClick={() => setBatchText(SAMPLE_BATCH_TEXT)}
                className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
              >
                Reset Sample List
              </button>
            </div>
            <textarea
              id="batch-items"
              rows={6}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none dark:border-[#374151] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={runBatchTriage}
                disabled={batchLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#1E40AF] disabled:opacity-60"
              >
                {batchLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Sorting Batch...
                  </>
                ) : (
                  "Classify & Prioritize Batch"
                )}
              </button>
            </div>
          </section>

          {batchError && (
            <ApiErrorBanner message={batchError.message} code={batchError.code} />
          )}

          {batchResult && (
            <div className="overflow-x-auto rounded-xl border border-[#E2E6EC] bg-white dark:border-[#1F2937] dark:bg-[#111827]">
              <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#6B7280] dark:border-[#1F2937] dark:text-[#9CA3AF]">
                    <th className="px-5 py-3">Item</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Exam Fit</th>
                    <th className="px-4 py-3 text-right">High Yield</th>
                    <th className="px-4 py-3 text-right">Verify?</th>
                    <th className="px-5 py-3 text-right">Priority Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
                  {batchResult.results.map((item, idx) => {
                    const sourceLine = batchText
                      .split("\n")
                      .map((l) => l.trim())
                      .filter((l) => l.length >= 6)[idx];
                    const subj = isChoice(item.answers.subject_category)
                      ? formatDecisionLabel(item.answers.subject_category.choice)
                      : "—";
                    const fit = isChoice(item.answers.exam_fit)
                      ? formatDecisionLabel(item.answers.exam_fit.choice)
                      : "—";
                    const highYield = isNoul(item.answers.is_high_yield)
                      ? `${Math.round(item.answers.is_high_yield.noul * 100)}%`
                      : "—";
                    const verify = isNoul(item.answers.needs_verification)
                      ? `${Math.round(item.answers.needs_verification.noul * 100)}%`
                      : "—";
                    const prio = isScore(item.answers.priority_score)
                      ? `${item.answers.priority_score.score.toFixed(2)}/3 (${getTopScoreLevel(item.answers.priority_score).label})`
                      : "—";

                    return (
                      <tr key={item.id}>
                        <td className="px-5 py-3.5 max-w-xs">
                          <span className="font-mono text-xs text-[#6B7280] mr-2">
                            {item.id}
                          </span>
                          <span className="text-[#111827] dark:text-[#F8FAFC]">
                            {sourceLine}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#374151] dark:text-[#D1D5DB]">
                          {subj}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#374151] dark:text-[#D1D5DB]">
                          {fit}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-xs text-[#047857] dark:text-[#34D399]">
                          {highYield}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-xs text-[#B45309] dark:text-[#FBBF24]">
                          {verify}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums text-xs text-[#111827] dark:text-[#F8FAFC]">
                          {prio}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
