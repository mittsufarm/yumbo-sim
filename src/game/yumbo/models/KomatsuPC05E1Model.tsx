import { useEffect, useMemo } from 'react';
import { CuboidCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { solveFourBarLinkage2D } from '../../../utils/kinematics';
import {
  getDiamondPlateTexture,
  getHondaBatteryTexture,
  getKomatsuBoomDecalTexture,
  getPaintRoughnessTexture,
  getPc01e2MonitorTexture,
  getPc01e2RearDecalTexture,
  getPc05e1SidePanelTexture,
} from '../../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from '../HydraulicCylinder';
import { createSideProfileGeometry, type LinkageRefs, type YumboModelRefs } from './types';

// True 1:1 scale Komatsu PC05E-1 4-bar bucket linkage constants
const PC05E1_LINK_G_Y = -0.65;
const PC05E1_LINK_G_Z = 0.03;
const PC05E1_BUCKET_EAR_Y = 0.052;
const PC05E1_BUCKET_EAR_Z = 0.105;
const PC05E1_LINK_LEN = 0.155;

export function updatePC05E1Linkage(
  bucketAngle: number,
  bucketPivot: readonly [number, number, number],
  linkage?: LinkageRefs
): void {
  if (!linkage) return;
  const guideLink = linkage.guideLinkRef.current;
  const powerLink = linkage.powerLinkRef.current;
  const jointPin = linkage.jointPinRef.current;
  if (!guideLink || !powerLink || !jointPin) return;

  const cosT = Math.cos(bucketAngle);
  const sinT = Math.sin(bucketAngle);
  const eY = bucketPivot[1] + (PC05E1_BUCKET_EAR_Y * cosT - PC05E1_BUCKET_EAR_Z * sinT);
  const eZ = bucketPivot[2] + (PC05E1_BUCKET_EAR_Y * sinT + PC05E1_BUCKET_EAR_Z * cosT);

  const j = solveFourBarLinkage2D(
    PC05E1_LINK_G_Y,
    PC05E1_LINK_G_Z,
    eY,
    eZ,
    PC05E1_LINK_LEN,
    PC05E1_LINK_LEN,
    true
  );

  guideLink.rotation.x = Math.atan2(-(j.y - PC05E1_LINK_G_Y), j.z - PC05E1_LINK_G_Z);
  powerLink.position.set(0, j.y, j.z);
  powerLink.rotation.x = Math.atan2(-(eY - j.y), eZ - j.z);
  jointPin.position.set(0, j.y, j.z);
}

const KOMATSU_YELLOW = '#f2b705';
const KOMATSU_DARK = '#232830';
const KOMATSU_NAVY_TRIM = '#1b2430';
const KOMATSU_ELECTRIC_BLUE = '#0095d9';
const RUBBER_BLACK = '#181b1f';
const STEEL_DARK = '#2c3138';
const STEEL_MACHINED = '#9aa3ad';

function usePC05E1Materials() {
  const mats = useMemo(() => {
    const paintRoughnessTex = getPaintRoughnessTexture();
    const diamondPlateTex = getDiamondPlateTexture();
    const boomDecalTex = getKomatsuBoomDecalTexture();
    const sidePanelTex = getPc05e1SidePanelTexture();
    const rearDecalTex = getPc01e2RearDecalTexture();
    const monitorTex = getPc01e2MonitorTexture();
    const batteryTex = getHondaBatteryTexture();

    return {
      yellowPaint: new THREE.MeshStandardMaterial({
        color: KOMATSU_YELLOW,
        roughness: 0.34,
        metalness: 0.22,
        roughnessMap: paintRoughnessTex,
      }),
      darkFrame: new THREE.MeshStandardMaterial({
        color: KOMATSU_DARK,
        roughness: 0.48,
        metalness: 0.62,
      }),
      navyTrim: new THREE.MeshStandardMaterial({
        color: KOMATSU_NAVY_TRIM,
        roughness: 0.52,
        metalness: 0.45,
      }),
      electricBlue: new THREE.MeshStandardMaterial({
        color: KOMATSU_ELECTRIC_BLUE,
        roughness: 0.35,
        metalness: 0.3,
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: RUBBER_BLACK,
        roughness: 0.88,
        metalness: 0.05,
      }),
      seatVinyl: new THREE.MeshStandardMaterial({
        color: '#17191d',
        roughness: 0.78,
        metalness: 0.06,
      }),
      bucketSteel: new THREE.MeshStandardMaterial({
        color: STEEL_DARK,
        roughness: 0.46,
        metalness: 0.66,
      }),
      machinedSteel: new THREE.MeshStandardMaterial({
        color: STEEL_MACHINED,
        roughness: 0.26,
        metalness: 0.88,
      }),
      diamondPlate: new THREE.MeshStandardMaterial({
        map: diamondPlateTex,
        roughness: 0.6,
        metalness: 0.55,
      }),
      boomDecal: new THREE.MeshStandardMaterial({
        map: boomDecalTex,
        roughness: 0.36,
        metalness: 0.18,
      }),
      sideDecal: new THREE.MeshStandardMaterial({
        map: sidePanelTex,
        roughness: 0.36,
        metalness: 0.18,
      }),
      rearDecal: new THREE.MeshStandardMaterial({
        map: rearDecalTex,
        roughness: 0.36,
        metalness: 0.18,
      }),
      monitorScreen: new THREE.MeshStandardMaterial({
        map: monitorTex,
        emissive: '#38bdf8',
        emissiveMap: monitorTex,
        emissiveIntensity: 0.75,
        roughness: 0.2,
        metalness: 0.1,
      }),
      batteryPack: new THREE.MeshStandardMaterial({
        map: batteryTex,
        roughness: 0.4,
        metalness: 0.15,
      }),
      safetyRed: new THREE.MeshStandardMaterial({
        color: '#dc2626',
        roughness: 0.35,
        metalness: 0.15,
      }),
      workLightLens: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#fef3c7',
        emissiveIntensity: 1.15,
        roughness: 0.15,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  return mats;
}

export function PC05E1UndercarriageColliders() {
  return (
    <>
      <CuboidCollider args={[0.08, 0.135, 0.54]} position={[0.270, 0.135, 0]} friction={1.1} />
      <CuboidCollider args={[0.08, 0.135, 0.54]} position={[-0.270, 0.135, 0]} friction={1.1} />
      <CuboidCollider args={[0.22, 0.10, 0.36]} position={[0, 0.20, 0]} />
      <CuboidCollider args={[0.345, 0.09, 0.045]} position={[0, 0.105, 0.69]} />
    </>
  );
}

export function PC05E1UndercarriageVisuals({
  leftTrackTex,
  rightTrackTex,
}: {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
}) {
  const mats = usePC05E1Materials();

  const { bladeMoldboardGeo, rubberTrackSideGeo } = useMemo(() => {
    // 690mm x 170mm Front Dozer Blade curved moldboard
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.028, -0.082);
    bladeShape.quadraticCurveTo(-0.040, 0.0, 0.016, 0.088);
    bladeShape.lineTo(0.040, 0.088);
    bladeShape.quadraticCurveTo(-0.012, 0.0, 0.054, -0.082);
    bladeShape.closePath();
    const bladeGeo = createSideProfileGeometry(bladeShape, 0.68, 0.005, 1);

    // True 1:1 1,085mm length x 150mm shoe width rubber crawler track (540mm track gauge)
    const frameShape = new THREE.Shape();
    const halfLen = 0.4125;
    const rad = 0.130;
    frameShape.moveTo(-halfLen, -rad);
    frameShape.lineTo(halfLen, -rad);
    frameShape.absarc(halfLen, 0, rad, -Math.PI / 2, Math.PI / 2, false);
    frameShape.lineTo(-halfLen, rad);
    frameShape.absarc(-halfLen, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
    const trackGeo = createSideProfileGeometry(frameShape, 0.14, 0.005, 2);

    return { bladeMoldboardGeo: bladeGeo, rubberTrackSideGeo: trackGeo };
  }, []);

  useEffect(() => {
    return () => {
      bladeMoldboardGeo.dispose();
      rubberTrackSideGeo.dispose();
    };
  }, [bladeMoldboardGeo, rubberTrackSideGeo]);

  return (
    <group>
      {/* Left & Right 150mm Rubber Crawler Tracks (690mm outer width, 540mm gauge) */}
      {[
        { x: 0.270, tex: leftTrackTex },
        { x: -0.270, tex: rightTrackTex },
      ].map((track, idx) => (
        <group key={idx} position={[track.x, 0.135, 0]}>
          <mesh geometry={rubberTrackSideGeo} castShadow receiveShadow>
            <meshStandardMaterial map={track.tex} roughness={0.86} metalness={0.06} />
          </mesh>
          <mesh position={[0, 0, 0.4125]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.132, 0.132, 0.148, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0, -0.4125]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.132, 0.132, 0.148, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.012, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.155, 0.095, 0.74]} />
          </mesh>
          <mesh position={[0, 0, 0.4125]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.082, 0.082, 0.156, 14]} />
          </mesh>
          <mesh position={[0, 0, 0.4125]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.038, 0.038, 0.164, 10]} />
          </mesh>
          <mesh position={[0, 0, -0.4125]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.09, 0.09, 0.158, 14]} />
          </mesh>
          <mesh position={[0, 0, -0.4125]} rotation={[0, 0, Math.PI / 2]} material={mats.navyTrim}>
            <cylinderGeometry args={[0.052, 0.052, 0.168, 10]} />
          </mesh>
          {[-0.21, 0, 0.21].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, -0.08, rz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.036, 0.036, 0.154, 10]} />
            </mesh>
          ))}
          <mesh position={[0, 0.08, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.03, 0.03, 0.152, 10]} />
          </mesh>
        </group>
      ))}

      {/* Carbody H-Frame & Slewing Ring */}
      <mesh position={[0, 0.19, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.50, 0.10, 0.60]} />
      </mesh>
      <mesh position={[0, 0.255, 0]} material={mats.navyTrim} castShadow>
        <cylinderGeometry args={[0.22, 0.23, 0.085, 24]} />
      </mesh>
      <mesh position={[0, 0.30, 0]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.195, 0.195, 0.014, 24]} />
      </mesh>

      {/* Front 690mm x 170mm Dozer Blade */}
      <group position={[0, 0.105, 0.69]}>
        <mesh geometry={bladeMoldboardGeo} material={mats.yellowPaint} castShadow receiveShadow />
        <mesh position={[0, -0.084, 0.04]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.69, 0.022, 0.032]} />
        </mesh>
        <mesh position={[0, -0.01, -0.028]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.62, 0.044, 0.038]} />
        </mesh>
        {[-0.19, 0.19].map((ax, idx) => (
          <group key={idx}>
            <mesh position={[ax, -0.01, -0.19]} rotation={[0.14, 0, 0]} material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.045, 0.048, 0.36]} />
            </mesh>
            <mesh position={[ax, -0.01, -0.02]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.015, 0.015, 0.07, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.05, -0.12]} rotation={[1.25, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.19, 10]} />
        </mesh>
        <mesh position={[0, 0.03, -0.045]} rotation={[1.25, 0, 0]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.012, 0.012, 0.13, 10]} />
        </mesh>
      </group>
    </group>
  );
}

