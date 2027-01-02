import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  FolderOpen,
  Lock,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
} from "lucide-react";

const DEFAULT_WORKER_URL = "https://ai-exam-studio-api.abhisalvi452.workers.dev";
const BOT_USERNAME = "QuizAbhiBot";

interface CloudQuiz {
  id: string;
  quizKey: string;
  title: string;
  folderPath: string;
  totalQuestions: number;
  negativeMarking?: number;
  locked?: boolean;
  paid?: boolean;
  addedAt?: number;
  updatedAt?: number;
}

interface QuizQuestion {
  question_en?: string;
  question_hi?: string;
  question?: string;
  options_en?: string[];
  options_hi?: string[];
  options?: string[];
  correct_index: number;
  explanation_en?: string;
  explanation?: string;
}

interface DailyItem {
  exam: string;
  subject: string;
  chapter: string;
  qCount: number;
  frequency?: "daily" | "custom_days" | "weekly";
  days?: number[];
  timeIST?: string;
  lang?: string;
  enabled?: boolean;
}

type HubTab = "quizzes" | "test" | "requests" | "dups" | "create" | "sched" | "admin";
type TestMode = "rt" | "ex" | "pl";

export function QuizBotHubView() {
  const [workerUrl, setWorkerUrl] = useState(() => localStorage.getItem("aiesp_worker_url") || DEFAULT_WORKER_URL);
  const [token, setToken] = useState(() => localStorage.getItem("aiesp_token") || "");
  const [adminSecret, setAdminSecret] = useState(() => localStorage.getItem("aiesp_admin_secret") || "");
  const [user, setUser] = useState<{ id: string; first_name?: string; username?: string } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [pendingInvite, setPendingInvite] = useState<boolean>(false);
  const [tab, setTab] = useState<HubTab>("quizzes");
  const [status, setStatus] = useState<{ msg: string; err?: boolean } | null>(null);
  const [showAuthBox, setShowAuthBox] = useState(false);
  const [loginSession, setLoginSession] = useState<string | null>(null);
  const pollTimer = useRef<number | null>(null);

  // Data state
  const [quizzes, setQuizzes] = useState<CloudQuiz[]>([]);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name" | "qs">("newest");
  const [requests, setRequests] = useState<Array<{ id: number; topic: string; userName: string }>>([]);
  const [reqTopic, setReqTopic] = useState("");

  // Live Test state
  const [testState, setTestState] = useState<{
    quiz: CloudQuiz;
    qs: QuizQuestion[];
    mode: TestMode;
    idx: number;
    answers: Record<number, number>;
    submitted: boolean;
  } | null>(null);

  // Admin: Duplicates
  const [dupGroups, setDupGroups] = useState<Array<{ hash: string; count: number; items: CloudQuiz[] }>>([]);
  const [selectedDups, setSelectedDups] = useState<Record<string, boolean>>({});

  // Admin: AI & Upload
  const [aiBaseUrl, setAiBaseUrl] = useState("");
  const [aiKey, setAiKey] = useState("");
  const [aiModel, setAiModel] = useState("");
  const [aiFolder, setAiFolder] = useState("General");
  const [aiTitle, setAiTitle] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [rawJson, setRawJson] = useState("");

  // Admin: Daily Scheduler
  const [channelInfo, setChannelInfo] = useState("Channel not set");
  const [dailyEnabled, setDailyEnabled] = useState(false);
  const [dailyItems, setDailyItems] = useState<DailyItem[]>([]);
  const [cronAiBase, setCronAiBase] = useState("");
  const [cronAiModel, setCronAiModel] = useState("");
  const [cronAiKey, setCronAiKey] = useState("");
  const [schExam, setSchExam] = useState("MPPSC");
  const [schSubj, setSchSubj] = useState("Polity");
  const [schChap, setSchChap] = useState("Fundamental Rights");
  const [schCount, setSchCount] = useState(20);
  const [schFreq, setSchFreq] = useState<"daily" | "custom_days" | "weekly">("daily");
  const [schTime, setSchTime] = useState("06:00");
  const [schDays, setSchDays] = useState<number[]>([1, 3, 5]);

  // Admin: Broadcast & Admins
  const [bcText, setBcText] = useState("");
  const [bcQuizKey, setBcQuizKey] = useState("");
  const [bcTarget, setBcTarget] = useState<"users" | "channel">("users");
  const [invUid, setInvUid] = useState("");
  const [adminsData, setAdminsData] = useState<{ superAdminId: string; admins: number[]; invites: Array<{ userId: number }> } | null>(null);

  const apiBase = workerUrl.replace(/\/+$/, "");

  const hdrs = (jsonBody = false, extra: Record<string, string> = {}) => {
    const h: Record<string, string> = { ...extra };
    if (token) h["Authorization"] = `Bearer ${token}`;
    if (adminSecret) h["X-Admin-Secret"] = adminSecret;
    if (jsonBody) h["Content-Type"] = "application/json";
    return h;
  };

  const notify = (msg: string, err = false) => setStatus({ msg, err });

  const loadAll = async (admFlag = isAdmin) => {
    try {
      const calls: Promise<any>[] = [
        fetch(`${apiBase}/api/v1/quizzes`, { headers: hdrs() }).then((r) => r.json()),
        fetch(`${apiBase}/api/v1/requests`, { headers: hdrs() }).then((r) => r.json()),
      ];
      if (admFlag) {
        calls.push(fetch(`${apiBase}/api/v1/channel/status`, { headers: hdrs() }).then((r) => r.json()));
        calls.push(fetch(`${apiBase}/api/v1/dailyquiz/config`, { headers: hdrs() }).then((r) => r.json()));
        calls.push(fetch(`${apiBase}/api/v1/admins`, { headers: hdrs() }).then((r) => r.json()));
      }
      const [qr, rqr, cr, dr, ar] = await Promise.all(calls);
      if (qr?.ok) setQuizzes(qr.quizzes || []);
      if (rqr?.ok) setRequests(rqr.requests || []);
      if (admFlag && cr?.ok) {
        setChannelInfo(
          cr.data?.configured
            ? `📢 ${cr.data.channel.name || cr.data.channel.username || cr.data.channel.chatId} (${cr.data.postCount} posts)`
            : "📢 Channel not set",
        );
      }
      if (admFlag && dr?.ok) {
        const cfg = dr.data.config || { enabled: false, items: [] };
        setDailyEnabled(!!cfg.enabled);
        setDailyItems(cfg.items || []);
        if (cfg.aiConfig) {
          setCronAiBase(cfg.aiConfig.baseUrl || "");
          setCronAiModel(cfg.aiConfig.model || "");
        }
      }
      if (admFlag && ar?.ok) setAdminsData(ar.data);
    } catch (e: any) {
      notify(e?.message || "Load error", true);
    }
  };

  const checkSession = async (tok = token, sec = adminSecret) => {
    if (!tok && !sec) {
      setUser(null);
      setIsAdmin(false);
      return;
    }
    try {
      const h: Record<string, string> = {};
      if (tok) h["Authorization"] = `Bearer ${tok}`;
      if (sec) h["X-Admin-Secret"] = sec;
      const r = await fetch(`${apiBase}/api/auth/me`, { headers: h });
      const d = await r.json();
      if (d.ok) {
        setUser(d.user);
        setIsAdmin(!!d.isAdmin);
        setPendingInvite(!!d.pendingInvite);
        await loadAll(!!d.isAdmin);
      } else {
        setUser(null);
        setIsAdmin(false);
      }
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    checkSession();
    return () => {
      if (pollTimer.current) window.clearTimeout(pollTimer.current);
    };
  }, []);

  const startOneTapTelegramLogin = () => {
    const sid = `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setLoginSession(sid);
    window.open(`https://t.me/${BOT_USERNAME}?start=login_${encodeURIComponent(sid)}`, "_blank");
    notify("Telegram me Start dabayein — app automatically login ho jayega...");
    const poll = async () => {
      try {
        const r = await fetch(`${apiBase}/auth/telegram/poll?session=${encodeURIComponent(sid)}`);
        const d = await r.json();
        if (d.status === "approved" && d.token) {
          localStorage.setItem("aiesp_token", d.token);
          setToken(d.token);
          setLoginSession(null);
          notify("✅ Telegram Login Approved!");
          await checkSession(d.token, adminSecret);
          return;
        }
      } catch {}
      pollTimer.current = window.setTimeout(poll, 2000);
    };
    poll();
  };

  const groupedQuizzes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = quizzes.filter(
      (x) => !q || `${x.title} ${x.folderPath} ${x.quizKey}`.toLowerCase().includes(q),
    );
    list.sort((a, b) => {
      if (sortBy === "name") return String(a.title || "").localeCompare(String(b.title || ""));
      if (sortBy === "oldest") return (a.addedAt || a.updatedAt || 0) - (b.addedAt || b.updatedAt || 0);
      if (sortBy === "qs") return (b.totalQuestions || 0) - (a.totalQuestions || 0);
      return (b.updatedAt || b.addedAt || 0) - (a.updatedAt || a.addedAt || 0);
    });
    const map = new Map<string, CloudQuiz[]>();
    for (const item of list) {
      const fp = item.folderPath || "General";
      if (!map.has(fp)) map.set(fp, []);
      map.get(fp)!.push(item);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [quizzes, search, sortBy]);

  const startTest = async (key: string, mode: TestMode) => {
    notify("Loading quiz...");
    const r = await fetch(`${apiBase}/api/v1/quizzes/${encodeURIComponent(key)}`, { headers: hdrs() });
    const d = await r.json();
    if (!d.ok || !d.data?.questions?.length) return notify(d.error || "Failed to load quiz", true);
    setTestState({ quiz: d.data, qs: d.data.questions, mode, idx: 0, answers: {}, submitted: false });
    setTab("test");
    setStatus(null);
  };

  const downloadQuizJson = async (key: string) => {
    const r = await fetch(`${apiBase}/api/v1/quizzes/${encodeURIComponent(key)}`, { headers: hdrs() });
    const d = await r.json();
    if (!d.ok) return notify("Download failed", true);
    const blob = new Blob(
      [JSON.stringify({ title: d.data.title, folder_path: d.data.folderPath, questions: d.data.questions }, null, 2)],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${key}.json`;
    a.click();
  };

  const editQuiz = async (q: CloudQuiz) => {
    const folderPath = window.prompt("Naya Folder:", q.folderPath || "General");
    if (folderPath === null) return;
    const title = window.prompt("Naya Title:", q.title || "");
    if (title === null) return;
    const r = await fetch(`${apiBase}/api/v1/quizzes/${encodeURIComponent(q.quizKey)}/update`, {
      method: "POST",
      headers: hdrs(true),
      body: JSON.stringify({ folderPath: folderPath.trim(), title: title.trim() }),
    });
    const d = await r.json();
    notify(d.ok ? "✅ Quiz updated" : d.error || "Update failed", !d.ok);
    loadAll();
  };

  const toggleFlag = async (q: CloudQuiz, kind: "lock" | "paid") => {
    const body: Record<string, any> = kind === "lock" ? { locked: !q.locked } : { paid: !q.paid };
    if (kind === "lock" && !q.locked) {
      const pw = window.prompt("Password set karein:");
      if (!pw) return;
      body.password = pw;
    }
    const r = await fetch(`${apiBase}/api/v1/quizzes/${encodeURIComponent(q.quizKey)}/flags`, {
      method: "POST",
      headers: hdrs(true),
      body: JSON.stringify(body),
    });
    const d = await r.json();
    notify(d.ok ? "✅ Updated" : d.error || "Failed", !d.ok);
    loadAll();
  };

  const deleteQuiz = async (key: string) => {
    if (!window.confirm("Delete quiz & channel post?")) return;
    const r = await fetch(`${apiBase}/api/v1/quizzes/${encodeURIComponent(key)}/delete`, {
      method: "POST",
      headers: hdrs(true),
      body: "{}",
    });
    const d = await r.json();
    notify(d.ok ? "🗑 Quiz deleted" : d.error || "Failed", !d.ok);
    loadAll();
  };

  return (
    <div className="space-y-4 text-slate-100">
      {/* Header Card */}
      <div className="rounded-2xl border border-slate-700/50 bg-slate-900/75 p-4 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold">💎 QuizAbhiBot Cloud Hub</h2>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" /> Admin Detected
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              {user
                ? `Logged in: ${user.first_name || user.id}${user.username ? ` (@${user.username})` : ""}`
                : "Telegram se 1-Tap login karein — Admin auto-detect hoga"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!user && (
              <button
                onClick={startOneTapTelegramLogin}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
              >
                <Send className="h-3.5 w-3.5" /> 1-Tap Telegram Login
              </button>
            )}
            <button
              onClick={() => setShowAuthBox((v) => !v)}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700"
            >
              ⚙️ Settings / Token
            </button>
            <button
              onClick={() => loadAll()}
              className="rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs hover:bg-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {pendingInvite && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
            <span className="text-xs font-medium text-emerald-200">🛡 Aapko Admin Invite mila hai!</span>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  await fetch(`${apiBase}/api/v1/admins/respond`, {
                    method: "POST",
                    headers: hdrs(true),
                    body: JSON.stringify({ accept: true }),
                  });
                  checkSession();
                }}
                className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold"
              >
                ✅ Accept
              </button>
              <button
                onClick={async () => {
                  await fetch(`${apiBase}/api/v1/admins/respond`, {
                    method: "POST",
                    headers: hdrs(true),
                    body: JSON.stringify({ accept: false }),
                  });
                  setPendingInvite(false);
                }}
                className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold"
              >
                ❌ Decline
              </button>
            </div>
          </div>
        )}

        {showAuthBox && (
          <div className="mt-3 grid gap-2 border-t border-slate-800 pt-3 sm:grid-cols-3">
            <input
              value={workerUrl}
              onChange={(e) => setWorkerUrl(e.target.value)}
              placeholder="Worker URL"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs"
            />
            <input
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Bearer Token (auto-filled on login)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs"
            />
            <input
              type="password"
              value={adminSecret}
              onChange={(e) => setAdminSecret(e.target.value)}
              placeholder="Admin Secret (optional)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs"
            />
            <div className="flex gap-2 sm:col-span-3">
              <button
                onClick={() => {
                  localStorage.setItem("aiesp_worker_url", workerUrl.trim());
                  localStorage.setItem("aiesp_token", token.trim());
                  localStorage.setItem("aiesp_admin_secret", adminSecret.trim());
                  checkSession(token.trim(), adminSecret.trim());
                  setShowAuthBox(false);
                }}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold"
              >
                Save & Connect
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem("aiesp_token");
                  localStorage.removeItem("aiesp_admin_secret");
                  setToken("");
                  setAdminSecret("");
                  setUser(null);
                  setIsAdmin(false);
                }}
                className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold"
              >
                Logout
              </button>
            </div>
          </div>
        )}

        {status && (
          <div className={`mt-2 text-xs font-medium ${status.err ? "text-rose-400" : "text-emerald-400"}`}>
            {status.msg}
          </div>
        )}
        {loginSession && (
          <div className="mt-1 text-xs text-sky-300">Waiting for @QuizAbhiBot confirmation ({loginSession})...</div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["quizzes", "📚 Quizzes", false],
            ["test", "🎮 Live Test", false],
            ["requests", "📩 Requests", false],
            ["dups", "🧹 Duplicates", true],
            ["create", "✨ AI & Upload", true],
            ["sched", "🗓 Daily AI", true],
            ["admin", "📢 Broadcast & Admins", true],
          ] as Array<[HubTab, string, boolean]>
        )
          .filter(([, , adm]) => !adm || isAdmin)
          .map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                tab === id
                  ? "border-blue-400 bg-blue-600/30 text-white"
                  : "border-slate-700/60 bg-slate-900/60 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
      </div>

      {/* TAB: QUIZZES */}
      {tab === "quizzes" && (
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="🔍 Search folder, title, or quizKey..."
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="qs">Sort: Most Questions</option>
            </select>
          </div>

          {groupedQuizzes.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center text-xs text-slate-400">
              {user ? "Koi quiz nahi mila." : "Quizzes dekhne ke liye upar 1-Tap Telegram Login karein."}
            </div>
          ) : (
            groupedQuizzes.map(([folder, items]) => (
              <details key={folder} open className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
                <summary className="flex cursor-pointer items-center justify-between text-sm font-bold text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <FolderOpen className="h-4 w-4 text-amber-400" /> {folder}
                  </span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-sky-300">{items.length}</span>
                </summary>
                <div className="mt-2 divide-y divide-slate-800">
                  {items.map((x) => (
                    <div key={x.quizKey} className="py-2.5">
                      <div className="font-semibold text-slate-100">{x.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="rounded bg-slate-800 px-2 py-0.5">❓ {x.totalQuestions} Qs</span>
                        {x.locked && <span className="rounded bg-amber-500/20 px-2 py-0.5 text-amber-300">🔒 Locked</span>}
                        {x.paid && <span className="rounded bg-purple-500/20 px-2 py-0.5 text-purple-300">💳 Paid</span>}
                        <code className="rounded bg-slate-950 px-1.5 py-0.5 text-slate-300">{x.quizKey}</code>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <button onClick={() => startTest(x.quizKey, "rt")} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold">
                          ⚡ Real-Time
                        </button>
                        <button onClick={() => startTest(x.quizKey, "ex")} className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold">
                          📝 Exam
                        </button>
                        <button onClick={() => startTest(x.quizKey, "pl")} className="rounded-lg bg-slate-700 px-2.5 py-1 text-xs font-semibold">
                          📊 Poll
                        </button>
                        <button onClick={() => downloadQuizJson(x.quizKey)} className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs">
                          <Download className="h-3 w-3" /> JSON
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => {
                                navigator.clipboard?.writeText(x.quizKey);
                                notify(`Copied ID: ${x.quizKey}`);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs"
                            >
                              <Copy className="h-3 w-3" /> ID
                            </button>
                            <button onClick={() => editQuiz(x)} className="rounded-lg bg-slate-800 px-2 py-1 text-xs">
                              ✏️ Edit
                            </button>
                            <button onClick={() => toggleFlag(x, "lock")} className="rounded-lg bg-amber-600/80 px-2 py-1 text-xs">
                              {x.locked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                            </button>
                            <button onClick={() => toggleFlag(x, "paid")} className="rounded-lg bg-amber-600/80 px-2 py-1 text-xs">
                              {x.paid ? "🆓" : "💳"}
                            </button>
                            <button onClick={() => deleteQuiz(x.quizKey)} className="rounded-lg bg-rose-600 px-2 py-1 text-xs">
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            ))
          )}
        </div>
      )}

      {/* TAB: LIVE TEST (3 MODES) */}
      {tab === "test" && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          {!testState ? (
            <div className="text-xs text-slate-400">Quizzes tab se ⚡ Real-Time, 📝 Exam, ya 📊 Poll choose karein.</div>
          ) : testState.submitted ? (
            (() => {
              let right = 0, wrong = 0, skip = 0;
              testState.qs.forEach((q, i) => {
                if (testState.answers[i] === undefined) skip++;
                else if (testState.answers[i] === q.correct_index) right++;
                else wrong++;
              });
              const score = (right - wrong * Number(testState.quiz.negativeMarking || 0)).toFixed(2);
              return (
                <div className="space-y-3">
                  <h3 className="text-base font-bold">🏁 {testState.quiz.title} — Result</h3>
                  <p className="text-sm">✅ {right} | ❌ {wrong} | ⏭ {skip} | 🎯 Score: <b>{score}</b></p>
                  <button onClick={() => setTab("quizzes")} className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold">
                    ⬅ Back to Quizzes
                  </button>
                </div>
              );
            })()
          ) : (
            (() => {
              const { qs, idx, mode, answers } = testState;
              const q = qs[idx];
              const qTxt = q.question_en || q.question || "";
              const opts = q.options_en || q.options || [];
              const chosen = answers[idx];
              const showAns = (mode === "rt" || mode === "pl") && chosen !== undefined;
              return (
                <div className="space-y-3">
                  <div className="flex justify-between text-xs text-sky-300">
                    <span>{mode === "rt" ? "⚡ Real-Time" : mode === "ex" ? "📝 Exam" : "📊 Poll"}</span>
                    <span>Q {idx + 1} / {qs.length}</span>
                  </div>
                  <div className="font-semibold">{qTxt}</div>
                  {q.question_hi && q.question_hi !== qTxt && <div className="text-xs text-slate-400">{q.question_hi}</div>}
                  <div className="space-y-2">
                    {opts.map((o, i) => {
                      let cls = "border-slate-700 bg-slate-800/80";
                      if (showAns) {
                        if (i === q.correct_index) cls = "border-emerald-500 bg-emerald-600/30";
                        else if (i === chosen) cls = "border-rose-500 bg-rose-600/30";
                      } else if (i === chosen) cls = "border-blue-500 bg-blue-600/30";
                      return (
                        <button
                          key={i}
                          onClick={() => {
                            const next = { ...testState, answers: { ...testState.answers, [idx]: i } };
                            setTestState(next);
                            if (mode === "pl" && idx < qs.length - 1) {
                              window.setTimeout(() => setTestState((s) => (s && s.idx === idx ? { ...s, idx: idx + 1 } : s)), 650);
                            }
                          }}
                          className={`w-full rounded-xl border px-3 py-2 text-left text-xs font-medium ${cls}`}
                        >
                          {String.fromCharCode(65 + i)}. {o} {q.options_hi?.[i] && q.options_hi[i] !== o ? `/ ${q.options_hi[i]}` : ""}
                        </button>
                      );
                    })}
                  </div>
                  {showAns && (q.explanation_en || q.explanation) && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
                      💡 {q.explanation_en || q.explanation}
                    </div>
                  )}
                  <div className="flex justify-between pt-2">
                    <div className="flex gap-2">
                      {idx > 0 && (
                        <button onClick={() => setTestState({ ...testState, idx: idx - 1 })} className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs">
                          ⬅ Prev
                        </button>
                      )}
                      {idx < qs.length - 1 && (
                        <button onClick={() => setTestState({ ...testState, idx: idx + 1 })} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs">
                          Next ➡
                        </button>
                      )}
                    </div>
                    <button onClick={() => setTestState({ ...testState, submitted: true })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold">
                      🏁 Submit
                    </button>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* TAB: REQUESTS */}
      {tab === "requests" && (
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <div className="flex gap-2">
            <input
              value={reqTopic}
              onChange={(e) => setReqTopic(e.target.value)}
              placeholder="Topic request karein..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs"
            />
            <button
              onClick={async () => {
                if (!reqTopic.trim()) return;
                const r = await fetch(`${apiBase}/api/v1/requests`, {
                  method: "POST",
                  headers: hdrs(true),
                  body: JSON.stringify({ topic: reqTopic.trim() }),
                });
                const d = await r.json();
                notify(d.ok ? "✅ Request sent" : d.error || "Failed", !d.ok);
                setReqTopic("");
                loadAll();
              }}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold"
            >
              Send
            </button>
          </div>
          <div className="divide-y divide-slate-800">
            {requests.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2 text-xs">
                <span><b>#{r.id}</b> {r.topic} <span className="text-slate-400">({r.userName})</span></span>
                {isAdmin && (
                  <button
                    onClick={async () => {
                      await fetch(`${apiBase}/api/v1/requests/${r.id}/resolve`, { method: "POST", headers: hdrs(true), body: "{}" });
                      loadAll();
                    }}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs"
                  >
                    <CheckCircle2 className="inline h-3 w-3" /> Resolve
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: DUPLICATES (ADMIN) */}
      {tab === "dups" && isAdmin && (
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={async () => {
                const r = await fetch(`${apiBase}/api/v1/quizzes/duplicates`, { headers: hdrs() });
                const d = await r.json();
                if (d.ok) { setDupGroups(d.groups || []); notify(`Found ${d.totalDuplicates} duplicates`); }
              }}
              className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold"
            >
              🔍 Scan Duplicates
            </button>
            <button
              onClick={() => {
                const next: Record<string, boolean> = {};
                dupGroups.forEach((g) => g.items.forEach((it, idx) => { if (idx > 0) next[it.quizKey] = true; }));
                setSelectedDups(next);
              }}
              className="rounded-xl bg-slate-700 px-3 py-1.5 text-xs font-semibold"
            >
              ☑ Select Extra
            </button>
            <button
              onClick={async () => {
                const keys = Object.keys(selectedDups).filter((k) => selectedDups[k]);
                if (!keys.length) return;
                const r = await fetch(`${apiBase}/api/v1/quizzes/bulk-delete`, {
                  method: "POST",
                  headers: hdrs(true),
                  body: JSON.stringify({ quizKeys: keys }),
                });
                const d = await r.json();
                notify(d.ok ? `🗑 Deleted ${d.deletedCount}` : "Failed", !d.ok);
                setSelectedDups({});
                loadAll();
              }}
              className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold"
            >
              🗑 Bulk Delete
            </button>
          </div>
          {dupGroups.map((g) => (
            <div key={g.hash} className="rounded-xl border border-slate-800 p-2.5 text-xs">
              <div className="mb-1 text-slate-400">Group ({g.count} copies)</div>
              {g.items.map((it, idx) => (
                <label key={it.quizKey} className="mt-1 flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={!!selectedDups[it.quizKey]}
                    onChange={(e) => setSelectedDups({ ...selectedDups, [it.quizKey]: e.target.checked })}
                  />
                  <span>{it.title} ({it.folderPath}) <code>{it.quizKey}</code> {idx === 0 ? "⭐ Oldest" : ""}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* TAB: AI & UPLOAD (ADMIN) */}
      {tab === "create" && isAdmin && (
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <h3 className="text-sm font-bold"><Sparkles className="inline h-4 w-4 text-amber-400" /> AI .json Generator & Upload</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={aiBaseUrl} onChange={(e) => setAiBaseUrl(e.target.value)} placeholder="Custom AI Base URL (optional)" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs" />
            <input type="password" value={aiKey} onChange={(e) => setAiKey(e.target.value)} placeholder="AI Key (optional)" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs" />
            <input value={aiModel} onChange={(e) => setAiModel(e.target.value)} placeholder="Model (optional)" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs" />
            <input value={aiFolder} onChange={(e) => setAiFolder(e.target.value)} placeholder="Folder" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs" />
            <input value={aiTitle} onChange={(e) => setAiTitle(e.target.value)} placeholder="Title" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs" />
            <input value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} placeholder="Topic / Prompt" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs" />
          </div>
          <button
            onClick={async () => {
              notify("⏳ Generating AI JSON...");
              const extra: Record<string, string> = {};
              if (aiBaseUrl.trim()) extra["X-AI-Base-Url"] = aiBaseUrl.trim();
              if (aiKey.trim()) extra["X-AI-Key"] = aiKey.trim();
              if (aiModel.trim()) extra["X-AI-Model"] = aiModel.trim();
              const prompt = `Generate strict JSON {"title":"${aiTitle || "AI Quiz"}","folder_path":"${aiFolder || "General"}","questions":[{"question_en":"...","question_hi":"...","options_en":["...","...","...","..."],"options_hi":["...","...","...","..."],"correct_index":0,"explanation_en":"...","explanation_hi":"..."}]} for: ${aiTopic}`;
              const r = await fetch(`${apiBase}/api/v1/ai/tutor`, { method: "POST", headers: hdrs(true, extra), body: JSON.stringify({ prompt, system: "Strict JSON only." }) });
              const d = await r.json();
              if (d.ok) { setRawJson(d.text || ""); notify("✅ Generated! Review & Save."); } else notify(d.error || "Failed", true);
            }}
            className="rounded-xl bg-purple-600 px-3 py-1.5 text-xs font-semibold"
          >
            ✨ Generate JSON
          </button>
          <textarea
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            rows={5}
            placeholder='{"title":"...","folder_path":"...","questions":[...]}'
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs"
          />
          <button
            onClick={async () => {
              try {
                const body = JSON.parse(rawJson);
                const r = await fetch(`${apiBase}/api/v1/quizzes`, { method: "POST", headers: hdrs(true), body: JSON.stringify(body) });
                const d = await r.json();
                notify(d.ok ? `✅ Saved: ${d.data.quizKey}` : d.error || "Failed", !d.ok);
                loadAll();
              } catch {
                notify("Invalid JSON", true);
              }
            }}
            className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold"
          >
            💾 Save & Post to Bot
          </button>
        </div>
      )}

      {/* TAB: SCHEDULER (ADMIN) */}
      {tab === "sched" && isAdmin && (
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-300">{channelInfo} | Daily: <b>{dailyEnabled ? "ON" : "OFF"}</b></div>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const r = await fetch(`${apiBase}/api/v1/dailyquiz/config`, { method: "POST", headers: hdrs(true), body: JSON.stringify({ enabled: !dailyEnabled }) });
                  if ((await r.json()).ok) loadAll();
                }}
                className="rounded-lg bg-slate-700 px-3 py-1 text-xs font-semibold"
              >
                Toggle ON/OFF
              </button>
              <button
                onClick={async () => {
                  notify("⏳ Generating daily quiz...");
                  const r = await fetch(`${apiBase}/api/v1/cron/daily-quiz`, { method: "POST", headers: hdrs(true), body: "{}" });
                  const d = await r.json();
                  notify(d.ok ? `✅ Ready: ${d.data?.title}` : d.error || "Failed", !d.ok);
                  loadAll();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold"
              >
                <Play className="h-3 w-3" /> Generate Now
              </button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input value={cronAiBase} onChange={(e) => setCronAiBase(e.target.value)} placeholder="Cron AI Base URL" className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs" />
            <input value={cronAiModel} onChange={(e) => setCronAiModel(e.target.value)} placeholder="Cron Model" className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs" />
            <input type="password" value={cronAiKey} onChange={(e) => setCronAiKey(e.target.value)} placeholder="Cron AI Key" className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs" />
          </div>
          <button
            onClick={async () => {
              const aiConfig: Record<string, string> = { baseUrl: cronAiBase.trim(), model: cronAiModel.trim() };
              if (cronAiKey.trim()) aiConfig.apiKey = cronAiKey.trim();
              const r = await fetch(`${apiBase}/api/v1/dailyquiz/config`, { method: "POST", headers: hdrs(true), body: JSON.stringify({ aiConfig }) });
              notify((await r.json()).ok ? "✅ Cron AI saved" : "Failed");
            }}
            className="rounded-lg bg-slate-700 px-3 py-1 text-xs font-semibold"
          >
            💾 Save Cron AI
          </button>
          <div className="grid gap-2 border-t border-slate-800 pt-3 sm:grid-cols-3">
            <input value={schExam} onChange={(e) => setSchExam(e.target.value)} placeholder="Exam" className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs" />
            <input value={schSubj} onChange={(e) => setSchSubj(e.target.value)} placeholder="Subject" className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs" />
            <input value={schChap} onChange={(e) => setSchChap(e.target.value)} placeholder="Chapter" className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs" />
            <input type="number" value={schCount} onChange={(e) => setSchCount(Number(e.target.value))} className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs" />
            <select value={schFreq} onChange={(e) => setSchFreq(e.target.value as any)} className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs">
              <option value="daily">Daily</option>
              <option value="custom_days">Custom Days</option>
              <option value="weekly">Weekly</option>
            </select>
            <input value={schTime} onChange={(e) => setSchTime(e.target.value)} placeholder="IST HH:MM" className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs" />
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
              <label key={d} className="inline-flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={schDays.includes(i)}
                  onChange={(e) => setSchDays((prev) => (e.target.checked ? [...prev, i] : prev.filter((x) => x !== i)))}
                />
                {d}
              </label>
            ))}
          </div>
          <button
            onClick={async () => {
              const items = [...dailyItems, { exam: schExam, subject: schSubj, chapter: schChap, qCount: schCount, frequency: schFreq, timeIST: schTime, days: schDays, lang: "both", enabled: true }];
              await fetch(`${apiBase}/api/v1/dailyquiz/config`, { method: "POST", headers: hdrs(true), body: JSON.stringify({ items }) });
              loadAll();
            }}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold"
          >
            ➕ Add Schedule
          </button>
          <div className="divide-y divide-slate-800">
            {dailyItems.map((it, idx) => (
              <div key={idx} className="flex items-center justify-between py-2 text-xs">
                <span><b>{it.exam}/{it.subject}/{it.chapter}</b> ({it.qCount}Q, {it.frequency || "daily"} @ {it.timeIST || "06:00"})</span>
                <button
                  onClick={async () => {
                    const items = dailyItems.filter((_, i) => i !== idx);
                    await fetch(`${apiBase}/api/v1/dailyquiz/config`, { method: "POST", headers: hdrs(true), body: JSON.stringify({ items }) });
                    loadAll();
                  }}
                  className="rounded bg-rose-600 px-2 py-0.5 text-xs"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: BROADCAST & ADMINS (ADMIN) */}
      {tab === "admin" && isAdmin && (
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <textarea
            value={bcText}
            onChange={(e) => setBcText(e.target.value)}
            rows={3}
            placeholder="Telegram broadcast message..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={bcQuizKey} onChange={(e) => setBcQuizKey(e.target.value)} placeholder="Optional Quiz Key" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs" />
            <select value={bcTarget} onChange={(e) => setBcTarget(e.target.value as any)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs">
              <option value="users">All Bot Users</option>
              <option value="channel">Backup Channel</option>
            </select>
          </div>
          <button
            onClick={async () => {
              const r = await fetch(`${apiBase}/api/v1/admin/broadcast`, { method: "POST", headers: hdrs(true), body: JSON.stringify({ text: bcText, quizKey: bcQuizKey, target: bcTarget }) });
              const d = await r.json();
              notify(d.ok ? `📢 Sent: ${d.sent}/${d.total}` : d.error || "Failed", !d.ok);
            }}
            className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold"
          >
            📢 Send Broadcast
          </button>

          <div className="border-t border-slate-800 pt-3">
            <div className="flex gap-2">
              <input value={invUid} onChange={(e) => setInvUid(e.target.value)} placeholder="Telegram User ID to invite as Admin" className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs" />
              <button
                onClick={async () => {
                  const r = await fetch(`${apiBase}/api/v1/admins/invite`, { method: "POST", headers: hdrs(true), body: JSON.stringify({ userId: invUid.trim() }) });
                  const d = await r.json();
                  notify(d.ok ? "📩 Invite sent" : d.error || "Failed", !d.ok);
                  loadAll();
                }}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold"
              >
                Invite Admin
              </button>
            </div>
            {adminsData && (
              <div className="mt-2 text-xs text-slate-400">
                Super Admin: <code>{adminsData.superAdminId}</code> | Admins: {(adminsData.admins || []).join(", ") || "None"}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
