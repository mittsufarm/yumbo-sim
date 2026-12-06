import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { YUMBO_MODEL_LIST, type YumboModelId } from '../../config/yumboModels';
import { computeRequiredTorsoPitch } from '../operatorIK';
import {
  applyGripFingerPose,
  buildFrameQuaternion,
  poseHumanoidSeatedLegs,
  poseHumanoidUpperBodyAndArms,
  prepareHumanoidRig,
  resolveHumanoidBones,
} from '../humanoidRig';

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

function makeNamedBones(names: string[]): THREE.Group {
  const root = new THREE.Group();
  let prev: THREE.Object3D = root;
  for (const name of names) {
    const bone = new THREE.Bone();
    bone.name = name;
    prev.add(bone);
    prev = bone;
  }
  return root;
}

/**
 * Builds a synthetic VRoid-like hierarchy matching sample_female.glb's exact bind-pose geometry.
 */
function buildSyntheticFemaleRig(): THREE.Group {
  const sceneRoot = new THREE.Group();
  const makeBone = (name: string, parent: THREE.Object3D, pos: [number, number, number]): THREE.Bone => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(pos[0], pos[1], pos[2]);
    parent.add(b);
    return b;
  };

  // Mesh placeholder giving 1.625m height
  const meshGeo = new THREE.BoxGeometry(0.3, 1.625, 0.2);
  meshGeo.translate(0, 1.625 * 0.5, 0);
  const placeholderMesh = new THREE.Mesh(meshGeo, new THREE.MeshBasicMaterial());
  sceneRoot.add(placeholderMesh);

  const hips = makeBone('J_Bip_C_Hips', sceneRoot, [0, 0.9081, 0.0036]);
  const spine = makeBone('J_Bip_C_Spine', hips, [0, 0.052, 0.0125]);
  const chest = makeBone('J_Bip_C_Chest', spine, [0, 0.1131, 0.003]);
  const upperChest = makeBone('J_Bip_C_UpperChest', chest, [0, 0.1076, -0.0146]);
  const neck = makeBone('J_Bip_C_Neck', upperChest, [0, 0.1323, -0.0384]);
  makeBone('J_Bip_C_Head', neck, [0, 0.0732, 0.0092]);

  const lShoulder = makeBone('J_Bip_L_Shoulder', upperChest, [0.0224, 0.1057, -0.03]);
  const lUpperArm = makeBone('J_Bip_L_UpperArm', lShoulder, [0.0862, -0.0123, 0]);
  const lLowerArm = makeBone('J_Bip_L_LowerArm', lUpperArm, [0.2199, 0, 0]);
  const lHand = makeBone('J_Bip_L_Hand', lLowerArm, [0.2147, 0, 0]);
  makeBone('J_Bip_L_Middle1', lHand, [0.0664, 0.0074, 0.002]);
  makeBone('J_Bip_L_Index1', lHand, [0.0655, 0.0074, 0.0197]);
  const lThumb1 = makeBone('J_Bip_L_Thumb1', lHand, [0.0035, -0.01, 0.016]);
  lThumb1.quaternion.set(0.703, -0.247, 0.244, 0.621).normalize();
  const lThumb2 = makeBone('J_Bip_L_Thumb2', lThumb1, [0.0466, 0, 0]);
  makeBone('J_Bip_L_Thumb3', lThumb2, [0.0287, 0, 0]);

  const rShoulder = makeBone('J_Bip_R_Shoulder', upperChest, [-0.0224, 0.1057, -0.03]);
  const rUpperArm = makeBone('J_Bip_R_UpperArm', rShoulder, [-0.0862, -0.0123, 0]);
  const rLowerArm = makeBone('J_Bip_R_LowerArm', rUpperArm, [-0.2199, 0, 0]);
  const rHand = makeBone('J_Bip_R_Hand', rLowerArm, [-0.2147, 0, 0]);
  makeBone('J_Bip_R_Middle1', rHand, [-0.0664, 0.0074, 0.002]);
  makeBone('J_Bip_R_Index1', rHand, [-0.0655, 0.0074, 0.0197]);
  const rThumb1 = makeBone('J_Bip_R_Thumb1', rHand, [-0.0035, -0.01, 0.016]);
  rThumb1.quaternion.set(0.703, 0.247, -0.244, 0.621).normalize();
  const rThumb2 = makeBone('J_Bip_R_Thumb2', rThumb1, [-0.0466, 0, 0]);
  makeBone('J_Bip_R_Thumb3', rThumb2, [-0.0287, 0, 0]);

  const lUpperLeg = makeBone('J_Bip_L_UpperLeg', hips, [0.0772, -0.0398, -0.0037]);
  const lLowerLeg = makeBone('J_Bip_L_LowerLeg', lUpperLeg, [0, -0.3529, -0.0074]);
  const lFoot = makeBone('J_Bip_L_Foot', lLowerLeg, [0, -0.4147, -0.0249]);
  makeBone('J_Bip_L_ToeBase', lFoot, [0, -0.0631, 0.1107]);

  const rUpperLeg = makeBone('J_Bip_R_UpperLeg', hips, [-0.0772, -0.0398, -0.0037]);
  const rLowerLeg = makeBone('J_Bip_R_LowerLeg', rUpperLeg, [0, -0.3529, -0.0074]);
  const rFoot = makeBone('J_Bip_R_Foot', rLowerLeg, [0, -0.4147, -0.0249]);
  makeBone('J_Bip_R_ToeBase', rFoot, [0, -0.0631, 0.1107]);

  return sceneRoot;
}

