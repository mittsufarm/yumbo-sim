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
  getPc350lc11SidePanelTexture,
} from '../../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from '../HydraulicCylinder';
import { createSideProfileGeometry, type LinkageRefs, type YumboModelRefs } from './types';

// Komatsu PC350LC-11 4-bar bucket linkage constants (1:1 real-world meters)
const PC350_LINK_G_Y = -2.66;
const PC350_LINK_G_Z = 0.115;
const PC350_BUCKET_EAR_Y = 0.2;
const PC350_BUCKET_EAR_Z = 0.39;
const PC350_LINK_LEN = 0.59;

export function updatePC350LC11Linkage(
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
  const eY = bucketPivot[1] + (PC350_BUCKET_EAR_Y * cosT - PC350_BUCKET_EAR_Z * sinT);
  const eZ = bucketPivot[2] + (PC350_BUCKET_EAR_Y * sinT + PC350_BUCKET_EAR_Z * cosT);

  const j = solveFourBarLinkage2D(
    PC350_LINK_G_Y,
    PC350_LINK_G_Z,
    eY,
    eZ,
    PC350_LINK_LEN,
    PC350_LINK_LEN,
    true
  );

  guideLink.rotation.x = Math.atan2(-(j.y - PC350_LINK_G_Y), j.z - PC350_LINK_G_Z);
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

function usePC350Materials() {
  const mats = useMemo(() => {
    const paintRoughnessTex = getPaintRoughnessTexture();
    const diamondPlateTex = getDiamondPlateTexture();
    const boomDecalTex = getKomatsuBoomDecalTexture();
    const sidePanelTex = getPc350lc11SidePanelTexture();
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
        roughness: 0.82,
        metalness: 0.05,
      }),
      bucketSteel: new THREE.MeshStandardMaterial({
        color: STEEL_DARK,
        roughness: 0.52,
        metalness: 0.68,
      }),
      machinedSteel: new THREE.MeshStandardMaterial({
        color: STEEL_MACHINED,
        roughness: 0.24,
        metalness: 0.9,
      }),
      diamondPlate: new THREE.MeshStandardMaterial({
        color: '#343942',
        map: diamondPlateTex,
        roughness: 0.52,
        metalness: 0.66,
      }),
      boomDecal: new THREE.MeshStandardMaterial({
        map: boomDecalTex,
        transparent: true,
        roughness: 0.38,
        metalness: 0.12,
      }),
      sideDecal: new THREE.MeshStandardMaterial({
        map: sidePanelTex,
        roughness: 0.36,
        metalness: 0.14,
      }),
      rearCounterweightDecal: new THREE.MeshStandardMaterial({
        map: rearCounterweightTex,
        roughness: 0.42,
        metalness: 0.2,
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
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  return mats;
}

export function PC350LC11UndercarriageColliders() {
  return (
    <>
      <CuboidCollider args={[0.3, 0.49, 2.477]} position={[1.295, 0.495, 0]} friction={1.15} />
      <CuboidCollider args={[0.3, 0.49, 2.477]} position={[-1.295, 0.495, 0]} friction={1.15} />
      <CuboidCollider args={[0.98, 0.36, 1.6]} position={[0, 0.72, 0]} />
    </>
  );
}

export function PC350LC11UndercarriageVisuals({
  leftTrackTex,
  rightTrackTex,
}: {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
}) {
  const mats = usePC350Materials();

  const steelTrackSideGeo = useMemo(() => {
    const frameShape = new THREE.Shape();
    const halfLen = 1.9875;
    const rad = 0.49;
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
      {/* Heavy 600mm LC Steel Triple-Grouser Crawlers (3,190mm width, 4,955mm length, 8 Bottom + 2 Carrier Rollers) */}
      {[
        { x: 1.295, tex: leftTrackTex, stepSign: 1 },
        { x: -1.295, tex: rightTrackTex, stepSign: -1 },
      ].map((track, idx) => (
        <group key={idx} position={[track.x, 0.495, 0]}>
          <mesh geometry={steelTrackSideGeo} castShadow receiveShadow>
            <meshStandardMaterial map={track.tex} roughness={0.76} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.455, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.068, 3.975]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>
          <mesh position={[0, -0.455, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.068, 3.975]} />
            <meshStandardMaterial map={track.tex} roughness={0.8} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0, 1.9875]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.49, 0.49, 0.6, 18]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0, -1.9875]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.49, 0.49, 0.6, 18]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>

          {/* Heavy center track frame & full-length rock roller guard */}
          <mesh position={[0, 0.03, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.64, 0.36, 3.68]} />
          </mesh>
          <mesh position={[0, -0.22, 0]} material={mats.counterweightCast} castShadow>
            <boxGeometry args={[0.66, 0.16, 3.16]} />
          </mesh>

          {/* Boarding stirrup steps */}
          <mesh position={[track.stepSign * 0.35, -0.1, 0.22]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.1, 0.06, 0.6]} />
          </mesh>

          {/* Front idler wheel + hub */}
          <mesh position={[0, 0, 1.9875]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.31, 0.31, 0.64, 14]} />
          </mesh>
          <mesh position={[0, 0, 1.9875]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.135, 0.135, 0.66, 10]} />
          </mesh>

          {/* Rear sprocket & heavy planetary final drive hub */}
          <mesh position={[0, 0, -1.9875]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.34, 0.34, 0.65, 14]} />
          </mesh>
          <mesh position={[0, 0, -1.9875]} rotation={[0, 0, Math.PI / 2]} material={mats.counterweightCast}>
            <cylinderGeometry args={[0.21, 0.21, 0.68, 12]} />
          </mesh>

          {/* 8 Bottom track rollers + 2 top carrier rollers */}
          {[-1.4, -1.0, -0.6, -0.2, 0.2, 0.6, 1.0, 1.4].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, -0.31, rz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.118, 0.118, 0.62, 10]} />
            </mesh>
          ))}
          {[-0.72, 0.72].map((cz, cIdx) => (
            <mesh key={cIdx} position={[0, 0.31, cz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.102, 0.102, 0.615, 10]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Heavy X-Frame Carbody, Swivel Guard & Slewing Ring */}
      <mesh position={[0, 0.68, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[2.06, 0.38, 2.38]} />
      </mesh>
      <mesh position={[0, 1.02, 0]} material={mats.counterweightCast} castShadow>
        <cylinderGeometry args={[0.92, 0.98, 0.28, 24]} />
      </mesh>
      <mesh position={[0, 1.18, 0]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.84, 0.84, 0.04, 24]} />
      </mesh>
      {/* Front travel direction indicator bar (mounted flush on carbody front) */}
      <mesh position={[0, 0.56, 1.24]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[2.06, 0.18, 0.16]} />
      </mesh>
    </group>
  );
}

export function PC350LC11UpperBodyColliders() {
  return (
    <>
      <CuboidCollider args={[1.5, 0.64, 2.28]} position={[0, 0.68, -0.96]} />
      <CuboidCollider args={[0.54, 0.96, 0.86]} position={[0.92, 1.16, 0.44]} />
    </>
  );
}

export function PC350LC11UpperBodyVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC350Materials();

  const { engineHoodGeo, exhaustStackGeo } = useMemo(() => {
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-2.0, 0.28);
    hoodShape.lineTo(1.56, 0.28);
    hoodShape.lineTo(1.66, 0.6);
    hoodShape.lineTo(0.72, 0.66);
    hoodShape.lineTo(0.48, 1.24);
    hoodShape.quadraticCurveTo(-0.68, 1.38, -1.88, 1.24);
    hoodShape.lineTo(-2.04, 1.04);
    hoodShape.closePath();
    const hGeo = createSideProfileGeometry(hoodShape, 1.76, 0.045, 3);

    const exCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, 1.14, -1.88),
      new THREE.Vector3(-0.62, 1.82, -1.9),
      new THREE.Vector3(-0.62, 1.98, -2.04),
    ]);
    const exGeo = new THREE.TubeGeometry(exCurve, 12, 0.078, 12, false);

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
      {/* Heavy Main Revolving Frame Deck (top y = 0.36, cleanly below cab floor y = 0.38) */}
      <mesh position={[0, 0.26, -0.76]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[2.98, 0.2, 4.18]} />
      </mesh>
      <mesh position={[0, 0.08, -0.76]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[2.9, 0.14, 4.1]} />
      </mesh>

      {/* Left-Rear Cowling Behind Cab (x = +0.34..+1.48, z = -2.80..-0.52) */}
      <mesh position={[0.91, 0.78, -1.66]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[1.14, 0.88, 2.28]} />
      </mesh>

      {/* Right-Side & Rear Engine/Pump Cowling (x = -1.505..+0.345, clear outside +0.40 cab wall) */}
      <group position={[-0.58, 0, -0.76]}>
        <mesh geometry={engineHoodGeo} material={mats.yellowPaint} castShadow receiveShadow />
        {/* Raised dark-gray KDPF/SCR aftertreatment vent deck */}
        <mesh position={[0.04, 1.29, -0.84]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[1.56, 0.11, 1.44]} />
        </mesh>
        {/* Air intake pre-cleaner stack beside exhaust */}
        <mesh position={[-0.54, 1.38, -1.16]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.082, 0.074, 0.36, 12]} />
        </mesh>
        {/* Side air intake louvers */}
        {[-0.72, 0.16].map((lz, idx) => (
          <group key={idx} position={[-0.928, 0.72, lz]} rotation={[0, -Math.PI / 2, 0]}>
            {[0, 0.085, 0.17].map((ly, row) => (
              <mesh key={row} position={[0, ly, 0]} material={mats.darkFrame}>
                <boxGeometry args={[0.48, 0.04, 0.024]} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Anti-slip top service walkway */}
        <mesh position={[0.04, 1.295, 0.34]} material={mats.diamondPlate}>
          <boxGeometry args={[1.48, 0.025, 0.88]} />
        </mesh>
      </group>

      {/* PC350LC-11 Side Panel Decals */}
      <mesh position={[-1.512, 0.82, -1.32]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[2.18, 0.68]} />
      </mesh>
      <mesh position={[1.485, 0.8, -1.68]} rotation={[0, Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[1.82, 0.62]} />
      </mesh>

      {/* Heavy Sloped Rear Counterweight (3,445mm Tail Swing Radius) */}
      <mesh position={[0, 0.84, -3.11]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[3.0, 1.18, 0.66]} />
      </mesh>
      <mesh position={[0, 0.84, -3.445]} rotation={[0, Math.PI, 0]} material={mats.rearCounterweightDecal}>
        <planeGeometry args={[2.84, 1.06]} />
      </mesh>

      {/* KomVision Camera Pods (Rear, RH, LH) */}
      <mesh position={[0, 1.36, -3.4]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.18, 0.11, 0.13]} />
      </mesh>
      <mesh position={[-1.48, 1.36, -2.6]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.13, 0.11, 0.18]} />
      </mesh>
      <mesh position={[1.46, 1.36, -2.6]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.13, 0.11, 0.18]} />
      </mesh>

      {/* Vertical Diesel Exhaust Stack */}
      <mesh geometry={exhaustStackGeo} material={mats.darkFrame} castShadow />

      {/* Dual-Tier Tubular Safety Handrails (上下2段安全手すり, rooted solidly on upper deck) */}
      <group position={[-1.4, 1.56, -1.56]}>
        <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 1.9, 8]} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.018, 0.018, 1.9, 8]} />
        </mesh>
        {[-0.92, 0, 0.92].map((pz, idx) => (
          <mesh key={idx} position={[0, -0.06, pz]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.68, 8]} />
          </mesh>
        ))}
      </group>
      <group position={[-0.52, 1.56, -2.66]}>
        <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 1.82, 8]} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.018, 0.018, 1.82, 8]} />
        </mesh>
        {[-0.88, 0, 0.88].map((px, idx) => (
          <mesh key={idx} position={[px, -0.06, 0]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.68, 8]} />
          </mesh>
        ))}
      </group>

      {/* Large ROPS/OPG Enclosed Cab (Left Side +X = +0.92, Cab Roof World Y = 3,285mm) */}
      <group position={[0.92, 0.24, 0.44]}>
        <mesh position={[0, 0.07, 0]} material={mats.darkFrame} castShadow receiveShadow>
          <boxGeometry args={[1.04, 0.14, 1.68]} />
        </mesh>
        <mesh position={[0, 0.12, 0]} material={mats.diamondPlate} receiveShadow>
          <boxGeometry args={[0.96, 0.04, 1.52]} />
        </mesh>

        {/* Suspension Seat & Joysticks (seat top cab-local 0.54 -> upperBody 0.78, world Y = 1.98m) */}
        <group position={[0, 0.46, -0.28]}>
          <mesh position={[0, -0.16, 0]} material={mats.darkFrame}>
            <boxGeometry args={[0.28, 0.32, 0.3]} />
          </mesh>
          <mesh position={[0, 0.04, 0.04]} material={mats.seatVinyl} castShadow>
            <boxGeometry args={[0.46, 0.08, 0.42]} />
          </mesh>
          <mesh position={[0, 0.3, -0.15]} rotation={[-0.12, 0, 0]} material={mats.seatVinyl} castShadow>
            <boxGeometry args={[0.44, 0.46, 0.08]} />
          </mesh>

          {/* Left Pilot Pod & Joystick (grip UpperBody [1.22, 1.09, 0.38]) */}
          <group position={[0.3, 0.07, 0.11]}>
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

          {/* Right Pilot Pod & Joystick (grip UpperBody [0.62, 1.09, 0.38]) */}
          <group position={[-0.3, 0.07, 0.11]}>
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

        {/* Slim Travel Pedestal + Twin Travel Levers (grips UpperBody [0.972/0.868, 1.05, 0.69]) */}
        <group position={[0, 0.14, 0.32]}>
          <mesh position={[0, 0.12, 0]} rotation={[-0.1, 0, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.16, 0.24, 0.12]} />
          </mesh>
          <group ref={refs.leftTravelLeverRef} position={[0.052, 0.24, -0.07]}>
            <mesh position={[0, 0.21, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.0095, 0.011, 0.42, 8]} />
            </mesh>
            <mesh position={[0, 0.43, 0]} material={mats.seatVinyl}>
              <cylinderGeometry args={[0.022, 0.019, 0.07, 8]} />
            </mesh>
            <object3D ref={refs.leftTravelGripRef} position={[0, 0.43, 0]} />
          </group>
          <group ref={refs.rightTravelLeverRef} position={[-0.052, 0.24, -0.07]}>
            <mesh position={[0, 0.21, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.0095, 0.011, 0.42, 8]} />
            </mesh>
            <mesh position={[0, 0.43, 0]} material={mats.seatVinyl}>
              <cylinderGeometry args={[0.022, 0.019, 0.07, 8]} />
            </mesh>
            <object3D ref={refs.rightTravelGripRef} position={[0, 0.43, 0]} />
          </group>
        </group>

        {/* Front-Right Pillar-Mounted 7-inch Multi-Monitor */}
        <mesh position={[-0.41, 0.64, 0.7]} rotation={[0, -0.55, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.16, 0.026, 0.026]} />
        </mesh>
        <group position={[-0.34, 0.64, 0.62]} rotation={[-0.35, 0.36, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.19, 0.14, 0.036]} />
          </mesh>
          <mesh position={[0, 0, -0.019]} rotation={[0, Math.PI, 0]} material={mats.monitorScreen}>
            <planeGeometry args={[0.16, 0.112]} />
          </mesh>
        </group>

        {/* Cab Structural ROPS Frame Pillars */}
        {[
          [0.48, 0.97, 0.78],
          [-0.48, 0.97, 0.78],
          [0.48, 0.97, -0.78],
          [-0.48, 0.97, -0.78],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.064, 1.66, 0.066]} />
          </mesh>
        ))}

        {/* Exterior Yellow Lower Cab Skirts (outside ±0.48 cab interior) */}
        <mesh position={[0.505, 0.36, -0.02]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.045, 0.44, 1.62]} />
        </mesh>
        <mesh position={[-0.505, 0.36, -0.02]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.045, 0.44, 1.62]} />
        </mesh>
        <mesh position={[0, 0.36, -0.82]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[1.0, 0.44, 0.05]} />
        </mesh>

        {/* Boarding Handrail & Rearview Mirror */}
        <mesh position={[0.54, 0.98, 0.6]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.015, 0.015, 0.66, 8]} />
        </mesh>
        <group position={[0.57, 1.4, 0.82]}>
          <mesh position={[-0.04, 0, -0.04]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
          </mesh>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.06, 0.2, 0.115]} />
          </mesh>
        </group>

        {/* Cab Roof, Beacon, Komtrax Antenna & Twin Work Lights (World Top = 3,285mm) */}
        <group position={[0, 1.805, 0]}>
          <mesh material={mats.darkFrame} castShadow receiveShadow>
            <boxGeometry args={[1.04, 0.08, 1.68]} />
          </mesh>
          <mesh position={[0, 0.018, 0.82]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[1.06, 0.062, 0.11]} />
          </mesh>
          {[-0.32, 0.32].map((lx, idx) => (
            <group key={idx} position={[lx, -0.06, 0.79]}>
              <mesh material={mats.darkFrame} castShadow>
                <boxGeometry args={[0.095, 0.072, 0.072]} />
              </mesh>
              <mesh position={[0, 0, 0.038]} material={mats.workLightLens}>
                <planeGeometry args={[0.076, 0.054]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.11, -0.58]} material={mats.amberBeacon}>
            <cylinderGeometry args={[0.068, 0.082, 0.14, 12]} />
          </mesh>
          <mesh position={[-0.38, 0.16, -0.64]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.012, 0.018, 0.24, 8]} />
          </mesh>
        </group>

        {/* 4 Thin Translucent Cab Window Panes */}
        <mesh position={[0, 0.97, 0.78]} material={mats.cabGlass}>
          <boxGeometry args={[0.92, 1.56, 0.012]} />
        </mesh>
        <mesh position={[0, 0.97, -0.78]} material={mats.cabGlass}>
          <boxGeometry args={[0.92, 1.56, 0.012]} />
        </mesh>
        <mesh position={[0.48, 0.97, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.012, 1.56, 1.48]} />
        </mesh>
        <mesh position={[-0.48, 0.97, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.012, 1.56, 1.48]} />
        </mesh>
      </group>

      {/* Heavy Boom Mount Bracket (x = -0.14) + Dual Forward Lower Cylinder Lugs */}
      <group position={[-0.14, 0.76, 0.92]}>
        <mesh position={[0, -0.07, -0.06]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.84, 0.84, 0.86]} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.102, 0.102, 0.9, 14]} />
        </mesh>
        {[-0.36, 0.36].map((lx, idx) => (
          <mesh key={idx} position={[lx, -0.38, 0.4]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.18, 0.32, 0.46]} />
          </mesh>
        ))}
      </group>

      {/* Dual Boom Cylinder Anchors A (symmetric ±0.36 around BOOM_PIVOT.x = -0.14) */}
      <object3D ref={refs.boomCylA1} position={[0.22, 0.38, 1.36]} />
      <object3D ref={refs.boomCylA2} position={[-0.5, 0.38, 1.36]} />
    </group>
  );
}

