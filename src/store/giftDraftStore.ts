import { create } from 'zustand';
import { LocalImageAsset } from '@/services/giftmimoApi';

interface GiftDraftState {
  selectedImage: LocalImageAsset | null;
  setSelectedImage: (image: LocalImageAsset | null) => void;
  clearSelectedImage: () => void;
}

export const useGiftDraftStore = create<GiftDraftState>((set) => ({
  selectedImage: null,
  setSelectedImage: (image) => set({ selectedImage: image }),
  clearSelectedImage: () => set({ selectedImage: null }),
}));
