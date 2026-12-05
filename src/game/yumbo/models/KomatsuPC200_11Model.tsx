import { useEffect, useMemo } from 'react';
import { CuboidCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { solveFourBarLinkage2D } from '../../../utils/kinematics';
import {
  getDiamondPlateTexture,
  getKomatsuBoomDecalTexture,
  getMr5ColorMonitorTexture,
  getPaintRoughnessTexture,
  getPc200_11RearCounterweightTexture,
  getPc200_11SidePanelTexture,
} from '../../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from '../HydraulicCylinder';
import { createSideProfileGeometry, type LinkageRefs, type YumboModelRefs } from './types';

// Komatsu PC200-11 4-bar bucket linkage constants (1:1 real-world meters)
const PC200_LINK_G_Y = -2.44;
const PC200_LINK_G_Z = 0.105;
const PC200_BUCKET_EAR_Y = 0.18;
const PC200_BUCKET_EAR_Z = 0.36;
const PC200_LINK_LEN = 0.54;

export function updatePC200_11Linkage(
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
  const eY = bucketPivot[1] + (PC200_BUCKET_EAR_Y * cosT - PC200_BUCKET_EAR_Z * sinT);
  const eZ = bucketPivot[2] + (PC200_BUCKET_EAR_Y * sinT + PC200_BUCKET_EAR_Z * cosT);

  const j = solveFourBarLinkage2D(
    PC200_LINK_G_Y,
    PC200_LINK_G_Z,
    eY,
    eZ,
    PC200_LINK_LEN,
    PC200_LINK_LEN,
    true
  );

  guideLink.rotation.x = Math.atan2(-(j.y - PC200_LINK_G_Y), j.z - PC200_LINK_G_Z);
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

function usePC200Materials() {
  const mats = useMemo(() => {
    const paintRoughnessTex = getPaintRoughnessTexture();
    const diamondPlateTex = getDiamondPlateTexture();
    const boomDecalTex = getKomatsuBoomDecalTexture();
    const sidePanelTex = getPc200_11SidePanelTexture();
    const rearCounterweightTex = getPc200_11RearCounterweightTexture();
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
      counterweightCast: new THREE.MeshStandardMaterial({
        color: '#20242b',
        roughness: 0.56,
        metalness: 0.48,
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
      rearCounterweightDecal: new THREE.MeshStandardMaterial({
        map: rearCounterweightTex,
        roughness: 0.38,
        metalness: 0.22,
      }),
      monitorScreen: new THREE.MeshStandardMaterial({
        map: monitorTex,
        emissive: '#38bdf8',
        emissiveMap: monitorTex,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.1,
      }),
      cabGlass: new THREE.MeshStandardMaterial({
        color: '#93c5fd',
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        roughness: 0.08,
        metalness: 0.25,
      }),
      safetyRed: new THREE.MeshStandardMaterial({
        color: '#dc2626',
        roughness: 0.35,
        metalness: 0.15,
      }),
      workLightLens: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#fef3c7',
        emissiveIntensity: 1.25,
        roughness: 0.15,
      }),
      amberBeacon: new THREE.MeshStandardMaterial({
        color: '#ff9e00',
        emissive: '#ff7b00',
        emissiveIntensity: 1.4,
        roughness: 0.2,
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

export function PC200_11UndercarriageColliders() {
  return (
    <>
      <CuboidCollider args={[0.30, 0.43, 2.035]} position={[1.1025, 0.435, 0]} friction={1.1} />
      <CuboidCollider args={[0.30, 0.43, 2.035]} position={[-1.1025, 0.435, 0]} friction={1.1} />
      <CuboidCollider args={[0.85, 0.32, 1.35]} position={[0, 0.62, 0]} />
    </>
  );
}

export function PC200_11UndercarriageVisuals({
  leftTrackTex,
  rightTrackTex,
}: {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
}) {
  const mats = usePC200Materials();

  const steelTrackSideGeo = useMemo(() => {
    const frameShape = new THREE.Shape();
    const halfLen = 1.605;
    const rad = 0.43;
    frameShape.moveTo(-halfLen, -rad);
    frameShape.lineTo(halfLen, -rad);
    frameShape.absarc(halfLen, 0, rad, -Math.PI / 2, Math.PI / 2, false);
    frameShape.lineTo(-halfLen, rad);
    frameShape.absarc(-halfLen, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
    return createSideProfileGeometry(frameShape, 0.58, 0.012, 2);
  }, []);

  useEffect(() => {
    return () => {
      steelTrackSideGeo.dispose();
    };
  }, [steelTrackSideGeo]);

  return (
    <group>
      {/* Heavy 600mm Steel Triple-Grouser Crawler Assemblies (2,805mm width, 4,070mm length, NO Dozer Blade) */}
      {[
        { x: 1.1025, tex: leftTrackTex },
        { x: -1.1025, tex: rightTrackTex },
      ].map((track, idx) => (
        <group key={idx} position={[track.x, 0.435, 0]}>
          <mesh geometry={steelTrackSideGeo} castShadow receiveShadow>
            <meshStandardMaterial map={track.tex} roughness={0.76} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.40, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.60, 0.06, 3.21]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>
          <mesh position={[0, -0.40, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.60, 0.06, 3.21]} />
            <meshStandardMaterial map={track.tex} roughness={0.8} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0, 1.605]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.43, 0.43, 0.60, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0, -1.605]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.43, 0.43, 0.60, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>
          {/* Heavy center track frame & rock guard */}
          <mesh position={[0, 0.03, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.62, 0.30, 2.98]} />
          </mesh>
          {/* Front idler wheel + hub */}
          <mesh position={[0, 0, 1.605]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.275, 0.275, 0.62, 14]} />
          </mesh>
          <mesh position={[0, 0, 1.605]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.12, 0.12, 0.64, 10]} />
          </mesh>
          {/* Rear sprocket & heavy final drive planetary hub */}
          <mesh position={[0, 0, -1.605]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.30, 0.30, 0.63, 14]} />
          </mesh>
          <mesh position={[0, 0, -1.605]} rotation={[0, 0, Math.PI / 2]} material={mats.counterweightCast}>
            <cylinderGeometry args={[0.185, 0.185, 0.65, 12]} />
          </mesh>
          {/* 7 Bottom rollers + 2 top carrier rollers */}
          {[-1.14, -0.76, -0.38, 0, 0.38, 0.76, 1.14].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, -0.27, rz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.105, 0.105, 0.61, 10]} />
            </mesh>
          ))}
          {[-0.60, 0.60].map((cz, cIdx) => (
            <mesh key={cIdx} position={[0, 0.27, cz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.092, 0.092, 0.605, 10]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Heavy X-Frame Carbody, Swivel Guard & Slewing Ring */}
      <mesh position={[0, 0.60, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[1.76, 0.32, 2.02]} />
      </mesh>
      <mesh position={[0, 0.90, 0]} material={mats.counterweightCast} castShadow>
        <cylinderGeometry args={[0.82, 0.88, 0.26, 24]} />
      </mesh>
      <mesh position={[0, 1.04, 0]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.74, 0.74, 0.036, 24]} />
      </mesh>
      {/* Front travel direction indicator bar */}
      <mesh position={[0, 0.45, 2.04]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[1.62, 0.15, 0.14]} />
      </mesh>
    </group>
  );
}

export function PC200_11UpperBodyColliders() {
  return (
    <>
      <CuboidCollider args={[1.36, 0.58, 2.00]} position={[0, 0.60, -0.82]} />
      <CuboidCollider args={[0.51, 0.92, 0.82]} position={[0.80, 1.10, 0.36]} />
    </>
  );
}

export function PC200_11UpperBodyVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC200Materials();

  const { engineHoodGeo, exhaustStackGeo } = useMemo(() => {
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-1.74, 0.24);
    hoodShape.lineTo(1.36, 0.24);
    hoodShape.lineTo(1.44, 0.54);
    hoodShape.lineTo(0.62, 0.58);
    hoodShape.lineTo(0.42, 1.12);
    hoodShape.quadraticCurveTo(-0.56, 1.24, -1.62, 1.12);
    hoodShape.lineTo(-1.76, 0.94);
    hoodShape.closePath();
    const hGeo = createSideProfileGeometry(hoodShape, 1.56, 0.04, 3);

    const exCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.50, 1.02, -1.60),
      new THREE.Vector3(-0.50, 1.62, -1.62),
      new THREE.Vector3(-0.50, 1.76, -1.74),
    ]);
    const exGeo = new THREE.TubeGeometry(exCurve, 12, 0.068, 12, false);

    return { engineHoodGeo: hGeo, exhaustStackGeo: exGeo };
  }, []);

  useEffect(() => {
    return () => {
      engineHoodGeo.dispose();
      exhaustStackGeo.dispose();
    };
  }, [engineHoodGeo, exhaustStackGeo]);

  return (
    <group>
      {/* Heavy Main Deck Structure (top y = 0.28, cleanly below cab floor y = 0.30) */}
      <mesh position={[0, 0.19, -0.58]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[2.70, 0.18, 3.55]} />
      </mesh>
      <mesh position={[0, 0.06, -0.58]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[2.64, 0.12, 3.48]} />
      </mesh>

      {/* Left-Rear Cowling Behind Cab (x = +0.28..+1.34, z = -2.27..-0.51, supports left decal) */}
      <mesh position={[0.81, 0.66, -1.39]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[1.06, 0.78, 1.76]} />
      </mesh>

      {/* Right-Side & Rear Engine/Pump Cowling (x = -1.36..+0.28, clear outside x = +0.33 cab wall) */}
      <group position={[-0.54, 0, -0.56]}>
        <mesh geometry={engineHoodGeo} material={mats.yellowPaint} castShadow receiveShadow />
        {/* Raised dark-gray KDPF/SCR aftertreatment vent deck */}
        <mesh position={[0.06, 1.16, -0.78]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[1.36, 0.10, 1.30]} />
        </mesh>
        {/* Side air intake louvers */}
        {[-0.60, 0.10].map((lz, idx) => (
          <group key={idx} position={[-0.825, 0.62, lz]} rotation={[0, -Math.PI / 2, 0]}>
            {[0, 0.08, 0.16].map((ly, row) => (
              <mesh key={row} position={[0, ly, 0]} material={mats.darkFrame}>
                <boxGeometry args={[0.44, 0.036, 0.022]} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Anti-slip top service walkway */}
        <mesh position={[0.06, 1.165, 0.26]} material={mats.diamondPlate} receiveShadow>
          <boxGeometry args={[1.32, 0.025, 0.74]} />
        </mesh>
      </group>

      {/* PC200-11 Side Panel Decals */}
      <mesh position={[-1.365, 0.72, -1.02]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[1.96, 0.64]} />
      </mesh>
      <mesh position={[1.345, 0.68, -1.42]} rotation={[0, Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[1.56, 0.54]} />
      </mesh>

      {/* Massive Curved Flagship Counterweight (2,830mm Tail Swing Radius) */}
      <mesh position={[0, 0.72, -2.55]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[2.72, 1.06, 0.56]} />
      </mesh>
      <mesh position={[0, 0.72, -2.835]} rotation={[0, Math.PI, 0]} material={mats.rearCounterweightDecal}>
        <planeGeometry args={[2.56, 0.96]} />
      </mesh>
      {/* Rear & Right-Side KomVision Camera Pods */}
      <mesh position={[0, 1.18, -2.79]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.16, 0.10, 0.12]} />
      </mesh>
      <mesh position={[-1.34, 1.18, -2.10]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.12, 0.10, 0.16]} />
      </mesh>

      {/* Vertical Diesel Exhaust Stack */}
      <mesh geometry={exhaustStackGeo} material={mats.darkFrame} castShadow />

      {/* Full Perimeter Tubular Safety Handrails (rooted solidly on upper engine deck) */}
      <group position={[-1.26, 1.44, -1.25]}>
        <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 1.66, 8]} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.016, 0.016, 1.66, 8]} />
        </mesh>
        {[-0.80, 0, 0.80].map((pz, idx) => (
          <mesh key={idx} position={[0, -0.06, pz]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.62, 8]} />
          </mesh>
        ))}
      </group>
      <group position={[-0.47, 1.44, -2.12]}>
        <mesh position={[0, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 1.60, 8]} />
        </mesh>
        {[-0.78, 0, 0.78].map((px, idx) => (
          <mesh key={idx} position={[px, -0.06, 0]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.62, 8]} />
          </mesh>
        ))}
      </group>

      {/* Flagship ROPS/OPG Enclosed Cab (Left Side +X = +0.80, Cab Roof 3.04m, Beacon 3.18m) */}
      <group position={[0.80, 0.16, 0.36]}>
        <mesh position={[0, 0.07, 0]} material={mats.darkFrame} castShadow receiveShadow>
          <boxGeometry args={[1.02, 0.14, 1.64]} />
        </mesh>
        <mesh position={[0, 0.13, 0]} material={mats.diamondPlate} receiveShadow>
          <boxGeometry args={[0.94, 0.02, 1.50]} />
        </mesh>

        {/* Suspension Seat & Pilot Consoles (seat top cab-local y = 0.54 -> world Y = 1.75m) */}
        <group position={[0, 0.46, -0.28]}>
          <mesh position={[0, -0.16, 0]} material={mats.darkFrame}>
            <boxGeometry args={[0.28, 0.32, 0.30]} />
          </mesh>
          <mesh position={[0, 0.04, 0.04]} material={mats.seatVinyl} castShadow>
            <boxGeometry args={[0.46, 0.08, 0.42]} />
          </mesh>
          <mesh position={[0, 0.30, -0.15]} rotation={[-0.12, 0, 0]} material={mats.seatVinyl} castShadow>
            <boxGeometry args={[0.44, 0.46, 0.08]} />
          </mesh>

          {/* Left Pilot Control Pod & Joystick (grip UpperBody [1.10, 1.01, 0.30]) */}
          <group position={[0.30, 0.07, 0.11]}>
            <mesh material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.105, 0.09, 0.28]} />
            </mesh>
            <group ref={refs.leftCabinStickRef} position={[0, 0.06, 0.11]}>
              <mesh position={[0, 0.022, 0]} material={mats.rubber}>
                <cylinderGeometry args={[0.02, 0.026, 0.045, 10]} />
              </mesh>
              <mesh position={[0, 0.125, 0]} material={mats.machinedSteel}>
                <cylinderGeometry args={[0.01, 0.011, 0.21, 8]} />
              </mesh>
              <mesh position={[0, 0.245, 0]} material={mats.seatVinyl}>
                <cylinderGeometry args={[0.021, 0.018, 0.078, 10]} />
              </mesh>
              <object3D ref={refs.leftWorkGripRef} position={[0, 0.26, 0]} />
            </group>
            <mesh position={[0.062, 0.045, 0.14]} rotation={[0.4, 0, 0]} material={mats.safetyRed}>
              <boxGeometry args={[0.026, 0.026, 0.18]} />
            </mesh>
          </group>

          {/* Right Pilot Control Pod & Joystick (grip UpperBody [0.50, 1.01, 0.30]) */}
          <group position={[-0.30, 0.07, 0.11]}>
            <mesh material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.105, 0.09, 0.28]} />
            </mesh>
            <group ref={refs.rightCabinStickRef} position={[0, 0.06, 0.11]}>
              <mesh position={[0, 0.022, 0]} material={mats.rubber}>
                <cylinderGeometry args={[0.02, 0.026, 0.045, 10]} />
              </mesh>
              <mesh position={[0, 0.125, 0]} material={mats.machinedSteel}>
                <cylinderGeometry args={[0.01, 0.011, 0.21, 8]} />
              </mesh>
              <mesh position={[0, 0.245, 0]} material={mats.seatVinyl}>
                <cylinderGeometry args={[0.021, 0.018, 0.078, 10]} />
              </mesh>
              <object3D ref={refs.rightWorkGripRef} position={[0, 0.26, 0]} />
            </group>
          </group>
        </group>

        {/* Slim Travel Pedestal + Twin Travel Levers (grips UpperBody [0.852/0.748, 0.97, 0.61]) */}
        <group position={[0, 0.14, 0.32]}>
          <mesh position={[0, 0.12, 0]} rotation={[-0.10, 0, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.16, 0.24, 0.12]} />
          </mesh>
          <group ref={refs.leftTravelLeverRef} position={[0.052, 0.24, -0.07]}>
            <mesh position={[0, 0.21, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.0095, 0.011, 0.42, 8]} />
            </mesh>
            <mesh position={[0, 0.43, 0]} material={mats.seatVinyl}>
              <sphereGeometry args={[0.021, 8, 8]} />
            </mesh>
            <object3D ref={refs.leftTravelGripRef} position={[0, 0.43, 0]} />
          </group>
          <group ref={refs.rightTravelLeverRef} position={[-0.052, 0.24, -0.07]}>
            <mesh position={[0, 0.21, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.0095, 0.011, 0.42, 8]} />
            </mesh>
            <mesh position={[0, 0.43, 0]} material={mats.seatVinyl}>
              <sphereGeometry args={[0.021, 8, 8]} />
            </mesh>
            <object3D ref={refs.rightTravelGripRef} position={[0, 0.43, 0]} />
          </group>
        </group>

        {/* Front-Right Pillar-Mounted 7-inch Multi-Monitor (clear of right leg/knee) */}
        <mesh position={[-0.40, 0.64, 0.68]} rotation={[0, -0.55, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.16, 0.026, 0.026]} />
        </mesh>
        <group position={[-0.33, 0.64, 0.60]} rotation={[-0.35, 0.36, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.19, 0.14, 0.036]} />
          </mesh>
          <mesh position={[0, 0, -0.019]} rotation={[0, Math.PI, 0]} material={mats.monitorScreen}>
            <planeGeometry args={[0.16, 0.112]} />
          </mesh>
        </group>

        {/* 4 Structural ROPS Pillars */}
        {[
          [-0.47, 0.965, 0.76],
          [0.47, 0.965, 0.76],
          [-0.47, 0.965, -0.76],
          [0.47, 0.965, -0.76],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.062, 1.65, 0.064]} />
          </mesh>
        ))}

        {/* Boarding Handrail & Side Mirror */}
        <mesh position={[0.53, 0.96, 0.60]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.015, 0.015, 0.66, 8]} />
        </mesh>
        <group position={[0.56, 1.38, 0.80]}>
          <mesh position={[-0.04, 0, -0.04]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
          </mesh>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.06, 0.20, 0.115]} />
          </mesh>
        </group>

        {/* Cab Roof, Beacon, Komtrax Antenna & Twin Work Lights */}
        <group position={[0, 1.79, 0]}>
          <mesh material={mats.darkFrame} castShadow receiveShadow>
            <boxGeometry args={[1.02, 0.08, 1.66]} />
          </mesh>
          <mesh position={[0, 0.018, 0.80]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[1.04, 0.062, 0.11]} />
          </mesh>
          {[-0.32, 0.32].map((lx, idx) => (
            <group key={idx} position={[lx, -0.06, 0.77]}>
              <mesh material={mats.darkFrame} castShadow>
                <boxGeometry args={[0.095, 0.072, 0.072]} />
              </mesh>
              <mesh position={[0, 0, 0.038]} material={mats.workLightLens}>
                <planeGeometry args={[0.076, 0.054]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.11, -0.58]} material={mats.amberBeacon}>
            <cylinderGeometry args={[0.065, 0.078, 0.13, 12]} />
          </mesh>
          <mesh position={[-0.38, 0.15, -0.64]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.011, 0.016, 0.22, 8]} />
          </mesh>
        </group>

        {/* 4 Thin Translucent Cab Window Panes */}
        <mesh position={[0, 0.96, 0.76]} material={mats.cabGlass}>
          <boxGeometry args={[0.90, 1.54, 0.012]} />
        </mesh>
        <mesh position={[0, 0.96, -0.76]} material={mats.cabGlass}>
          <boxGeometry args={[0.90, 1.54, 0.012]} />
        </mesh>
        <mesh position={[0.47, 0.96, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.012, 1.54, 1.44]} />
        </mesh>
        <mesh position={[-0.47, 0.96, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.012, 1.54, 1.44]} />
        </mesh>
      </group>

      {/* Heavy Boom Mount Bracket (x = -0.14) + Dual Forward Lower Cylinder Lugs */}
      <group position={[-0.14, 0.68, 0.85]}>
        <mesh position={[0, -0.06, -0.06]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.76, 0.76, 0.78]} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.092, 0.092, 0.82, 14]} />
        </mesh>
        {[-0.32, 0.32].map((lx, idx) => (
          <mesh key={idx} position={[lx, -0.34, 0.34]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.16, 0.28, 0.42]} />
          </mesh>
        ))}
      </group>

      {/* Dual Boom Cylinder Anchors A (symmetric ±0.32 around BOOM_PIVOT.x = -0.14) */}
      <object3D ref={refs.boomCylA1} position={[0.18, 0.34, 1.24]} />
      <object3D ref={refs.boomCylA2} position={[-0.46, 0.34, 1.24]} />
    </group>
  );
}

