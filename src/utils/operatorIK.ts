import * as THREE from 'three';

const _toTarget = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _bendDir = new THREE.Vector3();
const _fallbackUp = new THREE.Vector3(0, 1, 0);
const _fallbackSide = new THREE.Vector3(1, 0, 0);

/**
 * Analytical 3D 2-bone Inverse Kinematics solver using the law of cosines.
 * All positions are in the same coordinate space.
 */
export function solveTwoBoneIK3D(
  root: THREE.Vector3,
  target: THREE.Vector3,
  poleDir: THREE.Vector3,
  len1: number,
  len2: number,
  outMid: THREE.Vector3 = new THREE.Vector3(),
  outEnd: THREE.Vector3 = new THREE.Vector3()
): { mid: THREE.Vector3; end: THREE.Vector3 } {
  _toTarget.subVectors(target, root);
  const rawDist = _toTarget.length();

  if (rawDist < 1e-5) {
    _dir.set(0, -1, 0);
  } else {
    _dir.copy(_toTarget).divideScalar(rawDist);
  }

  const minDist = Math.abs(len1 - len2) + 0.005;
  const maxDist = len1 + len2 - 0.002;
  const d = Math.max(minDist, Math.min(maxDist, rawDist));

  // Distance along dir from root to projection of mid joint
  const a = (len1 * len1 - len2 * len2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, len1 * len1 - a * a));

  // Orthogonalize pole vector against dir
  const poleDot = poleDir.dot(_dir);
  _bendDir.copy(poleDir).addScaledVector(_dir, -poleDot);
  if (_bendDir.lengthSq() < 1e-6) {
    const refAxis = Math.abs(_dir.dot(_fallbackUp)) < 0.9 ? _fallbackUp : _fallbackSide;
    _bendDir.crossVectors(_dir, refAxis);
  }
  _bendDir.normalize();

  outMid.copy(root).addScaledVector(_dir, a).addScaledVector(_bendDir, h);
  outEnd.copy(root).addScaledVector(_dir, d);

  return { mid: outMid, end: outEnd };
}

/**
 * Computes the minimal forward torso pitch angle (in radians around +X, leaning toward +Z)
 * needed so both left and right shoulders bring their targets comfortably within reach.
 */
export function computeRequiredTorsoPitch(
  hipPivot: THREE.Vector3,
  spineHeight: number,
  shoulderHalfWidth: number,
  leftTarget: THREE.Vector3,
  rightTarget: THREE.Vector3,
  maxArmLen: number,
  basePitch: number
): number {
  const comfortableLimit = maxArmLen * 0.92;
  const minPitch = Math.max(-0.12, Math.min(0.58, basePitch));
  const maxPitch = 0.58;

  const evalMaxDist = (pitch: number): number => {
    const shY = hipPivot.y + spineHeight * Math.cos(pitch);
    const shZ = hipPivot.z + spineHeight * Math.sin(pitch);

    const lx = hipPivot.x + shoulderHalfWidth;
    const rx = hipPivot.x - shoulderHalfWidth;

    const ld = Math.hypot(leftTarget.x - lx, leftTarget.y - shY, leftTarget.z - shZ);
    const rd = Math.hypot(rightTarget.x - rx, rightTarget.y - shY, rightTarget.z - shZ);
    return Math.max(ld, rd);
  };

  if (evalMaxDist(minPitch) <= comfortableLimit) {
    return minPitch;
  }

  let bestPitch = maxPitch;
  let bestDist = evalMaxDist(maxPitch);

  const steps = 14;
  for (let i = 1; i <= steps; i++) {
    const p = minPitch + ((maxPitch - minPitch) * i) / steps;
    const d = evalMaxDist(p);
    if (d <= comfortableLimit) {
      return p;
    }
    if (d < bestDist) {
      bestDist = d;
      bestPitch = p;
    }
  }

  return bestPitch;
}

/**
 * Computes synthetic joystick deflections [-1, 1] matching the demo motion curves
 * used on the Title Screen and Model Viewer Auto-Demo.
 */
export function computeDemoStickInputs(elapsedTime: number): {
  left: { x: number; y: number };
  right: { x: number; y: number };
} {
  // Derivatives / phase-aligned deflections of YumboRig & ModelViewerScene demo cycles:
  // swing = sin(t * 0.5), boom = sin(t * 0.85), arm = cos(t * 0.72), bucket = sin(t * 1.1)
  const clampUnit = (v: number) => Math.max(-1, Math.min(1, v));
  return {
    left: {
      x: clampUnit(Math.cos(elapsedTime * 0.48) * 0.72),
      y: clampUnit(Math.sin(elapsedTime * 0.68) * 0.78),
    },
    right: {
      x: clampUnit(-Math.cos(elapsedTime * 0.95) * 0.75),
      y: clampUnit(Math.cos(elapsedTime * 0.80) * 0.78),
    },
  };
}
