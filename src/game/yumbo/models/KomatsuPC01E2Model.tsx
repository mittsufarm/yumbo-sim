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
  getPc01e2SidePanelTexture,
} from '../../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from '../HydraulicCylinder';
import { createSideProfileGeometry, type LinkageRefs, type YumboModelRefs } from './types';

// True 1:1 scale Komatsu PC01E-2 4-bar bucket linkage constants (in arm / bucket local YZ planes)
const PC01E2_LINK_G_Y = -0.55;
const PC01E2_LINK_G_Z = 0.025;
const PC01E2_BUCKET_EAR_Y = 0.045;
const PC01E2_BUCKET_EAR_Z = 0.088;
const PC01E2_LINK_LEN = 0.13;

/**
 * Updates the PC01E-2 4-bar bucket linkage (guide link, H-link, moving joint pin)
 * in the arm's local YZ plane for a given bucket rotation angle.
 */
export function updatePC01E2Linkage(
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
  const eY = bucketPivot[1] + (PC01E2_BUCKET_EAR_Y * cosT - PC01E2_BUCKET_EAR_Z * sinT);
  const eZ = bucketPivot[2] + (PC01E2_BUCKET_EAR_Y * sinT + PC01E2_BUCKET_EAR_Z * cosT);

  const j = solveFourBarLinkage2D(
    PC01E2_LINK_G_Y,
    PC01E2_LINK_G_Z,
    eY,
    eZ,
    PC01E2_LINK_LEN,
    PC01E2_LINK_LEN,
    true
  );

  guideLink.rotation.x = Math.atan2(-(j.y - PC01E2_LINK_G_Y), j.z - PC01E2_LINK_G_Z);
  powerLink.position.set(0, j.y, j.z);
  powerLink.rotation.x = Math.atan2(-(eY - j.y), eZ - j.z);
  jointPin.position.set(0, j.y, j.z);
}

// Authentic Komatsu PC01E-2 color & PBR palette
const KOMATSU_YELLOW = '#f2b705';
const KOMATSU_DARK = '#232830';
const KOMATSU_NAVY_TRIM = '#1b2430';
const KOMATSU_ELECTRIC_BLUE = '#0095d9';
const RUBBER_BLACK = '#181b1f';
const STEEL_DARK = '#2c3138';
const STEEL_MACHINED = '#9aa3ad';