export function PC200_11BoomColliders() {
  return (
    <>
      <CuboidCollider args={[0.22, 0.30, 1.56]} position={[0, 1.06, 1.38]} rotation={[-0.64, 0, 0]} />
      <CuboidCollider args={[0.20, 0.25, 1.62]} position={[0, 1.26, 4.12]} rotation={[0.48, 0, 0]} />
    </>
  );
}

export function PC200_11BoomVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC200Materials();

  const { boomBodyGeo, leftPipeGeo, rightPipeGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.18, -0.18);
    shape.quadraticCurveTo(1.42, 0.62, 2.64, 1.68);
    shape.lineTo(5.68, 0.38);
    shape.quadraticCurveTo(5.78, 0.54, 5.68, 0.74);
    shape.lineTo(2.96, 2.24);
    shape.quadraticCurveTo(2.60, 2.42, 2.26, 2.22);
    shape.quadraticCurveTo(1.12, 1.18, -0.14, 0.26);
    shape.quadraticCurveTo(-0.28, 0.02, -0.18, -0.18);
    shape.closePath();

    const boomGeo = createSideProfileGeometry(shape, 0.42, 0.028, 2);

    const makePipe = (sideSign: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideSign * 0.16, 0.42, 0.28),
          new THREE.Vector3(sideSign * 0.165, 1.34, 1.36),
          new THREE.Vector3(sideSign * 0.17, 2.24, 2.66),
          new THREE.Vector3(sideSign * 0.16, 1.54, 4.18),
          new THREE.Vector3(sideSign * 0.155, 0.88, 5.44),
        ]),
        24,
        0.028,
        8,
        false
      );

    return {
      boomBodyGeo: boomGeo,
      leftPipeGeo: makePipe(1),
      rightPipeGeo: makePipe(-1),
    };
  }, []);

  useEffect(() => {
    return () => {
      boomBodyGeo.dispose();
      leftPipeGeo.dispose();
      rightPipeGeo.dispose();
    };
  }, [boomBodyGeo, leftPipeGeo, rightPipeGeo]);

  return (
    <group>
      <mesh geometry={boomBodyGeo} material={mats.yellowPaint} castShadow receiveShadow />

      {/* KOMATSU Blue Boom Decals */}
      <mesh position={[0.242, 1.28, 4.20]} rotation={[0.48, Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[1.92, 0.33]} />
      </mesh>
      <mesh position={[-0.242, 1.28, 4.20]} rotation={[0.48, -Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[1.92, 0.33]} />
      </mesh>

      {/* Elbow Reinforcement Casting, Underside Boom Cyl Lug & Arm Cylinder Bracket */}
      <mesh position={[0, 1.96, 2.74]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.48, 0.58, 0.66]} />
      </mesh>
      <mesh position={[0, 2.34, 2.78]} rotation={[0.35, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.36, 0.42, 0.38]} />
      </mesh>
      <mesh position={[0, 1.32, 2.38]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.48, 0.28, 0.32]} />
      </mesh>
      <mesh position={[0, 1.26, 2.38]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.072, 0.072, 0.76, 12]} />
      </mesh>

      <mesh geometry={leftPipeGeo} material={mats.darkFrame} castShadow />
      <mesh geometry={rightPipeGeo} material={mats.darkFrame} castShadow />
      {[
        [0, 1.28, 1.32],
        [0, 2.16, 2.66],
        [0, 1.48, 4.24],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame}>
          <boxGeometry args={[0.50, 0.078, 0.10]} />
        </mesh>
      ))}

      {/* Twin Bracketed Boom Side LED Work Lights */}
      {[-0.26, 0.26].map((lx, idx) => (
        <group key={idx} position={[lx, 1.62, 3.20]} rotation={[0.22, 0, 0]}>
          <mesh position={[lx > 0 ? -0.025 : 0.025, 0, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.05, 0.04, 0.04]} />
          </mesh>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.105, 0.115, 0.115]} />
          </mesh>
          <mesh position={[0, 0, 0.06]} material={mats.workLightLens}>
            <planeGeometry args={[0.085, 0.09]} />
          </mesh>
        </group>
      ))}

      {/* Arm Pivot Pin Boss & Pin at [0, 0.56, 5.64] */}
      <mesh position={[0, 0.56, 5.64]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.16, 0.16, 0.50, 14]} />
      </mesh>
      <mesh position={[0, 0.56, 5.64]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.09, 0.09, 0.56, 12]} />
      </mesh>

      <object3D ref={refs.boomCylB1} position={[0.32, 1.26, 2.38]} />
      <object3D ref={refs.boomCylB2} position={[-0.32, 1.26, 2.38]} />
      <object3D ref={refs.armCylA} position={[0, 2.42, 2.78]} />
    </group>
  );
}

