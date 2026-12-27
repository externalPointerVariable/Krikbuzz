import { useAuthStore } from "@/lib/stores/auth-store";

export async function resolveAuthSession(): Promise<void> {
  await useAuthStore.persist.rehydrate();
  const { token, user, setAuth, clearAuth, setAuthStatus } = useAuthStore.getState();
  if (!token) {
    clearAuth();
    return;
  }
  try {
    const res = await fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      clearAuth();
      return;
    }
    const data = await res.json();
    if (!data?.user) {
      clearAuth();
      return;
    }
    setAuth(token, data.user);
  } catch {
    setAuthStatus(user ? "authenticated" : "unauthenticated");
  }
}
