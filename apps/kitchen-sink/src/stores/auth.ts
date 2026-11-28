import { defineStore } from "pinia";
import { ref } from "vue";

/** 后端 `/api/auth/oidc/providers` 公开的安全 DTO。 */
export interface AuthProviderInfo {
  id: string;
  label: string;
}

/** 登录请求失败；status 用于登录页做安全文案映射。 */
export class AuthLoginError extends Error {
  constructor(readonly status: number) {
    super(`auth login failed: ${status}`);
    this.name = "AuthLoginError";
  }
}

const parseProviders = (data: unknown): AuthProviderInfo[] => {
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const { id, label } = item as Record<string, unknown>;
    if (typeof id !== "string" || !id || typeof label !== "string" || !label) return [];
    return [{ id, label }];
  });
};

export const useAuthStore = defineStore("auth", () => {
  const authenticated = ref(false);
  const ready = ref(false);
  const providers = ref<AuthProviderInfo[]>([]);
  const providersLoading = ref(false);

  // 恢复 cookie 会话；匿名也视为已就绪。
  async function check() {
    try {
      const res = await fetch("/api/auth/me", { headers: { accept: "application/json" } });
      const data = res.ok ? ((await res.json()) as { authenticated?: unknown }) : undefined;
      authenticated.value = data?.authenticated === true;
    } catch {
      authenticated.value = false;
    } finally {
      ready.value = true;
    }
  }

  async function login(username: string, password: string) {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) throw new AuthLoginError(res.status);
    authenticated.value = true;
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      authenticated.value = false;
    }
  }

  // 仅用于渲染登录方式；失败保持空列表，不影响匿名只读。
  async function loadProviders() {
    if (providersLoading.value) return;
    providersLoading.value = true;
    try {
      const res = await fetch("/api/auth/oidc/providers", { headers: { accept: "application/json" } });
      providers.value = res.ok ? parseProviders(await res.json()) : [];
    } catch {
      providers.value = [];
    } finally {
      providersLoading.value = false;
    }
  }

  return { authenticated, ready, providers, loadProviders, check, login, logout };
});
