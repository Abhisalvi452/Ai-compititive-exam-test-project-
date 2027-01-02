export type ExamCategory =
  | "All"
  | "UPSC"
  | "SSC"
  | "Banking"
  | "Railways"
  | "State PSC"
  | "CUET";

export type AppLanguage = "en" | "hi";
export type ThemeMode = "light" | "dark";
export type AppView =
  | "dashboard"
  | "exams"
  | "journey"
  | "tests"
  | "packs"
  | "affairs"
  | "flashcards"
  | "bookmarks"
  | "tutor"
  | "lab"
  | "grader"
  | "analytics"
  | "cms"
  | "quizbot"
  | "inbox"
  | "settings"
  | "exam_session"
  | "results";

export type TestMode = "practice" | "exam";

export type QuestionDifficulty = "Easy" | "Moderate" | "Hard";

export type CmsStatus = "draft" | "review" | "approved" | "published";

export interface ExamQuestion {
  id: string;
  exam: Exclude<ExamCategory, "All">;
  subject: string;
  topic: string;
  difficulty: QuestionDifficulty;
  marks: number;
  negativeMarks: number;
  pyqTag?: string;
  status?: CmsStatus;
  stem: { en: string; hi: string };
  options: { en: string[]; hi: string[] };
  correctIndex: number;
  explanation: { en: string; hi: string };
}

export interface MockTestConfig {
  id: string;
  title: string;
  titleHi: string;
  exam: Exclude<ExamCategory, "All">;
  subject: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  negativeMarkingLabel: string;
  language: "EN / HI";
  questionIds: string[];
  description: string;
  isCustom?: boolean;
}

export interface QuestionResponseState {
  selectedOption: number | null;
  visited: boolean;
  markedForReview: boolean;
  bookmarked: boolean;
}

export type PaletteStatus =
  | "not_visited"
  | "not_answered"
  | "answered"
  | "marked"
  | "answered_marked";

export interface ActiveTestSession {
  testId: string;
  mode: TestMode;
  startedAt: number;
  remainingSeconds: number;
  currentIndex: number;
  paused: boolean;
  confirmedInstructions: boolean;
  questionOrder?: string[];
  responses: Record<string, QuestionResponseState>;
}

export interface SubjectBreakdownItem {
  subject: string;
  total: number;
  attempted: number;
  correct: number;
  wrong: number;
  unanswered: number;
  marksEarned: number;
  maxMarks: number;
  accuracyPercent: number;
}

export interface TestAttemptSummary {
  attemptId: string;
  testId: string;
  testTitle: string;
  exam: Exclude<ExamCategory, "All">;
  mode: TestMode;
  submittedAt: number;
  timeTakenSeconds: number;
  totalQuestions: number;
  attempted: number;
  correct: number;
  wrong: number;
  unanswered: number;
  markedCount: number;
  score: number;
  maxMarks: number;
  percentage: number;
  accuracyPercent: number;
  attemptRatePercent: number;
  passed: boolean;
  negativeDeduction: number;
  subjectBreakdown: SubjectBreakdownItem[];
  responses: Record<string, QuestionResponseState>;
}

export interface StudyPackNoteSection {
  title: string;
  keyPoints: string[];
  formulaOrArticle?: string;
}

export interface StudyPack {
  id: string;
  title: string;
  exam: Exclude<ExamCategory, "All">;
  subject: string;
  version: string;
  sizeMb: number;
  pagesOrItems: string;
  updatedDate: string;
  summary: string;
  chapters: string[];
  notes: StudyPackNoteSection[];
}

export interface CurrentAffairItem {
  id: string;
  date: string;
  category: "Polity" | "Economy" | "Science" | "International" | "Environment" | "Awards";
  exams: Array<Exclude<ExamCategory, "All">>;
  title: string;
  summary: string;
  keyTakeaways: string[];
  prelimsAngle: string;
}

export interface FlashcardItem {
  id: string;
  subject: string;
  exam: Exclude<ExamCategory, "All">;
  front: string;
  back: string;
  mastery: "new" | "review" | "mastered";
}

export type UserRole = "student" | "teacher" | "admin";

export type TutorWorkflowId =
  | "doubt_solver"
  | "concept_explainer"
  | "study_planner"
  | "flashcards"
  | "translator"
  | "quiz_generator"
  | "summarize_notes";

export interface TutorMessage {
  id: string;
  role: "user" | "assistant";
  workflow: TutorWorkflowId;
  content: string;
  timestamp: number;
  interactionId?: string;
}

export interface TutorThread {
  id: string;
  title: string;
  workflow: TutorWorkflowId;
  updatedAt: number;
  messages: TutorMessage[];
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: "Exam Alert" | "Revision" | "Current Affairs" | "Achievement";
  date: string;
  read: boolean;
  targetView?: AppView;
}