describe('resolveHumanoidBones', () => {
  it('resolves VRoid J_Bip_*, Mixamo mixamorig*, and generic bone naming conventions', () => {
    const vroid = resolveHumanoidBones(
      makeNamedBones([
        'J_Bip_C_Hips',
        'J_Bip_C_Spine',
        'J_Bip_C_Chest',
        'J_Bip_C_UpperChest',
        'J_Bip_C_Neck',
        'J_Bip_C_Head',
        'J_Bip_L_UpperArm',
        'J_Bip_L_LowerArm',
        'J_Bip_L_Hand',
        'J_Bip_R_UpperLeg',
        'J_Bip_R_LowerLeg',
        'J_Bip_R_Foot',
      ])
    );
    expect(vroid.hips?.name).toBe('J_Bip_C_Hips');
    expect(vroid.upperChest?.name).toBe('J_Bip_C_UpperChest');
    expect(vroid.leftLowerArm?.name).toBe('J_Bip_L_LowerArm');
    expect(vroid.rightFoot?.name).toBe('J_Bip_R_Foot');

    const mixamo = resolveHumanoidBones(
      makeNamedBones([
        'mixamorigHips',
        'mixamorigSpine',
        'mixamorigSpine1',
        'mixamorigSpine2',
        'mixamorigLeftArm',
        'mixamorigLeftForeArm',
        'mixamorigLeftHand',
        'mixamorigRightUpLeg',
        'mixamorigRightLeg',
        'mixamorigRightFoot',
      ])
    );
    expect(mixamo.hips?.name).toBe('mixamorigHips');
    expect(mixamo.chest?.name).toBe('mixamorigSpine1');
    expect(mixamo.upperChest?.name).toBe('mixamorigSpine2');
    expect(mixamo.leftUpperArm?.name).toBe('mixamorigLeftArm');
    expect(mixamo.rightUpperLeg?.name).toBe('mixamorigRightUpLeg');

    const generic = resolveHumanoidBones(
      makeNamedBones(['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'LeftUpperArm', 'LeftLowerArm', 'LeftHand'])
    );
    expect(generic.hips?.name).toBe('Hips');
    expect(generic.chest?.name).toBe('Chest');
    expect(generic.leftHand?.name).toBe('LeftHand');
  });
});

describe('buildFrameQuaternion', () => {
  it('returns finite unit quaternions across normal, collinear, and degenerate vectors', () => {
    const cases: Array<[THREE.Vector3, THREE.Vector3]> = [
      [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)],
      [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 1)],
      [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 1, 0)],
      [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)],
    ];

    for (const [primary, ref] of cases) {
      const q = buildFrameQuaternion(primary, ref);
      expect(Number.isFinite(q.x)).toBe(true);
      expect(Number.isFinite(q.y)).toBe(true);
      expect(Number.isFinite(q.z)).toBe(true);
      expect(Number.isFinite(q.w)).toBe(true);
      expect(q.length()).toBeCloseTo(1, 5);
    }
  });
});

