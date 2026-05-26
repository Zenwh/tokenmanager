import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Zap, Clock } from "lucide-react";
import {
  QUOTA_SUMMARY,
  formatTokens,
  quotaPercent,
} from "@/lib/mock/quota";

export function QuotaCard() {
  const q = QUOTA_SUMMARY;
  const pct = quotaPercent(q.tokensUsed, q.tokensTotal);

  return (
    <Card className="p-6 bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-blue-950/30 dark:via-card dark:to-purple-950/20 border-border/60">
      <div className="flex items-start justify-between gap-6 flex-wrap">
        <div className="flex-1 min-w-[300px]">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-primary" />
            <Badge variant="secondary" className="font-mono text-xs">
              {q.tierBadge}
            </Badge>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight mb-1">
            {q.tierName}
          </h2>
          <p className="text-sm text-muted-foreground">
            {q.periodLabel} · 下次重置 {q.resetsAt}
          </p>

          <div className="mt-6">
            <div className="flex items-baseline justify-between mb-2">
              <div>
                <span className="text-2xl font-semibold tabular-nums">
                  {formatTokens(q.tokensUsed)}
                </span>
                <span className="text-sm text-muted-foreground ml-2">
                  / {formatTokens(q.tokensTotal)} tokens
                </span>
              </div>
              <div className="text-sm font-medium text-foreground">
                {pct}%
              </div>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-purple-600 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-6 shrink-0">
          <StatBlock
            icon={<Zap className="w-4 h-4" />}
            label="本月请求"
            value={q.requestsThisPeriod.toLocaleString()}
          />
          <StatBlock
            icon={<Clock className="w-4 h-4" />}
            label="平均延迟"
            value={`${q.avgLatencyMs} ms`}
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
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-muted-foreground text-xs mb-1">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}
