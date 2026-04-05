import { create } from 'zustand';

export interface RfidTag {
  id: string;
  epc: string;
  alias: string | null;
  icon: string;
  isActive: boolean;
}

export interface TagReading {
  epc: string;
  rssi: number | null;
  lastSeenAt: string;
  status: 'IN_BAG' | 'MISSING' | 'UNKNOWN';
}

interface RfidState {
  tags: RfidTag[];
  readings: Record<string, TagReading>; // Keyed by EPC
  isLoading: boolean;
  setTags: (tags: RfidTag[]) => void;
  updateReading: (reading: TagReading) => void;
  updateMultipleReadings: (readings: TagReading[]) => void;
  clearReadings: () => void;
}

export const useRfidStore = create<RfidState>((set) => ({
  tags: [],
  readings: {},
  isLoading: false,
  
  setTags: (tags) => set({ tags }),
  
  updateReading: (reading) => 
    set((state) => ({
      readings: {
        ...state.readings,
        [reading.epc]: reading,
      }
    })),
    
  updateMultipleReadings: (newReadings) =>
    set((state) => {
      const updatedReadings = { ...state.readings };
      newReadings.forEach(r => {
        updatedReadings[r.epc] = r;
      });
      return { readings: updatedReadings };
    }),
    
  clearReadings: () => set({ readings: {} }),
}));