function usePC01E2Materials() {
  const mats = useMemo(() => {
    const paintRoughnessTex = getPaintRoughnessTexture();
    const diamondPlateTex = getDiamondPlateTexture();
    const boomDecalTex = getKomatsuBoomDecalTexture();
    const sidePanelTex = getPc01e2SidePanelTexture(false);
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
      eStopRed: new THREE.MeshStandardMaterial({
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

export function PC01E2UndercarriageColliders() {
  return (
    <>
      <CuboidCollider args={[0.07, 0.12, 0.46]} position={[0.225, 0.12, 0]} friction={1.1} />
      <CuboidCollider args={[0.07, 0.12, 0.46]} position={[-0.225, 0.12, 0]} friction={1.1} />
      <CuboidCollider args={[0.18, 0.09, 0.32]} position={[0, 0.18, 0]} />
      <CuboidCollider args={[0.29, 0.08, 0.04]} position={[0, 0.095, 0.58]} />
    </>
  );
}

export function PC01E2UndercarriageVisuals({
  leftTrackTex,
  rightTrackTex,
}: {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
}) {
  const mats = usePC01E2Materials();

  const { bladeMoldboardGeo, rubberTrackSideGeo } = useMemo(() => {
    // 580mm x 150mm Front Dozer Blade curved moldboard
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.025, -0.072);
    bladeShape.quadraticCurveTo(-0.036, 0.0, 0.015, 0.078);
    bladeShape.lineTo(0.036, 0.078);
    bladeShape.quadraticCurveTo(-0.012, 0.0, 0.048, -0.072);
    bladeShape.closePath();

    const bladeGeo = createSideProfileGeometry(bladeShape, 0.57, 0.005, 1);

    // True 1:1 910mm long x 230mm high x 130mm wide rubber crawler track
    const frameShape = new THREE.Shape();
    const halfLen = 0.34;
    const rad = 0.115;
    frameShape.moveTo(-halfLen, -rad);
    frameShape.lineTo(halfLen, -rad);
    frameShape.absarc(halfLen, 0, rad, -Math.PI / 2, Math.PI / 2, false);
    frameShape.lineTo(-halfLen, rad);
    frameShape.absarc(-halfLen, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
    const trackGeo = createSideProfileGeometry(frameShape, 0.12, 0.005, 2);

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
      {/* Left & Right 130mm Rubber Crawler Tracks (580mm overall width: ±0.225 ± 0.065) */}
      {[
        { x: 0.225, tex: leftTrackTex },
        { x: -0.225, tex: rightTrackTex },
      ].map((track, idx) => (
        <group key={idx} position={[track.x, 0.12, 0]}>
          <mesh geometry={rubberTrackSideGeo} castShadow receiveShadow>
            <meshStandardMaterial map={track.tex} roughness={0.86} metalness={0.06} />
          </mesh>
          <mesh position={[0, 0, 0.34]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.117, 0.117, 0.128, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0, -0.34]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.117, 0.117, 0.128, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          {/* Track beam frame */}
          <mesh position={[0, 0.01, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.135, 0.085, 0.62]} />
          </mesh>
          {/* Front idler wheel + hub cap */}
          <mesh position={[0, 0, 0.34]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.072, 0.072, 0.136, 14]} />
          </mesh>
          <mesh position={[0, 0, 0.34]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.032, 0.032, 0.144, 10]} />
          </mesh>
          {/* Rear drive sprocket + travel motor drum */}
          <mesh position={[0, 0, -0.34]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.08, 0.08, 0.138, 14]} />
          </mesh>
          <mesh position={[0, 0, -0.34]} rotation={[0, 0, Math.PI / 2]} material={mats.navyTrim}>
            <cylinderGeometry args={[0.045, 0.045, 0.148, 10]} />
          </mesh>
          {/* 3 Lower track rollers + 1 top carrier roller */}
          {[-0.18, 0, 0.18].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, -0.07, rz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.032, 0.032, 0.134, 10]} />
            </mesh>
          ))}
          <mesh position={[0, 0.07, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.028, 0.028, 0.132, 10]} />
          </mesh>
        </group>
      ))}

      {/* Compact H-Frame Carbody & Slewing Ring */}
      <mesh position={[0, 0.17, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.42, 0.09, 0.52]} />
      </mesh>
      <mesh position={[0, 0.23, 0]} material={mats.navyTrim} castShadow>
        <cylinderGeometry args={[0.19, 0.20, 0.075, 24]} />
      </mesh>
      <mesh position={[0, 0.27, 0]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.17, 0.17, 0.014, 24]} />
      </mesh>

      {/* Front 580mm Dozer Blade (排土板) */}
      <group position={[0, 0.095, 0.58]}>
        <mesh geometry={bladeMoldboardGeo} material={mats.yellowPaint} castShadow receiveShadow />
        <mesh position={[0, -0.074, 0.036]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.58, 0.02, 0.028]} />
        </mesh>
        <mesh position={[0, -0.01, -0.024]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.52, 0.038, 0.032]} />
        </mesh>
        {[-0.16, 0.16].map((ax, idx) => (
          <group key={idx}>
            <mesh position={[ax, -0.01, -0.17]} rotation={[0.14, 0, 0]} material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.04, 0.044, 0.30]} />
            </mesh>
            <mesh position={[ax, -0.01, -0.02]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.013, 0.013, 0.06, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.045, -0.11]} rotation={[1.25, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.17, 10]} />
        </mesh>
        <mesh position={[0, 0.025, -0.04]} rotation={[1.25, 0, 0]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.011, 0.011, 0.12, 10]} />
        </mesh>
      </group>
    </group>
  );
}

