import { create } from 'zustand';
import {
  DEFAULT_YUMBO_MODEL_ID,
  getYumboModel,
  type YumboModelId,
} from '../config/yumboModels';
import { clamp } from '../input/inputMapper';
import type { YumboAngles } from '../utils/kinematics';

export type ViewerBgTheme = 'dark' | 'light' | 'sky';
export type ViewerCameraPreset = 'iso' | 'front' | 'side' | 'rear' | 'top' | 'seat' | 'operator';
export type ViewerPosePreset = 'init' | 'dig' | 'dump' | 'fold';
export type ViewerLeverTestMode = 'auto' | 'work_dig' | 'work_swing' | 'drive';

export interface ModelViewerState {
  angles: YumboAngles;
  autoRotate: boolean;
  autoDemo: boolean;
  trackSpin: boolean;
  leverTestMode: ViewerLeverTestMode;
  showGrid: boolean;
  showPivots: boolean;
  wireframe: boolean;
  bgTheme: ViewerBgTheme;
  cameraPresetRequest: { preset: ViewerCameraPreset; seq: number } | null;

  setAngle: (axis: keyof YumboAngles, value: number) => void;
  applyPose: (preset: ViewerPosePreset, modelId: YumboModelId) => void;
  syncModelDefaults: (modelId: YumboModelId) => void;
  setFlag: (
    key: 'autoRotate' | 'autoDemo' | 'trackSpin' | 'showGrid' | 'showPivots' | 'wireframe',
    value: boolean
  ) => void;
  setLeverTestMode: (mode: ViewerLeverTestMode) => void;
  setBgTheme: (theme: ViewerBgTheme) => void;
  requestCameraPreset: (preset: ViewerCameraPreset) => void;
}

function getInitAngles(modelId: YumboModelId): YumboAngles {
  const j = getYumboModel(modelId).joints;
  return {
    swing: j.swing.init,
    boom: j.boom.init,
    arm: j.arm.init,
    bucket: j.bucket.init,
  };
}

let presetSeq = 0;

export const useModelViewerStore = create<ModelViewerState>()((set) => ({
  angles: getInitAngles(DEFAULT_YUMBO_MODEL_ID),
  autoRotate: false,
  autoDemo: false,
  trackSpin: false,
  leverTestMode: 'auto',
  showGrid: true,
  showPivots: false,
  wireframe: false,
  bgTheme: 'dark',
  cameraPresetRequest: null,

  setAngle: (axis, value) =>
    set((state) => ({
      autoDemo: false,
      angles: {
        ...state.angles,
        [axis]: value,
      },
    })),

  applyPose: (preset, modelId) => {
    const j = getYumboModel(modelId).joints;
    let raw: YumboAngles;
    if (preset === 'dig') {
      raw = { swing: 0, boom: 0.25, arm: -0.78, bucket: 0.65 };
    } else if (preset === 'dump') {
      raw = { swing: 0.55, boom: -0.58, arm: -0.68, bucket: -1.2 };
    } else if (preset === 'fold') {
      raw = { swing: 0, boom: -0.82, arm: 1.05, bucket: 1.25 };
    } else {
      raw = getInitAngles(modelId);
    }
    set({
      autoDemo: false,
      angles: {
        swing: raw.swing,
        boom: clamp(raw.boom, j.boom.min, j.boom.max),
        arm: clamp(raw.arm, j.arm.min, j.arm.max),
        bucket: clamp(raw.bucket, j.bucket.min, j.bucket.max),
      },
    });
  },

  syncModelDefaults: (modelId) =>
    set({
      autoDemo: false,
      angles: getInitAngles(modelId),
    }),

  setFlag: (key, value) => set({ [key]: value } as Partial<ModelViewerState>),

  setLeverTestMode: (leverTestMode) => set({ leverTestMode }),

  setBgTheme: (bgTheme) => set({ bgTheme }),

  requestCameraPreset: (preset) =>
    set({
      cameraPresetRequest: { preset, seq: ++presetSeq },
    }),
}));
