import {
  CONTROL_PATTERNS,
  type ControlPatternId,
  type StickAxisKey,
} from '../config/controlPatterns';
import type { RawStickInput, YumboCommand } from '../stores/runtimeRefs';
import type { ControlMode } from '../stores/useGameStore';
import type { DriveModeType } from '../stores/useSettingsStore';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function applyStickCurve(
  raw: number,
  deadzone = 0.12,
  exponent = 1.6,
  sensitivity = 1.0
): number {
  const clampedRaw = clamp(raw, -1, 1);
  const abs = Math.abs(clampedRaw);
  if (abs < deadzone) return 0;
  const normalized = (abs - deadzone) / (1 - deadzone);
  const curved = Math.pow(normalized, exponent) * sensitivity;
  return Math.sign(clampedRaw) * Math.min(1, curved);
}

export function mapSticksToCommand(
  leftStick: RawStickInput,
  rightStick: RawStickInput,
  controlMode: ControlMode,
  controlPattern: ControlPatternId,
  driveModeType: DriveModeType,
  invertBoomY: boolean,
  sensitivity = 1.0
): YumboCommand {
  const lx = applyStickCurve(leftStick.x, 0.12, 1.6, sensitivity);
  const ly = applyStickCurve(leftStick.y, 0.12, 1.6, sensitivity);
  const rx = applyStickCurve(rightStick.x, 0.12, 1.6, sensitivity);
  const ry = applyStickCurve(rightStick.y, 0.12, 1.6, sensitivity);

  const command: YumboCommand = {
    swing: 0,
    boom: 0,
    arm: 0,
    bucket: 0,
    leftTrack: 0,
    rightTrack: 0,
  };

  if (controlMode === 'drive') {
    if (driveModeType === 'twin_lever') {
      command.leftTrack = ly;
      command.rightTrack = ry;
    } else {
      command.leftTrack = clamp(ly + lx, -1, 1);
      command.rightTrack = clamp(ly - lx, -1, 1);
    }
    return command;
  }

  const pattern = CONTROL_PATTERNS[controlPattern] ?? CONTROL_PATTERNS.jis;
  const stickValues: Record<StickAxisKey, number> = {
    leftX: lx,
    leftY: ly,
    rightX: rx,
    rightY: ry,
  };

  (Object.keys(stickValues) as StickAxisKey[]).forEach((axisKey) => {
    const mapping = pattern.map[axisKey];
    let val = stickValues[axisKey];
    if (mapping.invert) val = -val;
    if (mapping.target === 'boom' && invertBoomY) {
      val = -val;
    }
    command[mapping.target] = val;
  });

  return command;
}
