import { useState } from 'react';
import { Trash2, X, Zap } from 'lucide-react';
import { CONTROL_PATTERN_LIST, CONTROL_PATTERNS } from '../../config/controlPatterns';
import type { GraphicsQuality } from '../../config/graphicsPresets';
import { OPERATOR_MODEL_LIST } from '../../config/operatorModels';
import { YUMBO_MODEL_LIST } from '../../config/yumboModels';
import { useSettingsStore } from '../../stores/useSettingsStore';

interface SettingsModalProps {
  onClose: () => void;
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const settings = useSettingsStore();
  const [confirmReset, setConfirmReset] = useState(false);

  const activePattern = CONTROL_PATTERNS[settings.controlPattern];
  const boomLabel = (pos: string, neg: string, isBoom: boolean) =>
    isBoom && settings.invertBoomY ? { top: neg, bottom: pos } : { top: pos, bottom: neg };

  const leftY = boomLabel(
    activePattern.map.leftY.positiveLabel,
    activePattern.map.leftY.negativeLabel,
    activePattern.map.leftY.target === 'boom'
  );
  const rightY = boomLabel(
    activePattern.map.rightY.positiveLabel,
    activePattern.map.rightY.negativeLabel,
    activePattern.map.rightY.target === 'boom'
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-6">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-2xl border border-white/15 bg-slate-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <h2 className="text-base sm:text-lg font-extrabold text-white">シミュレーター設定</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-xs sm:text-sm">
          {/* Excavator Model Selector */}
          <section className="space-y-2.5">
            <h3 className="font-bold text-amber-400">使用ユンボ（モデル選択）</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {YUMBO_MODEL_LIST.map((m) => {
                const selected = m.id === settings.selectedModelId;
                const isEv = m.powerSource === 'electric';
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => settings.updateSetting('selectedModelId', m.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      selected
                        ? isEv
                          ? 'border-cyan-400 bg-cyan-500/15 text-white'
                          : 'border-amber-400 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-bold tracking-wider text-slate-400">
                          {m.manufacturer} · {m.category}
                        </div>
                        <div className="text-sm font-extrabold text-white">{m.name}</div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                          isEv
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                        }`}
                      >
                        {isEv && <Zap className="h-3 w-3" />}
                        {m.badgeLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-300 leading-relaxed">
                      {m.description}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-1 text-[10px] text-slate-400 bg-slate-950/50 rounded-lg p-1.5">
                      <span>質量: {m.specs.weight}</span>
                      <span>全幅: {m.specs.width}</span>
                      <span>動力: {m.specs.power}</span>
                      <span>バケット: {m.specs.bucket}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Operator Character Selector */}
          <section className="space-y-2.5">
            <h3 className="font-bold text-amber-400">搭乗オペレーター（人物モデル）</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {OPERATOR_MODEL_LIST.map((op) => {
                const selected = op.id === settings.selectedOperatorId;
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => settings.updateSetting('selectedOperatorId', op.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/15 text-white'
                        : 'border-white/10 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-3.5 w-3.5 rounded-full border border-white/40 shrink-0"
                          style={{ backgroundColor: op.color }}
                        />
                        <span className="font-extrabold text-white">{op.name}</span>
                      </div>
                      <span className="rounded bg-slate-950/60 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                        {op.heightLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-300 leading-relaxed">
                      {op.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Control Pattern Selector + Diagram */}
          <section className="space-y-3">
            <h3 className="font-bold text-amber-400">操作パターン（2本レバー配列）</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CONTROL_PATTERN_LIST.map((pat) => {
                const selected = pat.id === settings.controlPattern;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => settings.updateSetting('controlPattern', pat.id)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      selected
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : 'border-white/10 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="font-extrabold text-xs">{pat.shortName}</div>
                    <div className="text-[10px] text-slate-400 truncate">{pat.name}</div>
                  </button>
                );
              })}
            </div>

            {/* Live Diagram */}
            <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3">
              <p className="text-[11px] text-slate-300 mb-2">{activePattern.description}</p>
              <div className="grid grid-cols-2 gap-3 text-center text-[11px]">
                <div className="rounded-lg bg-slate-900 p-2.5 border border-white/5">
                  <div className="text-amber-300 font-bold mb-1">左スティック</div>
                  <div>▲ {leftY.top}</div>
                  <div className="flex justify-between px-2 my-1 text-slate-200">
                    <span>◀ {activePattern.map.leftX.negativeLabel}</span>
                    <span>{activePattern.map.leftX.positiveLabel} ▶</span>
                  </div>
                  <div>▼ {leftY.bottom}</div>
                </div>
                <div className="rounded-lg bg-slate-900 p-2.5 border border-white/5">
                  <div className="text-amber-300 font-bold mb-1">右スティック</div>
                  <div>▲ {rightY.top}</div>
                  <div className="flex justify-between px-2 my-1 text-slate-200">
                    <span>◀ {activePattern.map.rightX.negativeLabel}</span>
                    <span>{activePattern.map.rightX.positiveLabel} ▶</span>
                  </div>
                  <div>▼ {rightY.bottom}</div>
                </div>
              </div>
            </div>
          </section>

          {/* Drive & Assist Options */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-slate-800/50 p-3 space-y-2">
              <div className="font-bold text-white text-xs">走行操作方式</div>
              <div className="flex gap-2">
                {[
                  { id: 'twin_lever' as const, label: 'ツインレバー(実機)' },
                  { id: 'single_stick' as const, label: 'シングル(初心者)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => settings.updateSetting('driveModeType', opt.id)}
                    className={`flex-1 rounded-lg border py-1.5 text-[11px] font-bold ${
                      settings.driveModeType === opt.id
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/10 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-800/50 p-3 space-y-2">
              <div className="font-bold text-white text-xs">グラフィック品質</div>
              <div className="flex gap-1.5">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => settings.updateSetting('graphicsQuality', q)}
                    className={`flex-1 rounded-lg border py-1.5 text-[11px] font-bold ${
                      settings.graphicsQuality === q
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-white/10 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {q === 'low' ? '低' : q === 'medium' ? '中' : '高'}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Toggles */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                key: 'invertBoomY' as const,
                label: 'ブーム上下反転（上＝上げる）',
                value: settings.invertBoomY,
              },
              {
                key: 'floatingStick' as const,
                label: 'フローティングスティック（触れた位置起点）',
                value: settings.floatingStick,
              },
              {
                key: 'showStickGuide' as const,
                label: 'スティック方向ガイド表示',
                value: settings.showStickGuide,
              },
              {
                key: 'showBucketProjection' as const,
                label: 'バケット先端 地面投影ガイド',
                value: settings.showBucketProjection,
              },
              {
                key: 'hapticsEnabled' as const,
                label: '振動フィードバック（対応端末）',
                value: settings.hapticsEnabled,
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-800/40 px-3 py-2.5 cursor-pointer"
              >
                <span className="text-xs font-medium text-slate-200">{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.value}
                  onChange={(e) => settings.updateSetting(item.key, e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
            ))}
          </section>

          {/* Sliders */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="rounded-xl border border-white/10 bg-slate-800/40 p-3 space-y-1">
              <div className="flex justify-between text-xs">
                <span>スティック感度</span>
                <span className="font-mono text-amber-300">
                  {settings.stickSensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.4}
                step={0.1}
                value={settings.stickSensitivity}
                onChange={(e) => settings.updateSetting('stickSensitivity', Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </label>

            <label className="rounded-xl border border-white/10 bg-slate-800/40 p-3 space-y-1">
              <div className="flex justify-between text-xs">
                <span>マスター音量</span>
                <span className="font-mono text-amber-300">
                  {Math.round(settings.masterVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => settings.updateSetting('masterVolume', Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </label>

            <label className="rounded-xl border border-white/10 bg-slate-800/40 p-3 space-y-1">
              <div className="flex justify-between text-xs">
                <span>効果音 (SE)</span>
                <span className="font-mono text-amber-300">
                  {Math.round(settings.seVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.seVolume}
                onChange={(e) => settings.updateSetting('seVolume', Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </label>
          </section>

          {/* Reset Records */}
          <section className="flex items-center justify-between rounded-xl border border-rose-500/20 bg-rose-950/20 px-3.5 py-2.5">
            <span className="text-xs text-slate-300">クリア記録・ベストスコアを初期化</span>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-1 rounded-lg border border-rose-400/40 px-2.5 py-1 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                リセット
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    settings.resetProgress();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white"
                >
                  確定
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-xs text-slate-400"
                >
                  取消
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 px-5 py-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-amber-500 px-6 py-2 text-sm font-extrabold text-slate-950 hover:bg-amber-400 transition"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