describe('humanoidRig excavator seating & IK', () => {
  it('poses seated legs, feet, and arms cleanly without NaN across all 10 excavators', () => {
    const hipOffset = { heightAboveSeat: 0.115, forwardOffset: 0.02 };

    for (const machine of YUMBO_MODEL_LIST) {
      const rootGroup = new THREE.Group();
      const modelGroup = new THREE.Group();
      const sceneRoot = buildSyntheticFemaleRig();
      modelGroup.add(sceneRoot);
      rootGroup.add(modelGroup);

      const rig = prepareHumanoidRig(sceneRoot, { scale: 1.0, facingRotationY: 0 });
      const [sx, sy, sz] = machine.seat.seatPos;
      modelGroup.position.set(
        sx - rig.hipsBindPosCS.x,
        sy + hipOffset.heightAboveSeat - rig.hipsBindPosCS.y,
        sz + hipOffset.forwardOffset - rig.hipsBindPosCS.z
      );

      applyGripFingerPose(rig);
      poseHumanoidSeatedLegs(rig, machine.seat, hipOffset);

      const grips = MODEL_GRIP_TARGETS[machine.id];
      const hipMid = new THREE.Vector3(sx, sy + hipOffset.heightAboveSeat, sz + hipOffset.forwardOffset);
      const maxReach = rig.upperArmLen + rig.forearmLen + rig.wristToGripLen;

      for (const mode of ['work', 'travel'] as const) {
        const leftTarget = new THREE.Vector3(...(mode === 'work' ? grips.workLeft : grips.travelLeft));
        const rightTarget = new THREE.Vector3(...(mode === 'work' ? grips.workRight : grips.travelRight));

        const pitch = computeRequiredTorsoPitch(
          hipMid,
          rig.spineHeight,
          rig.shoulderHalfWidth,
          leftTarget,
          rightTarget,
          maxReach,
          machine.seat.baseTorsoPitch
        );

        poseHumanoidUpperBodyAndArms(rig, {
          rootGroup,
          leftHandTarget: leftTarget,
          rightHandTarget: rightTarget,
          torsoPitch: pitch,
          torsoYaw: 0,
          headYaw: 0,
          driveBlend: mode === 'travel' ? 1 : 0,
        });

        rootGroup.updateMatrixWorld(true);

        // Every bone quaternion remains finite & normalized
        rig.restData.forEach(({ bone }) => {
          expect(Number.isFinite(bone.quaternion.x)).toBe(true);
          expect(Number.isFinite(bone.quaternion.y)).toBe(true);
          expect(Number.isFinite(bone.quaternion.z)).toBe(true);
          expect(Number.isFinite(bone.quaternion.w)).toBe(true);
          expect(bone.quaternion.length()).toBeCloseTo(1, 4);
        });

        // Ankles align with footrest targets
        const lFootPos = new THREE.Vector3();
        const rFootPos = new THREE.Vector3();
        rig.bones.leftFoot!.getWorldPosition(lFootPos);
        rig.bones.rightFoot!.getWorldPosition(rFootPos);
        expect(lFootPos.distanceTo(new THREE.Vector3(machine.seat.leftFootPos[0], machine.seat.leftFootPos[1] + rig.footSoleOffsetY, machine.seat.leftFootPos[2] - 0.03))).toBeLessThan(0.03);
        expect(rFootPos.distanceTo(new THREE.Vector3(machine.seat.rightFootPos[0], machine.seat.rightFootPos[1] + rig.footSoleOffsetY, machine.seat.rightFootPos[2] - 0.03))).toBeLessThan(0.03);

        // Knees remain above seat cushion and clear of PC01E-2 straddle spine
        const lKneePos = new THREE.Vector3();
        const rKneePos = new THREE.Vector3();
        rig.bones.leftLowerLeg!.getWorldPosition(lKneePos);
        rig.bones.rightLowerLeg!.getWorldPosition(rKneePos);
        if (machine.id === 'pc01e2') {
          expect(Math.abs(lKneePos.x)).toBeGreaterThan(0.16);
          expect(Math.abs(rKneePos.x)).toBeGreaterThan(0.16);
        } else {
          expect(lKneePos.y).toBeGreaterThanOrEqual(sy - 0.04);
          expect(rKneePos.y).toBeGreaterThanOrEqual(sy - 0.04);
        }

        // Palm pockets align with grips, palms face inward, and thumbs wrap on the INSIDE of levers
        const lMidPos = new THREE.Vector3();
        const rMidPos = new THREE.Vector3();
        const lThumb3Pos = new THREE.Vector3();
        const rThumb3Pos = new THREE.Vector3();
        const lHandQuat = new THREE.Quaternion();
        const rHandQuat = new THREE.Quaternion();
        rig.bones.leftFingers.middle[0]!.getWorldPosition(lMidPos);
        rig.bones.rightFingers.middle[0]!.getWorldPosition(rMidPos);
        rig.bones.leftFingers.thumb[2]!.getWorldPosition(lThumb3Pos);
        rig.bones.rightFingers.thumb[2]!.getWorldPosition(rThumb3Pos);
        rig.bones.leftHand!.getWorldQuaternion(lHandQuat);
        rig.bones.rightHand!.getWorldQuaternion(rHandQuat);

        const lPalmNormal = new THREE.Vector3(0, -1, 0).applyQuaternion(lHandQuat);
        const rPalmNormal = new THREE.Vector3(0, -1, 0).applyQuaternion(rHandQuat);
        expect(lPalmNormal.x).toBeLessThan(-0.7);
        expect(rPalmNormal.x).toBeGreaterThan(0.7);

        // Knuckles stay on the outside of the lever while thumbs oppose on the inside
        expect(lMidPos.x).toBeGreaterThan(leftTarget.x);
        expect(rMidPos.x).toBeLessThan(rightTarget.x);
        expect(lThumb3Pos.x).toBeLessThan(leftTarget.x);
        expect(rThumb3Pos.x).toBeGreaterThan(rightTarget.x);

        expect(lMidPos.distanceTo(leftTarget)).toBeLessThan(0.08);
        expect(rMidPos.distanceTo(rightTarget)).toBeLessThan(0.08);
      }
    }
  });
});
