import { Download, Megaphone, Plus, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import type {
  AppNotification,
  AppView,
  AuditLogEntry,
  ClientErrorLog,
  CmsStatus,
  ExamCategory,
  ExamDetail,
  ExamQuestion,
  FeedbackReport,
  MockTestConfig,
} from "../types/exam";
import { PROMPT_LIBRARY_TEMPLATES } from "../data/promptLibrary";
import {
  exportQuestionsToCsv,
  formatStorageBytes,
  parseBulkQuestionsJson,
} from "../utils/platformLogic";
import { ARCHITECTURE_MODULES, PRD_MILESTONES } from "../utils/promptBuilder";
import {
  buildContentHierarchyStats,
  buildRedactedSupportBundle,
  filterQuestionsByStatus,
  runReleaseQaChecks,
  type QaCheckResult,
} from "../utils/releaseQa";

interface AdminCmsViewProps {
  questions: ExamQuestion[];
  customTests: MockTestConfig[];
  exams: ExamDetail[];
  feedbackReports: FeedbackReport[];
  auditLogs: AuditLogEntry[];
  errorLogs?: ClientErrorLog[];
  onAddQuestions: (items: ExamQuestion[]) => void;
  onUpdateStatus: (id: string, status: CmsStatus) => void;
  onDeleteQuestion: (id: string) => void;
  onCreateCustomTest: (test: MockTestConfig) => void;
  onDeleteCustomTest: (id: string) => void;
  onSendToAuditLab: (question: ExamQuestion) => void;
  onUpdateFeedbackStatus: (id: string, status: FeedbackReport["status"]) => void;
  onClearErrorLogs?: () => void;
  onSendBroadcast?: (
    title: string,
    body: string,
    category: AppNotification["category"],
    targetView?: AppView,
  ) => void;
}

const SAMPLE_BULK_JSON = JSON.stringify(
  [
    {
      exam: "SSC",
      subject: "Polity & Constitution",
      topic: "Constitutional Bodies",
      difficulty: "Easy",
      marks: 2,
      negativeMarks: 0.5,
      stem: "Who appoints the Comptroller and Auditor General (CAG) of India?",
      options: [
        "Prime Minister",
        "President of India",
        "Chief Justice of India",
        "Speaker of Lok Sabha",
      ],
      correctIndex: 1,
      explanation:
        "Under Article 148 of the Constitution, the CAG is appointed by the President of India by warrant under his hand and seal.",
    },
  ],
  null,
  2,
);

export function AdminCmsView({
  questions,
  customTests,
  exams,
  feedbackReports,
  auditLogs,
  errorLogs = [],
  onAddQuestions,
  onUpdateStatus,
  onDeleteQuestion,
  onCreateCustomTest,
  onDeleteCustomTest,
  onSendToAuditLab,
  onUpdateFeedbackStatus,
  onClearErrorLogs,
  onSendBroadcast,
}: AdminCmsViewProps) {
  const [tab, setTab] = useState<"bank" | "import" | "builder" | "exams" | "feedback" | "broadcast" | "logs">("bank");
  const [filterText, setFilterText] = useState("");
  const [statusFilter, setStatusFilter] = useState<CmsStatus | "all">("all");
  const [qaResults, setQaResults] = useState<QaCheckResult[] | null>(null);
  const [qaRunning, setQaRunning] = useState(false);
  const [bcTitle, setBcTitle] = useState("");
  const [bcBody, setBcBody] = useState("");
  const [bcCategory, setBcCategory] = useState<AppNotification["category"]>("Exam Alert");
  const [bcTarget, setBcTarget] = useState<AppView>("tests");
  const [bcNotice, setBcNotice] = useState<string | null>(null);
  const [diagInfo, setDiagInfo] = useState<string | null>(null);

  // Quick Author form
  const [stem, setStem] = useState("");
  const [optionsText, setOptionsText] = useState("");
  const [correctIndex, setCorrectIndex] = useState(0);
  const [exam, setExam] = useState<Exclude<ExamCategory, "All">>("UPSC");
  const [subject, setSubject] = useState("Polity & Constitution");
  const [explanation, setExplanation] = useState("");

  // Bulk JSON state
  const [bulkJson, setBulkJson] = useState(SAMPLE_BULK_JSON);
  const [importFeedback, setImportFeedback] = useState<{
    imported: number;
    errors: string[];
  } | null>(null);

  // Test builder state
  const [testTitle, setTestTitle] = useState("");
  const [testExam, setTestExam] = useState<Exclude<ExamCategory, "All">>("UPSC");
  const [testDuration, setTestDuration] = useState(10);
  const [selectedQIds, setSelectedQIds] = useState<string[]>([]);
  const [builderNotice, setBuilderNotice] = useState<string | null>(null);

  const hierarchyStats = buildContentHierarchyStats(exams, questions, customTests);
  const filteredQuestions = filterQuestionsByStatus(questions, statusFilter).filter(
    (q) =>
      !filterText.trim() ||
      q.stem.en.toLowerCase().includes(filterText.toLowerCase()) ||
      q.subject.toLowerCase().includes(filterText.toLowerCase()) ||
      q.exam.toLowerCase().includes(filterText.toLowerCase()),
  );

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const opts = optionsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (stem.trim().length < 8 || opts.length < 2) return;
    const safeCorrect = Math.max(0, Math.min(opts.length - 1, correctIndex));
    onAddQuestions([
      {
        id: `cms-q-${Date.now()}`,
        exam,
        subject: subject.trim() || "General Studies",
        topic: "Custom Draft",
        difficulty: "Moderate",
        marks: 2,
        negativeMarks: 0.5,
        status: "draft",
        stem: { en: stem.trim(), hi: stem.trim() },
        options: { en: opts, hi: opts },
        correctIndex: safeCorrect,
        explanation: {
          en: explanation.trim() || "Draft awaiting editorial explanation.",
          hi: explanation.trim() || "Draft awaiting editorial explanation.",
        },
      },
    ]);
    setStem("");
    setOptionsText("");
    setExplanation("");
  };

  const handleBulkImport = () => {
    const result = parseBulkQuestionsJson(bulkJson);
    if (result.valid.length > 0) {
      onAddQuestions(result.valid);
    }
    setImportFeedback({ imported: result.valid.length, errors: result.errors });
  };

  const handleExportCsv = () => {
    const csv = exportQuestionsToCsv(questions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ai-exam-studio-question-bank.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testTitle.trim() || selectedQIds.length === 0) return;
    const totalMarks = selectedQIds.reduce((sum, id) => {
      const q = questions.find((item) => item.id === id);
      return sum + (q?.marks ?? 2);
    }, 0);
    onCreateCustomTest({
      id: `custom-test-${Date.now()}`,
      title: testTitle.trim(),
      titleHi: testTitle.trim(),
      exam: testExam,
      subject: "Custom CMS Bundle",
      durationMinutes: Math.max(2, testDuration),
      totalMarks,
      passingMarks: Math.max(1, Math.round(totalMarks * 0.4)),
      negativeMarkingLabel: "Per question",
      language: "EN / HI",
      questionIds: [...selectedQIds],
      description: `Custom mock test built in CMS with ${selectedQIds.length} selected questions.`,
      isCustom: true,
    });
    setBuilderNotice(`Created "${testTitle.trim()}" — now available in Mock Tests.`);
    setTestTitle("");
    setSelectedQIds([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            CMS & Custom Test Builder
          </h1>
          <p className="max-w-2xl text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Author MCQs with Draft → Review → Approved → Published workflow, bulk import/export JSON & CSV, audit drafts in Question Lab, and bundle playable custom mock tests.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg bg-[#EAECEF] p-1 dark:bg-[#1F2937]" role="tablist">
          {(
            [
              ["bank", `Questions (${questions.length})`],
              ["import", "Import / Export"],
              ["builder", `Tests (${customTests.length})`],
              ["exams", `Exams (${exams.length})`],
              ["feedback", `Reports (${feedbackReports.length})`],
              ["broadcast", "Broadcast"],
              ["logs", "Logs & Storage"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                tab === id
                  ? "bg-white text-[#111827] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]"
                  : "text-[#4B5563] dark:text-[#9CA3AF]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "bank" && (
        <div className="space-y-6">
          {/* Quick Draft Authoring */}
          <form
            onSubmit={handleAddSingle}
            className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1F2937] dark:bg-[#111827]"
          >
            <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Add New Question Draft
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="cms-exam" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Exam</label>
                <select
                  id="cms-exam"
                  value={exam}
                  onChange={(e) => setExam(e.target.value as Exclude<ExamCategory, "All">)}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
                >
                  {["UPSC", "SSC", "Banking", "Railways", "State PSC", "CUET"].map((ex) => (
                    <option key={ex} value={ex}>{ex}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cms-subject" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Subject</label>
                <input
                  id="cms-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
                />
              </div>
              <div>
                <label htmlFor="cms-correct" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Correct Option Index (0-based)</label>
                <input
                  id="cms-correct"
                  type="number"
                  min={0}
                  max={5}
                  value={correctIndex}
                  onChange={(e) => setCorrectIndex(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-mono dark:border-[#374151] dark:bg-[#0B1120]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="cms-stem" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Question Stem</label>
              <input
                id="cms-stem"
                type="text"
                required
                placeholder="Enter question text (min 8 chars)"
                value={stem}
                onChange={(e) => setStem(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cms-opts" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Options (one per line)</label>
                <textarea
                  id="cms-opts"
                  rows={3}
                  required
                  placeholder={"Option A\nOption B\nOption C\nOption D"}
                  value={optionsText}
                  onChange={(e) => setOptionsText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
                />
              </div>
              <div>
                <label htmlFor="cms-exp" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Explanation</label>
                <textarea
                  id="cms-exp"
                  rows={3}
                  placeholder="Provide concise teaching explanation..."
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Save Draft to Bank
              </button>
            </div>
          </form>

          {/* Content Hierarchy Summary & Filter (Part 26) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] bg-white px-4 py-3 text-xs dark:border-[#1F2937] dark:bg-[#111827]">
            <p className="text-[#4B5563] dark:text-[#9CA3AF]">
              Hierarchy:{" "}
              <span className="font-mono font-medium text-[#111827] dark:text-[#F8FAFC]">
                {hierarchyStats.exams} Exams · {hierarchyStats.subjects} Subjects · {hierarchyStats.chapters} Chapters · {hierarchyStats.published} Published / {hierarchyStats.drafts} Draft-Review
              </span>
            </p>
            <span className="font-mono text-[11px] text-[#6B7280] tabular-nums">
              Showing {filteredQuestions.length} of {questions.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
              <label htmlFor="cms-filter" className="sr-only">Filter question bank</label>
              <input
                id="cms-filter"
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter questions by exam, subject, or keyword..."
                className="w-full max-w-sm rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs dark:border-[#374151] dark:bg-[#111827]"
              />
              <label htmlFor="cms-status-filter" className="sr-only">Filter by status</label>
              <select
                id="cms-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as CmsStatus | "all")}
                className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs dark:border-[#374151] dark:bg-[#111827]"
              >
                <option value="all">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="review">Review</option>
                <option value="approved">Approved</option>
                <option value="published">Published</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-medium cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E2E6EC] bg-white dark:border-[#1F2937] dark:bg-[#111827]">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E6EC] text-[#6B7280] dark:border-[#1F2937] dark:text-[#9CA3AF]">
                  <th className="px-4 py-3 font-medium">Question</th>
                  <th className="px-3 py-3 font-medium">Exam / Subject</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
                {filteredQuestions.map((q) => (
                  <tr key={q.id}>
                    <td className="px-4 py-3 max-w-md">
                      <p className="font-medium text-[#111827] dark:text-[#F8FAFC] line-clamp-2">
                        {q.stem.en}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-[#4B5563] dark:text-[#9CA3AF]">
                      {q.exam} · {q.subject}
                    </td>
                    <td className="px-3 py-3">
                      <select
                        aria-label={`Workflow status for ${q.id}`}
                        value={q.status ?? "published"}
                        onChange={(e) => onUpdateStatus(q.id, e.target.value as CmsStatus)}
                        className="rounded-md border border-[#D1D5DB] bg-white px-2 py-1 text-xs capitalize dark:border-[#374151] dark:bg-[#0B1120]"
                      >
                        <option value="draft">Draft</option>
                        <option value="review">Review</option>
                        <option value="approved">Approved</option>
                        <option value="published">Published</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSendToAuditLab(q)}
                        className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-medium cursor-pointer dark:text-[#60A5FA]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Audit
                      </button>
                      {q.id.startsWith("cms-") && (
                        <button
                          type="button"
                          onClick={() => onDeleteQuestion(q.id)}
                          aria-label={`Delete question ${q.id}`}
                          className="inline-flex items-center text-[#B91C1C] cursor-pointer dark:text-[#F87171]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "import" && (
        <div className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="bulk-json-area" className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Bulk Import Questions (JSON Array)
            </label>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download Bank as CSV
            </button>
          </div>

          <textarea
            id="bulk-json-area"
            rows={10}
            value={bulkJson}
            onChange={(e) => setBulkJson(e.target.value)}
            className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 font-mono text-xs dark:border-[#374151] dark:bg-[#0B1120]"
          />

          <button
            type="button"
            onClick={handleBulkImport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Validate & Import JSON
          </button>

          {importFeedback && (
            <div className="space-y-1 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] p-4 text-xs dark:border-[#374151] dark:bg-[#0B1120]">
              <p className="font-semibold text-[#047857] dark:text-[#34D399]">
                Imported {importFeedback.imported} valid question(s).
              </p>
              {importFeedback.errors.map((err, idx) => (
                <p key={idx} className="text-[#B91C1C] dark:text-[#F87171]">
                  {err}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "builder" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateTest}
            className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-7 dark:border-[#1F2937] dark:bg-[#111827]"
          >
            <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Build Playable Mock Test
            </h2>
            {builderNotice && (
              <p className="rounded-lg bg-[#ECFDF5] px-3 py-2 text-xs font-medium text-[#047857] dark:bg-[#064E3B]/40 dark:text-[#6EE7B7]">
                {builderNotice}
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="tb-title" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Test Title</label>
                <input
                  id="tb-title"
                  type="text"
                  required
                  placeholder="e.g., Weekend Polity & RBI Drill"
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
                />
              </div>
              <div>
                <label htmlFor="tb-duration" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Duration (min)</label>
                <input
                  id="tb-duration"
                  type="number"
                  min={2}
                  max={180}
                  value={testDuration}
                  onChange={(e) => setTestDuration(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-mono dark:border-[#374151] dark:bg-[#0B1120]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="tb-exam" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Target Exam</label>
              <select
                id="tb-exam"
                value={testExam}
                onChange={(e) => setTestExam(e.target.value as Exclude<ExamCategory, "All">)}
                className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
              >
                {["UPSC", "SSC", "Banking", "Railways", "State PSC", "CUET"].map((ex) => (
                  <option key={ex} value={ex}>{ex}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto border-t border-[#F1F5F9] pt-3 dark:border-[#1F2937]">
              <p className="text-xs font-medium text-[#6B7280]">
                Select questions ({selectedQIds.length} chosen):
              </p>
              {questions.map((q) => {
                const checked = selectedQIds.includes(q.id);
                return (
                  <label key={q.id} className="flex items-start gap-2.5 text-xs cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedQIds((prev) =>
                          prev.includes(q.id)
                            ? prev.filter((id) => id !== q.id)
                            : [...prev, q.id],
                        )
                      }
                      className="mt-0.5 h-4 w-4 accent-[#1D4ED8]"
                    />
                    <span className="text-[#374151] dark:text-[#D1D5DB]">
                      <strong className="text-[#111827] dark:text-[#F8FAFC]">{q.exam}</strong> · {q.stem.en}
                    </span>
                  </label>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={selectedQIds.length === 0 || !testTitle.trim()}
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF] disabled:opacity-50"
            >
              Publish Custom Mock Test
            </button>
          </form>

          <section className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-5 h-fit dark:border-[#1F2937] dark:bg-[#111827]">
            <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Published Custom Tests
            </h2>
            {customTests.length === 0 ? (
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                No custom mock tests created yet.
              </p>
            ) : (
              <div className="space-y-3">
                {customTests.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-2 border-b border-[#F1F5F9] pb-3 last:border-b-0 last:pb-0 dark:border-[#1F2937]"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                        {t.title}
                      </p>
                      <p className="text-xs text-[#6B7280] tabular-nums">
                        {t.exam} · {t.questionIds.length} Q · {t.durationMinutes} min
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomTest(t.id)}
                      aria-label={`Delete custom test ${t.title}`}
                      className="text-[#B91C1C] cursor-pointer dark:text-[#F87171]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "exams" && (
        <div className="overflow-x-auto rounded-xl border border-[#E2E6EC] bg-white dark:border-[#1F2937] dark:bg-[#111827]">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E6EC] text-[#6B7280] dark:border-[#1F2937] dark:text-[#9CA3AF]">
                <th className="px-4 py-3 font-medium">Exam</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 text-right font-medium">Subjects</th>
                <th className="px-4 py-3 text-right font-medium">Chapters</th>
                <th className="px-4 py-3 text-right font-medium">Questions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
              {exams.map((ex) => {
                const chapterCount = ex.subjects.reduce((s, sub) => s + sub.chapters.length, 0);
                const qCount = questions.filter((q) => q.exam === ex.id).length;
                return (
                  <tr key={ex.id}>
                    <td className="px-4 py-3 font-medium text-[#111827] dark:text-[#F8FAFC]">{ex.name}</td>
                    <td className="px-4 py-3 text-[#4B5563] dark:text-[#9CA3AF]">{ex.category}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{ex.subjects.length}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{chapterCount}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{qCount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === "feedback" && (
        <section className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Feedback, Bug Reports & Question Error Queue
          </h2>
          {feedbackReports.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              No feedback reports submitted yet. Submit one from Profile & Vault → Send Feedback.
            </p>
          ) : (
            <ul className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
              {feedbackReports.map((rep) => (
                <li key={rep.id} className="flex flex-wrap items-start justify-between gap-4 py-3.5 text-xs">
                  <div className="space-y-1 max-w-2xl">
                    <p className="font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                      {rep.kind} · {new Date(rep.createdAt).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-[#111827] dark:text-[#F8FAFC]">{rep.message}</p>
                  </div>
                  <select
                    aria-label={`Status for feedback ${rep.id}`}
                    value={rep.status}
                    onChange={(e) => onUpdateFeedbackStatus(rep.id, e.target.value as FeedbackReport["status"])}
                    className="rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1 text-xs capitalize dark:border-[#374151] dark:bg-[#0B1120]"
                  >
                    <option value="open">Open</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === "broadcast" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!bcTitle.trim() || !bcBody.trim() || !onSendBroadcast) return;
            onSendBroadcast(bcTitle.trim(), bcBody.trim(), bcCategory, bcTarget);
            setBcNotice(`Broadcast sent to Inbox under "${bcCategory}".`);
            setBcTitle("");
            setBcBody("");
          }}
          className="max-w-2xl space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]"
        >
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              <Megaphone className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              Broadcast Center
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Publish an instant announcement directly into the student Inbox and editorial audit log.
            </p>
          </div>
          {bcNotice && (
            <p className="rounded-lg bg-[#ECFDF5] px-3 py-2 text-xs font-medium text-[#047857] dark:bg-[#064E3B]/40 dark:text-[#6EE7B7]">
              {bcNotice}
            </p>
          )}
          <div>
            <label htmlFor="bc-title" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Announcement Title
            </label>
            <input
              id="bc-title"
              type="text"
              required
              value={bcTitle}
              onChange={(e) => setBcTitle(e.target.value)}
              placeholder="e.g., New SSC CGL Polity Mini-Mock Live"
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="bc-body" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Message
            </label>
            <textarea
              id="bc-body"
              rows={3}
              required
              value={bcBody}
              onChange={(e) => setBcBody(e.target.value)}
              placeholder="Share key details, deadline, or recommended action..."
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="bc-cat" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Category
              </label>
              <select
                id="bc-cat"
                value={bcCategory}
                onChange={(e) => setBcCategory(e.target.value as AppNotification["category"])}
                className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
              >
                <option value="Exam Alert">Exam Alert</option>
                <option value="Revision">Revision</option>
                <option value="Current Affairs">Current Affairs</option>
                <option value="Achievement">Achievement</option>
              </select>
            </div>
            <div>
              <label htmlFor="bc-target" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Open Action Target
              </label>
              <select
                id="bc-target"
                value={bcTarget}
                onChange={(e) => setBcTarget(e.target.value as AppView)}
                className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
              >
                <option value="tests">Mock Tests</option>
                <option value="packs">Study Packs</option>
                <option value="affairs">Current Affairs</option>
                <option value="journey">Study Journey</option>
                <option value="analytics">Analytics</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={!onSendBroadcast}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF] disabled:opacity-50"
          >
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
            Send Broadcast to Inbox
          </button>
        </form>
      )}

      {tab === "logs" && (() => {
        const storageRows: Array<{ label: string; bytes: number }> = [];
        if (typeof window !== "undefined") {
          let total = 0;
          for (let i = 0; i < window.localStorage.length; i += 1) {
            const k = window.localStorage.key(i);
            if (!k || !k.startsWith("aiesp_")) continue;
            const val = window.localStorage.getItem(k) ?? "";
            const bytes = val.length * 2;
            total += bytes;
            storageRows.push({ label: k.replace("aiesp_", "").replace("_v1", ""), bytes });
          }
          storageRows.sort((a, b) => b.bytes - a.bytes);
          storageRows.unshift({ label: "Total Local App Storage", bytes: total });
        }
        return (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-7 dark:border-[#1F2937] dark:bg-[#111827]">
              <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Editorial Audit Logs
              </h2>
              {auditLogs.length === 0 ? (
                <p className="py-6 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  CMS creations, status changes, imports, and deletions will be logged here automatically.
                </p>
              ) : (
                <ul className="divide-y divide-[#F1F5F9] max-h-80 overflow-y-auto text-xs dark:divide-[#1F2937]">
                  {auditLogs.map((entry) => (
                    <li key={entry.id} className="py-2.5 flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium text-[#111827] dark:text-[#F8FAFC]">{entry.action}</p>
                        <p className="text-[#6B7280] dark:text-[#9CA3AF]">{entry.detail}</p>
                      </div>
                      <span className="font-mono text-[11px] text-[#6B7280] shrink-0">
                        {entry.role} · {new Date(entry.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-5 h-fit dark:border-[#1F2937] dark:bg-[#111827]">
              <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Offline Storage Breakdown
              </h2>
              <ul className="divide-y divide-[#F1F5F9] text-xs dark:divide-[#1F2937]">
                {storageRows.slice(0, 10).map((row) => (
                  <li key={row.label} className="flex items-center justify-between py-2">
                    <span className="capitalize text-[#374151] dark:text-[#D1D5DB]">{row.label.replace(/_/g, " ")}</span>
                    <span className="font-mono font-medium tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                      {formatStorageBytes(row.bytes)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-12 dark:border-[#1F2937] dark:bg-[#111827]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  System Diagnostics & Error Buffer ({errorLogs.length})
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await fetch("/api/v1/diagnostics");
                        const json = await res.json();
                        const ai = json?.data?.ai;
                        setDiagInfo(
                          res.ok && ai
                            ? `API v1 OK · Uptime ${json.data.uptimeSeconds}s · AI calls ${ai.totalRequests} (avg ${ai.avgLatencyMs} ms)`
                            : "API v1 responded without diagnostics payload.",
                        );
                      } catch {
                        setDiagInfo("Offline — server API v1 unreachable.");
                      }
                    }}
                    className="rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium cursor-pointer dark:border-[#374151]"
                  >
                    Check API v1 Status
                  </button>
                  {onClearErrorLogs && errorLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearErrorLogs}
                      className="rounded-lg border border-[#FECACA] px-3 py-1.5 text-xs font-medium text-[#B91C1C] cursor-pointer dark:border-[#7F1D1D] dark:text-[#FCA5A5]"
                    >
                      Clear Errors
                    </button>
                  )}
                </div>
              </div>
              {diagInfo && (
                <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#047857] dark:bg-[#0B1120] dark:text-[#34D399]">
                  {diagInfo}
                </p>
              )}
              {errorLogs.length === 0 ? (
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Zero client runtime errors captured.
                </p>
              ) : (
                <ul className="divide-y divide-[#F1F5F9] text-xs dark:divide-[#1F2937]">
                  {errorLogs.map((er) => (
                    <li key={er.id} className="flex items-start justify-between gap-4 py-2">
                      <span className="text-[#B91C1C] dark:text-[#FCA5A5]">{er.message}</span>
                      <span className="font-mono text-[11px] text-[#6B7280] shrink-0">
                        {er.source} · v{er.appVersion}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="grid grid-cols-1 gap-6 lg:col-span-12 lg:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
                <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  Enterprise Architecture Modules
                </h2>
                <ul className="divide-y divide-[#F1F5F9] text-xs dark:divide-[#1F2937]">
                  {ARCHITECTURE_MODULES.map((mod) => (
                    <li key={mod.layer} className="flex items-start justify-between gap-3 py-2.5">
                      <div>
                        <p className="font-medium text-[#111827] dark:text-[#F8FAFC]">{mod.layer}</p>
                        <p className="text-[#6B7280] dark:text-[#9CA3AF]">{mod.scope}</p>
                      </div>
                      <span className="font-mono text-[11px] font-medium text-[#047857] dark:text-[#34D399] shrink-0">
                        {mod.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
                <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  PRD Release Roadmap
                </h2>
                <ul className="divide-y divide-[#F1F5F9] text-xs dark:divide-[#1F2937]">
                  {PRD_MILESTONES.map((ms) => (
                    <li key={ms.phase} className="flex items-start justify-between gap-3 py-2.5">
                      <div>
                        <p className="font-medium text-[#111827] dark:text-[#F8FAFC]">
                          {ms.phase}: {ms.title}
                        </p>
                        <p className="text-[#6B7280] dark:text-[#9CA3AF]">{ms.summary}</p>
                      </div>
                      <span className="font-mono text-[11px] font-medium text-[#047857] dark:text-[#34D399] shrink-0">
                        {ms.complete ? "Done" : "Planned"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
            <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-12 dark:border-[#1F2937] dark:bg-[#111827]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    Release QA Certification & Support Bundle
                  </h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Run live offline/vault/safety/API checks across Parts 1–30 before launch or export a redacted diagnostic bundle.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={qaRunning}
                    onClick={async () => {
                      setQaRunning(true);
                      let storageOk = false;
                      try {
                        window.localStorage.setItem("__aiesp_probe", "1");
                        storageOk = window.localStorage.getItem("__aiesp_probe") === "1";
                        window.localStorage.removeItem("__aiesp_probe");
                      } catch {
                        storageOk = false;
                      }
                      let apiV1Ok = false;
                      try {
                        const res = await fetch("/api/v1/health");
                        apiV1Ok = res.ok;
                      } catch {
                        apiV1Ok = false;
                      }
                      setQaResults(
                        runReleaseQaChecks({
                          storageOk,
                          apiV1Ok,
                          promptLibraryCount: PROMPT_LIBRARY_TEMPLATES.length,
                          questionsCount: questions.length,
                          errorCount: errorLogs.length,
                        }),
                      );
                      setQaRunning(false);
                    }}
                    className="rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF] disabled:opacity-50"
                  >
                    {qaRunning ? "Running Checks..." : "Run Release Checks"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const checks =
                        qaResults ??
                        runReleaseQaChecks({
                          storageOk: true,
                          apiV1Ok: null,
                          promptLibraryCount: PROMPT_LIBRARY_TEMPLATES.length,
                          questionsCount: questions.length,
                          errorCount: errorLogs.length,
                        });
                      const json = buildRedactedSupportBundle({
                        checks,
                        hierarchy: hierarchyStats,
                        errorCount: errorLogs.length,
                        userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "unknown",
                      });
                      const blob = new Blob([json], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "ai-exam-studio-support-bundle.json";
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium cursor-pointer dark:border-[#374151]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export Support Bundle
                  </button>
                </div>
              </div>
              {qaResults && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {qaResults.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-[#E2E6EC] p-3 text-xs dark:border-[#1F2937]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#111827] dark:text-[#F8FAFC]">
                          {item.label}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            item.passed
                              ? "text-[#047857] dark:text-[#34D399]"
                              : "text-[#B91C1C] dark:text-[#FCA5A5]"
                          }`}
                        >
                          {item.passed ? "PASS" : "WARN"}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        );
      })()}
    </div>
  );
}
