import { type ComponentRef, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Grid, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { getYumboModel, type YumboModelDefinition } from '../../config/yumboModels';
import { useModelViewerStore, type ViewerBgTheme, type ViewerCameraPreset } from '../../stores/useModelViewerStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { clamp } from '../../input/inputMapper';
import { computeYumboFK, type YumboAngles, type YumboFKResult } from '../../utils/kinematics';
import { computeDemoStickInputs } from '../../utils/operatorIK';
import { getCrawlerTrackTexture, getRubberTrackTexture } from '../../utils/proceduralTextures';
import { type HydraulicCylinderHandle } from '../yumbo/HydraulicCylinder';
import { OperatorModel, type OperatorModelHandle } from '../yumbo/OperatorModel';
import { YUMBO_MODEL_REGISTRY } from '../yumbo/models/registry';
import type { YumboModelRefs } from '../yumbo/models/types';

const BG_COLORS: Record<ViewerBgTheme, string> = {
  dark: '#161b24',
  light: '#e2e8f0',
  sky: '#b7d8f0',
};

const ZERO_POS = new THREE.Vector3(0, 0, 0);
const IDENTITY_QUAT = new THREE.Quaternion();
const _demoAngles: YumboAngles = { swing: 0, boom: 0, arm: 0, bucket: 0 };
const _cabinEyeWorld = new THREE.Vector3();

function getPresetCameraPose(
  preset: ViewerCameraPreset,
  model: YumboModelDefinition
): { pos: [number, number, number]; target: [number, number, number] } {
  const s = model.viewerScale;
  switch (preset) {
    case 'front':
      return { pos: [0, 1.55 * s, 5.1 * s], target: [0, 0.85 * s, 0.6 * s] };
    case 'side':
      return { pos: [5.2 * s, 1.45 * s, 0.85 * s], target: [0, 0.85 * s, 0.85 * s] };
    case 'rear':
      return { pos: [0, 1.6 * s, -4.4 * s], target: [0, 0.78 * s, 0.3 * s] };
    case 'top':
      return { pos: [0, 6.2 * s, 0.95 * s], target: [0, 0.6 * s, 0.95 * s] };
    case 'seat':
      return model.viewerSeatCam;
    case 'operator': {
      const [seatX, seatY, seatZ] = model.seat.seatPos;
      const upperY = model.pivots.UPPER_BODY_PIVOT[1];
      if (model.viewerScale <= 0.7) {
        return {
          pos: [seatX + 1.35, upperY + seatY + 0.68, seatZ + 0.95],
          target: [seatX, upperY + seatY + 0.34, seatZ + 0.22],
        };
      }
      return {
        pos: [seatX + 1.38, upperY + seatY + 0.72, seatZ + 0.68],
        target: [seatX, upperY + seatY + 0.40, seatZ + 0.16],
      };
    }
    case 'iso':
    default:
      return { pos: [3.5 * s, 2.25 * s, 3.9 * s], target: [0, 0.8 * s, 0.85 * s] };
  }
}

export function ModelViewerScene() {
  const selectedModelId = useSettingsStore((s) => s.selectedModelId);
  const selectedOperatorId = useSettingsStore((s) => s.selectedOperatorId);
  const model = useMemo(() => getYumboModel(selectedModelId), [selectedModelId]);
  const ModelComp = YUMBO_MODEL_REGISTRY[model.id];
  const shadowExtent = Math.max(6, model.viewerScale * 3.2);
  const lightScale = Math.max(1, model.viewerScale / 2.2);

  const autoRotate = useModelViewerStore((s) => s.autoRotate);
  const showGrid = useModelViewerStore((s) => s.showGrid);
  const showPivots = useModelViewerStore((s) => s.showPivots);
  const wireframe = useModelViewerStore((s) => s.wireframe);
  const bgTheme = useModelViewerStore((s) => s.bgTheme);
  const cameraPresetRequest = useModelViewerStore((s) => s.cameraPresetRequest);

  const { camera } = useThree();
  const orbitRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const modelRootRef = useRef<THREE.Group>(null);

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
  const prevAnglesRef = useRef<YumboAngles | null>(null);

  const guideLinkRef = useRef<THREE.Group>(null);
  const powerLinkRef = useRef<THREE.Group>(null);
  const jointPinRef = useRef<THREE.Group>(null);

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

  // Pivot debug markers
  const upperPivotMarkerRef = useRef<THREE.Group>(null);
  const boomPivotMarkerRef = useRef<THREE.Group>(null);
  const armPivotMarkerRef = useRef<THREE.Group>(null);
  const bucketPivotMarkerRef = useRef<THREE.Group>(null);
  const tipMarkerRef = useRef<THREE.Group>(null);
  const eyeMarkerRef = useRef<THREE.Group>(null);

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

  // Sync camera preset or initial framing on model change
  useEffect(() => {
    const preset = cameraPresetRequest?.preset ?? 'iso';
    const { pos, target } = getPresetCameraPose(preset, model);
    camera.position.set(...pos);
    if (orbitRef.current) {
      orbitRef.current.target.set(...target);
      orbitRef.current.update();
    } else {
      camera.lookAt(...target);
    }
  }, [cameraPresetRequest, model, camera]);

  // Toggle wireframe across all meshes in the model root, always restoring on cleanup
  useEffect(() => {
    const root = modelRootRef.current;
    if (!root) return;
    const touched: THREE.Material[] = [];

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mat = (obj as THREE.Mesh).material;
        const list = Array.isArray(mat) ? mat : [mat];
        for (const m of list) {
          if (m && 'wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe = wireframe;
            touched.push(m);
          }
        }
      }
    });

    return () => {
      for (const m of touched) {
        if ('wireframe' in m) {
          (m as THREE.MeshStandardMaterial).wireframe = false;
        }
      }
    };
  }, [wireframe, model.id, selectedOperatorId]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const viewer = useModelViewerStore.getState();

    let activeAngles: YumboAngles;
    if (viewer.autoDemo) {
      const t = state.clock.elapsedTime;
      _demoAngles.swing = Math.sin(t * 0.5) * 0.75;
      _demoAngles.boom = model.joints.boom.init + Math.sin(t * 0.85) * 0.25;
      _demoAngles.arm = model.joints.arm.init + Math.cos(t * 0.72) * 0.38;
      _demoAngles.bucket = model.joints.bucket.init + Math.sin(t * 1.1) * 0.55;
      activeAngles = _demoAngles;
    } else {
      activeAngles = viewer.angles;
    }

    computeYumboFK(ZERO_POS, IDENTITY_QUAT, activeAngles, fkOut, model.pivots);

    // Compute synchronized lever targets & animate before UpperBody updateMatrixWorld
    const t = state.clock.elapsedTime;
    let targetLx = 0;
    let targetLy = 0;
    let targetRx = 0;
    let targetRy = 0;
    let targetLt = 0;
    let targetRt = 0;
    let driveMode = false;

    if (viewer.leverTestMode === 'drive') {
      driveMode = true;
      const travelWave = Math.sin(t * 2.2) * 0.85;
      targetLt = travelWave;
      targetRt = travelWave;
    } else if (viewer.leverTestMode === 'work_dig') {
      targetLy = Math.sin(t * 2.4) * 0.85;
      targetRy = Math.cos(t * 2.4) * 0.85;
      targetRx = Math.sin(t * 2.4) * 0.75;
    } else if (viewer.leverTestMode === 'work_swing') {
      targetLx = Math.sin(t * 2.0) * 0.9;
    } else if (viewer.autoDemo) {
      const demo = computeDemoStickInputs(t);
      targetLx = demo.left.x;
      targetLy = demo.left.y;
      targetRx = demo.right.x;
      targetRy = demo.right.y;
    } else if (viewer.trackSpin) {
      driveMode = true;
      targetLt = 0.75;
      targetRt = 0.75;
    } else if (prevAnglesRef.current && dt > 0.0001) {
      const prev = prevAnglesRef.current;
      const dSwing = (activeAngles.swing - prev.swing) / dt;
      const dBoom = (activeAngles.boom - prev.boom) / dt;
      const dArm = (activeAngles.arm - prev.arm) / dt;
      const dBucket = (activeAngles.bucket - prev.bucket) / dt;
      targetLx = clamp(dSwing * 0.45, -1, 1);
      targetLy = clamp(-dArm * 0.45, -1, 1);
      targetRx = clamp(-dBucket * 0.45, -1, 1);
      targetRy = clamp(dBoom * 0.45, -1, 1);
    }

    if (!prevAnglesRef.current) {
      prevAnglesRef.current = { ...activeAngles };
    } else {
      prevAnglesRef.current.swing = activeAngles.swing;
      prevAnglesRef.current.boom = activeAngles.boom;
      prevAnglesRef.current.arm = activeAngles.arm;
      prevAnglesRef.current.bucket = activeAngles.bucket;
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
        headYawTarget: clamp(lever.lx * 0.3, -0.35, 0.35),
        visible: true,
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
      ModelComp.updateLinkage(activeAngles.bucket, model.pivots.BUCKET_PIVOT, modelRefs.linkage);
      armVisRef.current.updateMatrixWorld(true);
    }
    if (bucketVisRef.current) {
      bucketVisRef.current.position.copy(fkOut.bucketPos);
      bucketVisRef.current.quaternion.copy(fkOut.bucketQuat);
      bucketVisRef.current.updateMatrixWorld(true);
    }

    boomCylRef1.current?.sync(boomCylA1.current, boomCylB1.current);
    if (ModelComp.hasDualBoomCylinders) {
      boomCylRef2.current?.sync(boomCylA2.current, boomCylB2.current);
    }
    armCylRef.current?.sync(armCylA.current, armCylB.current);
    bucketCylRef.current?.sync(bucketCylA.current, bucketCylB.current);

    if (viewer.trackSpin || viewer.autoDemo || viewer.leverTestMode === 'drive') {
      const speedScale =
        viewer.leverTestMode === 'drive' ? Math.sin(t * 2.2) * 0.85 : 0.6;
      const scrollStep = model.drive.maxLinearSpeed * dt * model.drive.trackTexScrollScale * speedScale;
      leftTrackTex.offset.y -= scrollStep;
      rightTrackTex.offset.y -= scrollStep;
    }

    if (viewer.showPivots) {
      upperPivotMarkerRef.current?.position.copy(fkOut.upperBodyPos);
      boomPivotMarkerRef.current?.position.copy(fkOut.boomPos);
      armPivotMarkerRef.current?.position.copy(fkOut.armPos);
      bucketPivotMarkerRef.current?.position.copy(fkOut.bucketPos);
      tipMarkerRef.current?.position.copy(fkOut.bucketTipPos);
      _cabinEyeWorld
        .set(...model.pivots.CABIN_EYE_LOCAL)
        .applyQuaternion(fkOut.upperBodyQuat)
        .add(fkOut.upperBodyPos);
      eyeMarkerRef.current?.position.copy(_cabinEyeWorld);
    }
  });

  const bgColor = BG_COLORS[bgTheme];

  return (
    <group>
      <color attach="background" args={[bgColor]} />

      {/* Studio IBL Environment */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#f0f9ff"
          scale={[22, 12, 1]}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="circle"
          intensity={2.8}
          color="#fffbeb"
          scale={6}
          position={[10, 8, 10]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.3}
          color="#cbd5e1"
          scale={[10, 6, 1]}
          position={[-10, 4, -8]}
          target={[0, 1, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.6}
          color="#94a3b8"
          scale={[24, 24, 1]}
          position={[0, -5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Studio Key, Rim & Fill Lights */}
      <ambientLight intensity={0.45} />
      <hemisphereLight args={['#f0f9ff', '#475569', 0.55]} />
      <directionalLight
        position={[7 * lightScale, 11 * lightScale, 8 * lightScale]}
        intensity={1.7}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-camera-near={1}
        shadow-camera-far={Math.max(30, model.viewerScale * 14)}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6 * lightScale, 5 * lightScale, -6 * lightScale]} intensity={0.65} color="#bfdbfe" />

      {/* Studio Turntable Shadow Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
        <circleGeometry args={[Math.max(12, model.viewerScale * 5.2), 48]} />
        <meshStandardMaterial
          color={bgTheme === 'light' ? '#cbd5e1' : bgTheme === 'sky' ? '#94a3b8' : '#1f2733'}
          roughness={0.85}
          metalness={0.05}
        />
      </mesh>

      {/* Metric Reference Grid & Origin Axes */}
      {showGrid && (
        <group>
          <Grid
            position={[0, 0.001, 0]}
            args={[24, 24]}
            cellSize={0.5}
            cellThickness={0.6}
            cellColor={bgTheme === 'light' ? '#94a3b8' : '#334155'}
            sectionSize={1}
            sectionThickness={1.1}
            sectionColor={bgTheme === 'light' ? '#475569' : '#64748b'}
            fadeDistance={Math.max(24, model.viewerScale * 12)}
            fadeStrength={1.2}
            infiniteGrid
          />
          <axesHelper args={[0.8]} position={[0, 0.005, 0]} />
        </group>
      )}

      {/* Free OrbitControls */}
      <OrbitControls
        ref={orbitRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={0.65}
        maxDistance={Math.max(24, model.viewerScale * 10)}
        maxPolarAngle={Math.PI * 0.495}
        autoRotate={autoRotate}
        autoRotateSpeed={1.2}
      />

      {/* Pure Visual Excavator Assembly (Physics-Free) */}
      <group ref={modelRootRef}>
        <ModelComp.UndercarriageVisuals leftTrackTex={leftTrackTex} rightTrackTex={rightTrackTex} />

        <group ref={upperBodyVisRef}>
          <ModelComp.UpperBodyVisuals refs={modelRefs} />
          <OperatorModel ref={operatorRef} operatorId={selectedOperatorId} seat={model.seat} />
        </group>

        <group ref={boomVisRef}>
          <ModelComp.BoomVisuals refs={modelRefs} />
        </group>

        <group ref={armVisRef}>
          <ModelComp.ArmVisuals refs={modelRefs} />
        </group>

        <group ref={bucketVisRef}>
          <ModelComp.BucketVisuals />
        </group>

        <ModelComp.Cylinders
          boomCylRef1={boomCylRef1}
          boomCylRef2={boomCylRef2}
          armCylRef={armCylRef}
          bucketCylRef={bucketCylRef}
        />
      </group>

      {/* Live Pivot Debug Gizmos */}
      {showPivots && (
        <group>
          {[
            { ref: upperPivotMarkerRef, color: '#38bdf8' },
            { ref: boomPivotMarkerRef, color: '#f59e0b' },
            { ref: armPivotMarkerRef, color: '#10b981' },
            { ref: bucketPivotMarkerRef, color: '#ec4899' },
            { ref: tipMarkerRef, color: '#ef4444' },
            { ref: eyeMarkerRef, color: '#a855f7' },
          ].map((item, idx) => (
            <group key={idx} ref={item.ref}>
              <mesh>
                <sphereGeometry args={[0.055, 12, 12]} />
                <meshBasicMaterial color={item.color} />
              </mesh>
              <axesHelper args={[0.25]} />
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
