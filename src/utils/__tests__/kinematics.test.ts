import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { getYumboModel, YUMBO_MODEL_LIST, type YumboModelId } from '../../config/yumboModels';
import { computeYumboFK, solveFourBarLinkage2D } from '../kinematics';

describe('computeYumboFK', () => {
  const basePos = new THREE.Vector3(0, 0.05, 0);
  const baseQuat = new THREE.Quaternion();

  it('produces valid non-underground initial pose and cup factor for all 10 models', () => {
    expect(YUMBO_MODEL_LIST.map((m) => m.id)).toEqual([
      'pc01e2',
      'pc05e1',
      'pc10mr2',
      'pc20mr5',
      'pc55mr5',
      'pc78uu10',
      'pc200_11',
      'pc350lc11',
      'pc700_11',
      'pc2000_11r',
    ]);

    for (const model of YUMBO_MODEL_LIST) {
      const fk = computeYumboFK(
        basePos,
        baseQuat,
        {
          swing: model.joints.swing.init,
          boom: model.joints.boom.init,
          arm: model.joints.arm.init,
          bucket: model.joints.bucket.init,
        },
        undefined,
        model.pivots
      );

      expect(fk.bucketTipPos.y).toBeGreaterThan(0.1);
      expect(fk.bucketTipPos.z).toBeGreaterThan(
        model.id === 'pc01e2'
          ? 0.9
          : model.id === 'pc05e1'
            ? 1.2
            : model.id === 'pc10mr2'
              ? 1.5
              : model.id === 'pc20mr5'
                ? 2.1
                : 2.5
      );
      expect(fk.bucketCupFactor).toBeGreaterThan(0);
    }
  });

  it('reaches mission dig zones and elevated targets for every Komatsu model', () => {
    for (const model of YUMBO_MODEL_LIST) {
      const extended = computeYumboFK(
        basePos,
        baseQuat,
        {
          swing: 0,
          boom: 0.15,
          arm: -0.95,
          bucket: 0.25,
        },
        undefined,
        model.pivots
      );
      expect(extended.bucketTipPos.z).toBeGreaterThan(
        model.id === 'pc01e2'
          ? 1.8
          : model.id === 'pc05e1'
            ? 2.2
            : model.id === 'pc10mr2'
              ? 2.7
              : model.id === 'pc20mr5'
                ? 3.5
                : 4.5
      );

      const highReach = computeYumboFK(
        basePos,
        baseQuat,
        {
          swing: 0,
          boom: model.joints.boom.min,
          arm: -1.0,
          bucket: -0.6,
        },
        undefined,
        model.pivots
      );
      expect(highReach.bucketTipPos.y).toBeGreaterThan(
        model.id === 'pc01e2' ? 1.65 : model.id === 'pc05e1' ? 2.0 : model.id === 'pc10mr2' ? 2.4 : 3.1
      );

      const dump = computeYumboFK(
        basePos,
        baseQuat,
        {
          swing: 0,
          boom: -0.35,
          arm: 0.1,
          bucket: model.joints.bucket.min,
        },
        undefined,
        model.pivots
      );
      expect(dump.bucketCupFactor).toBeLessThan(0);
    }
  });

  it('falls back safely to pc01e2 for removed or unknown model ids', () => {
    expect(getYumboModel('standard').id).toBe('pc01e2');
    expect(getYumboModel('unknown').id).toBe('pc01e2');
  });
});

describe('solveFourBarLinkage2D', () => {
  const LINKAGE_CONFIGS: Record<
    YumboModelId,
    { gY: number; gZ: number; earY: number; earZ: number; len: number }
  > = {
    pc01e2: { gY: -0.55, gZ: 0.025, earY: 0.045, earZ: 0.088, len: 0.13 },
    pc05e1: { gY: -0.65, gZ: 0.03, earY: 0.052, earZ: 0.105, len: 0.155 },
    pc10mr2: { gY: -0.83, gZ: 0.035, earY: 0.06, earZ: 0.12, len: 0.185 },
    pc20mr5: { gY: -1.10, gZ: 0.045, earY: 0.076, earZ: 0.156, len: 0.24 },
    pc55mr5: { gY: -1.55, gZ: 0.065, earY: 0.108, earZ: 0.224, len: 0.335 },
    pc78uu10: { gY: -1.64, gZ: 0.068, earY: 0.116, earZ: 0.24, len: 0.355 },
    pc200_11: { gY: -2.44, gZ: 0.105, earY: 0.18, earZ: 0.36, len: 0.54 },
    pc350lc11: { gY: -2.66, gZ: 0.115, earY: 0.20, earZ: 0.39, len: 0.59 },
    pc700_11: { gY: -2.96, gZ: 0.135, earY: 0.23, earZ: 0.45, len: 0.68 },
    pc2000_11r: { gY: -3.17, gZ: 0.165, earY: 0.28, earZ: 0.55, len: 0.84 },
  };

  it('maintains exact link lengths without NaN across the full bucket sweep for all 10 models', () => {
    for (const model of YUMBO_MODEL_LIST) {
      const cfg = LINKAGE_CONFIGS[model.id];
      for (let theta = model.joints.bucket.min; theta <= model.joints.bucket.max; theta += 0.1) {
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const eY = model.pivots.BUCKET_PIVOT[1] + (cfg.earY * cosT - cfg.earZ * sinT);
        const eZ = model.pivots.BUCKET_PIVOT[2] + (cfg.earY * sinT + cfg.earZ * cosT);

        const j = solveFourBarLinkage2D(cfg.gY, cfg.gZ, eY, eZ, cfg.len, cfg.len, true);

        expect(Number.isFinite(j.y)).toBe(true);
        expect(Number.isFinite(j.z)).toBe(true);
        expect(Math.hypot(j.y - cfg.gY, j.z - cfg.gZ)).toBeCloseTo(cfg.len, 3);
        expect(Math.hypot(j.y - eY, j.z - eZ)).toBeCloseTo(cfg.len, 3);
        expect(j.z).toBeGreaterThan(cfg.gZ);
      }
    }
  });
});
