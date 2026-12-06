import * as THREE from 'three';
import type { YumboSeatConfig } from '../config/yumboModels';
import { solveTwoBoneIK3D } from './operatorIK';

export interface HumanoidBoneMap {
  hips: THREE.Bone | null;
  spine: THREE.Bone | null;
  chest: THREE.Bone | null;
  upperChest: THREE.Bone | null;
  neck: THREE.Bone | null;
  head: THREE.Bone | null;
  leftShoulder: THREE.Bone | null;
  leftUpperArm: THREE.Bone | null;
  leftLowerArm: THREE.Bone | null;
  leftHand: THREE.Bone | null;
  rightShoulder: THREE.Bone | null;
  rightUpperArm: THREE.Bone | null;
  rightLowerArm: THREE.Bone | null;
  rightHand: THREE.Bone | null;
  leftUpperLeg: THREE.Bone | null;
  leftLowerLeg: THREE.Bone | null;
  leftFoot: THREE.Bone | null;
  leftToe: THREE.Bone | null;
  rightUpperLeg: THREE.Bone | null;
  rightLowerLeg: THREE.Bone | null;
  rightFoot: THREE.Bone | null;
  rightToe: THREE.Bone | null;
  leftFingers: {
    thumb: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
    index: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
    middle: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
    ring: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
    little: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
  };
  rightFingers: {
    thumb: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
    index: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
    middle: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
    ring: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
    little: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
  };
}

interface BoneRestData {
  bone: THREE.Bone;
  restLocalQuat: THREE.Quaternion;
  restCSQuat: THREE.Quaternion;
  bindPosCS: THREE.Vector3;
}

export interface PreparedHumanoidRig {
  root: THREE.Object3D;
  bones: HumanoidBoneMap;
  facingRotationY: number;
  facingQuat: THREE.Quaternion;
  effectiveScale: number;
  rawHeight: number;
  hipsBindPosCS: THREE.Vector3;
  hipsParentCSQuat: THREE.Quaternion;
  lHipOffsetFromHips: THREE.Vector3;
  rHipOffsetFromHips: THREE.Vector3;
  thighLen: number;
  shinLen: number;
  upperArmLen: number;
  forearmLen: number;
  wristToGripLen: number;
  spineHeight: number;
  shoulderHalfWidth: number;
  footSoleOffsetY: number;
  restData: Map<THREE.Bone, BoneRestData>;
  bindFramesInv: {
    leftUpperArm: THREE.Quaternion;
    leftLowerArm: THREE.Quaternion;
    rightUpperArm: THREE.Quaternion;
    rightLowerArm: THREE.Quaternion;
    leftUpperLeg: THREE.Quaternion;
    leftLowerLeg: THREE.Quaternion;
    rightUpperLeg: THREE.Quaternion;
    rightLowerLeg: THREE.Quaternion;
  };
}

export interface PrepareHumanoidRigOptions {
  scale?: number;
  targetHeight?: number;
  facingRotationY?: number;
  footSoleOffsetY?: number;
}

export interface HipPlacementOffset {
  heightAboveSeat: number;
  forwardOffset: number;
}

export interface UpperBodyPoseParams {
  rootGroup: THREE.Object3D;
  leftHandTarget: THREE.Vector3;
  rightHandTarget: THREE.Vector3;
  torsoPitch: number;
  torsoYaw: number;
  headYaw: number;
  driveBlend: number;
}

// Reusable scratch objects for zero per-frame allocations
const _upAxis = new THREE.Vector3(0, 1, 0);
const _fwdAxis = new THREE.Vector3(0, 0, 1);
const _u = new THREE.Vector3();
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _deltaQuat = new THREE.Quaternion();
const _currFrame = new THREE.Quaternion();
const _targetCS = new THREE.Quaternion();
const _invParentCS = new THREE.Quaternion();
const _prevCS = new THREE.Quaternion();
const _torsoTopCS = new THREE.Quaternion();
const _lShoulderParentCS = new THREE.Quaternion();
const _rShoulderParentCS = new THREE.Quaternion();
const _lUpperArmCS = new THREE.Quaternion();
const _rUpperArmCS = new THREE.Quaternion();
const _lUpperLegCS = new THREE.Quaternion();
const _lLowerLegCS = new THREE.Quaternion();
const _rUpperLegCS = new THREE.Quaternion();
const _rLowerLegCS = new THREE.Quaternion();
const _hipsPos = new THREE.Vector3();
const _lHipPos = new THREE.Vector3();
const _rHipPos = new THREE.Vector3();
const _lAnkleTarget = new THREE.Vector3();
const _rAnkleTarget = new THREE.Vector3();
const _lKneePos = new THREE.Vector3();
const _rKneePos = new THREE.Vector3();
const _lFootOut = new THREE.Vector3();
const _rFootOut = new THREE.Vector3();
const _lKneePole = new THREE.Vector3();
const _rKneePole = new THREE.Vector3();
const _lShoulderPos = new THREE.Vector3();
const _rShoulderPos = new THREE.Vector3();
const _lElbowPos = new THREE.Vector3();
const _rElbowPos = new THREE.Vector3();
const _lPalmOut = new THREE.Vector3();
const _rPalmOut = new THREE.Vector3();
const _lElbowPole = new THREE.Vector3();
const _rElbowPole = new THREE.Vector3();
const _lElbowCrease = new THREE.Vector3();
const _rElbowCrease = new THREE.Vector3();
const _lThumbRef = new THREE.Vector3();
const _rThumbRef = new THREE.Vector3();
const _lBackOfHand = new THREE.Vector3();
const _rBackOfHand = new THREE.Vector3();
const _lKnuckleTarget = new THREE.Vector3();
const _rKnuckleTarget = new THREE.Vector3();
const _lKneePoleOut = new THREE.Vector3();
const _rKneePoleOut = new THREE.Vector3();
const _segDir = new THREE.Vector3();
const _chordDir = new THREE.Vector3();
const _perpDir = new THREE.Vector3();
const _fallbackPerp = new THREE.Vector3();
const _scratchPos = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchScale = new THREE.Vector3();
const _rootInvWorld = new THREE.Matrix4();
const _relMatrix = new THREE.Matrix4();

function normalizeBoneKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findBone(byKey: Map<string, THREE.Bone>, aliases: readonly string[]): THREE.Bone | null {
  for (const alias of aliases) {
    const found = byKey.get(normalizeBoneKey(alias));
    if (found) return found;
  }
  return null;
}

function findFingerTriple(
  byKey: Map<string, THREE.Bone>,
  side: 'L' | 'R',
  finger: 'Thumb' | 'Index' | 'Middle' | 'Ring' | 'Little'
): [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null] {
  const fullSide = side === 'L' ? 'Left' : 'Right';
  const altFinger = finger === 'Little' ? 'Pinky' : finger;
  return [1, 2, 3].map((idx) =>
    findBone(byKey, [
      `J_Bip_${side}_${finger}${idx}`,
      `mixamorig${fullSide}Hand${altFinger}${idx}`,
      `${fullSide}${finger}${idx}`,
      `${fullSide}Hand${altFinger}${idx}`,
      `${finger}${idx}_${side}`,
    ])
  ) as [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
}

/**
 * Discovers standard humanoid bones across VRoid/VRM (`J_Bip_*`), Mixamo (`mixamorig*`),
 * and generic Blender/Unity humanoid rigs.
 */
export function resolveHumanoidBones(root: THREE.Object3D): HumanoidBoneMap {
  const byKey = new Map<string, THREE.Bone>();

  root.traverse((obj) => {
    if ((obj as THREE.Bone).isBone && obj.name) {
      const key = normalizeBoneKey(obj.name);
      if (!byKey.has(key)) {
        byKey.set(key, obj as THREE.Bone);
      }
    }
  });

  return {
    hips: findBone(byKey, ['J_Bip_C_Hips', 'mixamorigHips', 'Hips', 'Pelvis', 'hip']),
    spine: findBone(byKey, ['J_Bip_C_Spine', 'mixamorigSpine', 'Spine', 'Spine01']),
    chest: findBone(byKey, ['J_Bip_C_Chest', 'mixamorigSpine1', 'Chest', 'Spine1']),
    upperChest: findBone(byKey, ['J_Bip_C_UpperChest', 'mixamorigSpine2', 'UpperChest', 'Spine2']),
    neck: findBone(byKey, ['J_Bip_C_Neck', 'mixamorigNeck', 'Neck']),
    head: findBone(byKey, ['J_Bip_C_Head', 'mixamorigHead', 'Head']),
    leftShoulder: findBone(byKey, ['J_Bip_L_Shoulder', 'mixamorigLeftShoulder', 'LeftShoulder', 'Clavicle_L', 'Shoulder_L']),
    leftUpperArm: findBone(byKey, ['J_Bip_L_UpperArm', 'mixamorigLeftArm', 'LeftUpperArm', 'LeftArm', 'UpperArm_L']),
    leftLowerArm: findBone(byKey, ['J_Bip_L_LowerArm', 'mixamorigLeftForeArm', 'LeftLowerArm', 'LeftForeArm', 'LowerArm_L']),
    leftHand: findBone(byKey, ['J_Bip_L_Hand', 'mixamorigLeftHand', 'LeftHand', 'Hand_L']),
    rightShoulder: findBone(byKey, ['J_Bip_R_Shoulder', 'mixamorigRightShoulder', 'RightShoulder', 'Clavicle_R', 'Shoulder_R']),
    rightUpperArm: findBone(byKey, ['J_Bip_R_UpperArm', 'mixamorigRightArm', 'RightUpperArm', 'RightArm', 'UpperArm_R']),
    rightLowerArm: findBone(byKey, ['J_Bip_R_LowerArm', 'mixamorigRightForeArm', 'RightLowerArm', 'RightForeArm', 'LowerArm_R']),
    rightHand: findBone(byKey, ['J_Bip_R_Hand', 'mixamorigRightHand', 'RightHand', 'Hand_R']),
    leftUpperLeg: findBone(byKey, ['J_Bip_L_UpperLeg', 'mixamorigLeftUpLeg', 'LeftUpperLeg', 'LeftUpLeg', 'Thigh_L']),
    leftLowerLeg: findBone(byKey, ['J_Bip_L_LowerLeg', 'mixamorigLeftLeg', 'LeftLowerLeg', 'LeftLeg', 'Shin_L']),
    leftFoot: findBone(byKey, ['J_Bip_L_Foot', 'mixamorigLeftFoot', 'LeftFoot', 'Foot_L']),
    leftToe: findBone(byKey, ['J_Bip_L_ToeBase', 'mixamorigLeftToeBase', 'LeftToeBase', 'LeftToes', 'Toe_L']),
    rightUpperLeg: findBone(byKey, ['J_Bip_R_UpperLeg', 'mixamorigRightUpLeg', 'RightUpperLeg', 'RightUpLeg', 'Thigh_R']),
    rightLowerLeg: findBone(byKey, ['J_Bip_R_LowerLeg', 'mixamorigRightLeg', 'RightLowerLeg', 'RightLeg', 'Shin_R']),
    rightFoot: findBone(byKey, ['J_Bip_R_Foot', 'mixamorigRightFoot', 'RightFoot', 'Foot_R']),
    rightToe: findBone(byKey, ['J_Bip_R_ToeBase', 'mixamorigRightToeBase', 'RightToeBase', 'RightToes', 'Toe_R']),
    leftFingers: {
      thumb: findFingerTriple(byKey, 'L', 'Thumb'),
      index: findFingerTriple(byKey, 'L', 'Index'),
      middle: findFingerTriple(byKey, 'L', 'Middle'),
      ring: findFingerTriple(byKey, 'L', 'Ring'),
      little: findFingerTriple(byKey, 'L', 'Little'),
    },
    rightFingers: {
      thumb: findFingerTriple(byKey, 'R', 'Thumb'),
      index: findFingerTriple(byKey, 'R', 'Index'),
      middle: findFingerTriple(byKey, 'R', 'Middle'),
      ring: findFingerTriple(byKey, 'R', 'Ring'),
      little: findFingerTriple(byKey, 'R', 'Little'),
    },
  };
}

/**
 * Resets all unique `THREE.Skeleton`s under `root` back to their inverse-bind T-pose.
 * Required when a GLB was exported mid-animation (such as `sample_female.glb`).
 */
export function resetSkeletonsToBindPose(root: THREE.Object3D): void {
  const skeletons = new Set<THREE.Skeleton>();
  root.traverse((obj) => {
    const skinned = obj as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh && skinned.skeleton) {
      skeletons.add(skinned.skeleton);
    }
  });
  for (const skeleton of skeletons) {
    skeleton.pose();
  }
  root.updateMatrixWorld(true);
}

