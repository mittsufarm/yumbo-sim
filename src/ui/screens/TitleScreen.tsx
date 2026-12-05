import { Box, Compass, HardHat, Play, Settings, Zap } from 'lucide-react';
import { OPERATOR_MODEL_LIST } from '../../config/operatorModels';
import { YUMBO_MODEL_LIST } from '../../config/yumboModels';
import { audioController } from '../../audio/AudioController';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';

interface TitleScreenProps {
  onOpenSettings: () => void;
}

export function TitleScreen({ onOpenSettings }: TitleScreenProps) {
  const setScreen = useGameStore((s) => s.setScreen);
  const startMission = useGameStore((s) => s.startMission);
  const selectedModelId = useSettingsStore((s) => s.selectedModelId);
  const selectedOperatorId = useSettingsStore((s) => s.selectedOperatorId);
  const updateSetting = useSettingsStore((s) => s.updateSetting);

  const handleAction = (fn: () => void) => {
    audioController.unlock();
    fn();
  };

  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-between bg-gradient-to-r from-slate-950/85 via-slate-950/40 to-transparent safe-area-hud p-5 sm:p-10">
      {/* Top Tag */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300 backdrop-blur">
          <HardHat className="h-3.5 w-3.5" />
          ブラウザ3D重機シミュレーター
        </span>
      </div>

      {/* Main Title, Model Selector & CTA Buttons */}
      <div className="max-w-3xl space-y-4">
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

        {/* Live Excavator Model Switcher */}
        <div className="rounded-2xl border border-white/15 bg-slate-950/70 p-2.5 backdrop-blur-md space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold text-slate-300">使用ユンボ（リアルタイム切替）</span>
            <span className="text-[10px] text-cyan-300 font-semibold">背景プレビューに即時反映</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 sm:max-h-none overflow-y-auto pr-0.5">
            {YUMBO_MODEL_LIST.map((m) => {
              const selected = m.id === selectedModelId;
              const isEv = m.powerSource === 'electric';
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleAction(() => updateSetting('selectedModelId', m.id))}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    selected
                      ? isEv
                        ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-md shadow-cyan-500/10'
                        : 'border-amber-400 bg-amber-500/20 text-white shadow-md shadow-amber-500/10'
                      : 'border-white/10 bg-slate-900/75 text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs sm:text-sm font-extrabold truncate">{m.name}</span>
                    <span
                      className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold shrink-0 ${
                        isEv
                          ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      }`}
                    >
                      {isEv && <Zap className="h-2.5 w-2.5" />}
                      {m.badgeLabel}
                    </span>
                  </div>
                  <div className="mt-1 text-[10px] text-slate-400 truncate">
                    質量 {m.specs.weight} · 幅 {m.specs.width} · {m.specs.power}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
            <span className="text-[11px] font-bold text-slate-300">搭乗オペレーター</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {OPERATOR_MODEL_LIST.map((op) => {
                const selected = op.id === selectedOperatorId;
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => handleAction(() => updateSetting('selectedOperatorId', op.id))}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-white/10 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full border border-white/30"
                      style={{ backgroundColor: op.color }}
                    />
                    <span>{op.shortName}</span>
                    {op.body && <span className="text-[10px] text-slate-400">{op.heightLabel}</span>}
                  </button>
                );
              })}
            </div>
          </div>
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
            onClick={() => handleAction(() => setScreen('model_viewer'))}
            className="flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-slate-900/75 px-4 py-3 text-sm font-bold text-cyan-200 backdrop-blur hover:bg-slate-800 active:scale-95 transition"
          >
            <Box className="h-5 w-5 text-cyan-400" />
            モデル確認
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
