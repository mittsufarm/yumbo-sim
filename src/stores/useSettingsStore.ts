import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import type { ControlPatternId } from '../config/controlPatterns';
import { detectDefaultQuality, type GraphicsQuality } from '../config/graphicsPresets';
import { DEFAULT_OPERATOR_MODEL_ID, type OperatorModelId } from '../config/operatorModels';
import { DEFAULT_YUMBO_MODEL_ID, type YumboModelId } from '../config/yumboModels';

export type DriveModeType = 'twin_lever' | 'single_stick';

export interface StageRecord {
  bestStars: 0 | 1 | 2 | 3;
  bestTimeSeconds: number | null;
  bestScore: number;
}

export interface MissionSaveInput {
  cleared: boolean;
  stars: 0 | 1 | 2 | 3;
  clearTimeSeconds: number;
  score: number;
}

export interface SettingsState {
  selectedModelId: YumboModelId;
  selectedOperatorId: OperatorModelId;
  controlPattern: ControlPatternId;
  driveModeType: DriveModeType;
  invertBoomY: boolean;
  floatingStick: boolean;
  showStickGuide: boolean;
  showBucketProjection: boolean;
  stickSensitivity: number;
  masterVolume: number;
  seVolume: number;
  muted: boolean;
  hapticsEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  records: Record<string, StageRecord>;
}

export interface SettingsStore extends SettingsState {
  updateSetting: <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => void;
  saveStageRecord: (missionId: string, result: MissionSaveInput) => void;
  resetProgress: () => void;
}

const memoryStorageFallback: Record<string, string> = {};

const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return memoryStorageFallback[name] ?? null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      memoryStorageFallback[name] = value;
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      delete memoryStorageFallback[name];
    }
  },
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      selectedModelId: DEFAULT_YUMBO_MODEL_ID,
      selectedOperatorId: DEFAULT_OPERATOR_MODEL_ID,
      controlPattern: 'jis',
      driveModeType: 'twin_lever',
      invertBoomY: false,
      floatingStick: false,
      showStickGuide: true,
      showBucketProjection: true,
      stickSensitivity: 1.0,
      masterVolume: 0.7,
      seVolume: 0.8,
      muted: false,
      hapticsEnabled: true,
      graphicsQuality: detectDefaultQuality(),
      records: {},

      updateSetting: (key, value) => set({ [key]: value } as Partial<SettingsState>),

      saveStageRecord: (missionId, result) =>
        set((state) => {
          if (!result.cleared || missionId === 'freeplay') return state;
          const prev = state.records[missionId];
          const nextStars = Math.max(prev?.bestStars ?? 0, result.stars) as 0 | 1 | 2 | 3;
          const nextTime =
            prev?.bestTimeSeconds === null || prev?.bestTimeSeconds === undefined
              ? result.clearTimeSeconds
              : Math.min(prev.bestTimeSeconds, result.clearTimeSeconds);
          const nextScore = Math.max(prev?.bestScore ?? 0, result.score);
          return {
            records: {
              ...state.records,
              [missionId]: {
                bestStars: nextStars,
                bestTimeSeconds: nextTime,
                bestScore: nextScore,
              },
            },
          };
        }),

      resetProgress: () => set({ records: {} }),
    }),
    {
      name: 'yumbo-sim-settings-v1',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
    }
  )
);
