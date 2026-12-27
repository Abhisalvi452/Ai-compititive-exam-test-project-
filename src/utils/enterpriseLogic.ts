import type {
  ClientErrorLog,
  FeatureFlags,
  SyncQueueItem,
  TutorMessage,
  TutorWorkflowId,
} from "../types/exam";

export const APP_RELEASE_INFO = {
  appVersion: "1.5.0",
  buildChannel: "Production",
  schemaVersion: 3,
  contentVersion: "2026.12",
  aiEngineVersion: "2.0.0",
  apiVersion: "v1",
} as const;

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  aiContextMemory: true,
  offlineQueueAi: true,
  smartReminders: true,
  compactReader: false,
  betaMentorInsights: true,
};

export type BackupSectionKey =
  | "attempts"
  | "bookmarks"
  | "packs"
  | "cms"
  | "tutor"
  | "preferences";

export interface BackupEnvelope {
  schemaVersion: number;
  exportedAt: string;
  integrityHash: string;
  encrypted?: boolean;
  data: Record<string, unknown>;
}

/** Deterministic FNV-1a checksum used for backup integrity verification (Part 16). */
export function computeObjectChecksum(obj: unknown): string {
  const payload = JSON.stringify(obj);
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export function buildBackupEnvelope(data: Record<string, unknown>): BackupEnvelope {
  return {
    schemaVersion: APP_RELEASE_INFO.schemaVersion,
    exportedAt: new Date().toISOString(),
    integrityHash: computeObjectChecksum(data),
    data,
  };
}

export interface VerifiedBackupResult {
  ok: boolean;
  integrityVerified: boolean;
  legacyFormat: boolean;
  schemaVersion: number;
  data: Record<string, unknown>;
  warning?: string;
  error?: string;
}

export function verifyBackupPayload(rawJson: string): VerifiedBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      integrityVerified: false,
      legacyFormat: false,
      schemaVersion: 0,
      data: {},
      error: "Invalid JSON syntax. Please choose a valid backup snapshot file.",
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      integrityVerified: false,
      legacyFormat: false,
      schemaVersion: 0,
      data: {},
      error: "Backup file format is unrecognized.",
    };
  }

  const obj = parsed as Record<string, unknown>;

  // Handle v3+ checksummed envelope
  if (obj.data && typeof obj.data === "object" && typeof obj.integrityHash === "string") {
    const dataObj = obj.data as Record<string, unknown>;
    const expected = computeObjectChecksum(dataObj);
    const verified = expected === obj.integrityHash;
    return {
      ok: true,
      integrityVerified: verified,
      legacyFormat: false,
      schemaVersion: Number(obj.schemaVersion) || APP_RELEASE_INFO.schemaVersion,
      data: dataObj,
      warning: verified
        ? undefined
        : "Checksum mismatch detected — this file may have been edited manually after export.",
    };
  }

  // Backward-compatible legacy v1/v2 flat backup object
  return {
    ok: true,
    integrityVerified: false,
    legacyFormat: true,
    schemaVersion: Number(obj.schemaVersion) || 1,
    data: obj,
    warning: "Legacy backup format detected (no integrity checksum). Migrating safely on restore.",
  };
}

export function pickBackupSections(
  data: Record<string, unknown>,
  sections: BackupSectionKey[],
): Record<string, unknown> {
  const allow = new Set(sections);
  const picked: Record<string, unknown> = {};

  if (allow.has("attempts")) {
    for (const k of ["attempts", "activityByDate", "goals"]) {
      if (k in data) picked[k] = data[k];
    }
  }
  if (allow.has("bookmarks")) {
    for (const k of ["bookmarks", "completedChapterIds", "revisionEntries", "readAffairIds", "savedAffairIds", "flashcards", "favoriteExamIds"]) {
      if (k in data) picked[k] = data[k];
    }
  }
  if (allow.has("packs")) {
    if ("savedPackIds" in data) picked.savedPackIds = data.savedPackIds;
  }
  if (allow.has("cms")) {
    for (const k of ["customQuestions", "customTests", "statusOverrides", "feedbackReports", "auditLogs"]) {
      if (k in data) picked[k] = data[k];
    }
  }
  if (allow.has("tutor")) {
    if ("tutorThreads" in data) picked.tutorThreads = data.tutorThreads;
  }
  if (allow.has("preferences")) {
    for (const k of ["language", "theme", "targetExam", "profile", "notifPrefs", "featureFlags", "pinnedQueries"]) {
      if (k in data) picked[k] = data[k];
    }
  }

  return picked;
}

export type PromptIntent =
  | "explain"
  | "solve"
  | "generate"
  | "translate"
  | "summarize"
  | "quiz"
  | "evaluate"
  | "plan"
  | "revise";

