import { useEffect, useMemo } from 'react';
import { CuboidCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { solveFourBarLinkage2D } from '../../../utils/kinematics';
import {
  getDiamondPlateTexture,
  getKomatsuBoomDecalTexture,
  getMr5ColorMonitorTexture,
  getPaintRoughnessTexture,
  getPc10mr2RearDecalTexture,
  getPc20mr5SidePanelTexture,
} from '../../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from '../HydraulicCylinder';
import { createSideProfileGeometry, type LinkageRefs, type YumboModelRefs } from './types';

// Komatsu PC20MR-5 4-bar bucket linkage constants (1:1 real-world meters)
const PC20MR5_LINK_G_Y = -1.10;
const PC20MR5_LINK_G_Z = 0.045;
const PC20MR5_BUCKET_EAR_Y = 0.076;
const PC20MR5_BUCKET_EAR_Z = 0.156;
const PC20MR5_LINK_LEN = 0.24;

export function updatePC20MR5Linkage(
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
  const eY = bucketPivot[1] + (PC20MR5_BUCKET_EAR_Y * cosT - PC20MR5_BUCKET_EAR_Z * sinT);
  const eZ = bucketPivot[2] + (PC20MR5_BUCKET_EAR_Y * sinT + PC20MR5_BUCKET_EAR_Z * cosT);

  const j = solveFourBarLinkage2D(
    PC20MR5_LINK_G_Y,
    PC20MR5_LINK_G_Z,
    eY,
    eZ,
    PC20MR5_LINK_LEN,
    PC20MR5_LINK_LEN,
    true
  );

  guideLink.rotation.x = Math.atan2(-(j.y - PC20MR5_LINK_G_Y), j.z - PC20MR5_LINK_G_Z);
  powerLink.position.set(0, j.y, j.z);
  powerLink.rotation.x = Math.atan2(-(eY - j.y), eZ - j.z);
  jointPin.position.set(0, j.y, j.z);
}

const KOMATSU_YELLOW = '#f2b705';
const KOMATSU_DARK = '#232830';
const KOMATSU_BLUE = '#003893';
const RUBBER_BLACK = '#181b1f';
const STEEL_DARK = '#2c3138';
const STEEL_MACHINED = '#9aa3ad';

function usePC20MR5Materials() {
  const mats = useMemo(() => {
    const paintRoughnessTex = getPaintRoughnessTexture();
    const diamondPlateTex = getDiamondPlateTexture();
    const boomDecalTex = getKomatsuBoomDecalTexture();
    const sidePanelTex = getPc20mr5SidePanelTexture();
    const rearDecalTex = getPc10mr2RearDecalTexture();
    const monitorTex = getMr5ColorMonitorTexture();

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
      texturedCounterweight: new THREE.MeshStandardMaterial({
        color: '#20242b',
        roughness: 0.68,
        metalness: 0.45,
        roughnessMap: paintRoughnessTex,
      }),
      komatsuBlue: new THREE.MeshStandardMaterial({
        color: KOMATSU_BLUE,
        roughness: 0.38,
        metalness: 0.25,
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
        roughness: 0.52,
        metalness: 0.3,
      }),
      monitorScreen: new THREE.MeshStandardMaterial({
        map: monitorTex,
        emissive: '#38bdf8',
        emissiveMap: monitorTex,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.1,
      }),
      safetyRed: new THREE.MeshStandardMaterial({
        color: '#dc2626',
        roughness: 0.35,
        metalness: 0.15,
      }),
      workLightLens: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#fef3c7',
        emissiveIntensity: 1.2,
        roughness: 0.15,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((mat) => mat.dispose());
    };
  }, [mats]);

  return mats;
}

export function PC20MR5UndercarriageColliders() {
  return (
    <>
      <CuboidCollider args={[0.725, 0.21, 0.92]} position={[0, 0.215, 0]} friction={1.1} />
      <CuboidCollider args={[0.725, 0.14, 0.09]} position={[0, 0.145, 1.08]} friction={0.8} />
    </>
  );
}