export function PC200_11ArmColliders() {
  return <CuboidCollider args={[0.17, 1.48, 0.22]} position={[0, -1.42, 0]} />;
}

export function PC200_11ArmVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC200Materials();

  const { armBodyGeo, hoseGeo, linkGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.17, 0.76);
    shape.lineTo(0.11, 0.76);
    shape.lineTo(0.24, 0.05);
    shape.lineTo(0.18, -2.44);
    shape.lineTo(0.095, -2.98);
    shape.lineTo(-0.105, -2.98);
    shape.lineTo(-0.19, -2.40);
    shape.lineTo(-0.24, 0.07);
    shape.closePath();

    const armGeo = createSideProfileGeometry(shape, 0.29, 0.024, 2);

    const hGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.165, 0.32, -0.065),
        new THREE.Vector3(0.175, -0.84, 0.02),
        new THREE.Vector3(0.165, -2.06, 0.06),
      ]),
      14,
      0.025,
      8,
      false
    );

    const lGeo = new THREE.BoxGeometry(0.065, 0.088, PC200_LINK_LEN);
    lGeo.translate(0, 0, PC200_LINK_LEN * 0.5);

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

      <mesh position={[0.172, -1.24, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.009, 1.72, 0.066]} />
      </mesh>
      <mesh position={[-0.172, -1.24, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.009, 1.72, 0.066]} />
      </mesh>

      <mesh position={[0, -0.44, 0.26]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.25, 0.30, 0.26]} />
      </mesh>

      <mesh geometry={hoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      <mesh position={[0, -2.92, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.125, 0.125, 0.40, 14]} />
      </mesh>
      <mesh position={[0, -2.92, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.074, 0.074, 0.46, 12]} />
      </mesh>

      {/* 4-Bar Bucket Linkage */}
      <group ref={refs.linkage?.guideLinkRef} position={[0, PC200_LINK_G_Y, PC200_LINK_G_Z]}>
        <mesh position={[0.115, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.115, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.044, 0.044, 0.35, 10]} />
        </mesh>
      </group>

      <group ref={refs.linkage?.powerLinkRef} position={[0, -2.44, 0.645]}>
        <mesh position={[0.084, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.084, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
      </group>

      <group ref={refs.linkage?.jointPinRef} position={[0, -2.44, 0.645]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.048, 0.048, 0.35, 10]} />
        </mesh>
        <object3D ref={refs.bucketCylB} position={[0, 0, 0]} />
      </group>

      <object3D ref={refs.armCylB} position={[0, 0.72, -0.10]} />
      <object3D ref={refs.bucketCylA} position={[0, -0.44, 0.30]} />
    </group>
  );
}

