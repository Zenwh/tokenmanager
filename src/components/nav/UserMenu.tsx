import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, User, Building2, ChevronUp } from "lucide-react";
import { clearSession, type Session } from "@/lib/mock/auth";
import { shrimpaiApi } from "@/lib/shrimpai/api";
import { toast } from "sonner";

interface UserMenuProps {
  session: Session;
}

export function UserMenu({ session }: UserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-muted/60 transition-colors text-left"
        >
          <img
            src={session.avatarUrl}
            alt={session.name}
            className="w-9 h-9 rounded-full shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate flex items-center gap-1.5">
              {session.name}
              <span
                className={`text-[9px] px-1 rounded font-medium leading-[1.4] ${
                  session.accountType === "enterprise"
                    ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {session.accountType === "enterprise" ? "企业" : "个人"}
              </span>
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {session.org}
            </div>
          </div>
          <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" side="top" align="start">
        <DropdownMenuLabel className="font-normal">
          <div className="text-sm font-medium">{session.name}</div>
          <div className="text-xs text-muted-foreground">{session.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => toast.info("个人资料（mock）")}
        >
          <User className="w-4 h-4 mr-2" />
          个人资料
        </DropdownMenuItem>
        {session.accountType === "enterprise" && (
          <DropdownMenuItem
            onSelect={() => toast.info("切换组织（mock）")}
          >
            <Building2 className="w-4 h-4 mr-2" />
            切换组织
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            if (session.accountType === "personal") {
              void shrimpaiApi.logout().catch(() => {});
            }
            clearSession();
            toast.success("已退出登录");
          }}
          className="text-destructive focus:text-destructive"
        >
          <LogOut className="w-4 h-4 mr-2" />
          退出登录
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
