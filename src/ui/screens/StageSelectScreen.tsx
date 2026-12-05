import { ArrowLeft, Clock, Play, Star, Zap } from 'lucide-react';
import { MISSIONS } from '../../config/missions';
import { OPERATOR_MODEL_LIST } from '../../config/operatorModels';
import { YUMBO_MODEL_LIST } from '../../config/yumboModels';
import { audioController } from '../../audio/AudioController';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { formatTime } from '../../utils/scoring';

export function StageSelectScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const startMission = useGameStore((s) => s.startMission);
  const records = useSettingsStore((s) => s.records);
  const selectedModelId = useSettingsStore((s) => s.selectedModelId);
  const selectedOperatorId = useSettingsStore((s) => s.selectedOperatorId);
  const updateSetting = useSettingsStore((s) => s.updateSetting);

  return (
    <div className="fixed inset-0 z-10 flex flex-col bg-slate-950/85 backdrop-blur-md safe-area-hud p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 shrink-0">
        <button
          type="button"
          onClick={() => setScreen('title')}
          className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 active:scale-95 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          タイトルへ
        </button>

        <h2 className="text-lg sm:text-2xl font-black text-white">
          ミッション<span className="text-amber-400">選択</span>
        </h2>

        {/* Compact Model & Operator Switchers */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-slate-900/90 p-1">
            {YUMBO_MODEL_LIST.map((m) => {
              const active = m.id === selectedModelId;
              const isEv = m.powerSource === 'electric';
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateSetting('selectedModelId', m.id)}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? isEv
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {isEv && <Zap className="h-3 w-3" />}
                  {m.shortName}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-slate-900/90 p-1">
            {OPERATOR_MODEL_LIST.map((op) => {
              const active = op.id === selectedOperatorId;
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => updateSetting('selectedOperatorId', op.id)}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full border border-white/30"
                    style={{ backgroundColor: op.color }}
                  />
                  {op.shortName}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stage Grid */}
      <div className="flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pb-4">
          {MISSIONS.map((mission) => {
            const rec = records[mission.id];
            const bestStars = rec?.bestStars ?? 0;

            return (
              <div
                key={mission.id}
                className="flex flex-col justify-between rounded-2xl border border-white/15 bg-slate-900/90 p-4 shadow-lg hover:border-amber-400/60 transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="rounded-md bg-amber-500/20 border border-amber-400/30 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                      STAGE 0{mission.order} · {mission.categoryLabel}
                    </span>

                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`h-4 w-4 ${
                            n <= bestStars
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <h3 className="text-sm sm:text-base font-extrabold text-white mb-1">
                    {mission.title}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed mb-3">
                    {mission.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-slate-400 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      制限 {formatTime(mission.timeLimitSeconds)}
                    </span>
                    {rec?.bestTimeSeconds !== null && rec?.bestTimeSeconds !== undefined && (
                      <span className="text-emerald-400 font-semibold">
                        記録 {rec.bestTimeSeconds.toFixed(1)}s
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      audioController.unlock();
                      startMission(mission.id);
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400 active:scale-95 transition"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    出動
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