export function PC200_11BucketColliders() {
  return (
    <>
      <CuboidCollider args={[0.56, 0.068, 0.62]} position={[0, -1.04, -0.15]} friction={0.8} />
      <CuboidCollider args={[0.56, 0.33, 0.068]} position={[0, -0.72, 0.44]} friction={0.8} />
      <CuboidCollider
        args={[0.56, 0.31, 0.068]}
        position={[0, -0.27, 0.31]}
        rotation={[-0.4, 0, 0]}
        friction={0.8}
      />
      <CuboidCollider args={[0.052, 0.51, 0.62]} position={[0.56, -0.62, -0.14]} friction={0.7} />
      <CuboidCollider args={[0.052, 0.51, 0.62]} position={[-0.56, -0.62, -0.14]} friction={0.7} />
    </>
  );
}

export function PC200_11BucketVisuals() {
  const mats = usePC200Materials();

  const { cheekPlateGeo, wrapperShellGeo } = useMemo(() => {
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0.17, 0.10);
    cheekShape.lineTo(0.45, 0.21);
    cheekShape.quadraticCurveTo(0.53, -0.41, 0.40, -0.92);
    cheekShape.quadraticCurveTo(0.19, -1.13, -0.77, -1.06);
    cheekShape.lineTo(-0.57, -0.68);
    cheekShape.lineTo(-0.17, -0.025);
    cheekShape.closePath();
    const cheekGeo = createSideProfileGeometry(cheekShape, 0.05, 0.004, 1);

    const shellShape = new THREE.Shape();
    shellShape.moveTo(0.19, -0.025);
    shellShape.lineTo(0.41, -0.29);
    shellShape.quadraticCurveTo(0.52, -0.75, 0.36, -1.02);
    shellShape.quadraticCurveTo(0.025, -1.12, -0.75, -1.06);
    shellShape.lineTo(-0.75, -1.00);
    shellShape.quadraticCurveTo(0.0, -1.04, 0.27, -0.96);
    shellShape.quadraticCurveTo(0.42, -0.73, 0.33, -0.30);
    shellShape.lineTo(0.15, -0.045);
    shellShape.closePath();
    const wrapGeo = createSideProfileGeometry(shellShape, 1.045, 0.004, 1);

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
      <mesh position={[0.542, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />
      <mesh position={[-0.542, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />

      {[-0.165, 0.165].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.065, 0.19]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.065, 0.34, 0.45]} />
        </mesh>
      ))}
      <mesh
        position={[0, PC200_BUCKET_EAR_Y, PC200_BUCKET_EAR_Z]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.machinedSteel}
      >
        <cylinderGeometry args={[0.05, 0.05, 0.42, 10]} />
      </mesh>

      {[-0.32, 0, 0.32].map((rx, idx) => (
        <mesh key={idx} position={[rx, -0.83, 0.43]} rotation={[0.38, 0, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.068, 0.54, 0.04]} />
        </mesh>
      ))}

      {/* 1,170mm Heavy Cutting Edge + Bolted Side Cutters + 5 Komatsu K-Series Digging Teeth */}
      <mesh position={[0, -1.04, -0.75]} material={mats.machinedSteel} castShadow>
        <boxGeometry args={[1.17, 0.084, 0.17]} />
      </mesh>
      {[-0.575, 0.575].map((sx, idx) => (
        <mesh key={idx} position={[sx, -0.87, -0.54]} rotation={[-0.5, 0, 0]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.048, 0.40, 0.14]} />
        </mesh>
      ))}
      {[-0.44, -0.22, 0, 0.22, 0.44].map((tx, idx) => (
        <mesh
          key={idx}
          position={[tx, -1.045, -0.90]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.machinedSteel}
          castShadow
        >
          <coneGeometry args={[0.056, 0.23, 4]} />
        </mesh>
      ))}
    </group>
  );
}

export function PC200_11Cylinders({
  boomCylRef1,
  boomCylRef2,
  armCylRef,
  bucketCylRef,
}: {
  boomCylRef1: React.RefObject<HydraulicCylinderHandle>;
  boomCylRef2?: React.RefObject<HydraulicCylinderHandle>;
  armCylRef: React.RefObject<HydraulicCylinderHandle>;
  bucketCylRef: React.RefObject<HydraulicCylinderHandle>;
}) {
  return (
    <>
      <HydraulicCylinder
        ref={boomCylRef1}
        tubeLength={1.84}
        rodLength={1.74}
        tubeRadius={0.088}
        rodRadius={0.056}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={boomCylRef2}
        tubeLength={1.84}
        rodLength={1.74}
        tubeRadius={0.088}
        rodRadius={0.056}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={armCylRef}
        tubeLength={2.24}
        rodLength={2.1}
        tubeRadius={0.09}
        rodRadius={0.058}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={bucketCylRef}
        tubeLength={1.48}
        rodLength={1.38}
        tubeRadius={0.075}
        rodRadius={0.048}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
    </>
  );
}
