import {
  Check,
  Copy,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import type {
  ExamCategory,
  PromptDifficulty,
  PromptLanguageMode,
  PromptLibraryCategory,
  PromptLibraryTemplate,
  TutorWorkflowId,
} from "../types/exam";
import {
  buildInjectedPrompt,
  createCustomPromptTemplate,
  filterPromptTemplates,
} from "../utils/promptBuilder";

interface PromptLibraryPanelProps {
  templates: PromptLibraryTemplate[];
  targetExam: ExamCategory;
  onUseTemplate: (workflow: TutorWorkflowId, injectedPrompt: string) => void;
  onSaveCustomTemplate: (tpl: PromptLibraryTemplate) => void;
  onDeleteCustomTemplate: (id: string) => void;
}

const CATEGORIES: Array<PromptLibraryCategory | "All"> = [
  "All",
  "AI Tutor",
  "Question Generator",
  "Mock Test",
  "Answer Evaluation",
  "Notes & PDF",
  "Revision",
  "Flashcards",
  "Study Planner",
  "Interview & Translation",
];

const WORKFLOW_CHOICES: Array<{ id: TutorWorkflowId; label: string }> = [
  { id: "doubt_solver", label: "Doubt Solver" },
  { id: "concept_explainer", label: "Concept Explainer" },
  { id: "quiz_generator", label: "Quiz Generator" },
  { id: "summarize_notes", label: "Summarize Notes" },
  { id: "study_planner", label: "Study Planner" },
  { id: "flashcards", label: "Flashcards" },
  { id: "translator", label: "EN ↔ HI Translator" },
];

export function PromptLibraryPanel({
  templates,
  targetExam,
  onUseTemplate,
  onSaveCustomTemplate,
  onDeleteCustomTemplate,
}: PromptLibraryPanelProps) {
  const [category, setCategory] = useState<PromptLibraryCategory | "All">("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id ?? "");

  // Context injection state
  const [exam, setExam] = useState<ExamCategory>(targetExam);
  const [subject, setSubject] = useState("");
  const [difficulty, setDifficulty] = useState<PromptDifficulty>("Moderate");
  const [languageMode, setLanguageMode] = useState<PromptLanguageMode>("en");
  const [userInput, setUserInput] = useState("");
  const [copied, setCopied] = useState(false);

  // Custom template form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<PromptLibraryCategory>("AI Tutor");
  const [newWorkflow, setNewWorkflow] = useState<TutorWorkflowId>("concept_explainer");
  const [newFormat, setNewFormat] = useState("Structured Study Notes");
  const [newBody, setNewBody] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(
    () => filterPromptTemplates(templates, { category, query }),
    [templates, category, query],
  );

  const selected =
    filtered.find((t) => t.id === selectedId) ??
    templates.find((t) => t.id === selectedId) ??
    filtered[0] ??
    templates[0];

  const previewPrompt = useMemo(() => {
    if (!selected) return "";
    return buildInjectedPrompt(selected, {
      input: userInput,
      exam,
      subject,
      difficulty,
      languageMode,
    });
  }, [selected, userInput, exam, subject, difficulty, languageMode]);

  const handleCopy = async () => {
    if (!previewPrompt) return;
    try {
      await navigator.clipboard.writeText(previewPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createCustomPromptTemplate({
      name: newName,
      category: newCategory,
      workflow: newWorkflow,
      templateBody: newBody,
      outputFormat: newFormat,
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setFormError(null);
    onSaveCustomTemplate(res.template);
    setSelectedId(res.template.id);
    setCategory("All");
    setNewName("");
    setNewBody("");
    setShowNewForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Search & New Template bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 27+ versioned exam prompt templates..."
            className="w-full rounded-lg border border-[#D1D5DB] bg-white py-2 pl-9 pr-3 text-xs text-[#111827] dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC]"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {showNewForm ? "Close Form" : "Save Custom Prompt"}
        </button>
      </div>

      {/* Category strip */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Prompt categories">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                active
                  ? "bg-[#111827] text-white dark:bg-[#F8FAFC] dark:text-[#0B1120]"
                  : "border border-[#E2E6EC] bg-white text-[#4B5563] hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#9CA3AF]"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Optional Save Custom Prompt form */}
      {showNewForm && (
        <form
          onSubmit={handleSaveCustom}
          className="space-y-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4 dark:border-[#1E3A8A] dark:bg-[#1E3A8A]/20"
        >
          <p className="text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Save Reusable Prompt Template (stored locally)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              placeholder="Template name (e.g., Polity PYQ Hook)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs sm:col-span-2 dark:border-[#374151] dark:bg-[#0B1120]"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as PromptLibraryCategory)}
              className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
            >
              {CATEGORIES.filter((c) => c !== "All").map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={newWorkflow}
              onChange={(e) => setNewWorkflow(e.target.value as TutorWorkflowId)}
              className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
            >
              {WORKFLOW_CHOICES.map((w) => (
                <option key={w.id} value={w.id}>{w.label}</option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            placeholder="Write your prompt template. Use {{input}} where your topic/notes should be injected."
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              placeholder="Expected output format"
              value={newFormat}
              onChange={(e) => setNewFormat(e.target.value)}
              className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs w-56 dark:border-[#374151] dark:bg-[#0B1120]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#1D4ED8] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
            >
              Save Template
            </button>
          </div>
          {formError && <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">{formError}</p>}
        </form>
      )}

      {/* Split catalog + Context Builder */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5 max-h-[520px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D1D5DB] p-6 text-center text-xs text-[#6B7280] dark:border-[#374151]">
              No prompt templates match your filter.
            </div>
          ) : (
            filtered.map((tpl) => {
              const active = selected?.id === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedId(tpl.id)}
                  className={`w-full rounded-xl border p-3.5 text-left cursor-pointer transition-colors ${
                    active
                      ? "border-[#1D4ED8] bg-[#EFF6FF]/70 dark:border-[#3B82F6] dark:bg-[#1E3A8A]/25"
                      : "border-[#E2E6EC] bg-white hover:bg-[#F9FAFB] dark:border-[#1F2937] dark:bg-[#111827]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                      {tpl.name}
                    </p>
                    <span className="font-mono text-[11px] text-[#6B7280] shrink-0">
                      v{tpl.version}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                    {tpl.description}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    <span>{tpl.isCustom ? "Custom" : tpl.category} · {tpl.outputFormat}</span>
                    <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                      <Star className="h-3 w-3 text-[#B45309]" aria-hidden="true" />
                      {tpl.qualityRating.toFixed(1)}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {selected && (
          <div className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-5 lg:col-span-7 h-fit dark:border-[#1F2937] dark:bg-[#111827]">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E6EC] pb-3 dark:border-[#1F2937]">
              <div>
                <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {selected.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {selected.category} · Template <span className="font-mono">{selected.id}</span> · v{selected.version}
                </p>
              </div>
              {selected.isCustom && (
                <button
                  type="button"
                  onClick={() => onDeleteCustomTemplate(selected.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] px-2.5 py-1 text-xs font-medium text-[#B91C1C] cursor-pointer dark:border-[#7F1D1D] dark:text-[#FCA5A5]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              )}
            </div>

            {/* Context injection fields */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pl-exam" className="block text-[11px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                  Target Exam
                </label>
                <select
                  id="pl-exam"
                  value={exam}
                  onChange={(e) => setExam(e.target.value as ExamCategory)}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
                >
                  {["All", "UPSC", "SSC", "Banking", "Railways", "State PSC", "CUET"].map((ex) => (
                    <option key={ex} value={ex}>{ex}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pl-subject" className="block text-[11px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                  Subject (optional)
                </label>
                <input
                  id="pl-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Polity, Economy, Quant"
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
                />
              </div>
              <div>
                <label htmlFor="pl-diff" className="block text-[11px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                  Difficulty Level
                </label>
                <select
                  id="pl-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as PromptDifficulty)}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label htmlFor="pl-lang" className="block text-[11px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                  Output Language
                </label>
                <select
                  id="pl-lang"
                  value={languageMode}
                  onChange={(e) => setLanguageMode(e.target.value as PromptLanguageMode)}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिंदी)</option>
                  <option value="bilingual">Bilingual (EN + HI)</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="pl-input" className="block text-[11px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                {selected.inputLabel}
              </label>
              <textarea
                id="pl-input"
                rows={3}
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder={selected.inputPlaceholder}
                className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111827] dark:border-[#374151] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                Injected Prompt Preview
              </p>
              <pre className="whitespace-pre-wrap rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] p-3 font-mono text-[11px] leading-relaxed text-[#374151] max-h-40 overflow-y-auto dark:border-[#1F2937] dark:bg-[#0B1120] dark:text-[#CBD5E1]">
                {previewPrompt}
              </pre>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3.5 py-2 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#047857]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Prompt"}
              </button>
              <button
                type="button"
                onClick={() => onUseTemplate(selected.workflow, previewPrompt)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Use in AI Tutor
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