export function PC05E1UpperBodyColliders() {
  return (
    <>
      <CuboidCollider args={[0.31, 0.21, 0.56]} position={[0, 0.23, -0.05]} />
      <CuboidCollider args={[0.22, 0.20, 0.18]} position={[0, 0.42, -0.22]} />
    </>
  );
}

export function PC05E1UpperBodyVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC05E1Materials();

  const { midshipBodyGeo, rearHoodGeo, hoseArchGeo } = useMemo(() => {
    // True 1:1 PC05E-1 open walk-through midship body (624mm width inside 690mm tracks)
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-0.58, 0.04);
    bodyShape.lineTo(0.49, 0.04);
    bodyShape.lineTo(0.52, 0.075);
    bodyShape.lineTo(0.06, 0.075);
    bodyShape.lineTo(0.02, 0.32);
    bodyShape.quadraticCurveTo(-0.20, 0.42, -0.46, 0.39);
    bodyShape.quadraticCurveTo(-0.60, 0.35, -0.61, 0.18);
    bodyShape.closePath();
    const bodyGeo = createSideProfileGeometry(bodyShape, 0.58, 0.022, 3);

    // Top beveled battery hood cover (houses dual Honda Mobile Power Pack e:)
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-0.54, 0.36);
    hoodShape.quadraticCurveTo(-0.32, 0.45, -0.08, 0.40);
    hoodShape.lineTo(-0.07, 0.35);
    hoodShape.closePath();
    const hoodGeo = createSideProfileGeometry(hoodShape, 0.46, 0.016, 2);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, 0.23, 0.33),
      new THREE.Vector3(0.07, 0.34, 0.45),
      new THREE.Vector3(0.06, 0.32, 0.58),
    ]);
    const hoseGeo = new THREE.TubeGeometry(hoseCurve, 12, 0.014, 8, false);

    return {
      midshipBodyGeo: bodyGeo,
      rearHoodGeo: hoodGeo,
      hoseArchGeo: hoseGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      midshipBodyGeo.dispose();
      rearHoodGeo.dispose();
      hoseArchGeo.dispose();
    };
  }, [midshipBodyGeo, rearHoodGeo, hoseArchGeo]);

  return (
    <group>
      {/* Lower Turntable Skirt & Rounded Counterweight Bumper */}
      <mesh position={[0, 0.03, -0.06]} material={mats.navyTrim} castShadow receiveShadow>
        <boxGeometry args={[0.64, 0.07, 1.08]} />
      </mesh>
      <mesh position={[0, 0.06, -0.60]} rotation={[0, 0, Math.PI / 2]} material={mats.navyTrim} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.64, 16]} />
      </mesh>

      {/* Wide Walk-Through Flat Anti-Slip Diamond-Plate Floor (top y = 0.091 local = 0.391m world) */}
      <mesh position={[0, 0.08, 0.29]} material={mats.diamondPlate} receiveShadow castShadow>
        <boxGeometry args={[0.62, 0.022, 0.46]} />
      </mesh>

      {/* Sculpted Yellow Midship Main Cowling */}
      <mesh geometry={midshipBodyGeo} material={mats.yellowPaint} castShadow receiveShadow />

      {/* Left & Right "PC05E-1" Side Decals */}
      <mesh position={[0.315, 0.25, -0.28]} rotation={[0, Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[0.56, 0.22]} />
      </mesh>
      <mesh position={[-0.315, 0.25, -0.28]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[0.56, 0.22]} />
      </mesh>

      {/* Rear KOMATSU Decal + Cooling Louver Vents */}
      <mesh position={[0, 0.26, -0.625]} rotation={[0, Math.PI, 0]} material={mats.rearDecal}>
        <planeGeometry args={[0.46, 0.12]} />
      </mesh>
      {[-0.17, 0.17].map((vx, idx) => (
        <group key={idx} position={[vx, 0.13, -0.61]}>
          {[0, 0.026, 0.052].map((vy, row) => (
            <mesh key={row} position={[0, vy, 0]} material={mats.navyTrim}>
              <boxGeometry args={[0.12, 0.013, 0.012]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Dual Honda Mobile Power Pack e: Batteries Side-by-Side (Rear Midship Bay) */}
      <mesh geometry={rearHoodGeo} material={mats.yellowPaint} castShadow />
      <mesh position={[0, 0.365, -0.34]} material={mats.rubber}>
        <boxGeometry args={[0.48, 0.018, 0.42]} />
      </mesh>
      {[-0.12, 0.12].map((bx, idx) => (
        <mesh key={idx} position={[bx, 0.408, -0.36]} material={mats.batteryPack} castShadow>
          <boxGeometry args={[0.20, 0.085, 0.20]} />
        </mesh>
      ))}
      {[-0.14, 0.14].map((hx, idx) => (
        <mesh key={idx} position={[hx, 0.38, -0.54]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.01, 0.01, 0.045, 8]} />
        </mesh>
      ))}

      {/* Standard Auxiliary Hydraulic Hand-Tool Quick-Couplers (Right Flank) */}
      <group position={[-0.32, 0.16, 0.08]}>
        <mesh material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.045, 0.065, 0.12]} />
        </mesh>
        {[-0.028, 0.028].map((qz, idx) => (
          <group key={idx} position={[-0.026, 0, qz]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.013, 0.013, 0.032, 10]} />
            </mesh>
            <mesh
              position={[-0.018, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
              material={idx === 0 ? mats.electricBlue : mats.safetyRed}
            >
              <cylinderGeometry args={[0.01, 0.01, 0.012, 10]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* High-Back Operator Seat + Compact Armrest Control Pods (fits cleanly inside 690mm width) */}
      <group position={[0, 0.40, -0.18]}>
        <mesh position={[0, 0.035, 0.02]} material={mats.seatVinyl} castShadow>
          <boxGeometry args={[0.38, 0.07, 0.34]} />
        </mesh>
        <mesh position={[0, 0.22, -0.14]} rotation={[-0.12, 0, 0]} material={mats.seatVinyl} castShadow>
          <boxGeometry args={[0.36, 0.34, 0.07]} />
        </mesh>
        <mesh position={[0, -0.015, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.20, 0.05, 0.24]} />
        </mesh>

        {/* Left & Right Control Armrest Pods + Animated Work Joysticks */}
        <group position={[0.255, 0.05, 0.08]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.09, 0.08, 0.26]} />
          </mesh>
          <group ref={refs.leftCabinStickRef} position={[0, 0.06, 0.12]}>
            <mesh position={[0, 0.02, 0]} material={mats.rubber}>
              <cylinderGeometry args={[0.019, 0.026, 0.04, 10]} />
            </mesh>
            <mesh position={[0, 0.10, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.0095, 0.011, 0.16, 8]} />
            </mesh>
            <mesh position={[0, 0.23, 0]} material={mats.seatVinyl} castShadow>
              <cylinderGeometry args={[0.021, 0.018, 0.075, 10]} />
            </mesh>
            <object3D ref={refs.leftWorkGripRef} position={[0, 0.25, 0]} />
          </group>
          <mesh position={[0.035, 0.03, 0.14]} rotation={[0.4, 0, 0]} material={mats.safetyRed}>
            <boxGeometry args={[0.022, 0.022, 0.15]} />
          </mesh>
        </group>

        <group position={[-0.255, 0.05, 0.08]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.09, 0.08, 0.26]} />
          </mesh>
          <group ref={refs.rightCabinStickRef} position={[0, 0.06, 0.12]}>
            <mesh position={[0, 0.02, 0]} material={mats.rubber}>
              <cylinderGeometry args={[0.019, 0.026, 0.04, 10]} />
            </mesh>
            <mesh position={[0, 0.10, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.0095, 0.011, 0.16, 8]} />
            </mesh>
            <mesh position={[0, 0.23, 0]} material={mats.seatVinyl} castShadow>
              <cylinderGeometry args={[0.021, 0.018, 0.075, 10]} />
            </mesh>
            <object3D ref={refs.rightWorkGripRef} position={[0, 0.25, 0]} />
          </group>
        </group>
      </group>

      {/* Slim Front Travel Pedestal + Twin Travel Levers + Right-Front Electric LCD Monitor */}
      <group position={[0, 0.09, 0.37]}>
        <mesh position={[0, 0.17, 0]} rotation={[-0.14, 0, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.15, 0.34, 0.12]} />
        </mesh>
        <group ref={refs.leftTravelLeverRef} position={[0.042, 0.34, -0.01]}>
          <mesh position={[0, 0.13, 0]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.008, 0.0095, 0.26, 8]} />
          </mesh>
          <mesh position={[0, 0.28, 0]} material={mats.seatVinyl}>
            <sphereGeometry args={[0.02, 8, 8]} />
          </mesh>
          <object3D ref={refs.leftTravelGripRef} position={[0, 0.28, 0]} />
        </group>
        <group ref={refs.rightTravelLeverRef} position={[-0.042, 0.34, -0.01]}>
          <mesh position={[0, 0.13, 0]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.008, 0.0095, 0.26, 8]} />
          </mesh>
          <mesh position={[0, 0.28, 0]} material={mats.seatVinyl}>
            <sphereGeometry args={[0.02, 8, 8]} />
          </mesh>
          <object3D ref={refs.rightTravelGripRef} position={[0, 0.28, 0]} />
        </group>

        {/* Right-Front Electric LCD Monitor (positioned high/forward clear of right shin) */}
        <group position={[-0.18, 0.40, 0.03]} rotation={[-0.5, 0.22, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.17, 0.12, 0.028]} />
          </mesh>
          <mesh position={[0, 0, -0.016]} rotation={[0, Math.PI, 0]} material={mats.monitorScreen}>
            <planeGeometry args={[0.14, 0.095]} />
          </mesh>
        </group>
      </group>

      {/* Front Boom Swing Post at [0, 0.24, 0.50] */}
      <group position={[0, 0.24, 0.50]}>
        <mesh position={[0, 0.01, -0.02]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.19, 0.26, 0.18]} />
        </mesh>
        <mesh position={[0, 0.16, -0.03]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.14, 0.17, 0.12]} />
        </mesh>
        <mesh position={[0, -0.07, -0.02]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.032, 0.032, 0.24, 12]} />
        </mesh>
        <mesh position={[0, 0, 0.01]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.026, 0.026, 0.21, 12]} />
        </mesh>
      </group>

      <mesh geometry={hoseArchGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseArchGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      <object3D ref={refs.boomCylA1} position={[0, 0.42, 0.46]} />
    </group>
  );
}

