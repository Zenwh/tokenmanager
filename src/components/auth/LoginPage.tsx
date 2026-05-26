import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Loader2,
  User,
  Lock,
  Briefcase,
  Mail,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/brand/LogoMark";
import {
  buildSession,
  buildPersonalSession,
  setSession,
} from "@/lib/mock/auth";
import { shrimpaiApi } from "@/lib/shrimpai/api";
import { provisionShrimpaiForAllApps } from "@/lib/shrimpai/provision";

type Mode = "picker" | "enterprise" | "personal";
type EnterpriseStep = "org" | "feishu";

const ENT_LAST_ORG_KEY = "stepproxy.enterprise.lastOrg";

export function LoginPage() {
  const [mode, setMode] = useState<Mode>("picker");

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none opacity-30 dark:opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(59, 130, 246, 0.3), transparent 40%), radial-gradient(circle at 80% 70%, rgba(168, 85, 247, 0.3), transparent 40%)",
        }}
      />

      <div className="relative z-10 w-full max-w-[520px] px-6">
        <div className="flex flex-col items-center gap-1 mb-8">
          <div className="flex items-center gap-3">
            <LogoMark size={40} className="shadow-lg" />
            <div className="text-2xl font-semibold tracking-tight text-foreground">
              模型管家
            </div>
          </div>
          <div className="text-xs text-muted-foreground">ShrimpAI 出品</div>
        </div>

        <AnimatePresence mode="wait">
          {mode === "picker" && (
            <motion.div
              key="picker"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
            >
              <ModePicker onPick={setMode} />
            </motion.div>
          )}

          {mode === "enterprise" && (
            <motion.div
              key="enterprise"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2 }}
            >
              <EnterpriseFlow onBack={() => setMode("picker")} />
            </motion.div>
          )}

          {mode === "personal" && (
            <motion.div
              key="personal"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2 }}
            >
              <PersonalFlow onBack={() => setMode("picker")} />
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-center text-xs text-muted-foreground mt-6">
          模型管家 · 企业级 LLM 网关 · ShrimpAI 出品
        </p>
      </div>
    </div>
  );
}

function ModePicker({ onPick }: { onPick: (m: Mode) => void }) {
  return (
    <>
      <h1 className="text-center text-xl font-semibold mb-1">选择登录方式</h1>
      <p className="text-center text-sm text-muted-foreground mb-6">
        企业用户与个人用户分别管理
      </p>
      <div className="grid grid-cols-2 gap-4">
        <PickerCard
          icon={<Briefcase className="w-6 h-6" />}
          title="企业版"
          desc="通过组织 SSO 登录，团队额度统一管理"
          accent="from-blue-500 to-blue-600"
          onClick={() => onPick("enterprise")}
        />
        <PickerCard
          icon={<User className="w-6 h-6" />}
          title="个人版"
          desc="邮箱密码登录，按量计费，余额随时充值"
          accent="from-emerald-500 to-emerald-600"
          onClick={() => onPick("personal")}
        />
      </div>
    </>
  );
}

function PickerCard({
  icon,
  title,
  desc,
  accent,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  accent: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left rounded-xl border border-border bg-card hover:border-primary/50 hover:shadow-md transition-all p-5 group"
    >
      <div
        className={cn(
          "w-11 h-11 rounded-lg flex items-center justify-center text-white mb-3 bg-gradient-to-br shadow-sm group-hover:scale-105 transition-transform",
          accent,
        )}
      >
        {icon}
      </div>
      <div className="font-semibold text-base mb-1">{title}</div>
      <div className="text-xs text-muted-foreground leading-relaxed">
        {desc}
      </div>
      <div className="mt-3 inline-flex items-center text-xs text-primary group-hover:gap-1.5 gap-1 transition-all">
        进入 <ArrowRight className="w-3 h-3" />
      </div>
    </button>
  );
}