export function PC20MR5UndercarriageVisuals({
  leftTrackTex,
  rightTrackTex,
}: {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
}) {
  const mats = usePC20MR5Materials();

  const { bladeMoldboardGeo, rubberTrackSideGeo } = useMemo(() => {
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.035, -0.13);
    bladeShape.quadraticCurveTo(-0.06, 0.0, 0.02, 0.145);
    bladeShape.lineTo(0.062, 0.145);
    bladeShape.quadraticCurveTo(-0.015, 0.0, 0.078, -0.13);
    bladeShape.closePath();
    const bladeGeo = createSideProfileGeometry(bladeShape, 1.43, 0.006, 1);

    const frameShape = new THREE.Shape();
    const halfLen = 0.7125;
    const rad = 0.21;
    frameShape.moveTo(-halfLen, -rad);
    frameShape.lineTo(halfLen, -rad);
    frameShape.absarc(halfLen, 0, rad, -Math.PI / 2, Math.PI / 2, false);
    frameShape.lineTo(-halfLen, rad);
    frameShape.absarc(-halfLen, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
    const trackGeo = createSideProfileGeometry(frameShape, 0.235, 0.008, 2);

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
      {/* Left & Right 250mm Rubber Crawler Tracks (1,450mm overall width, 1,845mm length) */}
      {[
        { x: 0.60, tex: leftTrackTex },
        { x: -0.60, tex: rightTrackTex },
      ].map((track, idx) => (
        <group key={idx} position={[track.x, 0.215, 0]}>
          <mesh geometry={rubberTrackSideGeo} castShadow receiveShadow>
            <meshStandardMaterial map={track.tex} roughness={0.86} metalness={0.06} />
          </mesh>
          <mesh position={[0, 0.192, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.25, 0.036, 1.425]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, -0.192, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.25, 0.036, 1.425]} />
            <meshStandardMaterial map={track.tex} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.7125]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.25, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0, -0.7125]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.25, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.012, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.26, 0.14, 1.32]} />
          </mesh>
          <mesh position={[0, 0, 0.7125]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.135, 0.135, 0.265, 14]} />
          </mesh>
          <mesh position={[0, 0, 0.7125]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.06, 0.06, 0.275, 10]} />
          </mesh>
          <mesh position={[0, 0, -0.7125]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.145, 0.145, 0.265, 14]} />
          </mesh>
          <mesh position={[0, 0, -0.7125]} rotation={[0, 0, Math.PI / 2]} material={mats.texturedCounterweight}>
            <cylinderGeometry args={[0.085, 0.085, 0.275, 10]} />
          </mesh>
          {[-0.42, -0.14, 0.14, 0.42].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, -0.13, rz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.056, 0.056, 0.26, 10]} />
            </mesh>
          ))}
          <mesh position={[0, 0.13, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.048, 0.048, 0.255, 10]} />
          </mesh>
        </group>
      ))}

      {/* Heavy X-Frame Carbody & Slewing Bearing */}
      <mesh position={[0, 0.30, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.82, 0.14, 0.90]} />
      </mesh>
      <mesh position={[0, 0.41, 0]} material={mats.texturedCounterweight} castShadow>
        <cylinderGeometry args={[0.40, 0.43, 0.12, 24]} />
      </mesh>
      <mesh position={[0, 0.474, 0]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.35, 0.35, 0.022, 24]} />
      </mesh>

      {/* 1,450mm x 280mm Front Dozer Blade */}
      <group position={[0, 0.145, 1.08]}>
        <mesh geometry={bladeMoldboardGeo} material={mats.yellowPaint} castShadow receiveShadow />
        <mesh position={[0, -0.13, 0.06]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[1.45, 0.032, 0.045]} />
        </mesh>
        <mesh position={[0, -0.01, -0.04]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[1.24, 0.07, 0.06]} />
        </mesh>
        {[-0.35, 0.35].map((ax, idx) => (
          <group key={idx}>
            <mesh position={[ax, -0.01, -0.32]} rotation={[0.12, 0, 0]} material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.07, 0.08, 0.58]} />
            </mesh>
            <mesh position={[ax, -0.01, -0.025]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.024, 0.024, 0.095, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.08, -0.19]} rotation={[1.25, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 0.31, 10]} />
        </mesh>
        <mesh position={[0, 0.05, -0.07]} rotation={[1.25, 0, 0]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.02, 0.02, 0.21, 10]} />
        </mesh>
      </group>
    </group>
  );
}

export function PC20MR5UpperBodyColliders() {
  return (
    <>
      <CuboidCollider args={[0.62, 0.26, 0.68]} position={[0, 0.28, 0.02]} />
      <CuboidCollider args={[0.57, 0.50, 0.58]} position={[0, 1.50, -0.05]} />
    </>
  );
}

