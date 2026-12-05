import { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Eye,
  EyeOff,
  Play,
  RotateCw,
  SlidersHorizontal,
  Square,
  Zap,
} from 'lucide-react';
import { getYumboModel, YUMBO_MODEL_LIST, type YumboModelId } from '../../config/yumboModels';
import { useGameStore } from '../../stores/useGameStore';
import {
  useModelViewerStore,
  type ViewerBgTheme,
  type ViewerCameraPreset,
  type ViewerLeverTestMode,
  type ViewerPosePreset,
} from '../../stores/useModelViewerStore';
import { OPERATOR_MODEL_LIST } from '../../config/operatorModels';
import { useSettingsStore } from '../../stores/useSettingsStore';

const CAMERA_PRESETS: { id: ViewerCameraPreset; label: string }[] = [
  { id: 'iso', label: '斜め前' },
  { id: 'front', label: '正面' },
  { id: 'side', label: '側面' },
  { id: 'rear', label: '背面' },
  { id: 'top', label: '上面' },
  { id: 'seat', label: '運転席' },
  { id: 'operator', label: '搭乗者' },
];

const LEVER_TEST_MODES: { id: ViewerLeverTestMode; label: string }[] = [
  { id: 'auto', label: '自動連動' },
  { id: 'work_dig', label: '掘削レバー' },
  { id: 'work_swing', label: '旋回レバー' },
  { id: 'drive', label: '走行レバー' },
];

const POSE_PRESETS: { id: ViewerPosePreset; label: string }[] = [
  { id: 'init', label: '初期' },
  { id: 'dig', label: '掘削' },
  { id: 'dump', label: '排土' },
  { id: 'fold', label: '収納' },
];

const BG_THEMES: { id: ViewerBgTheme; label: string }[] = [
  { id: 'dark', label: 'スタジオ暗' },
  { id: 'light', label: 'スタジオ明' },
  { id: 'sky', label: '屋外' },
];

const radToDeg = (rad: number) => Math.round((rad * 180) / Math.PI);

