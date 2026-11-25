"use client";

const TOKEN_PREFIX = "anonayna:owner:";
const AGE_KEY = "anonayna:age18";

export function saveOwnerToken(slug: string, token: string) {
  localStorage.setItem(TOKEN_PREFIX + slug, token);
}
export function loadOwnerToken(slug: string): string | null {
  try {
    return localStorage.getItem(TOKEN_PREFIX + slug);
  } catch {
    return null;
  }
}
export function forgetOwnerToken(slug: string) {
  localStorage.removeItem(TOKEN_PREFIX + slug);
}
export function myTests(): string[] {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(TOKEN_PREFIX)).map((k) => k.slice(TOKEN_PREFIX.length));
  } catch {
    return [];
  }
}

export function setAgeConfirmed() {
  sessionStorage.setItem(AGE_KEY, "1");
}
export function isAgeConfirmed(): boolean {
  try {
    return sessionStorage.getItem(AGE_KEY) === "1";
  } catch {
    return false;
  }
}

export interface ApiError {
  status: number;
  error: string;
  message: string;
  reasons?: string[];
}

export async function api<T>(url: string, init: RequestInit & { token?: string | null; json?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (init.json !== undefined) headers["Content-Type"] = "application/json";
  if (init.token) headers["x-owner-token"] = init.token;
  const res = await fetch(url, {
    ...init,
    headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
    body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw {
      status: res.status,
      error: data.error ?? "unknown",
      message: data.message ?? "Bir şeyler ters gitti. Tekrar dene.",
      reasons: data.reasons,
    } satisfies ApiError;
  }
  return data as T;
}

export function track(name: "test_start" | "link_copy" | "friend_open", ctx: { themeId?: string; slug?: string } = {}) {
  fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, ...ctx }),
    keepalive: true,
  }).catch(() => {});
}

export function shareUrl(slug: string): string {
  return `${window.location.origin}/t/${slug}`;
}