export function PC20MR5UpperBodyVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC20MR5Materials();

  const { engineHoodGeo, exhaustPipeGeo, hoseArchGeo } = useMemo(() => {
    // Tight-tail-swing sculpted MR-5 engine hood under seat (steps cleanly at z = +0.08)
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-0.65, 0.13);
    hoodShape.lineTo(0.09, 0.13);
    hoodShape.lineTo(0.07, 0.40);
    hoodShape.quadraticCurveTo(-0.20, 0.45, -0.50, 0.43);
    hoodShape.quadraticCurveTo(-0.65, 0.39, -0.65, 0.22);
    hoodShape.closePath();
    const hGeo = createSideProfileGeometry(hoodShape, 1.06, 0.025, 2);

    const exCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.36, 0.40, -0.46),
      new THREE.Vector3(0.40, 0.50, -0.58),
      new THREE.Vector3(0.43, 0.55, -0.69),
    ]);
    const exGeo = new THREE.TubeGeometry(exCurve, 10, 0.021, 10, false);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.32, 0.44),
      new THREE.Vector3(0.095, 0.50, 0.62),
      new THREE.Vector3(0.09, 0.48, 0.80),
    ]);
    const hArch = new THREE.TubeGeometry(hoseCurve, 12, 0.018, 8, false);

    return { engineHoodGeo: hGeo, exhaustPipeGeo: exGeo, hoseArchGeo: hArch };
  }, []);

  useEffect(() => {
    return () => {
      engineHoodGeo.dispose();
      exhaustPipeGeo.dispose();
      hoseArchGeo.dispose();
    };
  }, [engineHoodGeo, exhaustPipeGeo, hoseArchGeo]);

  return (
    <group>
      {/* Textured Tight-Tail Wraparound Counterweight (725mm Tail Swing Radius) */}
      <mesh position={[0, 0.20, -0.01]} material={mats.texturedCounterweight} castShadow receiveShadow>
        <cylinderGeometry args={[0.69, 0.71, 0.34, 28, 1, false, Math.PI * 0.54, Math.PI * 0.92]} />
      </mesh>
      <mesh position={[0, 0.06, 0.04]} material={mats.texturedCounterweight} castShadow receiveShadow>
        <boxGeometry args={[1.14, 0.1, 1.24]} />
      </mesh>

      {/* Faceted MR-5 Engine Hood */}
      <mesh geometry={engineHoodGeo} material={mats.yellowPaint} castShadow receiveShadow />

      {/* Walk-Through Flat Diamond-Plate Floor (top local y = 0.14 -> world Y = 0.62m) */}
      <mesh position={[0, 0.124, 0.34]} material={mats.diamondPlate} receiveShadow castShadow>
        <boxGeometry args={[1.06, 0.032, 0.64]} />
      </mesh>

      {/* Left & Right "PC20MR-5" Side Decals */}
      <mesh position={[0.558, 0.29, -0.26]} rotation={[0, Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[0.76, 0.28]} />
      </mesh>
      <mesh position={[-0.558, 0.29, -0.26]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[0.76, 0.28]} />
      </mesh>

      {/* Rear KOMATSU Badge + Cooling Louvers + Low Fuel Filler */}
      <mesh position={[0, 0.22, -0.715]} rotation={[0, Math.PI, 0]} material={mats.rearDecal}>
        <planeGeometry args={[0.68, 0.17]} />
      </mesh>
      {[-0.34, 0.34].map((vx, idx) => (
        <group key={idx} position={[vx, 0.39, -0.65]}>
          {[0, 0.036, 0.072].map((vy, row) => (
            <mesh key={row} position={[0, vy, 0]} material={mats.darkFrame}>
              <boxGeometry args={[0.18, 0.018, 0.014]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[-0.38, 0.45, -0.38]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.034, 0.034, 0.03, 12]} />
      </mesh>

      <mesh geometry={exhaustPipeGeo} material={mats.darkFrame} castShadow />

      {/* Semi-High-Back Reclining Seat & Consoles (seat top local y = 0.54 -> world Y = 1.02m) */}
      <group position={[0, 0.46, -0.14]}>
        <mesh position={[0, -0.02, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.24, 0.06, 0.26]} />
        </mesh>
        <mesh position={[0, 0.04, 0.04]} material={mats.seatVinyl} castShadow>
          <boxGeometry args={[0.42, 0.08, 0.38]} />
        </mesh>
        <mesh position={[0, 0.28, -0.13]} rotation={[-0.12, 0, 0]} material={mats.seatVinyl} castShadow>
          <boxGeometry args={[0.40, 0.42, 0.08]} />
        </mesh>

        {/* Left Pilot Control Pod & Joystick (grip UpperBody [0.295, 0.85, 0.08]) */}
        <group position={[0.295, 0.07, 0.11]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.11, 0.095, 0.28]} />
          </mesh>
          <group ref={refs.leftCabinStickRef} position={[0, 0.06, 0.11]}>
            <mesh position={[0, 0.022, 0]} material={mats.rubber}>
              <cylinderGeometry args={[0.02, 0.026, 0.045, 10]} />
            </mesh>
            <mesh position={[0, 0.125, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.01, 0.011, 0.21, 8]} />
            </mesh>
            <mesh position={[0, 0.245, 0]} material={mats.seatVinyl} castShadow>
              <cylinderGeometry args={[0.021, 0.018, 0.078, 10]} />
            </mesh>
            <object3D ref={refs.leftWorkGripRef} position={[0, 0.26, 0]} />
          </group>
          <mesh position={[0.062, 0.045, 0.14]} rotation={[0.4, 0, 0]} material={mats.safetyRed}>
            <boxGeometry args={[0.026, 0.026, 0.18]} />
          </mesh>
        </group>

        {/* Right Pilot Control Pod & Joystick (grip UpperBody [-0.295, 0.85, 0.08]) */}
        <group position={[-0.295, 0.07, 0.11]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.11, 0.095, 0.28]} />
          </mesh>
          <group ref={refs.rightCabinStickRef} position={[0, 0.06, 0.11]}>
            <mesh position={[0, 0.022, 0]} material={mats.rubber}>
              <cylinderGeometry args={[0.02, 0.026, 0.045, 10]} />
            </mesh>
            <mesh position={[0, 0.125, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.01, 0.011, 0.21, 8]} />
            </mesh>
            <mesh position={[0, 0.245, 0]} material={mats.seatVinyl} castShadow>
              <cylinderGeometry args={[0.021, 0.018, 0.078, 10]} />
            </mesh>
            <object3D ref={refs.rightWorkGripRef} position={[0, 0.26, 0]} />
          </group>
        </group>
      </group>

      {/* Slim Travel Pedestal + Twin Levers + Clear-of-Knee 3.5" Color LCD Multi-Monitor */}
      <group position={[0, 0.14, 0.44]}>
        <mesh position={[0, 0.135, 0]} rotation={[-0.12, 0, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.18, 0.27, 0.14]} />
        </mesh>
        <group ref={refs.leftTravelLeverRef} position={[0.052, 0.26, -0.05]}>
          <mesh position={[0, 0.20, 0]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.0095, 0.011, 0.40, 8]} />
          </mesh>
          <mesh position={[0, 0.41, 0]} material={mats.seatVinyl}>
            <sphereGeometry args={[0.021, 8, 8]} />
          </mesh>
          <object3D ref={refs.leftTravelGripRef} position={[0, 0.41, 0]} />
        </group>
        <group ref={refs.rightTravelLeverRef} position={[-0.052, 0.26, -0.05]}>
          <mesh position={[0, 0.20, 0]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.0095, 0.011, 0.40, 8]} />
          </mesh>
          <mesh position={[0, 0.41, 0]} material={mats.seatVinyl}>
            <sphereGeometry args={[0.021, 8, 8]} />
          </mesh>
          <object3D ref={refs.rightTravelGripRef} position={[0, 0.41, 0]} />
        </group>

        {/* Right-Front 3.5" Color LCD Multi-Monitor on Slim Stalk */}
        <mesh position={[-0.36, 0.20, 0.08]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.015, 0.018, 0.40, 8]} />
        </mesh>
        <group position={[-0.36, 0.41, 0.08]} rotation={[-0.50, 0.32, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.16, 0.12, 0.032]} />
          </mesh>
          <mesh position={[0, 0, -0.017]} rotation={[0, Math.PI, 0]} material={mats.monitorScreen}>
            <planeGeometry args={[0.135, 0.096]} />
          </mesh>
        </group>
      </group>

      {/* Signature 2-Post MR-5 ROPS/OPG Canopy (World Roof Top = 2,485mm) */}
      <group>
        {[-0.50, 0.50].map((px, idx) => (
          <group key={idx} position={[px, 1.18, -0.58]}>
            <mesh material={mats.darkFrame} castShadow>
              <cylinderGeometry args={[0.034, 0.036, 1.60, 12]} />
            </mesh>
            <mesh
              position={[px > 0 ? 0.046 : -0.046, -0.16, 0.09]}
              rotation={[0.28, 0, 0]}
              material={mats.darkFrame}
            >
              <cylinderGeometry args={[0.013, 0.013, 0.36, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.32, -0.60]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 1.00, 10]} />
        </mesh>
        <group position={[0, 1.975, -0.05]}>
          <mesh material={mats.darkFrame} castShadow receiveShadow>
            <boxGeometry args={[1.14, 0.06, 1.18]} />
          </mesh>
          <mesh position={[0, 0.012, 0.58]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[1.16, 0.048, 0.09]} />
          </mesh>
          <group position={[-0.38, -0.048, 0.50]}>
            <mesh material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.08, 0.062, 0.062]} />
            </mesh>
            <mesh position={[0, 0, 0.033]} material={mats.workLightLens}>
              <planeGeometry args={[0.064, 0.046]} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Front Boom Swing Turret + Left-Side Relocated Swing Cylinder (Signature PC20MR-5) */}
      <group position={[0, 0.32, 0.68]}>
        <mesh position={[0, 0.01, -0.04]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.28, 0.38, 0.26]} />
        </mesh>
        <mesh position={[0, 0.24, -0.05]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.20, 0.26, 0.18]} />
        </mesh>
        <mesh position={[0, -0.10, -0.04]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.046, 0.046, 0.36, 12]} />
        </mesh>
        <mesh position={[0, 0, 0.012]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.036, 0.036, 0.32, 12]} />
        </mesh>
        {/* Left-side (+X) relocated swing cylinder */}
        <mesh position={[0.24, -0.08, -0.20]} rotation={[Math.PI / 2, 0, -0.45]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.32, 10]} />
        </mesh>
        <mesh position={[0.16, -0.08, -0.05]} rotation={[Math.PI / 2, 0, -0.45]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.018, 0.018, 0.19, 10]} />
        </mesh>
      </group>

      <mesh geometry={hoseArchGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseArchGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      <object3D ref={refs.boomCylA1} position={[0, 0.58, 0.62]} />
    </group>
  );
}

