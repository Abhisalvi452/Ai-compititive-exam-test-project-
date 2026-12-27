import { BookOpen, CheckCircle2, Eye, EyeOff, KeyRound, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  clearLocalAiConfig,
  LOCAL_AI_PROVIDERS,
  loadLocalAiConfig,
  saveLocalAiConfig,
  type LocalAiConfig,
  type LocalAiProviderId,
} from "../utils/localAiClient";

export function LocalAiKeysPanel() {
  const [config, setConfig] = useState<LocalAiConfig>(() => loadLocalAiConfig());
  const [showKey, setShowKey] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const activeMeta =
    LOCAL_AI_PROVIDERS.find((p) => p.id === config.activeProvider) ?? LOCAL_AI_PROVIDERS[0];
  const activeEntry = config.providers[config.activeProvider];

  const updateActiveEntry = (patch: Partial<typeof activeEntry>) => {
    setConfig((prev) => ({
      ...prev,
      providers: {
        ...prev.providers,
        [prev.activeProvider]: {
          ...prev.providers[prev.activeProvider],
          ...patch,
        },
      },
    }));
    setSavedNotice(null);
  };

  const handleSave = () => {
    saveLocalAiConfig(config);
    setSavedNotice("Saved locally on this device.");
  };

  const handleClear = () => {
    const reset = clearLocalAiConfig();
    setConfig(reset);
    setSavedNotice("All local AI API keys cleared from this device.");
  };

  return (
    <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            <KeyRound className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            Local AI API Keys (Claude & Free Models)
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Keys stay on this device in <code className="font-mono">localStorage</code> and power AI Tutor, Exam Hints, Results Coaching, and the PDF Notebook Studio.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium dark:border-[#374151]">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) => {
              const next = { ...config, enabled: e.target.checked };
              setConfig(next);
              saveLocalAiConfig(next);
              setSavedNotice(
                e.target.checked
                  ? "Local API key mode enabled across AI features."
                  : "Switched back to server gateway (/api/v1/ai/tutor).",
              );
            }}
            className="accent-[#1D4ED8]"
          />
          Use Local Key in App
        </label>
      </div>

      {/* Provider Tabs */}
      <div className="flex flex-wrap gap-2">
        {LOCAL_AI_PROVIDERS.map((p) => {
          const isSelected = config.activeProvider === p.id;
          const hasKey = Boolean(config.providers[p.id]?.apiKey.trim());
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setConfig((prev) => ({ ...prev, activeProvider: p.id as LocalAiProviderId }));
                setSavedNotice(null);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                isSelected
                  ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#60A5FA] dark:bg-[#1E3A8A]/30 dark:text-[#93C5FD]"
                  : "border-[#E2E6EC] text-[#374151] hover:bg-[#F9FAFB] dark:border-[#1F2937] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
              }`}
            >
              {p.label}{" "}
              <span className="ml-1 text-[10px] opacity-75">
                {hasKey ? "✓" : `(${p.badge})`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Provider Form */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="local-ai-key"
            className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
          >
            {activeMeta.label} API Key
          </label>
          <div className="relative mt-1">
            <input
              id="local-ai-key"
              type={showKey ? "text" : "password"}
              value={activeEntry.apiKey}
              placeholder={activeMeta.keyPlaceholder}
              onChange={(e) => updateActiveEntry({ apiKey: e.target.value })}
              autoComplete="off"
              className="w-full rounded-lg border border-[#D1D5DB] bg-white py-2 pl-3 pr-9 text-sm font-mono dark:border-[#374151] dark:bg-[#0B1120]"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              aria-label={showKey ? "Hide API key" : "Show API key"}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] dark:hover:text-white cursor-pointer"
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
            {activeMeta.notes}{" "}
            <a
              href={activeMeta.docsUrl}
              target="_blank"
              rel="noreferrer"
              className="underline text-[#1D4ED8] dark:text-[#60A5FA]"
            >
              Get key
            </a>
          </p>
        </div>

        <div>
          <label
            htmlFor="local-ai-model"
            className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
          >
            Model Name / ID
          </label>
          <input
            id="local-ai-model"
            type="text"
            list={`models-${activeMeta.id}`}
            value={activeEntry.model}
            onChange={(e) => updateActiveEntry({ model: e.target.value })}
            className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-mono dark:border-[#374151] dark:bg-[#0B1120]"
          />
          <datalist id={`models-${activeMeta.id}`}>
            {activeMeta.suggestedModels.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </div>

        {(activeMeta.id === "custom" || activeMeta.id === "groq" || activeMeta.id === "openrouter") && (
          <div className="sm:col-span-2">
            <label
              htmlFor="local-ai-base-url"
              className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
            >
              Base URL (OpenAI-compatible)
            </label>
            <input
              id="local-ai-base-url"
              type="url"
              value={activeEntry.baseUrl ?? activeMeta.baseUrl ?? ""}
              onChange={(e) => updateActiveEntry({ baseUrl: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-mono dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Save Keys Locally
        </button>
        <button
          type="button"
          onClick={() => setShowGuide((g) => !g)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
        >
          <BookOpen className="h-3.5 w-3.5" />
          {showGuide ? "Hide Setup Guide" : "Setup Guide"}
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DC2626]/40 px-3 py-2 text-xs font-medium text-[#DC2626] cursor-pointer hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/20"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear All Keys
        </button>
        {savedNotice && (
          <span className="text-xs font-medium text-[#047857] dark:text-[#34D399]">
            {savedNotice}
          </span>
        )}
      </div>

      {/* Collapsible Step-by-Step Setup Guide */}
      {showGuide && (
        <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/70 p-4 text-xs text-[#1E3A8A] dark:border-[#1E40AF] dark:bg-[#1E3A8A]/20 dark:text-[#BFDBFE]">
          <p className="font-semibold">How to set up {activeMeta.label}</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {activeMeta.setupSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <p className="mt-2 text-[11px] opacity-85">
            Tip: For direct PDF uploads in the AI Tutor Notebook Studio, choose <strong>Google Gemini</strong> (free tier) and keep the model as <code>gemini-2.5-flash</code>.
          </p>
        </div>
      )}
    </section>
  );
}
