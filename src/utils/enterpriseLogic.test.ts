import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  appendClientErrorLog,
  buildBackupEnvelope,
  computeMaintenanceSummary,
  computeObjectChecksum,
  createSyncQueueItem,
  detectPromptIntent,
  markQueueItemsSynced,
  pickBackupSections,
  trimContextWindow,
  validatePromptSafety,
  verifyBackupPayload,
} from "./enterpriseLogic";
import type { TutorMessage } from "../types/exam";

describe("enterpriseLogic — Part 16 Backup & Integrity", () => {
  it("creates deterministic FNV-1a checksums and verifies v3 backup envelopes", () => {
    const data = { attempts: [{ id: "a1" }], language: "en" };
    const env = buildBackupEnvelope(data);
    assert.equal(env.integrityHash, computeObjectChecksum(data));

    const verified = verifyBackupPayload(JSON.stringify(env));
    assert.equal(verified.ok, true);
    assert.equal(verified.integrityVerified, true);
    assert.equal(verified.legacyFormat, false);
    assert.equal(verified.warning, undefined);
  });

  it("warns when a v3 backup envelope has a tampered checksum", () => {
    const env = buildBackupEnvelope({ language: "en" });
    const tampered = { ...env, data: { language: "hi" } };
    const verified = verifyBackupPayload(JSON.stringify(tampered));
    assert.equal(verified.ok, true);
    assert.equal(verified.integrityVerified, false);
    assert.match(verified.warning ?? "", /Checksum mismatch/i);
  });

  it("migrates legacy flat backup objects and rejects malformed JSON", () => {
    const legacy = verifyBackupPayload(JSON.stringify({ schemaVersion: 1, attempts: [] }));
    assert.equal(legacy.ok, true);
    assert.equal(legacy.legacyFormat, true);
    assert.match(legacy.warning ?? "", /Legacy backup/i);

    const bad = verifyBackupPayload("{not-valid-json");
    assert.equal(bad.ok, false);
    assert.ok(bad.error);
  });

  it("isolates selected modules during partial restore", () => {
    const full = {
      attempts: [1],
      goals: [2],
      bookmarks: [3],
      savedPackIds: ["pack-1"],
      customQuestions: [{ id: "q1" }],
      tutorThreads: [{ id: "t1" }],
      language: "hi",
      featureFlags: { compactReader: true },
    };
    const picked = pickBackupSections(full, ["attempts", "packs"]);
    assert.deepEqual(picked, {
      attempts: [1],
      goals: [2],
      savedPackIds: ["pack-1"],
    });
  });
});

describe("enterpriseLogic — Part 20 AI Orchestration & Safety", () => {
  it("classifies prompt intent across exam workflows", () => {
    assert.equal(detectPromptIntent("Translate this paragraph into Hindi"), "translate");
    assert.equal(detectPromptIntent("Give me 5 practice MCQs on Polity"), "quiz");
    assert.equal(detectPromptIntent("Build a 7-day timetable for SSC"), "plan");
    assert.equal(detectPromptIntent("Summarize Article 32 notes"), "summarize");
    assert.equal(detectPromptIntent("Evaluate my mains answer on federalism"), "evaluate");
    assert.equal(detectPromptIntent("Solve 2x + 3 = 11", "doubt_solver"), "solve");
    assert.equal(detectPromptIntent("Fundamental duties", "concept_explainer"), "explain");
  });

  it("blocks prompts containing API keys or bearer tokens and allows clean prompts", () => {
    assert.equal(validatePromptSafety("Explain CRR vs SLR in RBI policy").safe, true);
    assert.equal(validatePromptSafety("My key is AIzaSyDummyKeyForSafetyCheck123456").safe, false);
    assert.equal(validatePromptSafety("Use sk-abcdefghijklmnopqrstuvwx1234").safe, false);
    assert.equal(
      validatePromptSafety("Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc").safe,
      false,
    );
  });

  it("trims older context window messages while retaining the latest turn", () => {
    const msgs: TutorMessage[] = [
      { id: "1", role: "user", workflow: "doubt_solver", content: "a".repeat(2500), timestamp: 1 },
      { id: "2", role: "assistant", workflow: "doubt_solver", content: "b".repeat(2000), timestamp: 2 },
      { id: "3", role: "user", workflow: "doubt_solver", content: "c".repeat(1200), timestamp: 3 },
    ];
    const { kept, trimmedCount } = trimContextWindow(msgs, 3500);
    assert.equal(trimmedCount, 1);
    assert.deepEqual(kept.map((m) => m.id), ["2", "3"]);
  });
});

describe("enterpriseLogic — Part 19 Sync Queue, Error Logs & Maintenance", () => {
  it("creates pending sync queue items and marks targeted IDs synced", () => {
    const item = createSyncQueueItem({
      entity: "ai_prompt",
      action: "create",
      label: "Explain Monetary Policy Committee",
      workflow: "doubt_solver",
    });
    assert.equal(item.status, "pending");
    const updated = markQueueItemsSynced([item], [item.id]);
    assert.equal(updated[0].status, "synced");
  });

  it("redacts API keys in client error logs and computes maintenance summary", () => {
    const logs = appendClientErrorLog([], {
      message: "Request failed with AIzaSyDummyKeyForSafetyCheck123456",
      source: "window.error",
    });
    assert.equal(logs[0].message.includes("AIza"), false);
    assert.match(logs[0].message, /\[REDACTED\]/);

    const oldLog = { ...logs[0], id: "old", timestamp: Date.now() - 10 * 24 * 60 * 60 * 1000 };
    const syncedItem = {
      ...createSyncQueueItem({ entity: "bookmark", action: "create", label: "Note" }),
      status: "synced" as const,
    };
    const summary = computeMaintenanceSummary({
      syncQueue: [syncedItem],
      errorLogs: [oldLog, logs[0]],
      completedChapterIds: ["ch-1"],
      revisionChapterIds: ["ch-1", "ch-orphan"],
    });
    assert.equal(summary.staleSyncedCount, 1);
    assert.deepEqual(summary.orphanedRevisionIds, ["ch-orphan"]);
    assert.equal(summary.oldErrorCount, 1);
  });
});