export function PC01E2UpperBodyColliders() {
  return (
    <>
      <CuboidCollider args={[0.27, 0.20, 0.48]} position={[0, 0.22, -0.06]} />
      <CuboidCollider args={[0.12, 0.22, 0.12]} position={[0, 0.42, 0.26]} />
    </>
  );
}

export function PC01E2UpperBodyVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC01E2Materials();

  const { rearBodyGeo, frontSpineGeo, batteryHatchGeo, seatCushionGeo, hoseArchGeo } = useMemo(() => {
    // Rear battery/hydraulic cowling behind the operator's legs (z = -0.60 .. -0.12, 504mm wide)
    const rearShape = new THREE.Shape();
    rearShape.moveTo(-0.56, 0.04);
    rearShape.lineTo(-0.12, 0.04);
    rearShape.lineTo(-0.12, 0.34);
    rearShape.quadraticCurveTo(-0.22, 0.39, -0.35, 0.38);
    rearShape.quadraticCurveTo(-0.52, 0.36, -0.58, 0.21);
    rearShape.quadraticCurveTo(-0.60, 0.10, -0.56, 0.04);
    rearShape.closePath();
    const rBodyGeo = createSideProfileGeometry(rearShape, 0.46, 0.022, 3);

    // Narrow scooter-style straddle center spine (width = 208mm -> ±0.104m for open leg clearance)
    const spineShape = new THREE.Shape();
    spineShape.moveTo(-0.15, 0.04);
    spineShape.lineTo(0.35, 0.04);
    spineShape.lineTo(0.38, 0.18);
    spineShape.quadraticCurveTo(0.32, 0.29, 0.14, 0.29);
    spineShape.lineTo(-0.15, 0.31);
    spineShape.closePath();
    const fSpineGeo = createSideProfileGeometry(spineShape, 0.18, 0.014, 2);

    // Contoured top battery hatch cover
    const hatchShape = new THREE.Shape();
    hatchShape.moveTo(-0.50, 0.34);
    hatchShape.quadraticCurveTo(-0.34, 0.42, -0.15, 0.39);
    hatchShape.lineTo(-0.14, 0.34);
    hatchShape.closePath();
    const hatchGeo = createSideProfileGeometry(hatchShape, 0.36, 0.015, 2);

    // Scooter-style straddle saddle cushion (top ~0.395 local = ~665mm world seat height)
    const seatShape = new THREE.Shape();
    seatShape.moveTo(-0.16, 0.0);
    seatShape.lineTo(0.14, 0.0);
    seatShape.quadraticCurveTo(0.16, 0.075, 0.08, 0.085);
    seatShape.lineTo(-0.09, 0.09);
    seatShape.quadraticCurveTo(-0.15, 0.12, -0.18, 0.19);
    seatShape.lineTo(-0.22, 0.18);
    seatShape.quadraticCurveTo(-0.21, 0.05, -0.16, 0.0);
    seatShape.closePath();
    const seatGeo = createSideProfileGeometry(seatShape, 0.22, 0.015, 2);

    // Hydraulic hose arch entering front boom swing bracket
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.05, 0.20, 0.28),
      new THREE.Vector3(0.06, 0.30, 0.39),
      new THREE.Vector3(0.05, 0.28, 0.50),
    ]);
    const hoseGeo = new THREE.TubeGeometry(hoseCurve, 12, 0.012, 8, false);

    return {
      rearBodyGeo: rBodyGeo,
      frontSpineGeo: fSpineGeo,
      batteryHatchGeo: hatchGeo,
      seatCushionGeo: seatGeo,
      hoseArchGeo: hoseGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      rearBodyGeo.dispose();
      frontSpineGeo.dispose();
      batteryHatchGeo.dispose();
      seatCushionGeo.dispose();
      hoseArchGeo.dispose();
    };
  }, [rearBodyGeo, frontSpineGeo, batteryHatchGeo, seatCushionGeo, hoseArchGeo]);

  return (
    <group>
      {/* Lower Turntable Skirt & Rear Counterweight Bumper (520mm width inside 580mm footprint) */}
      <mesh position={[0, 0.02, -0.06]} material={mats.navyTrim} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.06, 0.94]} />
      </mesh>
      <mesh position={[0, 0.05, -0.53]} rotation={[0, 0, Math.PI / 2]} material={mats.navyTrim} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.52, 14]} />
      </mesh>

      {/* Left & Right Anti-Slip Diamond-Plate Footrest Decks outside narrow 208mm spine */}
      {[-0.215, 0.215].map((fx, idx) => (
        <group key={idx} position={[fx, 0.05, 0.14]}>
          <mesh material={mats.diamondPlate} receiveShadow castShadow>
            <boxGeometry args={[0.16, 0.022, 0.44]} />
          </mesh>
          <mesh position={[fx > 0 ? 0.072 : -0.072, 0.02, 0]} material={mats.navyTrim}>
            <boxGeometry args={[0.015, 0.024, 0.44]} />
          </mesh>
          <mesh position={[0, -0.025, 0]} material={mats.navyTrim} castShadow>
            <boxGeometry args={[0.12, 0.036, 0.38]} />
          </mesh>
        </group>
      ))}

      {/* Sculpted Yellow Midship "Snail" Cowling (Rear Battery Hood + Narrow Straddle Spine) */}
      <mesh geometry={rearBodyGeo} material={mats.yellowPaint} castShadow receiveShadow />
      <mesh geometry={frontSpineGeo} material={mats.yellowPaint} castShadow receiveShadow />

      {/* Left & Right "PC01E-2" Side Decals */}
      <mesh position={[0.255, 0.22, -0.35]} rotation={[0, Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[0.42, 0.19]} />
      </mesh>
      <mesh position={[-0.255, 0.22, -0.35]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[0.42, 0.19]} />
      </mesh>

      {/* Rear KOMATSU Decal + Cooling Louver Vents */}
      <mesh position={[0, 0.24, -0.605]} rotation={[0, Math.PI, 0]} material={mats.rearDecal}>
        <planeGeometry args={[0.38, 0.11]} />
      </mesh>
      {[-0.14, 0.14].map((vx, idx) => (
        <group key={idx} position={[vx, 0.12, -0.592]}>
          {[0, 0.025, 0.05].map((vy, row) => (
            <mesh key={row} position={[0, vy, 0]} material={mats.navyTrim}>
              <boxGeometry args={[0.10, 0.012, 0.012]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Midship Battery Compartment & Honda Mobile Power Pack e: */}
      <mesh geometry={batteryHatchGeo} material={mats.yellowPaint} castShadow />
      <mesh position={[0, 0.345, -0.33]} material={mats.rubber}>
        <boxGeometry args={[0.38, 0.016, 0.39]} />
      </mesh>
      <mesh position={[0, 0.388, -0.33]} material={mats.batteryPack} castShadow>
        <boxGeometry args={[0.22, 0.08, 0.20]} />
      </mesh>
      {[-0.11, 0.11].map((hx, idx) => (
        <mesh key={idx} position={[hx, 0.365, -0.52]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.01, 0.01, 0.04, 8]} />
        </mesh>
      ))}

      {/* Open Scooter / Straddle Operator Saddle Seat (approx 665mm world height) */}
      <group position={[0, 0.31, -0.17]}>
        <mesh geometry={seatCushionGeo} material={mats.seatVinyl} castShadow />
        <mesh position={[0, -0.02, -0.02]} material={mats.darkFrame}>
          <boxGeometry args={[0.14, 0.04, 0.18]} />
        </mesh>
        {[-0.145, 0.145].map((gx, idx) => (
          <mesh key={idx} position={[gx, 0.06, -0.10]} rotation={[0.25, 0, 0]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.18, 8]} />
          </mesh>
        ))}
      </group>

      {/* Compact Front Scooter Console Pedestal + Monitor + Work/Travel Levers */}
      <group position={[0, 0.22, 0.25]}>
        <mesh position={[0, 0.14, 0.01]} rotation={[-0.18, 0, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.20, 0.30, 0.14]} />
        </mesh>
        <mesh position={[0, 0.15, 0.07]} rotation={[-0.18, 0, 0]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.18, 0.26, 0.045]} />
        </mesh>

        {/* Compact EV LCD Monitor */}
        <group position={[0, 0.31, -0.02]} rotation={[-0.55, 0, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.17, 0.12, 0.025]} />
          </mesh>
          <mesh position={[0, 0, -0.014]} rotation={[0, Math.PI, 0]} material={mats.monitorScreen}>
            <planeGeometry args={[0.14, 0.095]} />
          </mesh>
        </group>

        {/* Left & Right Main Work Levers */}
        <group ref={refs.leftCabinStickRef} position={[0.145, 0.28, -0.01]}>
          <mesh position={[0, 0.02, 0]} material={mats.rubber}>
            <cylinderGeometry args={[0.018, 0.025, 0.04, 10]} />
          </mesh>
          <mesh position={[0, 0.10, 0]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.009, 0.010, 0.16, 8]} />
          </mesh>
          <mesh position={[0, 0.22, 0]} material={mats.seatVinyl} castShadow>
            <cylinderGeometry args={[0.020, 0.017, 0.075, 10]} />
          </mesh>
          <object3D ref={refs.leftWorkGripRef} position={[0, 0.24, 0]} />
        </group>

        <group ref={refs.rightCabinStickRef} position={[-0.145, 0.28, -0.01]}>
          <mesh position={[0, 0.02, 0]} material={mats.rubber}>
            <cylinderGeometry args={[0.018, 0.025, 0.04, 10]} />
          </mesh>
          <mesh position={[0, 0.10, 0]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.009, 0.010, 0.16, 8]} />
          </mesh>
          <mesh position={[0, 0.22, 0]} material={mats.seatVinyl} castShadow>
            <cylinderGeometry args={[0.020, 0.017, 0.075, 10]} />
          </mesh>
          <object3D ref={refs.rightWorkGripRef} position={[0, 0.24, 0]} />
        </group>

        {/* Twin Center Crawler Travel Levers */}
        <group ref={refs.leftTravelLeverRef} position={[0.042, 0.25, 0.04]}>
          <mesh position={[0, 0.095, 0]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.007, 0.0085, 0.19, 8]} />
          </mesh>
          <mesh position={[0, 0.21, 0]} material={mats.seatVinyl}>
            <sphereGeometry args={[0.019, 8, 8]} />
          </mesh>
          <object3D ref={refs.leftTravelGripRef} position={[0, 0.21, 0]} />
        </group>
        <group ref={refs.rightTravelLeverRef} position={[-0.042, 0.25, 0.04]}>
          <mesh position={[0, 0.095, 0]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.007, 0.0085, 0.19, 8]} />
          </mesh>
          <mesh position={[0, 0.21, 0]} material={mats.seatVinyl}>
            <sphereGeometry args={[0.019, 8, 8]} />
          </mesh>
          <object3D ref={refs.rightTravelGripRef} position={[0, 0.21, 0]} />
        </group>

        {/* Blade Lever & Emergency Stop */}
        <mesh position={[-0.175, 0.20, 0.04]} rotation={[0.15, 0, -0.15]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.006, 0.007, 0.11, 8]} />
        </mesh>
        <mesh position={[-0.08, 0.31, -0.05]} material={mats.eStopRed}>
          <cylinderGeometry args={[0.018, 0.018, 0.018, 12]} />
        </mesh>
        <mesh position={[0.17, 0.18, -0.08]} rotation={[0.45, 0, 0]} material={mats.electricBlue}>
          <boxGeometry args={[0.022, 0.022, 0.14]} />
        </mesh>
      </group>

      {/* Front Boom Swing Bracket (Swing Post at z = 0.42, y = 0.20) */}
      <group position={[0, 0.20, 0.42]}>
        <mesh position={[0, 0.01, -0.02]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.17, 0.24, 0.16]} />
        </mesh>
        <mesh position={[0, 0.14, -0.025]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.12, 0.15, 0.11]} />
        </mesh>
        <mesh position={[0, -0.06, -0.02]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.028, 0.028, 0.22, 12]} />
        </mesh>
        <mesh position={[0, 0, 0.01]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.022, 0.022, 0.19, 12]} />
        </mesh>
      </group>

      <mesh geometry={hoseArchGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseArchGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      <object3D ref={refs.boomCylA1} position={[0, 0.36, 0.39]} />
    </group>
  );
}

