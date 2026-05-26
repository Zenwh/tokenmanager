import { useQuery } from "@tanstack/react-query";
import {
  shrimpaiApi,
  type ShrimpaiSelf,
  type ShrimpaiLogStat,
  type ShrimpaiQuotaDataPoint,
  type ShrimpaiTokensPage,
} from "./api";

export function useShrimpaiSelf(enabled = true) {
  return useQuery<ShrimpaiSelf, Error>({
    queryKey: ["shrimpai", "self"],
    queryFn: () => shrimpaiApi.self(),
    enabled,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useShrimpaiLogStat(days = 30, enabled = true) {
  return useQuery<ShrimpaiLogStat, Error>({
    queryKey: ["shrimpai", "logStat", days],
    queryFn: () => shrimpaiApi.logStat(days),
    enabled,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useShrimpaiDataSelf(days = 7, enabled = true) {
  return useQuery<ShrimpaiQuotaDataPoint[], Error>({
    queryKey: ["shrimpai", "dataSelf", days],
    queryFn: () => shrimpaiApi.dataSelf(days),
    enabled,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useShrimpaiTokens(enabled = true) {
  return useQuery<ShrimpaiTokensPage, Error>({
    queryKey: ["shrimpai", "tokens"],
    queryFn: () => shrimpaiApi.tokens(),
    enabled,
    staleTime: 60_000,
    retry: 1,
  });
}
