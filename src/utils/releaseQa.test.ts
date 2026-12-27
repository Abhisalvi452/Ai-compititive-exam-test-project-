import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { QUESTION_BANK } from "../data/seedExams";
import { EXAMS_CATALOG } from "../data/examsCatalog";
import {
  buildContentHierarchyStats,
  buildRedactedSupportBundle,
  filterQuestionsByStatus,
  runReleaseQaChecks,
} from "./releaseQa";

describe("releaseQa — Parts 26-30 CMS, QA Certification & Support Bundle", () => {
  it("filters question bank by CMS workflow status", () => {
    const sample = [
      { ...QUESTION_BANK[0], id: "q-pub", status: "published" as const },
      { ...QUESTION_BANK[0], id: "q-dft", status: "draft" as const },
    ];
    assert.equal(filterQuestionsByStatus(sample, "all").length, 2);
    assert.deepEqual(
      filterQuestionsByStatus(sample, "draft").map((q) => q.id),
      ["q-dft"],
    );
  });

  it("computes real content hierarchy counts across exams, subjects, chapters, and questions", () => {
    const stats = buildContentHierarchyStats(EXAMS_CATALOG, QUESTION_BANK, []);
    assert.equal(stats.exams, EXAMS_CATALOG.length);
    assert.ok(stats.subjects > 0);
    assert.ok(stats.chapters > 0);
    assert.equal(stats.questions, QUESTION_BANK.length);
  });

  it("runs deterministic release QA certification checks and exports redacted bundle", () => {
    const checks = runReleaseQaChecks({
      storageOk: true,
      apiV1Ok: true,
      promptLibraryCount: 27,
      questionsCount: QUESTION_BANK.length,
      errorCount: 0,
    });
    assert.equal(checks.every((c) => c.passed), true);

    const bundle = buildRedactedSupportBundle({
      checks,
      hierarchy: buildContentHierarchyStats(EXAMS_CATALOG, QUESTION_BANK, []),
      errorCount: 0,
      userAgent: "TestAgent/1.0",
    });
    const parsed = JSON.parse(bundle);
    assert.equal(parsed.release.appVersion, "1.5.0");
    assert.match(parsed.privacyNote, /zero API keys/i);
    assert.equal(parsed.qaChecks.length, checks.length);
  });
});
