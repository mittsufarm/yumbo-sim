import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { COLLISION_GROUPS } from '../../config/collisionGroups';
import { getYumboModel } from '../../config/yumboModels';
import { inputRuntime, missionRuntime, telemetryRuntime } from '../../stores/runtimeRefs';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { clamp } from '../../input/inputMapper';
import { computeYumboFK, type YumboFKResult } from '../../utils/kinematics';
import { computeDemoStickInputs } from '../../utils/operatorIK';
import { getCrawlerTrackTexture, getRubberTrackTexture } from '../../utils/proceduralTextures';
import { type HydraulicCylinderHandle } from './HydraulicCylinder';
import { OperatorModel, type OperatorModelHandle } from './OperatorModel';
import { YUMBO_MODEL_REGISTRY } from './models/registry';
import type { YumboModelRefs } from './models/types';

interface YumboRigProps {
  spawnPosition: { x: number; y: number; z: number };
  spawnRotationY: number;
}

const _basePos = new THREE.Vector3();
const _baseQuat = new THREE.Quaternion();
const _forward = new THREE.Vector3();
const _vel = new THREE.Vector3();
const _angVel = new THREE.Vector3();

export function YumboRig({ spawnPosition, spawnRotationY }: YumboRigProps) {
  const selectedModelId = useSettingsStore((s) => s.selectedModelId);
  const selectedOperatorId = useSettingsStore((s) => s.selectedOperatorId);
  const model = useMemo(() => getYumboModel(selectedModelId), [selectedModelId]);
  const ModelComp = YUMBO_MODEL_REGISTRY[model.id];

  const undercarriageRef = useRef<RapierRigidBody>(null);
  const upperBodyRbRef = useRef<RapierRigidBody>(null);
  const boomRbRef = useRef<RapierRigidBody>(null);
  const armRbRef = useRef<RapierRigidBody>(null);
  const bucketRbRef = useRef<RapierRigidBody>(null);

  const upperBodyVisRef = useRef<THREE.Group>(null);
  const boomVisRef = useRef<THREE.Group>(null);
  const armVisRef = useRef<THREE.Group>(null);
  const bucketVisRef = useRef<THREE.Group>(null);

  const beaconRef = useRef<THREE.Mesh>(null);
  const leftCabinStickRef = useRef<THREE.Group>(null);
  const rightCabinStickRef = useRef<THREE.Group>(null);
  const leftTravelLeverRef = useRef<THREE.Group>(null);
  const rightTravelLeverRef = useRef<THREE.Group>(null);
  const leftWorkGripRef = useRef<THREE.Object3D | null>(null);
  const rightWorkGripRef = useRef<THREE.Object3D | null>(null);
  const leftTravelGripRef = useRef<THREE.Object3D | null>(null);
  const rightTravelGripRef = useRef<THREE.Object3D | null>(null);
  const operatorRef = useRef<OperatorModelHandle>(null);
  const leverAnimRef = useRef({ lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0 });
  const projectionGroupRef = useRef<THREE.Group>(null);
  const projectionLineRef = useRef<THREE.Mesh>(null);

  // 4-bar linkage visual refs
  const guideLinkRef = useRef<THREE.Group>(null);
  const powerLinkRef = useRef<THREE.Group>(null);
  const jointPinRef = useRef<THREE.Group>(null);

  // Cylinder anchors
  const boomCylA1 = useRef<THREE.Object3D>(null);
  const boomCylB1 = useRef<THREE.Object3D>(null);
  const boomCylA2 = useRef<THREE.Object3D>(null);
  const boomCylB2 = useRef<THREE.Object3D>(null);
  const armCylA = useRef<THREE.Object3D>(null);
  const armCylB = useRef<THREE.Object3D>(null);
  const bucketCylA = useRef<THREE.Object3D>(null);
  const bucketCylB = useRef<THREE.Object3D>(null);

  const boomCylRef1 = useRef<HydraulicCylinderHandle>(null);
  const boomCylRef2 = useRef<HydraulicCylinderHandle>(null);
  const armCylRef = useRef<HydraulicCylinderHandle>(null);
  const bucketCylRef = useRef<HydraulicCylinderHandle>(null);

  const { leftTrackTex, rightTrackTex } = useMemo(() => {
    const factory =
      model.trackTextureType === 'steel' ? getCrawlerTrackTexture : getRubberTrackTexture;
    return {
      leftTrackTex: factory(),
      rightTrackTex: factory(),
    };
  }, [model.trackTextureType]);

  useEffect(() => {
    return () => {
      leftTrackTex.dispose();
      rightTrackTex.dispose();
    };
  }, [leftTrackTex, rightTrackTex]);

  // Clamp joint angles to the active model's joint limits on mount / model switch
  useEffect(() => {
    telemetryRuntime.angles.boom = clamp(
      telemetryRuntime.angles.boom,
      model.joints.boom.min,
      model.joints.boom.max
    );
    telemetryRuntime.angles.arm = clamp(
      telemetryRuntime.angles.arm,
      model.joints.arm.min,
      model.joints.arm.max
    );
    telemetryRuntime.angles.bucket = clamp(
      telemetryRuntime.angles.bucket,
      model.joints.bucket.min,
      model.joints.bucket.max
    );
    telemetryRuntime.velocities = { swing: 0, boom: 0, arm: 0, bucket: 0 };
  }, [model]);

  const modelRefs = useMemo<YumboModelRefs>(
    () => ({
      leftTrackTex,
      rightTrackTex,
      leftCabinStickRef,
      rightCabinStickRef,
      leftTravelLeverRef,
      rightTravelLeverRef,
      leftWorkGripRef,
      rightWorkGripRef,
      leftTravelGripRef,
      rightTravelGripRef,
      beaconRef,
      boomCylA1,
      boomCylB1,
      boomCylA2,
      boomCylB2,
      armCylA,
      armCylB,
      bucketCylA,
      bucketCylB,
      linkage: {
        guideLinkRef,
        powerLinkRef,
        jointPinRef,
      },
    }),
    [leftTrackTex, rightTrackTex]
  );

  const fkOut = useMemo<YumboFKResult>(
    () => ({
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
      bucketCupFactor: 0.7,
    }),
    []
  );

  const spawnQuat = useMemo<[number, number, number, number]>(() => {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spawnRotationY);
    return [q.x, q.y, q.z, q.w];
  }, [spawnRotationY]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { screen, playStatus, cameraMode, controlMode } = useGameStore.getState();
    const { showBucketProjection } = useSettingsStore.getState();

    const under = undercarriageRef.current;
    if (!under) return;

    const t = under.translation();
    const r = under.rotation();
    _basePos.set(t.x, t.y, t.z);
    _baseQuat.set(r.x, r.y, r.z, r.w);

    telemetryRuntime.undercarriagePos.copy(_basePos);
    telemetryRuntime.undercarriageQuat.copy(_baseQuat);

    const isTitleDemo = screen === 'title' || screen === 'stage_select';
    const isActivePlay = screen === 'playing' && playStatus === 'running';

    if (isTitleDemo) {
      const elapsed = state.clock.elapsedTime;
      telemetryRuntime.angles.swing = Math.sin(elapsed * 0.45) * 0.65;
      telemetryRuntime.angles.boom = model.joints.boom.init + Math.sin(elapsed * 0.75) * 0.16;
      telemetryRuntime.angles.arm = model.joints.arm.init + Math.cos(elapsed * 0.65) * 0.28;
      telemetryRuntime.angles.bucket = model.joints.bucket.init + Math.sin(elapsed * 0.9) * 0.35;
      telemetryRuntime.totalWorkLoad = 0.12;
      telemetryRuntime.trackSpeeds.left = 0;
      telemetryRuntime.trackSpeeds.right = 0;
    } else if (isActivePlay) {
      const cmd = inputRuntime.command;

      // Track tutorial movement flags
      if (Math.abs(cmd.swing) > 0.2) missionRuntime.tutorialMoved.swing = true;
      if (Math.abs(cmd.boom) > 0.2) missionRuntime.tutorialMoved.boom = true;
      if (Math.abs(cmd.arm) > 0.2) missionRuntime.tutorialMoved.arm = true;
      if (Math.abs(cmd.bucket) > 0.2) missionRuntime.tutorialMoved.bucket = true;

      // Multi-axis pump flow distribution
      const activeAxesCount =
        (Math.abs(cmd.swing) > 0.25 ? 1 : 0) +
        (Math.abs(cmd.boom) > 0.25 ? 1 : 0) +
        (Math.abs(cmd.arm) > 0.25 ? 1 : 0) +
        (Math.abs(cmd.bucket) > 0.25 ? 1 : 0);
      const flowScale = activeAxesCount >= 3 ? model.drive.multiAxisFlowFactor : 1.0;

      // Swing
      const targetSwingVel = cmd.swing * model.joints.swing.maxSpeed * flowScale;
      telemetryRuntime.velocities.swing = THREE.MathUtils.lerp(
        telemetryRuntime.velocities.swing,
        targetSwingVel,
        1 - Math.exp(-model.joints.swing.damping * dt)
      );
      telemetryRuntime.angles.swing += telemetryRuntime.velocities.swing * dt;

      // Boom (gravity assist downward, slightly heavier upward)
      const boomDirFactor =
        cmd.boom > 0 ? model.drive.boomDownMultiplier : model.drive.boomUpMultiplier;
      const targetBoomVel = cmd.boom * model.joints.boom.maxSpeed * flowScale * boomDirFactor;
      telemetryRuntime.velocities.boom = THREE.MathUtils.lerp(
        telemetryRuntime.velocities.boom,
        targetBoomVel,
        1 - Math.exp(-model.joints.boom.damping * dt)
      );
      telemetryRuntime.angles.boom = clamp(
        telemetryRuntime.angles.boom + telemetryRuntime.velocities.boom * dt,
        model.joints.boom.min,
        model.joints.boom.max
      );

      // Arm (extend command > 0 decreases arm angle; curl command < 0 increases)
      const targetArmVel = -cmd.arm * model.joints.arm.maxSpeed * flowScale;
      telemetryRuntime.velocities.arm = THREE.MathUtils.lerp(
        telemetryRuntime.velocities.arm,
        targetArmVel,
        1 - Math.exp(-model.joints.arm.damping * dt)
      );
      telemetryRuntime.angles.arm = clamp(
        telemetryRuntime.angles.arm + telemetryRuntime.velocities.arm * dt,
        model.joints.arm.min,
        model.joints.arm.max
      );

      // Bucket (dump command > 0 decreases bucket angle; dig/curl < 0 increases)
      const targetBucketVel = -cmd.bucket * model.joints.bucket.maxSpeed * flowScale;
      telemetryRuntime.velocities.bucket = THREE.MathUtils.lerp(
        telemetryRuntime.velocities.bucket,
        targetBucketVel,
        1 - Math.exp(-model.joints.bucket.damping * dt)
      );
      telemetryRuntime.angles.bucket = clamp(
        telemetryRuntime.angles.bucket + telemetryRuntime.velocities.bucket * dt,
        model.joints.bucket.min,
        model.joints.bucket.max
      );

      telemetryRuntime.totalWorkLoad = Math.min(
        1,
        (Math.abs(cmd.swing) + Math.abs(cmd.boom) + Math.abs(cmd.arm) + Math.abs(cmd.bucket)) * 0.45
      );

      // Crawler drive
      const leftTrack = cmd.leftTrack;
      const rightTrack = cmd.rightTrack;
      telemetryRuntime.trackSpeeds.left = leftTrack;
      telemetryRuntime.trackSpeeds.right = rightTrack;

      const linearSpeed = (leftTrack + rightTrack) * 0.5 * model.drive.maxLinearSpeed;
      const yawRate = -(leftTrack - rightTrack) * 0.5 * model.drive.maxYawRate;

      _forward.set(0, 0, 1).applyQuaternion(_baseQuat);
      const curLinVel = under.linvel();
      _vel.set(_forward.x * linearSpeed, curLinVel.y, _forward.z * linearSpeed);
      under.setLinvel(_vel, true);

      _angVel.set(0, yawRate, 0);
      under.setAngvel(_angVel, true);

      // Scroll track treads
      const scrollStep = model.drive.maxLinearSpeed * dt * model.drive.trackTexScrollScale;
      leftTrackTex.offset.y -= leftTrack * scrollStep;
      rightTrackTex.offset.y -= rightTrack * scrollStep;
    } else {
      // Paused or finished: halt undercarriage drift
      under.setLinvel({ x: 0, y: Math.min(0, under.linvel().y), z: 0 }, true);
      under.setAngvel({ x: 0, y: 0, z: 0 }, true);
      telemetryRuntime.totalWorkLoad = 0;
      telemetryRuntime.trackSpeeds.left = 0;
      telemetryRuntime.trackSpeeds.right = 0;
    }

    // Compute Forward Kinematics with active model pivots
    computeYumboFK(_basePos, _baseQuat, telemetryRuntime.angles, fkOut, model.pivots);

    // Sync Kinematic RigidBodies
    upperBodyRbRef.current?.setNextKinematicTranslation(fkOut.upperBodyPos);
    upperBodyRbRef.current?.setNextKinematicRotation(fkOut.upperBodyQuat);
    boomRbRef.current?.setNextKinematicTranslation(fkOut.boomPos);
    boomRbRef.current?.setNextKinematicRotation(fkOut.boomQuat);
    armRbRef.current?.setNextKinematicTranslation(fkOut.armPos);
    armRbRef.current?.setNextKinematicRotation(fkOut.armQuat);
    bucketRbRef.current?.setNextKinematicTranslation(fkOut.bucketPos);
    bucketRbRef.current?.setNextKinematicRotation(fkOut.bucketQuat);

    // Animate operator joysticks & travel levers BEFORE updating upperBody matrixWorld
    let targetLx = 0;
    let targetLy = 0;
    let targetRx = 0;
    let targetRy = 0;
    let targetLt = 0;
    let targetRt = 0;
    let driveMode = false;

    if (isTitleDemo) {
      const demo = computeDemoStickInputs(state.clock.elapsedTime);
      targetLx = demo.left.x;
      targetLy = demo.left.y;
      targetRx = demo.right.x;
      targetRy = demo.right.y;
    } else if (isActivePlay) {
      driveMode = controlMode === 'drive';
      if (driveMode) {
        targetLt = telemetryRuntime.trackSpeeds.left;
        targetRt = telemetryRuntime.trackSpeeds.right;
      } else {
        targetLx = inputRuntime.activeLeftStick.x;
        targetLy = inputRuntime.activeLeftStick.y;
        targetRx = inputRuntime.activeRightStick.x;
        targetRy = inputRuntime.activeRightStick.y;
      }
    }

    const lever = leverAnimRef.current;
    const leverAlpha = 1 - Math.exp(-14 * dt);
    lever.lx = THREE.MathUtils.lerp(lever.lx, targetLx, leverAlpha);
    lever.ly = THREE.MathUtils.lerp(lever.ly, targetLy, leverAlpha);
    lever.rx = THREE.MathUtils.lerp(lever.rx, targetRx, leverAlpha);
    lever.ry = THREE.MathUtils.lerp(lever.ry, targetRy, leverAlpha);
    lever.lt = THREE.MathUtils.lerp(lever.lt, targetLt, leverAlpha);
    lever.rt = THREE.MathUtils.lerp(lever.rt, targetRt, leverAlpha);

    if (leftCabinStickRef.current) {
      leftCabinStickRef.current.rotation.x = lever.ly * 0.42;
      leftCabinStickRef.current.rotation.z = lever.lx * 0.42;
    }
    if (rightCabinStickRef.current) {
      rightCabinStickRef.current.rotation.x = lever.ry * 0.42;
      rightCabinStickRef.current.rotation.z = lever.rx * 0.42;
    }
    if (leftTravelLeverRef.current) {
      leftTravelLeverRef.current.rotation.x = lever.lt * 0.42;
    }
    if (rightTravelLeverRef.current) {
      rightTravelLeverRef.current.rotation.x = lever.rt * 0.42;
    }

    // Sync Visual Groups immediately for zero-lag rendering
    if (upperBodyVisRef.current) {
      upperBodyVisRef.current.position.copy(fkOut.upperBodyPos);
      upperBodyVisRef.current.quaternion.copy(fkOut.upperBodyQuat);
      upperBodyVisRef.current.updateMatrixWorld(true);

      operatorRef.current?.updatePose({
        upperBodyGroup: upperBodyVisRef.current,
        leftWorkGrip: leftWorkGripRef.current,
        rightWorkGrip: rightWorkGripRef.current,
        leftTravelGrip: leftTravelGripRef.current,
        rightTravelGrip: rightTravelGripRef.current,
        driveMode,
        leftStickX: lever.lx,
        leftStickY: lever.ly,
        rightStickX: lever.rx,
        rightStickY: lever.ry,
        headYawTarget: clamp(telemetryRuntime.velocities.swing * 0.25, -0.35, 0.35),
        visible: !(screen === 'playing' && cameraMode === 'fps_cabin'),
        dt,
      });
    }
    if (boomVisRef.current) {
      boomVisRef.current.position.copy(fkOut.boomPos);
      boomVisRef.current.quaternion.copy(fkOut.boomQuat);
      boomVisRef.current.updateMatrixWorld(true);
    }
    if (armVisRef.current) {
      armVisRef.current.position.copy(fkOut.armPos);
      armVisRef.current.quaternion.copy(fkOut.armQuat);
      ModelComp.updateLinkage(
        telemetryRuntime.angles.bucket,
        model.pivots.BUCKET_PIVOT,
        modelRefs.linkage
      );
      armVisRef.current.updateMatrixWorld(true);
    }
    if (bucketVisRef.current) {
      bucketVisRef.current.position.copy(fkOut.bucketPos);
      bucketVisRef.current.quaternion.copy(fkOut.bucketQuat);
      bucketVisRef.current.updateMatrixWorld(true);
    }

    // Sync Hydraulic Cylinders
    boomCylRef1.current?.sync(boomCylA1.current, boomCylB1.current);
    if (ModelComp.hasDualBoomCylinders) {
      boomCylRef2.current?.sync(boomCylA2.current, boomCylB2.current);
    }
    armCylRef.current?.sync(armCylA.current, armCylB.current);
    bucketCylRef.current?.sync(bucketCylA.current, bucketCylB.current);

    // Update Telemetry
    telemetryRuntime.upperBodyPos.copy(fkOut.upperBodyPos);
    telemetryRuntime.upperBodyQuat.copy(fkOut.upperBodyQuat);
    if (dt > 0.0001) {
      telemetryRuntime.bucketTipVelocity
        .copy(fkOut.bucketTipPos)
        .sub(telemetryRuntime.bucketTipPrevPos)
        .divideScalar(dt);
    }
    telemetryRuntime.bucketTipPrevPos.copy(fkOut.bucketTipPos);
    telemetryRuntime.bucketTipWorldPos.copy(fkOut.bucketTipPos);
    telemetryRuntime.bucketCenterWorldPos.copy(fkOut.bucketCenterPos);
    telemetryRuntime.bucketWorldQuat.copy(fkOut.bucketQuat);
    telemetryRuntime.bucketCupFactor = fkOut.bucketCupFactor;

    // Update Bucket Ground Projection Ring
    if (projectionGroupRef.current) {
      const visible = showBucketProjection && screen === 'playing';
      projectionGroupRef.current.visible = visible;
      if (visible) {
        const tip = fkOut.bucketTipPos;
        projectionGroupRef.current.position.set(tip.x, 0.03, tip.z);
        if (projectionLineRef.current) {
          const h = Math.max(0.05, tip.y - 0.03);
          projectionLineRef.current.scale.set(1, h, 1);
          projectionLineRef.current.position.set(0, h * 0.5, 0);
        }
      }
    }
  });

  const ringScale = model.projectionRingRadius / 0.4;

  return (
    <group>
      {/* 1. Undercarriage (Dynamic RigidBody) */}
      <RigidBody
        ref={undercarriageRef}
        type="dynamic"
        position={[spawnPosition.x, spawnPosition.y, spawnPosition.z]}
        rotation={[0, spawnRotationY, 0]}
        mass={model.mass}
        enabledRotations={[false, true, false]}
        linearDamping={2.0}
        angularDamping={3.0}
        collisionGroups={COLLISION_GROUPS.YUMBO_LOWER}
        name="yumbo-undercarriage"
      >
        <ModelComp.UndercarriageColliders />
        <ModelComp.UndercarriageVisuals leftTrackTex={leftTrackTex} rightTrackTex={rightTrackTex} />
      </RigidBody>

      {/* 2. UpperBody Kinematic RigidBody + Visuals */}
      <RigidBody
        ref={upperBodyRbRef}
        type="kinematicPosition"
        position={[
          spawnPosition.x,
          spawnPosition.y + model.pivots.UPPER_BODY_PIVOT[1],
          spawnPosition.z,
        ]}
        quaternion={spawnQuat}
        collisionGroups={COLLISION_GROUPS.YUMBO_UPPER}
        name="yumbo-upper"
      >
        <ModelComp.UpperBodyColliders />
      </RigidBody>

      <group ref={upperBodyVisRef}>
        <ModelComp.UpperBodyVisuals refs={modelRefs} />
        <OperatorModel ref={operatorRef} operatorId={selectedOperatorId} seat={model.seat} />
      </group>

      {/* 3. Boom Kinematic RigidBody + Visuals */}
      <RigidBody
        ref={boomRbRef}
        type="kinematicPosition"
        collisionGroups={COLLISION_GROUPS.YUMBO_UPPER}
        name="yumbo-boom"
      >
        <ModelComp.BoomColliders />
      </RigidBody>

      <group ref={boomVisRef}>
        <ModelComp.BoomVisuals refs={modelRefs} />
      </group>

      {/* 4. Arm Kinematic RigidBody + Visuals */}
      <RigidBody
        ref={armRbRef}
        type="kinematicPosition"
        collisionGroups={COLLISION_GROUPS.YUMBO_UPPER}
        name="yumbo-arm"
      >
        <ModelComp.ArmColliders />
      </RigidBody>

      <group ref={armVisRef}>
        <ModelComp.ArmVisuals refs={modelRefs} />
      </group>

      {/* 5. Bucket Concave Kinematic RigidBody + Visuals */}
      <RigidBody
        ref={bucketRbRef}
        type="kinematicPosition"
        collisionGroups={COLLISION_GROUPS.YUMBO_UPPER}
        name="yumbo-bucket"
      >
        <ModelComp.BucketColliders />
      </RigidBody>

      <group ref={bucketVisRef}>
        <ModelComp.BucketVisuals />
      </group>

      {/* 6. World-space Hydraulic Cylinders */}
      <ModelComp.Cylinders
        boomCylRef1={boomCylRef1}
        boomCylRef2={boomCylRef2}
        armCylRef={armCylRef}
        bucketCylRef={bucketCylRef}
      />

      {/* 7. Bucket Tip Ground Projection Guide Ring */}
      <group ref={projectionGroupRef} visible={false} scale={[ringScale, 1, ringScale]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.35, 0.45, 24]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.12, 16]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
        <mesh ref={projectionLineRef}>
          <cylinderGeometry args={[0.012 / ringScale, 0.012 / ringScale, 1, 6]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.35} />
        </mesh>
      </group>
    </group>
  );
}