/**
 * Constructs a right-handed orthonormal frame quaternion whose X axis aligns with
 * `primaryAxis` and Z axis aligns with `refAxis` orthogonalized against `primaryAxis`.
 */
export function buildFrameQuaternion(
  primaryAxis: THREE.Vector3,
  refAxis: THREE.Vector3,
  outQuat: THREE.Quaternion = new THREE.Quaternion()
): THREE.Quaternion {
  _u.copy(primaryAxis);
  if (_u.lengthSq() < 1e-10) {
    _u.set(1, 0, 0);
  } else {
    _u.normalize();
  }

  _w.copy(refAxis).addScaledVector(_u, -refAxis.dot(_u));
  if (_w.lengthSq() < 1e-8) {
    const fallback = Math.abs(_u.z) < 0.9 ? _fwdAxis : _upAxis;
    _w.crossVectors(_u, fallback);
  }
  _w.normalize();

  _v.crossVectors(_w, _u).normalize();
  _mat.makeBasis(_u, _v, _w);
  outQuat.setFromRotationMatrix(_mat).normalize();
  return outQuat;
}

function measureBindMeshBoundsY(root: THREE.Object3D): { minY: number; maxY: number } {
  let minY = Infinity;
  let maxY = -Infinity;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    if (!mesh.geometry.boundingBox) {
      mesh.geometry.computeBoundingBox();
    }
    const bb = mesh.geometry.boundingBox;
    if (!bb) return;
    minY = Math.min(minY, bb.min.y);
    maxY = Math.max(maxY, bb.max.y);
  });

  if (!Number.isFinite(minY) || !Number.isFinite(maxY) || maxY <= minY) {
    const box = new THREE.Box3().setFromObject(root);
    if (!box.isEmpty()) {
      return { minY: box.min.y, maxY: box.max.y };
    }
    return { minY: 0, maxY: 1.6 };
  }

  return { minY, maxY };
}

function computeBindFrameInv(
  parentBone: THREE.Bone | null,
  childBone: THREE.Bone | null,
  restData: Map<THREE.Bone, BoneRestData>,
  fallbackDir: THREE.Vector3,
  refAxis: THREE.Vector3
): THREE.Quaternion {
  const dir = _segDir.copy(fallbackDir);
  if (parentBone && childBone) {
    const pData = restData.get(parentBone);
    const cData = restData.get(childBone);
    if (pData && cData) {
      dir.subVectors(cData.bindPosCS, pData.bindPosCS);
    }
  }
  return buildFrameQuaternion(dir, refAxis, new THREE.Quaternion()).invert();
}

/**
 * Resets a cloned GLB scene to bind pose, records rest quaternions and scaled bone lengths
 * in Character Space (+Z forward, +Y up, +X left), and precomputes inverse bind limb frames.
 */