function EnterpriseFlow({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState<EnterpriseStep>("org");
  const [orgDomain, setOrgDomain] = useState<string>(
    () => localStorage.getItem(ENT_LAST_ORG_KEY) ?? "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ssoSuccess, setSsoSuccess] = useState(false);

  const continueFromOrg = () => {
    const trimmed = orgDomain.trim();
    if (!trimmed) {
      setError("请输入企业域名");
      return;
    }
    setOrgDomain(trimmed);
    localStorage.setItem(ENT_LAST_ORG_KEY, trimmed);
    setError(null);
    setStep("feishu");
  };

  const startFeishuLogin = async () => {
    setError(null);
    setSubmitting(true);
    // mock 飞书 SSO: 跳转 → 用户授权 → 回调
    await new Promise((r) => setTimeout(r, 900));
    setSsoSuccess(true);
    await new Promise((r) => setTimeout(r, 500));
    const fakeEmail = `enterprise.user@${orgDomain}`;
    setSession(buildSession(fakeEmail, orgDomain));
  };

  return (
    <Card className="p-7 shadow-xl border-border/60 backdrop-blur-sm bg-card/95">
      <BackBar onBack={onBack} />
      <div className="mt-4">
        <Stepper step={step} />
      </div>

      <AnimatePresence mode="wait">
        {step === "org" && (
          <motion.div
            key="org"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18 }}
            className="space-y-4 mt-6"
          >
            <SectionTitle
              icon={<Building2 className="w-5 h-5 text-muted-foreground" />}
              title="企业域名"
              sub="输入你所在组织的域名"
            />
            <Input
              placeholder="example.com"
              value={orgDomain}
              onChange={(e) => setOrgDomain(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && continueFromOrg()}
              autoFocus
            />
            {error && <ErrorText>{error}</ErrorText>}
            <Button className="w-full" onClick={continueFromOrg}>
              继续 <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>
        )}

        {step === "feishu" && (
          <motion.div
            key="feishu"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18 }}
            className="space-y-5 mt-6"
          >
            <SectionTitle
              icon={<ShieldCheck className="w-5 h-5 text-muted-foreground" />}
              title="飞书 SSO 登录"
              sub={
                <>
                  组织：
                  <span className="text-foreground font-medium">
                    {orgDomain}
                  </span>
                </>
              }
            />

            <div className="rounded-lg border border-border bg-muted/30 p-4 flex items-center gap-3">
              <FeishuIcon className="w-9 h-9 shrink-0" />
              <div className="text-xs text-muted-foreground leading-relaxed">
                {ssoSuccess
                  ? "已通过飞书认证，正在进入工作台…"
                  : submitting
                    ? "正在跳转到飞书完成授权…"
                    : "点击下方按钮，跳转飞书完成扫码 / 授权登录"}
              </div>
            </div>

            {error && <ErrorText>{error}</ErrorText>}

            <Button
              className="w-full bg-[#3370FF] hover:bg-[#2461EE] text-white"
              onClick={startFeishuLogin}
              disabled={submitting || ssoSuccess}
            >
              {ssoSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  授权成功
                </>
              ) : submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  跳转中…
                </>
              ) : (
                <>
                  <FeishuIcon className="w-4 h-4 mr-2" />
                  使用飞书登录
                </>
              )}
            </Button>

            <button
              type="button"
              onClick={() => setStep("org")}
              disabled={submitting || ssoSuccess}
              className="block mx-auto text-xs text-muted-foreground hover:text-foreground disabled:opacity-40"
            >
              切换企业
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

function FeishuIcon({ className }: { className?: string }) {
  // 简化版飞书 logo（避免引入额外依赖）
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="32" height="32" rx="6" fill="#3370FF" />
      <path
        d="M9 11h11c.6 0 1 .4 1 1v9c-2.4 1.4-5.3 2.2-8 2.2-3.2 0-6-1.1-8-3 1.5-3.5 2.6-6.9 4-9.2z"
        fill="#fff"
      />
      <path
        d="M19.8 11.3c1.8 1.4 3.4 3.4 4.2 5.7-1 .3-2 .5-3 .6-1-1.6-2.4-3-4.1-4l2.9-2.3z"
        fill="#fff"
        fillOpacity="0.75"
      />
    </svg>
  );
}

