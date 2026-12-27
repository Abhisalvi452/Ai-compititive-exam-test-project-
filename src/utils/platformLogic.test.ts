import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHeatmapCells,
  buildPersonalMentorMessage,
  buildRevisionSchedule,
  calculateXpAndLevel,
  computePackChecksum,
  computeReadinessForecast,
  computeStudyStreak,
  exportAttemptsToCsv,
  exportQuestionsToCsv,
  formatStorageBytes,
  generateSmartReminders,
  parseBulkQuestionsJson,
  searchKnowledgeBase,
  shuffleIdsWithSeed,
} from "./platformLogic";
import type { ExamDetail, ExamQuestion, StudyPack, TestAttemptSummary } from "../types/exam";

const sampleAttempt: TestAttemptSummary = {
  attemptId: "a1",
  testId: "t1",
  testTitle: "UPSC Polity Sprint",
  exam: "UPSC",
  mode: "exam",
  submittedAt: Date.now(),
  timeTakenSeconds: 180,
  totalQuestions: 5,
  attempted: 5,
  correct: 4,
  wrong: 1,
  unanswered: 0,
  markedCount: 0,
  score: 7.34,
  maxMarks: 10,
  percentage: 73.4,
  accuracyPercent: 80,
  attemptRatePercent: 100,
  passed: true,
  negativeDeduction: 0.66,
  subjectBreakdown: [],
  responses: {},
};

test("calculateXpAndLevel totals attempt, pack, card, and affair XP accurately", () => {
  const res = calculateXpAndLevel({
    attempts: [sampleAttempt], // 50 + 4*12 + 25 = 123
    savedPacksCount: 2, // 40
    masteredCardsCount: 3, // 45
    readAffairsCount: 2, // 20
  });
  assert.equal(res.totalXp, 228);
  assert.equal(res.level, 2);
  assert.equal(res.xpInCurrentLevel, 28);
  assert.equal(res.levelTitle, "Consistent Reader");
});

test("computeStudyStreak counts consecutive active days including yesterday grace", () => {
  assert.equal(computeStudyStreak(["2026-12-24", "2026-12-25", "2026-12-26"], "2026-12-26"), 3);
  assert.equal(computeStudyStreak(["2026-12-24", "2026-12-25"], "2026-12-26"), 2);
  assert.equal(computeStudyStreak(["2026-12-20"], "2026-12-26"), 0);
});

test("buildHeatmapCells creates exact day matrix with intensity tiers", () => {
  const cells = buildHeatmapCells(
    { "2026-12-26": 6, "2026-12-25": 3, "2026-12-24": 1 },
    "2026-12-26",
    5,
  );
  assert.equal(cells.length, 5);
  assert.equal(cells[4].level, 3);
  assert.equal(cells[3].level, 2);
  assert.equal(cells[2].level, 1);
  assert.equal(cells[1].level, 0);
});

test("parseBulkQuestionsJson validates good and malformed question entries", () => {
  const raw = JSON.stringify([
    {
      exam: "SSC",
      subject: "Polity",
      stem: "Who appoints the Attorney General of India?",
      options: ["Prime Minister", "President of India", "Chief Justice", "Speaker"],
      correctIndex: 1,
      explanation: "Article 76 empowers the President to appoint the Attorney General.",
    },
    {
      stem: "Short?",
      options: ["Only one"],
      correctIndex: 3,
    },
  ]);

  const parsed = parseBulkQuestionsJson(raw);
  assert.equal(parsed.valid.length, 1);
  assert.equal(parsed.valid[0].exam, "SSC");
  assert.equal(parsed.errors.length, 1);
});

test("exportQuestionsToCsv escapes commas and quotes cleanly", () => {
  const qs: ExamQuestion[] = [
    {
      id: "q-csv",
      exam: "UPSC",
      subject: "Economy",
      topic: "RBI",
      difficulty: "Moderate",
      marks: 2,
      negativeMarks: 0.66,
      status: "published",
      stem: { en: 'What is "Repo Rate", in India?', hi: "" },
      options: { en: ["Policy rate", "Tax rate"], hi: [] },
      correctIndex: 0,
      explanation: { en: "Lending rate by RBI", hi: "" },
    },
  ];
  const csv = exportQuestionsToCsv(qs);
  assert.ok(csv.includes('""Repo Rate""'));
  assert.ok(csv.includes("Policy rate | Tax rate"));
});

test("searchKnowledgeBase searches across tests, notes, affairs, flashcards, and questions", () => {
  const hits = searchKnowledgeBase("narmada", {
    tests: [],
    questions: [
      {
        id: "q1",
        exam: "UPSC",
        subject: "Geography",
        topic: "Rivers",
        difficulty: "Easy",
        marks: 2,
        negativeMarks: 0.66,
        stem: { en: "Which river flows west? Narmada.", hi: "" },
        options: { en: ["Narmada", "Ganga"], hi: [] },
        correctIndex: 0,
        explanation: { en: "Rift valley", hi: "" },
      },
    ],
    packs: [],
    affairs: [],
    flashcards: [],
  });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].kind, "Question");
});

