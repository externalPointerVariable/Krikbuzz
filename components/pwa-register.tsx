"use client";

import { useEffect } from "react";
import { resolveAuthSession } from "@/lib/auth/client-session";
import { useMatchStore } from "@/lib/stores/match-store";

export function PwaRegister() {
  const setOffline = useMatchStore((s) => s.setOffline);

  useEffect(() => {
    void resolveAuthSession();
    setOffline(!navigator.onLine);
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [setOffline]);

  return null;
}