export function PC05E1BoomColliders() {
  return (
    <>
      <CuboidCollider args={[0.07, 0.085, 0.42]} position={[0, 0.30, 0.34]} rotation={[-0.72, 0, 0]} />
      <CuboidCollider args={[0.065, 0.075, 0.42]} position={[0, 0.42, 1.02]} rotation={[0.45, 0, 0]} />
    </>
  );
}

export function PC05E1BoomVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC05E1Materials();

  const { boomBodyGeo, leftHoseGeo, rightHoseGeo } = useMemo(() => {
    // True 1:1 Boom profile ending at ARM_PIVOT = [0, 0.26, 1.38]
    const shape = new THREE.Shape();
    shape.moveTo(-0.055, -0.058);
    shape.quadraticCurveTo(0.32, 0.18, 0.62, 0.46);
    shape.lineTo(1.39, 0.20);
    shape.quadraticCurveTo(1.43, 0.24, 1.40, 0.305);
    shape.lineTo(0.71, 0.62);
    shape.quadraticCurveTo(0.61, 0.67, 0.53, 0.60);
    shape.quadraticCurveTo(0.28, 0.33, -0.03, 0.065);
    shape.quadraticCurveTo(-0.07, 0.015, -0.055, -0.058);
    shape.closePath();

    const boomGeo = createSideProfileGeometry(shape, 0.11, 0.009, 2);

    const makeHose = (sideSign: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideSign * 0.065, 0.08, 0.05),
          new THREE.Vector3(sideSign * 0.070, 0.34, 0.34),
          new THREE.Vector3(sideSign * 0.072, 0.57, 0.64),
          new THREE.Vector3(sideSign * 0.065, 0.42, 1.02),
          new THREE.Vector3(sideSign * 0.062, 0.31, 1.34),
        ]),
        24,
        0.010,
        8,
        false
      );

    return {
      boomBodyGeo: boomGeo,
      leftHoseGeo: makeHose(1),
      rightHoseGeo: makeHose(-1),
    };
  }, []);

  useEffect(() => {
    return () => {
      boomBodyGeo.dispose();
      leftHoseGeo.dispose();
      rightHoseGeo.dispose();
    };
  }, [boomBodyGeo, leftHoseGeo, rightHoseGeo]);

  return (
    <group>
      <mesh geometry={boomBodyGeo} material={mats.yellowPaint} castShadow receiveShadow />

      {/* KOMATSU Blue Boom Decals */}
      <mesh position={[0.065, 0.42, 1.02]} rotation={[0.42, Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[0.50, 0.09]} />
      </mesh>
      <mesh position={[-0.065, 0.42, 1.02]} rotation={[0.42, -Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[0.50, 0.09]} />
      </mesh>

      <mesh position={[0, 0.57, 0.59]} rotation={[-0.65, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.10, 0.13, 0.12]} />
      </mesh>
      <mesh position={[0, 0.64, 0.68]} rotation={[0.35, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.10, 0.14, 0.12]} />
      </mesh>

      <mesh geometry={leftHoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={rightHoseGeo} material={mats.rubber} castShadow />
      {[
        [0, 0.32, 0.32],
        [0, 0.54, 0.66],
        [0, 0.40, 1.05],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame}>
          <boxGeometry args={[0.155, 0.025, 0.035]} />
        </mesh>
      ))}

      {/* LED Work Light */}
      <group position={[-0.084, 0.50, 0.78]} rotation={[0.2, 0, 0]}>
        <mesh material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.044, 0.052, 0.052]} />
        </mesh>
        <mesh position={[0, 0, 0.027]} material={mats.workLightLens}>
          <planeGeometry args={[0.035, 0.04]} />
        </mesh>
      </group>

      {/* Arm Pivot Pin Boss at [0, 0.26, 1.38] */}
      <mesh position={[0, 0.26, 1.38]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.054, 0.054, 0.145, 14]} />
      </mesh>
      <mesh position={[0, 0.26, 1.38]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.031, 0.031, 0.168, 12]} />
      </mesh>

      <object3D ref={refs.boomCylB1} position={[0, 0.60, 0.61]} />
      <object3D ref={refs.armCylA} position={[0, 0.67, 0.67]} />
    </group>
  );
}

