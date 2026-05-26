/**
 * Mock authentication state for 模型管家 enterprise demo.
 * No real OAuth — frontend-only, localStorage-backed.
 */

const STORAGE_KEY = "stepproxy.auth";

export type AccountType = "enterprise" | "personal";

export interface Session {
  accountType: AccountType;
  email: string;
  name: string;
  org: string;
  orgDomain: string;
  role: string;
  avatarUrl: string;
  loggedInAt: number;
}

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function setSession(session: Session): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  window.dispatchEvent(new CustomEvent("stepproxy:auth-change"));
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent("stepproxy:auth-change"));
}

export interface OrgOption {
  domain: string;
  displayName: string;
  hint: string;
}

export const MOCK_ORGS: OrgOption[] = [
  { domain: "stepfun.com", displayName: "StepFun", hint: "阶跃星辰" },
  { domain: "acme.io", displayName: "Acme Inc.", hint: "Demo org" },
  { domain: "demo.org", displayName: "Demo Workspace", hint: "Personal sandbox" },
];

function colorFromString(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0xffffff;
  const hue = h % 360;
  return `hsl(${hue}, 65%, 55%)`;
}

export function avatarSvg(name: string): string {
  const initials = name
    .split(/[\s.@_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");
  const bg = colorFromString(name);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="${bg}"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="26" font-weight="600" fill="white">${initials || "?"}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildSession(email: string, orgDomain: string): Session {
  const org = MOCK_ORGS.find((o) => o.domain === orgDomain);
  const localPart = email.split("@")[0] ?? email;
  const name = localPart
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    accountType: "enterprise",
    email,
    name,
    org: org?.displayName ?? orgDomain,
    orgDomain,
    role: "Engineer",
    avatarUrl: avatarSvg(name),
    loggedInAt: Date.now(),
  };
}

export function buildPersonalSession(email: string, displayName?: string): Session {
  const localPart = email.split("@")[0] ?? email;
  const fallbackName = localPart
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const name = displayName?.trim() || fallbackName;
  const domain = email.split("@")[1] ?? "personal";
  return {
    accountType: "personal",
    email,
    name,
    org: "ShrimpAI",
    orgDomain: domain,
    role: "Personal",
    avatarUrl: avatarSvg(name),
    loggedInAt: Date.now(),
  };
}
