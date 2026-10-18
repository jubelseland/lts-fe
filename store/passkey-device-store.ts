import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type PasskeyAccount = {
  userId: string;
  credentialId: string;
  loginHint: string | null;
  lookup: string | null;
};

interface PasskeyDeviceState {
  accounts: PasskeyAccount[];
  lastUserId: string | null;
  pendingHint: string | null;
  pendingLookup: string | null;
  rememberLogin: (input: {
    userId: string;
    loginHint: string;
    lookup?: string | null;
  }) => void;
  markEnrolled: (input: {
    userId: string;
    credentialId: string;
    loginHint?: string | null;
    lookup?: string | null;
  }) => void;
  clearCredential: (credentialId?: string) => void;
  clearAll: () => void;
}

export function loginIdentifier(
  user?: { username?: string | null; email?: string | null } | null,
  typed?: string | null,
): string | null {
  for (const value of [typed, user?.username, user?.email]) {
    const trimmed = value?.trim();
    if (trimmed) return trimmed;
  }
  return null;
}

export function passkeyLookup(
  user?: { username?: string | null; email?: string | null } | null,
  typed?: string | null,
): string | null {
  for (const value of [user?.email, user?.username, typed]) {
    const trimmed = value?.trim();
    if (trimmed) return trimmed;
  }
  return null;
}

function upsertAccount(
  accounts: PasskeyAccount[],
  next: PasskeyAccount,
): PasskeyAccount[] {
  const index = accounts.findIndex((item) => item.userId === next.userId);
  if (index < 0) return [...accounts, next];
  const copy = [...accounts];
  copy[index] = {
    ...copy[index],
    ...next,
    loginHint: next.loginHint || copy[index].loginHint,
    lookup: next.lookup || copy[index].lookup,
  };
  return copy;
}

export const usePasskeyDeviceStore = create<PasskeyDeviceState>()(
  persist(
    (set, get) => ({
      accounts: [],
      lastUserId: null,
      pendingHint: null,
      pendingLookup: null,
      rememberLogin: ({ userId, loginHint, lookup }) => {
        const hint = loginHint.trim();
        if (!hint || !userId) return;
        const resolvedLookup = lookup?.trim() || hint;
        const accounts = get().accounts.map((item) =>
          item.userId === userId
            ? { ...item, loginHint: hint, lookup: resolvedLookup }
            : item,
        );
        set({
          accounts,
          lastUserId: userId,
          pendingHint: hint,
          pendingLookup: resolvedLookup,
        });
      },
      markEnrolled: ({ userId, credentialId, loginHint, lookup }) => {
        const current = get();
        const owned = current.accounts.find((item) => item.userId === userId);
        const hint =
          owned?.loginHint ||
          current.pendingHint ||
          loginHint?.trim() ||
          null;
        const resolvedLookup =
          owned?.lookup ||
          current.pendingLookup ||
          lookup?.trim() ||
          hint;
        set({
          accounts: upsertAccount(current.accounts, {
            userId,
            credentialId,
            loginHint: hint,
            lookup: resolvedLookup,
          }),
          lastUserId: userId,
          pendingHint: hint,
          pendingLookup: resolvedLookup,
        });
      },
      clearCredential: (credentialId) => {
        const current = get();
        const accounts = current.accounts.filter((item) => {
          if (!credentialId) return item.userId !== current.lastUserId;
          return (
            item.credentialId !== credentialId && item.userId !== credentialId
          );
        });
        const last =
          accounts.find((item) => item.userId === current.lastUserId) ??
          accounts[0] ??
          null;
        set({
          accounts,
          lastUserId: last?.userId ?? null,
          pendingHint: last?.loginHint ?? null,
          pendingLookup: last?.lookup ?? null,
        });
      },
      clearAll: () =>
        set({
          accounts: [],
          lastUserId: null,
          pendingHint: null,
          pendingLookup: null,
        }),
    }),
    {
      name: "bb.passkey-device",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        accounts: state.accounts,
        lastUserId: state.lastUserId,
        pendingHint: state.pendingHint,
        pendingLookup: state.pendingLookup,
      }),
      migrate: (persisted, version) => {
        const state = (persisted || {}) as {
          accounts?: PasskeyAccount[];
          lastUserId?: string | null;
          pendingHint?: string | null;
          pendingLookup?: string | null;
          userId?: string | null;
          credentialId?: string | null;
          loginHint?: string | null;
        };
        if (version >= 2 && Array.isArray(state.accounts)) {
          return {
            accounts: state.accounts.map((item) => ({
              ...item,
              lookup: item.lookup || item.loginHint || null,
            })),
            lastUserId: state.lastUserId || null,
            pendingHint: state.pendingHint || null,
            pendingLookup:
              state.pendingLookup || state.pendingHint || null,
          };
        }
        const accounts: PasskeyAccount[] = Array.isArray(state.accounts)
          ? state.accounts.map((item) => ({
              ...item,
              lookup: item.lookup || item.loginHint || null,
            }))
          : state.credentialId || state.userId
            ? [
                {
                  userId: state.userId || "local",
                  credentialId: state.credentialId || "",
                  loginHint: state.loginHint || null,
                  lookup: state.loginHint || null,
                },
              ]
            : [];
        return {
          accounts: accounts.filter((item) => item.credentialId),
          lastUserId: state.lastUserId || state.userId || null,
          pendingHint: state.pendingHint || state.loginHint || null,
          pendingLookup:
            state.pendingLookup || state.pendingHint || state.loginHint || null,
        };
      },
    },
  ),
);

export function lastPasskeyAccount(): PasskeyAccount | null {
  const { accounts, lastUserId } = usePasskeyDeviceStore.getState();
  return accounts.find((item) => item.userId === lastUserId) ?? accounts[0] ?? null;
}

export function hasLocalPasskey(): boolean {
  return usePasskeyDeviceStore
    .getState()
    .accounts.some((item) => item.credentialId);
}
