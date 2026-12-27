import type {
  CurrentAffairItem,
  ExamDetail,
  ExamQuestion,
  FlashcardItem,
  MockTestConfig,
  RevisionEntry,
  StudyPack,
  TestAttemptSummary,
} from "../types/exam";

export interface XpLevelSummary {
  totalXp: number;
  level: number;
  levelTitle: string;
  xpInCurrentLevel: number;
  xpNeededForNext: number;
  progressPercent: number;
}

const LEVEL_TITLES = [
  "Foundation Aspirant",
  "Consistent Reader",
  "Mock Strategist",
  "Prelims Contender",
  "Mains Analyst",
  "Rank Fellow",
];

export function calculateXpAndLevel(params: {
  attempts: TestAttemptSummary[];
  savedPacksCount: number;
  masteredCardsCount: number;
  readAffairsCount: number;
}): XpLevelSummary {
  const attemptXp = params.attempts.reduce(
    (sum, a) => sum + 50 + a.correct * 12 + (a.passed ? 25 : 0),
    0,
  );
  const packXp = params.savedPacksCount * 20;
  const cardXp = params.masteredCardsCount * 15;
  const affairXp = params.readAffairsCount * 10;

  const totalXp = attemptXp + packXp + cardXp + affairXp;
  const xpPerLevel = 200;
  const level = Math.floor(totalXp / xpPerLevel) + 1;
  const xpInCurrentLevel = totalXp % xpPerLevel;
  const titleIndex = Math.min(LEVEL_TITLES.length - 1, level - 1);

  return {
    totalXp,
    level,
    levelTitle: LEVEL_TITLES[titleIndex],
    xpInCurrentLevel,
    xpNeededForNext: xpPerLevel,
    progressPercent: Math.round((xpInCurrentLevel / xpPerLevel) * 100),
  };
}

