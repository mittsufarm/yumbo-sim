import {
  Component,
  forwardRef,
  Suspense,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  getOperatorModel,
  OPERATOR_MODEL_LIST,
  resolveOperatorGlbUrl,
  type OperatorBodySpec,
  type OperatorGlbConfig,
  type OperatorModelId,
} from '../../config/operatorModels';
import type { YumboSeatConfig } from '../../config/yumboModels';
import {
  applyGripFingerPose,
  poseHumanoidSeatedLegs,
  poseHumanoidUpperBodyAndArms,
  prepareHumanoidRig,
} from '../../utils/humanoidRig';
import { computeRequiredTorsoPitch, solveTwoBoneIK3D } from '../../utils/operatorIK';

if (typeof window !== 'undefined') {
  for (const op of OPERATOR_MODEL_LIST) {
    if (op.glb) {
      useGLTF.preload(resolveOperatorGlbUrl(op.glb.path));
    }
  }
}

export interface OperatorPoseInput {
  upperBodyGroup: THREE.Group;
  leftWorkGrip: THREE.Object3D | null;
  rightWorkGrip: THREE.Object3D | null;
  leftTravelGrip: THREE.Object3D | null;
  rightTravelGrip: THREE.Object3D | null;
  driveMode: boolean;
  leftStickX: number;
  leftStickY: number;
  rightStickX: number;
  rightStickY: number;
  headYawTarget?: number;
  visible?: boolean;
  dt: number;
}

export interface OperatorModelHandle {
  updatePose: (input: OperatorPoseInput) => void;
}

interface OperatorModelProps {
  operatorId: OperatorModelId;
  seat: YumboSeatConfig;
}

// Reusable scratch vectors & quaternions for zero-allocation per-frame IK
const _upAxis = new THREE.Vector3(0, 1, 0);
const _hipMidPos = new THREE.Vector3();
const _lWorkLocal = new THREE.Vector3();
const _rWorkLocal = new THREE.Vector3();
const _lTravelLocal = new THREE.Vector3();
const _rTravelLocal = new THREE.Vector3();
const _lHandTarget = new THREE.Vector3();
const _rHandTarget = new THREE.Vector3();
const _lShoulderPos = new THREE.Vector3();
const _rShoulderPos = new THREE.Vector3();
const _lElbowPos = new THREE.Vector3();
const _rElbowPos = new THREE.Vector3();
const _lWristPos = new THREE.Vector3();
const _rWristPos = new THREE.Vector3();
const _lElbowPole = new THREE.Vector3();
const _rElbowPole = new THREE.Vector3();
const _lHipPos = new THREE.Vector3();
const _rHipPos = new THREE.Vector3();
const _lAnklePos = new THREE.Vector3();
const _rAnklePos = new THREE.Vector3();
const _lKneePos = new THREE.Vector3();
const _rKneePos = new THREE.Vector3();
const _lFootOut = new THREE.Vector3();
const _rFootOut = new THREE.Vector3();
const _lKneePole = new THREE.Vector3();
const _rKneePole = new THREE.Vector3();
const _boneDir = new THREE.Vector3();
const _boneQuat = new THREE.Quaternion();
const _handDir = new THREE.Vector3();

function alignLimbBone(group: THREE.Group | null, start: THREE.Vector3, end: THREE.Vector3): void {
  if (!group) return;
  group.position.copy(start);
  _boneDir.subVectors(end, start);
  const len = _boneDir.length();
  if (len > 1e-5) {
    _boneDir.divideScalar(len);
    _boneQuat.setFromUnitVectors(_upAxis, _boneDir);
    group.quaternion.copy(_boneQuat);
  }
}

function makeOriginBasedCylinder(
  radiusBottom: number,
  radiusTop: number,
  length: number,
  radialSegments = 14
): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radialSegments);
  geo.translate(0, length * 0.5, 0);
  return geo;
}

