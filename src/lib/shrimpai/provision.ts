/**
 * 登录成功后自动给每个 Agent 预置一条 ShrimpAI provider。
 * 用户只需填入 key 即可启用。
 */

import { providersApi, type AppId } from "@/lib/api";
import type { Provider } from "@/types";
import type { VisibleApps } from "@/types";
import { providerPresets as claudePresets } from "@/config/claudeProviderPresets";
import { codexProviderPresets } from "@/config/codexProviderPresets";
import { geminiProviderPresets } from "@/config/geminiProviderPresets";
import { hermesProviderPresets } from "@/config/hermesProviderPresets";
import { openclawProviderPresets } from "@/config/openclawProviderPresets";

const PROVIDER_NAME = "ShrimpAI";
const FLAG_KEY = (userId: string | number) =>
  `shrimpai.provisioned.${userId}`;

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return (crypto as any).randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** 从 preset 数组找名为 "ShrimpAI" 的那条；preset 文件里我把它放在第 0 位 */
function findShrimpaiPreset<T extends { name: string }>(
  presets: T[],
): T | undefined {
  return presets.find((p) => p.name === PROVIDER_NAME);
}

function buildProviderForApp(appId: AppId): Provider | null {
  const common = {
    id: uuid(),
    name: PROVIDER_NAME,
    websiteUrl: "https://shrimpai.cc",
    category: "aggregator" as const,
    isPartner: true,
    icon: "shrimpai",
    iconColor: "#3B82F6",
    notes: "由模型管家自动预置 · 填入 Key 后启用",
  };

  switch (appId) {
    case "claude":
    case "claude-desktop": {
      const p = findShrimpaiPreset(claudePresets);
      if (!p) return null;
      return {
        ...common,
        settingsConfig: p.settingsConfig as any,
      } as Provider;
    }
    case "codex": {
      const p = findShrimpaiPreset(codexProviderPresets);
      if (!p) return null;
      return {
        ...common,
        settingsConfig: {
          auth: (p as any).auth,
          config: (p as any).config,
        } as any,
      } as Provider;
    }
    case "gemini": {
      const p = findShrimpaiPreset(geminiProviderPresets);
      if (!p) return null;
      return {
        ...common,
        settingsConfig: p.settingsConfig as any,
      } as Provider;
    }
    case "hermes": {
      const p = findShrimpaiPreset(hermesProviderPresets);
      if (!p) return null;
      return {
        ...common,
        settingsConfig: p.settingsConfig as any,
      } as Provider;
    }
    case "openclaw": {
      const p = findShrimpaiPreset(openclawProviderPresets);
      if (!p) return null;
      return {
        ...common,
        settingsConfig: p.settingsConfig as any,
      } as Provider;
    }
    case "opencode":
      // OpenCode 配置过于复杂（带模型 catalog），不自动预置；
      // 用户从 Add Provider preset 列表里手动选 Shrimpai
      return null;
  }
}

/**
 * 删掉每个 Agent 多余的同名 Shrimpai 条目，只保留第一条。
 * 与 flag 无关，每次都跑（兜底过去的重复）。
 */
export async function dedupeShrimpaiForAllApps(): Promise<void> {
  const ALL: AppId[] = [
    "claude",
    "claude-desktop",
    "codex",
    "gemini",
    "opencode",
    "openclaw",
    "hermes",
  ];
  for (const appId of ALL) {
    try {
      const existing = await providersApi.getAll(appId);
      const entries = Object.entries(existing).filter(
        ([, p]) => p?.name === PROVIDER_NAME,
      );
      if (entries.length <= 1) continue;
      const [, ...extras] = entries;
      for (const [id] of extras) {
        try {
          await providersApi.delete(id, appId);
          console.log(`[shrimpai-dedupe] ${appId} removed ${id}`);
        } catch (e) {
          console.warn(`[shrimpai-dedupe] ${appId} delete ${id} failed:`, e);
        }
      }
    } catch (e) {
      console.warn(`[shrimpai-dedupe] ${appId} scan failed:`, e);
    }
  }
}

async function provisionOne(appId: AppId): Promise<void> {
  try {
    const existing = await providersApi.getAll(appId);
    const hasShrimpai = Object.values(existing).some(
      (p) => p?.name === PROVIDER_NAME,
    );
    if (hasShrimpai) {
      console.log(`[shrimpai-provision] ${appId} skipped (already present)`);
      return;
    }
    const provider = buildProviderForApp(appId);
    if (!provider) {
      console.log(`[shrimpai-provision] ${appId} skipped (no preset)`);
      return;
    }
    await providersApi.add(provider, appId, false);
    console.log(`[shrimpai-provision] ${appId} added`);
  } catch (err) {
    console.warn(`[shrimpai-provision] ${appId} failed:`, err);
  }
}

// 模块级 in-flight Promise + flag 双重防并发（React StrictMode 双触发场景）
let inFlight: Promise<void> | null = null;

export async function provisionShrimpaiForAllApps(
  userId: string | number,
  visibleApps?: VisibleApps,
): Promise<void> {
  const flag = FLAG_KEY(userId);
  if (localStorage.getItem(flag) === "done") {
    console.log("[shrimpai-provision] flag already set, skip");
    return;
  }
  if (inFlight) {
    console.log("[shrimpai-provision] already in flight, await");
    return inFlight;
  }
  // 在任何 async 工作之前先把 flag 写上，下一次 effect 触发直接 short-circuit
  localStorage.setItem(flag, "done");

  inFlight = (async () => {
    console.log("[shrimpai-provision] start for user", userId);
    const ALL: AppId[] = [
      "claude",
      "claude-desktop",
      "codex",
      "gemini",
      "opencode",
      "openclaw",
      "hermes",
    ];
    const targets = ALL.filter((a) =>
      visibleApps ? visibleApps[a] !== false : true,
    );
    // 串行避免后端写入时的并发冲突
    for (const a of targets) {
      await provisionOne(a);
    }
    console.log("[shrimpai-provision] done");
  })();
  try {
    await inFlight;
  } finally {
    inFlight = null;
  }
}