export interface StudentProfile {
  name: string;
  role?: UserRole;
  email?: string;
  targetExam: ExamCategory;
  targetYear: string;
  dailyMcqGoal: number;
  dailyStudyMinutes?: number;
  studyDaysPerWeek?: number;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export interface SyllabusChapter {
  id: string;
  title: string;
  estimatedMinutes: number;
  difficulty: QuestionDifficulty;
  linkedPackId: string;
}

export interface ExamSubject {
  id: string;
  name: string;
  chapters: SyllabusChapter[];
}

export interface ExamDetail {
  id: Exclude<ExamCategory, "All">;
  name: string;
  shortName: string;
  category: string;
  eligibility: string;
  ageLimit: string;
  selectionProcess: string[];
  languages: string;
  description: string;
  subjects: ExamSubject[];
}

export type BookmarkEntityType =
  | "exam"
  | "chapter"
  | "note"
  | "question"
  | "test"
  | "affair";

export interface UnifiedBookmark {
  id: string;
  type: BookmarkEntityType;
  refId: string;
  title: string;
  subtitle: string;
  targetView: AppView;
  createdAt: number;
}

export interface RevisionEntry {
  id: string;
  chapterId: string;
  chapterTitle: string;
  subject: string;
  intervalDays: 1 | 3 | 7 | 30;
  dueDateKey: string;
  completed: boolean;
}

export interface FeedbackReport {
  id: string;
  kind: "Bug Report" | "Feature Request" | "Question Error" | "Rating";
  message: string;
  rating?: number;
  status: "open" | "reviewed" | "resolved";
  createdAt: number;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  detail: string;
  role: UserRole;
  timestamp: number;
}

export interface StudyGoal {
  id: string;
  title: string;
  cadence: "Daily" | "Weekly" | "Monthly";
  targetCount: number;
  currentCount: number;
}

export interface NotificationPrefs {
  enabledCategories: Record<AppNotification["category"], boolean>;
  wifiOnlyDownloads: boolean;
  analyticsOptIn: boolean;
  leaderboardOptIn: boolean;
}

export interface FeatureFlags {
  aiContextMemory: boolean;
  offlineQueueAi: boolean;
  smartReminders: boolean;
  compactReader: boolean;
  betaMentorInsights: boolean;
}

export interface SyncQueueItem {
  id: string;
  entity: "ai_prompt" | "progress" | "bookmark" | "goal" | "backup";
  action: "create" | "update" | "delete";
  label: string;
  payload?: string;
  workflow?: TutorWorkflowId;
  createdAt: number;
  retryCount: number;
  status: "pending" | "synced" | "conflict";
}

export interface ClientErrorLog {
  id: string;
  message: string;
  source: string;
  timestamp: number;
  appVersion: string;
}

export interface PromptTemplateMeta {
  id: string;
  workflow: TutorWorkflowId;
  version: string;
  category: string;
  label: string;
  lastUpdated: string;
}

export type TextScale = "sm" | "md" | "lg";

export interface AccessibilityPrefs {
  textScale: TextScale;
  highContrast: boolean;
  reducedMotion: boolean;
}

export type PromptLanguageMode = "en" | "hi" | "bilingual";

export type PromptDifficulty = "Beginner" | "Moderate" | "Advanced";

export type PromptLibraryCategory =
  | "AI Tutor"
  | "Question Generator"
  | "Mock Test"
  | "Answer Evaluation"
  | "Notes & PDF"
  | "Revision"
  | "Flashcards"
  | "Study Planner"
  | "Interview & Translation";

export interface PromptLibraryTemplate {
  id: string;
  name: string;
  version: string;
  category: PromptLibraryCategory;
  workflow: TutorWorkflowId;
  description: string;
  inputLabel: string;
  inputPlaceholder: string;
  templateBody: string;
  outputFormat: string;
  lastTested: string;
  qualityRating: number;
  isCustom?: boolean;
}

export interface NoulDecisionAnswer {
  type: "noul";
  noul: number;
  confidence: number;
}

export interface ChoiceDecisionAnswer {
  type: "choice";
  choice: string;
  probabilities: Record<string, number>;
  confidence: number;
}

export interface ScoreDecisionAnswer {
  type: "score";
  score: number;
  legend: Record<string, string>;
  probabilities: Record<string, number>;
  confidence: number;
}

export type DecisionAnswer =
  | NoulDecisionAnswer
  | ChoiceDecisionAnswer
  | ScoreDecisionAnswer;

export interface QuestionAuditResponse {
  model: string;
  answers: Record<string, DecisionAnswer>;
  criteria: {
    difficulty_rubric: string[];
    quality_rubric: string[];
  };
}

export interface AnswerGradeResponse {
  model: string;
  wordCount: number;
  answers: Record<string, DecisionAnswer>;
  criteria: {
    relevance_score: string[];
    depth_score: string[];
    structure_score: string[];
    overall_band: string[];
  };
}

export interface TriageItemResponse {
  id: string;
  model: string;
  answers: Record<string, DecisionAnswer>;
  criteria: {
    priority_score: string[];
    difficulty_rubric: string[];
  };
}

export interface TriageBatchResponse {
  model: string;
  count: number;
  results: TriageItemResponse[];
}

export interface DescriptivePrompt {
  id: string;
  exam: string;
  paper: string;
  wordLimit: number;
  marks: number;
  prompt: string;
  sampleStrongAnswer: string;
  sampleWeakAnswer: string;
}
