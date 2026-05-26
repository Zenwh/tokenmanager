import { invoke } from "@tauri-apps/api/core";

export interface ShrimpaiLoginUser {
  id: number;
  username: string;
  display_name: string;
  role: number;
}

export interface ShrimpaiLoggedIn {
  user: ShrimpaiLoginUser;
  access_token: string;
}

export interface ShrimpaiSelf {
  id: number;
  username: string;
  display_name: string;
  email: string;
  /** 剩余 quota（单位是 New API 内部的 quota 单位，500000 ≈ $1 USD） */
  quota: number;
  /** 已用 quota */
  used_quota: number;
  request_count: number;
  group: string;
  access_token: string;
}

export interface ShrimpaiLogStat {
  /** 区间内消耗 quota */
  quota: number;
  rpm: number;
  tpm: number;
  token: number;
}

export interface ShrimpaiQuotaDataPoint {
  id: number;
  user_id: number;
  username: string;
  model_name: string;
  /** 日时间戳（秒） */
  created_at: number;
  token_used: number;
  count: number;
  quota: number;
}

export interface ShrimpaiLogItem {
  id: number;
  created_at: number;
  model_name: string;
  token_name: string;
  prompt_tokens: number;
  completion_tokens: number;
  quota: number;
  content: string;
  type: number;
}

export interface ShrimpaiLogsPage {
  items: ShrimpaiLogItem[];
  total: number;
  page: number;
  page_size: number;
}

/** 一条用户 API key（key 字段是脱敏的） */
export interface ShrimpaiTokenItem {
  id: number;
  name: string;
  key: string;
  /** 1=enabled, 2=disabled, 3=expired */
  status: number;
  created_time: number;
  accessed_time: number;
  /** -1 表示永不过期 */
  expired_time: number;
  remain_quota: number;
  used_quota: number;
  unlimited_quota: boolean;
  group: string;
}

export interface ShrimpaiTokensPage {
  items: ShrimpaiTokenItem[];
  total: number;
  page: number;
  page_size: number;
}

/** quota 单位转 USD（New API 默认 500000 = $1） */
export const QUOTA_PER_USD = 500_000;
export const QUOTA_PER_CNY = QUOTA_PER_USD / 7.2;

export function quotaToUsd(q: number): number {
  return q / QUOTA_PER_USD;
}

export function quotaToCny(q: number): number {
  return q / QUOTA_PER_CNY;
}

export const shrimpaiApi = {
  async login(username: string, password: string): Promise<ShrimpaiLoggedIn> {
    return invoke<ShrimpaiLoggedIn>("shrimpai_login", { username, password });
  },
  async self(): Promise<ShrimpaiSelf> {
    return invoke<ShrimpaiSelf>("shrimpai_self");
  },
  async logStat(days = 30): Promise<ShrimpaiLogStat> {
    return invoke<ShrimpaiLogStat>("shrimpai_log_stat", { days });
  },
  async dataSelf(days = 7): Promise<ShrimpaiQuotaDataPoint[]> {
    return invoke<ShrimpaiQuotaDataPoint[]>("shrimpai_data_self", { days });
  },
  async logs(opts?: {
    page?: number;
    pageSize?: number;
    days?: number;
    modelName?: string;
  }): Promise<ShrimpaiLogsPage> {
    return invoke<ShrimpaiLogsPage>("shrimpai_logs", {
      page: opts?.page,
      pageSize: opts?.pageSize,
      days: opts?.days,
      modelName: opts?.modelName,
    });
  },
  async tokens(page = 1, pageSize = 50): Promise<ShrimpaiTokensPage> {
    return invoke<ShrimpaiTokensPage>("shrimpai_tokens", { page, pageSize });
  },
  async tokenKey(id: number): Promise<string> {
    return invoke<string>("shrimpai_token_key", { id });
  },
  async logout(): Promise<void> {
    return invoke<void>("shrimpai_logout");
  },
};
