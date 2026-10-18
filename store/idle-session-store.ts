import { create } from "zustand";

export const IDLE_MS = 60 * 1000;
export const WARN_SEC = 20;

type IdlePhase = "off" | "watching" | "warning";

interface IdleSessionState {
  phase: IdlePhase;
  remaining: number;
  watch: () => void;
  stop: () => void;
  warn: () => void;
  tick: () => void;
  stay: () => void;
}

export const useIdleSessionStore = create<IdleSessionState>((set, get) => ({
  phase: "off",
  remaining: WARN_SEC,
  watch: () => set({ phase: "watching", remaining: WARN_SEC }),
  stop: () => set({ phase: "off", remaining: WARN_SEC }),
  warn: () => {
    if (get().phase === "off") return;
    set({ phase: "warning", remaining: WARN_SEC });
  },
  tick: () => {
    if (get().phase !== "warning") return;
    set({ remaining: Math.max(0, get().remaining - 1) });
  },
  stay: () => {
    if (get().phase === "off") return;
    set({ phase: "watching", remaining: WARN_SEC });
  },
}));
