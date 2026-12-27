import { ArrowRight, Bell, CheckCheck, Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import type { AppNotification, AppView, NotificationPrefs } from "../types/exam";

interface NotificationsViewProps {
  notifications: AppNotification[];
  prefs?: NotificationPrefs;
  onToggleRead: (id: string) => void;
  onMarkAllRead: () => void;
  onGenerateSmartReminders?: () => number;
  onToggleCategoryPref?: (category: AppNotification["category"]) => void;
  onNavigate: (view: AppView) => void;
}

const CATEGORIES: Array<"All" | AppNotification["category"]> = [
  "All",
  "Exam Alert",
  "Revision",
  "Current Affairs",
  "Achievement",
];

export function NotificationsView({
  notifications,
  prefs,
  onToggleRead,
  onMarkAllRead,
  onGenerateSmartReminders,
  onToggleCategoryPref,
  onNavigate,
}: NotificationsViewProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"All" | AppNotification["category"]>("All");
  const [notice, setNotice] = useState<string | null>(null);

  const visibleNotifications = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notifications.filter((n) => {
      if (prefs && prefs.enabledCategories[n.category] === false) return false;
      if (category !== "All" && n.category !== category) return false;
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.body.toLowerCase().includes(q) &&
        !n.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [notifications, search, category, prefs]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5 dark:border-[#1F2937]">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            Inbox & Smart Reminders
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            {unreadCount} unread alert{unreadCount === 1 ? "" : "s"} covering revision schedules, daily digests, and broadcasts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onGenerateSmartReminders && (
            <button
              type="button"
              onClick={() => {
                const added = onGenerateSmartReminders();
                setNotice(
                  added > 0
                    ? `Generated ${added} new smart reminder${added === 1 ? "" : "s"} from your live study history.`
                    : "All smart reminders for today are already up to date.",
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#1E40AF] dark:bg-[#2563EB]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh Smart Reminders
            </button>
          )}

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:bg-[#111827] dark:text-[#F8FAFC]"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark All Read
            </button>
          )}
        </div>
      </div>

      {notice && (
        <p className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-xs font-medium text-[#1E3A8A] dark:border-[#1E40AF] dark:bg-[#1E3A8A]/25 dark:text-[#BFDBFE]">
          {notice}
        </p>
      )}

      {/* Search & Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[#EAECEF] p-1 dark:bg-[#1F2937]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                category === cat
                  ? "bg-white text-[#111827] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]"
                  : "text-[#4B5563] dark:text-[#9CA3AF]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
          <label htmlFor="inbox-search" className="sr-only">
            Search notifications
          </label>
          <input
            id="inbox-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search alerts..."
            className="w-full rounded-lg border border-[#D1D5DB] bg-white pl-8 pr-3 py-2 text-xs dark:border-[#374151] dark:bg-[#111827]"
          />
        </div>
      </div>

      {/* Category Preferences */}
      {prefs && onToggleCategoryPref && (
        <section className="flex flex-wrap items-center gap-4 rounded-xl border border-[#E2E6EC] bg-white px-5 py-3 text-xs dark:border-[#1F2937] dark:bg-[#111827]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#374151] dark:text-[#D1D5DB]">
            <Bell className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
            Channels:
          </span>
          {(["Exam Alert", "Revision", "Current Affairs", "Achievement"] as const).map((cat) => (
            <label key={cat} className="inline-flex items-center gap-1.5 cursor-pointer text-[#4B5563] dark:text-[#9CA3AF]">
              <input
                type="checkbox"
                checked={prefs.enabledCategories[cat] !== false}
                onChange={() => onToggleCategoryPref(cat)}
                className="h-3.5 w-3.5 accent-[#1D4ED8]"
              />
              <span>{cat}</span>
            </label>
          ))}
        </section>
      )}

      {visibleNotifications.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-10 text-center text-sm text-[#6B7280] dark:border-[#374151] dark:bg-[#111827] dark:text-[#9CA3AF]">
          No alerts match your current search or channel filter.
        </p>
      ) : (
        <div className="divide-y divide-[#E2E6EC] rounded-xl border border-[#E2E6EC] bg-white dark:divide-[#1F2937] dark:border-[#1F2937] dark:bg-[#111827]">
          {visibleNotifications.map((n) => (
            <article
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-4 p-5 ${
                n.read ? "opacity-75" : ""
              }`}
            >
              <div className="space-y-1 max-w-2xl">
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {n.category} · {n.date} · {n.read ? "Read" : "Unread"}
                </p>
                <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {n.title}
                </h2>
                <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">{n.body}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {n.targetView && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!n.read) onToggleRead(n.id);
                      onNavigate(n.targetView!);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer dark:text-[#60A5FA]"
                  >
                    Open
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleRead(n.id)}
                  className="rounded-lg border border-[#D1D5DB] px-2.5 py-1.5 text-xs font-medium text-[#374151] cursor-pointer hover:bg-[#F9FAFB] dark:border-[#374151] dark:text-[#D1D5DB]"
                >
                  {n.read ? "Mark Unread" : "Mark Read"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