const OperatorFigure = forwardRef<
  OperatorModelHandle,
  { operatorId: Exclude<OperatorModelId, 'none'>; body: OperatorBodySpec; color: string; seat: YumboSeatConfig }
>(function OperatorFigure({ operatorId, body, color, seat }, ref) {
  const rootGroupRef = useRef<THREE.Group>(null);
  const torsoPivotRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);

  const lUpperArmRef = useRef<THREE.Group>(null);
  const lForearmRef = useRef<THREE.Group>(null);
  const lElbowRef = useRef<THREE.Mesh>(null);
  const lHandRef = useRef<THREE.Group>(null);

  const rUpperArmRef = useRef<THREE.Group>(null);
  const rForearmRef = useRef<THREE.Group>(null);
  const rElbowRef = useRef<THREE.Mesh>(null);
  const rHandRef = useRef<THREE.Group>(null);

  const lThighRef = useRef<THREE.Group>(null);
  const lShinRef = useRef<THREE.Group>(null);
  const lKneeRef = useRef<THREE.Mesh>(null);
  const lFootRef = useRef<THREE.Group>(null);

  const rThighRef = useRef<THREE.Group>(null);
  const rShinRef = useRef<THREE.Group>(null);
  const rKneeRef = useRef<THREE.Mesh>(null);
  const rFootRef = useRef<THREE.Group>(null);

  const animStateRef = useRef({
    driveBlend: 0,
    torsoPitch: seat.baseTorsoPitch,
    torsoYaw: 0,
    headYaw: 0,
  });

  const spineHeight = body.shoulderHeightFromSeat - body.hipHeightFromSeat;
  const maxArmLen = body.upperArmLen + body.forearmLen;

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.62,
        metalness: 0.06,
      }),
    [color]
  );

  const geos = useMemo(() => {
    const upperArmGeo = makeOriginBasedCylinder(
      body.upperArmRadii[0],
      body.upperArmRadii[1],
      body.upperArmLen,
      12
    );
    const forearmGeo = makeOriginBasedCylinder(
      body.forearmRadii[0],
      body.forearmRadii[1],
      Math.max(0.10, body.forearmLen - 0.015),
      12
    );
    const thighGeo = makeOriginBasedCylinder(body.thighRadii[0], body.thighRadii[1], body.thighLen, 14);
    const shinGeo = makeOriginBasedCylinder(body.shinRadii[0], body.shinRadii[1], body.shinLen, 14);

    const elbowJointGeo = new THREE.SphereGeometry(body.upperArmRadii[1] * 1.04, 12, 10);
    const shoulderCapGeo = new THREE.SphereGeometry(body.upperArmRadii[0] * 1.12, 12, 10);
    const kneeJointGeo = new THREE.SphereGeometry(body.thighRadii[1] * 1.06, 12, 10);
    const handSphereGeo = new THREE.SphereGeometry(0.5, 12, 10);
    const torsoEllipsoidGeo = new THREE.SphereGeometry(1, 18, 14);
    const headGeo = new THREE.SphereGeometry(1, 20, 16);
    const neckGeo = new THREE.CylinderGeometry(
      body.neckRadius * 0.88,
      body.neckRadius * 1.12,
      body.neckHeight + 0.04,
      12
    );
    const footShoeGeo = new THREE.BoxGeometry(body.footSize[0], body.footSize[1], body.footSize[2]);

    return {
      upperArmGeo,
      forearmGeo,
      thighGeo,
      shinGeo,
      elbowJointGeo,
      shoulderCapGeo,
      kneeJointGeo,
      handSphereGeo,
      torsoEllipsoidGeo,
      headGeo,
      neckGeo,
      footShoeGeo,
    };
  }, [body]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  // Solve initial static leg placement whenever operator or seat changes
  useEffect(() => {
    const [sx, sy, sz] = seat.seatPos;
    const [lfx, lfy, lfz] = seat.leftFootPos;
    const [rfx, rfy, rfz] = seat.rightFootPos;

    _lHipPos.set(sx + body.hipHalfWidth, sy + body.hipHeightFromSeat, sz + 0.05);
    _rHipPos.set(sx - body.hipHalfWidth, sy + body.hipHeightFromSeat, sz + 0.05);
    _lAnklePos.set(lfx, lfy + body.footSize[1] * 0.65, lfz - 0.04);
    _rAnklePos.set(rfx, rfy + body.footSize[1] * 0.65, rfz - 0.04);
    _lKneePole.set(seat.kneeSpread, 0.78, 0.85);
    _rKneePole.set(-seat.kneeSpread, 0.78, 0.85);

    solveTwoBoneIK3D(_lHipPos, _lAnklePos, _lKneePole, body.thighLen, body.shinLen, _lKneePos, _lFootOut);
    solveTwoBoneIK3D(_rHipPos, _rAnklePos, _rKneePole, body.thighLen, body.shinLen, _rKneePos, _rFootOut);

    alignLimbBone(lThighRef.current, _lHipPos, _lKneePos);
    alignLimbBone(lShinRef.current, _lKneePos, _lFootOut);
    lKneeRef.current?.position.copy(_lKneePos);
    lFootRef.current?.position.set(lfx, lfy + body.footSize[1] * 0.45, lfz);

    alignLimbBone(rThighRef.current, _rHipPos, _rKneePos);
    alignLimbBone(rShinRef.current, _rKneePos, _rFootOut);
    rKneeRef.current?.position.copy(_rKneePos);
    rFootRef.current?.position.set(rfx, rfy + body.footSize[1] * 0.45, rfz);
  }, [body, seat, operatorId]);

  useImperativeHandle(
    ref,
    () => ({
      updatePose: (input: OperatorPoseInput) => {
        const root = rootGroupRef.current;
        if (!root) return;

        const isVisible = input.visible ?? true;
        root.visible = isVisible;
        if (!isVisible) return;

        const dt = Math.min(input.dt, 0.05);
        const anim = animStateRef.current;
        const [sx, sy, sz] = seat.seatPos;

        // 1. Blend between Work Mode (joysticks) and Drive Mode (twin travel levers)
        const targetBlend = input.driveMode ? 1 : 0;
        anim.driveBlend = THREE.MathUtils.lerp(
          anim.driveBlend,
          targetBlend,
          1 - Math.exp(-9.5 * dt)
        );

        // Fallback targets if any grip node is temporarily unmounted
        _lWorkLocal.set(sx + 0.24, sy + 0.24, sz + 0.26);
        _rWorkLocal.set(sx - 0.24, sy + 0.24, sz + 0.26);
        _lTravelLocal.set(sx + 0.08, sy + 0.14, sz + 0.44);
        _rTravelLocal.set(sx - 0.08, sy + 0.14, sz + 0.44);

        if (input.leftWorkGrip) {
          input.leftWorkGrip.getWorldPosition(_lWorkLocal);
          input.upperBodyGroup.worldToLocal(_lWorkLocal);
        }
        if (input.rightWorkGrip) {
          input.rightWorkGrip.getWorldPosition(_rWorkLocal);
          input.upperBodyGroup.worldToLocal(_rWorkLocal);
        }
        if (input.leftTravelGrip) {
          input.leftTravelGrip.getWorldPosition(_lTravelLocal);
          input.upperBodyGroup.worldToLocal(_lTravelLocal);
        }
        if (input.rightTravelGrip) {
          input.rightTravelGrip.getWorldPosition(_rTravelLocal);
          input.upperBodyGroup.worldToLocal(_rTravelLocal);
        }

        const arcLift = Math.sin(anim.driveBlend * Math.PI) * 0.055;
        _lHandTarget.lerpVectors(_lWorkLocal, _lTravelLocal, anim.driveBlend);
        _rHandTarget.lerpVectors(_rWorkLocal, _rTravelLocal, anim.driveBlend);
        _lHandTarget.y += arcLift;
        _rHandTarget.y += arcLift;

        // 2. Dynamic torso forward pitch & micro-lean from lever movement
        _hipMidPos.set(sx, sy + body.hipHeightFromSeat + 0.03, sz);
        const reachPitch = computeRequiredTorsoPitch(
          _hipMidPos,
          spineHeight,
          body.shoulderHalfWidth,
          _lHandTarget,
          _rHandTarget,
          maxArmLen,
          seat.baseTorsoPitch
        );

        const pushLean = (input.leftStickY + input.rightStickY) * 0.5 * 0.045;
        const twistYaw = (input.rightStickY - input.leftStickY) * 0.035;
        const targetPitch = Math.max(-0.12, Math.min(0.62, reachPitch + pushLean));

        const torsoAlpha = 1 - Math.exp(-11 * dt);
        anim.torsoPitch = THREE.MathUtils.lerp(anim.torsoPitch, targetPitch, torsoAlpha);
        anim.torsoYaw = THREE.MathUtils.lerp(anim.torsoYaw, twistYaw, torsoAlpha);
        anim.headYaw = THREE.MathUtils.lerp(
          anim.headYaw,
          input.headYawTarget ?? 0,
          1 - Math.exp(-7 * dt)
        );

        if (torsoPivotRef.current) {
          torsoPivotRef.current.rotation.set(anim.torsoPitch, anim.torsoYaw, 0);
        }
        if (headGroupRef.current) {
          headGroupRef.current.rotation.set(-anim.torsoPitch * 0.65, anim.headYaw, 0);
        }

        // 3. Exact shoulder positions in UpperBody local space matching torso rotation
        const cosP = Math.cos(anim.torsoPitch);
        const sinP = Math.sin(anim.torsoPitch);
        const cosY = Math.cos(anim.torsoYaw);
        const sinY = Math.sin(anim.torsoYaw);

        // Local shoulder vector in torsoPivot frame is (xS, spineHeight, 0)
        // Rotate by X (pitch) -> (xS, spineHeight*cosP, spineHeight*sinP)
        // Rotate by Y (yaw)   -> (xS*cosY + z'*sinY, y', -xS*sinY + z'*cosY)
        const baseShY = _hipMidPos.y + spineHeight * cosP;
        const baseShZ = spineHeight * sinP;

        const lSx = body.shoulderHalfWidth;
        const rSx = -body.shoulderHalfWidth;

        _lShoulderPos.set(
          _hipMidPos.x + lSx * cosY + baseShZ * sinY,
          baseShY,
          _hipMidPos.z - lSx * sinY + baseShZ * cosY
        );
        _rShoulderPos.set(
          _hipMidPos.x + rSx * cosY + baseShZ * sinY,
          baseShY,
          _hipMidPos.z - rSx * sinY + baseShZ * cosY
        );

        // 4. Solve 2-Bone Arm IK for Left & Right arms
        _lElbowPole.set(0.52, -0.78, -0.36);
        _rElbowPole.set(-0.52, -0.78, -0.36);

        solveTwoBoneIK3D(
          _lShoulderPos,
          _lHandTarget,
          _lElbowPole,
          body.upperArmLen,
          body.forearmLen,
          _lElbowPos,
          _lWristPos
        );
        solveTwoBoneIK3D(
          _rShoulderPos,
          _rHandTarget,
          _rElbowPole,
          body.upperArmLen,
          body.forearmLen,
          _rElbowPos,
          _rWristPos
        );

        alignLimbBone(lUpperArmRef.current, _lShoulderPos, _lElbowPos);
        alignLimbBone(lForearmRef.current, _lElbowPos, _lWristPos);
        lElbowRef.current?.position.copy(_lElbowPos);
        if (lHandRef.current) {
          lHandRef.current.position.copy(_lWristPos);
          _handDir.subVectors(_lWristPos, _lElbowPos).normalize();
          if (_handDir.lengthSq() > 1e-5) {
            lHandRef.current.quaternion.setFromUnitVectors(_upAxis, _handDir);
          }
        }

        alignLimbBone(rUpperArmRef.current, _rShoulderPos, _rElbowPos);
        alignLimbBone(rForearmRef.current, _rElbowPos, _rWristPos);
        rElbowRef.current?.position.copy(_rElbowPos);
        if (rHandRef.current) {
          rHandRef.current.position.copy(_rWristPos);
          _handDir.subVectors(_rWristPos, _rElbowPos).normalize();
          if (_handDir.lengthSq() > 1e-5) {
            rHandRef.current.quaternion.setFromUnitVectors(_upAxis, _handDir);
          }
        }
      },
    }),
    [body, seat, spineHeight, maxArmLen]
  );

  const [sx, sy, sz] = seat.seatPos;

  return (
    <group ref={rootGroupRef} name={`operator-${operatorId}`}>
      {/* Pelvis / Seated Hips + Articulated Torso & Smooth Head */}
      <group position={[sx, sy, sz]}>
        <mesh
          geometry={geos.torsoEllipsoidGeo}
          material={material}
          position={[0, body.hipHeightFromSeat, -0.01]}
          scale={[body.pelvisSize[0] * 0.5, body.pelvisSize[1] * 0.54, body.pelvisSize[2] * 0.54]}
          castShadow
          receiveShadow
        />

        <group ref={torsoPivotRef} position={[0, body.hipHeightFromSeat + 0.03, 0]}>
          {/* Lower Torso / Waist */}
          <mesh
            geometry={geos.torsoEllipsoidGeo}
            material={material}
            position={[0, spineHeight * 0.30, 0]}
            scale={[body.waistSize[0] * 0.5, body.waistSize[1] * 0.62, body.waistSize[2] * 0.54]}
            castShadow
            receiveShadow
          />

          {/* Upper Chest / Ribcage */}
          <mesh
            geometry={geos.torsoEllipsoidGeo}
            material={material}
            position={[0, spineHeight * 0.72, 0.006]}
            scale={[body.chestSize[0] * 0.5, body.chestSize[1] * 0.62, body.chestSize[2] * 0.54]}
            castShadow
            receiveShadow
          />

          {/* Subtle Chest Contour for Female Silhouette */}
          {body.bustOffsetZ > 0 && (
            <mesh
              geometry={geos.torsoEllipsoidGeo}
              material={material}
              position={[0, spineHeight * 0.71, body.bustOffsetZ + 0.035]}
              scale={[0.125, 0.072, 0.068]}
              castShadow
            />
          )}

          {/* Upper Shoulder / Collarbone Yoke Bridging Chest & Neck */}
          <mesh
            geometry={geos.torsoEllipsoidGeo}
            material={material}
            position={[0, spineHeight * 0.92, 0]}
            scale={[body.shoulderHalfWidth * 0.92, 0.065, body.chestSize[2] * 0.42]}
            castShadow
          />

          {/* Shoulder Caps / Trapezius Span */}
          <mesh
            geometry={geos.shoulderCapGeo}
            material={material}
            position={[body.shoulderHalfWidth, spineHeight, 0]}
            castShadow
          />
          <mesh
            geometry={geos.shoulderCapGeo}
            material={material}
            position={[-body.shoulderHalfWidth, spineHeight, 0]}
            castShadow
          />

          {/* Neck + Smooth Featureless Head */}
          <group ref={headGroupRef} position={[0, spineHeight + 0.02, 0.01]}>
            <mesh
              geometry={geos.neckGeo}
              material={material}
              position={[0, body.neckHeight * 0.45 - 0.025, 0]}
              castShadow
            />
            <mesh
              geometry={geos.headGeo}
              material={material}
              position={[0, body.neckHeight + body.headRadii[1] * 0.85, 0.015]}
              scale={[body.headRadii[0], body.headRadii[1], body.headRadii[2]]}
              castShadow
              receiveShadow
            />
          </group>
        </group>
      </group>

      {/* Left Arm (UpperArm, Elbow, Forearm, Fist/Hand Grip) */}
      <group ref={lUpperArmRef}>
        <mesh geometry={geos.upperArmGeo} material={material} castShadow receiveShadow />
      </group>
      <mesh ref={lElbowRef} geometry={geos.elbowJointGeo} material={material} castShadow />
      <group ref={lForearmRef}>
        <mesh geometry={geos.forearmGeo} material={material} castShadow receiveShadow />
      </group>
      <group ref={lHandRef}>
        <mesh
          geometry={geos.handSphereGeo}
          material={material}
          position={[0, 0, 0]}
          scale={[body.handSize[0], body.handSize[2], body.handSize[1]]}
          castShadow
        />
      </group>

      {/* Right Arm (UpperArm, Elbow, Forearm, Fist/Hand Grip) */}
      <group ref={rUpperArmRef}>
        <mesh geometry={geos.upperArmGeo} material={material} castShadow receiveShadow />
      </group>
      <mesh ref={rElbowRef} geometry={geos.elbowJointGeo} material={material} castShadow />
      <group ref={rForearmRef}>
        <mesh geometry={geos.forearmGeo} material={material} castShadow receiveShadow />
      </group>
      <group ref={rHandRef}>
        <mesh
          geometry={geos.handSphereGeo}
          material={material}
          position={[0, 0, 0]}
          scale={[body.handSize[0], body.handSize[2], body.handSize[1]]}
          castShadow
        />
      </group>

      {/* Left Leg (Thigh, Knee, Shin, Foot) */}
      <group ref={lThighRef}>
        <mesh geometry={geos.thighGeo} material={material} castShadow receiveShadow />
      </group>
      <mesh ref={lKneeRef} geometry={geos.kneeJointGeo} material={material} castShadow />
      <group ref={lShinRef}>
        <mesh geometry={geos.shinGeo} material={material} castShadow receiveShadow />
      </group>
      <group ref={lFootRef}>
        <mesh geometry={geos.footShoeGeo} material={material} position={[0, 0, 0.04]} castShadow receiveShadow />
      </group>

      {/* Right Leg (Thigh, Knee, Shin, Foot) */}
      <group ref={rThighRef}>
        <mesh geometry={geos.thighGeo} material={material} castShadow receiveShadow />
      </group>
      <mesh ref={rKneeRef} geometry={geos.kneeJointGeo} material={material} castShadow />
      <group ref={rShinRef}>
        <mesh geometry={geos.shinGeo} material={material} castShadow receiveShadow />
      </group>
      <group ref={rFootRef}>
        <mesh geometry={geos.footShoeGeo} material={material} position={[0, 0, 0.04]} castShadow receiveShadow />
      </group>
    </group>
  );
});

