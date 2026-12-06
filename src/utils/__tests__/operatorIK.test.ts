import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  getOperatorModel,
  OPERATOR_MODEL_LIST,
  OPERATOR_MODELS,
  resolveOperatorGlbUrl,
} from '../../config/operatorModels';
import { YUMBO_MODEL_LIST, type YumboModelId } from '../../config/yumboModels';
import {
  computeDemoStickInputs,
  computeRequiredTorsoPitch,
  solveTwoBoneIK3D,
} from '../operatorIK';

// Work and travel grip local positions (UpperBody space) for each excavator
const MODEL_GRIP_TARGETS: Record<
  YumboModelId,
  {
    workLeft: [number, number, number];
    workRight: [number, number, number];
    travelLeft: [number, number, number];
    travelRight: [number, number, number];
  }
> = {
  pc01e2: {
    workLeft: [0.145, 0.74, 0.24],
    workRight: [-0.145, 0.74, 0.24],
    travelLeft: [0.042, 0.68, 0.29],
    travelRight: [-0.042, 0.68, 0.29],
  },
  pc05e1: {
    workLeft: [0.255, 0.76, 0.02],
    workRight: [-0.255, 0.76, 0.02],
    travelLeft: [0.042, 0.71, 0.36],
    travelRight: [-0.042, 0.71, 0.36],
  },
  pc10mr2: {
    workLeft: [0.275, 0.80, 0.08],
    workRight: [-0.275, 0.80, 0.08],
    travelLeft: [0.048, 0.76, 0.37],
    travelRight: [-0.048, 0.76, 0.37],
  },
  pc20mr5: {
    workLeft: [0.295, 0.85, 0.08],
    workRight: [-0.295, 0.85, 0.08],
    travelLeft: [0.052, 0.81, 0.39],
    travelRight: [-0.052, 0.81, 0.39],
  },
  pc55mr5: {
    workLeft: [0.765, 1.01, 0.06],
    workRight: [0.195, 1.01, 0.06],
    travelLeft: [0.530, 0.97, 0.37],
    travelRight: [0.430, 0.97, 0.37],
  },
  pc78uu10: {
    workLeft: [0.875, 1.01, 0.06],
    workRight: [0.285, 1.01, 0.06],
    travelLeft: [0.632, 0.97, 0.37],
    travelRight: [0.528, 0.97, 0.37],
  },
  pc200_11: {
    workLeft: [1.10, 1.01, 0.30],
    workRight: [0.50, 1.01, 0.30],
    travelLeft: [0.852, 0.97, 0.61],
    travelRight: [0.748, 0.97, 0.61],
  },
  pc350lc11: {
    workLeft: [1.22, 1.09, 0.38],
    workRight: [0.62, 1.09, 0.38],
    travelLeft: [0.972, 1.05, 0.69],
    travelRight: [0.868, 1.05, 0.69],
  },
  pc700_11: {
    workLeft: [1.42, 1.11, 0.56],
    workRight: [0.82, 1.11, 0.56],
    travelLeft: [1.172, 1.07, 0.87],
    travelRight: [1.068, 1.07, 0.87],
  },
  pc2000_11r: {
    workLeft: [2.55, 3.89, 1.32],
    workRight: [1.95, 3.89, 1.32],
    travelLeft: [2.302, 3.85, 1.63],
    travelRight: [2.198, 3.85, 1.63],
  },
};

