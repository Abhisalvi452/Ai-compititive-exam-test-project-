import { PdfNotebookPanel } from "./PdfNotebookPanel";
import {
  Check,
  Clock,
  Copy,
  Download,
  Loader2,
  MessageSquarePlus,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { callLocalAiTutor, hasUsableLocalAiConfig, loadLocalAiConfig } from "../utils/localAiClient";
import type {
  AppLanguage,
  ExamCategory,
  FlashcardItem,
  PromptLibraryTemplate,
  TutorMessage,
  TutorThread,
  TutorWorkflowId,
} from "../types/exam";
import { PROMPT_LIBRARY_TEMPLATES } from "../data/promptLibrary";
import { ApiErrorBanner } from "./DecisionVisuals";
import { PromptLibraryPanel } from "./PromptLibraryPanel";
import { detectPromptIntent, validatePromptSafety } from "../utils/enterpriseLogic";

interface AiTutorViewProps {
  language: AppLanguage;
  targetExam: ExamCategory;
  isOnline: boolean;
  threads: TutorThread[];
  activeThreadId: string | null;
  contextMemoryEnabled?: boolean;
  offlineQueueEnabled?: boolean;
  prefillPrompt?: string | null;
  onConsumePrefill?: () => void;
  onToggleContextMemory?: () => void;
  onQueueOfflinePrompt?: (workflow: TutorWorkflowId, prompt: string) => void;
  onSelectThread: (id: string) => void;
  onCreateThread: (workflow: TutorWorkflowId, title?: string) => string;
  onAppendMessages: (threadId: string, newMsgs: TutorMessage[], titleHint?: string) => void;
  onDeleteThread: (id: string) => void;
  onAddFlashcards: (cards: FlashcardItem[]) => void;
  customPromptTemplates?: PromptLibraryTemplate[];
  onSaveCustomPromptTemplate?: (tpl: PromptLibraryTemplate) => void;
  onDeleteCustomPromptTemplate?: (id: string) => void;
}

const WORKFLOW_OPTIONS: Array<{
  id: TutorWorkflowId;
  label: string;
  placeholder: string;
  sample: string;
}> = [
  {
    id: "doubt_solver",
    label: "Doubt Solver",
    placeholder: "Ask a question, formula doubt, or MCQ confusion...",
    sample: "Explain the difference between CRR and SLR in RBI monetary policy with one numerical example.",
  },
  {
    id: "concept_explainer",
    label: "Concept Explainer",
    placeholder: "Enter a syllabus topic to break down...",
    sample: "Article 32 vs Article 226 writ jurisdiction",
  },
  {
    id: "quiz_generator",
    label: "Quiz Generator",
    placeholder: "Enter a topic & difficulty to generate 5 MCQs...",
    sample: "5 moderate UPSC Prelims MCQs on Money Bills and Finance Commission",
  },
  {
    id: "summarize_notes",
    label: "Summarize Notes",
    placeholder: "Paste study notes or a topic to condense...",
    sample: "73rd Constitutional Amendment, Gram Sabha, three-tier Panchayati Raj, State Finance Commission, and 11th Schedule",
  },
  {
    id: "study_planner",
    label: "Study Planner",
    placeholder: "Describe your exam, remaining weeks, and daily hours...",
    sample: "Build a 7-day revision schedule for UPSC Prelims Polity and Economy with 4 hours per day.",
  },
  {
    id: "flashcards",
    label: "Flashcards",
    placeholder: "Enter a topic to generate 4 study flashcards...",
    sample: "73rd Constitutional Amendment & Panchayati Raj",
  },
  {
    id: "translator",
    label: "EN ↔ HI Translator",
    placeholder: "Paste exam text to translate accurately between English and Hindi...",
    sample: "The Finance Commission recommends vertical and horizontal devolution of taxes between the Union and the States.",
  },
];

export function AiTutorView({
  language,
  targetExam,
  isOnline,
  threads,
  activeThreadId,
  contextMemoryEnabled = true,
  offlineQueueEnabled = true,
  prefillPrompt,
  onConsumePrefill,
  onToggleContextMemory,
  onQueueOfflinePrompt,
  onSelectThread,
  onCreateThread,
  onAppendMessages,
  onDeleteThread,
  onAddFlashcards,
  customPromptTemplates = [],
  onSaveCustomPromptTemplate,
  onDeleteCustomPromptTemplate,
}: AiTutorViewProps) {
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0] ?? null;
  const messages = activeThread?.messages ?? [];

  const [panelTab, setPanelTab] = useState<"chat" | "library">("chat");
  const [workflow, setWorkflow] = useState<TutorWorkflowId>(activeThread?.workflow ?? "doubt_solver");
  const [prompt, setPrompt] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastMeta, setLastMeta] = useState<{
    intent: string;
    templateVersion: string;
    latencyMs: number;
  } | null>(null);

  const allPromptTemplates = [...customPromptTemplates, ...PROMPT_LIBRARY_TEMPLATES];

  useEffect(() => {
    if (prefillPrompt) {
      setPrompt(prefillPrompt);
      setWorkflow("concept_explainer");
      onConsumePrefill?.();
    }
  }, [prefillPrompt, onConsumePrefill]);

  const currentMeta =
    WORKFLOW_OPTIONS.find((w) => w.id === workflow) ?? WORKFLOW_OPTIONS[0];

  const filteredThreads = threads.filter(
    (t) =>
      !chatSearch.trim() ||
      t.title.toLowerCase().includes(chatSearch.toLowerCase()) ||
      t.messages.some((m) => m.content.toLowerCase().includes(chatSearch.toLowerCase())),
  );

  const handleSend = async (customPrompt?: string) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text) return;

    const safety = validatePromptSafety(text);
    if (!safety.safe) {
      setError({ message: safety.reason || "Unsafe input blocked.", code: "UNSAFE_INPUT" });
      return;
    }

    if (!isOnline) {
      setError({
        message: "You are offline. Saved chats stay readable, or click 'Queue for Later' to save this prompt in your Sync Queue.",
      });
      return;
    }

    setError(null);
    setAddedNotice(null);
    setLoading(true);

    const threadId =
      activeThread?.id ?? onCreateThread(workflow, text.slice(0, 42));

    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      workflow,
      content: text,
      timestamp: Date.now(),
    };

    const lastAssistantWithId = [...messages]
      .reverse()
      .find((m) => m.role === "assistant" && m.workflow === workflow && m.interactionId);

    try {
      const localAiConfig = loadLocalAiConfig();
      if (hasUsableLocalAiConfig(localAiConfig)) {
        const localRes = await callLocalAiTutor({
          workflow,
          prompt: text,
          targetExam: targetExam === "All" ? "UPSC / SSC / Banking" : targetExam,
          language,
          config: localAiConfig,
        });
        setLastMeta({
          intent: `${localRes.provider}:${localRes.model}`,
          templateVersion: "local-key",
          latencyMs: localRes.latencyMs,
        });
        const aiMsg: TutorMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          workflow,
          content: localRes.text,
          timestamp: Date.now(),
          interactionId: localRes.id,
        };
        onAppendMessages(threadId, [userMsg, aiMsg], text.slice(0, 42));
        if (!customPrompt) setPrompt("");
        return;
      }

      const res = await fetch("/api/v1/ai/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflow,
          prompt: text,
          targetExam: targetExam === "All" ? "UPSC / SSC / Banking" : targetExam,
          language,
          previousInteractionId:
            contextMemoryEnabled && workflow === "doubt_solver"
              ? lastAssistantWithId?.interactionId
              : undefined,
        }),
      });
      const envelope = await res.json();
      const payload = envelope?.data ?? envelope;
      if (!res.ok) {
        setError({
          message: envelope?.message || payload?.error || `Request failed with HTTP ${res.status}`,
          code: payload?.code,
        });
        return;
      }

      if (payload?.intent && payload?.templateVersion) {
        setLastMeta({
          intent: String(payload.intent),
          templateVersion: String(payload.templateVersion),
          latencyMs: Number(payload.latencyMs) || 0,
        });
      }

      const aiMsg: TutorMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        workflow,
        content: String(payload.text || ""),
        timestamp: Date.now(),
        interactionId: payload.id,
      };
      onAppendMessages(threadId, [userMsg, aiMsg], text.slice(0, 42));
      if (!customPrompt) setPrompt("");
    } catch (err) {
      setError({
        message: err instanceof Error ? err.message : "Network error contacting AI Tutor.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExportChat = () => {
    if (!activeThread) return;
    const blob = new Blob([JSON.stringify(activeThread, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-tutor-${activeThread.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyMsg = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const tryExtractFlashcards = (raw: string): FlashcardItem[] => {
    try {
      const match =
        raw.match(/```json\s*([\s\S]*?)\s*```/) || raw.match(/(\[[\s\S]*\])/);
      if (!match) return [];
      const arr = JSON.parse(match[1]);
      if (!Array.isArray(arr)) return [];
      const examVal = targetExam === "All" ? "UPSC" : targetExam;
      return arr
        .filter((x) => x && typeof x.front === "string" && typeof x.back === "string")
        .map((x, idx) => ({
          id: `fc-ai-${Date.now()}-${idx}`,
          subject: "AI Generated",
          exam: examVal,
          front: x.front.trim(),
          back: x.back.trim(),
          mastery: "new" as const,
        }));
    } catch {
      return [];
    }
  };

  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");

  return (
    <div className="space-y-6">
      <PdfNotebookPanel language={language} />
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            AI Tutor & Study Mentor
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            7 study workflows—solve doubts, explain concepts, generate MCQs, summarize notes, build study plans, create flashcards, or translate EN ↔ HI. All conversations persist offline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#EAECEF] p-0.5 dark:bg-[#1F2937]" role="tablist" aria-label="AI Tutor view">
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === "chat"}
              onClick={() => setPanelTab("chat")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                panelTab === "chat"
                  ? "bg-white text-[#111827] shadow-xs dark:bg-[#111827] dark:text-[#F8FAFC]"
                  : "text-[#4B5563] dark:text-[#9CA3AF]"
              }`}
            >
              Chat
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === "library"}
              onClick={() => setPanelTab("library")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                panelTab === "library"
                  ? "bg-white text-[#111827] shadow-xs dark:bg-[#111827] dark:text-[#F8FAFC]"
                  : "text-[#4B5563] dark:text-[#9CA3AF]"
              }`}
            >
              Prompt Library ({allPromptTemplates.length})
            </button>
          </div>
          {panelTab === "chat" && (
            <button
              type="button"
              onClick={() => onCreateThread(workflow, "New study session")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
              New Chat
            </button>
          )}
          {panelTab === "chat" && activeThread && messages.length > 0 && (
            <button
              type="button"
              onClick={handleExportChat}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium text-[#4B5563] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Chat
            </button>
          )}
        </div>
      </div>

      {panelTab === "library" ? (
        <PromptLibraryPanel
          templates={allPromptTemplates}
          targetExam={targetExam}
          onUseTemplate={(nextWorkflow, injectedPrompt) => {
            setWorkflow(nextWorkflow);
            setPrompt(injectedPrompt);
            setError(null);
            setPanelTab("chat");
          }}
          onSaveCustomTemplate={(tpl) => onSaveCustomPromptTemplate?.(tpl)}
          onDeleteCustomTemplate={(id) => onDeleteCustomPromptTemplate?.(id)}
        />
      ) : (
      <>
      {/* Prompt Workflow Selector */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="AI Tutor workflows">
        {WORKFLOW_OPTIONS.map((opt) => {
          const active = workflow === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setWorkflow(opt.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? "bg-[#111827] text-white dark:bg-[#F8FAFC] dark:text-[#0B1120]"
                  : "border border-[#E2E6EC] bg-white text-[#4B5563] hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#9CA3AF]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Orchestration Context Strip (Part 20) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] bg-white px-4 py-2.5 text-xs dark:border-[#1F2937] dark:bg-[#111827]">
        <div className="flex flex-wrap items-center gap-3 text-[#4B5563] dark:text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1 font-medium text-[#111827] dark:text-[#F8FAFC]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
            Prompt Pipeline v2
          </span>
          <span>
            Intent:{" "}
            <span className="font-mono font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
              {detectPromptIntent(prompt, workflow)}
            </span>
          </span>
          {lastMeta && (
            <span className="font-mono tabular-nums">
              tpl v{lastMeta.templateVersion} · {lastMeta.latencyMs} ms
            </span>
          )}
        </div>
        {onToggleContextMemory && (
          <label className="inline-flex items-center gap-2 text-[#374151] cursor-pointer dark:text-[#D1D5DB]">
            <span>Context Memory</span>
            <input
              type="checkbox"
              checked={contextMemoryEnabled}
              onChange={onToggleContextMemory}
              className="h-3.5 w-3.5 accent-[#1D4ED8]"
            />
          </label>
        )}
      </div>

      {error && <ApiErrorBanner message={error.message} code={error.code} />}
      {addedNotice && (
        <div className="rounded-xl border border-[#6EE7B7] bg-[#ECFDF5] px-4 py-3 text-xs font-medium text-[#065F46] dark:border-[#065F46] dark:bg-[#064E3B]/30 dark:text-[#6EE7B7]">
          {addedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Conversation History Sidebar */}
        <aside className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-4 lg:col-span-3 h-fit dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
            <label htmlFor="chat-history-search" className="sr-only">Search conversations</label>
            <input
              id="chat-history-search"
              type="text"
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              placeholder="Search chats..."
              className="w-full rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] py-1.5 pl-8 pr-2.5 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>

          <ul className="space-y-1 max-h-[340px] overflow-y-auto">
            {filteredThreads.length === 0 ? (
              <li className="py-6 text-center text-[11px] text-[#9CA3AF]">
                No saved conversations
              </li>
            ) : (
              filteredThreads.map((t) => {
                const isCur = activeThread?.id === t.id;
                return (
                  <li
                    key={t.id}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs ${
                      isCur
                        ? "bg-[#EFF6FF] text-[#1D4ED8] font-medium dark:bg-[#1E3A8A]/35 dark:text-[#93C5FD]"
                        : "text-[#374151] hover:bg-[#F3F4F6] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectThread(t.id);
                        setWorkflow(t.workflow);
                      }}
                      className="min-w-0 flex-1 truncate text-left cursor-pointer"
                    >
                      {t.title}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete chat ${t.title}`}
                      onClick={() => onDeleteThread(t.id)}
                      className="shrink-0 text-[#9CA3AF] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </aside>

        {/* Active Conversation Panel */}
        <div className="space-y-4 lg:col-span-9">
          <div className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-5 min-h-[320px] max-h-[500px] overflow-y-auto dark:border-[#1F2937] dark:bg-[#111827]">
            {messages.length === 0 && !loading ? (
              <div className="py-12 text-center space-y-3">
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  Start a {currentMeta.label} session
                </p>
                <p className="mx-auto max-w-md text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Conversations stay saved locally for offline revision.
                </p>
                <button
                  type="button"
                  onClick={() => setPrompt(currentMeta.sample)}
                  className="rounded-lg border border-[#D1D5DB] px-3.5 py-2 text-xs font-medium text-[#1D4ED8] cursor-pointer hover:bg-[#EFF6FF] dark:border-[#374151] dark:text-[#60A5FA] dark:hover:bg-[#1E3A8A]/25"
                >
                  Load sample prompt
                </button>
              </div>
            ) : (
              messages.map((msg) => {
                const generatedCards =
                  msg.role === "assistant" && msg.workflow === "flashcards"
                    ? tryExtractFlashcards(msg.content)
                    : [];
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-[#1D4ED8] text-white dark:bg-[#2563EB]"
                          : "border border-[#E2E6EC] bg-[#F8FAFC] text-[#111827] dark:border-[#374151] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-4 text-[11px] opacity-80">
                        <span className="font-medium">
                          {msg.role === "user" ? "You" : "AI Tutor"} ·{" "}
                          {WORKFLOW_OPTIONS.find((w) => w.id === msg.workflow)?.label ?? msg.workflow}
                        </span>
                        {msg.role === "assistant" && (
                          <button
                            type="button"
                            aria-label="Copy response"
                            onClick={() => handleCopyMsg(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3 w-3" aria-hidden="true" />
                            )}
                            {copiedId === msg.id ? "Copied" : "Copy"}
                          </button>
                        )}
                      </div>

                      <div className="space-y-1.5 whitespace-pre-wrap">
                        {msg.role === "assistant" && msg.workflow !== "flashcards"
                          ? msg.content.split("\n").map((line, i) => {
                              const trimmed = line.trim();
                              if (!trimmed) return <div key={i} className="h-1" />;
                              const isHeading = /^#{1,4}\s+/.test(trimmed);
                              const isBullet = /^[-*•]\s+/.test(trimmed);
                              const cleanText = trimmed
                                .replace(/^#{1,4}\s+/, "")
                                .replace(/^[-*•]\s+/, "");
                              const parts = cleanText.split(/(\*\*[^*]+\*\*)/g);
                              const content = parts.map((part, pi) =>
                                part.startsWith("**") && part.endsWith("**") ? (
                                  <strong key={pi} className="font-semibold">
                                    {part.slice(2, -2)}
                                  </strong>
                                ) : (
                                  <span key={pi}>{part}</span>
                                ),
                              );
                              if (isHeading) {
                                return (
                                  <p key={i} className="pt-1 text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                                    {content}
                                  </p>
                                );
                              }
                              if (isBullet) {
                                return (
                                  <p key={i} className="pl-3">
                                    • {content}
                                  </p>
                                );
                              }
                              return <p key={i}>{content}</p>;
                            })
                          : msg.content}
                      </div>

                      {generatedCards.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onAddFlashcards(generatedCards);
                            setAddedNotice(`Added ${generatedCards.length} flashcards to your Flashcards deck.`);
                          }}
                          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#065F46]"
                        >
                          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Save {generatedCards.length} Cards to Deck
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Generating response...
              </div>
            )}
          </div>

          {/* Composer + Regenerate */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <label htmlFor="ai-tutor-input" className="sr-only">
              Prompt for AI Tutor
            </label>
            <input
              id="ai-tutor-input"
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={currentMeta.placeholder}
              className="flex-1 rounded-lg border border-[#D1D5DB] bg-white px-4 py-2.5 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC]"
            />
            {lastUserMessage && !loading && (
              <button
                type="button"
                onClick={() => void handleSend(lastUserMessage.content)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-xs font-medium text-[#374151] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#D1D5DB]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Regenerate
              </button>
            )}
            {!isOnline && offlineQueueEnabled && onQueueOfflinePrompt && prompt.trim() && (
              <button
                type="button"
                onClick={() => {
                  onQueueOfflinePrompt(workflow, prompt.trim());
                  setPrompt("");
                  setAddedNotice("Prompt queued in Offline Sync Queue (Profile & Vault → Offline Sync Queue).");
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-xs font-medium text-[#374151] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#374151] dark:bg-[#111827] dark:text-[#D1D5DB]"
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Queue for Later
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1E40AF] disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Send
            </button>
          </form>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
