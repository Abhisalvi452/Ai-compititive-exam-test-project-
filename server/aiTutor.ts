import { GoogleGenAI } from "@google/genai";
import { extractApiError, HttpError } from "./decisions.ts";

export type TutorWorkflow =
  | "doubt_solver"
  | "concept_explainer"
  | "study_planner"
  | "flashcards"
  | "translator"
  | "quiz_generator"
  | "summarize_notes";

export interface PromptTemplateRecord {
  id: string;
  workflow: TutorWorkflow;
  version: string;
  category: string;
  label: string;
  lastUpdated: string;
  instruction: string;
}

export const PROMPT_TEMPLATES: PromptTemplateRecord[] = [
  {
    id: "tpl-doubt-solver",
    workflow: "doubt_solver",
    version: "2.1.0",
    category: "Problem Solving",
    label: "Doubt Solver",
    lastUpdated: "2026-12-26",
    instruction:
      "You are an expert Indian competitive exam mentor. Solve the student's doubt clearly with: (1) direct answer, (2) step-by-step concept or derivation, (3) common exam trap to avoid, and (4) one quick revision takeaway. Keep formatting crisp with short headings and bullet points.",
  },
  {
    id: "tpl-concept-explainer",
    workflow: "concept_explainer",
    version: "2.0.0",
    category: "Learning",
    label: "Concept Explainer",
    lastUpdated: "2026-12-26",
    instruction:
      "Explain this competitive exam topic in two crisp tiers: first a simple everyday intuition in 2-3 sentences, then high-yield exam facts (constitutional articles, formulas, exceptions, or PYQ angles) in bullet points.",
  },
  {
    id: "tpl-study-planner",
    workflow: "study_planner",
    version: "2.0.0",
    category: "Planning",
    label: "Study Planner",
    lastUpdated: "2026-12-26",
    instruction:
      "Create a realistic, actionable daily/weekly competitive exam study plan with balanced blocks for core concepts, timed MCQs, current affairs, and revision. Keep it practical, scannable, and formatted with clear bullet lines.",
  },
  {
    id: "tpl-flashcards",
    workflow: "flashcards",
    version: "2.1.0",
    category: "Active Recall",
    label: "Flashcards",
    lastUpdated: "2026-12-26",
    instruction:
      "Generate exactly 4 concise revision flashcards on the requested topic. Return ONLY a JSON array of objects with keys \"front\" (short question/prompt) and \"back\" (crisp exam-ready answer). No markdown prose outside the JSON.",
  },
  {
    id: "tpl-translator",
    workflow: "translator",
    version: "2.0.0",
    category: "Language",
    label: "EN ↔ HI Translator",
    lastUpdated: "2026-12-26",
    instruction:
      "Translate and adapt the provided competitive exam text accurately between English and Hindi while preserving technical terms (e.g., Article numbers, economic terms, formulas) clearly in parentheses where helpful.",
  },
  {
    id: "tpl-quiz-generator",
    workflow: "quiz_generator",
    version: "2.0.0",
    category: "Assessment",
    label: "Quiz Generator",
    lastUpdated: "2026-12-26",
    instruction:
      "Generate a crisp practice quiz of 5 exam-standard MCQs on the requested topic and difficulty. For each question include numbered stem, options A-D, and at the end list an Answer Key with 1-line explanations.",
  },
  {
    id: "tpl-summarize-notes",
    workflow: "summarize_notes",
    version: "2.0.0",
    category: "Revision",
    label: "Summarize Notes",
    lastUpdated: "2026-12-26",
    instruction:
      "Distill the provided study notes or syllabus topic into structured revision notes: (1) Core Summary (2-3 bullets), (2) High-Yield Articles/Formulas/Dates, (3) Likely Prelims/Mains Questions.",
  },
];

export interface TutorRequestPayload {
  workflow: TutorWorkflow;
  prompt: string;
  targetExam: string;
  language: "en" | "hi";
  previousInteractionId?: string;
}

const SECRET_REGEX = /AIza[0-9A-Za-z_-]{20,}|\bsk-[0-9A-Za-z_-]{20,}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/;

const aiMetrics = {
  totalRequests: 0,
  succeeded: 0,
  failed: 0,
  avgLatencyMs: 0,
};

export function getAiOrchestrationMetrics() {
  return { ...aiMetrics };
}

function detectIntent(prompt: string, workflow: TutorWorkflow): string {
  const lower = prompt.toLowerCase();
  if (workflow === "translator" || /\b(translate|hindi|english to)\b/.test(lower)) return "translate";
  if (workflow === "quiz_generator" || /\b(mcqs?|quiz(?:zes)?|practice questions?)\b/.test(lower)) return "quiz";
  if (workflow === "flashcards" || /\b(flashcard|generate)\b/.test(lower)) return "generate";
  if (workflow === "summarize_notes" || /\b(summarize|summary|condense)\b/.test(lower)) return "summarize";
  if (workflow === "study_planner" || /\b(plan|schedule|timetable|roadmap)\b/.test(lower)) return "plan";
  if (workflow === "doubt_solver" || /\b(solve|calculate|derive)\b/.test(lower)) return "solve";
  return "explain";
}

export async function runAiTutor(payload: TutorRequestPayload) {
  if (SECRET_REGEX.test(payload.prompt)) {
    throw new HttpError(
      400,
      "UNSAFE_INPUT",
      "Prompt appears to include a secret key or token. Please remove sensitive credentials before sending.",
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new HttpError(
      503,
      "MISSING_API_KEY",
      "GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to use the live AI Tutor.",
    );
  }

  const template =
    PROMPT_TEMPLATES.find((t) => t.workflow === payload.workflow) ?? PROMPT_TEMPLATES[0];
  const intent = detectIntent(payload.prompt, payload.workflow);

  const ai = new GoogleGenAI({ apiKey });
  const langLine =
    payload.language === "hi"
      ? "Respond in clear, natural Hindi (keeping key English technical/constitutional terms in parentheses where helpful)."
      : "Respond in crisp, clear English suited for Indian competitive exam aspirants.";

  const systemInstruction = `${template.instruction}\nTarget exam: ${payload.targetExam}.\n${langLine}`;

  const startedAt = Date.now();
  aiMetrics.totalRequests += 1;

  try {
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: payload.prompt,
      system_instruction: systemInstruction,
      ...(payload.previousInteractionId
        ? { previous_interaction_id: payload.previousInteractionId }
        : {}),
      generation_config: {
        thinking_level: "low",
      },
    });

    const latencyMs = Date.now() - startedAt;
    const text = interaction.output_text ?? "";
    if (!text.trim()) {
      aiMetrics.failed += 1;
      throw new HttpError(
        502,
        "EMPTY_RESPONSE",
        "The AI Tutor returned an empty response. Please rephrase your question and try again.",
      );
    }

    aiMetrics.succeeded += 1;
    aiMetrics.avgLatencyMs = Math.round(
      (aiMetrics.avgLatencyMs * (aiMetrics.succeeded - 1) + latencyMs) / aiMetrics.succeeded,
    );

    return {
      id: interaction.id,
      model: "gemini-helium",
      workflow: payload.workflow,
      templateId: template.id,
      templateVersion: template.version,
      intent,
      latencyMs,
      text,
    };
  } catch (err) {
    aiMetrics.failed += 1;
    throw extractApiError(err);
  }
}
