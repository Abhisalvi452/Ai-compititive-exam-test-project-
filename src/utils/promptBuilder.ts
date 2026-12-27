import type {
  AccessibilityPrefs,
  ExamCategory,
  PromptDifficulty,
  PromptLanguageMode,
  PromptLibraryCategory,
  PromptLibraryTemplate,
  TutorWorkflowId,
} from "../types/exam";

export const DEFAULT_ACCESSIBILITY_PREFS: AccessibilityPrefs = {
  textScale: "md",
  highContrast: false,
  reducedMotion: false,
};

export function validateAccessibilityPrefs(raw: unknown): AccessibilityPrefs {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_ACCESSIBILITY_PREFS };
  const obj = raw as Record<string, unknown>;
  const textScale =
    obj.textScale === "sm" || obj.textScale === "md" || obj.textScale === "lg"
      ? obj.textScale
      : "md";
  return {
    textScale,
    highContrast: Boolean(obj.highContrast),
    reducedMotion: Boolean(obj.reducedMotion),
  };
}

export function filterPromptTemplates(
  templates: PromptLibraryTemplate[],
  opts: { category: PromptLibraryCategory | "All"; query: string },
): PromptLibraryTemplate[] {
  const q = opts.query.trim().toLowerCase();
  return templates.filter((tpl) => {
    if (opts.category !== "All" && tpl.category !== opts.category) return false;
    if (!q) return true;
    return (
      tpl.name.toLowerCase().includes(q) ||
      tpl.description.toLowerCase().includes(q) ||
      tpl.category.toLowerCase().includes(q) ||
      tpl.outputFormat.toLowerCase().includes(q)
    );
  });
}

export interface PromptInjectionContext {
  input: string;
  exam: ExamCategory;
  subject?: string;
  difficulty: PromptDifficulty;
  languageMode: PromptLanguageMode;
}

export function buildInjectedPrompt(
  template: PromptLibraryTemplate,
  ctx: PromptInjectionContext,
): string {
  const trimmedInput = ctx.input.trim() || template.inputPlaceholder.replace(/^e\.g\.,\s*/i, "");
  const body = template.templateBody.includes("{{input}}")
    ? template.templateBody.replaceAll("{{input}}", trimmedInput)
    : `${template.templateBody}\n\n${trimmedInput}`;

  const langRule =
    ctx.languageMode === "hi"
      ? "Respond in clear Hindi (keep technical terms/articles in English parentheses where helpful)."
      : ctx.languageMode === "bilingual"
        ? "Respond bilingually: concise English followed by key Hindi summary/terms."
        : "Respond in crisp English.";

  const metaParts: string[] = [
    `Target Exam: ${ctx.exam === "All" ? "Indian Competitive Exams" : ctx.exam}`,
    `Level: ${ctx.difficulty}`,
  ];
  if (ctx.subject && ctx.subject.trim()) {
    metaParts.push(`Subject: ${ctx.subject.trim()}`);
  }
  metaParts.push(`Output Format: ${template.outputFormat}`);
  metaParts.push(`Template: ${template.id} v${template.version}`);

  return `[${metaParts.join(" | ")}]\n${body}\n\nLanguage instruction: ${langRule}`;
}

export function createCustomPromptTemplate(params: {
  name: string;
  category: PromptLibraryCategory;
  workflow: TutorWorkflowId;
  templateBody: string;
  outputFormat?: string;
}): { ok: true; template: PromptLibraryTemplate } | { ok: false; error: string } {
  const name = params.name.trim();
  const body = params.templateBody.trim();
  if (name.length < 3) {
    return { ok: false, error: "Template name must be at least 3 characters." };
  }
  if (body.length < 10) {
    return { ok: false, error: "Prompt body must be at least 10 characters." };
  }
  return {
    ok: true,
    template: {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: name.slice(0, 80),
      version: "1.0.0",
      category: params.category,
      workflow: params.workflow,
      description: "Custom reusable prompt template saved locally.",
      inputLabel: "Topic or Input",
      inputPlaceholder: "Enter topic, question, or study notes...",
      templateBody: body,
      outputFormat: params.outputFormat?.trim() || "Structured Study Notes",
      lastTested: new Date().toISOString().slice(0, 10),
      qualityRating: 5.0,
      isCustom: true,
    },
  };
}

/** Part 21 — Real architecture module registry reflecting active codebase. */
export const ARCHITECTURE_MODULES = [
  { layer: "Presentation & UX", scope: "17 feature views, top/side nav, light/dark + a11y scaling", status: "Active" },
  { layer: "Offline-First Store", scope: "localStorage repositories, v3 checksummed & AES-GCM vault", status: "Active" },
  { layer: "Exam & Revision Engine", scope: "Timer, negative marking, shuffle, spaced 1/3/7/30d schedule", status: "Active" },
  { layer: "AI Orchestration Layer", scope: "API v1 gateway, safety filter, Prompt Pipeline v2, Prompt Library", status: "Active" },
  { layer: "CMS & Admin Console", scope: "Authoring workflow, bulk JSON/CSV, broadcast & diagnostics", status: "Active" },
] as const;

/** Part 24 — Core semantic design tokens for visual consistency. */
export const DESIGN_TOKEN_SWATCHES = [
  { name: "Primary Accent", hex: "#1D4ED8", role: "Actions & active states" },
  { name: "Light Canvas", hex: "#F7F8FA", role: "Primary page background" },
  { name: "Dark Canvas", hex: "#0B1120", role: "Dark mode background" },
  { name: "Border Token", hex: "#E2E6EC", role: "Subtle hairline dividers" },
  { name: "Success", hex: "#047857", role: "Verified & mastery states" },
  { name: "Warning", hex: "#B45309", role: "Offline & review notices" },
] as const;

/** Part 23 — PRD delivery roadmap summary. */
export const PRD_MILESTONES = [
  { phase: "Phase 1", title: "Core Study & Mock Engine", summary: "Exams, offline packs, timed tests, search & bookmarks", complete: true },
  { phase: "Phase 2", title: "AI Studio & Analytics", summary: "AI Tutor, Question Lab, Answer Grader, streaks & reminders", complete: true },
  { phase: "Phase 3", title: "CMS, Vault & API v1", summary: "Authoring CMS, AES-GCM vault, sync queue, diagnostics & flags", complete: true },
  { phase: "Phase 4", title: "Design System & Prompt Library", summary: "27+ versioned templates, context injection, a11y & PRD docs", complete: true },
] as const;
