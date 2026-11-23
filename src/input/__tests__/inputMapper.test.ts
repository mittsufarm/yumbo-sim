import { describe, expect, it } from 'vitest';
import { applyStickCurve, mapSticksToCommand } from '../inputMapper';

describe('applyStickCurve', () => {
  it('zeros values inside the deadzone', () => {
    expect(applyStickCurve(0)).toBe(0);
    expect(applyStickCurve(0.11)).toBe(0);
    expect(applyStickCurve(-0.11)).toBe(0);
  });

  it('preserves sign, applies non-linear curve, and clamps to [-1, 1]', () => {
    const mid = applyStickCurve(0.5);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(0.5);
    expect(applyStickCurve(-0.5)).toBeCloseTo(-mid, 6);
    expect(applyStickCurve(1, 0.12, 1.6, 1.4)).toBe(1);
    expect(applyStickCurve(-1, 0.12, 1.6, 1.4)).toBe(-1);
  });
});

describe('mapSticksToCommand', () => {
  it('maps JIS pattern accurately', () => {
    const cmd = mapSticksToCommand(
      { x: 1, y: -1 }, // leftX=+1 (right swing), leftY=-1 (arm curl/pull)
      { x: -1, y: 1 }, // rightX=-1 (bucket dig), rightY=+1 (boom down)
      'work',
      'jis',
      'twin_lever',
      false,
      1.0
    );
    expect(cmd.swing).toBe(1);
    expect(cmd.arm).toBe(-1);
    expect(cmd.bucket).toBe(-1);
    expect(cmd.boom).toBe(1);
  });

  it('maps Komatsu pattern with inverted leftX arm', () => {
    const cmd = mapSticksToCommand(
      { x: 1, y: 1 }, // leftY=+1 -> swing right (+1), leftX=+1 -> arm pull (-1)
      { x: 1, y: -1 }, // rightX=+1 -> dump (+1), rightY=-1 -> boom up (-1)
      'work',
      'komatsu',
      'twin_lever',
      false,
      1.0
    );
    expect(cmd.swing).toBe(1);
    expect(cmd.arm).toBe(-1);
    expect(cmd.bucket).toBe(1);
    expect(cmd.boom).toBe(-1);
  });

  it('maps Mitsubishi and Yanmar patterns accurately', () => {
    const mitsu = mapSticksToCommand(
      { x: -1, y: 1 },
      { x: 1, y: -1 },
      'work',
      'mitsubishi',
      'twin_lever',
      false
    );
    expect(mitsu.swing).toBe(-1);
    expect(mitsu.boom).toBe(1);
    expect(mitsu.arm).toBe(-1);
    expect(mitsu.bucket).toBe(1);

    const yanmar = mapSticksToCommand(
      { x: 1, y: 1 }, // leftY=+1 inverted -> left swing (-1), leftX=+1 -> boom down (+1)
      { x: -1, y: 1 },
      'work',
      'yanmar',
      'twin_lever',
      false
    );
    expect(yanmar.swing).toBe(-1);
    expect(yanmar.boom).toBe(1);
    expect(yanmar.arm).toBe(1);
    expect(yanmar.bucket).toBe(-1);
  });

  it('inverts boom when invertBoomY is enabled', () => {
    const cmd = mapSticksToCommand(
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      'work',
      'jis',
      'twin_lever',
      true
    );
    expect(cmd.boom).toBe(-1);
  });

  it('maps twin_lever and single_stick crawler drive modes accurately', () => {
    const twin = mapSticksToCommand(
      { x: 0.5, y: 1 },
      { x: 0, y: -1 },
      'drive',
      'jis',
      'twin_lever',
      false
    );
    expect(twin.leftTrack).toBe(1);
    expect(twin.rightTrack).toBe(-1);
    expect(twin.boom).toBe(0);

    const single = mapSticksToCommand(
      { x: 1, y: 1 }, // forward + right turn -> left track full forward, right track slowed/zero
      { x: 0, y: 0 },
      'drive',
      'jis',
      'single_stick',
      false
    );
    expect(single.leftTrack).toBe(1);
    expect(single.rightTrack).toBe(0);
  });
});