export function getIsoDateKey(timestamp = Date.now()): string {
  const d = new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function computeStudyStreak(activeDateKeys: string[], todayKey: string): number {
  const dateSet = new Set(activeDateKeys);
  let streak = 0;
  const cursor = new Date(`${todayKey}T12:00:00Z`);

  // If user hasn't studied yet today, allow streak counting from yesterday
  if (!dateSet.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (!dateSet.has(key)) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export interface HeatmapCell {
  dateKey: string;
  count: number;
  level: 0 | 1 | 2 | 3;
}

export function buildHeatmapCells(
  activityByDate: Record<string, number>,
  todayKey: string,
  days = 56,
): HeatmapCell[] {
  const cells: HeatmapCell[] = [];
  const start = new Date(`${todayKey}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - (days - 1));

  for (let i = 0; i < days; i += 1) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const count = activityByDate[key] ?? 0;
    const level: 0 | 1 | 2 | 3 =
      count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : 3;
    cells.push({ dateKey: key, count, level });
  }
  return cells;
}

export function parseBulkQuestionsJson(
  rawJson: string,
): { valid: ExamQuestion[]; errors: string[] } {
  const errors: string[] = [];
  const valid: ExamQuestion[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      valid: [],
      errors: [err instanceof Error ? `Invalid JSON: ${err.message}` : "Invalid JSON syntax."],
    };
  }

  if (!Array.isArray(parsed)) {
    return { valid: [], errors: ["JSON root must be an array of question objects."] };
  }

  const validExams = new Set(["UPSC", "SSC", "Banking", "Railways", "State PSC", "CUET"]);

  parsed.forEach((entry, idx) => {
    const rowLabel = `Item #${idx + 1}`;
    if (!entry || typeof entry !== "object") {
      errors.push(`${rowLabel}: expected an object.`);
      return;
    }
    const obj = entry as Record<string, unknown>;
    const stemEn =
      typeof obj.stem === "string"
        ? obj.stem.trim()
        : obj.stem && typeof obj.stem === "object" && typeof (obj.stem as Record<string, unknown>).en === "string"
          ? String((obj.stem as Record<string, unknown>).en).trim()
          : "";
    const optionsEn = Array.isArray(obj.options)
      ? obj.options.map((o) => String(o).trim()).filter(Boolean)
      : obj.options &&
          typeof obj.options === "object" &&
          Array.isArray((obj.options as Record<string, unknown>).en)
        ? ((obj.options as Record<string, unknown>).en as unknown[])
            .map((o) => String(o).trim())
            .filter(Boolean)
        : [];
    const correctIndex = Number(obj.correctIndex);

    if (stemEn.length < 8) {
      errors.push(`${rowLabel}: stem must be at least 8 characters.`);
      return;
    }
    if (optionsEn.length < 2) {
      errors.push(`${rowLabel}: provide at least 2 options.`);
      return;
    }
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= optionsEn.length) {
      errors.push(`${rowLabel}: correctIndex must be between 0 and ${optionsEn.length - 1}.`);
      return;
    }

    const examRaw = typeof obj.exam === "string" ? obj.exam.trim() : "UPSC";
    const exam = (validExams.has(examRaw) ? examRaw : "UPSC") as ExamQuestion["exam"];
    const expEn =
      typeof obj.explanation === "string"
        ? obj.explanation.trim()
        : obj.explanation &&
            typeof obj.explanation === "object" &&
            typeof (obj.explanation as Record<string, unknown>).en === "string"
          ? String((obj.explanation as Record<string, unknown>).en).trim()
          : "Explanation pending editorial review.";

    valid.push({
      id:
        typeof obj.id === "string" && obj.id.trim()
          ? obj.id.trim()
          : `cms-imp-${Date.now()}-${idx}`,
      exam,
      subject: typeof obj.subject === "string" && obj.subject.trim() ? obj.subject.trim() : "General Studies",
      topic: typeof obj.topic === "string" && obj.topic.trim() ? obj.topic.trim() : "Imported",
      difficulty:
        obj.difficulty === "Easy" || obj.difficulty === "Hard" ? obj.difficulty : "Moderate",
      marks: Number.isFinite(Number(obj.marks)) && Number(obj.marks) > 0 ? Number(obj.marks) : 2,
      negativeMarks:
        Number.isFinite(Number(obj.negativeMarks)) && Number(obj.negativeMarks) >= 0
          ? Number(obj.negativeMarks)
          : 0.5,
      status:
        obj.status === "published" || obj.status === "approved" || obj.status === "review"
          ? obj.status
          : "draft",
      stem: { en: stemEn, hi: stemEn },
      options: { en: optionsEn, hi: optionsEn },
      correctIndex,
      explanation: { en: expEn, hi: expEn },
    });
  });

  return { valid, errors };
}

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportQuestionsToCsv(questions: ExamQuestion[]): string {
  const headers = [
    "id",
    "exam",
    "subject",
    "topic",
    "difficulty",
    "marks",
    "negativeMarks",
    "status",
    "stem_en",
    "options_en",
    "correctIndex",
    "explanation_en",
  ];
  const rows = questions.map((q) =>
    [
      q.id,
      q.exam,
      q.subject,
      q.topic,
      q.difficulty,
      q.marks,
      q.negativeMarks,
      q.status ?? "published",
      q.stem.en,
      q.options.en.join(" | "),
      q.correctIndex,
      q.explanation.en,
    ]
      .map(escapeCsvCell)
      .join(","),
  );
  return [headers.join(","), ...rows].join("\n");
}

export interface UniversalSearchResult {
  id: string;
  refId?: string;
  exam?: string;
  kind: "Exam" | "Chapter" | "Test" | "Question" | "Study Note" | "Current Affair" | "Flashcard";
  title: string;
  subtitle: string;
  targetView: "exams" | "journey" | "tests" | "packs" | "affairs" | "flashcards" | "cms";
}

export function searchKnowledgeBase(
  query: string,
  sources: {
    exams?: ExamDetail[];
    tests: MockTestConfig[];
    questions: ExamQuestion[];
    packs: StudyPack[];
    affairs: CurrentAffairItem[];
    flashcards: FlashcardItem[];
  },
): UniversalSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: UniversalSearchResult[] = [];

  if (sources.exams) {
    for (const ex of sources.exams) {
      if (
        ex.name.toLowerCase().includes(q) ||
        ex.shortName.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q) ||
        ex.description.toLowerCase().includes(q)
      ) {
        results.push({
          id: `ex-${ex.id}`,
          refId: ex.id,
          exam: ex.id,
          kind: "Exam",
          title: ex.name,
          subtitle: `${ex.category} · ${ex.eligibility}`,
          targetView: "exams",
        });
      }
      for (const sub of ex.subjects) {
        for (const ch of sub.chapters) {
          if (
            ch.title.toLowerCase().includes(q) ||
            sub.name.toLowerCase().includes(q)
          ) {
            results.push({
              id: `ch-${ch.id}`,
              refId: ch.id,
              exam: ex.id,
              kind: "Chapter",
              title: ch.title,
              subtitle: `${ex.shortName} · ${sub.name} · ${ch.estimatedMinutes} min`,
              targetView: "journey",
            });
          }
        }
      }
    }
  }

  for (const t of sources.tests) {
    if (
      t.title.toLowerCase().includes(q) ||
      t.titleHi.toLowerCase().includes(q) ||
      t.exam.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q)
    ) {
      results.push({
        id: `t-${t.id}`,
        refId: t.id,
        exam: t.exam,
        kind: "Test",
        title: t.title,
        subtitle: `${t.exam} · ${t.subject} · ${t.durationMinutes} min`,
        targetView: "tests",
      });
    }
  }

  for (const p of sources.packs) {
    const chapterHit = p.chapters.some((c) => c.toLowerCase().includes(q));
    const noteHit = p.notes.some(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.keyPoints.some((kp) => kp.toLowerCase().includes(q)),
    );
    if (
      p.title.toLowerCase().includes(q) ||
      p.subject.toLowerCase().includes(q) ||
      chapterHit ||
      noteHit
    ) {
      results.push({
        id: `p-${p.id}`,
        refId: p.id,
        exam: p.exam,
        kind: "Study Note",
        title: p.title,
        subtitle: `${p.exam} · ${p.subject} · ${p.pagesOrItems}`,
        targetView: "packs",
      });
    }
  }

  for (const a of sources.affairs) {
    if (
      a.title.toLowerCase().includes(q) ||
      a.summary.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q)
    ) {
      results.push({
        id: `a-${a.id}`,
        refId: a.id,
        exam: a.exams[0],
        kind: "Current Affair",
        title: a.title,
        subtitle: `${a.category} · ${a.date}`,
        targetView: "affairs",
      });
    }
  }

  for (const f of sources.flashcards) {
    if (
      f.front.toLowerCase().includes(q) ||
      f.back.toLowerCase().includes(q) ||
      f.subject.toLowerCase().includes(q)
    ) {
      results.push({
        id: `f-${f.id}`,
        refId: f.id,
        exam: f.exam,
        kind: "Flashcard",
        title: f.front,
        subtitle: `${f.exam} · ${f.subject}`,
        targetView: "flashcards",
      });
    }
  }

  for (const qu of sources.questions) {
    if (
      qu.stem.en.toLowerCase().includes(q) ||
      qu.stem.hi.toLowerCase().includes(q) ||
      qu.subject.toLowerCase().includes(q) ||
      qu.topic.toLowerCase().includes(q)
    ) {
      results.push({
        id: `q-${qu.id}`,
        refId: qu.id,
        exam: qu.exam,
        kind: "Question",
        title: qu.stem.en,
        subtitle: `${qu.exam} · ${qu.subject} · ${qu.topic}`,
        targetView: "cms",
      });
    }
  }

  return results.slice(0, 40);
}

