"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { AuthSession } from "@/lib/api/contracts";

interface SessionStore {
  hydrated: boolean;
  session?: AuthSession;
  setHydrated: (hydrated: boolean) => void;
  signIn: (session: AuthSession) => void;
  signOut: () => void;
}

export const useSessionStore = create<SessionStore>()(
  persist(
    (set) => ({
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
      signIn: (session) => set({ session }),
      signOut: () => set({ session: undefined }),
    }),
    {
      name: "reqpilot.session",
      partialize: (state) => ({ session: state.session }),
      onRehydrateStorage: () => (state) => state?.setHydrated(true),
    },
  ),
);
