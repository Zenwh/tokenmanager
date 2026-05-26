import {
  Home,
  Bot,
  Plug,
  Wrench,
  History,
  Book,
  Settings as SettingsIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Session } from "@/lib/mock/auth";
import { UserMenu } from "@/components/nav/UserMenu";
import { LogoMark } from "@/components/brand/LogoMark";

export type NavKey =
  | "home"
  | "agent"
  | "mcp"
  | "skills"
  | "sessions"
  | "prompts"
  | "settings";

interface NavItem {
  key: NavKey;
  label: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { key: "home", label: "首页", icon: Home },
  { key: "agent", label: "Agent", icon: Bot },
  { key: "mcp", label: "MCP", icon: Plug },
  { key: "skills", label: "Skills", icon: Wrench },
  { key: "sessions", label: "会话管理", icon: History },
  { key: "prompts", label: "提示词管理", icon: Book },
  { key: "settings", label: "设置", icon: SettingsIcon },
];

interface StepProxySidebarProps {
  activeNav: NavKey;
  onNavigate: (key: NavKey) => void;
  session: Session;
  topInset?: number;
}

export function StepProxySidebar({
  activeNav,
  onNavigate,
  session,
  topInset = 0,
}: StepProxySidebarProps) {
  return (
    <aside
      className="flex flex-col w-[232px] shrink-0 h-full border-r border-border bg-card/40"
      style={{ WebkitAppRegion: "no-drag", paddingTop: topInset } as any}
    >
      <div className="flex items-center gap-2.5 px-5 h-16 shrink-0">
        <LogoMark size={32} className="shrink-0 shadow" />
        <div className="flex flex-col leading-tight">
          <div className="text-base font-semibold tracking-tight">模型管家</div>
          <div className="text-[10px] text-muted-foreground">ShrimpAI 出品</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-2 overflow-y-auto">
        <ul className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.key;
            return (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.key)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                    active
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="px-2 py-2 border-t border-border">
        <UserMenu session={session} />
      </div>
    </aside>
  );
}