export function PC01E2BoomColliders() {
  return (
    <>
      <CuboidCollider args={[0.06, 0.075, 0.35]} position={[0, 0.26, 0.29]} rotation={[-0.72, 0, 0]} />
      <CuboidCollider args={[0.055, 0.065, 0.35]} position={[0, 0.36, 0.86]} rotation={[0.45, 0, 0]} />
    </>
  );
}

export function PC01E2BoomVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC01E2Materials();

  const { boomBodyGeo, leftHoseGeo, rightHoseGeo } = useMemo(() => {
    // True 1:1 Boom profile ending at ARM_PIVOT = [0, 0.22, 1.16]
    const shape = new THREE.Shape();
    shape.moveTo(-0.045, -0.048);
    shape.quadraticCurveTo(0.28, 0.15, 0.52, 0.39);
    shape.lineTo(1.17, 0.17);
    shape.quadraticCurveTo(1.20, 0.20, 1.18, 0.255);
    shape.lineTo(0.60, 0.53);
    shape.quadraticCurveTo(0.52, 0.57, 0.45, 0.51);
    shape.quadraticCurveTo(0.24, 0.28, -0.025, 0.055);
    shape.quadraticCurveTo(-0.06, 0.01, -0.045, -0.048);
    shape.closePath();

    const boomGeo = createSideProfileGeometry(shape, 0.095, 0.008, 2);

    const makeHose = (sideSign: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideSign * 0.056, 0.07, 0.05),
          new THREE.Vector3(sideSign * 0.060, 0.29, 0.29),
          new THREE.Vector3(sideSign * 0.062, 0.48, 0.54),
          new THREE.Vector3(sideSign * 0.056, 0.36, 0.86),
          new THREE.Vector3(sideSign * 0.052, 0.26, 1.12),
        ]),
        24,
        0.009,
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
      <mesh position={[0.056, 0.36, 0.86]} rotation={[0.42, Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[0.42, 0.08]} />
      </mesh>
      <mesh position={[-0.056, 0.36, 0.86]} rotation={[0.42, -Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[0.42, 0.08]} />
      </mesh>

      {/* Top Boom Cylinder & Arm Cylinder Mounting Brackets */}
      <mesh position={[0, 0.48, 0.50]} rotation={[-0.65, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.085, 0.11, 0.10]} />
      </mesh>
      <mesh position={[0, 0.54, 0.58]} rotation={[0.35, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.085, 0.12, 0.10]} />
      </mesh>

      <mesh geometry={leftHoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={rightHoseGeo} material={mats.rubber} castShadow />
      {[
        [0, 0.27, 0.27],
        [0, 0.46, 0.55],
        [0, 0.34, 0.88],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame}>
          <boxGeometry args={[0.135, 0.022, 0.03]} />
        </mesh>
      ))}

      {/* Compact LED Work Light on Right Boom Flank */}
      <group position={[-0.072, 0.42, 0.66]} rotation={[0.2, 0, 0]}>
        <mesh material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.04, 0.046, 0.046]} />
        </mesh>
        <mesh position={[0, 0, 0.024]} material={mats.workLightLens}>
          <planeGeometry args={[0.032, 0.036]} />
        </mesh>
      </group>

      {/* Arm Pivot Pin Boss & Pin at [0, 0.22, 1.16] */}
      <mesh position={[0, 0.22, 1.16]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.046, 0.046, 0.125, 14]} />
      </mesh>
      <mesh position={[0, 0.22, 1.16]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.026, 0.026, 0.145, 12]} />
      </mesh>

      <object3D ref={refs.boomCylB1} position={[0, 0.50, 0.52]} />
      <object3D ref={refs.armCylA} position={[0, 0.57, 0.57]} />
    </group>
  );
}