export function PC05E1ArmColliders() {
  return <CuboidCollider args={[0.052, 0.42, 0.072]} position={[0, -0.36, 0]} />;
}

export function PC05E1ArmVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC05E1Materials();

  const { armBodyGeo, hoseGeo, linkGeo } = useMemo(() => {
    // True 1:1 Arm stick from cylinder horn (+0.23) down to BUCKET_PIVOT = -0.78
    const shape = new THREE.Shape();
    shape.moveTo(-0.052, 0.23);
    shape.lineTo(0.034, 0.23);
    shape.lineTo(0.072, 0.025);
    shape.lineTo(0.056, -0.66);
    shape.lineTo(0.032, -0.80);
    shape.lineTo(-0.038, -0.80);
    shape.lineTo(-0.062, -0.65);
    shape.lineTo(-0.072, 0.03);
    shape.closePath();

    const armGeo = createSideProfileGeometry(shape, 0.088, 0.008, 2);

    const hGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.052, 0.095, -0.028),
        new THREE.Vector3(0.056, -0.26, 0.012),
        new THREE.Vector3(0.052, -0.54, 0.022),
      ]),
      14,
      0.009,
      8,
      false
    );

    const lGeo = new THREE.BoxGeometry(0.021, 0.030, PC05E1_LINK_LEN);
    lGeo.translate(0, 0, PC05E1_LINK_LEN * 0.5);

    return { armBodyGeo: armGeo, hoseGeo: hGeo, linkGeo: lGeo };
  }, []);

  useEffect(() => {
    return () => {
      armBodyGeo.dispose();
      hoseGeo.dispose();
      linkGeo.dispose();
    };
  }, [armBodyGeo, hoseGeo, linkGeo]);

  return (
    <group>
      <mesh geometry={armBodyGeo} material={mats.yellowPaint} castShadow receiveShadow />

      <mesh position={[0.054, -0.33, 0]} material={mats.electricBlue}>
        <boxGeometry args={[0.005, 0.50, 0.022]} />
      </mesh>
      <mesh position={[-0.054, -0.33, 0]} material={mats.electricBlue}>
        <boxGeometry args={[0.005, 0.50, 0.022]} />
      </mesh>

      <mesh position={[0, -0.13, 0.072]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.075, 0.098, 0.082]} />
      </mesh>

      <mesh geometry={hoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      {/* Bucket Pivot Pin Boss at [0, -0.78, 0] */}
      <mesh position={[0, -0.78, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.042, 0.042, 0.125, 14]} />
      </mesh>
      <mesh position={[0, -0.78, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.025, 0.025, 0.148, 12]} />
      </mesh>

      {/* 4-Bar Bucket Linkage */}
      <group ref={refs.linkage?.guideLinkRef} position={[0, PC05E1_LINK_G_Y, PC05E1_LINK_G_Z]}>
        <mesh position={[0.038, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.038, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.016, 0.016, 0.11, 10]} />
        </mesh>
      </group>

      <group ref={refs.linkage?.powerLinkRef} position={[0, -0.63, 0.18]}>
        <mesh position={[0.028, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.028, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
      </group>

      <group ref={refs.linkage?.jointPinRef} position={[0, -0.63, 0.18]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.018, 0.018, 0.11, 10]} />
        </mesh>
        <object3D ref={refs.bucketCylB} position={[0, 0, 0]} />
      </group>

      <object3D ref={refs.armCylB} position={[0, 0.22, -0.035]} />
      <object3D ref={refs.bucketCylA} position={[0, -0.13, 0.085]} />
    </group>
  );
}