export function PC350LC11BoomColliders() {
  return (
    <>
      <CuboidCollider args={[0.24, 0.34, 1.78]} position={[0, 1.2, 1.56]} rotation={[-0.64, 0, 0]} />
      <CuboidCollider args={[0.22, 0.28, 1.84]} position={[0, 1.42, 4.7]} rotation={[0.48, 0, 0]} />
    </>
  );
}

export function PC350LC11BoomVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC350Materials();

  const { boomBodyGeo, leftPipeGeo, rightPipeGeo } = useMemo(() => {
    // Heavy 6.48m boom ending at ARM_PIVOT = [0, 0.62, 6.45]
    const shape = new THREE.Shape();
    shape.moveTo(-0.2, -0.22);
    shape.quadraticCurveTo(1.62, 0.72, 3.02, 1.92);
    shape.lineTo(6.5, 0.42);
    shape.quadraticCurveTo(6.62, 0.6, 6.5, 0.82);
    shape.lineTo(3.38, 2.58);
    shape.quadraticCurveTo(2.98, 2.78, 2.58, 2.56);
    shape.quadraticCurveTo(1.28, 1.36, -0.16, 0.3);
    shape.quadraticCurveTo(-0.32, 0.02, -0.2, -0.22);
    shape.closePath();

    const boomGeo = createSideProfileGeometry(shape, 0.46, 0.032, 2);

    const makePipe = (sideSign: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideSign * 0.18, 0.46, 0.32),
          new THREE.Vector3(sideSign * 0.185, 1.52, 1.54),
          new THREE.Vector3(sideSign * 0.19, 2.58, 3.02),
          new THREE.Vector3(sideSign * 0.18, 1.76, 4.78),
          new THREE.Vector3(sideSign * 0.175, 1.0, 6.22),
        ]),
        24,
        0.032,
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
      <mesh position={[0.266, 1.46, 4.8]} rotation={[0.48, Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[2.16, 0.36]} />
      </mesh>
      <mesh position={[-0.266, 1.46, 4.8]} rotation={[0.48, -Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[2.16, 0.36]} />
      </mesh>

      {/* Elbow Reinforcement Casting, Underside Boom Cyl Lug & Arm Cylinder Bracket */}
      <mesh position={[0, 2.24, 3.12]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.54, 0.64, 0.74]} />
      </mesh>
      <mesh position={[0, 2.66, 3.16]} rotation={[0.35, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.4, 0.46, 0.42]} />
      </mesh>
      <mesh position={[0, 1.5, 2.72]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.54, 0.32, 0.36]} />
      </mesh>
      <mesh position={[0, 1.44, 2.72]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.082, 0.082, 0.86, 12]} />
      </mesh>

      <mesh geometry={leftPipeGeo} material={mats.darkFrame} castShadow />
      <mesh geometry={rightPipeGeo} material={mats.darkFrame} castShadow />
      {[
        [0, 1.46, 1.5],
        [0, 2.48, 3.04],
        [0, 1.7, 4.84],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame}>
          <boxGeometry args={[0.56, 0.088, 0.11]} />
        </mesh>
      ))}

      {/* Twin Bracketed Boom Side LED Work Lights */}
      {[-0.29, 0.29].map((lx, idx) => (
        <group key={idx} position={[lx, 1.84, 3.66]} rotation={[0.22, 0, 0]}>
          <mesh position={[lx > 0 ? -0.025 : 0.025, 0, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.055, 0.045, 0.045]} />
          </mesh>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.12, 0.13, 0.13]} />
          </mesh>
          <mesh position={[0, 0, 0.068]} material={mats.workLightLens}>
            <planeGeometry args={[0.095, 0.1]} />
          </mesh>
        </group>
      ))}

      {/* Arm Pivot Pin Boss & Pin at [0, 0.62, 6.45] */}
      <mesh position={[0, 0.62, 6.45]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.18, 0.18, 0.56, 14]} />
      </mesh>
      <mesh position={[0, 0.62, 6.45]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.102, 0.102, 0.64, 12]} />
      </mesh>

      <object3D ref={refs.boomCylB1} position={[0.36, 1.44, 2.72]} />
      <object3D ref={refs.boomCylB2} position={[-0.36, 1.44, 2.72]} />
      <object3D ref={refs.armCylA} position={[0, 2.76, 3.16]} />
    </group>
  );
}

