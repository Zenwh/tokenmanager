import type { AppId } from "@/lib/api";
import { QuotaCard } from "@/components/home/QuotaCard";
import { BalanceCard } from "@/components/home/BalanceCard";
import { AgentUsageGrid } from "@/components/home/AgentUsageGrid";
import { KeyUsagePanel } from "@/components/home/KeyUsagePanel";
import { getSession } from "@/lib/mock/auth";

interface HomePageProps {
  onOpenAgent: (appId: AppId) => void;
}

export function HomePage({ onOpenAgent }: HomePageProps) {
  const session = getSession();
  const isPersonal = session?.accountType === "personal";

  return (
    <div className="px-6 py-5 space-y-5 max-w-[1400px] mx-auto w-full">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          欢迎回来，{session?.name ?? "用户"}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {isPersonal
            ? "这是你的 模型管家 个人空间，按量计费，余额随用随扣"
            : "这是你的 模型管家 个人空间，可查看额度、Agent 用量与个人 Key"}
        </p>
      </div>

      {isPersonal ? <BalanceCard /> : <QuotaCard />}

      <KeyUsagePanel />

      <AgentUsageGrid onSelectAgent={onOpenAgent} />
    </div>
  );
}
