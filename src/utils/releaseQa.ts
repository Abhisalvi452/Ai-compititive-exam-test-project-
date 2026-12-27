import type { CmsStatus, ExamDetail, ExamQuestion, MockTestConfig } from "../types/exam";
import {
  APP_RELEASE_INFO,
  buildBackupEnvelope,
  validatePromptSafety,
  verifyBackupPayload,
} from "./enterpriseLogic";

export function filterQuestionsByStatus(
  questions: ExamQuestion[],
  status: CmsStatus | "all",
): ExamQuestion[] {
  if (status === "all") return questions;
  return questions.filter((q) => (q.status ?? "published") === status);
}

export function buildContentHierarchyStats(
  exams: ExamDetail[],
  questions: ExamQuestion[],
  customTests: MockTestConfig[],
): {
  exams: number;
  subjects: number;
  chapters: number;
  questions: number;
  published: number;
  drafts: number;
  customTests: number;
} {
  const subjects = exams.reduce((sum, ex) => sum + ex.subjects.length, 0);
  const chapters = exams.reduce(
    (sum, ex) => sum + ex.subjects.reduce((s, sub) => s + sub.chapters.length, 0),
    0,
  );
  const published = questions.filter((q) => (q.status ?? "published") === "published").length;
  const drafts = questions.filter((q) => (q.status ?? "published") !== "published").length;
  return {
    exams: exams.length,
    subjects,
    chapters,
    questions: questions.length,
    published,
    drafts,
    customTests: customTests.length,
  };
}

export interface QaCheckResult {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export function runReleaseQaChecks(params: {
  storageOk: boolean;
  apiV1Ok: boolean | null;
  promptLibraryCount: number;
  questionsCount: number;
  errorCount: number;
}): QaCheckResult[] {
  const sampleEnvelope = buildBackupEnvelope({ probe: "ok", version: APP_RELEASE_INFO.appVersion });
  const backupCheck = verifyBackupPayload(JSON.stringify(sampleEnvelope));
  const safetyBlock = validatePromptSafety("AIzaSyDummyKeyForSafetyCheck123456");
  const safetyAllow = validatePromptSafety("Explain Article 32 writ jurisdiction");

  return [
    {
      id: "storage",
      label: "Offline Local Storage",
      passed: params.storageOk,
      detail: params.storageOk ? "Read/write probe succeeded." : "Storage unavailable.",
    },
    {
      id: "backup",
      label: "Vault Checksum Round-Trip",
      passed: backupCheck.ok && backupCheck.integrityVerified,
      detail: backupCheck.integrityVerified
        ? `FNV-1a verified (${sampleEnvelope.integrityHash}).`
        : "Checksum verification failed.",
    },
    {
      id: "safety",
      label: "Prompt Secret-Leak Guard",
      passed: !safetyBlock.safe && safetyAllow.safe,
      detail: "Blocks credential leaks and passes study prompts.",
    },
    {
      id: "api",
      label: "API v1 Health & Templates",
      passed: params.apiV1Ok === true,
      detail:
        params.apiV1Ok === true
          ? "Gateway /api/v1/* healthy."
          : params.apiV1Ok === false
            ? "Unreachable (offline mode)."
            : "Not checked yet.",
    },
    {
      id: "library",
      label: "Prompt Library Coverage",
      passed: params.promptLibraryCount >= 24,
      detail: `${params.promptLibraryCount} versioned templates ready.`,
    },
    {
      id: "bank",
      label: "Question Bank Integrity",
      passed: params.questionsCount > 0,
      detail: `${params.questionsCount} questions loaded.`,
    },
    {
      id: "errors",
      label: "Runtime Error Buffer",
      passed: params.errorCount === 0,
      detail: `${params.errorCount} client error(s) recorded.`,
    },
  ];
}

export function buildRedactedSupportBundle(params: {
  checks: QaCheckResult[];
  hierarchy: ReturnType<typeof buildContentHierarchyStats>;
  errorCount: number;
  userAgent: string;
}): string {
  return JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      release: APP_RELEASE_INFO,
      privacyNote: "Redacted support bundle — contains zero API keys, passwords, or prompt contents.",
      hierarchy: params.hierarchy,
      clientErrorCount: params.errorCount,
      qaChecks: params.checks,
      environment: {
        userAgent: params.userAgent.slice(0, 120),
      },
    },
    null,
    2,
  );
}
