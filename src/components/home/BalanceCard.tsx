import { useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Wallet, TrendingDown, Zap, Plus, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  useShrimpaiSelf,
  useShrimpaiLogStat,
} from "@/lib/shrimpai/queries";
import { quotaToCny } from "@/lib/shrimpai/api";
import { clearSession } from "@/lib/mock/auth";
import { settingsApi } from "@/lib/api";

export function BalanceCard() {
  const selfQuery = useShrimpaiSelf();
  const monthStat = useShrimpaiLogStat(30);

  const errorMsg = (e: unknown): string => {
    if (!e) return "";
    if (typeof e === "string") return e;
    if (e instanceof Error) return e.message;
    return String(e);
  };
  const selfErrMsg = errorMsg(selfQuery.error);
  const monthErrMsg = errorMsg(monthStat.error);
  const sessionExpired =
    /未登录|unauthor/i.test(selfErrMsg) ||
    /未登录|unauthor/i.test(monthErrMsg);

  useEffect(() => {
    if (sessionExpired) {
      toast.error("会话已过期，请重新登录");
      clearSession();
    }
  }, [sessionExpired]);

  useEffect(() => {
    if (selfQuery.error) {
      console.error("[shrimpai] self failed:", selfQuery.error);
    }
    if (monthStat.error) {
      console.error("[shrimpai] logStat failed:", monthStat.error);
    }
  }, [selfQuery.error, monthStat.error]);

  const balance = selfQuery.data ? quotaToCny(selfQuery.data.quota) : 0;
  const spentThisMonth = monthStat.data ? quotaToCny(monthStat.data.quota) : 0;
  const requests = monthStat.data?.token ?? selfQuery.data?.request_count ?? 0;
  const isLoading = selfQuery.isLoading || monthStat.isLoading;
  const error = selfQuery.error || monthStat.error;

  return (
    <Card className="p-6 bg-gradient-to-br from-emerald-50 via-white to-blue-50 dark:from-emerald-950/30 dark:via-card dark:to-blue-950/20 border-border/60">
      <div className="flex items-start justify-between gap-6 flex-wrap">
        <div className="flex-1 min-w-[300px]">
          <div className="flex items-center gap-2 mb-2">
            <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <Badge variant="secondary" className="font-mono text-xs">
              按量计费
            </Badge>
            <Badge variant="outline" className="text-[10px] h-5 px-1.5">
              ShrimpAI
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mb-1">账户余额</p>
          <div className="flex items-baseline gap-2 mb-1 min-h-[44px]">
            {isLoading ? (
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            ) : error ? (
              <div className="flex items-start gap-2 text-sm text-destructive">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium">加载失败</div>
                  <div className="text-xs text-muted-foreground mt-0.5 font-mono">
                    {selfErrMsg || monthErrMsg}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      selfQuery.refetch();
                      monthStat.refetch();
                    }}
                    className="text-xs text-primary hover:underline mt-1"
                  >
                    重试
                  </button>
                </div>
              </div>
            ) : (
              <span className="text-4xl font-semibold tabular-nums">
                ¥{balance.toFixed(2)}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            实时数据 · shrimpai.cc
          </p>

          <div className="mt-5 flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                void settingsApi.openExternal("https://shrimpai.cc/wallet");
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              充值
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void settingsApi.openExternal(
                  "https://shrimpai.cc/dashboard/overview",
                )
              }
            >
              账单明细
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-4 shrink-0 sm:flex-row sm:gap-6">
          <StatBlock
            icon={<TrendingDown className="w-4 h-4" />}
            label="近 30 天消耗"
            value={isLoading ? "…" : `¥${spentThisMonth.toFixed(2)}`}
            sub={
              monthStat.data
                ? `${monthStat.data.token.toLocaleString()} tokens`
                : undefined
            }
          />
          <StatBlock
            icon={<Zap className="w-4 h-4" />}
            label="累计请求"
            value={isLoading ? "…" : requests.toLocaleString()}
            sub={
              selfQuery.data?.group ? `分组 ${selfQuery.data.group}` : undefined
            }
          />
        </div>
      </div>
    </Card>
  );
}

function StatBlock({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-muted-foreground text-xs mb-1">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
      {sub && (
        <div className="text-[11px] mt-0.5 text-muted-foreground">{sub}</div>
      )}
    </div>
  );
}
