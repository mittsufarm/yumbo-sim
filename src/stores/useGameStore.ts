import { create } from 'zustand';
import { getMissionById } from '../config/missions';
import { resetRuntimeRefs } from './runtimeRefs';

export type ScreenState = 'title' | 'stage_select' | 'playing' | 'model_viewer';
export type PlayStatus = 'ready' | 'running' | 'paused' | 'cleared' | 'failed';
export type PauseReason = 'manual' | 'orientation' | null;
export type ControlMode = 'work' | 'drive';
export type CameraMode = 'tps_follow' | 'fps_cabin' | 'bucket_focus' | 'free_orbit';

export interface MissionProgress {
  currentValue: number;
  targetValue: number;
  percentage: number;
  collisionCount: number;
  spilledCount: number;
  elapsedSeconds: number;
}

export interface MissionResult {
  missionId: string;
  cleared: boolean;
  stars: 0 | 1 | 2 | 3;
  clearTimeSeconds: number;
  collisionCount: number;
  score: number;
  isNewBest: boolean;
  failReason?: 'timeout' | 'damage';
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'warn' | 'success';
}

export interface GameStore {
  screen: ScreenState;
  currentMissionId: string | null;
  sessionKey: number;
  playStatus: PlayStatus;
  pauseReason: PauseReason;
  controlMode: ControlMode;
  cameraMode: CameraMode;
  progress: MissionProgress;
  lastResult: MissionResult | null;
  toastMessage: ToastMessage | null;
  tutorialStepIndex: number;
  webglLost: boolean;

  setScreen: (screen: ScreenState) => void;
  startMission: (missionId: string | null) => void;
  retryMission: () => void;
  pauseGame: (reason?: 'manual' | 'orientation') => void;
  resumeGame: () => void;
  toggleControlMode: () => void;
  setControlMode: (mode: ControlMode) => void;
  cycleCameraMode: () => void;
  setCameraMode: (mode: CameraMode) => void;
  updateProgress: (partial: Partial<MissionProgress>) => void;
  setTutorialStepIndex: (step: number) => void;
  recordCollision: (label?: string) => void;
  completeMission: (result: MissionResult) => void;
  failMission: (reason: 'timeout' | 'damage') => void;
  showToast: (text: string, tone?: 'info' | 'warn' | 'success') => void;
  clearToast: (id: number) => void;
  returnToMenu: (target: 'title' | 'stage_select') => void;
  setWebglLost: (lost: boolean) => void;
}

const CAMERA_ORDER: CameraMode[] = ['tps_follow', 'fps_cabin', 'bucket_focus', 'free_orbit'];

const createInitialProgress = (targetValue: number): MissionProgress => ({
  currentValue: 0,
  targetValue,
  percentage: 0,
  collisionCount: 0,
  spilledCount: 0,
  elapsedSeconds: 0,
});

let toastCounter = 0;

function getInitialScreen(): ScreenState {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'models' || window.location.hash === '#models') {
      return 'model_viewer';
    }
  }
  return 'title';
}

export const useGameStore = create<GameStore>()((set, get) => ({
  screen: getInitialScreen(),
  currentMissionId: null,
  sessionKey: 1,
  playStatus: 'ready',
  pauseReason: null,
  controlMode: 'work',
  cameraMode: 'tps_follow',
  progress: createInitialProgress(100),
  lastResult: null,
  toastMessage: null,
  tutorialStepIndex: 0,
  webglLost: false,

  setScreen: (screen) => set({ screen }),

  startMission: (missionId) => {
    const mission = getMissionById(missionId);
    resetRuntimeRefs(mission.yumboSpawn.position, mission.yumboSpawn.rotationY);
    set((state) => ({
      screen: 'playing',
      currentMissionId: missionId,
      sessionKey: state.sessionKey + 1,
      playStatus: 'running',
      pauseReason: null,
      controlMode: 'work',
      cameraMode: 'tps_follow',
      progress: createInitialProgress(mission.targetValue),
      lastResult: null,
      toastMessage: null,
      tutorialStepIndex: 0,
    }));
  },

  retryMission: () => {
    const { currentMissionId } = get();
    get().startMission(currentMissionId);
  },

  pauseGame: (reason = 'manual') =>
    set((state) => {
      if (state.playStatus !== 'running') return state;
      return { playStatus: 'paused', pauseReason: reason };
    }),

  resumeGame: () =>
    set((state) => {
      if (state.playStatus !== 'paused') return state;
      return { playStatus: 'running', pauseReason: null };
    }),

  toggleControlMode: () =>
    set((state) => ({
      controlMode: state.controlMode === 'work' ? 'drive' : 'work',
    })),

  setControlMode: (mode) => set({ controlMode: mode }),

  cycleCameraMode: () =>
    set((state) => {
      const idx = CAMERA_ORDER.indexOf(state.cameraMode);
      const next = CAMERA_ORDER[(idx + 1) % CAMERA_ORDER.length];
      return { cameraMode: next };
    }),

  setCameraMode: (mode) => set({ cameraMode: mode }),

  updateProgress: (partial) =>
    set((state) => ({
      progress: { ...state.progress, ...partial },
    })),

  setTutorialStepIndex: (step) => set({ tutorialStepIndex: step }),

  recordCollision: (label = '設備に接触！注意してください') => {
    set((state) => ({
      progress: {
        ...state.progress,
        collisionCount: state.progress.collisionCount + 1,
      },
    }));
    get().showToast(label, 'warn');
  },

  completeMission: (result) =>
    set({
      playStatus: 'cleared',
      lastResult: result,
    }),

  failMission: (reason) => {
    const state = get();
    set({
      playStatus: 'failed',
      lastResult: {
        missionId: state.currentMissionId ?? 'freeplay',
        cleared: false,
        stars: 0,
        clearTimeSeconds: state.progress.elapsedSeconds,
        collisionCount: state.progress.collisionCount,
        score: 0,
        isNewBest: false,
        failReason: reason,
      },
    });
  },

  showToast: (text, tone = 'info') => {
    const id = ++toastCounter;
    set({ toastMessage: { id, text, tone } });
  },

  clearToast: (id) =>
    set((state) => {
      if (state.toastMessage?.id !== id) return state;
      return { toastMessage: null };
    }),

  returnToMenu: (target) => {
    resetRuntimeRefs();
    set((state) => ({
      screen: target,
      playStatus: 'ready',
      pauseReason: null,
      lastResult: null,
      toastMessage: null,
      sessionKey: state.sessionKey + 1,
    }));
  },

  setWebglLost: (lost) => set({ webglLost: lost }),
}));
