import type { PersistStorage, StorageValue } from "zustand/middleware";
import { z } from "zod";
import type { AuthUser } from "@/lib/auth/jwt";

export interface PersistedAuth {
  token: string | null;
  user: AuthUser | null;
}

const persistedAuthSchema = z
  .object({
    state: z.object({
      token: z.string().nullable(),
      user: z
        .object({
          id: z.string(),
          email: z.string(),
          name: z.string(),
          role: z.enum(["fan", "admin"]),
        })
        .nullable(),
    }),
    version: z.number().optional(),
  })
  .refine((v) => Boolean(v.state.token) === Boolean(v.state.user));

export const authPersistStorage: PersistStorage<PersistedAuth> = {
  getItem: (name) => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(name);
      if (!raw) return null;
      const parsed = persistedAuthSchema.safeParse(JSON.parse(raw));
      return parsed.success ? (parsed.data as StorageValue<PersistedAuth>) : null;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(name, JSON.stringify(value));
  },
  removeItem: (name) => {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(name);
  },
};
