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
  getPc700_11SidePanelTexture,
} from '../../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from '../HydraulicCylinder';
import { createSideProfileGeometry, type LinkageRefs, type YumboModelRefs } from './types';

// Komatsu PC700-11 4-bar bucket linkage constants (1:1 real-world meters)
const PC700_LINK_G_Y = -2.96;
const PC700_LINK_G_Z = 0.135;
const PC700_BUCKET_EAR_Y = 0.23;
const PC700_BUCKET_EAR_Z = 0.45;
const PC700_LINK_LEN = 0.68;

export function updatePC700_11Linkage(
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
  const eY = bucketPivot[1] + (PC700_BUCKET_EAR_Y * cosT - PC700_BUCKET_EAR_Z * sinT);
  const eZ = bucketPivot[2] + (PC700_BUCKET_EAR_Y * sinT + PC700_BUCKET_EAR_Z * cosT);

  const j = solveFourBarLinkage2D(
    PC700_LINK_G_Y,
    PC700_LINK_G_Z,
    eY,
    eZ,
    PC700_LINK_LEN,
    PC700_LINK_LEN,
    true
  );

  guideLink.rotation.x = Math.atan2(-(j.y - PC700_LINK_G_Y), j.z - PC700_LINK_G_Z);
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

function usePC700Materials() {
  const mats = useMemo(() => {
    const paintRoughnessTex = getPaintRoughnessTexture();
    const diamondPlateTex = getDiamondPlateTexture();
    const boomDecalTex = getKomatsuBoomDecalTexture();
    const sidePanelTex = getPc700_11SidePanelTexture();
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

export function PC700_11UndercarriageColliders() {
  return (
    <>
      <CuboidCollider args={[0.375, 0.6, 2.905]} position={[1.75, 0.605, 0]} friction={1.2} />
      <CuboidCollider args={[0.375, 0.6, 2.905]} position={[-1.75, 0.605, 0]} friction={1.2} />
      <CuboidCollider args={[1.34, 0.45, 1.9]} position={[0, 0.9, 0]} />
    </>
  );
}

export function PC700_11UndercarriageVisuals({
  leftTrackTex,
  rightTrackTex,
}: {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
}) {
  const mats = usePC700Materials();

  const steelTrackSideGeo = useMemo(() => {
    const frameShape = new THREE.Shape();
    const halfLen = 2.305;
    const rad = 0.6;
    frameShape.moveTo(-halfLen, -rad);
    frameShape.lineTo(halfLen, -rad);
    frameShape.absarc(halfLen, 0, rad, -Math.PI / 2, Math.PI / 2, false);
    frameShape.lineTo(-halfLen, rad);
    frameShape.absarc(-halfLen, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
    return createSideProfileGeometry(frameShape, 0.72, 0.015, 2);
  }, []);

  useEffect(() => {
    return () => {
      steelTrackSideGeo.dispose();
    };
  }, [steelTrackSideGeo]);

  return (
    <group>
      {/* Massive 750mm Quarry Steel Crawler Assemblies (4,250mm width, 5,810mm length, 9 Bottom + 3 Carrier Rollers) */}
      {[
        { x: 1.75, tex: leftTrackTex, stepSign: 1 },
        { x: -1.75, tex: rightTrackTex, stepSign: -1 },
      ].map((track, idx) => (
        <group key={idx} position={[track.x, 0.605, 0]}>
          <mesh geometry={steelTrackSideGeo} castShadow receiveShadow>
            <meshStandardMaterial map={track.tex} roughness={0.76} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.75, 0.08, 4.61]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>
          <mesh position={[0, -0.56, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.75, 0.08, 4.61]} />
            <meshStandardMaterial map={track.tex} roughness={0.8} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0, 2.305]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.6, 0.6, 0.75, 18]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0, -2.305]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.6, 0.6, 0.75, 18]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>

          {/* Heavy box track frame & full-length quarry rock guards */}
          <mesh position={[0, 0.04, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.8, 0.44, 4.32]} />
          </mesh>
          <mesh position={[0, -0.26, 0]} material={mats.counterweightCast} castShadow>
            <boxGeometry args={[0.82, 0.22, 3.74]} />
          </mesh>

          {/* Twin bolted frame boarding steps */}
          {[-0.26, 0.26].map((sz, sIdx) => (
            <mesh key={sIdx} position={[track.stepSign * 0.44, -0.12, sz]} material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.12, 0.075, 0.32]} />
            </mesh>
          ))}

          {/* Front idler wheel + recoil guard */}
          <mesh position={[0, 0, 2.305]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.38, 0.38, 0.8, 16]} />
          </mesh>
          <mesh position={[0, 0, 2.305]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.165, 0.165, 0.83, 12]} />
          </mesh>

          {/* Rear sprocket & giant mining final drive planetary hub */}
          <mesh position={[0, 0, -2.305]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.41, 0.41, 0.81, 16]} />
          </mesh>
          <mesh position={[0, 0, -2.305]} rotation={[0, 0, Math.PI / 2]} material={mats.counterweightCast}>
            <cylinderGeometry args={[0.26, 0.26, 0.85, 14]} />
          </mesh>

          {/* 9 Bottom rollers + 3 top carrier rollers */}
          {[-1.76, -1.32, -0.88, -0.44, 0, 0.44, 0.88, 1.32, 1.76].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, -0.37, rz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.14, 0.14, 0.78, 10]} />
            </mesh>
          ))}
          {[-1.08, 0, 1.08].map((cz, cIdx) => (
            <mesh key={cIdx} position={[0, 0.37, cz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.12, 0.12, 0.77, 10]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Massive Quarry Carbody, Belly Guard & Slewing Ring */}
      <mesh position={[0, 0.86, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[2.76, 0.48, 2.86]} />
      </mesh>
      <mesh position={[0, 1.32, 0]} material={mats.counterweightCast} castShadow>
        <cylinderGeometry args={[1.18, 1.26, 0.36, 24]} />
      </mesh>
      <mesh position={[0, 1.515, 0]} material={mats.machinedSteel}>
        <cylinderGeometry args={[1.08, 1.08, 0.05, 24]} />
      </mesh>
      {/* Heavy front travel direction indicator bar (mounted flush on carbody front) */}
      <mesh position={[0, 0.68, 1.48]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[2.76, 0.22, 0.2]} />
      </mesh>
    </group>
  );
}

export function PC700_11UpperBodyColliders() {
  return (
    <>
      <CuboidCollider args={[1.7, 0.78, 2.6]} position={[0, 0.82, -1.04]} />
      <CuboidCollider args={[0.56, 1.0, 0.9]} position={[1.12, 1.22, 0.62]} />
    </>
  );
}

export function PC700_11UpperBodyVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC700Materials();

  const { engineHoodGeo, exhaustStackGeo } = useMemo(() => {
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-2.34, 0.32);
    hoodShape.lineTo(1.78, 0.32);
    hoodShape.lineTo(1.9, 0.7);
    hoodShape.lineTo(0.84, 0.76);
    hoodShape.lineTo(0.56, 1.46);
    hoodShape.quadraticCurveTo(-0.84, 1.64, -2.2, 1.46);
    hoodShape.lineTo(-2.38, 1.24);
    hoodShape.closePath();
    const hGeo = createSideProfileGeometry(hoodShape, 2.08, 0.05, 3);

    const exCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.68, 1.36, -2.22),
      new THREE.Vector3(-0.68, 2.18, -2.24),
      new THREE.Vector3(-0.68, 2.38, -2.4),
    ]);
    const exGeo = new THREE.TubeGeometry(exCurve, 12, 0.095, 12, false);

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
      {/* Massive Main Revolving Frame Deck (top y = 0.38, cleanly below cab floor y = 0.40) */}
      <mesh position={[0, 0.26, -0.92]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[3.36, 0.24, 4.92]} />
      </mesh>
      <mesh position={[0, 0.08, -0.92]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[3.26, 0.16, 4.82]} />
      </mesh>

      {/* Left-Rear Cowling Behind Cab (x = +0.51..+1.67, z = -3.12..-0.34) */}
      <mesh position={[1.09, 0.96, -1.73]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[1.16, 1.16, 2.78]} />
      </mesh>

      {/* Cantilevered Side Catwalks (world Y = 1.66m, cleanly 46cm above 1.20m tracks) */}
      {/* Right-Hand Service Catwalk + Support Gussets + Perimeter Guardrails */}
      <group position={[-1.94, 0.12, -0.82]}>
        <mesh material={mats.diamondPlate} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.06, 3.2]} />
        </mesh>
        {[-1.32, -0.44, 0.44, 1.32].map((gz, idx) => (
          <mesh key={idx} position={[0.12, -0.06, gz]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.3, 0.08, 0.09]} />
          </mesh>
        ))}
        {/* Yellow double safety guardrail along RH catwalk */}
        <mesh position={[-0.22, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint} castShadow>
          <cylinderGeometry args={[0.024, 0.024, 3.16, 8]} />
        </mesh>
        <mesh position={[-0.22, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint}>
          <cylinderGeometry args={[0.02, 0.02, 3.16, 8]} />
        </mesh>
        {[-1.54, -0.52, 0.52, 1.54].map((pz, idx) => (
          <mesh key={idx} position={[-0.22, 0.48, pz]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 1.0, 8]} />
          </mesh>
        ))}
      </group>

      {/* Right-Hand 3-Point Quarry Boarding Ladder (x = -2.24, wide of -2.125m track) */}
      <group position={[-2.24, -0.28, 0.48]} rotation={[0, 0, -0.14]}>
        {[-0.2, 0.2].map((lz, idx) => (
          <mesh key={idx} position={[0, 0, lz]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 1.24, 8]} />
          </mesh>
        ))}
        {[-0.46, -0.16, 0.14, 0.44].map((ry, idx) => (
          <mesh key={idx} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.065, 0.045, 0.42]} />
          </mesh>
        ))}
      </group>

      {/* Left-Hand Cab-Access Catwalk + Safety Handrail */}
      <group position={[1.92, 0.12, -0.82]}>
        <mesh material={mats.diamondPlate} castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.06, 2.86]} />
        </mesh>
        {[-1.12, 0, 1.12].map((gz, idx) => (
          <mesh key={idx} position={[-0.12, -0.06, gz]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.28, 0.08, 0.09]} />
          </mesh>
        ))}
        <mesh position={[0.2, 0.98, -0.28]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint} castShadow>
          <cylinderGeometry args={[0.024, 0.024, 2.24, 8]} />
        </mesh>
        <mesh position={[0.2, 0.52, -0.28]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint}>
          <cylinderGeometry args={[0.02, 0.02, 2.24, 8]} />
        </mesh>
        {[-1.36, -0.28, 0.8].map((pz, idx) => (
          <mesh key={idx} position={[0.2, 0.48, pz]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 1.0, 8]} />
          </mesh>
        ))}
      </group>

      {/* Massive SAA6D140E-7 Quarry Engine & Pump Cowling (x = -1.67..+0.51, clear outside +0.58 cab wall) */}
      <group position={[-0.58, 0, -0.92]}>
        <mesh geometry={engineHoodGeo} material={mats.yellowPaint} castShadow receiveShadow />
        {/* Raised dark-gray aftertreatment deck */}
        <mesh position={[0.04, 1.54, -0.96]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[1.8, 0.13, 1.64]} />
        </mesh>
        {/* Heavy Air Pre-Cleaner Stack */}
        <mesh position={[-0.64, 1.66, -1.36]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.11, 0.1, 0.44, 12]} />
        </mesh>
        {/* Large Side Cooling Louvers (placed below PC700-11 decal band) */}
        {[-0.84, 0.18].map((lz, idx) => (
          <group key={idx} position={[-1.095, 0.42, lz]} rotation={[0, -Math.PI / 2, 0]}>
            {[0, 0.075, 0.15].map((ly, row) => (
              <mesh key={row} position={[0, ly, 0]} material={mats.darkFrame}>
                <boxGeometry args={[0.56, 0.036, 0.028]} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Anti-slip top service walkway */}
        <mesh position={[0.04, 1.545, 0.38]} material={mats.diamondPlate}>
          <boxGeometry args={[1.72, 0.028, 1.0]} />
        </mesh>
      </group>

      {/* PC700-11 Side Panel Decals */}
      <mesh position={[-1.68, 1.0, -1.56]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[2.36, 0.64]} />
      </mesh>
      <mesh position={[1.675, 0.96, -1.82]} rotation={[0, Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[2.12, 0.72]} />
      </mesh>

      {/* Colossal Quarry Rear Counterweight (3,950mm Tail Swing Radius) */}
      <mesh position={[0, 0.98, -3.52]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[3.42, 1.46, 0.86]} />
      </mesh>
      <mesh position={[0, 1.72, -3.48]} material={mats.counterweightCast} castShadow>
        <boxGeometry args={[3.26, 0.09, 0.7]} />
      </mesh>
      <mesh position={[0, 0.98, -3.955]} rotation={[0, Math.PI, 0]} material={mats.rearCounterweightDecal}>
        <planeGeometry args={[3.24, 1.32]} />
      </mesh>

      {/* Rear & Side KomVision Camera Pods + Rear Work Lights */}
      <mesh position={[0, 1.62, -3.9]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.2, 0.12, 0.14]} />
      </mesh>
      {[-1.12, 1.12].map((rx, idx) => (
        <mesh key={idx} position={[rx, 1.62, -3.86]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.14, 0.11, 0.11]} />
        </mesh>
      ))}
      <mesh position={[-1.66, 1.62, -2.96]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.14, 0.12, 0.2]} />
      </mesh>

      {/* Vertical Diesel Exhaust Stack */}
      <mesh geometry={exhaustStackGeo} material={mats.darkFrame} castShadow />

      {/* Top Engine Deck Perimeter Safety Handrails (rooted solidly on upper deck) */}
      <group position={[-1.56, 1.84, -1.8]}>
        <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 2.26, 8]} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.02, 0.02, 2.26, 8]} />
        </mesh>
        {[-1.08, 0, 1.08].map((pz, idx) => (
          <mesh key={idx} position={[0, -0.06, pz]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.023, 0.023, 0.78, 8]} />
          </mesh>
        ))}
      </group>
      <group position={[-0.54, 1.84, -3.0]}>
        <mesh position={[0, 0.34, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 2.06, 8]} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.02, 0.02, 2.06, 8]} />
        </mesh>
        {[-1.0, 0, 1.0].map((px, idx) => (
          <mesh key={idx} position={[px, -0.06, 0]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.023, 0.023, 0.78, 8]} />
          </mesh>
        ))}
      </group>

      {/* Mining ROPS/OPG Enclosed Cab + Rock-Guard Bars (Left Side +X = +1.12) */}
      <group position={[1.12, 0.26, 0.62]}>
        <mesh position={[0, 0.07, 0]} material={mats.darkFrame} castShadow receiveShadow>
          <boxGeometry args={[1.08, 0.14, 1.72]} />
        </mesh>
        <mesh position={[0, 0.12, 0]} material={mats.diamondPlate} receiveShadow>
          <boxGeometry args={[1.0, 0.04, 1.56]} />
        </mesh>

        {/* Suspension Seat & Joysticks (seat top cab-local 0.54 -> world Y = 2.34m) */}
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

          {/* Left Pilot Pod & Joystick (grip UpperBody [1.42, 1.11, 0.56]) */}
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

          {/* Right Pilot Pod & Joystick (grip UpperBody [0.82, 1.11, 0.56]) */}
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

        {/* Slim Travel Pedestal + Twin Travel Levers (grips UpperBody [1.172/1.068, 1.07, 0.87]) */}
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
        <mesh position={[-0.43, 0.64, 0.72]} rotation={[0, -0.55, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.16, 0.026, 0.026]} />
        </mesh>
        <group position={[-0.36, 0.64, 0.64]} rotation={[-0.35, 0.36, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.19, 0.14, 0.036]} />
          </mesh>
          <mesh position={[0, 0, -0.019]} rotation={[0, Math.PI, 0]} material={mats.monitorScreen}>
            <planeGeometry args={[0.16, 0.112]} />
          </mesh>
        </group>

        {/* Cab Structural ROPS Frame Pillars */}
        {[
          [0.5, 0.99, 0.8],
          [-0.5, 0.99, 0.8],
          [0.5, 0.99, -0.8],
          [-0.5, 0.99, -0.8],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.068, 1.7, 0.07]} />
          </mesh>
        ))}

        {/* Exterior Yellow Lower Cab Skirts */}
        <mesh position={[0.525, 0.37, -0.02]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.048, 0.46, 1.66]} />
        </mesh>
        <mesh position={[-0.525, 0.37, -0.02]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.048, 0.46, 1.66]} />
        </mesh>
        <mesh position={[0, 0.37, -0.84]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[1.04, 0.46, 0.055]} />
        </mesh>

        {/* OPG Level 2 Front Windshield Rock-Guard Slats & Side Brackets */}
        {[-0.43, 0.43].map((gx, idx) => (
          <mesh key={idx} position={[gx, 1.24, 0.88]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.034, 0.94, 0.034]} />
          </mesh>
        ))}
        {[0.86, 1.04, 1.22, 1.4, 1.58].map((gy, idx) => (
          <mesh key={idx} position={[0, gy, 0.88]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.9, 0.026, 0.03]} />
          </mesh>
        ))}

        {/* Rearview Mirror Assembly */}
        <group position={[0.6, 1.44, 0.84]}>
          <mesh position={[-0.045, 0, -0.04]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.013, 0.013, 0.15, 8]} />
          </mesh>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.065, 0.22, 0.125]} />
          </mesh>
        </group>

        {/* Cab Roof + OPG Top Rock Guard + Twin Work Lights + Beacon */}
        <group position={[0, 1.84, 0]}>
          <mesh material={mats.darkFrame} castShadow receiveShadow>
            <boxGeometry args={[1.08, 0.09, 1.72]} />
          </mesh>
          <mesh position={[0, 0.02, 0.84]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[1.1, 0.065, 0.12]} />
          </mesh>
          {/* OPG Level 2 Top Falling-Object Guard Cage */}
          <mesh position={[0, 0.09, 0.04]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[1.0, 0.036, 1.44]} />
          </mesh>
          {[-0.34, 0.34].map((lx, idx) => (
            <group key={idx} position={[lx, -0.065, 0.81]}>
              <mesh material={mats.darkFrame} castShadow>
                <boxGeometry args={[0.105, 0.08, 0.08]} />
              </mesh>
              <mesh position={[0, 0, 0.042]} material={mats.workLightLens}>
                <planeGeometry args={[0.084, 0.06]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.12, -0.6]} material={mats.amberBeacon}>
            <cylinderGeometry args={[0.072, 0.088, 0.15, 12]} />
          </mesh>
          <mesh position={[-0.4, 0.18, -0.66]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.013, 0.019, 0.26, 8]} />
          </mesh>
        </group>

        {/* 4 Thin Translucent Cab Window Panes */}
        <mesh position={[0, 0.99, 0.8]} material={mats.cabGlass}>
          <boxGeometry args={[0.96, 1.6, 0.012]} />
        </mesh>
        <mesh position={[0, 0.99, -0.8]} material={mats.cabGlass}>
          <boxGeometry args={[0.96, 1.6, 0.012]} />
        </mesh>
        <mesh position={[0.5, 0.99, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.012, 1.6, 1.52]} />
        </mesh>
        <mesh position={[-0.5, 0.99, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.012, 1.6, 1.52]} />
        </mesh>
      </group>

      {/* Massive Boom Mount Bracket (x = -0.14) + Dual Forward Lower Cylinder Lugs */}
      <group position={[-0.14, 0.88, 1.08]}>
        <mesh position={[0, -0.09, -0.06]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[1.02, 0.98, 1.02]} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.125, 0.125, 1.08, 14]} />
        </mesh>
        {[-0.44, 0.44].map((lx, idx) => (
          <mesh key={idx} position={[lx, -0.46, 0.48]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.22, 0.38, 0.54]} />
          </mesh>
        ))}
      </group>

      {/* Dual Boom Cylinder Anchors A (symmetric ±0.44 around BOOM_PIVOT.x = -0.14) */}
      <object3D ref={refs.boomCylA1} position={[0.3, 0.42, 1.6]} />
      <object3D ref={refs.boomCylA2} position={[-0.58, 0.42, 1.6]} />
    </group>
  );
}