export function PC05E1BucketColliders() {
  return (
    <>
      <CuboidCollider args={[0.15, 0.024, 0.18]} position={[0, -0.33, -0.05]} friction={0.8} />
      <CuboidCollider args={[0.15, 0.10, 0.024]} position={[0, -0.22, 0.12]} friction={0.8} />
      <CuboidCollider
        args={[0.15, 0.09, 0.024]}
        position={[0, -0.08, 0.085]}
        rotation={[-0.4, 0, 0]}
        friction={0.8}
      />
      <CuboidCollider args={[0.018, 0.16, 0.18]} position={[0.145, -0.19, -0.04]} friction={0.7} />
      <CuboidCollider args={[0.018, 0.16, 0.18]} position={[-0.145, -0.19, -0.04]} friction={0.7} />
    </>
  );
}

export function PC05E1BucketVisuals() {
  const mats = usePC05E1Materials();

  const { cheekPlateGeo, wrapperShellGeo } = useMemo(() => {
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0.050, 0.030);
    cheekShape.lineTo(0.132, 0.070);
    cheekShape.quadraticCurveTo(0.156, -0.12, 0.118, -0.29);
    cheekShape.quadraticCurveTo(0.060, -0.355, -0.23, -0.34);
    cheekShape.lineTo(-0.17, -0.21);
    cheekShape.lineTo(-0.05, -0.01);
    cheekShape.closePath();
    const cheekGeo = createSideProfileGeometry(cheekShape, 0.018, 0.003, 1);

    const shellShape = new THREE.Shape();
    shellShape.moveTo(0.060, -0.01);
    shellShape.lineTo(0.118, -0.09);
    shellShape.quadraticCurveTo(0.152, -0.24, 0.100, -0.32);
    shellShape.quadraticCurveTo(0.01, -0.352, -0.22, -0.34);
    shellShape.lineTo(-0.22, -0.315);
    shellShape.quadraticCurveTo(0.0, -0.326, 0.080, -0.295);
    shellShape.quadraticCurveTo(0.124, -0.23, 0.095, -0.095);
    shellShape.lineTo(0.040, -0.02);
    shellShape.closePath();
    const wrapGeo = createSideProfileGeometry(shellShape, 0.28, 0.003, 1);

    return { cheekPlateGeo: cheekGeo, wrapperShellGeo: wrapGeo };
  }, []);

  useEffect(() => {
    return () => {
      cheekPlateGeo.dispose();
      wrapperShellGeo.dispose();
    };
  }, [cheekPlateGeo, wrapperShellGeo]);

  return (
    <group>
      <mesh geometry={wrapperShellGeo} material={mats.bucketSteel} castShadow receiveShadow />
      {/* 300mm outer bucket width (±0.145) */}
      <mesh position={[0.145, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />
      <mesh position={[-0.145, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />

      {[-0.052, 0.052].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.02, 0.052]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.02, 0.105, 0.145]} />
        </mesh>
      ))}
      <mesh position={[0, 0.052, 0.105]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.016, 0.016, 0.135, 10]} />
      </mesh>

      {[-0.09, 0, 0.09].map((rx, idx) => (
        <mesh key={idx} position={[rx, -0.26, 0.125]} rotation={[0.38, 0, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.022, 0.165, 0.014]} />
        </mesh>
      ))}

      {/* Reinforced Cutting Edge (300mm / 320mm w/ Side Cutters) + 3 Forged Digging Teeth */}
      <mesh position={[0, -0.33, -0.24]} material={mats.machinedSteel} castShadow>
        <boxGeometry args={[0.305, 0.024, 0.05]} />
      </mesh>
      {[-0.155, 0.155].map((sx, idx) => (
        <mesh key={idx} position={[sx, -0.275, -0.17]} rotation={[-0.5, 0, 0]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.016, 0.115, 0.044]} />
        </mesh>
      ))}
      {[-0.095, 0, 0.095].map((tx, idx) => (
        <mesh
          key={idx}
          position={[tx, -0.334, -0.285]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.machinedSteel}
          castShadow
        >
          <coneGeometry args={[0.018, 0.068, 4]} />
        </mesh>
      ))}
    </group>
  );
}

export function PC05E1Cylinders({
  boomCylRef1,
  armCylRef,
  bucketCylRef,
}: {
  boomCylRef1: React.RefObject<HydraulicCylinderHandle>;
  armCylRef: React.RefObject<HydraulicCylinderHandle>;
  bucketCylRef: React.RefObject<HydraulicCylinderHandle>;
}) {
  return (
    <>
      <HydraulicCylinder
        ref={boomCylRef1}
        tubeLength={0.52}
        rodLength={0.48}
        tubeRadius={0.028}
        rodRadius={0.017}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={armCylRef}
        tubeLength={0.55}
        rodLength={0.52}
        tubeRadius={0.027}
        rodRadius={0.016}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={bucketCylRef}
        tubeLength={0.40}
        rodLength={0.38}
        tubeRadius={0.023}
        rodRadius={0.014}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
    </>
  );
}
