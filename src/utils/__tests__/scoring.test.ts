import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../../config/missions';
import { YUMBO_JOINTS } from '../../config/yumboSpecs';
import { computeYumboFK } from '../kinematics';
import { evaluateMissionResult } from '../scoring';

describe('evaluateMissionResult', () => {
  const mission = MISSIONS[2]; // stage-03: timeLimit 210, targetTimeForStar 120, maxCollisionsForStar 1

  it('awards 0 stars and 0 score on failure', () => {
    const res = evaluateMissionResult(mission, false, 210, 0, 500);
    expect(res.cleared).toBe(false);
    expect(res.stars).toBe(0);
    expect(res.score).toBe(0);
    expect(res.isNewBest).toBe(false);
  });

  it('awards 1 star when slow and with collisions', () => {
    const res = evaluateMissionResult(mission, true, 160, 3, 0);
    expect(res.stars).toBe(1);
    expect(res.score).toBe(1000 + (210 - 160) * 10 - 3 * 150);
    expect(res.isNewBest).toBe(true);
  });

  it('awards 2 stars when fast or safe', () => {
    const fastOnly = evaluateMissionResult(mission, true, 100, 3, 0);
    expect(fastOnly.stars).toBe(2);

    const safeOnly = evaluateMissionResult(mission, true, 150, 1, 0);
    expect(safeOnly.stars).toBe(2);
  });

  it('awards 3 stars when both fast and safe and enforces score floor', () => {
    const res = evaluateMissionResult(mission, true, 95, 1, 2500);
    expect(res.stars).toBe(3);
    expect(res.score).toBe(1000 + (210 - 95) * 10 - 150);
    expect(res.isNewBest).toBe(false);

    const penalized = evaluateMissionResult(mission, true, 210, 20, 0);
    expect(penalized.score).toBe(100);
  });
});

describe('computeYumboFK directional invariants', () => {
  const origin = new THREE.Vector3(0, 0, 0);
  const identity = new THREE.Quaternion();
  const baseAngles = {
    swing: YUMBO_JOINTS.swing.init,
    boom: YUMBO_JOINTS.boom.init,
    arm: YUMBO_JOINTS.arm.init,
    bucket: YUMBO_JOINTS.bucket.init,
  };

  it('rotates right (-X) on positive swing angle', () => {
    const neutral = computeYumboFK(origin, identity, baseAngles);
    const swungRight = computeYumboFK(origin, identity, { ...baseAngles, swing: 0.5 });
    expect(neutral.bucketTipPos.x).toBeCloseTo(-0.1, 4);
    expect(swungRight.bucketTipPos.x).toBeLessThan(neutral.bucketTipPos.x);
  });

  it('raises bucket tip (+Y) when boom goes up (more negative boom angle)', () => {
    const neutral = computeYumboFK(origin, identity, baseAngles);
    const boomUp = computeYumboFK(origin, identity, { ...baseAngles, boom: -0.75 });
    expect(boomUp.bucketTipPos.y).toBeGreaterThan(neutral.bucketTipPos.y);
  });

  it('extends bucket tip (+Z) when arm extends (more negative arm angle)', () => {
    const neutral = computeYumboFK(origin, identity, baseAngles);
    const armOut = computeYumboFK(origin, identity, { ...baseAngles, arm: -0.6 });
    expect(armOut.bucketTipPos.z).toBeGreaterThan(neutral.bucketTipPos.z);
  });

  it('increases cup factor on curl (+bucket) and decreases below zero on dump (-bucket)', () => {
    const curled = computeYumboFK(origin, identity, { ...baseAngles, bucket: 1.0 });
    const dumped = computeYumboFK(origin, identity, { ...baseAngles, bucket: -1.35 });
    expect(curled.bucketCupFactor).toBeGreaterThan(0.7);
    expect(dumped.bucketCupFactor).toBeLessThan(0);
  });
});
