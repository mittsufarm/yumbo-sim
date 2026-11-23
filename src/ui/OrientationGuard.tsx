import { useEffect, useState } from 'react';
import { RotateCcw, Smartphone } from 'lucide-react';
import { useGameStore } from '../stores/useGameStore';

export function OrientationGuard() {
  const screen = useGameStore((s) => s.screen);
  const playStatus = useGameStore((s) => s.playStatus);
  const pauseReason = useGameStore((s) => s.pauseReason);
  const pauseGame = useGameStore((s) => s.pauseGame);
  const resumeGame = useGameStore((s) => s.resumeGame);

  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = () => {
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortrait(portrait);
      if (!portrait) {
        setDismissed(false);
      }
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  useEffect(() => {
    if (isPortrait && !dismissed && screen === 'playing' && playStatus === 'running') {
      pauseGame('orientation');
    } else if (!isPortrait && screen === 'playing' && playStatus === 'paused' && pauseReason === 'orientation') {
      resumeGame();
    }
  }, [isPortrait, dismissed, screen, playStatus, pauseReason, pauseGame, resumeGame]);

  if (!isPortrait || dismissed) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 backdrop-blur-md p-6">
      <div className="max-w-sm w-full rounded-2xl border border-amber-400/40 bg-slate-900/95 p-6 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
          <Smartphone className="h-9 w-9 -rotate-90 animate-pulse" />
        </div>
        <h2 className="text-lg font-bold text-white mb-2">横画面でプレイしてください</h2>
        <p className="text-xs text-slate-300 leading-relaxed mb-5">
          左右のバーチャルスティックでユンボを快適に操作するため、端末を横向き（ランドスケープ）にしてください。
        </p>
        <div className="flex items-center justify-center gap-2 text-xs text-amber-300 mb-4">
          <RotateCcw className="h-4 w-4 animate-spin" style={{ animationDuration: '3s' }} />
          <span>横向きにすると自動で再開します</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            if (screen === 'playing' && pauseReason === 'orientation') {
              resumeGame();
            }
          }}
          className="text-[11px] text-slate-400 underline hover:text-slate-200 transition-colors"
        >
          縦画面のまま続行する
        </button>
      </div>
    </div>
  );
}
