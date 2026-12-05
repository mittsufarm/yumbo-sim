import { List, Play, RotateCcw, Settings, Zap } from 'lucide-react';
import { CONTROL_PATTERN_LIST } from '../../config/controlPatterns';
import { OPERATOR_MODEL_LIST } from '../../config/operatorModels';
import { YUMBO_MODEL_LIST } from '../../config/yumboModels';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';

interface PauseModalProps {
  onOpenSettings: () => void;
}

export function PauseModal({ onOpenSettings }: PauseModalProps) {
  const resumeGame = useGameStore((s) => s.resumeGame);
  const retryMission = useGameStore((s) => s.retryMission);
  const returnToMenu = useGameStore((s) => s.returnToMenu);
  const currentMissionId = useGameStore((s) => s.currentMissionId);
  const controlPattern = useSettingsStore((s) => s.controlPattern);
  const selectedModelId = useSettingsStore((s) => s.selectedModelId);
  const selectedOperatorId = useSettingsStore((s) => s.selectedOperatorId);
  const updateSetting = useSettingsStore((s) => s.updateSetting);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-5 shadow-2xl space-y-4">
        <h2 className="text-center text-xl font-black text-white">一時停止</h2>

        {/* Quick Excavator Model Switch */}
        <div className="rounded-xl border border-white/10 bg-slate-800/60 p-3">
          <div className="text-[11px] font-bold text-slate-300 mb-2">ユンボモデルクイック切替</div>
          <div className="grid grid-cols-3 gap-1.5">
            {YUMBO_MODEL_LIST.map((m) => {
              const selected = selectedModelId === m.id;
              const isEv = m.powerSource === 'electric';
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateSetting('selectedModelId', m.id)}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 px-1.5 text-[11px] font-bold transition ${
                    selected
                      ? isEv
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {isEv && <Zap className="h-3 w-3 shrink-0" />}
                  <span className="truncate">{m.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Operator Switch */}
        <div className="rounded-xl border border-white/10 bg-slate-800/60 p-3">
          <div className="text-[11px] font-bold text-slate-300 mb-2">オペレータークイック切替</div>
          <div className="grid grid-cols-3 gap-1.5">
            {OPERATOR_MODEL_LIST.map((op) => {
              const selected = selectedOperatorId === op.id;
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => updateSetting('selectedOperatorId', op.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-[11px] font-bold transition ${
                    selected
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full border border-black/30 shrink-0"
                    style={{ backgroundColor: op.color }}
                  />
                  <span>{op.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Control Pattern Switch */}
        <div className="rounded-xl border border-white/10 bg-slate-800/60 p-3">
          <div className="text-[11px] font-bold text-slate-300 mb-2">操作方式クイック切替</div>
          <div className="grid grid-cols-4 gap-1.5">
            {CONTROL_PATTERN_LIST.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => updateSetting('controlPattern', p.id)}
                className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                  controlPattern === p.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {p.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={resumeGame}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-400 transition"
          >
            <Play className="h-4 w-4 fill-current" />
            作業を再開
          </button>

          <button
            type="button"
            onClick={retryMission}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-800 py-2.5 text-sm font-bold text-white hover:bg-slate-700 transition"
          >
            <RotateCcw className="h-4 w-4" />
            最初からやり直す
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-800 py-2.5 text-sm font-bold text-white hover:bg-slate-700 transition"
          >
            <Settings className="h-4 w-4" />
            詳細設定
          </button>

          <button
            type="button"
            onClick={() => returnToMenu(currentMissionId === 'freeplay' ? 'title' : 'stage_select')}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-slate-950 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-800 transition"
          >
            <List className="h-4 w-4" />
            {currentMissionId === 'freeplay' ? 'タイトルへ戻る' : 'ステージ選択へ戻る'}
          </button>
        </div>
      </div>
    </div>
  );
}