export function detectPromptIntent(prompt: string, workflow?: TutorWorkflowId): PromptIntent {
  const lower = prompt.toLowerCase();

  if (workflow === "translator" || /\b(translate|hindi|english to|अंग्रेजी|हिंदी)\b/.test(lower)) {
    return "translate";
  }
  if (workflow === "quiz_generator" || /\b(mcqs?|quiz(?:zes)?|practice questions?|test me)\b/.test(lower)) {
    return "quiz";
  }
  if (workflow === "flashcards" || /\b(flashcards?|cards for|generate)\b/.test(lower)) {
    return "generate";
  }
  if (workflow === "summarize_notes" || /\b(summarize|summary|tldr|condense|brief notes)\b/.test(lower)) {
    return "summarize";
  }
  if (workflow === "study_planner" || /\b(plan|schedule|timetable|roadmap|routine)\b/.test(lower)) {
    return "plan";
  }
  if (/\b(evaluate|grade|review my answer|score my)\b/.test(lower)) {
    return "evaluate";
  }
  if (/\b(revise|revision|recall|mnemonic)\b/.test(lower)) {
    return "revise";
  }
  if (workflow === "doubt_solver" || /\b(solve|calculate|derive|find the|answer)\b/.test(lower)) {
    return "solve";
  }
  return "explain";
}

const SECRET_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "Google API Key", regex: /AIza[0-9A-Za-z_-]{20,}/ },
  { label: "OpenAI / Bearer Key", regex: /\bsk-[0-9A-Za-z_-]{20,}\b/ },
  { label: "Bearer Token", regex: /\bBearer\s+[0-9A-Za-z._-]{24,}\b/i },
  { label: "Private Key Block", regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
];

export function validatePromptSafety(prompt: string): {
  safe: boolean;
  reason?: string;
} {
  for (const rule of SECRET_PATTERNS) {
    if (rule.regex.test(prompt)) {
      return {
        safe: false,
        reason: `Blocked for your security: input appears to contain a ${rule.label}. Never paste API keys or tokens into prompts.`,
      };
    }
  }
  return { safe: true };
}

/** Trim older messages while keeping the newest items within a rough character budget (Part 20). */
export function trimContextWindow(
  messages: TutorMessage[],
  maxChars = 4000,
): { kept: TutorMessage[]; trimmedCount: number } {
  let total = 0;
  const kept: TutorMessage[] = [];
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const len = messages[i].content.length;
    if (kept.length > 0 && total + len > maxChars) break;
    kept.unshift(messages[i]);
    total += len;
  }
  return { kept, trimmedCount: Math.max(0, messages.length - kept.length) };
}

export function createSyncQueueItem(params: {
  entity: SyncQueueItem["entity"];
  action: SyncQueueItem["action"];
  label: string;
  payload?: string;
  workflow?: TutorWorkflowId;
}): SyncQueueItem {
  return {
    id: `sq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    entity: params.entity,
    action: params.action,
    label: params.label.slice(0, 90),
    payload: params.payload,
    workflow: params.workflow,
    createdAt: Date.now(),
    retryCount: 0,
    status: "pending",
  };
}

export function markQueueItemsSynced(queue: SyncQueueItem[], ids: string[]): SyncQueueItem[] {
  const idSet = new Set(ids);
  return queue.map((item) =>
    idSet.has(item.id) ? { ...item, status: "synced" as const } : item,
  );
}

export function appendClientErrorLog(
  logs: ClientErrorLog[],
  entry: Omit<ClientErrorLog, "id" | "timestamp" | "appVersion">,
): ClientErrorLog[] {
  const safeMsg = entry.message.replace(/AIza[0-9A-Za-z_-]{16,}|sk-[0-9A-Za-z_-]{16,}/g, "[REDACTED]");
  return [
    {
      id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      message: safeMsg.slice(0, 280),
      source: entry.source,
      timestamp: Date.now(),
      appVersion: APP_RELEASE_INFO.appVersion,
    },
    ...logs,
  ].slice(0, 25);
}

export function computeMaintenanceSummary(params: {
  syncQueue: SyncQueueItem[];
  errorLogs: ClientErrorLog[];
  completedChapterIds: string[];
  revisionChapterIds: string[];
}): { staleSyncedCount: number; orphanedRevisionIds: string[]; oldErrorCount: number } {
  const chapterSet = new Set(params.completedChapterIds);
  const staleSyncedCount = params.syncQueue.filter((q) => q.status === "synced").length;
  const orphanedRevisionIds = params.revisionChapterIds.filter((id) => !chapterSet.has(id));
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const oldErrorCount = params.errorLogs.filter((e) => e.timestamp < cutoff).length;
  return { staleSyncedCount, orphanedRevisionIds, oldErrorCount };
}