export function buildRevisionSchedule(
  chapterId: string,
  chapterTitle: string,
  subject: string,
  completedDateKey: string,
): RevisionEntry[] {
  const intervals: Array<1 | 3 | 7 | 30> = [1, 3, 7, 30];
  return intervals.map((days) => {
    const d = new Date(`${completedDateKey}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return {
      id: `rev-${chapterId}-${days}d`,
      chapterId,
      chapterTitle,
      subject,
      intervalDays: days,
      dueDateKey: d.toISOString().slice(0, 10),
      completed: false,
    };
  });
}

export function formatStorageBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function computePackChecksum(pack: StudyPack): string {
  const payload = JSON.stringify({
    id: pack.id,
    version: pack.version,
    chapters: pack.chapters,
    notes: pack.notes,
  });
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export function shuffleIdsWithSeed(ids: string[], seed: number): string[] {
  const out = [...ids];
  let s = seed >>> 0 || 1;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function exportAttemptsToCsv(attempts: TestAttemptSummary[]): string {
  const headers = [
    "attemptId",
    "testTitle",
    "exam",
    "mode",
    "submittedAt",
    "durationSeconds",
    "score",
    "maxMarks",
    "percentage",
    "accuracyPercent",
    "correct",
    "wrong",
    "unanswered",
    "negativeDeduction",
  ];
  const rows = attempts.map((a) =>
    [
      a.attemptId,
      a.testTitle,
      a.exam,
      a.mode,
      new Date(a.submittedAt).toISOString(),
      a.timeTakenSeconds,
      a.score,
      a.maxMarks,
      a.percentage,
      a.accuracyPercent,
      a.correct,
      a.wrong,
      a.unanswered,
      a.negativeDeduction,
    ]
      .map(escapeCsvCell)
      .join(","),
  );
  return [headers.join(","), ...rows].join("\n");
}

export interface SmartReminderDraft {
  id: string;
  title: string;
  body: string;
  category: "Exam Alert" | "Revision" | "Current Affairs" | "Achievement";
  targetView: "tests" | "journey" | "affairs" | "flashcards" | "analytics";
}

export function generateSmartReminders(params: {
  todayKey: string;
  dueRevisionsCount: number;
  unreadAffairsCount: number;
  pendingCardsCount: number;
  weakestSubject?: string | null;
  streakDays: number;
}): SmartReminderDraft[] {
  const drafts: SmartReminderDraft[] = [];

  if (params.dueRevisionsCount > 0) {
    drafts.push({
      id: `smart-rev-${params.todayKey}`,
      title: `${params.dueRevisionsCount} spaced revision${params.dueRevisionsCount === 1 ? "" : "s"} due today`,
      body: "Complete your 1-3-7-30 day recall items now to lock concepts into long-term memory.",
      category: "Revision",
      targetView: "journey",
    });
  }

  if (params.weakestSubject) {
    drafts.push({
      id: `smart-weak-${params.todayKey}`,
      title: `Focus reminder: strengthen ${params.weakestSubject}`,
      body: `Your lowest recent accuracy is in ${params.weakestSubject}. Take a short practice drill today.`,
      category: "Exam Alert",
      targetView: "tests",
    });
  }

  if (params.unreadAffairsCount >= 2) {
    drafts.push({
      id: `smart-ca-${params.todayKey}`,
      title: `${params.unreadAffairsCount} Current Affairs briefs unread`,
      body: "Catch up on today's prelims-tagged news summaries in under 5 minutes.",
      category: "Current Affairs",
      targetView: "affairs",
    });
  }

  if (params.pendingCardsCount > 0) {
    drafts.push({
      id: `smart-fc-${params.todayKey}`,
      title: `${params.pendingCardsCount} flashcards ready for active recall`,
      body: "Flip through pending deck cards to keep your revision momentum steady.",
      category: "Revision",
      targetView: "flashcards",
    });
  }

  if (params.streakDays >= 3) {
    drafts.push({
      id: `smart-streak-${params.todayKey}`,
      title: `Protect your ${params.streakDays}-day study streak`,
      body: "Log just 1 quick MCQ sprint or chapter read today to extend your consistency record.",
      category: "Achievement",
      targetView: "analytics",
    });
  }

  return drafts;
}

export function buildPersonalMentorMessage(params: {
  studentName: string;
  streakDays: number;
  avgAccuracy: number | null;
  weakestSubject?: string | null;
  dueRevisionsCount: number;
  dailyGoal: number;
  todayCount: number;
}): { headline: string; body: string } {
  const name = params.studentName?.trim() || "Aspirant";
  const remaining = Math.max(0, params.dailyGoal - params.todayCount);

  if (params.dueRevisionsCount > 0) {
    return {
      headline: `Good focus, ${name} — ${params.dueRevisionsCount} revision item${params.dueRevisionsCount === 1 ? "" : "s"} due today.`,
      body: remaining > 0
        ? `Clear your spaced revision queue first, then complete ${remaining} more study action${remaining === 1 ? "" : "s"} to hit your daily goal.`
        : "You already hit today's activity target! Finish those pending revisions to lock in your recall.",
    };
  }

  if (params.weakestSubject && params.avgAccuracy !== null) {
    return {
      headline: `Welcome back, ${name} — overall accuracy is ${params.avgAccuracy}%.`,
      body: `Prioritize ${params.weakestSubject} today with one timed practice drill and an AI Tutor doubt check to lift your score ceiling.`,
    };
  }

  return {
    headline: `Ready for today's sprint, ${name}?`,
    body: params.streakDays > 0
      ? `You are on a ${params.streakDays}-day streak. Knock out ${remaining > 0 ? remaining : 5} quick study actions to build momentum.`
      : "Start with one chapter in Study Journey or a 5-question Practice Mode mock test to unlock weak-topic coaching.",
  };
}

export function computeReadinessForecast(params: {
  syllabusPercent: number;
  avgAccuracy: number | null;
  streakDays: number;
  attemptsCount: number;
}): { score: number; label: string; guidance: string } {
  const accScore = params.avgAccuracy ?? 45;
  const consistency = Math.min(100, params.streakDays * 14 + Math.min(30, params.attemptsCount * 8));
  const raw = Math.round(params.syllabusPercent * 0.4 + accScore * 0.4 + consistency * 0.2);
  const score = Math.max(5, Math.min(98, raw));
  const label =
    score >= 78
      ? "Exam-Ready Pace"
      : score >= 55
        ? "Steady Progress"
        : "Foundation Building";
  const guidance =
    score >= 78
      ? "Guidance estimate: maintain timed mock frequency and revise weak questions."
      : score >= 55
        ? "Guidance estimate: raise syllabus coverage and review mistakes weekly."
        : "Guidance estimate: complete core chapters and attempt 2–3 mock tests to sharpen baseline.";
  return { score, label, guidance };
}