test("buildRevisionSchedule generates exact 1, 3, 7, and 30 day spaced revision dates", () => {
  const entries = buildRevisionSchedule("ch-1", "Fundamental Rights", "Polity", "2026-12-26");
  assert.equal(entries.length, 4);
  assert.deepEqual(
    entries.map((e) => e.dueDateKey),
    ["2026-12-27", "2026-12-29", "2027-01-02", "2027-01-25"],
  );
  assert.ok(entries.every((e) => !e.completed));
});

test("formatStorageBytes formats bytes, KB, and MB cleanly", () => {
  assert.equal(formatStorageBytes(512), "512 B");
  assert.equal(formatStorageBytes(2048), "2.0 KB");
  assert.equal(formatStorageBytes(2 * 1024 * 1024), "2.00 MB");
});

test("searchKnowledgeBase finds Exam and Chapter entries", () => {
  const sampleExams: ExamDetail[] = [
    {
      id: "UPSC",
      name: "UPSC Civil Services",
      shortName: "UPSC CSE",
      category: "Civil Services",
      eligibility: "Graduate",
      ageLimit: "21-32",
      selectionProcess: ["Prelims", "Mains"],
      languages: "EN/HI",
      description: "Premier civil services exam",
      subjects: [
        {
          id: "s1",
          name: "Polity",
          chapters: [
            {
              id: "ch1",
              title: "Panchayati Raj Amendments",
              estimatedMinutes: 30,
              difficulty: "Moderate",
              linkedPackId: "p1",
            },
          ],
        },
      ],
    },
  ];
  const hits = searchKnowledgeBase("panchayati", {
    exams: sampleExams,
    tests: [],
    questions: [],
    packs: [],
    affairs: [],
    flashcards: [],
  });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].kind, "Chapter");
  assert.equal(hits[0].targetView, "journey");
});

test("computePackChecksum is deterministic and changes with pack version", () => {
  const basePack: StudyPack = {
    id: "p1",
    title: "Polity Notes",
    exam: "UPSC",
    subject: "Polity",
    version: "v1.0",
    sizeMb: 2.1,
    pagesOrItems: "12 sheets",
    updatedDate: "2026-12-26",
    summary: "Summary",
    chapters: ["Fundamental Rights"],
    notes: [{ title: "Art 14", keyPoints: ["Equality before law"] }],
  };
  const h1 = computePackChecksum(basePack);
  const h2 = computePackChecksum(basePack);
  const h3 = computePackChecksum({ ...basePack, version: "v1.1" });
  assert.equal(h1, h2);
  assert.ok(h1.startsWith("fnv-"));
  assert.notEqual(h1, h3);
});

test("shuffleIdsWithSeed deterministically shuffles without losing elements", () => {
  const ids = ["q1", "q2", "q3", "q4", "q5"];
  const s1 = shuffleIdsWithSeed(ids, 42);
  const s2 = shuffleIdsWithSeed(ids, 42);
  assert.deepEqual(s1, s2);
  assert.deepEqual([...s1].sort(), [...ids].sort());
});

test("exportAttemptsToCsv emits header row and properly escaped attempt data", () => {
  const csv = exportAttemptsToCsv([sampleAttempt]);
  const lines = csv.split("\n");
  assert.equal(lines.length, 2);
  assert.ok(lines[0].includes("attemptId,testTitle,exam"));
  assert.ok(lines[1].includes("UPSC Polity Sprint"));
});

test("generateSmartReminders creates targeted reminders for due revisions and weak subjects", () => {
  const reminders = generateSmartReminders({
    todayKey: "2026-12-26",
    dueRevisionsCount: 2,
    unreadAffairsCount: 3,
    pendingCardsCount: 4,
    weakestSubject: "Economy",
    streakDays: 5,
  });
  assert.equal(reminders.length, 5);
  assert.ok(reminders.some((r) => r.title.includes("Economy")));
  assert.ok(reminders.some((r) => r.title.includes("5-day study streak")));
});

test("buildPersonalMentorMessage and computeReadinessForecast produce actionable guidance", () => {
  const mentor = buildPersonalMentorMessage({
    studentName: "Aarav",
    streakDays: 4,
    avgAccuracy: 72,
    weakestSubject: "History",
    dueRevisionsCount: 0,
    dailyGoal: 20,
    todayCount: 10,
  });
  assert.ok(mentor.headline.includes("Aarav"));
  assert.ok(mentor.body.includes("History"));

  const forecast = computeReadinessForecast({
    syllabusPercent: 80,
    avgAccuracy: 82,
    streakDays: 7,
    attemptsCount: 5,
  });
  assert.ok(forecast.score >= 78);
  assert.equal(forecast.label, "Exam-Ready Pace");
});