export function PC700_11BoomColliders() {
  return (
    <>
      <CuboidCollider args={[0.28, 0.4, 2.12]} position={[0, 1.42, 1.86]} rotation={[-0.64, 0, 0]} />
      <CuboidCollider args={[0.26, 0.32, 2.18]} position={[0, 1.68, 5.56]} rotation={[0.48, 0, 0]} />
    </>
  );
}

export function PC700_11BoomVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC700Materials();

  const { boomBodyGeo, leftPipeGeo, rightPipeGeo } = useMemo(() => {
    // Massive 7.68m quarry boom ending at ARM_PIVOT = [0, 0.72, 7.65]
    const shape = new THREE.Shape();
    shape.moveTo(-0.24, -0.26);
    shape.quadraticCurveTo(1.92, 0.84, 3.58, 2.28);
    shape.lineTo(7.7, 0.48);
    shape.quadraticCurveTo(7.84, 0.7, 7.7, 0.96);
    shape.lineTo(4.0, 3.04);
    shape.quadraticCurveTo(3.52, 3.28, 3.06, 3.02);
    shape.quadraticCurveTo(1.52, 1.6, -0.2, 0.36);
    shape.quadraticCurveTo(-0.38, 0.02, -0.24, -0.26);
    shape.closePath();

    const boomGeo = createSideProfileGeometry(shape, 0.56, 0.038, 2);

    const makePipe = (sideSign: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideSign * 0.22, 0.54, 0.38),
          new THREE.Vector3(sideSign * 0.225, 1.8, 1.82),
          new THREE.Vector3(sideSign * 0.23, 3.06, 3.58),
          new THREE.Vector3(sideSign * 0.22, 2.08, 5.66),
          new THREE.Vector3(sideSign * 0.215, 1.18, 7.38),
        ]),
        24,
        0.038,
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
      <mesh position={[0.324, 1.72, 5.7]} rotation={[0.48, Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[2.56, 0.42]} />
      </mesh>
      <mesh position={[-0.324, 1.72, 5.7]} rotation={[0.48, -Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[2.56, 0.42]} />
      </mesh>

      {/* Massive Elbow Casting, Underside Boom Cyl Lug & Arm Cylinder Bracket */}
      <mesh position={[0, 2.66, 3.7]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.66, 0.76, 0.88]} />
      </mesh>
      <mesh position={[0, 3.14, 3.74]} rotation={[0.35, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.48, 0.54, 0.5]} />
      </mesh>
      <mesh position={[0, 1.78, 3.22]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.66, 0.38, 0.42]} />
      </mesh>
      <mesh position={[0, 1.7, 3.22]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.098, 0.098, 1.04, 12]} />
      </mesh>

      <mesh geometry={leftPipeGeo} material={mats.darkFrame} castShadow />
      <mesh geometry={rightPipeGeo} material={mats.darkFrame} castShadow />
      {[
        [0, 1.74, 1.78],
        [0, 2.94, 3.6],
        [0, 2.02, 5.74],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame}>
          <boxGeometry args={[0.66, 0.1, 0.13]} />
        </mesh>
      ))}

      {/* Twin Bracketed Boom Side LED Work Lights */}
      {[-0.35, 0.35].map((lx, idx) => (
        <group key={idx} position={[lx, 2.18, 4.34]} rotation={[0.22, 0, 0]}>
          <mesh position={[lx > 0 ? -0.03 : 0.03, 0, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.065, 0.055, 0.055]} />
          </mesh>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.14, 0.15, 0.15]} />
          </mesh>
          <mesh position={[0, 0, 0.078]} material={mats.workLightLens}>
            <planeGeometry args={[0.11, 0.115]} />
          </mesh>
        </group>
      ))}

      {/* Arm Pivot Pin Boss & Pin at [0, 0.72, 7.65] */}
      <mesh position={[0, 0.72, 7.65]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.22, 0.22, 0.68, 14]} />
      </mesh>
      <mesh position={[0, 0.72, 7.65]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.122, 0.122, 0.78, 12]} />
      </mesh>

      <object3D ref={refs.boomCylB1} position={[0.44, 1.7, 3.22]} />
      <object3D ref={refs.boomCylB2} position={[-0.44, 1.7, 3.22]} />
      <object3D ref={refs.armCylA} position={[0, 3.26, 3.74]} />
    </group>
  );
}

