import { useEffect, useState } from 'react';
import { audioController } from './audio/AudioController';
import { GameCanvas } from './game/GameCanvas';
import { inputManager } from './input/InputManager';
import { useGameStore } from './stores/useGameStore';
import { GameHUD } from './ui/hud/GameHUD';
import { PauseModal } from './ui/modals/PauseModal';
import { ResultModal } from './ui/modals/ResultModal';
import { SettingsModal } from './ui/modals/SettingsModal';
import { OrientationGuard } from './ui/OrientationGuard';
import { ModelViewerOverlay } from './ui/screens/ModelViewerOverlay';
import { StageSelectScreen } from './ui/screens/StageSelectScreen';
import { TitleScreen } from './ui/screens/TitleScreen';

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const playStatus = useGameStore((s) => s.playStatus);
  const pauseReason = useGameStore((s) => s.pauseReason);
  const webglLost = useGameStore((s) => s.webglLost);

  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const cleanupInput = inputManager.init();
    const unlockAudio = () => {
      audioController.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    return () => {
      cleanupInput();
      window.removeEventListener('pointerdown', unlockAudio);
    };
  }, []);

  const showPauseModal =
    screen === 'playing' &&
    playStatus === 'paused' &&
    pauseReason === 'manual' &&
    !settingsOpen;

  const showResultModal =
    screen === 'playing' && (playStatus === 'cleared' || playStatus === 'failed');

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-cat-dark select-none">
      {/* Persistent 3D World */}
      <GameCanvas />

      {/* Screen Overlays */}
      {screen === 'title' && <TitleScreen onOpenSettings={() => setSettingsOpen(true)} />}
      {screen === 'stage_select' && <StageSelectScreen />}
      {screen === 'playing' && <GameHUD />}
      {screen === 'model_viewer' && <ModelViewerOverlay />}

      {/* Modals */}
      {showPauseModal && <PauseModal onOpenSettings={() => setSettingsOpen(true)} />}
      {showResultModal && <ResultModal />}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}

      {/* Landscape Orientation Guard */}
      <OrientationGuard />

      {/* WebGL Context Lost Banner */}
      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-rose-400/40 bg-slate-900 p-6 space-y-3">
            <h2 className="text-lg font-bold text-rose-400">3D描画コンテキストが中断されました</h2>
            <p className="text-xs text-slate-300">
              端末の省電力復帰などによりWebGLが一時停止しました。再読み込みして再開してください。
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-amber-500 px-5 py-2 text-sm font-bold text-slate-950"
            >
              ページを再読み込み
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
