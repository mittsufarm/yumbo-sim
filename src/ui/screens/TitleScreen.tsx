import { Compass, HardHat, Play, Settings } from 'lucide-react';
import { audioController } from '../../audio/AudioController';
import { useGameStore } from '../../stores/useGameStore';

interface TitleScreenProps {
  onOpenSettings: () => void;
}

export function TitleScreen({ onOpenSettings }: TitleScreenProps) {
  const setScreen = useGameStore((s) => s.setScreen);
  const startMission = useGameStore((s) => s.startMission);

  const handleAction = (fn: () => void) => {
    audioController.unlock();
    fn();
  };

  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-between bg-gradient-to-r from-slate-950/80 via-slate-950/35 to-transparent safe-area-hud p-6 sm:p-10">
      {/* Top Tag */}
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300 backdrop-blur">
          <HardHat className="h-3.5 w-3.5" />
          ブラウザ3D重機シミュレーター
        </span>
      </div>

      {/* Main Title & CTA Buttons */}
      <div className="max-w-md space-y-5">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-amber-400 uppercase mb-1">
            3D Hydraulic Excavator Simulator
          </p>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white drop-shadow-lg leading-tight">
            ユンボ<br className="sm:hidden" />
            <span className="text-amber-400">シミュレーター</span>
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-200 leading-relaxed">
            JIS・コマツ方式などの本格2本レバー操作をバーチャルスティックで再現。
            掘削・ダンプ積み込み・精密操作に挑もう！
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleAction(() => setScreen('stage_select'))}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm sm:text-base font-extrabold text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400 active:scale-95 transition"
          >
            <Play className="h-5 w-5 fill-current" />
            ミッション開始
          </button>

          <button
            type="button"
            onClick={() => handleAction(() => startMission('freeplay'))}
            className="flex items-center gap-2 rounded-xl border border-white/25 bg-slate-900/75 px-5 py-3 text-sm sm:text-base font-bold text-white backdrop-blur hover:bg-slate-800 active:scale-95 transition"
          >
            <Compass className="h-5 w-5 text-cyan-400" />
            フリープレイ
          </button>

          <button
            type="button"
            onClick={() => handleAction(onOpenSettings)}
            className="flex items-center gap-2 rounded-xl border border-white/20 bg-slate-900/75 px-4 py-3 text-sm font-bold text-slate-200 backdrop-blur hover:bg-slate-800 active:scale-95 transition"
          >
            <Settings className="h-5 w-5" />
            設定
          </button>
        </div>
      </div>

      {/* Footer Hints */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300/90">
        <span>対応操作: スマホマルチタッチ / PCキーボード (WASD + 矢印) / ゲームパッド</span>
        <span>横画面（ランドスケープ）推奨</span>
      </div>
    </div>
  );
}
