import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProviderIcon } from "@/components/ProviderIcon";
import { Monitor, Terminal } from "lucide-react";
import type { AppId } from "@/lib/api";
import { formatTokens } from "@/lib/mock/quota";
import { quotaToCny } from "@/lib/shrimpai/api";
import { useShrimpaiDataSelf } from "@/lib/shrimpai/queries";
import { getSession } from "@/lib/mock/auth";
import type { ShrimpaiQuotaDataPoint } from "@/lib/shrimpai/api";
import { cn } from "@/lib/utils";

const APP_DISPLAY: Record<AppId, { name: string; icon: string }> = {
  claude: { name: "Claude Code", icon: "claude" },
  "claude-desktop": { name: "Claude Desktop", icon: "claude" },
  codex: { name: "Codex", icon: "openai" },
  gemini: { name: "Gemini", icon: "gemini" },
  opencode: { name: "OpenCode", icon: "opencode" },
  openclaw: { name: "OpenClaw", icon: "openclaw" },
  hermes: { name: "Hermes", icon: "hermes" },
};

const APP_BADGE: Partial<Record<AppId, typeof Monitor>> = {
  claude: Terminal,
  "claude-desktop": Monitor,
};

const APPS_ORDER: AppId[] = [
  "claude",
  "claude-desktop",
  "codex",
  "gemini",
  "opencode",
  "openclaw",
  "hermes",
];

/** 把模型名归类到 AppId */
function classifyModel(model: string): AppId | null {
  const m = model.toLowerCase();
  if (
    m.startsWith("claude-") ||
    m.includes("opus") ||
    m.includes("sonnet") ||
    m.includes("haiku")
  )
    return "claude";
  if (
    m.startsWith("gpt-") ||
    m.startsWith("o1") ||
    m.startsWith("o3") ||
    m.startsWith("codex") ||
    m.includes("davinci")
  )
    return "codex";
  if (m.startsWith("gemini")) return "gemini";
  // 其它未归类的暂时给 opencode（最通用 OpenAI compat）
  if (m) return "opencode";
  return null;
}

interface AggregatedByAgent {
  tokens: number;
  requests: number;
  quota: number;
  models: Set<string>;
}

function aggregateByAgent(
  data: ShrimpaiQuotaDataPoint[],
): Record<AppId, AggregatedByAgent> {
  const out: Record<string, AggregatedByAgent> = {};
  for (const row of data) {
    const app = classifyModel(row.model_name);
    if (!app) continue;
    if (!out[app]) {
      out[app] = { tokens: 0, requests: 0, quota: 0, models: new Set() };
    }
    out[app].tokens += row.token_used;
    out[app].requests += row.count;
    out[app].quota += row.quota;
    out[app].models.add(row.model_name);
  }
  return out as Record<AppId, AggregatedByAgent>;
}

interface AgentUsageGridProps {
  onSelectAgent: (appId: AppId) => void;
}

export function AgentUsageGrid({ onSelectAgent }: AgentUsageGridProps) {
  const isPersonal = getSession()?.accountType === "personal";
  const data = useShrimpaiDataSelf(30, isPersonal);
  const aggregated = useMemo(
    () => (data.data ? aggregateByAgent(data.data) : ({} as Record<AppId, AggregatedByAgent>)),
    [data.data],
  );
  const maxTokens = useMemo(() => {
    const values = Object.values(aggregated).map((a) => a.tokens);
    return Math.max(...values, 1);
  }, [aggregated]);

  return (
    <div>
      <div className="flex items-baseline justify-between mb-3">
        <h3 className="text-base font-semibold">Agent 用量</h3>
        <span className="text-xs text-muted-foreground">
          {data.isLoading
            ? "加载中…"
            : data.error
              ? "加载失败：" + data.error.message
              : "近 30 天 · 来自 shrimpai.cc"}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {APPS_ORDER.map((appId) => {
          const meta = APP_DISPLAY[appId];
          const Badge2 = APP_BADGE[appId];
          const agg = aggregated[appId];
          const tokens = agg?.tokens ?? 0;
          const requests = agg?.requests ?? 0;
          const cost = agg ? quotaToCny(agg.quota) : 0;
          const enabled = tokens > 0;
          const widthPct = enabled
            ? Math.max(4, Math.round((tokens / maxTokens) * 100))
            : 0;
          return (
            <Card
              key={appId}
              onClick={() => onSelectAgent(appId)}
              className={cn(
                "p-4 cursor-pointer transition-all hover:border-primary/50 hover:shadow-md",
                !enabled && "opacity-60",
              )}
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="relative shrink-0">
                  <ProviderIcon icon={meta.icon} name={meta.name} size={32} />
                  {Badge2 && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded bg-card border border-border flex items-center justify-center">
                      <Badge2 className="w-2.5 h-2.5" strokeWidth={2.5} />
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{meta.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {enabled ? (
                      <Badge
                        variant="outline"
                        className="text-[10px] h-4 px-1.5 border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                      >
                        {agg!.models.size} 个模型
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-[10px] h-4 px-1.5 text-muted-foreground"
                      >
                        未使用
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatTokens(tokens)} tokens
                  </span>
                  <span className="text-xs font-medium tabular-nums">
                    {enabled ? `¥${cost.toFixed(2)}` : "—"}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                <span>{requests.toLocaleString()} 次调用</span>
                {agg && agg.models.size > 0 && (
                  <span
                    className="truncate ml-2 font-mono text-[10px]"
                    title={[...agg.models].join(", ")}
                  >
                    {[...agg.models][0]}
                    {agg.models.size > 1 ? "…" : ""}
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
