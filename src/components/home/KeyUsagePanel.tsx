import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Loader2,
  Plus,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  useShrimpaiDataSelf,
  useShrimpaiTokens,
} from "@/lib/shrimpai/queries";
import { getSession } from "@/lib/mock/auth";
import {
  shrimpaiApi,
  quotaToCny,
  type ShrimpaiTokenItem,
} from "@/lib/shrimpai/api";
import { formatTokens } from "@/lib/mock/quota";
import { settingsApi } from "@/lib/api";

function aggregateByDay(
  data: { created_at: number; token_used: number }[],
  days: number,
): { date: string; tokens: number }[] {
  const dayMs = 86_400 * 1000;
  const todayUtc = Math.floor(Date.now() / dayMs);
  const buckets: Record<number, number> = {};
  for (const row of data) {
    const dayKey = Math.floor((row.created_at * 1000) / dayMs);
    buckets[dayKey] = (buckets[dayKey] || 0) + row.token_used;
  }
  const out: { date: string; tokens: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dayKey = todayUtc - i;
    const ts = dayKey * dayMs;
    const d = new Date(ts);
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    out.push({ date: `${mm}-${dd}`, tokens: buckets[dayKey] || 0 });
  }
  return out;
}

const STATUS_META: Record<number, { label: string; class: string }> = {
  1: {
    label: "启用",
    class: "border-emerald-500/40 text-emerald-600 dark:text-emerald-400",
  },
  2: { label: "已禁用", class: "text-muted-foreground" },
  3: {
    label: "已过期",
    class: "border-amber-500/40 text-amber-600 dark:text-amber-400",
  },
  4: {
    label: "额度耗尽",
    class: "border-amber-500/40 text-amber-600 dark:text-amber-400",
  },
};

export function KeyUsagePanel() {
  const isPersonal = getSession()?.accountType === "personal";
  const tokens = useShrimpaiTokens(isPersonal);
  const chart = useShrimpaiDataSelf(7, isPersonal);

  const dailySeries = useMemo(
    () => (chart.data ? aggregateByDay(chart.data, 7) : []),
    [chart.data],
  );
  const maxTokens = useMemo(
    () => Math.max(...dailySeries.map((d) => d.tokens), 1),
    [dailySeries],
  );

  const items = tokens.data?.items ?? [];

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold">
            个人 API Key
            {items.length > 0 && (
              <span className="ml-2 text-xs text-muted-foreground font-normal">
                共 {items.length} 个
              </span>
            )}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            来自 shrimpai.cc · 在 Agent 里填入对应 Key 使用
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            void settingsApi.openExternal("https://shrimpai.cc/keys")
          }
        >
          <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
          管理 Key
        </Button>
      </div>

      {tokens.isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          加载 Key 列表中…
        </div>
      )}

      {tokens.error && (
        <div className="flex items-start gap-2 text-sm text-destructive">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <div>
            <div className="font-medium">Key 列表加载失败</div>
            <div className="text-xs text-muted-foreground mt-0.5 font-mono">
              {String(tokens.error)}
            </div>
          </div>
        </div>
      )}

      {!tokens.isLoading && !tokens.error && items.length === 0 && (
        <div className="flex items-center justify-between px-3 py-4 rounded-md border border-dashed border-border text-sm text-muted-foreground">
          <span>你还没有创建任何 API Key</span>
          <Button
            size="sm"
            onClick={() =>
              void settingsApi.openExternal("https://shrimpai.cc/keys")
            }
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            前往创建
          </Button>
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((tk) => (
            <TokenRow key={tk.id} token={tk} />
          ))}
        </div>
      )}

      <div className="mt-6">
        <div className="flex items-baseline justify-between mb-2">
          <h4 className="text-sm font-medium">最近 7 天用量</h4>
          <span className="text-xs text-muted-foreground">
            {chart.isLoading
              ? "加载中…"
              : chart.error
                ? "加载失败"
                : "tokens / day"}
          </span>
        </div>
        <div className="flex items-end gap-1.5 h-32">
          {dailySeries.map((d) => {
            const heightPct = (d.tokens / maxTokens) * 100;
            return (
              <div
                key={d.date}
                className="flex-1 flex flex-col items-center gap-1.5 group"
              >
                <div className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                  {formatTokens(d.tokens)}
                </div>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-blue-500/70 to-purple-500/70 transition-all group-hover:from-blue-500 group-hover:to-purple-500"
                  style={{ height: `${heightPct}%`, minHeight: 4 }}
                />
                <div className="text-[10px] text-muted-foreground tabular-nums">
                  {d.date}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

function TokenRow({ token }: { token: ShrimpaiTokenItem }) {
  const [revealed, setRevealed] = useState(false);
  const [realKey, setRealKey] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const status = STATUS_META[token.status] ?? STATUS_META[1];
  const display = revealed && realKey ? realKey : token.key;
  const remain = token.unlimited_quota
    ? "无限"
    : `¥${quotaToCny(token.remain_quota).toFixed(2)}`;
  const used = `¥${quotaToCny(token.used_quota).toFixed(2)}`;

  const fetchRealKey = async (): Promise<string | null> => {
    if (realKey) return realKey;
    setFetching(true);
    try {
      const k = await shrimpaiApi.tokenKey(token.id);
      setRealKey(k);
      return k;
    } catch (e) {
      toast.error("获取 Key 失败：" + (typeof e === "string" ? e : String(e)));
      return null;
    } finally {
      setFetching(false);
    }
  };

  const handleReveal = async () => {
    if (revealed) {
      setRevealed(false);
      return;
    }
    const k = await fetchRealKey();
    if (k) setRevealed(true);
  };

  const handleCopy = async () => {
    const k = realKey ?? (await fetchRealKey());
    if (!k) return;
    await navigator.clipboard.writeText(k);
    toast.success(`已复制 ${token.name || "Key"}`);
  };

  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-md border border-border bg-muted/30">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium truncate">
            {token.name || `Key #${token.id}`}
          </span>
          <Badge
            variant="outline"
            className={`text-[10px] h-4 px-1.5 ${status.class}`}
          >
            {status.label}
          </Badge>
          {token.group && (
            <Badge variant="outline" className="text-[10px] h-4 px-1.5">
              {token.group}
            </Badge>
          )}
        </div>
        <code className="block text-xs font-mono text-muted-foreground truncate select-all">
          {fetching ? "加载中…" : display}
        </code>
        <div className="text-[10px] text-muted-foreground mt-0.5 tabular-nums">
          剩余 {remain} · 已用 {used}
        </div>
      </div>
      <div className="flex gap-1 shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={handleReveal}
          disabled={fetching || token.status !== 1}
          title={revealed ? "隐藏" : "显示真实 Key"}
        >
          {fetching ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : revealed ? (
            <EyeOff className="w-3.5 h-3.5" />
          ) : (
            <Eye className="w-3.5 h-3.5" />
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={handleCopy}
          disabled={fetching || token.status !== 1}
          title="复制 Key"
        >
          <Copy className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}
