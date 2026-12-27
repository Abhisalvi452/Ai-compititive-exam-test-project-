export type LocalAiProviderId =
  | "anthropic"
  | "gemini"
  | "groq"
  | "openrouter"
  | "custom";

export interface LocalAiProviderMeta {
  id: LocalAiProviderId;
  label: string;
  badge: string;
  defaultModel: string;
  suggestedModels: string[];
  keyPlaceholder: string;
  baseUrl?: string;
  docsUrl: string;
  notes: string;
  setupSteps: string[];
}

export const LOCAL_AI_PROVIDERS: LocalAiProviderMeta[] = [
  {
    id: "gemini",
    label: "Google Gemini",
    badge: "Free Tier + PDF",
    defaultModel: "gemini-2.5-flash",
    suggestedModels: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
    keyPlaceholder: "AIzaSy...",
    docsUrl: "https://aistudio.google.com/apikey",
    notes: "Best free option for competitive exams & direct PDF analysis.",
    setupSteps: [
      "Open Google AI Studio and sign in with Gmail.",
      "Tap 'Get API key' → 'Create API key'.",
      "Copy the key (starts with AIza...) and paste above.",
      "Keep model as gemini-2.5-flash (supports direct PDF upload).",
    ],
  },
  {
    id: "groq",
    label: "Groq Cloud",
    badge: "Free Tier",
    defaultModel: "llama-3.3-70b-versatile",
    suggestedModels: [
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
      "gemma2-9b-it",
    ],
    keyPlaceholder: "gsk_...",
    baseUrl: "https://api.groq.com/openai/v1",
    docsUrl: "https://console.groq.com/keys",
    notes: "Very fast free-tier inference for open models like Llama 3.3.",
    setupSteps: [
      "Sign in at console.groq.com with Google or Email.",
      "Go to API Keys → 'Create API Key'.",
      "Copy the key (starts with gsk_...) and paste above.",
      "Base URL is already pre-filled: https://api.groq.com/openai/v1",
    ],
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    badge: "Free Models",
    defaultModel: "meta-llama/llama-3.3-70b-instruct:free",
    suggestedModels: [
      "meta-llama/llama-3.3-70b-instruct:free",
      "google/gemma-3-27b-it:free",
      "deepseek/deepseek-r1:free",
    ],
    keyPlaceholder: "sk-or-v1-...",
    baseUrl: "https://openrouter.ai/api/v1",
    docsUrl: "https://openrouter.ai/keys",
    notes: "One key for many :free models including Llama, Gemma, and DeepSeek.",
    setupSteps: [
      "Sign in at openrouter.ai and open Keys.",
      "Create a new key (no card needed for :free models).",
      "Pick any model ending in ':free' (e.g. deepseek/deepseek-r1:free).",
    ],
  },
  {
    id: "anthropic",
    label: "Claude (Anthropic)",
    badge: "Bring Your Key",
    defaultModel: "claude-sonnet-4-20250514",
    suggestedModels: [
      "claude-sonnet-4-20250514",
      "claude-3-5-haiku-20241022",
      "claude-3-7-sonnet-20250219",
    ],
    keyPlaceholder: "sk-ant-api03-...",
    docsUrl: "https://console.anthropic.com/settings/keys",
    notes: "Direct browser/APK requests use Anthropic's direct-browser-access header.",
    setupSteps: [
      "Open console.anthropic.com → Settings → API Keys.",
      "Create a key (starts with sk-ant-...) and add billing credits.",
      "Paste the key above and select claude-sonnet-4-20250514 or haiku.",
    ],
  },
  {
    id: "custom",
    label: "Custom OpenAI-Compatible",
    badge: "Local / Other",
    defaultModel: "llama3.2",
    suggestedModels: ["llama3.2", "qwen2.5:7b", "mistral-small-latest"],
    keyPlaceholder: "Optional for Ollama/LM Studio",
    baseUrl: "http://localhost:11434/v1",
    docsUrl: "https://ollama.com/",
    notes: "Works with Ollama, LM Studio, Hugging Face, DeepSeek, Mistral, or Together AI.",
    setupSteps: [
      "Enter the provider's OpenAI-compatible Base URL (must end with /v1).",
      "Enter the exact Model ID supported by that provider.",
      "Add API Key (leave blank only for local Ollama/LM Studio).",
    ],
  },
];