export function PC350LC11ArmColliders() {
  return <CuboidCollider args={[0.19, 1.62, 0.24]} position={[0, -1.54, 0]} />;
}

export function PC350LC11ArmVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC350Materials();

  const { armBodyGeo, hoseGeo, linkGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.19, 0.84);
    shape.lineTo(0.125, 0.84);
    shape.lineTo(0.26, 0.05);
    shape.lineTo(0.2, -2.66);
    shape.lineTo(0.105, -3.24);
    shape.lineTo(-0.115, -3.24);
    shape.lineTo(-0.21, -2.62);
    shape.lineTo(-0.26, 0.08);
    shape.closePath();

    const armGeo = createSideProfileGeometry(shape, 0.32, 0.026, 2);

    const hGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.185, 0.36, -0.07),
        new THREE.Vector3(0.195, -0.92, 0.025),
        new THREE.Vector3(0.185, -2.24, 0.065),
      ]),
      14,
      0.028,
      8,
      false
    );

    const lGeo = new THREE.BoxGeometry(0.074, 0.1, PC350_LINK_LEN);
    lGeo.translate(0, 0, PC350_LINK_LEN * 0.5);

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

      <mesh position={[0.192, -1.36, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.01, 1.88, 0.074]} />
      </mesh>
      <mesh position={[-0.192, -1.36, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.01, 1.88, 0.074]} />
      </mesh>

      <mesh position={[0, -0.48, 0.29]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.28, 0.33, 0.29]} />
      </mesh>

      <mesh geometry={hoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      {/* Heavy Bucket Pivot Boss at [0, -3.18, 0] */}
      <mesh position={[0, -3.18, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.142, 0.142, 0.45, 14]} />
      </mesh>
      <mesh position={[0, -3.18, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.084, 0.084, 0.52, 12]} />
      </mesh>

      <group ref={refs.linkage?.guideLinkRef} position={[0, PC350_LINK_G_Y, PC350_LINK_G_Z]}>
        <mesh position={[0.13, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.13, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.05, 0.05, 0.4, 10]} />
        </mesh>
      </group>

      <group ref={refs.linkage?.powerLinkRef} position={[0, -2.66, 0.705]}>
        <mesh position={[0.095, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.095, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
      </group>

      <group ref={refs.linkage?.jointPinRef} position={[0, -2.66, 0.705]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.054, 0.054, 0.4, 10]} />
        </mesh>
        <object3D ref={refs.bucketCylB} position={[0, 0, 0]} />
      </group>

      <object3D ref={refs.armCylB} position={[0, 0.8, -0.11]} />
      <object3D ref={refs.bucketCylA} position={[0, -0.48, 0.33]} />
    </group>
  );
}

