import { FileText, Loader2, Sparkles, Upload } from "lucide-react";
import { useState } from "react";
import {
  callLocalAiPrompt,
  hasUsableLocalAiConfig,
  loadLocalAiConfig,
} from "../utils/localAiClient";

type NotebookMode = "summary" | "flashcards" | "quiz" | "highlights";

const MODE_PROMPTS: Record<NotebookMode, { label: string; instruction: string }> = {
  summary: {
    label: "Summary Notes",
    instruction:
      "Create clear, structured exam revision notes: (1) Core Summary in 4-6 bullets, (2) Key Facts/Dates/Articles/Formulas, and (3) One-line takeaway.",
  },
  flashcards: {
    label: "Flashcards",
    instruction:
      "Create 6 concise Q&A revision flashcards from this material formatted as clear numbered Question / Answer pairs.",
  },
  quiz: {
    label: "5 MCQs Quiz",
    instruction:
      "Generate 5 exam-standard MCQs strictly from this material with options A-D, followed by an Answer Key with 1-line explanations.",
  },
  highlights: {
    label: "Key Formulas & Dates",
    instruction:
      "Extract every important date, constitutional article, formula, committee, or definition from this material in crisp bullet points.",
  },
};

export function PdfNotebookPanel({ language = "en" }: { language?: "en" | "hi" }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<NotebookMode>("summary");
  const [notesText, setNotesText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setFileName(file.name);

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const reader = new FileReader();
    if (isPdf) {
      reader.onload = () => {
        const result = String(reader.result || "");
        const base64 = result.includes(",") ? result.split(",")[1] : result;
        setPdfBase64(base64);
      };
      reader.readAsDataURL(file);
    } else {
      setPdfBase64(undefined);
      reader.onload = () => setNotesText(String(reader.result || "").slice(0, 20000));
      reader.readAsText(file);
    }
  };

  const handleAnalyze = async () => {
    const cfg = loadLocalAiConfig();
    if (!hasUsableLocalAiConfig(cfg)) {
      setError("First add and enable a local AI API key in Settings → Local AI API Keys.");
      return;
    }
    if (!pdfBase64 && !notesText.trim()) {
      setError("Upload a PDF/TXT/MD file or paste study notes first.");
      return;
    }
    if (pdfBase64 && cfg.activeProvider !== "gemini") {
      setError(
        "Direct PDF upload works with Google Gemini (free tier). Switch active provider to Gemini in Settings, or paste the PDF text below for Claude/Groq/OpenRouter.",
      );
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const langLine =
        language === "hi"
          ? "Respond in clear Hindi (keeping technical English terms in parentheses)."
          : "Respond in crisp English for competitive exam preparation.";
      const res = await callLocalAiPrompt({
        systemPrompt: `You are a Notebook-style study assistant for Indian competitive exams. ${MODE_PROMPTS[mode].instruction} ${langLine}`,
        userPrompt: notesText.trim()
          ? `Study material:\n${notesText.trim()}`
          : `Analyze the attached PDF (${fileName || "document.pdf"}) and generate the requested output.`,
        pdfBase64,
        pdfMimeType: "application/pdf",
        config: cfg,
      });
      setOutput(res.text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze document.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-xl border border-[#E2E6EC] bg-white p-4 dark:border-[#1F2937] dark:bg-[#111827]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 text-left cursor-pointer"
        >
          <FileText className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
          <span className="font-display text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
            PDF & Notes Notebook Studio
          </span>
          <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-medium text-[#1D4ED8] dark:bg-[#1E3A8A]/40 dark:text-[#93C5FD]">
            Free Gemini PDF
          </span>
        </button>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
        >
          {open ? "Collapse" : "Open"}
        </button>
      </div>

      {open && (
        <div className="mt-4 space-y-3 border-t border-[#E2E6EC] pt-4 dark:border-[#1F2937]">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MODE_PROMPTS) as NotebookMode[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setMode(k)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  mode === k
                    ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#60A5FA] dark:bg-[#1E3A8A]/30 dark:text-[#93C5FD]"
                    : "border-[#E2E6EC] text-[#374151] dark:border-[#1F2937] dark:text-[#D1D5DB]"
                }`}
              >
                {MODE_PROMPTS[k].label}
              </button>
            ))}
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#CBD5E1] px-3 py-2 text-xs text-[#374151] hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]">
            <Upload className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <span>{fileName ? `Loaded: ${fileName}` : "Upload PDF, TXT, or Markdown notes"}</span>
            <input
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <textarea
            rows={3}
            value={notesText}
            onChange={(e) => setNotesText(e.target.value)}
            placeholder="Or paste notes / chapter text here (works with all providers: Claude, Gemini, Groq, OpenRouter, Custom)..."
            className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
          />

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleAnalyze}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Generate {MODE_PROMPTS[mode].label}
            </button>
          </div>

          {error && (
            <p className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#991B1B] dark:bg-[#7F1D1D]/20 dark:text-[#FCA5A5]">
              {error}
            </p>
          )}

          {output && (
            <div className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#E2E6EC] bg-[#F9FAFB] p-3 text-xs leading-relaxed text-[#111827] dark:border-[#1F2937] dark:bg-[#0B1120] dark:text-[#E5E7EB]">
              {output}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