interface OperatorErrorBoundaryProps {
  resetKey: string;
  fallback: ReactNode;
  children: ReactNode;
}

interface OperatorErrorBoundaryState {
  hasError: boolean;
  lastKey: string;
}

class OperatorErrorBoundary extends Component<
  OperatorErrorBoundaryProps,
  OperatorErrorBoundaryState
> {
  state: OperatorErrorBoundaryState = {
    hasError: false,
    lastKey: this.props.resetKey,
  };

  static getDerivedStateFromProps(
    props: OperatorErrorBoundaryProps,
    state: OperatorErrorBoundaryState
  ): Partial<OperatorErrorBoundaryState> | null {
    if (props.resetKey !== state.lastKey) {
      return { hasError: false, lastKey: props.resetKey };
    }
    return null;
  }

  static getDerivedStateFromError(): Partial<OperatorErrorBoundaryState> {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const GlbOperatorFigure = forwardRef<
  OperatorModelHandle,
  {
    operatorId: Exclude<OperatorModelId, 'none'>;
    glbConfig: OperatorGlbConfig;
    seat: YumboSeatConfig;
  }
>(function GlbOperatorFigure({ operatorId, glbConfig, seat }, ref) {
  const url = useMemo(() => resolveOperatorGlbUrl(glbConfig.path), [glbConfig.path]);
  const gltf = useGLTF(url);

  const rootGroupRef = useRef<THREE.Group>(null);
  const animStateRef = useRef({
    driveBlend: 0,
    torsoPitch: seat.baseTorsoPitch,
    torsoYaw: 0,
    headYaw: 0,
  });

  const clonedScene = useMemo(() => {
    const cloned = cloneSkeleton(gltf.scene);
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.frustumCulled = false;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return cloned;
  }, [gltf.scene]);

  const rig = useMemo(
    () =>
      prepareHumanoidRig(clonedScene, {
        scale: glbConfig.scale,
        targetHeight: glbConfig.targetHeight,
        facingRotationY: glbConfig.facingRotationY,
        footSoleOffsetY: glbConfig.footSoleOffsetY,
      }),
    [
      clonedScene,
      glbConfig.scale,
      glbConfig.targetHeight,
      glbConfig.facingRotationY,
      glbConfig.footSoleOffsetY,
    ]
  );

  const hipOffset = useMemo(
    () => ({
      heightAboveSeat: glbConfig.hipHeightAboveSeat ?? 0.115,
      forwardOffset: glbConfig.hipForwardOffset ?? 0.02,
    }),
    [glbConfig.hipHeightAboveSeat, glbConfig.hipForwardOffset]
  );

  const modelOffset = useMemo<[number, number, number]>(() => {
    const [sx, sy, sz] = seat.seatPos;
    return [
      sx - rig.hipsBindPosCS.x,
      sy + hipOffset.heightAboveSeat - rig.hipsBindPosCS.y,
      sz + hipOffset.forwardOffset - rig.hipsBindPosCS.z,
    ];
  }, [seat.seatPos, hipOffset, rig.hipsBindPosCS]);

  // Apply seated legs, gripping fingers, and initial neutral arm pose immediately
  useEffect(() => {
    applyGripFingerPose(rig);
    poseHumanoidSeatedLegs(rig, seat, hipOffset);

    if (rootGroupRef.current) {
      const [sx, sy, sz] = seat.seatPos;
      _lWorkLocal.set(sx + 0.24, sy + 0.24, sz + 0.26);
      _rWorkLocal.set(sx - 0.24, sy + 0.24, sz + 0.26);
      poseHumanoidUpperBodyAndArms(rig, {
        rootGroup: rootGroupRef.current,
        leftHandTarget: _lWorkLocal,
        rightHandTarget: _rWorkLocal,
        torsoPitch: seat.baseTorsoPitch,
        torsoYaw: 0,
        headYaw: 0,
        driveBlend: 0,
      });
    }
  }, [rig, seat, hipOffset]);

  const maxArmReach = rig.upperArmLen + rig.forearmLen + rig.wristToGripLen;

  useImperativeHandle(
    ref,
    () => ({
      updatePose: (input: OperatorPoseInput) => {
        const root = rootGroupRef.current;
        if (!root) return;

        const isVisible = input.visible ?? true;
        root.visible = isVisible;
        if (!isVisible) return;

        const dt = Math.min(input.dt, 0.05);
        const anim = animStateRef.current;
        const [sx, sy, sz] = seat.seatPos;

        const targetBlend = input.driveMode ? 1 : 0;
        anim.driveBlend = THREE.MathUtils.lerp(
          anim.driveBlend,
          targetBlend,
          1 - Math.exp(-9.5 * dt)
        );

        _lWorkLocal.set(sx + 0.24, sy + 0.24, sz + 0.26);
        _rWorkLocal.set(sx - 0.24, sy + 0.24, sz + 0.26);
        _lTravelLocal.set(sx + 0.08, sy + 0.14, sz + 0.44);
        _rTravelLocal.set(sx - 0.08, sy + 0.14, sz + 0.44);

        if (input.leftWorkGrip) {
          input.leftWorkGrip.getWorldPosition(_lWorkLocal);
          input.upperBodyGroup.worldToLocal(_lWorkLocal);
        }
        if (input.rightWorkGrip) {
          input.rightWorkGrip.getWorldPosition(_rWorkLocal);
          input.upperBodyGroup.worldToLocal(_rWorkLocal);
        }
        if (input.leftTravelGrip) {
          input.leftTravelGrip.getWorldPosition(_lTravelLocal);
          input.upperBodyGroup.worldToLocal(_lTravelLocal);
        }
        if (input.rightTravelGrip) {
          input.rightTravelGrip.getWorldPosition(_rTravelLocal);
          input.upperBodyGroup.worldToLocal(_rTravelLocal);
        }

        const arcLift = Math.sin(anim.driveBlend * Math.PI) * 0.055;
        _lHandTarget.lerpVectors(_lWorkLocal, _lTravelLocal, anim.driveBlend);
        _rHandTarget.lerpVectors(_rWorkLocal, _rTravelLocal, anim.driveBlend);
        _lHandTarget.y += arcLift;
        _rHandTarget.y += arcLift;

        _hipMidPos.set(sx, sy + hipOffset.heightAboveSeat, sz + hipOffset.forwardOffset);
        const reachPitch = computeRequiredTorsoPitch(
          _hipMidPos,
          rig.spineHeight,
          rig.shoulderHalfWidth,
          _lHandTarget,
          _rHandTarget,
          maxArmReach,
          seat.baseTorsoPitch
        );

        const pushLean = (input.leftStickY + input.rightStickY) * 0.5 * 0.045;
        const twistYaw = (input.rightStickY - input.leftStickY) * 0.035;
        const targetPitch = Math.max(-0.12, Math.min(0.62, reachPitch + pushLean));

        const torsoAlpha = 1 - Math.exp(-11 * dt);
        anim.torsoPitch = THREE.MathUtils.lerp(anim.torsoPitch, targetPitch, torsoAlpha);
        anim.torsoYaw = THREE.MathUtils.lerp(anim.torsoYaw, twistYaw, torsoAlpha);
        anim.headYaw = THREE.MathUtils.lerp(
          anim.headYaw,
          input.headYawTarget ?? 0,
          1 - Math.exp(-7 * dt)
        );

        poseHumanoidUpperBodyAndArms(rig, {
          rootGroup: root,
          leftHandTarget: _lHandTarget,
          rightHandTarget: _rHandTarget,
          torsoPitch: anim.torsoPitch,
          torsoYaw: anim.torsoYaw,
          headYaw: anim.headYaw,
          driveBlend: anim.driveBlend,
        });
      },
    }),
    [rig, seat, hipOffset, maxArmReach]
  );

  return (
    <group ref={rootGroupRef} name={`operator-glb-${operatorId}`}>
      <group
        position={modelOffset}
        rotation={[0, rig.facingRotationY, 0]}
        scale={rig.effectiveScale}
      >
        <primitive object={clonedScene} />
      </group>
    </group>
  );
});

export const OperatorModel = forwardRef<OperatorModelHandle, OperatorModelProps>(function OperatorModel(
  { operatorId, seat },
  ref
) {
  const def = getOperatorModel(operatorId);
  const activeHandleRef = useRef<OperatorModelHandle | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      updatePose: (input: OperatorPoseInput) => {
        activeHandleRef.current?.updatePose(input);
      },
    }),
    []
  );

  if (def.id === 'none' || (!def.body && !def.glb)) {
    return null;
  }

  const proceduralFallback = def.body ? (
    <OperatorFigure
      ref={activeHandleRef}
      operatorId={def.id}
      body={def.body}
      color={def.color}
      seat={seat}
    />
  ) : null;

  if (def.glb) {
    return (
      <OperatorErrorBoundary resetKey={def.id} fallback={proceduralFallback}>
        <Suspense fallback={proceduralFallback}>
          <GlbOperatorFigure
            ref={activeHandleRef}
            operatorId={def.id}
            glbConfig={def.glb}
            seat={seat}
          />
        </Suspense>
      </OperatorErrorBoundary>
    );
  }

  return proceduralFallback;
});