describe('operatorModels', () => {
  it('defines Japanese average adult heights and distinct solid colors for male and female', () => {
    expect(OPERATOR_MODEL_LIST.map((m) => m.id)).toEqual(['male', 'female', 'none']);
    expect(OPERATOR_MODELS.male.body?.totalHeight).toBeCloseTo(1.715, 3);
    expect(OPERATOR_MODELS.female.body?.totalHeight).toBeCloseTo(1.580, 3);
    expect(OPERATOR_MODELS.male.color).not.toBe(OPERATOR_MODELS.female.color);
    expect(OPERATOR_MODELS.none.body).toBeNull();
  });

  it('falls back safely to male for unknown operator ids', () => {
    expect(getOperatorModel('unknown').id).toBe('male');
    expect(getOperatorModel(undefined).id).toBe('male');
    expect(getOperatorModel('female').id).toBe('female');
    expect(getOperatorModel('none').id).toBe('none');
  });

  it('configures male and female GLB operator models and resolves Vite base URLs cleanly', () => {
    expect(OPERATOR_MODELS.male.glb?.path).toBe('models/operators/sample_male.glb');
    expect(OPERATOR_MODELS.female.glb?.path).toBe('models/operators/sample_female.glb');
    expect(OPERATOR_MODELS.none.glb).toBeNull();
    expect(resolveOperatorGlbUrl('models/operators/sample_female.glb', '/')).toBe(
      '/models/operators/sample_female.glb'
    );
    expect(resolveOperatorGlbUrl('/models/operators/sample_female.glb', '/yumbo-sim/')).toBe(
      '/yumbo-sim/models/operators/sample_female.glb'
    );
    expect(resolveOperatorGlbUrl('models/operators/sample_female.glb', '/yumbo-sim')).toBe(
      '/yumbo-sim/models/operators/sample_female.glb'
    );
  });
});

describe('solveTwoBoneIK3D', () => {
  it('preserves exact bone segment lengths without NaN across edge cases', () => {
    const root = new THREE.Vector3(0.2, 1.2, 0);
    const pole = new THREE.Vector3(0.5, -0.7, -0.3);
    const len1 = 0.305;
    const len2 = 0.275;

    const testTargets = [
      new THREE.Vector3(0.22, 0.9, 0.32),   // normal work reach
      new THREE.Vector3(0.2, 1.2, 0.01),    // very close to root
      new THREE.Vector3(0.2, 0.2, 2.0),     // over-extended
      new THREE.Vector3(0.2, 1.2 + 0.4, 0), // collinear with fallback pole
    ];

    for (const target of testTargets) {
      const { mid, end } = solveTwoBoneIK3D(root, target, pole, len1, len2);
      expect(Number.isFinite(mid.x)).toBe(true);
      expect(Number.isFinite(mid.y)).toBe(true);
      expect(Number.isFinite(mid.z)).toBe(true);
      expect(Number.isFinite(end.x)).toBe(true);
      expect(Number.isFinite(end.y)).toBe(true);
      expect(Number.isFinite(end.z)).toBe(true);
      expect(mid.distanceTo(root)).toBeCloseTo(len1, 4);
      expect(end.distanceTo(mid)).toBeCloseTo(len2, 4);
    }
  });
});

