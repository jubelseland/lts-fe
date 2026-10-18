import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { AuthUser } from "@/lib/api/auth/auth.schemas";
import { writePersistSessionFlag } from "@/lib/auth/session-policy";
import { tokenStore } from "@/lib/auth/token";

interface PwaUserState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  setSession: (user: AuthUser, token: string) => void;
  updateUser: (userUpdates: Partial<AuthUser>) => void;
  clearSession: () => void;
}

export const usePwaUserStore = create<PwaUserState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      setSession: (user, token) => {
        writePersistSessionFlag(user);
        tokenStore.set(token);
        set({ user, isAuthenticated: true });
      },
      updateUser: (userUpdates) => {
        set((state) => {
          const user = state.user ? { ...state.user, ...userUpdates } : null;
          writePersistSessionFlag(user);
          return { user };
        });
      },
      clearSession: () => {
        writePersistSessionFlag(null);
        tokenStore.clear();
        set({ user: null, isAuthenticated: false });
      },
    }),
    {
      name: "pwa-user-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        writePersistSessionFlag(state?.user ?? null);
      },
    }
  )
);

export function hasAuthSession() {
  return Boolean(usePwaUserStore.getState().isAuthenticated && tokenStore.get());
}
