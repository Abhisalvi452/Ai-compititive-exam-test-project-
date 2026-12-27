import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import type {
  ChoiceDecisionAnswer,
  NoulDecisionAnswer,
  ScoreDecisionAnswer,
} from "../types/exam";
import {
  formatDecisionLabel,
  getNormalizedScore,
  getSortedProbabilities,
  getTopScoreLevel,
} from "../utils/decisionParsing";

export function ApiErrorBanner({
  message,
  code,
}: {
  message: string;
  code?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold">
            {code === "MISSING_API_KEY"
              ? "Server API Key Not Configured"
              : code === "UNSAFE_INPUT"
                ? "Security Check Blocked Request"
                : "Evaluation Request Failed"}
          </p>
          <p className="text-sm leading-relaxed opacity-90">{message}</p>
        </div>
      </div>
    </div>
  );
}

export function NoulCheckRow({
  label,
  description,
  answer,
}: {
  label: string;
  description: string;
  answer: NoulDecisionAnswer;
}) {
  const pct = Math.round(answer.noul * 100);
  const confPct = Math.round(answer.confidence * 100);
  const status =
    answer.noul >= 0.7 ? "pass" : answer.noul >= 0.45 ? "borderline" : "fail";

  return (
    <div className="border-b border-[#E2E6EC] py-4 last:border-b-0 dark:border-[#1F2937]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
            {label}
          </p>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            {description}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {status === "pass" ? (
            <CheckCircle2 className="h-4 w-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
          ) : status === "borderline" ? (
            <HelpCircle className="h-4 w-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
          ) : (
            <XCircle className="h-4 w-4 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
          )}
          <span className="font-mono text-sm font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
            {pct}% yes
          </span>
          <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
            · {confPct}% conf
          </span>
        </div>
      </div>

      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB] dark:bg-[#1F2937]">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            status === "pass"
              ? "bg-[#047857] dark:bg-[#10B981]"
              : status === "borderline"
                ? "bg-[#D97706] dark:bg-[#F59E0B]"
                : "bg-[#B91C1C] dark:bg-[#EF4444]"
          }`}
          style={{ width: `${Math.max(2, pct)}%` }}
        />
      </div>
    </div>
  );
}

export function ChoiceDistributionCard({
  title,
  answer,
  maxItems = 5,
}: {
  title: string;
  answer: ChoiceDecisionAnswer;
  maxItems?: number;
}) {
  const sorted = getSortedProbabilities(answer.probabilities).slice(0, maxItems);
  const topLabel = formatDecisionLabel(answer.choice);
  const confPct = Math.round(answer.confidence * 100);

  return (
    <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1F2937] dark:bg-[#111827]">
      <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">{title}</p>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <p className="font-display text-lg font-semibold leading-snug text-[#111827] dark:text-[#F8FAFC]">
          {topLabel}
        </p>
        <span className="font-mono text-xs font-medium tabular-nums whitespace-nowrap shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]">
          {confPct}% prob
        </span>
      </div>

      <div className="mt-4 space-y-2.5">
        {sorted.map(({ key, probability }) => {
          const pct = Math.round(probability * 100);
          const isTop = key === answer.choice;
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`truncate ${
                    isTop
                      ? "font-semibold text-[#111827] dark:text-[#F8FAFC]"
                      : "text-[#4B5563] dark:text-[#9CA3AF]"
                  }`}
                >
                  {formatDecisionLabel(key)}
                </span>
                <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-[#4B5563] dark:text-[#9CA3AF]">
                  {pct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F6] dark:bg-[#1F2937]">
                <div
                  className={`h-full rounded-full ${
                    isTop
                      ? "bg-[#1D4ED8] dark:bg-[#3B82F6]"
                      : "bg-[#94A3B8] dark:bg-[#475569]"
                  }`}
                  style={{ width: `${Math.max(1, pct)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ScoreRubricCard({
  title,
  answer,
  criteria,
}: {
  title: string;
  answer: ScoreDecisionAnswer;
  criteria: string[];
}) {
  const maxIndex = Math.max(1, criteria.length - 1);
  const normalized = getNormalizedScore(answer, criteria.length);
  const topLevel = getTopScoreLevel(answer);
  const topProbPct = Math.round(topLevel.probability * 100);

  return (
    <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1F2937] dark:bg-[#111827]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">{title}</p>
          <p className="mt-1 font-display text-lg font-semibold leading-snug text-[#111827] dark:text-[#F8FAFC]">
            {topLevel.label}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-mono text-xl font-semibold tabular-nums whitespace-nowrap text-[#1D4ED8] dark:text-[#60A5FA]">
            {answer.score.toFixed(2)}
            <span className="text-sm font-normal text-[#6B7280] dark:text-[#9CA3AF]">
              /{maxIndex}
            </span>
          </p>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums whitespace-nowrap">
            {topProbPct}% top level
          </p>
        </div>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EEF2F6] dark:bg-[#1F2937]">
        <div
          className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300 dark:bg-[#3B82F6]"
          style={{ width: `${Math.max(4, Math.round(normalized * 100))}%` }}
        />
      </div>

      <div className="mt-4 space-y-2.5">
        {criteria.map((desc, idx) => {
          const prob = answer.probabilities[String(idx)] ?? 0;
          const pct = Math.round(prob * 100);
          const heading = desc.split(":")[0]?.trim() || `Level ${idx + 1}`;
          const isMostLikely = String(idx) === topLevel.levelIndex;
          return (
            <div key={idx} className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={
                    isMostLikely
                      ? "font-semibold text-[#111827] dark:text-[#F8FAFC]"
                      : "text-[#6B7280] dark:text-[#9CA3AF]"
                  }
                  title={desc}
                >
                  {idx}. {heading}
                </span>
                <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-[#4B5563] dark:text-[#9CA3AF]">
                  {pct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F6] dark:bg-[#1F2937]">
                <div
                  className={`h-full rounded-full ${
                    isMostLikely
                      ? "bg-[#1D4ED8] dark:bg-[#3B82F6]"
                      : "bg-[#CBD5E1] dark:bg-[#475569]"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