export interface LocalAiProviderEntry {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface LocalAiConfig {
  enabled: boolean;
  activeProvider: LocalAiProviderId;
  providers: Record<LocalAiProviderId, LocalAiProviderEntry>;
}

const STORAGE_KEY = "ai_exam_studio_local_ai_keys_v1";

export function createDefaultLocalAiConfig(): LocalAiConfig {
  return {
    enabled: false,
    activeProvider: "gemini",
    providers: {
      anthropic: { apiKey: "", model: "claude-sonnet-4-20250514" },
      gemini: { apiKey: "", model: "gemini-2.5-flash" },
      groq: {
        apiKey: "",
        model: "llama-3.3-70b-versatile",
        baseUrl: "https://api.groq.com/openai/v1",
      },
      openrouter: {
        apiKey: "",
        model: "meta-llama/llama-3.3-70b-instruct:free",
        baseUrl: "https://openrouter.ai/api/v1",
      },
      custom: {
        apiKey: "",
        model: "llama3.2",
        baseUrl: "http://localhost:11434/v1",
      },
    },
  };
}

export function loadLocalAiConfig(): LocalAiConfig {
  const fallback = createDefaultLocalAiConfig();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LocalAiConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      activeProvider: (parsed.activeProvider as LocalAiProviderId) || fallback.activeProvider,
      providers: {
        anthropic: { ...fallback.providers.anthropic, ...parsed.providers?.anthropic },
        gemini: { ...fallback.providers.gemini, ...parsed.providers?.gemini },
        groq: { ...fallback.providers.groq, ...parsed.providers?.groq },
        openrouter: { ...fallback.providers.openrouter, ...parsed.providers?.openrouter },
        custom: { ...fallback.providers.custom, ...parsed.providers?.custom },
      },
    };
  } catch {
    return fallback;
  }
}

