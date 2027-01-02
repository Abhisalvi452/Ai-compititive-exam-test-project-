import { Menu, X } from "lucide-react";
import { useState } from "react";
import type { AppLanguage, AppView } from "../types/exam";
import { UI_COPY } from "../data/i18n";

interface TopNavProps {
  activeView: AppView;
  language: AppLanguage;
  onNavigate: (view: AppView) => void;
  onQuickStartTest: () => void;
}

export function TopNav({
  activeView,
  language,
  onNavigate,
  onQuickStartTest,
}: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const copy = UI_COPY[language];

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: "dashboard", label: copy.nav.dashboard },
    { id: "quizbot", label: language === "hi" ? "क्विज़बॉट" : "QuizBot" },
    { id: "tests", label: copy.nav.tests },
    { id: "tutor", label: language === "hi" ? "AI ट्यूटर" : "AI Tutor" },
    { id: "lab", label: copy.nav.lab },
    { id: "analytics", label: language === "hi" ? "विश्लेषण" : "Analytics" },
  ];

  const isNavActive = (id: AppView) => {
    if (activeView === id) return true;
    if (id === "tests" && (activeView === "exam_session" || activeView === "results")) {
      return true;
    }
    return false;
  };

  const handleNav = (id: AppView) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E6EC] bg-white/95 backdrop-blur-sm dark:border-[#1F2937] dark:bg-[#0B1120]/95">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8">
        <button
          type="button"
          onClick={() => handleNav("dashboard")}
          className="font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded dark:text-[#F8FAFC]"
        >
          {copy.brand}
        </button>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded ${
                  active
                    ? "text-[#1D4ED8] dark:text-[#60A5FA]"
                    : "text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#F8FAFC]"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#1D4ED8] dark:bg-[#60A5FA]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onQuickStartTest}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] dark:focus-visible:ring-offset-[#0B1120]"
          >
            {copy.ctaStartTest}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-[#E2E6EC] text-[#374151] cursor-pointer hover:bg-[#F3F4F6] dark:border-[#374151] dark:text-[#E5E7EB] dark:hover:bg-[#1F2937]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#E2E6EC] bg-white px-5 py-3 md:hidden dark:border-[#1F2937] dark:bg-[#0B1120]"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex items-center rounded-lg px-3 py-2.5 text-left text-sm font-medium cursor-pointer ${
                    active
                      ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E3A8A]/30 dark:text-[#93C5FD]"
                      : "text-[#374151] hover:bg-[#F3F4F6] dark:text-[#D1D5DB] dark:hover:bg-[#1F2937]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onQuickStartTest();
              }}
              className="mt-2 w-full rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#1E40AF] dark:bg-[#2563EB]"
            >
              {copy.ctaStartTest}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