export function ModelViewerOverlay() {
  const setScreen = useGameStore((s) => s.setScreen);
  const selectedModelId = useSettingsStore((s) => s.selectedModelId);
  const selectedOperatorId = useSettingsStore((s) => s.selectedOperatorId);
  const updateSetting = useSettingsStore((s) => s.updateSetting);

  const angles = useModelViewerStore((s) => s.angles);
  const autoRotate = useModelViewerStore((s) => s.autoRotate);
  const autoDemo = useModelViewerStore((s) => s.autoDemo);
  const trackSpin = useModelViewerStore((s) => s.trackSpin);
  const leverTestMode = useModelViewerStore((s) => s.leverTestMode);
  const showGrid = useModelViewerStore((s) => s.showGrid);
  const showPivots = useModelViewerStore((s) => s.showPivots);
  const wireframe = useModelViewerStore((s) => s.wireframe);
  const bgTheme = useModelViewerStore((s) => s.bgTheme);

  const setAngle = useModelViewerStore((s) => s.setAngle);
  const applyPose = useModelViewerStore((s) => s.applyPose);
  const syncModelDefaults = useModelViewerStore((s) => s.syncModelDefaults);
  const setFlag = useModelViewerStore((s) => s.setFlag);
  const setLeverTestMode = useModelViewerStore((s) => s.setLeverTestMode);
  const setBgTheme = useModelViewerStore((s) => s.setBgTheme);
  const requestCameraPreset = useModelViewerStore((s) => s.requestCameraPreset);

  const [panelOpen, setPanelOpen] = useState(true);

  const model = getYumboModel(selectedModelId);

  const handleBackToTitle = () => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('view') || url.hash === '#models') {
        url.searchParams.delete('view');
        url.hash = '';
        window.history.replaceState(null, '', url.toString());
      }
    }
    setScreen('title');
  };

  const handleSelectModel = (id: YumboModelId) => {
    updateSetting('selectedModelId', id);
    syncModelDefaults(id);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between safe-area-hud p-3 sm:p-5">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleBackToTitle}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/85 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md hover:bg-slate-800 active:scale-95 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            タイトルへ戻る
          </button>

          <div className="rounded-xl border border-white/15 bg-slate-900/85 px-3.5 py-1.5 backdrop-blur-md">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                モデル確認スタジオ
              </span>
              <span className="text-xs font-extrabold text-white">{model.name}</span>
            </div>
            <div className="text-[10px] text-slate-300">
              質量 {model.specs.weight} · 全幅 {model.specs.width} · {model.specs.power} · バケット{' '}
              {model.specs.bucket}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPanelOpen((v) => !v)}
          className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/85 px-3 py-2 text-xs font-bold text-white backdrop-blur-md hover:bg-slate-800 active:scale-95 transition shrink-0"
        >
          {panelOpen ? <EyeOff className="h-4 w-4 text-slate-300" /> : <SlidersHorizontal className="h-4 w-4 text-amber-400" />}
          <span className="hidden sm:inline">{panelOpen ? 'パネルを隠す' : 'コントロール表示'}</span>
        </button>
      </div>

      {/* Middle Row: Right Collapsible Inspector Drawer */}
      <div className="flex flex-1 items-center justify-end overflow-hidden py-2">
        {panelOpen && (
          <aside className="pointer-events-auto max-h-full w-72 sm:w-80 overflow-y-auto rounded-2xl border border-white/15 bg-slate-900/85 p-3.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md space-y-4">
            {/* 1. Model Selector */}
            <section className="space-y-1.5">
              <div className="text-[11px] font-bold text-amber-400">モデル選択</div>
              <div className="grid grid-cols-1 gap-1.5">
                {YUMBO_MODEL_LIST.map((m) => {
                  const active = m.id === selectedModelId;
                  const isEv = m.powerSource === 'electric';
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectModel(m.id)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                        active
                          ? isEv
                            ? 'border-cyan-400 bg-cyan-500/20 text-white'
                            : 'border-amber-400 bg-amber-500/20 text-white'
                          : 'border-white/10 bg-slate-950/60 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div>
                        <div className="font-extrabold">{m.name}</div>
                        <div className="text-[10px] text-slate-400">{m.category}</div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          isEv
                            ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/40'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                        }`}
                      >
                        {isEv && <Zap className="h-2.5 w-2.5" />}
                        {m.badgeLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 1b. Operator Selector & Lever Motion Test */}
            <section className="space-y-2">
              <div className="text-[11px] font-bold text-amber-400">オペレーター選択（搭乗者）</div>
              <div className="grid grid-cols-3 gap-1.5">
                {OPERATOR_MODEL_LIST.map((op) => {
                  const active = op.id === selectedOperatorId;
                  return (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => updateSetting('selectedOperatorId', op.id)}
                      className={`rounded-xl border px-2 py-1.5 text-left transition ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-white/10 bg-slate-950/60 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-[11px]">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full shrink-0 border border-white/30"
                          style={{ backgroundColor: op.color }}
                        />
                        <span className="truncate">{op.shortName}</span>
                      </div>
                      <div className="text-[9px] text-slate-400 pl-4">{op.heightLabel}</div>
                    </button>
                  );
                })}
              </div>

              <div className="text-[10px] font-bold text-slate-300 pt-0.5">
                レバー・搭乗者モーションテスト
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {LEVER_TEST_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setLeverTestMode(mode.id)}
                    className={`rounded-lg border py-1 text-[10px] font-bold transition ${
                      leverTestMode === mode.id
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-white/10 bg-slate-950/60 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </section>

            {/* 2. Pose Presets & Demo */}
            <section className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-400">姿勢プリセット</span>
                <button
                  type="button"
                  onClick={() => setFlag('autoDemo', !autoDemo)}
                  className={`flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold border transition ${
                    autoDemo
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                      : 'border-white/15 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {autoDemo ? <Square className="h-2.5 w-2.5 fill-current" /> : <Play className="h-2.5 w-2.5 fill-current" />}
                  {autoDemo ? 'デモ停止' : '可動デモ再生'}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {POSE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPose(p.id, model.id)}
                    className="rounded-lg border border-white/10 bg-slate-950/60 py-1.5 text-[11px] font-bold text-slate-200 hover:border-amber-400/50 hover:bg-slate-800 transition"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </section>

            {/* 3. Joint Sliders */}
            <section className="space-y-2">
              <div className="text-[11px] font-bold text-amber-400">各関節・シリンダー確認</div>

              {[
                {
                  key: 'swing' as const,
                  label: '上部旋回 (Swing)',
                  min: -Math.PI,
                  max: Math.PI,
                  val: angles.swing,
                },
                {
                  key: 'boom' as const,
                  label: 'ブーム (Boom)',
                  min: model.joints.boom.min,
                  max: model.joints.boom.max,
                  val: angles.boom,
                },
                {
                  key: 'arm' as const,
                  label: 'アーム (Arm)',
                  min: model.joints.arm.min,
                  max: model.joints.arm.max,
                  val: angles.arm,
                },
                {
                  key: 'bucket' as const,
                  label: 'バケット (Bucket)',
                  min: model.joints.bucket.min,
                  max: model.joints.bucket.max,
                  val: angles.bucket,
                },
              ].map((joint) => (
                <label key={joint.key} className="block space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-200">{joint.label}</span>
                    <span className="font-mono text-cyan-300">{radToDeg(joint.val)}°</span>
                  </div>
                  <input
                    type="range"
                    min={joint.min}
                    max={joint.max}
                    step={0.01}
                    value={joint.val}
                    onChange={(e) => setAngle(joint.key, Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>
              ))}
            </section>

            {/* 4. Display & Debug Options */}
            <section className="space-y-2">
              <div className="text-[11px] font-bold text-amber-400">表示・デバッグ設定</div>
              <div className="grid grid-cols-3 gap-1">
                {BG_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setBgTheme(t.id)}
                    className={`rounded-lg border py-1 text-[10px] font-bold transition ${
                      bgTheme === t.id
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/10 bg-slate-950/60 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {[
                  {
                    key: 'autoRotate' as const,
                    label: '自動ターンテーブル回転',
                    value: autoRotate,
                    icon: <RotateCw className="h-3.5 w-3.5 text-cyan-300" />,
                  },
                  {
                    key: 'showGrid' as const,
                    label: 'グリッド・寸法基準 (0.5m/1m)',
                    value: showGrid,
                    icon: <Eye className="h-3.5 w-3.5 text-slate-300" />,
                  },
                  {
                    key: 'showPivots' as const,
                    label: 'ピボット軸・先端位置を表示',
                    value: showPivots,
                    icon: <SlidersHorizontal className="h-3.5 w-3.5 text-amber-300" />,
                  },
                  {
                    key: 'wireframe' as const,
                    label: 'ワイヤーフレーム表示',
                    value: wireframe,
                    icon: <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-300" />,
                  },
                  {
                    key: 'trackSpin' as const,
                    label: '履帯（クローラ）テスト回転',
                    value: trackSpin,
                    icon: <Play className="h-3.5 w-3.5 text-slate-300" />,
                  },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-950/50 px-2.5 py-1.5 cursor-pointer hover:bg-slate-800/60"
                  >
                    <span className="flex items-center gap-1.5 text-[11px] text-slate-200">
                      {opt.icon}
                      {opt.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={opt.value}
                      onChange={(e) => setFlag(opt.key, e.target.checked)}
                      className="h-3.5 w-3.5 accent-amber-400"
                    />
                  </label>
                ))}
              </div>
            </section>
          </aside>
        )}
      </div>

      {/* Bottom Camera Presets */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-slate-900/85 p-1.5 backdrop-blur-md shadow-xl">
          <span className="hidden sm:inline-flex items-center gap-1 px-2 text-[11px] font-bold text-slate-400">
            <Camera className="h-3.5 w-3.5 text-amber-400" />
            視点
          </span>
          {CAMERA_PRESETS.map((cp) => (
            <button
              key={cp.id}
              type="button"
              onClick={() => requestCameraPreset(cp.id)}
              className="rounded-xl border border-white/10 bg-slate-800/80 px-3 py-1.5 text-xs font-bold text-white hover:border-amber-400/60 hover:bg-slate-700 active:scale-95 transition"
            >
              {cp.label}
            </button>
          ))}
        </div>
        <span className="rounded-full bg-slate-950/60 px-3 py-0.5 text-[10px] text-slate-300">
          左ドラッグ: 回転 / 右ドラッグ: 平行移動 / ホイール: ズーム
        </span>
      </div>
    </div>
  );
}
