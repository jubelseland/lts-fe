"use client";

import { useCallback, useRef } from "react";
import { useLogout } from "@/lib/auth/use-me";
import { tokenStore } from "@/lib/auth/token";
import { useIdleSession } from "@/lib/hooks/use-idle-session";
import { useIdleSessionStore } from "@/store/idle-session-store";
import { SessionExpiryOverlay } from "./session-expiry-overlay";

export function IdleSessionHost() {
  const logout = useLogout();
  const expiringRef = useRef(false);

  const onExpire = useCallback(() => {
    if (expiringRef.current) return;
    expiringRef.current = true;
    useIdleSessionStore.getState().stop();
    if (!tokenStore.get()) return;
    void logout();
  }, [logout]);

  const { warning, remaining, stay } = useIdleSession(onExpire);

  const handleStay = () => {
    expiringRef.current = false;
    stay();
  };

  return (
    <SessionExpiryOverlay
      open={warning}
      remaining={remaining}
      onStay={handleStay}
    />
  );
}
