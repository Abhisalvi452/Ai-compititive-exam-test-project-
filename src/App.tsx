import { useCallback, useEffect, useMemo, useState } from "react";
import { WifiOff } from "lucide-react";
import type {
  AccessibilityPrefs,
  ActiveTestSession,
  AppLanguage,
  AppNotification,
  AppView,
  AuditLogEntry,
  ClientErrorLog,
  CmsStatus,
  ExamCategory,
  ExamQuestion,
  FeatureFlags,
  FeedbackReport,
  FlashcardItem,
  MockTestConfig,
  NotificationPrefs,
  PromptLibraryTemplate,
  RevisionEntry,
  StudentProfile,
  StudyGoal,
  SyncQueueItem,
  TestAttemptSummary,
  TestMode,
  ThemeMode,
  TutorMessage,
  TutorThread,
  TutorWorkflowId,
  UnifiedBookmark,
} from "./types/exam";
import { MOCK_TESTS, QUESTION_BANK, STUDY_PACKS } from "./data/seedExams";
import { EXAMS_CATALOG } from "./data/examsCatalog";
import {
  CURRENT_AFFAIRS,
  INITIAL_FLASHCARDS,
  INITIAL_NOTIFICATIONS,
} from "./data/platformContent";
import {
  createEmptyResponseState,
  isValidActiveSession,
  scoreTestAttempt,
} from "./utils/testEngine";
import {
  buildRevisionSchedule,
  computeStudyStreak,
  generateSmartReminders,
  getIsoDateKey,
} from "./utils/platformLogic";
import {
  appendClientErrorLog,
  buildBackupEnvelope,
  computeMaintenanceSummary,
  createSyncQueueItem,
  DEFAULT_FEATURE_FLAGS,
  markQueueItemsSynced,
  pickBackupSections,
  verifyBackupPayload,
  type BackupSectionKey,
} from "./utils/enterpriseLogic";
import {
  DEFAULT_ACCESSIBILITY_PREFS,
  validateAccessibilityPrefs,
} from "./utils/promptBuilder";
import { encryptVaultJson } from "./utils/vaultCrypto";
import { TopNav } from "./components/TopNav";
import { WorkspaceSidebar } from "./components/WorkspaceSidebar";
import { SearchModal } from "./components/SearchModal";
import { DashboardView } from "./components/DashboardView";
import { ExamExplorerView } from "./components/ExamExplorerView";
import { StudyJourneyView } from "./components/StudyJourneyView";
import { BookmarksView } from "./components/BookmarksView";
import { MockTestsView } from "./components/MockTestsView";
import { ExamSessionView } from "./components/ExamSessionView";
import { ResultsView } from "./components/ResultsView";
import { QuestionLabView } from "./components/QuestionLabView";
import { AnswerGraderView } from "./components/AnswerGraderView";
import { StudyPacksView } from "./components/StudyPacksView";
import { AiTutorView } from "./components/AiTutorView";
import { CurrentAffairsView } from "./components/CurrentAffairsView";
import { FlashcardsView } from "./components/FlashcardsView";
import { AnalyticsView } from "./components/AnalyticsView";
import { AdminCmsView } from "./components/AdminCmsView";
import { QuizBotHubView } from "./components/QuizBotHubView";
import { NotificationsView } from "./components/NotificationsView";
import { SettingsVaultView } from "./components/SettingsVaultView";

const STORAGE_KEYS = {
  language: "aiesp_language_v1",
  theme: "aiesp_theme_v1",
  targetExam: "aiesp_target_exam_v1",
  attempts: "aiesp_attempts_v1",
  savedPacks: "aiesp_saved_packs_v1",
  activeSession: "aiesp_active_session_v1",
  customQuestions: "aiesp_custom_questions_v1",
  customTests: "aiesp_custom_tests_v1",
  statusOverrides: "aiesp_status_overrides_v1",
  readAffairs: "aiesp_read_affairs_v1",
  savedAffairs: "aiesp_saved_affairs_v1",
  flashcards: "aiesp_flashcards_v1",
  tutorMessages: "aiesp_tutor_messages_v1",
  tutorThreads: "aiesp_tutor_threads_v1",
  notifications: "aiesp_notifications_v1",
  activity: "aiesp_activity_v1",
  profile: "aiesp_profile_v1",
  recentSearch: "aiesp_recent_search_v1",
  favoriteExams: "aiesp_fav_exams_v1",
  recentExams: "aiesp_recent_exams_v1",
  completedChapters: "aiesp_completed_chapters_v1",
  revisionEntries: "aiesp_revision_entries_v1",
  bookmarks: "aiesp_bookmarks_v1",
  feedbackReports: "aiesp_feedback_reports_v1",
  auditLogs: "aiesp_audit_logs_v1",
  goals: "aiesp_goals_v1",
  notifPrefs: "aiesp_notif_prefs_v1",
  pinnedSearch: "aiesp_pinned_search_v1",
  featureFlags: "aiesp_feature_flags_v1",
  syncQueue: "aiesp_sync_queue_v1",
  errorLogs: "aiesp_error_logs_v1",
  lastBackupAt: "aiesp_last_backup_at_v1",
  accessibility: "aiesp_a11y_v1",
  customPrompts: "aiesp_custom_prompts_v1",
};

const DEFAULT_PROFILE: StudentProfile = {
  name: "Aspirant",
  role: "admin",
  targetExam: "All",
  targetYear: "2027",
  dailyMcqGoal: 25,
  dailyStudyMinutes: 60,
  studyDaysPerWeek: 6,
  quietHoursStart: "22:30",
  quietHoursEnd: "06:30",
};

