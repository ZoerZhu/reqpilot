"use client";

import { create } from "zustand";

interface StudioStore {
  selectedPageId?: string;
  setSelectedPageId: (selectedPageId: string) => void;
}

export const useStudioStore = create<StudioStore>((set) => ({
  setSelectedPageId: (selectedPageId) => set({ selectedPageId }),
}));