export function prepareHumanoidRig(
  root: THREE.Object3D,
  options: PrepareHumanoidRigOptions = {}
): PreparedHumanoidRig {
  resetSkeletonsToBindPose(root);
  const bones = resolveHumanoidBones(root);

  const boundsY = measureBindMeshBoundsY(root);
  const rawHeight = Math.max(0.2, boundsY.maxY - boundsY.minY);
  const effectiveScale =
    options.targetHeight && options.targetHeight > 0.2
      ? options.targetHeight / rawHeight
      : (options.scale ?? 1.0);

  const facingRotationY = options.facingRotationY ?? 0;
  const facingQuat = new THREE.Quaternion().setFromAxisAngle(_upAxis, facingRotationY);

  root.updateMatrixWorld(true);
  _rootInvWorld.copy(root.matrixWorld).invert();

  const restData = new Map<THREE.Bone, BoneRestData>();
  root.traverse((obj) => {
    if (!(obj as THREE.Bone).isBone) return;
    const bone = obj as THREE.Bone;
    _relMatrix.multiplyMatrices(_rootInvWorld, bone.matrixWorld);
    _relMatrix.decompose(_scratchPos, _scratchQuat, _scratchScale);

    const bindPosCS = _scratchPos.clone().multiplyScalar(effectiveScale).applyQuaternion(facingQuat);
    const restCSQuat = facingQuat.clone().multiply(_scratchQuat).normalize();
    restData.set(bone, {
      bone,
      restLocalQuat: bone.quaternion.clone(),
      restCSQuat,
      bindPosCS,
    });
  });

  const hipsParentCSQuat = new THREE.Quaternion().copy(facingQuat);
  if (bones.hips?.parent) {
    _relMatrix.multiplyMatrices(_rootInvWorld, bones.hips.parent.matrixWorld);
    _relMatrix.decompose(_scratchPos, _scratchQuat, _scratchScale);
    hipsParentCSQuat.multiplyQuaternions(facingQuat, _scratchQuat).normalize();
  }

  const hipsData = bones.hips ? restData.get(bones.hips) : undefined;
  const hipsBindPosCS = hipsData ? hipsData.bindPosCS.clone() : new THREE.Vector3(0, 0.9 * effectiveScale, 0);

  const lUpLegPos = bones.leftUpperLeg ? restData.get(bones.leftUpperLeg)?.bindPosCS : undefined;
  const rUpLegPos = bones.rightUpperLeg ? restData.get(bones.rightUpperLeg)?.bindPosCS : undefined;
  const lLowLegPos = bones.leftLowerLeg ? restData.get(bones.leftLowerLeg)?.bindPosCS : undefined;
  const lFootPos = bones.leftFoot ? restData.get(bones.leftFoot)?.bindPosCS : undefined;
  const lUpArmPos = bones.leftUpperArm ? restData.get(bones.leftUpperArm)?.bindPosCS : undefined;
  const lLowArmPos = bones.leftLowerArm ? restData.get(bones.leftLowerArm)?.bindPosCS : undefined;
  const lHandPos = bones.leftHand ? restData.get(bones.leftHand)?.bindPosCS : undefined;
  const lMid1Pos = bones.leftFingers.middle[0]
    ? restData.get(bones.leftFingers.middle[0])?.bindPosCS
    : bones.leftFingers.index[0]
      ? restData.get(bones.leftFingers.index[0])?.bindPosCS
      : undefined;

  const lHipOffsetFromHips = lUpLegPos
    ? lUpLegPos.clone().sub(hipsBindPosCS)
    : new THREE.Vector3(0.08 * effectiveScale, -0.04 * effectiveScale, 0);
  const rHipOffsetFromHips = rUpLegPos
    ? rUpLegPos.clone().sub(hipsBindPosCS)
    : new THREE.Vector3(-0.08 * effectiveScale, -0.04 * effectiveScale, 0);

  const thighLen =
    lUpLegPos && lLowLegPos ? lUpLegPos.distanceTo(lLowLegPos) : 0.36 * effectiveScale;
  const shinLen =
    lLowLegPos && lFootPos ? lLowLegPos.distanceTo(lFootPos) : 0.41 * effectiveScale;
  const upperArmLen =
    lUpArmPos && lLowArmPos ? lUpArmPos.distanceTo(lLowArmPos) : 0.22 * effectiveScale;
  const forearmLen =
    lLowArmPos && lHandPos ? lLowArmPos.distanceTo(lHandPos) : 0.215 * effectiveScale;
  const wristToGripLen =
    lHandPos && lMid1Pos ? lHandPos.distanceTo(lMid1Pos) : 0.065 * effectiveScale;

  const spineHeight = lUpArmPos
    ? Math.max(0.25 * effectiveScale, lUpArmPos.y - hipsBindPosCS.y)
    : 0.37 * effectiveScale;
  const shoulderHalfWidth = lUpArmPos
    ? Math.max(0.08 * effectiveScale, Math.abs(lUpArmPos.x - hipsBindPosCS.x))
    : 0.11 * effectiveScale;

  const autoSoleOffset = lFootPos
    ? Math.max(0.05 * effectiveScale, lFootPos.y - boundsY.minY * effectiveScale)
    : 0.1 * effectiveScale;
  const footSoleOffsetY = options.footSoleOffsetY ?? autoSoleOffset;

  const bindFramesInv = {
    leftUpperArm: computeBindFrameInv(
      bones.leftUpperArm,
      bones.leftLowerArm,
      restData,
      new THREE.Vector3(1, 0, 0),
      _fwdAxis
    ),
    leftLowerArm: computeBindFrameInv(
      bones.leftLowerArm,
      bones.leftHand,
      restData,
      new THREE.Vector3(1, 0, 0),
      _fwdAxis
    ),
    rightUpperArm: computeBindFrameInv(
      bones.rightUpperArm,
      bones.rightLowerArm,
      restData,
      new THREE.Vector3(-1, 0, 0),
      _fwdAxis
    ),
    rightLowerArm: computeBindFrameInv(
      bones.rightLowerArm,
      bones.rightHand,
      restData,
      new THREE.Vector3(-1, 0, 0),
      _fwdAxis
    ),
    leftUpperLeg: computeBindFrameInv(
      bones.leftUpperLeg,
      bones.leftLowerLeg,
      restData,
      new THREE.Vector3(0, -1, 0),
      _fwdAxis
    ),
    leftLowerLeg: computeBindFrameInv(
      bones.leftLowerLeg,
      bones.leftFoot,
      restData,
      new THREE.Vector3(0, -1, 0),
      _fwdAxis
    ),
    rightUpperLeg: computeBindFrameInv(
      bones.rightUpperLeg,
      bones.rightLowerLeg,
      restData,
      new THREE.Vector3(0, -1, 0),
      _fwdAxis
    ),
    rightLowerLeg: computeBindFrameInv(
      bones.rightLowerLeg,
      bones.rightFoot,
      restData,
      new THREE.Vector3(0, -1, 0),
      _fwdAxis
    ),
  };

  return {
    root,
    bones,
    facingRotationY,
    facingQuat,
    effectiveScale,
    rawHeight,
    hipsBindPosCS,
    hipsParentCSQuat,
    lHipOffsetFromHips,
    rHipOffsetFromHips,
    thighLen,
    shinLen,
    upperArmLen,
    forearmLen,
    wristToGripLen,
    spineHeight,
    shoulderHalfWidth,
    footSoleOffsetY,
    restData,
    bindFramesInv,
  };
}

