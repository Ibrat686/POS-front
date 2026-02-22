import { create } from 'zustand';
import type { Shift } from '@/types/domain';
import { STORAGE_KEYS, storageGet, storageSet, storageDelete } from '@/utils/storage';

export interface ShiftState {
  activeShift: Shift | null;
  activeBranchId: string | null;
  activeRegisterId: string | null;

  setActiveShift: (shift: Shift | null) => void;
  setActiveBranch: (branchId: string, registerId?: string) => void;
  clearShift: () => void;
  hydrateFromStorage: () => void;
}

export const useShiftStore = create<ShiftState>((set) => ({
  activeShift: null,
  activeBranchId: null,
  activeRegisterId: null,

  setActiveShift: (shift) => {
    set({ activeShift: shift });
    if (shift) {
      storageSet(STORAGE_KEYS.ACTIVE_SHIFT, shift);
    } else {
      storageDelete(STORAGE_KEYS.ACTIVE_SHIFT);
    }
  },

  setActiveBranch: (branchId, registerId) => {
    set({ activeBranchId: branchId, activeRegisterId: registerId ?? null });
    storageSet(STORAGE_KEYS.ACTIVE_BRANCH_ID, branchId);
    if (registerId) storageSet(STORAGE_KEYS.ACTIVE_REGISTER_ID, registerId);
  },

  clearShift: () => {
    set({ activeShift: null });
    storageDelete(STORAGE_KEYS.ACTIVE_SHIFT);
  },

  hydrateFromStorage: () => {
    const shift = storageGet<Shift>(STORAGE_KEYS.ACTIVE_SHIFT);
    const branchId = storageGet<string>(STORAGE_KEYS.ACTIVE_BRANCH_ID);
    const registerId = storageGet<string>(STORAGE_KEYS.ACTIVE_REGISTER_ID);
    set({
      activeShift: shift,
      activeBranchId: branchId,
      activeRegisterId: registerId,
    });
  },
}));