export function PC01E2ArmColliders() {
  return <CuboidCollider args={[0.045, 0.36, 0.06]} position={[0, -0.30, 0]} />;
}

export function PC01E2ArmVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC01E2Materials();

  const { armBodyGeo, hoseGeo, linkGeo } = useMemo(() => {
    // True 1:1 Arm stick from cylinder horn (+0.20) down to BUCKET_PIVOT = -0.66
    const shape = new THREE.Shape();
    shape.moveTo(-0.045, 0.20);
    shape.lineTo(0.028, 0.20);
    shape.lineTo(0.062, 0.02);
    shape.lineTo(0.048, -0.56);
    shape.lineTo(0.026, -0.68);
    shape.lineTo(-0.032, -0.68);
    shape.lineTo(-0.052, -0.55);
    shape.lineTo(-0.062, 0.025);
    shape.closePath();

    const armGeo = createSideProfileGeometry(shape, 0.075, 0.007, 2);

    const hGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.045, 0.08, -0.025),
        new THREE.Vector3(0.048, -0.22, 0.01),
        new THREE.Vector3(0.045, -0.46, 0.018),
      ]),
      14,
      0.008,
      8,
      false
    );

    const lGeo = new THREE.BoxGeometry(0.018, 0.026, PC01E2_LINK_LEN);
    lGeo.translate(0, 0, PC01E2_LINK_LEN * 0.5);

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

      <mesh position={[0.046, -0.28, 0]} material={mats.electricBlue}>
        <boxGeometry args={[0.004, 0.42, 0.018]} />
      </mesh>
      <mesh position={[-0.046, -0.28, 0]} material={mats.electricBlue}>
        <boxGeometry args={[0.004, 0.42, 0.018]} />
      </mesh>

      <mesh position={[0, -0.11, 0.06]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.065, 0.085, 0.07]} />
      </mesh>

      <mesh geometry={hoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      {/* Bucket Pivot Pin Boss & Pin at [0, -0.66, 0] */}
      <mesh position={[0, -0.66, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.036, 0.036, 0.105, 14]} />
      </mesh>
      <mesh position={[0, -0.66, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.021, 0.021, 0.125, 12]} />
      </mesh>

      {/* 4-Bar Bucket Linkage */}
      <group ref={refs.linkage?.guideLinkRef} position={[0, PC01E2_LINK_G_Y, PC01E2_LINK_G_Z]}>
        <mesh position={[0.032, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.032, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.014, 0.014, 0.095, 10]} />
        </mesh>
      </group>

      <group ref={refs.linkage?.powerLinkRef} position={[0, -0.53, 0.15]}>
        <mesh position={[0.024, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.024, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
      </group>

      <group ref={refs.linkage?.jointPinRef} position={[0, -0.53, 0.15]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.015, 0.015, 0.095, 10]} />
        </mesh>
        <object3D ref={refs.bucketCylB} position={[0, 0, 0]} />
      </group>

      <object3D ref={refs.armCylB} position={[0, 0.19, -0.03]} />
      <object3D ref={refs.bucketCylA} position={[0, -0.11, 0.07]} />
    </group>
  );
}