export function PC700_11ArmColliders() {
  return <CuboidCollider args={[0.22, 1.82, 0.28]} position={[0, -1.72, 0]} />;
}

export function PC700_11ArmVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC700Materials();

  const { armBodyGeo, hoseGeo, linkGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.22, 0.94);
    shape.lineTo(0.145, 0.94);
    shape.lineTo(0.3, 0.055);
    shape.lineTo(0.23, -2.96);
    shape.lineTo(0.125, -3.62);
    shape.lineTo(-0.135, -3.62);
    shape.lineTo(-0.24, -2.92);
    shape.lineTo(-0.3, 0.09);
    shape.closePath();

    const armGeo = createSideProfileGeometry(shape, 0.38, 0.032, 2);

    const hGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.22, 0.42, -0.08),
        new THREE.Vector3(0.23, -1.04, 0.03),
        new THREE.Vector3(0.22, -2.5, 0.075),
      ]),
      14,
      0.034,
      8,
      false
    );

    const lGeo = new THREE.BoxGeometry(0.088, 0.118, PC700_LINK_LEN);
    lGeo.translate(0, 0, PC700_LINK_LEN * 0.5);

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

      <mesh position={[0.228, -1.52, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.012, 2.1, 0.088]} />
      </mesh>
      <mesh position={[-0.228, -1.52, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.012, 2.1, 0.088]} />
      </mesh>

      <mesh position={[0, -0.54, 0.33]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.33, 0.39, 0.34]} />
      </mesh>

      <mesh geometry={hoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      {/* Massive Bucket Pivot Boss at [0, -3.55, 0] */}
      <mesh position={[0, -3.55, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.17, 0.17, 0.54, 14]} />
      </mesh>
      <mesh position={[0, -3.55, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.1, 0.1, 0.62, 12]} />
      </mesh>

      <group ref={refs.linkage?.guideLinkRef} position={[0, PC700_LINK_G_Y, PC700_LINK_G_Z]}>
        <mesh position={[0.155, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.155, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.06, 0.06, 0.48, 10]} />
        </mesh>
      </group>

      <group ref={refs.linkage?.powerLinkRef} position={[0, -2.96, 0.815]}>
        <mesh position={[0.115, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.115, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
      </group>

      <group ref={refs.linkage?.jointPinRef} position={[0, -2.96, 0.815]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.064, 0.064, 0.48, 10]} />
        </mesh>
        <object3D ref={refs.bucketCylB} position={[0, 0, 0]} />
      </group>

      <object3D ref={refs.armCylB} position={[0, 0.9, -0.13]} />
      <object3D ref={refs.bucketCylA} position={[0, -0.54, 0.38]} />
    </group>
  );
}

