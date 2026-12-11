"use client";

import { useCallback, useMemo } from "react";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { hasFeature, pageAccess, viewerFromUser, type Feature } from "./rules";

export function useSubscription() {
  const user = usePwaUserStore((state) => state.user);
  const subscription = user?.subscription ?? null;
  const viewer = useMemo(() => viewerFromUser(user), [user]);

  const has = useCallback(
    (feature: Feature) => hasFeature(subscription, feature),
    [subscription],
  );
  /** Apakah menu menuju halaman ini boleh ditampilkan. */
  const canOpen = useCallback(
    (path: string) => {
      const access = pageAccess(path, subscription, viewer);
      return access === "ok" || access === "student-home";
    },
    [subscription, viewer],
  );

  return { subscription, viewer, has, canOpen };
}
