import { useEffect, useState, type ReactNode } from "react";
import { getSession, type Session } from "@/lib/mock/auth";
import { LoginPage } from "@/components/auth/LoginPage";
import {
  provisionShrimpaiForAllApps,
  dedupeShrimpaiForAllApps,
} from "@/lib/shrimpai/provision";

interface AuthGateProps {
  children: ReactNode;
}

export function AuthGate({ children }: AuthGateProps) {
  const [session, setSession] = useState<Session | null>(() => getSession());

  useEffect(() => {
    const handler = () => setSession(getSession());
    window.addEventListener("stepproxy:auth-change", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("stepproxy:auth-change", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  // 已登录 + 个人版：先去重残留，再幂等预置（flag 控制只跑一次）
  useEffect(() => {
    if (session?.accountType !== "personal") return;
    (async () => {
      await dedupeShrimpaiForAllApps();
      await provisionShrimpaiForAllApps(session.email);
    })().catch((e) => console.warn("[shrimpai] AuthGate failed:", e));
  }, [session]);

  if (!session) {
    return <LoginPage />;
  }
  return <>{children}</>;
}
