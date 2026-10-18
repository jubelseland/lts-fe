import { create } from "zustand";

interface ClassUiState {
  selectedStaffId: string | null;
  openStaffDetail: (staffId: string) => void;
  closeStaffDetail: () => void;
}

export const useClassUiStore = create<ClassUiState>((set) => ({
  selectedStaffId: null,
  openStaffDetail: (staffId) => set({ selectedStaffId: staffId }),
  closeStaffDetail: () => set({ selectedStaffId: null }),
}));