describe('computeRequiredTorsoPitch', () => {
  it('keeps both work and travel grips within reach across all 9 excavators for male and female', () => {
    const operators = [OPERATOR_MODELS.male, OPERATOR_MODELS.female];

    for (const op of operators) {
      const body = op.body!;
      const spineHeight = body.shoulderHeightFromSeat - body.hipHeightFromSeat;
      const maxArmLen = body.upperArmLen + body.forearmLen;

      for (const machine of YUMBO_MODEL_LIST) {
        const grips = MODEL_GRIP_TARGETS[machine.id];
        const [sx, sy, sz] = machine.seat.seatPos;
        const hipPivot = new THREE.Vector3(sx, sy + body.hipHeightFromSeat + 0.03, sz);

        for (const mode of ['work', 'travel'] as const) {
          const leftT = new THREE.Vector3(
            ...(mode === 'work' ? grips.workLeft : grips.travelLeft)
          );
          const rightT = new THREE.Vector3(
            ...(mode === 'work' ? grips.workRight : grips.travelRight)
          );

          const pitch = computeRequiredTorsoPitch(
            hipPivot,
            spineHeight,
            body.shoulderHalfWidth,
            leftT,
            rightT,
            maxArmLen,
            machine.seat.baseTorsoPitch
          );

          expect(pitch).toBeGreaterThanOrEqual(-0.12);
          expect(pitch).toBeLessThanOrEqual(0.58);

          const shY = hipPivot.y + spineHeight * Math.cos(pitch);
          const shZ = hipPivot.z + spineHeight * Math.sin(pitch);
          const lDist = leftT.distanceTo(
            new THREE.Vector3(hipPivot.x + body.shoulderHalfWidth, shY, shZ)
          );
          const rDist = rightT.distanceTo(
            new THREE.Vector3(hipPivot.x - body.shoulderHalfWidth, shY, shZ)
          );

          // Hands must reach within total arm length with headroom
          expect(lDist).toBeLessThanOrEqual(maxArmLen * 1.05);
          expect(rDist).toBeLessThanOrEqual(maxArmLen * 1.05);
        }
      }
    }
  });

  it('keeps legs above seat cushions, within reach, and clear of PC01E-2 straddle spine for male and female', () => {
    const operators = [OPERATOR_MODELS.male, OPERATOR_MODELS.female];

    for (const op of operators) {
      const body = op.body!;
      for (const machine of YUMBO_MODEL_LIST) {
        const [sx, sy, sz] = machine.seat.seatPos;
        const [lfx, lfy, lfz] = machine.seat.leftFootPos;
        const [rfx, rfy, rfz] = machine.seat.rightFootPos;

        const lHip = new THREE.Vector3(sx + body.hipHalfWidth, sy + body.hipHeightFromSeat, sz + 0.05);
        const rHip = new THREE.Vector3(sx - body.hipHalfWidth, sy + body.hipHeightFromSeat, sz + 0.05);
        const lAnkle = new THREE.Vector3(lfx, lfy + body.footSize[1] * 0.65, lfz - 0.04);
        const rAnkle = new THREE.Vector3(rfx, rfy + body.footSize[1] * 0.65, rfz - 0.04);

        const maxLegLen = body.thighLen + body.shinLen;
        expect(lHip.distanceTo(lAnkle)).toBeLessThanOrEqual(maxLegLen);
        expect(rHip.distanceTo(rAnkle)).toBeLessThanOrEqual(maxLegLen);

        const lLeg = solveTwoBoneIK3D(
          lHip,
          lAnkle,
          new THREE.Vector3(machine.seat.kneeSpread, 0.78, 0.85),
          body.thighLen,
          body.shinLen
        );
        const rLeg = solveTwoBoneIK3D(
          rHip,
          rAnkle,
          new THREE.Vector3(-machine.seat.kneeSpread, 0.78, 0.85),
          body.thighLen,
          body.shinLen
        );

        expect(Number.isFinite(lLeg.mid.y)).toBe(true);
        expect(Number.isFinite(rLeg.mid.y)).toBe(true);
        expect(lLeg.mid.distanceTo(lAnkle)).toBeCloseTo(body.shinLen, 3);
        expect(rLeg.mid.distanceTo(rAnkle)).toBeCloseTo(body.shinLen, 3);

        if (machine.id === 'pc01e2') {
          expect(Math.abs(lLeg.mid.x)).toBeGreaterThan(0.16);
          expect(Math.abs(rLeg.mid.x)).toBeGreaterThan(0.16);
          expect(Math.abs(lAnkle.x)).toBeGreaterThan(0.18);
          expect(Math.abs(rAnkle.x)).toBeGreaterThan(0.18);
          expect(lLeg.mid.y).toBeGreaterThan(0.32);
          expect(rLeg.mid.y).toBeGreaterThan(0.32);
        } else {
          expect(lLeg.mid.y).toBeGreaterThanOrEqual(sy - 0.04);
          expect(rLeg.mid.y).toBeGreaterThanOrEqual(sy - 0.04);
        }
      }
    }
  });
});

describe('computeDemoStickInputs', () => {
  it('stays within [-1, 1] and produces non-zero motion over time', () => {
    let maxMag = 0;
    for (let t = 0; t < 12; t += 0.25) {
      const s = computeDemoStickInputs(t);
      for (const v of [s.left.x, s.left.y, s.right.x, s.right.y]) {
        expect(v).toBeGreaterThanOrEqual(-1);
        expect(v).toBeLessThanOrEqual(1);
        maxMag = Math.max(maxMag, Math.abs(v));
      }
    }
    expect(maxMag).toBeGreaterThan(0.5);
  });
});
