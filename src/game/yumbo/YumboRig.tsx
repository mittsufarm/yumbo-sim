import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { COLLISION_GROUPS } from '../../config/collisionGroups';
import { YUMBO_DRIVE, YUMBO_JOINTS, YUMBO_PIVOTS } from '../../config/yumboSpecs';
import { inputRuntime, missionRuntime, telemetryRuntime } from '../../stores/runtimeRefs';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { clamp } from '../../input/inputMapper';
import { computeYumboFK, type YumboFKResult } from '../../utils/kinematics';
import { getCautionStripeTexture, getCrawlerTrackTexture } from '../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from './HydraulicCylinder';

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
  const projectionGroupRef = useRef<THREE.Group>(null);
  const projectionLineRef = useRef<THREE.Mesh>(null);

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

  const leftTrackTex = useMemo(() => getCrawlerTrackTexture(), []);
  const rightTrackTex = useMemo(() => getCrawlerTrackTexture(), []);
  const cautionTex = useMemo(() => getCautionStripeTexture(), []);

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
    const { screen, playStatus } = useGameStore.getState();
    const { showBucketProjection } = useSettingsStore.getState();

    const under = undercarriageRef.current;
    if (!under) return;

    const t = under.translation();
    const r = under.rotation();
    _basePos.set(t.x, t.y, t.z);
    _baseQuat.set(r.x, r.y, r.z, r.w);

    telemetryRuntime.undercarriagePos.copy(_basePos);
    telemetryRuntime.undercarriageQuat.copy(_baseQuat);

    const isTitleDemo = screen === 'title';
    const isActivePlay = screen === 'playing' && playStatus === 'running';

    if (isTitleDemo) {
      const elapsed = state.clock.elapsedTime;
      telemetryRuntime.angles.swing = Math.sin(elapsed * 0.45) * 0.65;
      telemetryRuntime.angles.boom = -0.38 + Math.sin(elapsed * 0.75) * 0.16;
      telemetryRuntime.angles.arm = 0.25 + Math.cos(elapsed * 0.65) * 0.28;
      telemetryRuntime.angles.bucket = 0.35 + Math.sin(elapsed * 0.9) * 0.35;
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
      const flowScale = activeAxesCount >= 3 ? YUMBO_DRIVE.multiAxisFlowFactor : 1.0;

      // Swing
      const targetSwingVel = cmd.swing * YUMBO_JOINTS.swing.maxSpeed * flowScale;
      telemetryRuntime.velocities.swing = THREE.MathUtils.lerp(
        telemetryRuntime.velocities.swing,
        targetSwingVel,
        1 - Math.exp(-YUMBO_JOINTS.swing.damping * dt)
      );
      telemetryRuntime.angles.swing += telemetryRuntime.velocities.swing * dt;

      // Boom (gravity assist downward, slightly heavier upward)
      const boomDirFactor =
        cmd.boom > 0 ? YUMBO_DRIVE.boomDownMultiplier : YUMBO_DRIVE.boomUpMultiplier;
      const targetBoomVel = cmd.boom * YUMBO_JOINTS.boom.maxSpeed * flowScale * boomDirFactor;
      telemetryRuntime.velocities.boom = THREE.MathUtils.lerp(
        telemetryRuntime.velocities.boom,
        targetBoomVel,
        1 - Math.exp(-YUMBO_JOINTS.boom.damping * dt)
      );
      telemetryRuntime.angles.boom = clamp(
        telemetryRuntime.angles.boom + telemetryRuntime.velocities.boom * dt,
        YUMBO_JOINTS.boom.min,
        YUMBO_JOINTS.boom.max
      );

      // Arm (extend command > 0 decreases arm angle; curl command < 0 increases)
      const targetArmVel = -cmd.arm * YUMBO_JOINTS.arm.maxSpeed * flowScale;
      telemetryRuntime.velocities.arm = THREE.MathUtils.lerp(
        telemetryRuntime.velocities.arm,
        targetArmVel,
        1 - Math.exp(-YUMBO_JOINTS.arm.damping * dt)
      );
      telemetryRuntime.angles.arm = clamp(
        telemetryRuntime.angles.arm + telemetryRuntime.velocities.arm * dt,
        YUMBO_JOINTS.arm.min,
        YUMBO_JOINTS.arm.max
      );

      // Bucket (dump command > 0 decreases bucket angle; dig/curl < 0 increases)
      const targetBucketVel = -cmd.bucket * YUMBO_JOINTS.bucket.maxSpeed * flowScale;
      telemetryRuntime.velocities.bucket = THREE.MathUtils.lerp(
        telemetryRuntime.velocities.bucket,
        targetBucketVel,
        1 - Math.exp(-YUMBO_JOINTS.bucket.damping * dt)
      );
      telemetryRuntime.angles.bucket = clamp(
        telemetryRuntime.angles.bucket + telemetryRuntime.velocities.bucket * dt,
        YUMBO_JOINTS.bucket.min,
        YUMBO_JOINTS.bucket.max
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

      const linearSpeed = (leftTrack + rightTrack) * 0.5 * YUMBO_DRIVE.maxLinearSpeed;
      const yawRate = -(leftTrack - rightTrack) * 0.5 * YUMBO_DRIVE.maxYawRate;

      _forward.set(0, 0, 1).applyQuaternion(_baseQuat);
      const curLinVel = under.linvel();
      _vel.set(_forward.x * linearSpeed, curLinVel.y, _forward.z * linearSpeed);
      under.setLinvel(_vel, true);

      _angVel.set(0, yawRate, 0);
      under.setAngvel(_angVel, true);

      // Scroll track treads
      leftTrackTex.offset.y -= leftTrack * YUMBO_DRIVE.maxLinearSpeed * dt * 0.48;
      rightTrackTex.offset.y -= rightTrack * YUMBO_DRIVE.maxLinearSpeed * dt * 0.48;
    } else {
      // Paused or finished: halt undercarriage drift
      under.setLinvel({ x: 0, y: Math.min(0, under.linvel().y), z: 0 }, true);
      under.setAngvel({ x: 0, y: 0, z: 0 }, true);
      telemetryRuntime.totalWorkLoad = 0;
      telemetryRuntime.trackSpeeds.left = 0;
      telemetryRuntime.trackSpeeds.right = 0;
    }

    // Compute Forward Kinematics
    computeYumboFK(_basePos, _baseQuat, telemetryRuntime.angles, fkOut);

    // Sync Kinematic RigidBodies
    upperBodyRbRef.current?.setNextKinematicTranslation(fkOut.upperBodyPos);
    upperBodyRbRef.current?.setNextKinematicRotation(fkOut.upperBodyQuat);
    boomRbRef.current?.setNextKinematicTranslation(fkOut.boomPos);
    boomRbRef.current?.setNextKinematicRotation(fkOut.boomQuat);
    armRbRef.current?.setNextKinematicTranslation(fkOut.armPos);
    armRbRef.current?.setNextKinematicRotation(fkOut.armQuat);
    bucketRbRef.current?.setNextKinematicTranslation(fkOut.bucketPos);
    bucketRbRef.current?.setNextKinematicRotation(fkOut.bucketQuat);

    // Sync Visual Groups immediately for zero-lag rendering
    if (upperBodyVisRef.current) {
      upperBodyVisRef.current.position.copy(fkOut.upperBodyPos);
      upperBodyVisRef.current.quaternion.copy(fkOut.upperBodyQuat);
      upperBodyVisRef.current.updateMatrixWorld(true);
    }
    if (boomVisRef.current) {
      boomVisRef.current.position.copy(fkOut.boomPos);
      boomVisRef.current.quaternion.copy(fkOut.boomQuat);
      boomVisRef.current.updateMatrixWorld(true);
    }
    if (armVisRef.current) {
      armVisRef.current.position.copy(fkOut.armPos);
      armVisRef.current.quaternion.copy(fkOut.armQuat);
      armVisRef.current.updateMatrixWorld(true);
    }
    if (bucketVisRef.current) {
      bucketVisRef.current.position.copy(fkOut.bucketPos);
      bucketVisRef.current.quaternion.copy(fkOut.bucketQuat);
      bucketVisRef.current.updateMatrixWorld(true);
    }

    // Sync Hydraulic Cylinders
    boomCylRef1.current?.sync(boomCylA1.current, boomCylB1.current);
    boomCylRef2.current?.sync(boomCylA2.current, boomCylB2.current);
    armCylRef.current?.sync(armCylA.current, armCylB.current);
    bucketCylRef.current?.sync(bucketCylA.current, bucketCylB.current);

    // Animate cabin operator joysticks
    if (leftCabinStickRef.current) {
      leftCabinStickRef.current.rotation.x = inputRuntime.leftStick.y * 0.35;
      leftCabinStickRef.current.rotation.z = -inputRuntime.leftStick.x * 0.35;
    }
    if (rightCabinStickRef.current) {
      rightCabinStickRef.current.rotation.x = inputRuntime.rightStick.y * 0.35;
      rightCabinStickRef.current.rotation.z = -inputRuntime.rightStick.x * 0.35;
    }

    // Rotate roof warning beacon
    if (beaconRef.current) {
      beaconRef.current.rotation.y += dt * 7.0;
    }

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

  return (
    <group>
      {/* 1. Undercarriage (Dynamic RigidBody) */}
      <RigidBody
        ref={undercarriageRef}
        type="dynamic"
        position={[spawnPosition.x, spawnPosition.y, spawnPosition.z]}
        rotation={[0, spawnRotationY, 0]}
        mass={8000}
        enabledRotations={[false, true, false]}
        linearDamping={2.0}
        angularDamping={3.0}
        collisionGroups={COLLISION_GROUPS.YUMBO_LOWER}
        name="yumbo-undercarriage"
      >
        <CuboidCollider args={[0.32, 0.38, 1.85]} position={[0.95, 0.38, 0]} friction={1.1} />
        <CuboidCollider args={[0.32, 0.38, 1.85]} position={[-0.95, 0.38, 0]} friction={1.1} />
        <CuboidCollider args={[0.68, 0.25, 1.05]} position={[0, 0.62, 0]} />

        {/* Left & Right Track Assemblies */}
        {[
          { x: 0.95, tex: leftTrackTex },
          { x: -0.95, tex: rightTrackTex },
        ].map((track, idx) => (
          <group key={idx} position={[track.x, 0.38, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.58, 0.72, 3.3]} />
              <meshStandardMaterial map={track.tex} roughness={0.85} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0, 1.65]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.36, 0.36, 0.58, 14]} />
              <meshStandardMaterial map={track.tex} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0, -1.65]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.36, 0.36, 0.58, 14]} />
              <meshStandardMaterial map={track.tex} roughness={0.85} />
            </mesh>
            {/* Track side guard beam */}
            <mesh position={[0, 0.04, 0]} castShadow>
              <boxGeometry args={[0.64, 0.3, 2.75]} />
              <meshStandardMaterial color="#2b2f35" roughness={0.5} metalness={0.6} />
            </mesh>
          </group>
        ))}

        {/* Carbody H-Frame & Swing Ring */}
        <mesh position={[0, 0.52, 0]} castShadow>
          <boxGeometry args={[1.65, 0.28, 1.8]} />
          <meshStandardMaterial color="#26292e" roughness={0.5} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0.82, 0]} castShadow>
          <cylinderGeometry args={[0.72, 0.78, 0.24, 20]} />
          <meshStandardMaterial color="#1d2024" roughness={0.4} metalness={0.75} />
        </mesh>
        {/* Front direction indicator bar */}
        <mesh position={[0, 0.35, 1.98]} castShadow>
          <boxGeometry args={[1.5, 0.22, 0.16]} />
          <meshStandardMaterial color="#f5b800" roughness={0.45} metalness={0.3} />
        </mesh>
      </RigidBody>

      {/* 2. UpperBody Kinematic RigidBody */}
      <RigidBody
        ref={upperBodyRbRef}
        type="kinematicPosition"
        position={[spawnPosition.x, spawnPosition.y + YUMBO_PIVOTS.UPPER_BODY_PIVOT[1], spawnPosition.z]}
        quaternion={spawnQuat}
        collisionGroups={COLLISION_GROUPS.YUMBO_UPPER}
        name="yumbo-upper"
      >
        <CuboidCollider args={[1.05, 0.52, 1.4]} position={[0, 0.58, -0.35]} />
        <CuboidCollider args={[0.48, 0.72, 0.78]} position={[0.58, 1.12, 0.22]} />
      </RigidBody>

      {/* UpperBody Visuals */}
      <group ref={upperBodyVisRef}>
        {/* Main Deck & Engine Housing */}
        <mesh position={[0, 0.35, -0.25]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.42, 2.6]} />
          <meshStandardMaterial color="#f5b800" roughness={0.42} metalness={0.25} />
        </mesh>
        {/* Rear Engine Cowling */}
        <mesh position={[-0.15, 0.85, -0.82]} castShadow>
          <boxGeometry args={[1.7, 0.65, 1.35]} />
          <meshStandardMaterial color="#f5b800" roughness={0.42} metalness={0.25} />
        </mesh>
        {/* Counterweight */}
        <mesh position={[0, 0.76, -1.56]} castShadow>
          <boxGeometry args={[2.12, 0.84, 0.44]} />
          <meshStandardMaterial color="#2b2e33" roughness={0.55} metalness={0.55} />
        </mesh>
        {/* Caution Stripe on Counterweight */}
        <mesh position={[0, 0.6, -1.79]}>
          <planeGeometry args={[1.95, 0.22]} />
          <meshStandardMaterial map={cautionTex} roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
        {/* Exhaust Pipe */}
        <mesh position={[-0.55, 1.45, -1.1]} castShadow>
          <cylinderGeometry args={[0.065, 0.08, 0.7, 10]} />
          <meshStandardMaterial color="#383c42" roughness={0.4} metalness={0.8} />
        </mesh>
        {/* Boom Mount Brackets */}
        <mesh position={[-0.1, 0.58, 0.85]} castShadow>
          <boxGeometry args={[0.62, 0.52, 0.68]} />
          <meshStandardMaterial color="#26292e" roughness={0.5} metalness={0.65} />
        </mesh>

        {/* Operator Cabin (Left Side +X) */}
        <group position={[0.58, 0.56, 0.22]}>
          {/* Cabin Floor & Base */}
          <mesh position={[0, 0.12, 0]} castShadow>
            <boxGeometry args={[0.92, 0.24, 1.48]} />
            <meshStandardMaterial color="#24272c" roughness={0.6} />
          </mesh>
          {/* Operator Seat */}
          <mesh position={[0, 0.42, -0.22]}>
            <boxGeometry args={[0.48, 0.36, 0.46]} />
            <meshStandardMaterial color="#1c1e22" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.74, -0.38]}>
            <boxGeometry args={[0.46, 0.52, 0.14]} />
            <meshStandardMaterial color="#1c1e22" roughness={0.85} />
          </mesh>
          {/* Animated Cabin Joysticks (Visible in FPS!) */}
          <group ref={leftCabinStickRef} position={[0.28, 0.55, 0.08]}>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.02, 0.025, 0.28, 8]} />
              <meshStandardMaterial color="#111315" />
            </mesh>
            <mesh position={[0, 0.29, 0]}>
              <sphereGeometry args={[0.04, 10, 10]} />
              <meshStandardMaterial color="#f5b800" />
            </mesh>
          </group>
          <group ref={rightCabinStickRef} position={[-0.28, 0.55, 0.08]}>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.02, 0.025, 0.28, 8]} />
              <meshStandardMaterial color="#111315" />
            </mesh>
            <mesh position={[0, 0.29, 0]}>
              <sphereGeometry args={[0.04, 10, 10]} />
              <meshStandardMaterial color="#f5b800" />
            </mesh>
          </group>
          {/* Cabin Pillars & Roof */}
          {[
            [-0.42, 0.75, 0.68],
            [0.42, 0.75, 0.68],
            [-0.42, 0.75, -0.68],
            [0.42, 0.75, -0.68],
          ].map((p, i) => (
            <mesh key={i} position={p as [number, number, number]} castShadow>
              <boxGeometry args={[0.07, 1.32, 0.07]} />
              <meshStandardMaterial color="#1e2024" roughness={0.5} metalness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, 1.42, 0]} castShadow>
            <boxGeometry args={[0.96, 0.1, 1.52]} />
            <meshStandardMaterial color="#f5b800" roughness={0.42} />
          </mesh>
          {/* Translucent Glass Windows */}
          <mesh position={[0, 0.78, 0.02]}>
            <boxGeometry args={[0.88, 1.18, 1.38]} />
            <meshStandardMaterial
              color="#7ec8e3"
              transparent
              opacity={0.22}
              depthWrite={false}
              roughness={0.1}
              metalness={0.2}
            />
          </mesh>
          {/* Warning Beacon */}
          <mesh ref={beaconRef} position={[0, 1.54, -0.45]}>
            <cylinderGeometry args={[0.08, 0.1, 0.14, 10]} />
            <meshStandardMaterial color="#ff9e00" emissive="#ff7b00" emissiveIntensity={1.6} />
          </mesh>
        </group>

        {/* Cylinder Anchor A on UpperBody */}
        <object3D ref={boomCylA1} position={[0.12, 0.36, 1.12]} />
        <object3D ref={boomCylA2} position={[-0.32, 0.36, 1.12]} />
      </group>

      {/* 3. Boom Kinematic RigidBody + Visuals */}
      <RigidBody
        ref={boomRbRef}
        type="kinematicPosition"
        collisionGroups={COLLISION_GROUPS.YUMBO_UPPER}
        name="yumbo-boom"
      >
        <CuboidCollider args={[0.18, 0.24, 1.25]} position={[0, 0.85, 1.15]} rotation={[-0.6, 0, 0]} />
        <CuboidCollider args={[0.16, 0.22, 1.2]} position={[0, 0.95, 3.25]} rotation={[0.5, 0, 0]} />
      </RigidBody>

      <group ref={boomVisRef}>
        {/* Boom Lower Segment */}
        <mesh position={[0, 0.78, 1.12]} rotation={[-0.62, 0, 0]} castShadow>
          <boxGeometry args={[0.34, 0.44, 2.65]} />
          <meshStandardMaterial color="#f5b800" roughness={0.42} metalness={0.3} />
        </mesh>
        {/* Boom Elbow Reinforce */}
        <mesh position={[0, 1.48, 2.22]} castShadow>
          <boxGeometry args={[0.38, 0.56, 0.56]} />
          <meshStandardMaterial color="#2b2e33" roughness={0.45} metalness={0.6} />
        </mesh>
        {/* Boom Upper Segment reaching ARM_PIVOT [0, 0.30, 4.35] */}
        <mesh position={[0, 0.92, 3.28]} rotation={[0.49, 0, 0]} castShadow>
          <boxGeometry args={[0.3, 0.38, 2.48]} />
          <meshStandardMaterial color="#f5b800" roughness={0.42} metalness={0.3} />
        </mesh>
        {/* Pivot Pin Visual */}
        <mesh position={[0, 0.3, 4.35]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.12, 0.12, 0.46, 12]} />
          <meshStandardMaterial color="#1a1c20" metalness={0.8} roughness={0.3} />
        </mesh>

        <object3D ref={boomCylB1} position={[0.22, 0.82, 1.75]} />
        <object3D ref={boomCylB2} position={[-0.22, 0.82, 1.75]} />
        <object3D ref={armCylA} position={[0, 1.78, 2.15]} />
      </group>

      {/* 4. Arm Kinematic RigidBody + Visuals */}
      <RigidBody
        ref={armRbRef}
        type="kinematicPosition"
        collisionGroups={COLLISION_GROUPS.YUMBO_UPPER}
        name="yumbo-arm"
      >
        <CuboidCollider args={[0.14, 1.25, 0.18]} position={[0, -1.2, 0]} />
      </RigidBody>

      <group ref={armVisRef}>
        {/* Upper Cylinder Lug */}
        <mesh position={[0, 0.25, -0.02]} castShadow>
          <boxGeometry args={[0.26, 0.72, 0.28]} />
          <meshStandardMaterial color="#f5b800" roughness={0.42} metalness={0.3} />
        </mesh>
        {/* Main Stick Beam reaching BUCKET_PIVOT [0, -2.50, 0] */}
        <mesh position={[0, -1.25, 0]} castShadow>
          <boxGeometry args={[0.24, 2.55, 0.3]} />
          <meshStandardMaterial color="#f5b800" roughness={0.42} metalness={0.3} />
        </mesh>
        {/* Bucket Pivot Pin */}
        <mesh position={[0, -2.5, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 0.42, 12]} />
          <meshStandardMaterial color="#1a1c20" metalness={0.8} roughness={0.3} />
        </mesh>

        <object3D ref={armCylB} position={[0, 0.52, -0.08]} />
        <object3D ref={bucketCylA} position={[0, -0.45, 0.24]} />
      </group>

      {/* 5. Bucket Concave Kinematic RigidBody + Visuals */}
      <RigidBody
        ref={bucketRbRef}
        type="kinematicPosition"
        collisionGroups={COLLISION_GROUPS.YUMBO_UPPER}
        name="yumbo-bucket"
      >
        {/* 5-wall concave scoop colliders */}
        <CuboidCollider args={[0.42, 0.05, 0.44]} position={[0, -0.8, -0.12]} friction={0.8} />
        <CuboidCollider args={[0.42, 0.24, 0.05]} position={[0, -0.56, 0.32]} friction={0.8} />
        <CuboidCollider
          args={[0.42, 0.22, 0.05]}
          position={[0, -0.22, 0.22]}
          rotation={[-0.4, 0, 0]}
          friction={0.8}
        />
        <CuboidCollider args={[0.04, 0.38, 0.44]} position={[0.42, -0.48, -0.1]} friction={0.7} />
        <CuboidCollider args={[0.04, 0.38, 0.44]} position={[-0.42, -0.48, -0.1]} friction={0.7} />
      </RigidBody>

      <group ref={bucketVisRef}>
        {/* Bucket Bottom Floor */}
        <mesh position={[0, -0.8, -0.12]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.08, 0.9]} />
          <meshStandardMaterial color="#2a2d32" roughness={0.55} metalness={0.65} />
        </mesh>
        {/* Bucket Back Lower Wall */}
        <mesh position={[0, -0.56, 0.32]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.5, 0.09]} />
          <meshStandardMaterial color="#2a2d32" roughness={0.55} metalness={0.65} />
        </mesh>
        {/* Bucket Back Upper Wall */}
        <mesh position={[0, -0.2, 0.22]} rotation={[-0.42, 0, 0]} castShadow>
          <boxGeometry args={[0.88, 0.46, 0.09]} />
          <meshStandardMaterial color="#2a2d32" roughness={0.55} metalness={0.65} />
        </mesh>
        {/* Bucket Side Cheeks */}
        <mesh position={[0.42, -0.48, -0.1]} castShadow>
          <boxGeometry args={[0.07, 0.74, 0.88]} />
          <meshStandardMaterial color="#34383e" roughness={0.5} metalness={0.65} />
        </mesh>
        <mesh position={[-0.42, -0.48, -0.1]} castShadow>
          <boxGeometry args={[0.07, 0.74, 0.88]} />
          <meshStandardMaterial color="#34383e" roughness={0.5} metalness={0.65} />
        </mesh>
        {/* Cutting Edge & 4 Steel Digging Teeth */}
        <mesh position={[0, -0.8, -0.56]} castShadow>
          <boxGeometry args={[0.88, 0.09, 0.1]} />
          <meshStandardMaterial color="#f5b800" roughness={0.4} metalness={0.4} />
        </mesh>
        {[-0.3, -0.1, 0.1, 0.3].map((tx, idx) => (
          <mesh key={idx} position={[tx, -0.81, -0.66]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.045, 0.18, 4]} />
            <meshStandardMaterial color="#adb5bd" roughness={0.3} metalness={0.85} />
          </mesh>
        ))}

        <object3D ref={bucketCylB} position={[0, -0.1, 0.24]} />
      </group>

      {/* 6. World-space Hydraulic Cylinders */}
      <HydraulicCylinder ref={boomCylRef1} tubeLength={1.35} rodLength={1.25} />
      <HydraulicCylinder ref={boomCylRef2} tubeLength={1.35} rodLength={1.25} />
      <HydraulicCylinder ref={armCylRef} tubeLength={1.45} rodLength={1.4} tubeRadius={0.07} />
      <HydraulicCylinder ref={bucketCylRef} tubeLength={1.25} rodLength={1.15} tubeRadius={0.055} rodRadius={0.035} />

      {/* 7. Bucket Tip Ground Projection Guide Ring */}
      <group ref={projectionGroupRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.35, 0.45, 24]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.12, 16]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
        <mesh ref={projectionLineRef}>
          <cylinderGeometry args={[0.012, 0.012, 1, 6]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.35} />
        </mesh>
      </group>
    </group>
  );
}
