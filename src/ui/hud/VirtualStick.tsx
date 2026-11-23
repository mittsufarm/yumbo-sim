import { useMemo, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { CONTROL_PATTERNS, type AxisMapping } from '../../config/controlPatterns';
import { inputRuntime } from '../../stores/runtimeRefs';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { audioController } from '../../audio/AudioController';

interface VirtualStickProps {
  side: 'left' | 'right';
}

interface StickLabels {
  top: string;
  bottom: string;
  left: string;
  right: string;
  center: string;
}

function getLabelPair(mapping: AxisMapping, invertBoomY: boolean): { pos: string; neg: string } {
  if (mapping.target === 'boom' && invertBoomY) {
    return { pos: mapping.negativeLabel, neg: mapping.positiveLabel };
  }
  return { pos: mapping.positiveLabel, neg: mapping.negativeLabel };
}

export function VirtualStick({ side }: VirtualStickProps) {
  const controlMode = useGameStore((s) => s.controlMode);
  const controlPattern = useSettingsStore((s) => s.controlPattern);
  const driveModeType = useSettingsStore((s) => s.driveModeType);
  const invertBoomY = useSettingsStore((s) => s.invertBoomY);
  const floatingStick = useSettingsStore((s) => s.floatingStick);
  const showStickGuide = useSettingsStore((s) => s.showStickGuide);

  const zoneRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const maxRadius = 52;

  const labels = useMemo<StickLabels>(() => {
    if (controlMode === 'drive') {
      if (driveModeType === 'twin_lever') {
        return {
          top: '前進',
          bottom: '後退',
          left: '',
          right: '',
          center: side === 'left' ? '左クローラ' : '右クローラ',
        };
      }
      if (side === 'left') {
        return {
          top: '前進',
          bottom: '後退',
          left: '左旋回',
          right: '右旋回',
          center: '走行',
        };
      }
      return { top: '', bottom: '', left: '', right: '', center: '走行中' };
    }

    const pattern = CONTROL_PATTERNS[controlPattern] ?? CONTROL_PATTERNS.jis;
    const yMap = side === 'left' ? pattern.map.leftY : pattern.map.rightY;
    const xMap = side === 'left' ? pattern.map.leftX : pattern.map.rightX;
    const yPair = getLabelPair(yMap, invertBoomY);
    const xPair = getLabelPair(xMap, invertBoomY);

    return {
      top: yPair.pos,
      bottom: yPair.neg,
      left: xPair.neg,
      right: xPair.pos,
      center: side === 'left' ? 'L' : 'R',
    };
  }, [controlMode, controlPattern, driveModeType, invertBoomY, side]);

  const setStickValues = (nx: number, ny: number, active: boolean) => {
    if (side === 'left') {
      inputRuntime.leftStick.x = nx;
      inputRuntime.leftStick.y = ny;
      inputRuntime.touchActiveLeft = active;
    } else {
      inputRuntime.rightStick.x = nx;
      inputRuntime.rightStick.y = ny;
      inputRuntime.touchActiveRight = active;
    }
  };

  const updateKnobVisual = (dx: number, dy: number) => {
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }
  };

  const resetStick = () => {
    activePointerIdRef.current = null;
    setStickValues(0, 0, false);
    updateKnobVisual(0, 0);
    if (baseRef.current && floatingStick) {
      baseRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== null) return;
    audioController.unlock();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;

    const zoneEl = zoneRef.current;
    const baseEl = baseRef.current;
    if (!zoneEl || !baseEl) return;

    const zoneRect = zoneEl.getBoundingClientRect();
    if (floatingStick) {
      const cx = Math.max(56, Math.min(zoneRect.width - 56, e.clientX - zoneRect.left));
      const cy = Math.max(56, Math.min(zoneRect.height - 56, e.clientY - zoneRect.top));
      const defaultCx = zoneRect.width * 0.5;
      const defaultCy = zoneRect.height * 0.5;
      baseEl.style.transform = `translate3d(${cx - defaultCx}px, ${cy - defaultCy}px, 0)`;
      originRef.current = { x: zoneRect.left + cx, y: zoneRect.top + cy };
    } else {
      const baseRect = baseEl.getBoundingClientRect();
      originRef.current = {
        x: baseRect.left + baseRect.width * 0.5,
        y: baseRect.top + baseRect.height * 0.5,
      };
    }

    handleMoveDelta(e.clientX - originRef.current.x, e.clientY - originRef.current.y);
  };

  const handleMoveDelta = (dxRaw: number, dyRaw: number) => {
    const dist = Math.hypot(dxRaw, dyRaw);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dyRaw, dxRaw);
    const dx = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const dy = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

    updateKnobVisual(dx, dy);
    const nx = dx / maxRadius;
    const ny = -dy / maxRadius; // screen up is -dy, stick up is +1
    setStickValues(nx, ny, true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    handleMoveDelta(e.clientX - originRef.current.x, e.clientY - originRef.current.y);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetStick();
  };

  const isDrive = controlMode === 'drive';
  const ringBorder = isDrive ? 'border-cyan-400/50 bg-cyan-950/30' : 'border-amber-400/50 bg-slate-900/40';
  const knobColor = isDrive
    ? 'bg-gradient-to-br from-cyan-300 to-cyan-500 border-cyan-100/70'
    : 'bg-gradient-to-br from-amber-300 to-amber-500 border-amber-100/70';

  return (
    <div
      ref={zoneRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="pointer-events-auto relative flex h-40 w-40 sm:h-44 sm:w-44 items-center justify-center select-none touch-none"
    >
      <div
        ref={baseRef}
        className={`relative flex h-32 w-32 sm:h-36 sm:w-36 items-center justify-center rounded-full border-2 backdrop-blur-sm transition-colors ${ringBorder}`}
      >
        {/* Crosshair */}
        <div className="pointer-events-none absolute inset-x-4 h-px bg-white/15" />
        <div className="pointer-events-none absolute inset-y-4 w-px bg-white/15" />

        {/* Dynamic Axis Guide Labels */}
        {showStickGuide && (
          <div className="pointer-events-none absolute inset-0 text-[10px] font-bold tracking-tight text-white/85 drop-shadow">
            {labels.top && (
              <span className="absolute top-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/35 px-1">
                ▲ {labels.top}
              </span>
            )}
            {labels.bottom && (
              <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/35 px-1">
                ▼ {labels.bottom}
              </span>
            )}
            {labels.left && (
              <span className="absolute left-1.5 top-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-black/35 px-1">
                ◀ {labels.left}
              </span>
            )}
            {labels.right && (
              <span className="absolute right-1.5 top-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-black/35 px-1">
                {labels.right} ▶
              </span>
            )}
          </div>
        )}

        {/* Stick Knob */}
        <div
          ref={knobRef}
          className={`pointer-events-none flex h-14 w-14 items-center justify-center rounded-full border-2 shadow-lg ${knobColor}`}
        >
          <span className="text-[10px] font-extrabold text-slate-950 select-none">
            {labels.center}
          </span>
        </div>
      </div>
    </div>
  );
}