function aimBoneWithFrame(
  bone: THREE.Bone | null,
  restData: Map<THREE.Bone, BoneRestData>,
  parentCSQuat: THREE.Quaternion,
  bindFrameInv: THREE.Quaternion,
  targetDir: THREE.Vector3,
  targetRef: THREE.Vector3,
  outCSQuat: THREE.Quaternion
): void {
  if (!bone) {
    outCSQuat.copy(parentCSQuat);
    return;
  }
  const data = restData.get(bone);
  if (!data) {
    outCSQuat.copy(parentCSQuat);
    return;
  }

  buildFrameQuaternion(targetDir, targetRef, _currFrame);
  _deltaQuat.multiplyQuaternions(_currFrame, bindFrameInv);
  outCSQuat.multiplyQuaternions(_deltaQuat, data.restCSQuat).normalize();
  _invParentCS.copy(parentCSQuat).invert();
  bone.quaternion.multiplyQuaternions(_invParentCS, outCSQuat).normalize();
}

function computeBendPoleDir(
  start: THREE.Vector3,
  mid: THREE.Vector3,
  end: THREE.Vector3,
  fallbackPole: THREE.Vector3,
  outDir: THREE.Vector3
): THREE.Vector3 {
  _chordDir.subVectors(end, start);
  if (_chordDir.lengthSq() < 1e-8) {
    return outDir.copy(fallbackPole).normalize();
  }
  _chordDir.normalize();

  _perpDir.subVectors(mid, start);
  _perpDir.addScaledVector(_chordDir, -_perpDir.dot(_chordDir));
  if (_perpDir.lengthSq() < 1e-6) {
    _fallbackPerp.copy(fallbackPole).addScaledVector(_chordDir, -fallbackPole.dot(_chordDir));
    if (_fallbackPerp.lengthSq() < 1e-6) {
      return outDir.set(0, 0, 1);
    }
    return outDir.copy(_fallbackPerp).normalize();
  }
  return outDir.copy(_perpDir).normalize();
}

/**
 * Applies a natural lever-gripping finger and thumb curl pose in Character/Hand space
 * (invariant to per-rig bind-pose finger/thumb bone roll conventions).
 */
