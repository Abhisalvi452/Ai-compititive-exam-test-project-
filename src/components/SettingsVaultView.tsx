import {
  CheckCircle2,
  Download,
  Lock,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sun,
  Upload,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import type {
  AccessibilityPrefs,
  AppLanguage,
  ExamCategory,
  FeatureFlags,
  FeedbackReport,
  StudentProfile,
  SyncQueueItem,
  TextScale,
  ThemeMode,
  UserRole,
} from "../types/exam";
import {
  APP_RELEASE_INFO,
  type BackupSectionKey,
} from "../utils/enterpriseLogic";
import {
  DEFAULT_ACCESSIBILITY_PREFS,
  DESIGN_TOKEN_SWATCHES,
} from "../utils/promptBuilder";
import { decryptVaultJson, isEncryptedVaultJson } from "../utils/vaultCrypto";
import { LocalAiKeysPanel } from "./LocalAiKeysPanel";

interface SettingsVaultViewProps {
  profile: StudentProfile;
  language: AppLanguage;
  theme: ThemeMode;
  featureFlags?: FeatureFlags;
  accessibility?: AccessibilityPrefs;
  syncQueue?: SyncQueueItem[];
  lastBackupAt?: string | null;
  onUpdateProfile: (next: StudentProfile) => void;
  onUpdateFeatureFlags?: (patch: Partial<FeatureFlags>) => void;
  onUpdateAccessibility?: (patch: Partial<AccessibilityPrefs>) => void;
  onFlushSyncQueue?: () => void;
  onClearSyncedQueue?: () => void;
  onOptimizeStorage?: () => { cleaned: number; message: string };
  onChangeLanguage: (lang: AppLanguage) => void;
  onToggleTheme: () => void;
  onSubmitFeedback: (kind: FeedbackReport["kind"], message: string) => void;
  onExportBackup: (passphrase?: string) => Promise<void> | void;
  onImportBackup: (rawJson: string, sections?: BackupSectionKey[]) => { ok: boolean; message: string };
  onResetAllData: () => void;
}

const BACKUP_SECTION_LABELS: Array<{ key: BackupSectionKey; label: string }> = [
  { key: "attempts", label: "Attempts & Goals" },
  { key: "bookmarks", label: "Bookmarks & Revisions" },
  { key: "packs", label: "Offline Study Packs" },
  { key: "cms", label: "CMS Questions & Tests" },
  { key: "tutor", label: "AI Tutor History" },
  { key: "preferences", label: "Preferences & Flags" },
];

const FLAG_LABELS: Array<{ key: keyof FeatureFlags; title: string; detail: string }> = [
  { key: "aiContextMemory", title: "AI Context Memory", detail: "Pass prior conversation turns inside AI Tutor." },
  { key: "offlineQueueAi", title: "Offline AI Prompt Queue", detail: "Allow queueing AI prompts while offline." },
  { key: "smartReminders", title: "Smart Reminders Engine", detail: "Generate revision alerts from live activity." },
  { key: "compactReader", title: "Compact Reader Mode", detail: "Tighter line spacing in Study Pack notes." },
  { key: "betaMentorInsights", title: "Personal Mentor Forecast", detail: "Show readiness estimates and mentor card." },
];

export function SettingsVaultView({
  profile,
  language,
  theme,
  featureFlags,
  accessibility = DEFAULT_ACCESSIBILITY_PREFS,
  syncQueue = [],
  lastBackupAt,
  onUpdateProfile,
  onUpdateFeatureFlags,
  onUpdateAccessibility,
  onFlushSyncQueue,
  onClearSyncedQueue,
  onOptimizeStorage,
  onChangeLanguage,
  onToggleTheme,
  onSubmitFeedback,
  onExportBackup,
  onImportBackup,
  onResetAllData,
}: SettingsVaultViewProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [vaultPassphrase, setVaultPassphrase] = useState("");
  const [pendingEncryptedRaw, setPendingEncryptedRaw] = useState<string | null>(null);
  const [unlockPassphrase, setUnlockPassphrase] = useState("");
  const [restoreSections, setRestoreSections] = useState<BackupSectionKey[]>(
    BACKUP_SECTION_LABELS.map((s) => s.key),
  );
  const [fbKind, setFbKind] = useState<FeedbackReport["kind"]>("Feature Request");
  const [fbText, setFbText] = useState("");
  const [fbSent, setFbSent] = useState(false);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || "");
      if (isEncryptedVaultJson(raw)) {
        setPendingEncryptedRaw(raw);
        setStatusMessage("Encrypted vault detected. Enter your passphrase below to decrypt and restore.");
        return;
      }
      const result = onImportBackup(raw, restoreSections);
      setStatusMessage(result.message);
    };
    reader.readAsText(file);
  };

  const handleUnlockAndRestore = async () => {
    if (!pendingEncryptedRaw || !unlockPassphrase.trim()) return;
    try {
      const decrypted = await decryptVaultJson(pendingEncryptedRaw, unlockPassphrase.trim());
      const result = onImportBackup(decrypted, restoreSections);
      setStatusMessage(result.message);
      setPendingEncryptedRaw(null);
      setUnlockPassphrase("");
    } catch {
      setStatusMessage("Decryption failed. Verify your passphrase and try again.");
    }
  };

  const toggleSection = (key: BackupSectionKey) => {
    setRestoreSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const pendingSyncCount = syncQueue.filter((q) => q.status === "pending").length;
  const syncedCount = syncQueue.filter((q) => q.status === "synced").length;

  return (
    <div className="space-y-8">
      <div className="space-y-1.5 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
          Profile, Preferences & Backup Vault
        </h1>
        <p className="max-w-2xl text-sm text-[#4B5563] dark:text-[#9CA3AF]">
          Manage your target exam profile, quiet hours, display language, and offline-first JSON backup & restore.
        </p>
      </div>

      {/* Local AI API Keys (Claude & Free Models) */}
      <LocalAiKeysPanel />

      {/* Student Profile */}
      <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
        <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
          Student Profile
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Display Name</label>
            <input
              id="prof-name"
              type="text"
              value={profile.name}
              onChange={(e) => onUpdateProfile({ ...profile, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="prof-exam" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Primary Target Exam</label>
            <select
              id="prof-exam"
              value={profile.targetExam}
              onChange={(e) =>
                onUpdateProfile({ ...profile, targetExam: e.target.value as ExamCategory })
              }
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
            >
              {["All", "UPSC", "SSC", "Banking", "Railways", "State PSC", "CUET"].map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prof-year" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Target Year</label>
            <input
              id="prof-year"
              type="text"
              value={profile.targetYear}
              onChange={(e) => onUpdateProfile({ ...profile, targetYear: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-mono dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="prof-goal" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Daily MCQ Goal</label>
            <input
              id="prof-goal"
              type="number"
              min={5}
              max={200}
              value={profile.dailyMcqGoal}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  dailyMcqGoal: Math.max(5, Math.min(200, Number(e.target.value) || 25)),
                })
              }
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-mono dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="prof-quiet-start" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Quiet Hours Start</label>
            <input
              id="prof-quiet-start"
              type="time"
              value={profile.quietHoursStart}
              onChange={(e) => onUpdateProfile({ ...profile, quietHoursStart: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-mono dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="prof-quiet-end" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Quiet Hours End</label>
            <input
              id="prof-quiet-end"
              type="time"
              value={profile.quietHoursEnd}
              onChange={(e) => onUpdateProfile({ ...profile, quietHoursEnd: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-mono dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="prof-role" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Workspace Role</label>
            <select
              id="prof-role"
              value={profile.role ?? "student"}
              onChange={(e) =>
                onUpdateProfile({ ...profile, role: e.target.value as UserRole })
              }
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm capitalize dark:border-[#374151] dark:bg-[#0B1120]"
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher (Content Author)</option>
              <option value="admin">Admin (Full CMS)</option>
            </select>
          </div>
          <div>
            <label htmlFor="prof-mins" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Daily Study Goal (min)</label>
            <select
              id="prof-mins"
              value={profile.dailyStudyMinutes ?? 60}
              onChange={(e) =>
                onUpdateProfile({ ...profile, dailyStudyMinutes: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-mono dark:border-[#374151] dark:bg-[#0B1120]"
            >
              <option value={30}>30 min / day</option>
              <option value={60}>60 min / day</option>
              <option value={120}>2 hours / day</option>
              <option value={240}>4 hours / day</option>
            </select>
          </div>
        </div>
      </section>

      {/* Appearance & Language */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
        <div>
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Language & Theme
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Switch bilingual interface copy and reading polarity instantly.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-lg border border-[#E2E6EC] p-0.5 dark:border-[#374151]">
            <button
              type="button"
              onClick={() => onChangeLanguage("en")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                language === "en"
                  ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/45 dark:text-[#93C5FD]"
                  : "text-[#6B7280]"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage("hi")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                language === "hi"
                  ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/45 dark:text-[#93C5FD]"
                  : "text-[#6B7280]"
              }`}
            >
              हिंदी
            </button>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3.5 py-2 text-xs font-medium cursor-pointer dark:border-[#374151]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
        </div>
      </section>

      {/* Accessibility & Display Scaling (Parts 23 & 24) */}
      {onUpdateAccessibility && (
        <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Accessibility & Display
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Adjust reading text size, contrast polarity, and interface animations across the app.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-[#E2E6EC] p-0.5 dark:border-[#374151]" role="group" aria-label="Text size">
              {(
                [
                  ["sm", "Small"],
                  ["md", "Default"],
                  ["lg", "Large"],
                ] as Array<[TextScale, string]>
              ).map(([scale, label]) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => onUpdateAccessibility({ textScale: scale })}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    accessibility.textScale === scale
                      ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/45 dark:text-[#93C5FD]"
                      : "text-[#6B7280]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E6EC] px-4 py-3 text-xs cursor-pointer dark:border-[#1F2937]">
              <span>
                <span className="block font-medium text-[#111827] dark:text-[#F8FAFC]">High Contrast Mode</span>
                <span className="text-[#6B7280] dark:text-[#9CA3AF]">Boost visual contrast for bright study spaces.</span>
              </span>
              <input
                type="checkbox"
                checked={accessibility.highContrast}
                onChange={(e) => onUpdateAccessibility({ highContrast: e.target.checked })}
                className="h-4 w-4 accent-[#1D4ED8]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E6EC] px-4 py-3 text-xs cursor-pointer dark:border-[#1F2937]">
              <span>
                <span className="block font-medium text-[#111827] dark:text-[#F8FAFC]">Reduce Motion</span>
                <span className="text-[#6B7280] dark:text-[#9CA3AF]">Disable smooth scroll and transition animations.</span>
              </span>
              <input
                type="checkbox"
                checked={accessibility.reducedMotion}
                onChange={(e) => onUpdateAccessibility({ reducedMotion: e.target.checked })}
                className="h-4 w-4 accent-[#1D4ED8]"
              />
            </label>
          </div>
        </section>
      )}

      {/* Backup & Restore Vault (Part 16) */}
      <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              <ShieldCheck className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              Digital Backup & Recovery Vault
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              All snapshots include an FNV-1a integrity checksum and schema version (v{APP_RELEASE_INFO.schemaVersion}). Optional AES-GCM passphrase encryption keeps backups private.
            </p>
          </div>
          {lastBackupAt && (
            <span className="text-[11px] font-mono text-[#047857] dark:text-[#34D399]">
              Last backup: {new Date(lastBackupAt).toLocaleString()}
            </span>
          )}
        </div>

        {/* Optional encryption passphrase */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
          <div className="sm:col-span-6">
            <label htmlFor="vault-passphrase" className="flex items-center gap-1 text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Optional Export Passphrase (AES-256-GCM)
            </label>
            <input
              id="vault-passphrase"
              type="password"
              value={vaultPassphrase}
              onChange={(e) => setVaultPassphrase(e.target.value)}
              placeholder="Leave blank for standard checksummed JSON"
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
          <div className="sm:col-span-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                await onExportBackup(vaultPassphrase.trim() || undefined);
                setStatusMessage(
                  vaultPassphrase.trim()
                    ? "Encrypted AES-GCM vault exported securely (passphrase is never stored)."
                    : "Checksummed full backup JSON exported.",
                );
                setVaultPassphrase("");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {vaultPassphrase.trim() ? "Export Encrypted Vault" : "Export Full Backup JSON"}
            </button>

            <label
              htmlFor="vault-restore-input"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-4 py-2 text-xs font-medium text-[#111827] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#F8FAFC]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Restore from File
            </label>
            <input
              id="vault-restore-input"
              type="file"
              accept="application/json"
              onChange={handleFileImport}
              className="sr-only"
            />
          </div>
        </div>

        {/* Partial Restore Selection */}
        <div className="space-y-2 border-t border-[#F1F5F9] pt-3 dark:border-[#1F2937]">
          <p className="text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
            Modules to include during restore:
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
            {BACKUP_SECTION_LABELS.map((sec) => (
              <label key={sec.key} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={restoreSections.includes(sec.key)}
                  onChange={() => toggleSection(sec.key)}
                  className="h-3.5 w-3.5 accent-[#1D4ED8]"
                />
                <span>{sec.label}</span>
              </label>
            ))}
          </div>
        </div>

        {pendingEncryptedRaw && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-xs dark:border-[#1E40AF] dark:bg-[#1E3A8A]/25">
            <label htmlFor="unlock-passphrase" className="sr-only">Vault passphrase</label>
            <input
              id="unlock-passphrase"
              type="password"
              value={unlockPassphrase}
              onChange={(e) => setUnlockPassphrase(e.target.value)}
              placeholder="Enter passphrase to unlock vault..."
              className="flex-1 min-w-[200px] rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs dark:border-[#374151] dark:bg-[#0B1120]"
            />
            <button
              type="button"
              onClick={() => void handleUnlockAndRestore()}
              className="rounded-md bg-[#1D4ED8] px-3 py-1.5 font-semibold text-white cursor-pointer"
            >
              Unlock & Restore
            </button>
            <button
              type="button"
              onClick={() => setPendingEncryptedRaw(null)}
              className="text-[#4B5563] underline cursor-pointer dark:text-[#D1D5DB]"
            >
              Cancel
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] px-3.5 py-2 text-xs font-medium text-[#B91C1C] cursor-pointer hover:bg-[#FEF2F2] dark:border-[#7F1D1D] dark:text-[#FCA5A5] dark:hover:bg-[#450A0A]/40"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Local Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                  setStatusMessage("Local workspace data has been reset to defaults.");
                }}
                className="rounded-lg bg-[#B91C1C] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm Wipe
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs text-[#6B7280] underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {statusMessage && (
          <p className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#111827] dark:bg-[#0B1120] dark:text-[#F8FAFC]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#047857] shrink-0" aria-hidden="true" />
            {statusMessage}
          </p>
        )}
      </section>

      {/* Offline Sync Queue & Maintenance (Part 19) */}
      <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              <RefreshCw className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              Offline Sync Queue & Cache Maintenance
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="font-mono font-semibold">{pendingSyncCount}</span> pending ·{" "}
              <span className="font-mono font-semibold">{syncedCount}</span> synced local operations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onFlushSyncQueue && pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onFlushSyncQueue();
                  setStatusMessage(`Flushed ${pendingSyncCount} pending sync operation(s).`);
                }}
                className="rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Flush Queue
              </button>
            )}
            {onClearSyncedQueue && syncedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClearSyncedQueue();
                  setStatusMessage("Cleared completed sync queue entries.");
                }}
                className="rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium cursor-pointer dark:border-[#374151]"
              >
                Clear Synced
              </button>
            )}
            {onOptimizeStorage && (
              <button
                type="button"
                onClick={() => {
                  const res = onOptimizeStorage();
                  setStatusMessage(res.message);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151]"
              >
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                Optimize & Clean Cache
              </button>
            )}
          </div>
        </div>

        {syncQueue.length > 0 && (
          <ul className="divide-y divide-[#F1F5F9] max-h-40 overflow-y-auto text-xs dark:divide-[#1F2937]">
            {syncQueue.slice(0, 8).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-4 py-2">
                <span className="truncate text-[#374151] dark:text-[#D1D5DB]">
                  <span className="font-mono text-[11px] uppercase text-[#6B7280]">{item.entity}</span> · {item.label}
                </span>
                <span
                  className={`font-medium shrink-0 ${
                    item.status === "synced"
                      ? "text-[#047857] dark:text-[#34D399]"
                      : "text-[#B45309] dark:text-[#FBBF24]"
                  }`}
                >
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Release Info & Feature Flags (Part 17) */}
      {featureFlags && onUpdateFeatureFlags && (
        <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              <Sliders className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              Release Channel & Feature Flags
            </h2>
            <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              App v{APP_RELEASE_INFO.appVersion} · Schema v{APP_RELEASE_INFO.schemaVersion} · Content {APP_RELEASE_INFO.contentVersion} · AI v{APP_RELEASE_INFO.aiEngineVersion}
            </p>
          </div>
          <div className="divide-y divide-[#F1F5F9] dark:divide-[#1F2937]">
            {FLAG_LABELS.map((flag) => (
              <label
                key={flag.key}
                className="flex items-center justify-between gap-4 py-2.5 text-xs cursor-pointer"
              >
                <div>
                  <p className="font-medium text-[#111827] dark:text-[#F8FAFC]">{flag.title}</p>
                  <p className="text-[#6B7280] dark:text-[#9CA3AF]">{flag.detail}</p>
                </div>
                <input
                  type="checkbox"
                  checked={featureFlags[flag.key]}
                  onChange={(e) => onUpdateFeatureFlags({ [flag.key]: e.target.checked })}
                  className="h-4 w-4 accent-[#1D4ED8]"
                />
              </label>
            ))}
          </div>
        </section>
      )}

      {/* Feedback & Bug Report (Part 2 Screen 34 / Part 10) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (fbText.trim().length < 5) return;
          onSubmitFeedback(fbKind, fbText.trim());
          setFbText("");
          setFbSent(true);
          window.setTimeout(() => setFbSent(false), 3000);
        }}
        className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]"
      >
        <div>
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Send Feedback or Report Question Error
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Reports route directly into CMS & Test Builder → Reports for review.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="fb-kind" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Category</label>
            <select
              id="fb-kind"
              value={fbKind}
              onChange={(e) => setFbKind(e.target.value as FeedbackReport["kind"])}
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
            >
              <option value="Feature Request">Feature Request</option>
              <option value="Bug Report">Bug Report</option>
              <option value="Question Error">Question Error</option>
              <option value="Rating">Rating</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="fb-msg" className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">Details</label>
            <input
              id="fb-msg"
              type="text"
              required
              placeholder="Describe the issue, question correction, or suggestion..."
              value={fbText}
              onChange={(e) => setFbText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm dark:border-[#374151] dark:bg-[#0B1120]"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF]"
          >
            Submit Report
          </button>
          {fbSent && (
            <span className="text-xs font-medium text-[#047857] dark:text-[#34D399]">
              Saved to CMS Reports queue.
            </span>
          )}
        </div>
      </form>

      {/* Design Tokens & Privacy Transparency (Parts 23 & 24) */}
      <section className="space-y-4 rounded-xl border border-[#E2E6EC] bg-white p-6 dark:border-[#1F2937] dark:bg-[#111827]">
        <div>
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Privacy Transparency & Design Tokens
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Study attempts, bookmarks, notes, custom prompts, and settings remain local in your browser. Only explicit AI Tutor, Question Lab, and Answer Grader requests reach Gemini via our server gateway — API keys never leave the server.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {DESIGN_TOKEN_SWATCHES.map((sw) => (
            <div
              key={sw.name}
              className="rounded-lg border border-[#E2E6EC] p-2.5 text-[11px] dark:border-[#1F2937]"
            >
              <div
                className="h-6 w-full rounded-md border border-black/10"
                style={{ backgroundColor: sw.hex }}
                aria-hidden="true"
              />
              <p className="mt-2 font-medium text-[#111827] dark:text-[#F8FAFC]">{sw.name}</p>
              <p className="font-mono text-[10px] text-[#6B7280]">{sw.hex}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
