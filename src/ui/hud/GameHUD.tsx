import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getMissionById } from '../../config/missions';
import { getYumboModel } from '../../config/yumboModels';
import { audioController } from '../../audio/AudioController';
import { useGameStore, type CameraMode } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { formatTime } from '../../utils/scoring';
import { VirtualStick } from './VirtualStick';

const CAMERA_LABELS: Record<CameraMode, string> = {
  tps_follow: '後方TPS',
  fps_cabin: '運転席FPS',
  bucket_focus: 'バケット',
  free_orbit: 'フリー視点',
};

const TUTORIAL_STEPS = [
  'STEP 1/5: 左スティックを左右に倒して「上部旋回」を試そう',
  'STEP 2/5: 右スティックを上下に倒して「ブーム」を上下しよう',
  'STEP 3/5: 左スティックを上下に倒して「アーム」を伸縮させよう',
  'STEP 4/5: 右スティックを左右に倒して「バケット」を開閉しよう',
  'STEP 5/5: 目の前の光るターゲットにバケット先端を触れ続けよう！',
];

export function GameHUD() {
  const currentMissionId = useGameStore((s) => s.currentMissionId);
  const controlMode = useGameStore((s) => s.controlMode);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const progress = useGameStore((s) => s.progress);
  const toastMessage = useGameStore((s) => s.toastMessage);
  const tutorialStepIndex = useGameStore((s) => s.tutorialStepIndex);
  const pauseGame = useGameStore((s) => s.pauseGame);
  const retryMission = useGameStore((s) => s.retryMission);
  const toggleControlMode = useGameStore((s) => s.toggleControlMode);
  const cycleCameraMode = useGameStore((s) => s.cycleCameraMode);
  const clearToast = useGameStore((s) => s.clearToast);
  const showToast = useGameStore((s) => s.showToast);

  const showStickGuide = useSettingsStore((s) => s.showStickGuide);
  const muted = useSettingsStore((s) => s.muted);
  const controlPattern = useSettingsStore((s) => s.controlPattern);
  const selectedModelId = useSettingsStore((s) => s.selectedModelId);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const activeModel = getYumboModel(selectedModelId);

  const [isFullscreen, setIsFullscreen] = useState(false);

  const mission = getMissionById(currentMissionId);
  const isFreeplay = mission.id === 'freeplay';
  const remaining = Math.max(0, mission.timeLimitSeconds - progress.elapsedSeconds);
  const canFullscreen =
    typeof document !== 'undefined' && typeof document.documentElement.requestFullscreen === 'function';

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      clearToast(toastMessage.id);
    }, 2200);
    return () => clearTimeout(timer);
  }, [toastMessage, clearToast]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if unsupported or blocked
    }
  };

  const handleToggleMode = () => {
    audioController.unlock();
    toggleControlMode();
    audioController.playModeSwitch();
    const next = useGameStore.getState().controlMode;
    showToast(next === 'drive' ? '走行モード（クローラ操作）' : '作業モード（2本レバー）', 'info');
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between safe-area-hud">
      {/* Top HUD Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Top Left: Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => pauseGame('manual')}
            aria-label="一時停止"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-slate-900/75 text-white backdrop-blur-md hover:bg-slate-800 active:scale-95 transition"
          >
            <Pause className="h-5 w-5" />
          </button>
          <span className="hidden md:inline-block rounded-lg bg-slate-900/65 px-2.5 py-1 text-xs font-semibold text-amber-300 border border-white/10">
            方式: {controlPattern.toUpperCase()}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-slate-900/65 px-2.5 py-1 text-xs font-semibold text-slate-200 border border-white/10">
            <span
              className={`h-2 w-2 rounded-full ${
                activeModel.powerSource === 'electric' ? 'bg-cyan-400' : 'bg-amber-400'
              }`}
            />
            {activeModel.shortName}
          </span>
        </div>

        {/* Top Center: Mission Objective & Timer */}
        <div className="pointer-events-auto flex-1 max-w-md rounded-xl border border-white/15 bg-slate-900/75 px-3 py-1.5 backdrop-blur-md shadow-lg">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-amber-300 truncate">{mission.title}</span>
            <div className="flex items-center gap-2 shrink-0">
              {!isFreeplay && (
                <>
                  <span
                    className={`font-mono font-bold ${
                      remaining <= 20 ? 'text-rose-400 animate-pulse' : 'text-white'
                    }`}
                  >
                    {formatTime(remaining)}
                  </span>
                  <span className="text-[11px] text-slate-300">
                    接触:{progress.collisionCount}
                  </span>
                </>
              )}
              {isFreeplay && (
                <button
                  type="button"
                  onClick={retryMission}
                  className="flex items-center gap-1 rounded bg-slate-700/80 px-2 py-0.5 text-[11px] text-white hover:bg-slate-600"
                >
                  <RotateCcw className="h-3 w-3" />
                  リセット
                </button>
              )}
            </div>
          </div>

          {!isFreeplay ? (
            <div className="mt-1 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-700/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-200"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-white tabular-nums">
                {progress.currentValue}/{progress.targetValue} ({progress.percentage}%)
              </span>
            </div>
          ) : (
            <div className="mt-0.5 text-[11px] text-slate-300 truncate">
              {mission.objectiveSummary}
            </div>
          )}
        </div>

        {/* Top Right: Camera / Guide / Mute / Fullscreen */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={cycleCameraMode}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/75 px-2.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-slate-800 active:scale-95 transition"
          >
            <Camera className="h-4 w-4 text-amber-400" />
            <span className="hidden sm:inline">{CAMERA_LABELS[cameraMode]}</span>
          </button>

          <button
            type="button"
            onClick={() => updateSetting('showStickGuide', !showStickGuide)}
            title="操作ガイド表示切替"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-slate-900/75 text-white backdrop-blur-md hover:bg-slate-800 active:scale-95 transition"
          >
            {showStickGuide ? (
              <Eye className="h-4 w-4 text-amber-300" />
            ) : (
              <EyeOff className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => updateSetting('muted', !muted)}
            title="音量ミュート"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-slate-900/75 text-white backdrop-blur-md hover:bg-slate-800 active:scale-95 transition"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            )}
          </button>

          {canFullscreen && (
            <button
              type="button"
              onClick={handleToggleFullscreen}
              title="全画面表示"
              className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-slate-900/75 text-white backdrop-blur-md hover:bg-slate-800 active:scale-95 transition"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Middle Notifications (Tutorial Banner & Toast) */}
      <div className="flex flex-col items-center gap-2 px-4">
        {mission.type === 'tutorial' && (
          <div className="rounded-xl border border-amber-400/50 bg-slate-900/85 px-4 py-1.5 text-xs sm:text-sm font-bold text-amber-200 shadow-lg backdrop-blur">
            {TUTORIAL_STEPS[Math.min(tutorialStepIndex, TUTORIAL_STEPS.length - 1)]}
          </div>
        )}

        {toastMessage && (
          <div
            className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold shadow-lg backdrop-blur transition-all ${
              toastMessage.tone === 'warn'
                ? 'bg-rose-600/90 text-white border border-rose-300/50'
                : toastMessage.tone === 'success'
                  ? 'bg-emerald-600/90 text-white border border-emerald-300/50'
                  : 'bg-slate-900/85 text-amber-200 border border-amber-400/40'
            }`}
          >
            {toastMessage.tone === 'warn' && <AlertTriangle className="h-3.5 w-3.5" />}
            <span>{toastMessage.text}</span>
          </div>
        )}

        {cameraMode === 'free_orbit' && (
          <div className="rounded-full bg-black/50 px-3 py-0.5 text-[11px] text-slate-200">
            画面中央をドラッグで視点回転・ホイールでズーム
          </div>
        )}
      </div>

      {/* Bottom Controls: Left Stick / Mode Toggle / Right Stick */}
      <div className="flex items-end justify-between gap-2">
        <VirtualStick side="left" />

        <div className="pointer-events-auto flex flex-col items-center gap-1.5 pb-2">
          <button
            type="button"
            onClick={handleToggleMode}
            className={`flex items-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold shadow-xl backdrop-blur-md active:scale-95 transition ${
              controlMode === 'drive'
                ? 'border-cyan-300 bg-cyan-600/85 text-white'
                : 'border-amber-300 bg-amber-500/90 text-slate-950'
            }`}
          >
            <span>{controlMode === 'work' ? '作業モード' : '走行モード'}</span>
            <span className="rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-bold">
              ⇄ 切替
            </span>
          </button>

          <span className="hidden lg:inline-block rounded bg-black/45 px-2 py-0.5 text-[10px] text-slate-300">
            PC操作: WASD + 矢印/IJKL | Space: 走行切替 | C: 視点
          </span>
        </div>

        <VirtualStick side="right" />
      </div>
    </div>
  );
}