export function applyGripFingerPose(rig: PreparedHumanoidRig): void {
  // Cumulative curl angles around hand-space +Z*sign toward palm (-Y)
  const cumFingerCurls = [-0.85, -1.90, -2.65];

  const applySide = (
    handBone: THREE.Bone | null,
    fingers: HumanoidBoneMap['leftFingers'],
    sign: 1 | -1
  ) => {
    const handCS = handBone ? rig.restData.get(handBone)?.restCSQuat : undefined;

    const groups = [fingers.index, fingers.middle, fingers.ring, fingers.little];
    for (const triple of groups) {
      let prevCS = handCS ? _prevCS.copy(handCS) : null;
      triple.forEach((bone, idx) => {
        if (!bone) return;
        const data = rig.restData.get(bone);
        if (!data) return;
        if (prevCS) {
          _deltaQuat.setFromAxisAngle(_fwdAxis, cumFingerCurls[idx] * sign);
          _targetCS.multiplyQuaternions(_deltaQuat, data.restCSQuat).normalize();
          _invParentCS.copy(prevCS).invert();
          bone.quaternion.multiplyQuaternions(_invParentCS, _targetCS).normalize();
          prevCS.copy(_targetCS);
        } else {
          const stepAngle = idx === 0 ? -0.85 : idx === 1 ? -1.05 : -0.75;
          _euler.set(0, 0, stepAngle * sign, 'XYZ');
          _deltaQuat.setFromEuler(_euler);
          bone.quaternion.multiplyQuaternions(data.restLocalQuat, _deltaQuat).normalize();
        }
      });
    }

    // Cumulative hand-space opposition & wrap for Thumb1/2/3 so thumb hugs the INNER (-Y) side of the lever
    const thumbEulers: ReadonlyArray<readonly [number, number, number]> = [
      [0.65, -0.05 * sign, -0.35 * sign],
      [0.45, 0.35 * sign, -0.15 * sign],
      [0.35, 0.65 * sign, 0.15 * sign],
    ];
    let prevThumbCS = handCS ? _prevCS.copy(handCS) : null;
    fingers.thumb.forEach((bone, idx) => {
      if (!bone) return;
      const data = rig.restData.get(bone);
      if (!data) return;
      const [rx, ry, rz] = thumbEulers[idx];
      _euler.set(rx, ry, rz, 'XYZ');
      _deltaQuat.setFromEuler(_euler);
      if (prevThumbCS) {
        _targetCS.multiplyQuaternions(_deltaQuat, data.restCSQuat).normalize();
        _invParentCS.copy(prevThumbCS).invert();
        bone.quaternion.multiplyQuaternions(_invParentCS, _targetCS).normalize();
        prevThumbCS.copy(_targetCS);
      } else {
        bone.quaternion.multiplyQuaternions(data.restLocalQuat, _deltaQuat).normalize();
      }
    });
  };

  applySide(rig.bones.leftHand, rig.bones.leftFingers, 1);
  applySide(rig.bones.rightHand, rig.bones.rightFingers, -1);
}

/**
 * Solves static seated leg IK and foot leveling for the given excavator seat.
 */
export function poseHumanoidSeatedLegs(
  rig: PreparedHumanoidRig,
  seat: YumboSeatConfig,
  hipOffset: HipPlacementOffset
): void {
  const { bones, restData, bindFramesInv } = rig;
  if (!bones.hips) return;
  const hipsData = restData.get(bones.hips);
  if (!hipsData) return;

  bones.hips.quaternion.copy(hipsData.restLocalQuat);

  const [sx, sy, sz] = seat.seatPos;
  const [lfx, lfy, lfz] = seat.leftFootPos;
  const [rfx, rfy, rfz] = seat.rightFootPos;

  _hipsPos.set(sx, sy + hipOffset.heightAboveSeat, sz + hipOffset.forwardOffset);
  _lHipPos.copy(_hipsPos).add(rig.lHipOffsetFromHips);
  _rHipPos.copy(_hipsPos).add(rig.rHipOffsetFromHips);

  _lAnkleTarget.set(lfx, lfy + rig.footSoleOffsetY, lfz - 0.03);
  _rAnkleTarget.set(rfx, rfy + rig.footSoleOffsetY, rfz - 0.03);
  _lKneePole.set(seat.kneeSpread, 0.78, 0.85);
  _rKneePole.set(-seat.kneeSpread, 0.78, 0.85);

  solveTwoBoneIK3D(
    _lHipPos,
    _lAnkleTarget,
    _lKneePole,
    rig.thighLen,
    rig.shinLen,
    _lKneePos,
    _lFootOut
  );
  solveTwoBoneIK3D(
    _rHipPos,
    _rAnkleTarget,
    _rKneePole,
    rig.thighLen,
    rig.shinLen,
    _rKneePos,
    _rFootOut
  );

  // Left leg
  computeBendPoleDir(_lHipPos, _lKneePos, _lFootOut, _lKneePole, _lKneePoleOut);
  _segDir.subVectors(_lKneePos, _lHipPos);
  aimBoneWithFrame(
    bones.leftUpperLeg,
    restData,
    hipsData.restCSQuat,
    bindFramesInv.leftUpperLeg,
    _segDir,
    _lKneePoleOut,
    _lUpperLegCS
  );
  _segDir.subVectors(_lFootOut, _lKneePos);
  aimBoneWithFrame(
    bones.leftLowerLeg,
    restData,
    _lUpperLegCS,
    bindFramesInv.leftLowerLeg,
    _segDir,
    _lKneePoleOut,
    _lLowerLegCS
  );
  if (bones.leftFoot) {
    const lFootData = restData.get(bones.leftFoot);
    if (lFootData) {
      const footYaw = Math.max(-0.35, Math.min(0.35, Math.atan2(_lKneePoleOut.x, Math.max(0.1, _lKneePoleOut.z))));
      _deltaQuat.setFromAxisAngle(_upAxis, footYaw);
      _targetCS.multiplyQuaternions(_deltaQuat, lFootData.restCSQuat).normalize();
      _invParentCS.copy(_lLowerLegCS).invert();
      bones.leftFoot.quaternion.multiplyQuaternions(_invParentCS, _targetCS).normalize();
    }
  }

  // Right leg
  computeBendPoleDir(_rHipPos, _rKneePos, _rFootOut, _rKneePole, _rKneePoleOut);
  _segDir.subVectors(_rKneePos, _rHipPos);
  aimBoneWithFrame(
    bones.rightUpperLeg,
    restData,
    hipsData.restCSQuat,
    bindFramesInv.rightUpperLeg,
    _segDir,
    _rKneePoleOut,
    _rUpperLegCS
  );
  _segDir.subVectors(_rFootOut, _rKneePos);
  aimBoneWithFrame(
    bones.rightLowerLeg,
    restData,
    _rUpperLegCS,
    bindFramesInv.rightLowerLeg,
    _segDir,
    _rKneePoleOut,
    _rLowerLegCS
  );
  if (bones.rightFoot) {
    const rFootData = restData.get(bones.rightFoot);
    if (rFootData) {
      const footYaw = Math.max(-0.35, Math.min(0.35, Math.atan2(_rKneePoleOut.x, Math.max(0.1, _rKneePoleOut.z))));
      _deltaQuat.setFromAxisAngle(_upAxis, footYaw);
      _targetCS.multiplyQuaternions(_deltaQuat, rFootData.restCSQuat).normalize();
      _invParentCS.copy(_rLowerLegCS).invert();
      bones.rightFoot.quaternion.multiplyQuaternions(_invParentCS, _targetCS).normalize();
    }
  }
}

