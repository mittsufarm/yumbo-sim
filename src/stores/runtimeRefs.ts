import * as THREE from 'three';
import { YUMBO_JOINTS } from '../config/yumboSpecs';

export interface RawStickInput {
  x: number; // -1.0 (Left) .. +1.0 (Right)
  y: number; // -1.0 (Down) .. +1.0 (Up)
}

export interface YumboCommand {
  swing: number;      // +: Right swing, -: Left swing
  boom: number;       // +: Boom down, -: Boom up
  arm: number;        // +: Arm extend, -: Arm curl/pull
  bucket: number;     // +: Dump/open, -: Dig/curl
  leftTrack: number;  // +: Forward, -: Reverse
  rightTrack: number; // +: Forward, -: Reverse
}

export interface DigSpawnEvent {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
}

export const inputRuntime = {
  leftStick: { x: 0, y: 0 } as RawStickInput,
  rightStick: { x: 0, y: 0 } as RawStickInput,
  activeLeftStick: { x: 0, y: 0 } as RawStickInput,
  activeRightStick: { x: 0, y: 0 } as RawStickInput,
  touchActiveLeft: false,
  touchActiveRight: false,
  command: {
    swing: 0,
    boom: 0,
    arm: 0,
    bucket: 0,
    leftTrack: 0,
    rightTrack: 0,
  } as YumboCommand,
};

export const telemetryRuntime = {
  undercarriagePos: new THREE.Vector3(0, 0.05, 0),
  undercarriageQuat: new THREE.Quaternion(),
  upperBodyPos: new THREE.Vector3(0, 0.99, 0),
  upperBodyQuat: new THREE.Quaternion(),
  bucketTipWorldPos: new THREE.Vector3(0, 0.3, 4.5),
  bucketTipPrevPos: new THREE.Vector3(0, 0.3, 4.5),
  bucketTipVelocity: new THREE.Vector3(),
  bucketCenterWorldPos: new THREE.Vector3(0, 0.6, 4.7),
  bucketWorldQuat: new THREE.Quaternion(),
  bucketCupFactor: 0.7,
  angles: {
    swing: YUMBO_JOINTS.swing.init,
    boom: YUMBO_JOINTS.boom.init,
    arm: YUMBO_JOINTS.arm.init,
    bucket: YUMBO_JOINTS.bucket.init,
  },
  velocities: {
    swing: 0,
    boom: 0,
    arm: 0,
    bucket: 0,
  },
  trackSpeeds: {
    left: 0,
    right: 0,
  },
  totalWorkLoad: 0,
  isDigging: false,
  bucketSoilCount: 0,
};

export const digEventsQueue: DigSpawnEvent[] = [];

export const missionRuntime = {
  truckCounts: {} as Record<string, number>,
  dropZoneCounts: {} as Record<string, number>,
  clearedObstacleIds: new Set<string>(),
  completedTargetIds: new Set<string>(),
  activeTargetHoldProgress: 0,
  lastCollisionAt: -999,
  tutorialMoved: {
    swing: false,
    boom: false,
    arm: false,
    bucket: false,
  },
};

export const freeOrbitRuntime = {
  yaw: 0.6,
  pitch: 0.48,
  distance: 10.5,
};

export function resetRuntimeRefs(
  spawnPos: { x: number; y: number; z: number } = { x: 0, y: 0.05, z: 0 },
  spawnRotY = 0
): void {
  inputRuntime.leftStick.x = 0;
  inputRuntime.leftStick.y = 0;
  inputRuntime.rightStick.x = 0;
  inputRuntime.rightStick.y = 0;
  inputRuntime.activeLeftStick.x = 0;
  inputRuntime.activeLeftStick.y = 0;
  inputRuntime.activeRightStick.x = 0;
  inputRuntime.activeRightStick.y = 0;
  inputRuntime.touchActiveLeft = false;
  inputRuntime.touchActiveRight = false;
  inputRuntime.command = {
    swing: 0,
    boom: 0,
    arm: 0,
    bucket: 0,
    leftTrack: 0,
    rightTrack: 0,
  };

  telemetryRuntime.undercarriagePos.set(spawnPos.x, spawnPos.y, spawnPos.z);
  telemetryRuntime.undercarriageQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), spawnRotY);
  telemetryRuntime.angles = {
    swing: YUMBO_JOINTS.swing.init,
    boom: YUMBO_JOINTS.boom.init,
    arm: YUMBO_JOINTS.arm.init,
    bucket: YUMBO_JOINTS.bucket.init,
  };
  telemetryRuntime.velocities = { swing: 0, boom: 0, arm: 0, bucket: 0 };
  telemetryRuntime.trackSpeeds = { left: 0, right: 0 };
  telemetryRuntime.totalWorkLoad = 0;
  telemetryRuntime.isDigging = false;
  telemetryRuntime.bucketSoilCount = 0;
  telemetryRuntime.bucketTipVelocity.set(0, 0, 0);

  digEventsQueue.length = 0;

  missionRuntime.truckCounts = {};
  missionRuntime.dropZoneCounts = {};
  missionRuntime.clearedObstacleIds.clear();
  missionRuntime.completedTargetIds.clear();
  missionRuntime.activeTargetHoldProgress = 0;
  missionRuntime.lastCollisionAt = -999;
  missionRuntime.tutorialMoved = {
    swing: false,
    boom: false,
    arm: false,
    bucket: false,
  };
}