export function PC20MR5BoomColliders() {
  return (
    <>
      <CuboidCollider args={[0.095, 0.12, 0.66]} position={[0, 0.48, 0.56]} rotation={[-0.72, 0, 0]} />
      <CuboidCollider args={[0.085, 0.105, 0.68]} position={[0, 0.66, 1.66]} rotation={[0.42, 0, 0]} />
    </>
  );
}

export function PC20MR5BoomVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC20MR5Materials();

  const { boomBodyGeo, leftHoseGeo, rightHoseGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.075, -0.08);
    shape.quadraticCurveTo(0.55, 0.31, 1.05, 0.78);
    shape.lineTo(2.28, 0.28);
    shape.quadraticCurveTo(2.34, 0.36, 2.29, 0.45);
    shape.lineTo(1.18, 1.00);
    shape.quadraticCurveTo(1.03, 1.08, 0.90, 0.98);
    shape.quadraticCurveTo(0.45, 0.52, -0.05, 0.10);
    shape.quadraticCurveTo(-0.10, 0.01, -0.075, -0.08);
    shape.closePath();

    const boomGeo = createSideProfileGeometry(shape, 0.15, 0.014, 2);

    const makeHose = (sideSign: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideSign * 0.084, 0.14, 0.10),
          new THREE.Vector3(sideSign * 0.088, 0.52, 0.54),
          new THREE.Vector3(sideSign * 0.090, 0.90, 1.06),
          new THREE.Vector3(sideSign * 0.084, 0.68, 1.68),
          new THREE.Vector3(sideSign * 0.080, 0.46, 2.18),
        ]),
        24,
        0.013,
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

      <mesh position={[0.094, 0.64, 1.66]} rotation={[0.42, Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[0.76, 0.13]} />
      </mesh>
      <mesh position={[-0.094, 0.64, 1.66]} rotation={[0.42, -Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[0.76, 0.13]} />
      </mesh>

      {/* Reinforced Boom Cylinder Guard */}
      <mesh position={[0, 0.68, 0.52]} rotation={[-0.65, 0, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.115, 0.026, 0.34]} />
      </mesh>

      <mesh position={[0, 0.92, 0.94]} rotation={[-0.65, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.14, 0.17, 0.16]} />
      </mesh>
      <mesh position={[0, 1.03, 1.10]} rotation={[0.35, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.14, 0.18, 0.16]} />
      </mesh>

      <mesh geometry={leftHoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={rightHoseGeo} material={mats.rubber} castShadow />
      {[
        [0, 0.49, 0.52],
        [0, 0.86, 1.06],
        [0, 0.64, 1.70],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame}>
          <boxGeometry args={[0.20, 0.034, 0.044]} />
        </mesh>
      ))}

      {/* Under-Boom Mounted Protected LED Work Light (Signature PC20MR-5) */}
      <group position={[0, 0.668, 1.26]} rotation={[0.42, 0, 0]}>
        <mesh position={[0, 0.028, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.044, 0.036, 0.042]} />
        </mesh>
        <mesh material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.072, 0.05, 0.055]} />
        </mesh>
        <mesh position={[0, 0, 0.029]} material={mats.workLightLens}>
          <planeGeometry args={[0.056, 0.038]} />
        </mesh>
      </group>

      <mesh position={[0, 0.38, 2.26]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.074, 0.074, 0.19, 14]} />
      </mesh>
      <mesh position={[0, 0.38, 2.26]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.042, 0.042, 0.22, 12]} />
      </mesh>

      <object3D ref={refs.boomCylB1} position={[0, 0.96, 1.00]} />
      <object3D ref={refs.armCylA} position={[0, 1.10, 1.10]} />
    </group>
  );
}

