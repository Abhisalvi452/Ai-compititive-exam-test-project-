import {
  BarChart3,
  Bell,
  Bookmark,
  BookOpen,
  Bot,
  ClipboardCheck,
  Compass,
  Database,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Newspaper,
  Search,
  Send,
  Settings,
  ShieldCheck,
} from "lucide-react";
import type { AppLanguage, AppView } from "../types/exam";

interface WorkspaceSidebarProps {
  activeView: AppView;
  language: AppLanguage;
  unreadNotifications: number;
  bookmarkCount?: number;
  onNavigate: (view: AppView) => void;
  onOpenSearch: () => void;
}

interface NavGroup {
  label: string;
  items: Array<{
    id: AppView;
    label: string;
    labelHi: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }>;
}

export function WorkspaceSidebar({
  activeView,
  language,
  unreadNotifications,
  bookmarkCount = 0,
  onNavigate,
  onOpenSearch,
}: WorkspaceSidebarProps) {
  const groups: NavGroup[] = [
    {
      label: language === "hi" ? "अध्ययन" : "Study",
      items: [
        { id: "dashboard", label: "Dashboard", labelHi: "डैशबोर्ड", icon: LayoutDashboard },
        { id: "quizbot", label: "QuizBot Cloud", labelHi: "क्विज़बॉट क्लाउड", icon: Send },
        { id: "journey", label: "Study Journey", labelHi: "अध्ययन यात्रा", icon: Compass },
        { id: "exams", label: "All Exams", labelHi: "सभी परीक्षाएं", icon: GraduationCap },
        { id: "tests", label: "Mock Tests", labelHi: "मॉक टेस्ट", icon: ClipboardCheck },
        { id: "packs", label: "Notes & Downloads", labelHi: "नोट्स व पैक", icon: BookOpen },
        { id: "affairs", label: "Current Affairs", labelHi: "करेंट अफेयर्स", icon: Newspaper },
        { id: "flashcards", label: "Flashcards", labelHi: "फ्लैशकार्ड", icon: Layers },
        {
          id: "bookmarks",
          label: "Bookmarks",
          labelHi: "बुकमार्क",
          icon: Bookmark,
          count: bookmarkCount,
        },
      ],
    },
    {
      label: language === "hi" ? "AI सहायक" : "AI Studio",
      items: [
        { id: "tutor", label: "AI Tutor & Mentor", labelHi: "AI ट्यूटर", icon: Bot },
        { id: "lab", label: "Question Audit Lab", labelHi: "प्रश्न ऑडिट लैब", icon: ShieldCheck },
        { id: "grader", label: "Mains Answer Grader", labelHi: "उत्तर मूल्यांकन", icon: FileText },
      ],
    },
    {
      label: language === "hi" ? "विश्लेषण व प्रबंधन" : "Insights & Admin",
      items: [
        { id: "analytics", label: "Analytics & Streaks", labelHi: "विश्लेषण व स्ट्रीक", icon: BarChart3 },
        { id: "cms", label: "CMS & Test Builder", labelHi: "CMS व टेस्ट बिल्डर", icon: Database },
        {
          id: "inbox",
          label: "Inbox & Reminders",
          labelHi: "सूचनाएं",
          icon: Bell,
          count: unreadNotifications,
        },
        { id: "settings", label: "Profile & Vault", labelHi: "प्रोफ़ाइल व बैकअप", icon: Settings },
      ],
    },
  ];

  const isSelected = (id: AppView) => {
    if (activeView === id) return true;
    if (id === "tests" && (activeView === "exam_session" || activeView === "results")) {
      return true;
    }
    return false;
  };

  return (
    <>
      {/* Desktop persistent left workspace rail */}
      <aside
        aria-label="Workspace modules"
        className="hidden lg:block w-[224px] shrink-0"
      >
        <div className="sticky top-24 space-y-6">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex w-full items-center justify-between rounded-lg border border-[#E2E6EC] bg-white px-3 py-2 text-xs text-[#6B7280] cursor-pointer transition-colors hover:border-[#CBD5E1] hover:text-[#111827] dark:border-[#1F2937] dark:bg-[#111827] dark:text-[#9CA3AF] dark:hover:border-[#374151] dark:hover:text-[#F8FAFC]"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{language === "hi" ? "खोजें..." : "Search all..."}</span>
            </span>
            <kbd className="font-mono text-[10px] text-[#9CA3AF]">Ctrl K</kbd>
          </button>

          {groups.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-2.5 pb-1 text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                {group.label}
              </p>
              <nav className="space-y-0.5" aria-label={group.label}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isSelected(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium cursor-pointer transition-colors ${
                        active
                          ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/35 dark:text-[#93C5FD]"
                          : "text-[#374151] hover:bg-[#EAECEF] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:bg-[#1F2937] dark:hover:text-[#F8FAFC]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {language === "hi" ? item.labelHi : item.label}
                        </span>
                      </span>
                      {typeof item.count === "number" && item.count > 0 && (
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </aside>

      {/* Mobile/tablet horizontal module bar */}
      <div className="flex lg:hidden items-center gap-2 overflow-x-auto border-b border-[#E2E6EC] pb-3 -mx-5 px-5 sm:mx-0 sm:px-0 dark:border-[#1F2937]">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search knowledge base"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E6EC] bg-white text-[#374151] cursor-pointer dark:border-[#374151] dark:bg-[#111827] dark:text-[#E5E7EB]"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        {groups
          .flatMap((g) => g.items)
          .map((item) => {
            const active = isSelected(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-[#1D4ED8] text-white dark:bg-[#2563EB]"
                    : "border border-[#E2E6EC] bg-white text-[#374151] dark:border-[#374151] dark:bg-[#111827] dark:text-[#D1D5DB]"
                }`}
              >
                {language === "hi" ? item.labelHi : item.label}
              </button>
            );
          })}
      </div>
    </>
  );
}