export function saveLocalAiConfig(config: LocalAiConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function clearLocalAiConfig(): LocalAiConfig {
  localStorage.removeItem(STORAGE_KEY);
  return createDefaultLocalAiConfig();
}

export function hasUsableLocalAiConfig(config: LocalAiConfig): boolean {
  if (!config.enabled) return false;
  const entry = config.providers[config.activeProvider];
  if (!entry) return false;
  if (config.activeProvider === "custom") {
    return Boolean(entry.baseUrl?.trim() && entry.model.trim());
  }
  return Boolean(entry.apiKey.trim());
}

const WORKFLOW_SYSTEM_PROMPTS: Record<string, string> = {
  doubt_solver:
    "You are an expert Indian competitive exam mentor. Solve the student's doubt clearly with: (1) direct answer, (2) step-by-step concept or derivation, (3) common exam trap to avoid, and (4) one quick revision takeaway.",
  concept_explainer:
    "Explain this competitive exam topic in two crisp tiers: first a simple everyday intuition in 2-3 sentences, then high-yield exam facts in bullet points.",
  study_planner:
    "Create a realistic, actionable daily/weekly competitive exam study plan with balanced blocks for core concepts, timed MCQs, current affairs, and revision.",
  flashcards:
    'Generate exactly 4 concise revision flashcards on the requested topic. Return ONLY a JSON array of objects with keys "front" and "back".',
  translator:
    "Translate and adapt the provided competitive exam text accurately between English and Hindi while preserving technical terms clearly in parentheses.",
  quiz_generator:
    "Generate a crisp practice quiz of 5 exam-standard MCQs with options A-D and an Answer Key with 1-line explanations.",
  summarize_notes:
    "Distill the provided study notes into structured revision notes: (1) Core Summary, (2) High-Yield Articles/Formulas/Dates, (3) Likely Prelims/Mains Questions.",
};

export interface LocalTutorResponse {
  id: string;
  model: string;
  provider: LocalAiProviderId;
  text: string;
  latencyMs: number;
}

export async function callLocalAiPrompt(params: {
  systemPrompt: string;
  userPrompt: string;
  pdfBase64?: string;
  pdfMimeType?: string;
  config?: LocalAiConfig;
}): Promise<LocalTutorResponse> {
  const config = params.config ?? loadLocalAiConfig();
  const provider = config.activeProvider;
  const entry = config.providers[provider];

  if (provider !== "custom" && !entry.apiKey.trim()) {
    throw new Error(`No local API key configured for ${provider}. Add it in Settings.`);
  }

  const startedAt = Date.now();
  let text = "";

  if (provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": entry.apiKey.trim(),
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: entry.model.trim() || "claude-sonnet-4-20250514",
        max_tokens: 1600,
        system: params.systemPrompt,
        messages: [{ role: "user", content: params.userPrompt }],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Anthropic API error (HTTP ${res.status})`);
    }
    text = Array.isArray(data?.content)
      ? data.content
          .filter((b: { type?: string }) => b?.type === "text")
          .map((b: { text?: string }) => b.text || "")
          .join("\n")
      : "";
  } else if (provider === "gemini") {
    const modelId = encodeURIComponent(entry.model.trim() || "gemini-2.5-flash");
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(entry.apiKey.trim())}`;
    const userParts: Array<Record<string, unknown>> = [{ text: params.userPrompt }];
    if (params.pdfBase64) {
      userParts.unshift({
        inline_data: {
          mime_type: params.pdfMimeType || "application/pdf",
          data: params.pdfBase64,
        },
      });
    }
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: params.systemPrompt }] },
        contents: [{ role: "user", parts: userParts }],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Gemini API error (HTTP ${res.status})`);
    }
    text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || "")
        .join("\n") ?? "";
  } else {
    const rawBase =
      entry.baseUrl?.trim() ||
      LOCAL_AI_PROVIDERS.find((p) => p.id === provider)?.baseUrl ||
      "https://api.groq.com/openai/v1";
    const endpoint = `${rawBase.replace(/\/+$/, "")}/chat/completions`;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (entry.apiKey.trim()) {
      headers.Authorization = `Bearer ${entry.apiKey.trim()}`;
    }
    if (provider === "openrouter") {
      headers["HTTP-Referer"] = window.location.origin;
      headers["X-Title"] = "AI Exam Studio Pro";
    }
    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: entry.model.trim(),
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userPrompt },
        ],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Provider API error (HTTP ${res.status})`);
    }
    text = data?.choices?.[0]?.message?.content ?? "";
  }

  if (!text.trim()) {
    throw new Error("The selected AI provider returned an empty response.");
  }

  return {
    id: `local-${provider}-${Date.now()}`,
    model: entry.model,
    provider,
    text,
    latencyMs: Date.now() - startedAt,
  };
}

export async function callLocalAiTutor(params: {
  workflow: string;
  prompt: string;
  targetExam: string;
  language: "en" | "hi";
  config?: LocalAiConfig;
}): Promise<LocalTutorResponse> {
  const baseInstruction =
    WORKFLOW_SYSTEM_PROMPTS[params.workflow] ?? WORKFLOW_SYSTEM_PROMPTS.doubt_solver;
  const langLine =
    params.language === "hi"
      ? "Respond in clear, natural Hindi (keeping key English technical terms in parentheses)."
      : "Respond in crisp, clear English suited for Indian competitive exam aspirants.";
  const systemPrompt = `${baseInstruction}\nTarget exam: ${params.targetExam}.\n${langLine}`;
  return callLocalAiPrompt({
    systemPrompt,
    userPrompt: params.prompt,
    config: params.config,
  });
}
