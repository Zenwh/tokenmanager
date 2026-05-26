/**
 * Mock quota & usage data for stepProxy home page.
 * Deterministic so the demo numbers feel stable across reloads.
 */

import type { AppId } from "@/lib/api";

export interface QuotaSummary {
  tierName: string;
  tierBadge: string;
  periodLabel: string;
  resetsAt: string;
  tokensUsed: number;
  tokensTotal: number;
  requestsThisPeriod: number;
  avgLatencyMs: number;
}

export interface AgentUsage {
  appId: AppId;
  enabled: boolean;
  tokensUsed: number;
  tokensCap: number;
  requests: number;
  lastUsedAt: string;
}

export interface DailyUsage {
  date: string;
  tokens: number;
  requests: number;
}

export interface KeyInfo {
  id: string;
  prefix: string;
  maskedSecret: string;
  createdAt: string;
  lastUsedAt: string;
}

export interface PersonalBalance {
  balance: number;
  currency: string;
  spentThisMonth: number;
  spentLastMonth: number;
  lastTopupAt: string;
  lastTopupAmount: number;
  costPerKToken: number;
}

export const QUOTA_SUMMARY: QuotaSummary = {
  tierName: "企业版 · Team Plan",
  tierBadge: "TEAM",
  periodLabel: "2026 年 5 月",
  resetsAt: "2026-06-01",
  tokensUsed: 4_213_507,
  tokensTotal: 10_000_000,
  requestsThisPeriod: 12_438,
  avgLatencyMs: 612,
};

export const AGENT_USAGE: AgentUsage[] = [
  {
    appId: "claude",
    enabled: true,
    tokensUsed: 1_840_220,
    tokensCap: 4_000_000,
    requests: 5_201,
    lastUsedAt: "2025-05-23 10:42",
  },
  {
    appId: "claude-desktop",
    enabled: true,
    tokensUsed: 612_900,
    tokensCap: 2_000_000,
    requests: 1_038,
    lastUsedAt: "2025-05-22 18:05",
  },
  {
    appId: "codex",
    enabled: true,
    tokensUsed: 988_412,
    tokensCap: 2_000_000,
    requests: 3_115,
    lastUsedAt: "2025-05-23 09:11",
  },
  {
    appId: "gemini",
    enabled: true,
    tokensUsed: 462_300,
    tokensCap: 1_500_000,
    requests: 1_872,
    lastUsedAt: "2025-05-23 08:33",
  },
  {
    appId: "opencode",
    enabled: true,
    tokensUsed: 217_900,
    tokensCap: 1_000_000,
    requests: 824,
    lastUsedAt: "2025-05-22 14:50",
  },
  {
    appId: "openclaw",
    enabled: false,
    tokensUsed: 0,
    tokensCap: 500_000,
    requests: 0,
    lastUsedAt: "—",
  },
  {
    appId: "hermes",
    enabled: false,
    tokensUsed: 91_775,
    tokensCap: 500_000,
    requests: 388,
    lastUsedAt: "2025-05-19 11:02",
  },
];

export const RECENT_DAYS: DailyUsage[] = [
  { date: "05-17", tokens: 412_000, requests: 1_120 },
  { date: "05-18", tokens: 538_000, requests: 1_504 },
  { date: "05-19", tokens: 376_000, requests: 998 },
  { date: "05-20", tokens: 621_000, requests: 1_780 },
  { date: "05-21", tokens: 712_000, requests: 1_982 },
  { date: "05-22", tokens: 803_000, requests: 2_245 },
  { date: "05-23", tokens: 751_000, requests: 2_109 },
];

export const KEY_INFO: KeyInfo = {
  id: "key_01H8R3M",
  prefix: "sk-step-",
  maskedSecret: "sk-step-•••••••••••••••••••••cF9q",
  createdAt: "2025-04-12",
  lastUsedAt: "2 分钟前",
};

export const PERSONAL_BALANCE: PersonalBalance = {
  balance: 128.5,
  currency: "¥",
  spentThisMonth: 42.36,
  spentLastMonth: 61.08,
  lastTopupAt: "2025-05-10",
  lastTopupAmount: 100,
  costPerKToken: 0.012,
};

export function formatTokens(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
}

export function quotaPercent(used: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((used / total) * 100));
}