/**
 * Distributes torso pitch/yaw along the spine chain, stabilizes head gaze, protracts
 * clavicles, and solves 2-bone IK for both arms onto the joystick/travel grips.
 */
export function poseHumanoidUpperBodyAndArms(
  rig: PreparedHumanoidRig,
  params: UpperBodyPoseParams
): void {
  const { bones, restData, bindFramesInv } = rig;
  if (!bones.hips) return;
  const hipsData = restData.get(bones.hips);
  if (!hipsData) return;

  // 1. Distribute pitch & yaw across available spine bones
  const spineChain = [bones.spine, bones.chest, bones.upperChest].filter(
    (b): b is THREE.Bone => b !== null
  );
  const fractions =
    spineChain.length === 3
      ? [0.30, 0.65, 1.0]
      : spineChain.length === 2
        ? [0.45, 1.0]
        : [1.0];

  _prevCS.copy(hipsData.restCSQuat);
  spineChain.forEach((bone, idx) => {
    const data = restData.get(bone);
    if (!data) return;
    const frac = fractions[idx];
    _euler.set(params.torsoPitch * frac, params.torsoYaw * frac, 0, 'YXZ');
    _deltaQuat.setFromEuler(_euler);
    _targetCS.multiplyQuaternions(_deltaQuat, data.restCSQuat).normalize();
    _invParentCS.copy(_prevCS).invert();
    bone.quaternion.multiplyQuaternions(_invParentCS, _targetCS).normalize();
    _prevCS.copy(_targetCS);
  });

  // Save torso top CS orientation for shoulders
  _torsoTopCS.copy(_prevCS);

  // 2. Counter-pitch neck & head so operator looks forward naturally
  if (bones.neck) {
    const neckData = restData.get(bones.neck);
    if (neckData) {
      const neckPitch = bones.head ? params.torsoPitch * 0.62 : params.torsoPitch * 0.25;
      const neckYaw = bones.head
        ? params.torsoYaw * 0.68 + params.headYaw * 0.4
        : params.torsoYaw * 0.35 + params.headYaw;
      _euler.set(neckPitch, neckYaw, 0, 'YXZ');
      _deltaQuat.setFromEuler(_euler);
      _targetCS.multiplyQuaternions(_deltaQuat, neckData.restCSQuat).normalize();
      _invParentCS.copy(_torsoTopCS).invert();
      bones.neck.quaternion.multiplyQuaternions(_invParentCS, _targetCS).normalize();
      _prevCS.copy(_targetCS);
    }
  }
  if (bones.head) {
    const headData = restData.get(bones.head);
    if (headData) {
      _euler.set(params.torsoPitch * 0.25, params.torsoYaw * 0.35 + params.headYaw, 0, 'YXZ');
      _deltaQuat.setFromEuler(_euler);
      _targetCS.multiplyQuaternions(_deltaQuat, headData.restCSQuat).normalize();
      _invParentCS.copy(_prevCS).invert();
      bones.head.quaternion.multiplyQuaternions(_invParentCS, _targetCS).normalize();
    }
  }

  // 3. Subtle clavicle forward protraction
  const protractAngle = 0.05 + params.driveBlend * 0.09;
  if (bones.leftShoulder) {
    const shData = restData.get(bones.leftShoulder);
    if (shData) {
      _deltaQuat.setFromAxisAngle(_upAxis, -protractAngle);
      _lShoulderParentCS.multiplyQuaternions(_deltaQuat, shData.restCSQuat).normalize();
      _invParentCS.copy(_torsoTopCS).invert();
      bones.leftShoulder.quaternion.multiplyQuaternions(_invParentCS, _lShoulderParentCS).normalize();
    } else {
      _lShoulderParentCS.copy(_torsoTopCS);
    }
  } else {
    _lShoulderParentCS.copy(_torsoTopCS);
  }

  if (bones.rightShoulder) {
    const shData = restData.get(bones.rightShoulder);
    if (shData) {
      _deltaQuat.setFromAxisAngle(_upAxis, protractAngle);
      _rShoulderParentCS.multiplyQuaternions(_deltaQuat, shData.restCSQuat).normalize();
      _invParentCS.copy(_torsoTopCS).invert();
      bones.rightShoulder.quaternion.multiplyQuaternions(_invParentCS, _rShoulderParentCS).normalize();
    } else {
      _rShoulderParentCS.copy(_torsoTopCS);
    }
  } else {
    _rShoulderParentCS.copy(_torsoTopCS);
  }

  // Update matrices so shoulder world positions reflect spine & clavicle rotations
  params.rootGroup.updateMatrixWorld(true);

  if (bones.leftUpperArm) {
    bones.leftUpperArm.getWorldPosition(_lShoulderPos);
    params.rootGroup.worldToLocal(_lShoulderPos);
  }
  if (bones.rightUpperArm) {
    bones.rightUpperArm.getWorldPosition(_rShoulderPos);
    params.rootGroup.worldToLocal(_rShoulderPos);
  }

  // 4. Solve 2-Bone Arm IK so the palm pocket (not the knuckles) centers on each lever grip
  const wristToPocketLen = rig.wristToGripLen * 0.88;
  const totalForearmReach = rig.forearmLen + wristToPocketLen;
  const palmPocketOffset = 0.032 * rig.effectiveScale;
  const gripVerticalOffset = -0.015 * rig.effectiveScale;

  _lElbowPole.set(0.52, -0.78, -0.36);
  _rElbowPole.set(-0.52, -0.78, -0.36);

  // Forearm pronation reference: thumb pointing UP (+Y) and slightly INWARD toward operator centerline
  _lThumbRef.set(-0.18, 0.97, 0.12).normalize();
  _rThumbRef.set(0.18, 0.97, 0.12).normalize();

  // Compute outward back-of-hand vector so knuckles sit outside the grip while the palm wraps inward
  _segDir.subVectors(params.leftHandTarget, _lShoulderPos);
  if (_segDir.lengthSq() < 1e-6) _segDir.set(0, 0, 1);
  else _segDir.normalize();
  _lBackOfHand.crossVectors(_lThumbRef, _segDir);
  if (_lBackOfHand.lengthSq() < 1e-6) _lBackOfHand.set(1, 0, 0);
  else _lBackOfHand.normalize();
  _lKnuckleTarget
    .copy(params.leftHandTarget)
    .addScaledVector(_lBackOfHand, palmPocketOffset)
    .addScaledVector(_upAxis, gripVerticalOffset);

  _segDir.subVectors(params.rightHandTarget, _rShoulderPos);
  if (_segDir.lengthSq() < 1e-6) _segDir.set(0, 0, 1);
  else _segDir.normalize();
  _rBackOfHand.crossVectors(_rThumbRef, _segDir).negate();
  if (_rBackOfHand.lengthSq() < 1e-6) _rBackOfHand.set(-1, 0, 0);
  else _rBackOfHand.normalize();
  _rKnuckleTarget
    .copy(params.rightHandTarget)
    .addScaledVector(_rBackOfHand, palmPocketOffset)
    .addScaledVector(_upAxis, gripVerticalOffset);

  solveTwoBoneIK3D(
    _lShoulderPos,
    _lKnuckleTarget,
    _lElbowPole,
    rig.upperArmLen,
    totalForearmReach,
    _lElbowPos,
    _lPalmOut
  );
  solveTwoBoneIK3D(
    _rShoulderPos,
    _rKnuckleTarget,
    _rElbowPole,
    rig.upperArmLen,
    totalForearmReach,
    _rElbowPos,
    _rPalmOut
  );

  // Left arm: UpperArm follows natural elbow hinge plane; LowerArm pronates to vertical joystick grip
  computeBendPoleDir(_lShoulderPos, _lElbowPos, _lPalmOut, _lElbowPole, _lElbowCrease).negate();
  _segDir.subVectors(_lElbowPos, _lShoulderPos);
  aimBoneWithFrame(
    bones.leftUpperArm,
    restData,
    _lShoulderParentCS,
    bindFramesInv.leftUpperArm,
    _segDir,
    _lElbowCrease,
    _lUpperArmCS
  );
  _segDir.subVectors(_lPalmOut, _lElbowPos);
  aimBoneWithFrame(
    bones.leftLowerArm,
    restData,
    _lUpperArmCS,
    bindFramesInv.leftLowerArm,
    _segDir,
    _lThumbRef,
    _currFrame
  );
  if (bones.leftHand) {
    const lHandData = restData.get(bones.leftHand);
    if (lHandData) {
      bones.leftHand.quaternion.copy(lHandData.restLocalQuat);
    }
  }

  // Right arm: UpperArm follows natural elbow hinge plane; LowerArm pronates to vertical joystick grip
  computeBendPoleDir(_rShoulderPos, _rElbowPos, _rPalmOut, _rElbowPole, _rElbowCrease).negate();
  _segDir.subVectors(_rElbowPos, _rShoulderPos);
  aimBoneWithFrame(
    bones.rightUpperArm,
    restData,
    _rShoulderParentCS,
    bindFramesInv.rightUpperArm,
    _segDir,
    _rElbowCrease,
    _rUpperArmCS
  );
  _segDir.subVectors(_rPalmOut, _rElbowPos);
  aimBoneWithFrame(
    bones.rightLowerArm,
    restData,
    _rUpperArmCS,
    bindFramesInv.rightLowerArm,
    _segDir,
    _rThumbRef,
    _currFrame
  );
  if (bones.rightHand) {
    const rHandData = restData.get(bones.rightHand);
    if (rHandData) {
      bones.rightHand.quaternion.copy(rHandData.restLocalQuat);
    }
  }
}
