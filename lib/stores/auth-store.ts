import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser } from "@/lib/auth/jwt";
import { authPersistStorage, type PersistedAuth } from "./auth-storage";

export type AuthStatus = "checking" | "authenticated" | "unauthenticated";

interface AuthState extends PersistedAuth {
  authStatus: AuthStatus;
  setAuth: (token: string, user: AuthUser) => void;
  clearAuth: () => void;
  setAuthStatus: (authStatus: AuthStatus) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      authStatus: "checking",
      setAuth: (token, user) => set({ token, user, authStatus: "authenticated" }),
      clearAuth: () => set({ token: null, user: null, authStatus: "unauthenticated" }),
      setAuthStatus: (authStatus) => set({ authStatus }),
    }),
    {
      name: "krikbuzz-auth",
      version: 1,
      skipHydration: true,
      partialize: (state): PersistedAuth => ({ token: state.token, user: state.user }),
      storage: authPersistStorage,
    },
  ),
);