const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  enabledCategories: {
    "Exam Alert": true,
    Revision: true,
    "Current Affairs": true,
    Achievement: true,
  },
  wifiOnlyDownloads: false,
  analyticsOptIn: true,
  leaderboardOptIn: false,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export default function App() {
  const [view, setView] = useState<AppView>("dashboard");
  const [searchOpen, setSearchOpen] = useState(false);
  const [auditPrefill, setAuditPrefill] = useState<ExamQuestion | null>(null);
  const [tutorPrefill, setTutorPrefill] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  const [language, setLanguage] = useState<AppLanguage>(() =>
    readStorage<AppLanguage>(STORAGE_KEYS.language, "en"),
  );
  const [theme, setTheme] = useState<ThemeMode>(() =>
    readStorage<ThemeMode>(STORAGE_KEYS.theme, "light"),
  );
  const [targetExam, setTargetExam] = useState<ExamCategory>(() =>
    readStorage<ExamCategory>(STORAGE_KEYS.targetExam, "All"),
  );
  const [attempts, setAttempts] = useState<TestAttemptSummary[]>(() =>
    readStorage<TestAttemptSummary[]>(STORAGE_KEYS.attempts, []),
  );
  const [savedPackIds, setSavedPackIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.savedPacks, ["pack-upsc-polity"]),
  );
  const [activeSession, setActiveSession] = useState<ActiveTestSession | null>(() => {
    const saved = readStorage<unknown>(STORAGE_KEYS.activeSession, null);
    return isValidActiveSession(saved) ? saved : null;
  });
  const [selectedAttempt, setSelectedAttempt] = useState<TestAttemptSummary | null>(null);

  const [customQuestions, setCustomQuestions] = useState<ExamQuestion[]>(() =>
    readStorage<ExamQuestion[]>(STORAGE_KEYS.customQuestions, []),
  );
  const [customTests, setCustomTests] = useState<MockTestConfig[]>(() =>
    readStorage<MockTestConfig[]>(STORAGE_KEYS.customTests, []),
  );
  const [statusOverrides, setStatusOverrides] = useState<Record<string, CmsStatus>>(() =>
    readStorage<Record<string, CmsStatus>>(STORAGE_KEYS.statusOverrides, {}),
  );
  const [readAffairIds, setReadAffairIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.readAffairs, []),
  );
  const [savedAffairIds, setSavedAffairIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.savedAffairs, []),
  );
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>(() =>
    readStorage<FlashcardItem[]>(STORAGE_KEYS.flashcards, INITIAL_FLASHCARDS),
  );
  const [tutorThreads, setTutorThreads] = useState<TutorThread[]>(() => {
    const existing = readStorage<TutorThread[]>(STORAGE_KEYS.tutorThreads, []);
    if (existing.length > 0) return existing;
    // Migrate legacy single-thread messages if present
    const legacy = readStorage<TutorMessage[]>(STORAGE_KEYS.tutorMessages, []);
    if (legacy.length > 0) {
      return [
        {
          id: "thread-legacy",
          title: legacy[0]?.content.slice(0, 42) || "Saved conversation",
          workflow: legacy[0]?.workflow ?? "doubt_solver",
          updatedAt: Date.now(),
          messages: legacy,
        },
      ];
    }
    return [];
  });
  const [activeThreadId, setActiveThreadId] = useState<string | null>(() =>
    readStorage<TutorThread[]>(STORAGE_KEYS.tutorThreads, [])[0]?.id ?? null,
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    readStorage<AppNotification[]>(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS),
  );
  const [activityByDate, setActivityByDate] = useState<Record<string, number>>(() =>
    readStorage<Record<string, number>>(STORAGE_KEYS.activity, {
      [getIsoDateKey()]: 1,
    }),
  );
  const [profile, setProfile] = useState<StudentProfile>(() =>
    readStorage<StudentProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE),
  );
  const [recentQueries, setRecentQueries] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.recentSearch, []),
  );
  const [favoriteExamIds, setFavoriteExamIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.favoriteExams, ["UPSC"]),
  );
  const [recentExamIds, setRecentExamIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.recentExams, []),
  );
  const [completedChapterIds, setCompletedChapterIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.completedChapters, []),
  );
  const [revisionEntries, setRevisionEntries] = useState<RevisionEntry[]>(() =>
    readStorage<RevisionEntry[]>(STORAGE_KEYS.revisionEntries, []),
  );
  const [bookmarks, setBookmarks] = useState<UnifiedBookmark[]>(() =>
    readStorage<UnifiedBookmark[]>(STORAGE_KEYS.bookmarks, []),
  );
  const [feedbackReports, setFeedbackReports] = useState<FeedbackReport[]>(() =>
    readStorage<FeedbackReport[]>(STORAGE_KEYS.feedbackReports, []),
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() =>
    readStorage<AuditLogEntry[]>(STORAGE_KEYS.auditLogs, []),
  );
  const [goals, setGoals] = useState<StudyGoal[]>(() =>
    readStorage<StudyGoal[]>(STORAGE_KEYS.goals, []),
  );
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() =>
    readStorage<NotificationPrefs>(STORAGE_KEYS.notifPrefs, DEFAULT_NOTIF_PREFS),
  );
  const [pinnedQueries, setPinnedQueries] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.pinnedSearch, []),
  );
  const [featureFlags, setFeatureFlags] = useState<FeatureFlags>(() => ({
    ...DEFAULT_FEATURE_FLAGS,
    ...readStorage<Partial<FeatureFlags>>(STORAGE_KEYS.featureFlags, {}),
  }));
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>(() =>
    readStorage<SyncQueueItem[]>(STORAGE_KEYS.syncQueue, []),
  );
  const [errorLogs, setErrorLogs] = useState<ClientErrorLog[]>(() =>
    readStorage<ClientErrorLog[]>(STORAGE_KEYS.errorLogs, []),
  );
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.lastBackupAt, null),
  );
  const [accessibility, setAccessibility] = useState<AccessibilityPrefs>(() =>
    validateAccessibilityPrefs(readStorage<unknown>(STORAGE_KEYS.accessibility, DEFAULT_ACCESSIBILITY_PREFS)),
  );
  const [customPromptTemplates, setCustomPromptTemplates] = useState<PromptLibraryTemplate[]>(() =>
    readStorage<PromptLibraryTemplate[]>(STORAGE_KEYS.customPrompts, []),
  );

  const logActivity = useCallback((amount = 1) => {
    const key = getIsoDateKey();
    setActivityByDate((prev) => ({
      ...prev,
      [key]: (prev[key] ?? 0) + amount,
    }));
  }, []);

  const recordAudit = useCallback(
    (action: string, detail: string) => {
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          action,
          detail,
          role: profile.role ?? "admin",
          timestamp: Date.now(),
        },
        ...prev,
      ].slice(0, 60));
    },
    [profile.role],
  );

  // Track real online/offline status (Part 2 / Part 4 / Part 9)
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Client-side redacted error ring-buffer (Part 19)
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const msg = event.message || "Unexpected runtime error";
      setErrorLogs((prev) =>
        appendClientErrorLog(prev, {
          message: msg,
          source: event.filename || "window.error",
        }),
      );
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason =
        event.reason instanceof Error
          ? event.reason.message
          : String(event.reason || "Unhandled promise rejection");
      setErrorLogs((prev) =>
        appendClientErrorLog(prev, {
          message: reason,
          source: "unhandledrejection",
        }),
      );
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  // Global Ctrl+K / Cmd+K shortcut for Universal Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    writeStorage(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => writeStorage(STORAGE_KEYS.language, language), [language]);
  useEffect(() => writeStorage(STORAGE_KEYS.targetExam, targetExam), [targetExam]);
  useEffect(() => writeStorage(STORAGE_KEYS.attempts, attempts), [attempts]);
  useEffect(() => writeStorage(STORAGE_KEYS.savedPacks, savedPackIds), [savedPackIds]);
  useEffect(() => writeStorage(STORAGE_KEYS.customQuestions, customQuestions), [customQuestions]);
  useEffect(() => writeStorage(STORAGE_KEYS.customTests, customTests), [customTests]);
  useEffect(() => writeStorage(STORAGE_KEYS.statusOverrides, statusOverrides), [statusOverrides]);
  useEffect(() => writeStorage(STORAGE_KEYS.readAffairs, readAffairIds), [readAffairIds]);
  useEffect(() => writeStorage(STORAGE_KEYS.savedAffairs, savedAffairIds), [savedAffairIds]);
  useEffect(() => writeStorage(STORAGE_KEYS.flashcards, flashcards), [flashcards]);
  useEffect(() => writeStorage(STORAGE_KEYS.tutorThreads, tutorThreads), [tutorThreads]);
  useEffect(() => writeStorage(STORAGE_KEYS.notifications, notifications), [notifications]);
  useEffect(() => writeStorage(STORAGE_KEYS.activity, activityByDate), [activityByDate]);
  useEffect(() => writeStorage(STORAGE_KEYS.profile, profile), [profile]);
  useEffect(() => writeStorage(STORAGE_KEYS.recentSearch, recentQueries), [recentQueries]);
  useEffect(() => writeStorage(STORAGE_KEYS.favoriteExams, favoriteExamIds), [favoriteExamIds]);
  useEffect(() => writeStorage(STORAGE_KEYS.recentExams, recentExamIds), [recentExamIds]);
  useEffect(() => writeStorage(STORAGE_KEYS.completedChapters, completedChapterIds), [completedChapterIds]);
  useEffect(() => writeStorage(STORAGE_KEYS.revisionEntries, revisionEntries), [revisionEntries]);
  useEffect(() => writeStorage(STORAGE_KEYS.bookmarks, bookmarks), [bookmarks]);
  useEffect(() => writeStorage(STORAGE_KEYS.feedbackReports, feedbackReports), [feedbackReports]);
  useEffect(() => writeStorage(STORAGE_KEYS.auditLogs, auditLogs), [auditLogs]);
  useEffect(() => writeStorage(STORAGE_KEYS.goals, goals), [goals]);
  useEffect(() => writeStorage(STORAGE_KEYS.notifPrefs, notifPrefs), [notifPrefs]);
  useEffect(() => writeStorage(STORAGE_KEYS.pinnedSearch, pinnedQueries), [pinnedQueries]);
  useEffect(() => writeStorage(STORAGE_KEYS.featureFlags, featureFlags), [featureFlags]);
  useEffect(() => writeStorage(STORAGE_KEYS.syncQueue, syncQueue), [syncQueue]);
  useEffect(() => writeStorage(STORAGE_KEYS.errorLogs, errorLogs), [errorLogs]);
  useEffect(() => writeStorage(STORAGE_KEYS.customPrompts, customPromptTemplates), [customPromptTemplates]);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("a11y-scale-sm", accessibility.textScale === "sm");
    root.classList.toggle("a11y-scale-lg", accessibility.textScale === "lg");
    root.classList.toggle("a11y-high-contrast", accessibility.highContrast);
    root.classList.toggle("a11y-reduced-motion", accessibility.reducedMotion);
    writeStorage(STORAGE_KEYS.accessibility, accessibility);
  }, [accessibility]);
  useEffect(() => {
    try {
      if (lastBackupAt) {
        window.localStorage.setItem(STORAGE_KEYS.lastBackupAt, JSON.stringify(lastBackupAt));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.lastBackupAt);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [lastBackupAt]);

  useEffect(() => {
    try {
      if (activeSession) {
        window.localStorage.setItem(
          STORAGE_KEYS.activeSession,
          JSON.stringify(activeSession),
        );
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.activeSession);
      }
    } catch {
      // ignore
    }
  }, [activeSession]);

  const allQuestions = useMemo(() => {
    const merged = [...customQuestions, ...QUESTION_BANK];
    return merged.map((q) => ({
      ...q,
      status: statusOverrides[q.id] ?? q.status ?? "published",
    }));
  }, [customQuestions, statusOverrides]);

  const allTests = useMemo(() => [...customTests, ...MOCK_TESTS], [customTests]);

  const navigate = useCallback((nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const toggleUnifiedBookmark = useCallback(
    (entry: Omit<UnifiedBookmark, "id" | "createdAt">) => {
      setBookmarks((prev) => {
        const exists = prev.find((b) => b.type === entry.type && b.refId === entry.refId);
        if (exists) return prev.filter((b) => b.id !== exists.id);
        return [
          {
            ...entry,
            id: `bm-${entry.type}-${entry.refId}`,
            createdAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    [],
  );

  const handleToggleChapterComplete = useCallback(
    (chapterId: string, title: string, subject: string) => {
      setCompletedChapterIds((prev) => {
        const already = prev.includes(chapterId);
        if (already) {
          setRevisionEntries((revs) => revs.filter((r) => r.chapterId !== chapterId));
          return prev.filter((id) => id !== chapterId);
        }
        const newSchedule = buildRevisionSchedule(chapterId, title, subject, getIsoDateKey());
        setRevisionEntries((revs) => [
          ...newSchedule,
          ...revs.filter((r) => r.chapterId !== chapterId),
        ]);
        logActivity(1);
        return [...prev, chapterId];
      });
    },
    [logActivity],
  );

  const handleAskAiExplain = useCallback(
    (promptText: string) => {
      setTutorPrefill(promptText);
      navigate("tutor");
    },
    [navigate],
  );

  const handleCreateThread = useCallback(
    (workflow: TutorWorkflowId, title?: string) => {
      const id = `thread-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      setTutorThreads((prev) => [
        {
          id,
          title: title || "New study session",
          workflow,
          updatedAt: Date.now(),
          messages: [],
        },
        ...prev,
      ]);
      setActiveThreadId(id);
      return id;
    },
    [],
  );

  const startTest = useCallback(
    (test: MockTestConfig, mode: TestMode) => {
      const initialResponses: ActiveTestSession["responses"] = {};
      for (const qid of test.questionIds) {
        initialResponses[qid] = createEmptyResponseState(false);
      }
      setActiveSession({
        testId: test.id,
        mode,
        startedAt: Date.now(),
        remainingSeconds: test.durationMinutes * 60,
        currentIndex: 0,
        paused: false,
        confirmedInstructions: false,
        responses: initialResponses,
      });
      navigate("exam_session");
    },
    [navigate],
  );

  // Support shareable ?test=<id> deep links (Part 11)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedTestId = params.get("test");
    if (!sharedTestId) return;
    const matched = allTests.find((t) => t.id === sharedTestId);
    if (matched) {
      startTest(matched, "exam");
    }
    window.history.replaceState({}, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmitSession = useCallback(
    (sessionToScore: ActiveTestSession) => {
      const test = allTests.find((t) => t.id === sessionToScore.testId);
      if (!test) return;
      const questions = test.questionIds
        .map((id) => allQuestions.find((q) => q.id === id))
        .filter((q): q is NonNullable<typeof q> => Boolean(q));
      const summary = scoreTestAttempt(test, questions, sessionToScore);
      setAttempts((prev) => [summary, ...prev]);
      setSelectedAttempt(summary);
      setActiveSession(null);
      logActivity(Math.max(1, summary.attempted));
      navigate("results");
    },
    [allTests, allQuestions, logActivity, navigate],
  );

  const handleExportBackup = useCallback(async (passphrase?: string) => {
    const rawData = {
      language,
      theme,
      targetExam,
      profile,
      attempts,
      savedPackIds,
      customQuestions,
      customTests,
      statusOverrides,
      readAffairIds,
      savedAffairIds,
      flashcards,
      tutorThreads,
      notifications,
      activityByDate,
      favoriteExamIds,
      completedChapterIds,
      revisionEntries,
      bookmarks,
      feedbackReports,
      auditLogs,
      goals,
      notifPrefs,
      pinnedQueries,
      featureFlags,
      accessibility,
      customPromptTemplates,
    };
    const envelope = buildBackupEnvelope(rawData);
    const plainJson = JSON.stringify(envelope, null, 2);
    const trimmedPass = passphrase?.trim() ?? "";
    const isEncrypted = trimmedPass.length > 0;
    const output = isEncrypted
      ? await encryptVaultJson(plainJson, trimmedPass)
      : plainJson;
    const blob = new Blob([output], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = isEncrypted
      ? `ai-exam-studio-backup-${getIsoDateKey()}.vault.json`
      : `ai-exam-studio-backup-${getIsoDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setLastBackupAt(envelope.exportedAt);
    recordAudit(
      "Backup exported",
      `${isEncrypted ? "AES-256-GCM encrypted vault" : "Plain JSON snapshot"} (${envelope.integrityHash})`,
    );
  }, [
    language,
    theme,
    targetExam,
    profile,
    attempts,
    savedPackIds,
    customQuestions,
    customTests,
    statusOverrides,
    readAffairIds,
    savedAffairIds,
    flashcards,
    tutorThreads,
    notifications,
    activityByDate,
    favoriteExamIds,
    completedChapterIds,
    revisionEntries,
    bookmarks,
    feedbackReports,
    auditLogs,
    goals,
    notifPrefs,
    pinnedQueries,
    featureFlags,
    accessibility,
    customPromptTemplates,
    recordAudit,
  ]);

  const handleImportBackup = useCallback(
    (rawJson: string, sections?: BackupSectionKey[]) => {
      const verified = verifyBackupPayload(rawJson);
      if (!verified.ok) {
        return { ok: false, message: verified.error ?? "Backup file could not be verified." };
      }
      const parsed =
        sections && sections.length > 0
          ? pickBackupSections(verified.data, sections)
          : verified.data;

      if (parsed.language === "en" || parsed.language === "hi") setLanguage(parsed.language);
      if (parsed.theme === "light" || parsed.theme === "dark") setTheme(parsed.theme);
      if (typeof parsed.targetExam === "string") setTargetExam(parsed.targetExam as ExamCategory);
      if (Array.isArray(parsed.attempts)) setAttempts(parsed.attempts as TestAttemptSummary[]);
      if (Array.isArray(parsed.savedPackIds)) setSavedPackIds(parsed.savedPackIds as string[]);
      if (Array.isArray(parsed.customQuestions)) setCustomQuestions(parsed.customQuestions as ExamQuestion[]);
      if (Array.isArray(parsed.customTests)) setCustomTests(parsed.customTests as MockTestConfig[]);
      if (parsed.statusOverrides && typeof parsed.statusOverrides === "object") {
        setStatusOverrides(parsed.statusOverrides as Record<string, CmsStatus>);
      }
      if (Array.isArray(parsed.flashcards)) setFlashcards(parsed.flashcards as FlashcardItem[]);
      if (Array.isArray(parsed.tutorThreads)) setTutorThreads(parsed.tutorThreads as TutorThread[]);
      if (Array.isArray(parsed.readAffairIds)) setReadAffairIds(parsed.readAffairIds as string[]);
      if (Array.isArray(parsed.savedAffairIds)) setSavedAffairIds(parsed.savedAffairIds as string[]);
      if (Array.isArray(parsed.completedChapterIds)) setCompletedChapterIds(parsed.completedChapterIds as string[]);
      if (Array.isArray(parsed.revisionEntries)) setRevisionEntries(parsed.revisionEntries as RevisionEntry[]);
      if (Array.isArray(parsed.bookmarks)) setBookmarks(parsed.bookmarks as UnifiedBookmark[]);
      if (Array.isArray(parsed.favoriteExamIds)) setFavoriteExamIds(parsed.favoriteExamIds as string[]);
      if (Array.isArray(parsed.feedbackReports)) setFeedbackReports(parsed.feedbackReports as FeedbackReport[]);
      if (Array.isArray(parsed.auditLogs)) setAuditLogs(parsed.auditLogs as AuditLogEntry[]);
      if (Array.isArray(parsed.goals)) setGoals(parsed.goals as StudyGoal[]);
      if (Array.isArray(parsed.pinnedQueries)) setPinnedQueries(parsed.pinnedQueries as string[]);
      if (parsed.activityByDate && typeof parsed.activityByDate === "object") {
        setActivityByDate(parsed.activityByDate as Record<string, number>);
      }
      if (parsed.notifPrefs && typeof parsed.notifPrefs === "object") {
        setNotifPrefs(parsed.notifPrefs as NotificationPrefs);
      }
      if (parsed.featureFlags && typeof parsed.featureFlags === "object") {
        setFeatureFlags((prev) => ({
          ...prev,
          ...(parsed.featureFlags as Partial<FeatureFlags>),
        }));
      }
      if (parsed.accessibility && typeof parsed.accessibility === "object") {
        setAccessibility(validateAccessibilityPrefs(parsed.accessibility));
      }
      if (Array.isArray(parsed.customPromptTemplates)) {
        setCustomPromptTemplates(parsed.customPromptTemplates as PromptLibraryTemplate[]);
      }
      if (parsed.profile && typeof parsed.profile === "object") {
        setProfile(parsed.profile as StudentProfile);
      }

      const scopeLabel =
        sections && sections.length > 0 ? `${sections.length} module(s)` : "full snapshot";
      recordAudit(
        "Backup restored",
        `Restored ${scopeLabel} (v${verified.schemaVersion}, ${verified.integrityVerified ? "checksum OK" : "warning"})`,
      );
      return {
        ok: true,
        message: verified.warning
          ? `Backup restored (${scopeLabel}). Note: ${verified.warning}`
          : `Backup restored (${scopeLabel}) — integrity checksum verified.`,
      };
    },
    [recordAudit],
  );

  const handleResetAllData = useCallback(() => {
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    setAttempts([]);
    setSavedPackIds(["pack-upsc-polity"]);
    setActiveSession(null);
    setCustomQuestions([]);
    setCustomTests([]);
    setStatusOverrides({});
    setReadAffairIds([]);
    setSavedAffairIds([]);
    setFlashcards(INITIAL_FLASHCARDS);
    setTutorThreads([]);
    setActiveThreadId(null);
    setNotifications(INITIAL_NOTIFICATIONS);
    setActivityByDate({ [getIsoDateKey()]: 1 });
    setProfile(DEFAULT_PROFILE);
    setRecentQueries([]);
    setFavoriteExamIds(["UPSC"]);
    setRecentExamIds([]);
    setCompletedChapterIds([]);
    setRevisionEntries([]);
    setBookmarks([]);
    setFeedbackReports([]);
    setAuditLogs([]);
    setGoals([]);
    setNotifPrefs(DEFAULT_NOTIF_PREFS);
    setPinnedQueries([]);
    setFeatureFlags(DEFAULT_FEATURE_FLAGS);
    setSyncQueue([]);
    setErrorLogs([]);
    setLastBackupAt(null);
    setAccessibility(DEFAULT_ACCESSIBILITY_PREFS);
    setCustomPromptTemplates([]);
  }, []);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const bookmarkedNoteIds = useMemo(
    () => bookmarks.filter((b) => b.type === "note").map((b) => b.refId),
    [bookmarks],
  );

  const syllabusPercent = useMemo(() => {
    const totalChapters = EXAMS_CATALOG.reduce(
      (sum, ex) => sum + ex.subjects.reduce((s, sub) => s + sub.chapters.length, 0),
      0,
    );
    if (totalChapters === 0) return 0;
    return Math.round((completedChapterIds.length / totalChapters) * 100);
  }, [completedChapterIds]);

  const dueRevisionsCount = useMemo(() => {
    const today = getIsoDateKey();
    return revisionEntries.filter((r) => !r.completed && r.dueDateKey <= today).length;
  }, [revisionEntries]);

  const handleGenerateSmartReminders = useCallback(() => {
    const todayKey = getIsoDateKey();
    const subjectStats = new Map<string, { correct: number; attempted: number }>();
    for (const att of attempts) {
      for (const s of att.subjectBreakdown) {
        const cur = subjectStats.get(s.subject) ?? { correct: 0, attempted: 0 };
        cur.correct += s.correct;
        cur.attempted += s.attempted;
        subjectStats.set(s.subject, cur);
      }
    }
    const weakest = Array.from(subjectStats.entries())
      .filter(([, st]) => st.attempted > 0)
      .sort((a, b) => a[1].correct / a[1].attempted - b[1].correct / b[1].attempted)[0]?.[0];

    const drafts = generateSmartReminders({
      todayKey,
      dueRevisionsCount,
      unreadAffairsCount: CURRENT_AFFAIRS.filter((a) => !readAffairIds.includes(a.id)).length,
      pendingCardsCount: flashcards.filter((c) => c.mastery !== "mastered").length,
      weakestSubject: weakest ?? null,
      streakDays: computeStudyStreak(Object.keys(activityByDate), todayKey),
    });

    const existingIds = new Set(notifications.map((n) => n.id));
    const fresh: AppNotification[] = drafts
      .filter((d) => !existingIds.has(d.id))
      .map((d) => ({
        ...d,
        date: todayKey,
        read: false,
      }));
    if (fresh.length > 0) {
      setNotifications((prev) => [...fresh, ...prev]);
    }
    return fresh.length;
  }, [attempts, dueRevisionsCount, readAffairIds, flashcards, activityByDate, notifications]);

  const activeTestConfig = useMemo(
    () => (activeSession ? allTests.find((t) => t.id === activeSession.testId) : undefined),
    [activeSession, allTests],
  );

  const activeTestQuestions = useMemo(() => {
    if (!activeTestConfig) return [];
    const orderedIds =
      activeSession?.questionOrder && activeSession.questionOrder.length > 0
        ? activeSession.questionOrder
        : activeTestConfig.questionIds;
    return orderedIds
      .map((id) => allQuestions.find((q) => q.id === id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
  }, [activeTestConfig, activeSession?.questionOrder, allQuestions]);

  const inspectedTestConfig = useMemo(
    () =>
      selectedAttempt ? allTests.find((t) => t.id === selectedAttempt.testId) : undefined,
    [selectedAttempt, allTests],
  );

  const inspectedQuestions = useMemo(() => {
    if (!inspectedTestConfig) return [];
    return inspectedTestConfig.questionIds
      .map((id) => allQuestions.find((q) => q.id === id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
  }, [inspectedTestConfig, allQuestions]);

  const hideSidebar = view === "exam_session";

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#111827] dark:bg-[#0B1120] dark:text-[#F1F5F9]">
      <div className="print:hidden">
        <TopNav
          activeView={view}
          language={language}
          onNavigate={navigate}
          onQuickStartTest={() => {
            const target =
              allTests.find((t) => targetExam !== "All" && t.exam === targetExam) ??
              allTests[0];
            startTest(target, "exam");
          }}
        />
      </div>

      {!isOnline && (
        <div
          role="status"
          className="border-b border-[#FCD34D] bg-[#FFFBEB] px-5 py-2 text-center text-xs font-medium text-[#92400E] dark:border-[#78350F] dark:bg-[#451A03]/50 dark:text-[#FCD34D]"
        >
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            Offline mode active — saved mock tests, notes, flashcards, search, and bookmarks continue working locally.
          </span>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[1380px] flex-1 flex-col gap-6 px-5 py-6 sm:px-8 sm:py-8 lg:flex-row lg:gap-10">
        {!hideSidebar && (
          <div className="print:hidden">
            <WorkspaceSidebar
              activeView={view}
              language={language}
              unreadNotifications={unreadNotifications}
              bookmarkCount={bookmarks.length}
              onNavigate={navigate}
              onOpenSearch={() => setSearchOpen(true)}
            />
          </div>
        )}

        <main className="min-w-0 flex-1">
          {view === "dashboard" && (
            <DashboardView
              language={language}
              theme={theme}
              targetExam={targetExam}
              tests={allTests}
              attempts={attempts}
              savedPackIds={savedPackIds}
              activeSession={activeSession}
              onChangeLanguage={setLanguage}
              onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              onChangeTargetExam={setTargetExam}
              onStartTest={startTest}
              onResumeSession={() => navigate("exam_session")}
              onDiscardSession={() => setActiveSession(null)}
              onNavigate={navigate}
              onInspectAttempt={(attempt) => {
                setSelectedAttempt(attempt);
                navigate("results");
              }}
            />
          )}

          {view === "exams" && (
            <ExamExplorerView
              exams={EXAMS_CATALOG}
              favoriteExamIds={favoriteExamIds}
              recentExamIds={recentExamIds}
              completedChapterIds={completedChapterIds}
              bookmarks={bookmarks}
              onToggleFavoriteExam={(id) =>
                setFavoriteExamIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                )
              }
              onSelectTargetExam={setTargetExam}
              onRecordRecentExam={(id) =>
                setRecentExamIds((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 4))
              }
              onToggleChapterComplete={handleToggleChapterComplete}
              onToggleBookmark={toggleUnifiedBookmark}
              onNavigate={navigate}
            />
          )}

          {view === "journey" && (
            <StudyJourneyView
              targetExam={targetExam}
              exams={EXAMS_CATALOG}
              completedChapterIds={completedChapterIds}
              revisionEntries={revisionEntries}
              attempts={attempts}
              flashcards={flashcards}
              dailyStudyMinutes={profile.dailyStudyMinutes ?? 60}
              onToggleChapterComplete={handleToggleChapterComplete}
              onToggleRevisionDone={(id) =>
                setRevisionEntries((prev) =>
                  prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)),
                )
              }
              onAskAiExplain={handleAskAiExplain}
              onNavigate={navigate}
            />
          )}

          {view === "bookmarks" && (
            <BookmarksView
              bookmarks={bookmarks}
              onRemoveBookmark={(id) =>
                setBookmarks((prev) => prev.filter((b) => b.id !== id))
              }
              onNavigate={navigate}
            />
          )}

          {view === "tests" && (
            <MockTestsView
              language={language}
              targetExam={targetExam}
              tests={allTests}
              attempts={attempts}
              onChangeTargetExam={setTargetExam}
              onStartTest={startTest}
            />
          )}

          {view === "packs" && (
            <StudyPacksView
              language={language}
              packs={STUDY_PACKS}
              savedPackIds={savedPackIds}
              bookmarkedNoteIds={bookmarkedNoteIds}
              wifiOnlyDownloads={notifPrefs.wifiOnlyDownloads}
              onToggleSavePack={(packId) => {
                setSavedPackIds((prev) =>
                  prev.includes(packId)
                    ? prev.filter((id) => id !== packId)
                    : [...prev, packId],
                );
                logActivity(1);
              }}
              onToggleWifiOnly={() =>
                setNotifPrefs((prev) => ({
                  ...prev,
                  wifiOnlyDownloads: !prev.wifiOnlyDownloads,
                }))
              }
              onSmartCleanup={() => {
                let removed = 0;
                setSavedPackIds((prev) => {
                  const kept = prev.filter((id) => bookmarkedNoteIds.includes(id));
                  removed = prev.length - kept.length;
                  return kept;
                });
                return removed;
              }}
              onToggleBookmarkNote={(pack) =>
                toggleUnifiedBookmark({
                  type: "note",
                  refId: pack.id,
                  title: pack.title,
                  subtitle: `${pack.exam} · ${pack.subject}`,
                  targetView: "packs",
                })
              }
              onAskAiExplain={handleAskAiExplain}
            />
          )}

          {view === "affairs" && (
            <CurrentAffairsView
              items={CURRENT_AFFAIRS}
              readIds={readAffairIds}
              bookmarkedIds={savedAffairIds}
              onToggleRead={(id) => {
                setReadAffairIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                );
                logActivity(1);
              }}
              onToggleBookmark={(id) => {
                const item = CURRENT_AFFAIRS.find((c) => c.id === id);
                setSavedAffairIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                );
                if (item) {
                  toggleUnifiedBookmark({
                    type: "affair",
                    refId: item.id,
                    title: item.title,
                    subtitle: `${item.category} · ${item.date}`,
                    targetView: "affairs",
                  });
                }
              }}
            />
          )}

          {view === "flashcards" && (
            <FlashcardsView
              cards={flashcards}
              onUpdateMastery={(id, mastery) => {
                setFlashcards((prev) =>
                  prev.map((c) => (c.id === id ? { ...c, mastery } : c)),
                );
                logActivity(1);
              }}
              onAddCard={(card) => setFlashcards((prev) => [...prev, card])}
              onDeleteCard={(id) =>
                setFlashcards((prev) => prev.filter((c) => c.id !== id))
              }
            />
          )}

          {view === "tutor" && (
            <AiTutorView
              language={language}
              targetExam={targetExam}
              isOnline={isOnline}
              threads={tutorThreads}
              activeThreadId={activeThreadId}
              contextMemoryEnabled={featureFlags.aiContextMemory}
              offlineQueueEnabled={featureFlags.offlineQueueAi}
              prefillPrompt={tutorPrefill}
              onConsumePrefill={() => setTutorPrefill(null)}
              onToggleContextMemory={() =>
                setFeatureFlags((prev) => ({
                  ...prev,
                  aiContextMemory: !prev.aiContextMemory,
                }))
              }
              onQueueOfflinePrompt={(workflow, prompt) => {
                const item = createSyncQueueItem({
                  entity: "ai_prompt",
                  action: "create",
                  label: prompt,
                  payload: prompt,
                  workflow,
                });
                setSyncQueue((prev) => [item, ...prev].slice(0, 40));
                recordAudit("Queued offline AI prompt", `${workflow}: ${prompt.slice(0, 42)}`);
              }}
              onSelectThread={setActiveThreadId}
              onCreateThread={handleCreateThread}
              onAppendMessages={(threadId, newMsgs, titleHint) => {
                setTutorThreads((prev) =>
                  prev.map((t) =>
                    t.id === threadId
                      ? {
                          ...t,
                          title: t.messages.length === 0 && titleHint ? titleHint : t.title,
                          workflow: newMsgs[0]?.workflow ?? t.workflow,
                          updatedAt: Date.now(),
                          messages: [...t.messages, ...newMsgs],
                        }
                      : t,
                  ),
                );
                logActivity(1);
              }}
              onDeleteThread={(id) => {
                setTutorThreads((prev) => prev.filter((t) => t.id !== id));
                if (activeThreadId === id) setActiveThreadId(null);
              }}
              onAddFlashcards={(cards) =>
                setFlashcards((prev) => [...prev, ...cards])
              }
              customPromptTemplates={customPromptTemplates}
              onSaveCustomPromptTemplate={(tpl) => {
                setCustomPromptTemplates((prev) => [tpl, ...prev]);
                recordAudit("Saved custom prompt", `${tpl.category}: ${tpl.name}`);
              }}
              onDeleteCustomPromptTemplate={(id) =>
                setCustomPromptTemplates((prev) => prev.filter((t) => t.id !== id))
              }
            />
          )}

          {view === "lab" && <QuestionLabView prefillQuestion={auditPrefill} />}

          {view === "grader" && <AnswerGraderView />}

          {view === "analytics" && (
            <AnalyticsView
              studentName={profile.name}
              syllabusPercent={syllabusPercent}
              dueRevisionsCount={dueRevisionsCount}
              attempts={attempts}
              questions={allQuestions}
              savedPackIds={savedPackIds}
              flashcards={flashcards}
              readAffairIds={readAffairIds}
              activityByDate={activityByDate}
              dailyGoalTarget={profile.dailyMcqGoal}
              goals={goals}
              prefs={notifPrefs}
              onAddGoal={(title, cadence, targetCount) =>
                setGoals((prev) => [
                  {
                    id: `goal-${Date.now()}`,
                    title,
                    cadence,
                    targetCount,
                    currentCount: 0,
                  },
                  ...prev,
                ])
              }
              onStepGoal={(id, delta) =>
                setGoals((prev) =>
                  prev.map((g) =>
                    g.id === id
                      ? { ...g, currentCount: Math.max(0, g.currentCount + delta) }
                      : g,
                  ),
                )
              }
              onDeleteGoal={(id) =>
                setGoals((prev) => prev.filter((g) => g.id !== id))
              }
              onUpdatePrefs={(patch) =>
                setNotifPrefs((prev) => ({ ...prev, ...patch }))
              }
              onAskAiMentor={handleAskAiExplain}
              onStartRevisionTests={() => navigate("tests")}
            />
          )}

          {view === "quizbot" && <QuizBotHubView />}

          {view === "cms" && (
            <AdminCmsView
              questions={allQuestions}
              customTests={customTests}
              exams={EXAMS_CATALOG}
              feedbackReports={feedbackReports}
              auditLogs={auditLogs}
              errorLogs={errorLogs}
              onClearErrorLogs={() => setErrorLogs([])}
              onAddQuestions={(items) => {
                setCustomQuestions((prev) => [...items, ...prev]);
                recordAudit("Added questions", `${items.length} draft item(s) added to Question Bank.`);
              }}
              onUpdateStatus={(id, status) => {
                setStatusOverrides((prev) => ({ ...prev, [id]: status }));
                recordAudit("Updated workflow status", `${id} → ${status}`);
              }}
              onDeleteQuestion={(id) => {
                setCustomQuestions((prev) => prev.filter((q) => q.id !== id));
                recordAudit("Deleted question", `Removed ${id} from Question Bank.`);
              }}
              onCreateCustomTest={(test) => {
                setCustomTests((prev) => [test, ...prev]);
                recordAudit("Published mock test", `${test.title} (${test.questionIds.length} Q)`);
              }}
              onDeleteCustomTest={(id) => {
                setCustomTests((prev) => prev.filter((t) => t.id !== id));
                recordAudit("Deleted mock test", `Removed custom test ${id}.`);
              }}
              onSendToAuditLab={(question) => {
                setAuditPrefill(question);
                navigate("lab");
              }}
              onUpdateFeedbackStatus={(id, status) => {
                setFeedbackReports((prev) =>
                  prev.map((r) => (r.id === id ? { ...r, status } : r)),
                );
                recordAudit("Feedback status updated", `${id} → ${status}`);
              }}
              onSendBroadcast={(title, body, category, targetView) => {
                setNotifications((prev) => [
                  {
                    id: `bc-${Date.now()}`,
                    title,
                    body,
                    category,
                    date: getIsoDateKey(),
                    read: false,
                    targetView,
                  },
                  ...prev,
                ]);
                recordAudit("Broadcast sent", `${category}: ${title}`);
              }}
            />
          )}

          {view === "inbox" && (
            <NotificationsView
              notifications={notifications}
              prefs={notifPrefs}
              onToggleRead={(id) =>
                setNotifications((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n)),
                )
              }
              onMarkAllRead={() =>
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
              }
              onGenerateSmartReminders={handleGenerateSmartReminders}
              onToggleCategoryPref={(cat) =>
                setNotifPrefs((prev) => ({
                  ...prev,
                  enabledCategories: {
                    ...prev.enabledCategories,
                    [cat]: prev.enabledCategories[cat] === false ? true : false,
                  },
                }))
              }
              onNavigate={navigate}
            />
          )}

          {view === "settings" && (
            <SettingsVaultView
              profile={profile}
              language={language}
              theme={theme}
              featureFlags={featureFlags}
              accessibility={accessibility}
              syncQueue={syncQueue}
              lastBackupAt={lastBackupAt}
              onUpdateProfile={(next) => {
                setProfile(next);
                setTargetExam(next.targetExam);
              }}
              onUpdateFeatureFlags={(patch) =>
                setFeatureFlags((prev) => ({ ...prev, ...patch }))
              }
              onUpdateAccessibility={(patch) =>
                setAccessibility((prev) => ({ ...prev, ...patch }))
              }
              onFlushSyncQueue={() => {
                const pendingIds = syncQueue
                  .filter((item) => item.status === "pending")
                  .map((item) => item.id);
                if (pendingIds.length === 0) return;
                setSyncQueue((prev) => markQueueItemsSynced(prev, pendingIds));
                recordAudit("Sync queue flushed", `Marked ${pendingIds.length} queued item(s) synced.`);
              }}
              onClearSyncedQueue={() =>
                setSyncQueue((prev) => prev.filter((item) => item.status !== "synced"))
              }
              onOptimizeStorage={() => {
                const summary = computeMaintenanceSummary({
                  syncQueue,
                  errorLogs,
                  completedChapterIds,
                  revisionChapterIds: revisionEntries.map((r) => r.chapterId),
                });
                const orphanedSet = new Set(summary.orphanedRevisionIds);
                const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
                if (summary.staleSyncedCount > 0) {
                  setSyncQueue((prev) => prev.filter((item) => item.status !== "synced"));
                }
                if (summary.orphanedRevisionIds.length > 0) {
                  setRevisionEntries((prev) =>
                    prev.filter((r) => !orphanedSet.has(r.chapterId)),
                  );
                }
                if (summary.oldErrorCount > 0) {
                  setErrorLogs((prev) => prev.filter((e) => e.timestamp >= cutoff));
                }
                const cleaned =
                  summary.staleSyncedCount +
                  summary.orphanedRevisionIds.length +
                  summary.oldErrorCount;
                recordAudit("Storage optimized", `Cleaned ${cleaned} stale record(s).`);
                return {
                  cleaned,
                  message:
                    cleaned > 0
                      ? `Cleaned ${cleaned} stale item(s): ${summary.staleSyncedCount} synced queue, ${summary.orphanedRevisionIds.length} orphan revision(s), ${summary.oldErrorCount} old error log(s).`
                      : "Storage is already clean — no stale records found.",
                };
              }}
              onChangeLanguage={setLanguage}
              onToggleTheme={() =>
                setTheme((prev) => (prev === "dark" ? "light" : "dark"))
              }
              onSubmitFeedback={(kind, message) => {
                setFeedbackReports((prev) => [
                  {
                    id: `fb-${Date.now()}`,
                    kind,
                    message,
                    status: "open",
                    createdAt: Date.now(),
                  },
                  ...prev,
                ]);
                recordAudit("Feedback submitted", `${kind}: ${message.slice(0, 50)}`);
              }}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetAllData={handleResetAllData}
            />
          )}

          {view === "exam_session" && activeSession && activeTestConfig && (
            <ExamSessionView
              test={activeTestConfig}
              questions={activeTestQuestions}
              session={activeSession}
              language={language}
              onChangeLanguage={setLanguage}
              onUpdateSession={setActiveSession}
              onSubmit={handleSubmitSession}
              onExitToDashboard={() => navigate("dashboard")}
              onToggleBookmarkQuestion={(q) =>
                toggleUnifiedBookmark({
                  type: "question",
                  refId: q.id,
                  title: q.stem.en,
                  subtitle: `${q.exam} · ${q.subject} · ${q.topic}`,
                  targetView: "bookmarks",
                })
              }
            />
          )}

          {view === "results" && selectedAttempt && (
            <ResultsView
              attempt={selectedAttempt}
              test={inspectedTestConfig}
              questions={inspectedQuestions}
              language={language}
              onRetake={() => {
                if (inspectedTestConfig) {
                  startTest(inspectedTestConfig, selectedAttempt.mode);
                }
              }}
              onBackToTests={() => navigate("tests")}
            />
          )}
        </main>
      </div>

      <SearchModal
        open={searchOpen}
        exams={EXAMS_CATALOG}
        tests={allTests}
        questions={allQuestions}
        packs={STUDY_PACKS}
        affairs={CURRENT_AFFAIRS}
        flashcards={flashcards}
        savedPackIds={savedPackIds}
        bookmarks={bookmarks}
        recentQueries={recentQueries}
        pinnedQueries={pinnedQueries}
        onClose={() => setSearchOpen(false)}
        onSaveRecentQuery={(q) =>
          setRecentQueries((prev) => [q, ...prev.filter((x) => x !== q)].slice(0, 6))
        }
        onTogglePinQuery={(q) =>
          setPinnedQueries((prev) =>
            prev.includes(q) ? prev.filter((x) => x !== q) : [q, ...prev].slice(0, 6),
          )
        }
        onDeleteRecentQuery={(q) =>
          setRecentQueries((prev) => prev.filter((x) => x !== q))
        }
        onClearRecentQueries={() => setRecentQueries([])}
        onAskAiSearch={handleAskAiExplain}
        onNavigate={navigate}
      />

      <footer className="border-t border-[#E2E6EC] bg-white dark:border-[#1F2937] dark:bg-[#0B1120] print:hidden">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-5 py-6 text-xs text-[#6B7280] sm:px-8 dark:text-[#9CA3AF]">
          <span>AI Exam Studio Pro</span>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => navigate("journey")} className="hover:text-[#111827] cursor-pointer dark:hover:text-[#F8FAFC]">
              Study Journey
            </button>
            <button type="button" onClick={() => navigate("exams")} className="hover:text-[#111827] cursor-pointer dark:hover:text-[#F8FAFC]">
              All Exams
            </button>
            <button type="button" onClick={() => navigate("tutor")} className="hover:text-[#111827] cursor-pointer dark:hover:text-[#F8FAFC]">
              AI Tutor
            </button>
            <button type="button" onClick={() => navigate("cms")} className="hover:text-[#111827] cursor-pointer dark:hover:text-[#F8FAFC]">
              CMS & Builder
            </button>
            <button type="button" onClick={() => navigate("settings")} className="hover:text-[#111827] cursor-pointer dark:hover:text-[#F8FAFC]">
              Backup Vault
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