export function PC700_11BucketColliders() {
  return (
    <>
      <CuboidCollider args={[0.92, 0.11, 0.88]} position={[0, -1.46, -0.22]} friction={0.8} />
      <CuboidCollider args={[0.92, 0.46, 0.11]} position={[0, -1.0, 0.62]} friction={0.8} />
      <CuboidCollider
        args={[0.92, 0.44, 0.11]}
        position={[0, -0.38, 0.42]}
        rotation={[-0.4, 0, 0]}
        friction={0.8}
      />
      <CuboidCollider args={[0.08, 0.72, 0.88]} position={[0.92, -0.86, -0.2]} friction={0.7} />
      <CuboidCollider args={[0.08, 0.72, 0.88]} position={[-0.92, -0.86, -0.2]} friction={0.7} />
    </>
  );
}

export function PC700_11BucketVisuals() {
  const mats = usePC700Materials();

  const { cheekPlateGeo, wrapperShellGeo } = useMemo(() => {
    const cheek = new THREE.Shape();
    cheek.moveTo(0.24, 0.14);
    cheek.lineTo(0.62, 0.3);
    cheek.quadraticCurveTo(0.74, -0.58, 0.56, -1.28);
    cheek.quadraticCurveTo(0.26, -1.58, -1.08, -1.48);
    cheek.lineTo(-0.8, -0.96);
    cheek.lineTo(-0.24, -0.04);
    cheek.closePath();

    const cGeo = createSideProfileGeometry(cheek, 0.07, 0.006, 1);

    const shell = new THREE.Shape();
    shell.moveTo(0.26, -0.04);
    shell.lineTo(0.58, -0.4);
    shell.quadraticCurveTo(0.72, -1.04, 0.5, -1.44);
    shell.quadraticCurveTo(0.04, -1.56, -1.05, -1.48);
    shell.lineTo(-1.05, -1.39);
    shell.quadraticCurveTo(0.0, -1.45, 0.38, -1.34);
    shell.quadraticCurveTo(0.58, -1.01, 0.46, -0.42);
    shell.lineTo(0.2, -0.065);
    shell.closePath();
    const wGeo = createSideProfileGeometry(shell, 1.74, 0.006, 1);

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
      <mesh position={[0.9, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />
      <mesh position={[-0.9, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />

      {[-0.24, 0.24].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.09, 0.26]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.095, 0.46, 0.6]} />
        </mesh>
      ))}
      <mesh
        position={[0, PC700_BUCKET_EAR_Y, PC700_BUCKET_EAR_Z]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.machinedSteel}
      >
        <cylinderGeometry args={[0.068, 0.068, 0.6, 10]} />
      </mesh>

      {/* Heavy Quarry Bottom Wear Shroud Ribs */}
      {[-0.56, -0.185, 0.185, 0.56].map((rx, idx) => (
        <mesh key={idx} position={[rx, -1.16, 0.6]} rotation={[0.38, 0, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.098, 0.74, 0.06]} />
        </mesh>
      ))}

      {/* 1,920mm Spade Rock Cutting Edge + Lip Shrouds + 5 Giant KMAX Rock Teeth */}
      <mesh position={[0, -1.46, -1.06]} material={mats.machinedSteel} castShadow>
        <boxGeometry args={[1.92, 0.118, 0.23]} />
      </mesh>
      {[-0.95, 0.95].map((sx, idx) => (
        <mesh key={idx} position={[sx, -1.22, -0.76]} rotation={[-0.5, 0, 0]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.072, 0.54, 0.195]} />
        </mesh>
      ))}
      {[-0.72, -0.36, 0, 0.36, 0.72].map((tx, idx) => (
        <mesh
          key={idx}
          position={[tx, -1.465, -1.25]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.machinedSteel}
          castShadow
        >
          <coneGeometry args={[0.078, 0.32, 4]} />
        </mesh>
      ))}
    </group>
  );
}

export function PC700_11Cylinders({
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
        tubeLength={2.5}
        rodLength={2.34}
        tubeRadius={0.125}
        rodRadius={0.08}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={boomCylRef2}
        tubeLength={2.5}
        rodLength={2.34}
        tubeRadius={0.125}
        rodRadius={0.08}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={armCylRef}
        tubeLength={3.04}
        rodLength={2.86}
        tubeRadius={0.132}
        rodRadius={0.084}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={bucketCylRef}
        tubeLength={1.82}
        rodLength={1.68}
        tubeRadius={0.105}
        rodRadius={0.066}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
    </>
  );
}