export function PC01E2BucketColliders() {
  return (
    <>
      {/* 5-wall concave scoop colliders matching real 250mm PC01E-2 micro bucket */}
      <CuboidCollider args={[0.125, 0.02, 0.15]} position={[0, -0.27, -0.04]} friction={0.8} />
      <CuboidCollider args={[0.125, 0.085, 0.02]} position={[0, -0.18, 0.10]} friction={0.8} />
      <CuboidCollider
        args={[0.125, 0.075, 0.02]}
        position={[0, -0.07, 0.07]}
        rotation={[-0.4, 0, 0]}
        friction={0.8}
      />
      <CuboidCollider args={[0.016, 0.135, 0.15]} position={[0.12, -0.16, -0.03]} friction={0.7} />
      <CuboidCollider args={[0.016, 0.135, 0.15]} position={[-0.12, -0.16, -0.03]} friction={0.7} />
    </>
  );
}

export function PC01E2BucketVisuals() {
  const mats = usePC01E2Materials();

  const { cheekPlateGeo, wrapperShellGeo } = useMemo(() => {
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0.042, 0.025);
    cheekShape.lineTo(0.11, 0.058);
    cheekShape.quadraticCurveTo(0.13, -0.10, 0.098, -0.24);
    cheekShape.quadraticCurveTo(0.05, -0.295, -0.19, -0.28);
    cheekShape.lineTo(-0.14, -0.17);
    cheekShape.lineTo(-0.04, -0.008);
    cheekShape.closePath();
    const cheekGeo = createSideProfileGeometry(cheekShape, 0.016, 0.003, 1);

    const shellShape = new THREE.Shape();
    shellShape.moveTo(0.05, -0.008);
    shellShape.lineTo(0.098, -0.075);
    shellShape.quadraticCurveTo(0.126, -0.20, 0.082, -0.265);
    shellShape.quadraticCurveTo(0.008, -0.292, -0.185, -0.28);
    shellShape.lineTo(-0.185, -0.26);
    shellShape.quadraticCurveTo(0.0, -0.27, 0.065, -0.246);
    shellShape.quadraticCurveTo(0.102, -0.19, 0.078, -0.08);
    shellShape.lineTo(0.032, -0.018);
    shellShape.closePath();
    const wrapGeo = createSideProfileGeometry(shellShape, 0.23, 0.003, 1);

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

      {/* Left & Right Cheek Plates (250mm outer bucket width) */}
      <mesh position={[0.12, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />
      <mesh position={[-0.12, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />

      {/* Top Mounting Ears & Linkage Ear Pin */}
      {[-0.044, 0.044].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.016, 0.044]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.018, 0.085, 0.12]} />
        </mesh>
      ))}
      <mesh position={[0, 0.045, 0.088]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.014, 0.014, 0.115, 10]} />
      </mesh>

      {/* Outer Wear Ribs */}
      {[-0.075, 0, 0.075].map((rx, idx) => (
        <mesh key={idx} position={[rx, -0.215, 0.104]} rotation={[0.38, 0, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.018, 0.14, 0.012]} />
        </mesh>
      ))}

      {/* Reinforced Flat Cutting Edge (250mm / 265mm w/ Side Cutters) */}
      <mesh position={[0, -0.27, -0.20]} material={mats.machinedSteel} castShadow>
        <boxGeometry args={[0.255, 0.022, 0.045]} />
      </mesh>
      {[-0.13, 0.13].map((sx, idx) => (
        <mesh key={idx} position={[sx, -0.225, -0.14]} rotation={[-0.5, 0, 0]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.014, 0.095, 0.038]} />
        </mesh>
      ))}
    </group>
  );
}

export function PC01E2Cylinders({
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
        tubeLength={0.44}
        rodLength={0.40}
        tubeRadius={0.025}
        rodRadius={0.015}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={armCylRef}
        tubeLength={0.46}
        rodLength={0.44}
        tubeRadius={0.024}
        rodRadius={0.015}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={bucketCylRef}
        tubeLength={0.34}
        rodLength={0.32}
        tubeRadius={0.020}
        rodRadius={0.012}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
    </>
  );
}