export function PC20MR5ArmColliders() {
  return <CuboidCollider args={[0.075, 0.68, 0.095]} position={[0, -0.64, 0]} />;
}

export function PC20MR5ArmVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC20MR5Materials();

  const { armBodyGeo, hoseGeo, linkGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.07, 0.34);
    shape.lineTo(0.05, 0.34);
    shape.lineTo(0.105, 0.025);
    shape.lineTo(0.08, -1.08);
    shape.lineTo(0.045, -1.36);
    shape.lineTo(-0.05, -1.36);
    shape.lineTo(-0.085, -1.05);
    shape.lineTo(-0.105, 0.035);
    shape.closePath();

    const armGeo = createSideProfileGeometry(shape, 0.12, 0.012, 2);

    const hGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.072, 0.13, -0.035),
        new THREE.Vector3(0.076, -0.37, 0.012),
        new THREE.Vector3(0.072, -0.90, 0.03),
      ]),
      14,
      0.012,
      8,
      false
    );

    const lGeo = new THREE.BoxGeometry(0.028, 0.038, PC20MR5_LINK_LEN);
    lGeo.translate(0, 0, PC20MR5_LINK_LEN * 0.5);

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

      <mesh position={[0.075, -0.56, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.006, 0.76, 0.028]} />
      </mesh>
      <mesh position={[-0.075, -0.56, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.006, 0.76, 0.028]} />
      </mesh>

      <mesh position={[0, -0.19, 0.12]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.11, 0.13, 0.12]} />
      </mesh>

      <mesh geometry={hoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      <mesh position={[0, -1.32, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.056, 0.056, 0.18, 14]} />
      </mesh>
      <mesh position={[0, -1.32, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.032, 0.032, 0.21, 12]} />
      </mesh>

      {/* 4-Bar Bucket Linkage */}
      <group ref={refs.linkage?.guideLinkRef} position={[0, PC20MR5_LINK_G_Y, PC20MR5_LINK_G_Z]}>
        <mesh position={[0.05, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.05, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.02, 0.02, 0.15, 10]} />
        </mesh>
      </group>

      <group ref={refs.linkage?.powerLinkRef} position={[0, -1.10, 0.285]}>
        <mesh position={[0.038, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.038, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
      </group>

      <group ref={refs.linkage?.jointPinRef} position={[0, -1.10, 0.285]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.022, 0.022, 0.15, 10]} />
        </mesh>
        <object3D ref={refs.bucketCylB} position={[0, 0, 0]} />
      </group>

      <object3D ref={refs.armCylB} position={[0, 0.31, -0.04]} />
      <object3D ref={refs.bucketCylA} position={[0, -0.19, 0.14]} />
    </group>
  );
}