export function PC350LC11BucketColliders() {
  return (
    <>
      <CuboidCollider args={[0.7, 0.08, 0.72]} position={[0, -1.22, -0.18]} friction={0.8} />
      <CuboidCollider args={[0.7, 0.38, 0.08]} position={[0, -0.84, 0.52]} friction={0.8} />
      <CuboidCollider
        args={[0.7, 0.36, 0.08]}
        position={[0, -0.32, 0.36]}
        rotation={[-0.4, 0, 0]}
        friction={0.8}
      />
      <CuboidCollider args={[0.06, 0.6, 0.72]} position={[0.7, -0.72, -0.16]} friction={0.7} />
      <CuboidCollider args={[0.06, 0.6, 0.72]} position={[-0.7, -0.72, -0.16]} friction={0.7} />
    </>
  );
}

export function PC350LC11BucketVisuals() {
  const mats = usePC350Materials();

  const { cheekPlateGeo, wrapperShellGeo } = useMemo(() => {
    const cheek = new THREE.Shape();
    cheek.moveTo(0.2, 0.12);
    cheek.lineTo(0.52, 0.25);
    cheek.quadraticCurveTo(0.62, -0.48, 0.47, -1.08);
    cheek.quadraticCurveTo(0.22, -1.32, -0.9, -1.24);
    cheek.lineTo(-0.67, -0.8);
    cheek.lineTo(-0.2, -0.03);
    cheek.closePath();

    const cGeo = createSideProfileGeometry(cheek, 0.058, 0.005, 1);

    const shell = new THREE.Shape();
    shell.moveTo(0.22, -0.03);
    shell.lineTo(0.48, -0.34);
    shell.quadraticCurveTo(0.61, -0.88, 0.42, -1.2);
    shell.quadraticCurveTo(0.03, -1.31, -0.88, -1.24);
    shell.lineTo(-0.88, -1.17);
    shell.quadraticCurveTo(0.0, -1.22, 0.32, -1.12);
    shell.quadraticCurveTo(0.49, -0.85, 0.39, -0.35);
    shell.lineTo(0.17, -0.055);
    shell.closePath();
    const wGeo = createSideProfileGeometry(shell, 1.32, 0.005, 1);

    return { cheekPlateGeo: cGeo, wrapperShellGeo: wGeo };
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
      <mesh position={[0.68, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />
      <mesh position={[-0.68, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />

      {[-0.19, 0.19].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.075, 0.215]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.076, 0.38, 0.5]} />
        </mesh>
      ))}
      <mesh
        position={[0, PC350_BUCKET_EAR_Y, PC350_BUCKET_EAR_Z]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.machinedSteel}
      >
        <cylinderGeometry args={[0.056, 0.056, 0.48, 10]} />
      </mesh>

      {/* Reinforced Wear Ribs */}
      {[-0.4, 0, 0.4].map((rx, idx) => (
        <mesh key={idx} position={[rx, -0.97, 0.5]} rotation={[0.38, 0, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.078, 0.62, 0.048]} />
        </mesh>
      ))}

      {/* 1,460mm Heavy Cutting Edge + Bolted Side Cutters + 5 HD Digging Teeth */}
      <mesh position={[0, -1.22, -0.88]} material={mats.machinedSteel} castShadow>
        <boxGeometry args={[1.46, 0.098, 0.19]} />
      </mesh>
      {[-0.72, 0.72].map((sx, idx) => (
        <mesh key={idx} position={[sx, -1.02, -0.63]} rotation={[-0.5, 0, 0]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.056, 0.46, 0.165]} />
        </mesh>
      ))}
      {[-0.54, -0.27, 0, 0.27, 0.54].map((tx, idx) => (
        <mesh
          key={idx}
          position={[tx, -1.225, -1.04]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.machinedSteel}
          castShadow
        >
          <coneGeometry args={[0.064, 0.27, 4]} />
        </mesh>
      ))}
    </group>
  );
}

export function PC350LC11Cylinders({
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
        tubeLength={2.1}
        rodLength={1.98}
        tubeRadius={0.102}
        rodRadius={0.064}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={boomCylRef2}
        tubeLength={2.1}
        rodLength={1.98}
        tubeRadius={0.102}
        rodRadius={0.064}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={armCylRef}
        tubeLength={2.56}
        rodLength={2.4}
        tubeRadius={0.106}
        rodRadius={0.068}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={bucketCylRef}
        tubeLength={1.62}
        rodLength={1.5}
        tubeRadius={0.086}
        rodRadius={0.054}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
    </>
  );
}
