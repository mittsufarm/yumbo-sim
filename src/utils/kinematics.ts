import * as THREE from 'three';
import { YUMBO_PIVOTS } from '../config/yumboSpecs';
import type { YumboPivots } from '../config/yumboModels';

export interface YumboAngles {
  swing: number;
  boom: number;
  arm: number;
  bucket: number;
}

export interface YumboFKResult {
  upperBodyPos: THREE.Vector3;
  upperBodyQuat: THREE.Quaternion;
  boomPos: THREE.Vector3;
  boomQuat: THREE.Quaternion;
  armPos: THREE.Vector3;
  armQuat: THREE.Quaternion;
  bucketPos: THREE.Vector3;
  bucketQuat: THREE.Quaternion;
  bucketTipPos: THREE.Vector3;
  bucketCenterPos: THREE.Vector3;
  bucketCupFactor: number;
}

const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _localCupNormal = new THREE.Vector3(0, 0.5, -0.8660254).normalize();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();

export function computeYumboFK(
  basePos: THREE.Vector3,
  baseQuat: THREE.Quaternion,
  angles: YumboAngles,
  out?: YumboFKResult,
  pivots: YumboPivots = YUMBO_PIVOTS
): YumboFKResult {
  const res: YumboFKResult = out ?? {
    upperBodyPos: new THREE.Vector3(),
    upperBodyQuat: new THREE.Quaternion(),
    boomPos: new THREE.Vector3(),
    boomQuat: new THREE.Quaternion(),
    armPos: new THREE.Vector3(),
    armQuat: new THREE.Quaternion(),
    bucketPos: new THREE.Vector3(),
    bucketQuat: new THREE.Quaternion(),
    bucketTipPos: new THREE.Vector3(),
    bucketCenterPos: new THREE.Vector3(),
    bucketCupFactor: 0,
  };

  // Upper body: positive swing command rotates right (-Y yaw)
  _v.set(...pivots.UPPER_BODY_PIVOT).applyQuaternion(baseQuat);
  res.upperBodyPos.copy(basePos).add(_v);
  _q.setFromAxisAngle(_axisY, -angles.swing);
  res.upperBodyQuat.copy(baseQuat).multiply(_q);

  // Boom
  _v.set(...pivots.BOOM_PIVOT).applyQuaternion(res.upperBodyQuat);
  res.boomPos.copy(res.upperBodyPos).add(_v);
  _q.setFromAxisAngle(_axisX, angles.boom);
  res.boomQuat.copy(res.upperBodyQuat).multiply(_q);

  // Arm
  _v.set(...pivots.ARM_PIVOT).applyQuaternion(res.boomQuat);
  res.armPos.copy(res.boomPos).add(_v);
  _q.setFromAxisAngle(_axisX, angles.arm);
  res.armQuat.copy(res.boomQuat).multiply(_q);

  // Bucket
  _v.set(...pivots.BUCKET_PIVOT).applyQuaternion(res.armQuat);
  res.bucketPos.copy(res.armPos).add(_v);
  _q.setFromAxisAngle(_axisX, angles.bucket);
  res.bucketQuat.copy(res.armQuat).multiply(_q);

  // Bucket Tip & Center
  _v.set(...pivots.BUCKET_TIP_LOCAL).applyQuaternion(res.bucketQuat);
  res.bucketTipPos.copy(res.bucketPos).add(_v);

  _v.set(...pivots.BUCKET_CENTER_LOCAL).applyQuaternion(res.bucketQuat);
  res.bucketCenterPos.copy(res.bucketPos).add(_v);

  // Bucket Cup Factor: > 0 means upright cup holding soil, < 0 means dumping downward
  _v.copy(_localCupNormal).applyQuaternion(res.bucketQuat);
  res.bucketCupFactor = _v.y;

  return res;
}

/**
 * Solves the 2D circle-circle intersection in the arm's YZ plane for the
 * 4-bar bucket linkage (guide link from G of length l1, power/H-link from E of length l2).
 */
export function solveFourBarLinkage2D(
  gY: number,
  gZ: number,
  eY: number,
  eZ: number,
  l1: number,
  l2: number,
  preferPositiveZ = true
): { y: number; z: number } {
  const dy = eY - gY;
  const dz = eZ - gZ;
  const rawDist = Math.hypot(dy, dz);

  // Clamp distance into valid triangle inequality range to avoid NaN
  const minDist = Math.abs(l1 - l2) + 1e-4;
  const maxDist = l1 + l2 - 1e-4;
  const d = Math.max(minDist, Math.min(maxDist, rawDist < 1e-5 ? minDist : rawDist));

  const ux = rawDist < 1e-5 ? 0 : dy / rawDist;
  const uz = rawDist < 1e-5 ? 1 : dz / rawDist;

  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));

  const midY = gY + a * ux;
  const midZ = gZ + a * uz;

  // Two perpendicular offsets: (-uz, ux) and (+uz, -ux)
  const cand1Y = midY - h * uz;
  const cand1Z = midZ + h * ux;
  const cand2Y = midY + h * uz;
  const cand2Z = midZ - h * ux;

  const pickFirst = preferPositiveZ ? cand1Z >= cand2Z : cand1Z <= cand2Z;
  return pickFirst ? { y: cand1Y, z: cand1Z } : { y: cand2Y, z: cand2Z };
}