function PersonalFlow({ onBack }: { onBack: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!username.trim()) {
      setError("请输入用户名或邮箱");
      return;
    }
    if (!password) {
      setError("请输入密码");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await shrimpaiApi.login(username.trim(), password);
      const displayName = result.user.display_name || result.user.username;
      const emailLike = username.includes("@")
        ? username
        : `${result.user.username}@shrimpai.cc`;
      // 后台预置（不阻塞登录跳转）
      void provisionShrimpaiForAllApps(result.user.id).catch((e) =>
        console.warn("[shrimpai] provision failed:", e),
      );
      setSession(buildPersonalSession(emailLike, displayName));
    } catch (e) {
      const msg = typeof e === "string" ? e : (e as Error)?.message || "登录失败";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-7 shadow-xl border-border/60 backdrop-blur-sm bg-card/95">
      <BackBar onBack={onBack} />

      <div className="space-y-4 mt-6">
        <SectionTitle
          icon={<User className="w-5 h-5 text-muted-foreground" />}
          title="登录 ShrimpAI"
          sub="使用你的 ShrimpAI 账号"
        />

        <div className="space-y-2">
          <label className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5" /> 用户名 / 邮箱
          </label>
          <Input
            placeholder="username 或 you@example.com"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !submitting && submit()}
            autoFocus
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> 密码
            </label>
            <a
              href="https://shrimpai.cc/reset"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              忘记密码？
            </a>
          </div>
          <Input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !submitting && submit()}
          />
        </div>

        {error && <ErrorText>{error}</ErrorText>}

        <Button className="w-full" onClick={submit} disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              登录中…
            </>
          ) : (
            "登录"
          )}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          没有账号？{" "}
          <a
            href="https://shrimpai.cc/register"
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline"
          >
            注册
          </a>
        </p>
      </div>
    </Card>
  );
}

function Stepper({ step }: { step: EnterpriseStep }) {
  const steps: { key: EnterpriseStep; label: string }[] = [
    { key: "org", label: "企业" },
    { key: "feishu", label: "飞书认证" },
  ];
  const currentIdx = steps.findIndex((s) => s.key === step);
  return (
    <div className="flex items-center gap-2">
      {steps.map((s, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        return (
          <div key={s.key} className="flex items-center flex-1">
            <div
              className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-colors shrink-0",
                done && "bg-primary text-primary-foreground",
                active && "bg-primary/15 text-primary border-2 border-primary",
                !done && !active && "bg-muted text-muted-foreground",
              )}
            >
              {i + 1}
            </div>
            <div
              className={cn(
                "ml-2 text-xs",
                active ? "text-foreground font-medium" : "text-muted-foreground",
              )}
            >
              {s.label}
            </div>
            {i < steps.length - 1 && (
              <div
                className={cn(
                  "flex-1 h-px mx-2",
                  done ? "bg-primary" : "bg-border",
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function BackBar({
  label,
  onBack,
}: {
  label?: string;
  onBack: () => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> 返回
      </button>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </div>
  );
}

function SectionTitle({
  icon,
  title,
  sub,
}: {
  icon: React.ReactNode;
  title: string;
  sub: React.ReactNode;
}) {
  return (
    <div>
      <h2 className="text-lg font-semibold flex items-center gap-2">
        {icon}
        {title}
      </h2>
      <p className="text-sm text-muted-foreground mt-1">{sub}</p>
    </div>
  );
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm text-destructive bg-destructive/5 border border-destructive/30 rounded-md px-3 py-2">
      {children}
    </p>
  );
}
