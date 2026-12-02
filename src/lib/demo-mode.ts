const DEMO_KEY = "fom.demo";
const RETURN_KEY = "fom.returnTo";

export function readDemoFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DEMO_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeDemoFlag(on: boolean): void {
  try {
    if (on) window.localStorage.setItem(DEMO_KEY, "1");
    else window.localStorage.removeItem(DEMO_KEY);
  } catch {
    /* private mode */
  }
}

export function safeReturnPath(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  const path = value.split("?")[0]?.replace(/\/$/, "") || "/";
  if (path === "/login") return null;
  return value;
}

export function rememberReturnTo(path: string): void {
  const safe = safeReturnPath(path);
  if (!safe) return;
  try {
    window.sessionStorage.setItem(RETURN_KEY, safe);
  } catch {
    /* ignore */
  }
}

export function takeReturnTo(): string | null {
  try {
    const value = safeReturnPath(window.sessionStorage.getItem(RETURN_KEY));
    window.sessionStorage.removeItem(RETURN_KEY);
    return value;
  } catch {
    return null;
  }
}

export function isAuthCallback(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.replace(/\/$/, "");
  if (!path.endsWith("/canvass")) return false;
  const query = new URLSearchParams(window.location.search);
  if (query.has("code") || query.has("token_hash") || query.has("type")) return true;
  const hash = window.location.hash;
  return hash.includes("access_token") || hash.includes("refresh_token") || hash.includes("error_description");
}

export function isPublicPath(pathname: string): boolean {
  const path = pathname.replace(/\/$/, "") || "/";
  return path === "/login" || path.startsWith("/share") || path.startsWith("/pay");
}