export function PC20MR5BucketColliders() {
  return (
    <>
      <CuboidCollider args={[0.24, 0.03, 0.24]} position={[0, -0.45, -0.06]} friction={0.8} />
      <CuboidCollider args={[0.24, 0.14, 0.03]} position={[0, -0.31, 0.17]} friction={0.8} />
      <CuboidCollider
        args={[0.24, 0.12, 0.03]}
        position={[0, -0.12, 0.13]}
        rotation={[-0.4, 0, 0]}
        friction={0.8}
      />
      <CuboidCollider args={[0.024, 0.21, 0.24]} position={[0.24, -0.26, -0.05]} friction={0.7} />
      <CuboidCollider args={[0.024, 0.21, 0.24]} position={[-0.24, -0.26, -0.05]} friction={0.7} />
    </>
  );
}

export function PC20MR5BucketVisuals() {
  const mats = usePC20MR5Materials();

  const { cheekPlateGeo, wrapperShellGeo } = useMemo(() => {
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0.068, 0.04);
    cheekShape.lineTo(0.185, 0.095);
    cheekShape.quadraticCurveTo(0.215, -0.17, 0.165, -0.39);
    cheekShape.quadraticCurveTo(0.08, -0.48, -0.315, -0.455);
    cheekShape.lineTo(-0.235, -0.28);
    cheekShape.lineTo(-0.068, -0.012);
    cheekShape.closePath();
    const cheekGeo = createSideProfileGeometry(cheekShape, 0.022, 0.0025, 1);

    const shellShape = new THREE.Shape();
    shellShape.moveTo(0.08, -0.012);
    shellShape.lineTo(0.165, -0.125);
    shellShape.quadraticCurveTo(0.21, -0.32, 0.14, -0.43);
    shellShape.quadraticCurveTo(0.012, -0.475, -0.305, -0.455);
    shellShape.lineTo(-0.305, -0.425);
    shellShape.quadraticCurveTo(0.0, -0.44, 0.112, -0.40);
    shellShape.quadraticCurveTo(0.17, -0.31, 0.13, -0.13);
    shellShape.lineTo(0.056, -0.024);
    shellShape.closePath();
    const wrapGeo = createSideProfileGeometry(shellShape, 0.45, 0.0025, 1);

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
      <mesh position={[0.235, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />
      <mesh position={[-0.235, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />

      {[-0.07, 0.07].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.03, 0.08]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.028, 0.145, 0.195]} />
        </mesh>
      ))}
      <mesh
        position={[0, PC20MR5_BUCKET_EAR_Y, PC20MR5_BUCKET_EAR_Z]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.machinedSteel}
      >
        <cylinderGeometry args={[0.022, 0.022, 0.18, 10]} />
      </mesh>

      {[-0.14, 0, 0.14].map((rx, idx) => (
        <mesh key={idx} position={[rx, -0.35, 0.17]} rotation={[0.38, 0, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.03, 0.22, 0.017]} />
        </mesh>
      ))}

      {/* 500mm Reinforced Cutting Edge + Side Cutters + 4 Forged Digging Teeth */}
      <mesh position={[0, -0.45, -0.31]} material={mats.machinedSteel} castShadow>
        <boxGeometry args={[0.50, 0.034, 0.068]} />
      </mesh>
      {[-0.245, 0.245].map((sx, idx) => (
        <mesh key={idx} position={[sx, -0.375, -0.22]} rotation={[-0.5, 0, 0]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.022, 0.16, 0.058]} />
        </mesh>
      ))}
      {[-0.175, -0.058, 0.058, 0.175].map((tx, idx) => (
        <mesh
          key={idx}
          position={[tx, -0.455, -0.37]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.machinedSteel}
          castShadow
        >
          <coneGeometry args={[0.022, 0.09, 4]} />
        </mesh>
      ))}
    </group>
  );
}

export function PC20MR5Cylinders({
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
        tubeLength={0.84}
        rodLength={0.78}
        tubeRadius={0.038}
        rodRadius={0.024}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={armCylRef}
        tubeLength={0.90}
        rodLength={0.84}
        tubeRadius={0.036}
        rodRadius={0.022}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={bucketCylRef}
        tubeLength={0.66}
        rodLength={0.60}
        tubeRadius={0.03}
        rodRadius={0.019}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
    </>
  );
}
