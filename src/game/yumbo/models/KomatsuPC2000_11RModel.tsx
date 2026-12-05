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
  getPc2000_11rSidePanelTexture,
} from '../../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from '../HydraulicCylinder';
import { createSideProfileGeometry, type LinkageRefs, type YumboModelRefs } from './types';

// Komatsu PC2000-11R 4-bar bucket linkage constants (1:1 real-world meters)
const PC2000_LINK_G_Y = -3.17;
const PC2000_LINK_G_Z = 0.165;
const PC2000_BUCKET_EAR_Y = 0.28;
const PC2000_BUCKET_EAR_Z = 0.55;
const PC2000_LINK_LEN = 0.84;

export function updatePC2000_11RLinkage(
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
  const eY = bucketPivot[1] + (PC2000_BUCKET_EAR_Y * cosT - PC2000_BUCKET_EAR_Z * sinT);
  const eZ = bucketPivot[2] + (PC2000_BUCKET_EAR_Y * sinT + PC2000_BUCKET_EAR_Z * cosT);

  const j = solveFourBarLinkage2D(
    PC2000_LINK_G_Y,
    PC2000_LINK_G_Z,
    eY,
    eZ,
    PC2000_LINK_LEN,
    PC2000_LINK_LEN,
    true
  );

  guideLink.rotation.x = Math.atan2(-(j.y - PC2000_LINK_G_Y), j.z - PC2000_LINK_G_Z);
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

function usePC2000Materials() {
  const mats = useMemo(() => {
    const paintRoughnessTex = getPaintRoughnessTexture();
    const diamondPlateTex = getDiamondPlateTexture();
    const boomDecalTex = getKomatsuBoomDecalTexture();
    const sidePanelTex = getPc2000_11rSidePanelTexture();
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

export function PC2000_11RUndercarriageColliders() {
  return (
    <>
      <CuboidCollider args={[0.405, 0.87, 3.72]} position={[2.3, 0.875, 0]} friction={1.2} />
      <CuboidCollider args={[0.405, 0.87, 3.72]} position={[-2.3, 0.875, 0]} friction={1.2} />
      <CuboidCollider args={[1.88, 0.58, 2.2]} position={[0, 1.32, 0]} />
    </>
  );
}

export function PC2000_11RUndercarriageVisuals({
  leftTrackTex,
  rightTrackTex,
}: {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
}) {
  const mats = usePC2000Materials();

  const steelTrackSideGeo = useMemo(() => {
    const frameShape = new THREE.Shape();
    const halfLen = 2.852;
    const rad = 0.87;
    frameShape.moveTo(-halfLen, -rad);
    frameShape.lineTo(halfLen, -rad);
    frameShape.absarc(halfLen, 0, rad, -Math.PI / 2, Math.PI / 2, false);
    frameShape.lineTo(-halfLen, rad);
    frameShape.absarc(-halfLen, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
    return createSideProfileGeometry(frameShape, 0.78, 0.015, 2);
  }, []);

  useEffect(() => {
    return () => {
      steelTrackSideGeo.dispose();
    };
  }, [steelTrackSideGeo]);

  return (
    <group>
      {/* Massive 810mm Double-Grouser Mining Steel Crawlers (5,410mm width, 7,445mm length, 1.74m tall, 8 Bottom + 3 Carrier Rollers) */}
      {[
        { x: 2.3, tex: leftTrackTex, stepSign: 1 },
        { x: -2.3, tex: rightTrackTex, stepSign: -1 },
      ].map((track, idx) => (
        <group key={idx} position={[track.x, 0.875, 0]}>
          <mesh geometry={steelTrackSideGeo} castShadow receiveShadow>
            <meshStandardMaterial map={track.tex} roughness={0.76} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.81, 0.1, 5.704]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>
          <mesh position={[0, -0.82, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.81, 0.1, 5.704]} />
            <meshStandardMaterial map={track.tex} roughness={0.8} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0, 2.852]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.87, 0.87, 0.81, 20]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0, -2.852]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.87, 0.87, 0.81, 20]} />
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>

          {/* Heavy mining box track frame & full-length rock guards */}
          <mesh position={[0, 0.05, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.88, 0.64, 5.4]} />
          </mesh>
          <mesh position={[0, -0.36, 0]} material={mats.counterweightCast} castShadow>
            <boxGeometry args={[0.9, 0.3, 4.7]} />
          </mesh>

          {/* Heavy bolted track frame boarding steps */}
          {[-0.4, 0.4].map((sz, sIdx) => (
            <mesh key={sIdx} position={[track.stepSign * 0.49, -0.18, sz]} material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.14, 0.09, 0.38]} />
            </mesh>
          ))}

          {/* Front idler wheel + recoil housing */}
          <mesh position={[0, 0, 2.852]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.55, 0.55, 0.88, 18]} />
          </mesh>
          <mesh position={[0, 0, 2.852]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.23, 0.23, 0.92, 14]} />
          </mesh>

          {/* Rear sprocket & colossal mining planetary final drive hub */}
          <mesh position={[0, 0, -2.852]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.6, 0.6, 0.89, 18]} />
          </mesh>
          <mesh position={[0, 0, -2.852]} rotation={[0, 0, Math.PI / 2]} material={mats.counterweightCast}>
            <cylinderGeometry args={[0.38, 0.38, 0.95, 16]} />
          </mesh>

          {/* 8 Bottom track rollers + 3 top carrier rollers (official Komatsu PC2000-11R spec) */}
          {[-2.24, -1.6, -0.96, -0.32, 0.32, 0.96, 1.6, 2.24].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, -0.54, rz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.19, 0.19, 0.86, 12]} />
            </mesh>
          ))}
          {[-1.5, 0, 1.5].map((cz, cIdx) => (
            <mesh key={cIdx} position={[0, 0.54, cz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.16, 0.16, 0.85, 12]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Colossal Mining H-Frame Carbody, Turret Pedestal & Slewing Ring */}
      <mesh position={[0, 1.24, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[3.76, 0.72, 3.8]} />
      </mesh>
      <mesh position={[0, 1.91, 0]} material={mats.counterweightCast} castShadow>
        <cylinderGeometry args={[1.62, 1.76, 0.62, 28]} />
      </mesh>
      <mesh position={[0, 2.26, 0]} material={mats.machinedSteel}>
        <cylinderGeometry args={[1.5, 1.5, 0.08, 28]} />
      </mesh>
      {/* Heavy front travel direction indicator bar (mounted flush on carbody front) */}
      <mesh position={[0, 0.98, 1.94]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[3.76, 0.28, 0.24]} />
      </mesh>
    </group>
  );
}

export function PC2000_11RUpperBodyColliders() {
  return (
    <>
      <CuboidCollider args={[2.6, 1.6, 3.8]} position={[0, 1.9, -1.6]} />
      <CuboidCollider args={[0.68, 2.2, 1.0]} position={[2.25, 2.8, 1.38]} />
    </>
  );
}

type PC2000Materials = ReturnType<typeof usePC2000Materials>;

function HighDetailStairTreads({
  treads,
  width,
  mats,
}: {
  treads: readonly { y: number; z: number }[];
  width: number;
  mats: PC2000Materials;
}) {
  const halfSide = width * 0.5 - 0.01;
  return (
    <>
      {treads.map((tr, idx) => (
        <group key={idx} position={[0, tr.y, tr.z]}>
          {/* Dark anti-slip tread frame */}
          <mesh material={mats.diamondPlate} castShadow>
            <boxGeometry args={[width, 0.038, 0.25]} />
          </mesh>
          {/* Longitudinal anti-slip grate ribs */}
          {[-0.045, 0.02, 0.085].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, 0.024, rz]} material={mats.darkFrame}>
              <boxGeometry args={[width - 0.04, 0.014, 0.022]} />
            </mesh>
          ))}
          {/* High-visibility Komatsu-yellow front safety nosing strip */}
          <mesh position={[0, 0.008, -0.115]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[width, 0.046, 0.03]} />
          </mesh>
          {/* Side tread endplates */}
          {[-halfSide, halfSide].map((ex, eIdx) => (
            <mesh key={eIdx} position={[ex, 0.018, 0]} material={mats.darkFrame}>
              <boxGeometry args={[0.018, 0.072, 0.24]} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

export function PC2000_11RUpperBodyVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC2000Materials();

  const { rhPumpHouseGeo, exhaustStackLeftGeo, exhaustStackRightGeo } = useMemo(() => {
    // Forward RH hydraulic pump & oil tank housing (z = -0.66..+2.10, sloping down from 2.68 to 1.46)
    const pumpShape = new THREE.Shape();
    pumpShape.moveTo(-0.66, 0.48);
    pumpShape.lineTo(2.1, 0.48);
    pumpShape.lineTo(2.1, 1.46);
    pumpShape.lineTo(1.72, 1.68);
    pumpShape.lineTo(0.45, 2.48);
    pumpShape.lineTo(-0.66, 2.68);
    pumpShape.closePath();
    const pGeo = createSideProfileGeometry(pumpShape, 1.72, 0.04, 2);

    const makeExhaust = (xPos: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(xPos, 3.36, -3.45),
          new THREE.Vector3(xPos, 4.32, -3.48),
          new THREE.Vector3(xPos, 4.58, -3.72),
        ]),
        12,
        0.135,
        12,
        false
      );

    return {
      rhPumpHouseGeo: pGeo,
      exhaustStackLeftGeo: makeExhaust(0.95),
      exhaustStackRightGeo: makeExhaust(-1.25),
    };
  }, []);

  useEffect(() => {
    return () => {
      rhPumpHouseGeo.dispose();
      exhaustStackLeftGeo.dispose();
      exhaustStackRightGeo.dispose();
    };
  }, [rhPumpHouseGeo, exhaustStackLeftGeo, exhaustStackRightGeo]);

  // Precomputed tread interpolation for LH 45° hydraulic stairway (z=-5.50->-3.26) and LH cab staircase (z=-1.32->+0.58)
  const lh45StairTreads = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const t = (i + 0.5) / 10;
        return { y: -2.0 + 2.24 * t, z: -5.5 + 2.24 * t };
      }),
    []
  );

  const lhCabStairTreads = useMemo(
    () =>
      Array.from({ length: 11 }, (_, i) => {
        const t = (i + 0.5) / 11;
        return { y: 0.24 + 2.8 * t, z: -1.32 + 1.9 * t };
      }),
    []
  );

  return (
    <group>
      {/* Massive Main Revolving Frame Deck (world Y = 2.18..2.78m, local top y = 0.50) */}
      <mesh position={[0, 0.04, -1.35]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[5.04, 0.28, 7.6]} />
      </mesh>
      <mesh position={[0, 0.33, -1.35]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[5.2, 0.34, 7.72]} />
      </mesh>

      {/* Walk-In V12 SAA12V140E-7 Mining Machinery House (world top Y = 5.74..5.90m) */}
      <mesh position={[0, 1.98, -2.88]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[5.12, 2.96, 4.48]} />
      </mesh>
      {/* Forward RH Hydraulic Pump & Oil Tank House (x = -2.56..-0.80, cleanly clear of boom bay) */}
      <group position={[-1.68, 0, 0]}>
        <mesh geometry={rhPumpHouseGeo} material={mats.yellowPaint} castShadow receiveShadow />
        {/* Forward RH Oil Cooler Grill & Service Walkway */}
        <mesh position={[-0.87, 1.12, 0.82]} material={mats.darkFrame}>
          <boxGeometry args={[0.04, 0.68, 1.18]} />
        </mesh>
        <mesh position={[0, 1.72, 1.56]} material={mats.diamondPlate}>
          <boxGeometry args={[1.54, 0.04, 0.72]} />
        </mesh>
      </group>

      {/* Rooftop Dark-Gray V12 Aftertreatment & Radiator Deck (world Y = 5.82..5.90m) */}
      <mesh position={[0, 3.54, -2.85]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[4.5, 0.16, 3.4]} />
      </mesh>
      <mesh position={[0, 3.475, -0.92]} material={mats.diamondPlate}>
        <boxGeometry args={[4.6, 0.03, 0.78]} />
      </mesh>

      {/* Twin Vertical V12 Exhaust Stacks + Twin Cyclonic Air Pre-Cleaners */}
      <mesh geometry={exhaustStackLeftGeo} material={mats.darkFrame} castShadow />
      <mesh geometry={exhaustStackRightGeo} material={mats.darkFrame} castShadow />
      {[-1.75, -1.2].map((ax, idx) => (
        <group key={idx} position={[ax, 3.82, -2.0]}>
          <mesh material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.17, 0.15, 0.56, 14]} />
          </mesh>
          <mesh position={[0, 0.32, 0]} material={mats.counterweightCast} castShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.14, 14]} />
          </mesh>
        </group>
      ))}

      {/* Large Side Radiator Cooling Louvers (placed at y = 1.0..1.48 cleanly BELOW PC2000-11R decals) */}
      {[-1, 1].map((sideSign) => (
        <group key={sideSign}>
          {[-4.1, -2.9, -1.7].map((lz, bIdx) => (
            <group
              key={bIdx}
              position={[sideSign * 2.575, 1.0, lz]}
              rotation={[0, sideSign > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
            >
              {[0, 0.12, 0.24, 0.36, 0.48].map((ly, row) => (
                <mesh key={row} position={[0, ly, 0]} material={mats.darkFrame}>
                  <boxGeometry args={[0.92, 0.055, 0.04]} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* PC2000-11R Side Panel Decals (cleanly above louvers/lower catwalk and aft of cab staircase) */}
      <mesh position={[-2.57, 2.48, -2.8]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[3.7, 1.0]} />
      </mesh>
      <mesh position={[2.57, 2.52, -3.1]} rotation={[0, Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[3.1, 0.92]} />
      </mesh>

      {/* Rooftop Machinery House Perimeter Safety Handrails (RH opens at z=-1.16..-0.64 for rooftop service ladder) */}
      <group position={[-2.42, 3.96, -3.08]}>
        <mesh position={[0, 0.48, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 3.84, 8]} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.024, 0.024, 3.84, 8]} />
        </mesh>
        {[-1.92, -0.64, 0.64, 1.92].map((pz, pIdx) => (
          <mesh key={pIdx} position={[0, 0, pz]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 1.02, 8]} />
          </mesh>
        ))}
      </group>
      <group position={[2.42, 3.96, -2.88]}>
        <mesh position={[0, 0.48, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 4.3, 8]} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.024, 0.024, 4.3, 8]} />
        </mesh>
        {[-2.1, -0.7, 0.7, 2.1].map((pz, pIdx) => (
          <mesh key={pIdx} position={[0, 0, pz]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 1.02, 8]} />
          </mesh>
        ))}
      </group>
      <group position={[0, 3.96, -5.0]}>
        <mesh position={[0, 0.48, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 4.86, 8]} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.024, 0.024, 4.86, 8]} />
        </mesh>
        {[-1.6, 0, 1.6].map((px, pIdx) => (
          <mesh key={pIdx} position={[px, 0, 0]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 1.02, 8]} />
          </mesh>
        ))}
      </group>

      {/* Colossal 200t Mining Rear Counterweight (5,980mm Tail Swing, 2,095mm Ground Clearance) */}
      <mesh position={[0, 1.82, -5.44]} material={mats.yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[5.24, 2.84, 1.08]} />
      </mesh>
      <mesh position={[0, 0.13, -5.42]} material={mats.counterweightCast} castShadow>
        <boxGeometry args={[5.12, 0.62, 0.96]} />
      </mesh>
      <mesh position={[0, 3.31, -5.4]} material={mats.counterweightCast} castShadow>
        <boxGeometry args={[5.0, 0.14, 0.9]} />
      </mesh>
      <mesh position={[0, 1.92, -5.985]} rotation={[0, Math.PI, 0]} material={mats.rearCounterweightDecal}>
        <planeGeometry args={[4.9, 2.1]} />
      </mesh>

      {/* Rear & Side KomVision 7-Camera Pods + Rear Work Lights */}
      <mesh position={[0, 3.16, -5.94]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.28, 0.16, 0.18]} />
      </mesh>
      {[-1.85, 1.85].map((rx, idx) => (
        <group key={idx} position={[rx, 3.16, -5.94]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.22, 0.15, 0.14]} />
          </mesh>
          <mesh position={[0, 0, -0.074]} rotation={[0, Math.PI, 0]} material={mats.workLightLens}>
            <planeGeometry args={[0.16, 0.1]} />
          </mesh>
        </group>
      ))}

      {/* Right-Hand Service Catwalk (z = -4.90..+1.85, open front entry to caged emergency/service ladder) */}
      <group position={[-3.14, 0.24, -1.525]}>
        <mesh material={mats.diamondPlate} castShadow receiveShadow>
          <boxGeometry args={[1.04, 0.08, 6.75]} />
        </mesh>
        {[-2.9, -1.45, 0, 1.45, 2.9].map((gz, idx) => (
          <mesh key={idx} position={[0.2, -0.1, gz]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.64, 0.14, 0.14]} />
          </mesh>
        ))}
        {/* Yellow outer safety toe-board */}
        <mesh position={[-0.5, 0.08, 0]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.035, 0.12, 6.72]} />
        </mesh>
        {/* Outer double yellow guardrail */}
        <mesh position={[-0.48, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 6.72, 8]} />
        </mesh>
        <mesh position={[-0.48, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint}>
          <cylinderGeometry args={[0.026, 0.026, 6.72, 8]} />
        </mesh>
        {[-3.36, -1.68, 0, 1.68, 3.36].map((pz, idx) => (
          <mesh key={idx} position={[-0.48, 0.51, pz]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.032, 0.032, 1.02, 8]} />
          </mesh>
        ))}
        <group position={[0, 0, -3.36]}>
          <mesh position={[0, 1.02, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.96, 8]} />
          </mesh>
          <mesh position={[0, 0.54, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.yellowPaint}>
            <cylinderGeometry args={[0.024, 0.024, 0.96, 8]} />
          </mesh>
        </group>
      </group>

      {/* Front-Right Vertical Caged Service / Emergency Ladder (x = -3.18, z = +1.90, outboard of -2.705m track) */}
      <group position={[-3.18, 0, 1.9]}>
        {[-0.24, 0.24].map((lx, idx) => (
          <group key={idx}>
            <mesh position={[lx, -0.35, 0]} material={mats.yellowPaint} castShadow>
              <cylinderGeometry args={[0.024, 0.024, 3.22, 8]} />
            </mesh>
            {/* Walk-through top grab-rail returns onto RH catwalk */}
            <mesh position={[lx, 1.26, -0.1]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint} castShadow>
              <cylinderGeometry args={[0.024, 0.024, 0.22, 8]} />
            </mesh>
            <mesh position={[lx, 0.78, -0.1]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint}>
              <cylinderGeometry args={[0.02, 0.02, 0.22, 8]} />
            </mesh>
          </group>
        ))}
        {[-1.78, -1.48, -1.18, -0.88, -0.58, -0.28, 0.02, 0.32].map((ry, idx) => (
          <group key={idx} position={[0, ry, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame} castShadow>
              <cylinderGeometry args={[0.018, 0.018, 0.48, 8]} />
            </mesh>
            <mesh position={[0, 0.012, 0]} material={mats.yellowPaint}>
              <boxGeometry args={[0.38, 0.01, 0.022]} />
            </mesh>
          </group>
        ))}
        {/* Rear Ladder Safety Cage Hoops & Vertical Straps */}
        {[-0.15, 0.35, 0.85].map((cy, idx) => (
          <group key={idx} position={[0, cy, 0.32]}>
            <mesh position={[0, 0, 0.34]} material={mats.yellowPaint} castShadow>
              <boxGeometry args={[0.52, 0.028, 0.028]} />
            </mesh>
            {[-0.25, 0.25].map((cx, sIdx) => (
              <mesh key={sIdx} position={[cx, 0, 0]} material={mats.yellowPaint}>
                <boxGeometry args={[0.028, 0.028, 0.68]} />
              </mesh>
            ))}
          </group>
        ))}
        {[-0.25, 0, 0.25].map((vx, idx) => (
          <mesh key={idx} position={[vx, 0.35, 0.65]} material={mats.yellowPaint}>
            <cylinderGeometry args={[0.014, 0.014, 1.06, 6]} />
          </mesh>
        ))}
      </group>

      {/* Engine-House Rooftop Access Ladders (RH catwalk -> roof + Front deck -> roof, connecting both sides) */}
      <group position={[-2.62, 0, -0.92]}>
        {[-0.22, 0.22].map((lz, idx) => (
          <mesh key={idx} position={[0, 2.35, lz]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 4.22, 8]} />
          </mesh>
        ))}
        {Array.from({ length: 10 }, (_, i) => 0.56 + i * 0.3).map((ry, idx) => (
          <mesh key={idx} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.016, 0.016, 0.44, 8]} />
          </mesh>
        ))}
      </group>
      <group position={[1.25, 0, -0.6]}>
        {[-0.22, 0.22].map((lx, idx) => (
          <mesh key={idx} position={[lx, 2.48, 0]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 3.96, 8]} />
          </mesh>
        ))}
        {Array.from({ length: 9 }, (_, i) => 0.8 + i * 0.3).map((ry, idx) => (
          <mesh key={idx} position={[0, ry, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.016, 0.016, 0.44, 8]} />
          </mesh>
        ))}
      </group>

      {/* =========================================================================================
          PRIMARY LEFT-SIDE BOARDING ROUTE (Unbroken Ground -> 45° Hydraulic Stairway -> Mid Catwalk -> Cab Stairs -> Door)
          All outer handrails strictly aligned on x = +3.62 for unmistakable visual clarity
          ========================================================================================= */}

      {/* Segment 1: LH 45° Hydraulic Boarding Stairway (x = +3.30, ascends ground z=-5.50,y=-2.00 -> catwalk z=-3.26,y=+0.24) */}
      <group position={[3.3, 0, 0]}>
        {[-0.32, 0.32].map((sx, idx) => (
          <group key={idx}>
            {/* Boxed structural stringers (+Z box tilted -Math.PI/4 -> rises along +Y,+Z) */}
            <mesh position={[sx, -0.88, -4.38]} rotation={[-Math.PI / 4, 0, 0]} material={mats.yellowPaint} castShadow>
              <boxGeometry args={[0.06, 0.18, 3.18]} />
            </mesh>
            {/* Parallel double yellow handrails (+Y cylinder tilted +Math.PI/4 -> parallel to stringers) */}
            <mesh position={[sx, 0.14, -4.38]} rotation={[Math.PI / 4, 0, 0]} material={mats.yellowPaint} castShadow>
              <cylinderGeometry args={[0.028, 0.028, 3.17, 8]} />
            </mesh>
            <mesh position={[sx, -0.34, -4.38]} rotation={[Math.PI / 4, 0, 0]} material={mats.yellowPaint}>
              <cylinderGeometry args={[0.022, 0.022, 3.17, 8]} />
            </mesh>
            {[
              { y: -1.49, z: -5.5 },
              { y: -0.37, z: -4.38 },
              { y: 0.75, z: -3.26 },
            ].map((st, sIdx) => (
              <mesh key={sIdx} position={[sx, st.y, st.z]} material={mats.yellowPaint} castShadow>
                <cylinderGeometry args={[0.028, 0.028, 1.02, 8]} />
              </mesh>
            ))}
          </group>
        ))}

        <HighDetailStairTreads treads={lh45StairTreads} width={0.58} mats={mats} />

        {/* Bottom Fold-Down Ground Entry Threshold Step (world Y = 0.26m) */}
        <group position={[0, -2.02, -5.56]}>
          <mesh material={mats.diamondPlate} castShadow>
            <boxGeometry args={[0.58, 0.045, 0.26]} />
          </mesh>
          <mesh position={[0, 0.008, -0.12]} material={mats.yellowPaint}>
            <boxGeometry args={[0.58, 0.05, 0.03]} />
          </mesh>
        </group>

        {/* Ground-Level Hydraulic Stairway Switch & Emergency Stop Box */}
        <group position={[0.38, -1.22, -5.5]}>
          <mesh material={mats.yellowPaint} castShadow>
            <boxGeometry args={[0.14, 0.24, 0.16]} />
          </mesh>
          <mesh position={[0.075, 0.04, 0]} material={mats.safetyRed}>
            <cylinderGeometry args={[0.026, 0.026, 0.03, 10]} />
          </mesh>
        </group>

        {/* Hydraulic Folding Hinge Clevis & Dual Actuation Cylinders under Stairway */}
        <mesh position={[0, 0.1, -3.26]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.72, 0.22, 0.22]} />
        </mesh>
        <mesh position={[0, 0.1, -3.26]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.055, 0.055, 0.78, 12]} />
        </mesh>
        {[-0.24, 0.24].map((cx, idx) => (
          <group key={idx}>
            <mesh position={[cx, -0.24, -3.7]} rotation={[0.77, 0, 0]} material={mats.darkFrame} castShadow>
              <cylinderGeometry args={[0.055, 0.055, 0.78, 10]} />
            </mesh>
            <mesh position={[cx, -0.72, -4.16]} rotation={[0.77, 0, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.034, 0.034, 0.62, 10]} />
            </mesh>
            <mesh position={[cx, -0.94, -4.38]} material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.09, 0.14, 0.14]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Segment 2: LH Mid Catwalk Landing (z = -3.26..-1.32, continuous bridge between 45° stairway & cab stairs) */}
      <group position={[3.14, 0.24, -2.29]}>
        <mesh material={mats.diamondPlate} castShadow receiveShadow>
          <boxGeometry args={[1.04, 0.08, 1.94]} />
        </mesh>
        {[-0.72, 0, 0.72].map((gz, idx) => (
          <mesh key={idx} position={[-0.2, -0.1, gz]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.64, 0.14, 0.14]} />
          </mesh>
        ))}
        {/* Yellow outer safety toe-board */}
        <mesh position={[0.5, 0.08, 0]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.035, 0.12, 1.92]} />
        </mesh>
        {/* Outer double yellow guardrail aligned at x = +3.62 (+0.48 local) */}
        <mesh position={[0.48, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 1.94, 8]} />
        </mesh>
        <mesh position={[0.48, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint}>
          <cylinderGeometry args={[0.026, 0.026, 1.94, 8]} />
        </mesh>
        <mesh position={[0.48, 0.51, 0]} material={mats.yellowPaint} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 1.02, 8]} />
        </mesh>
      </group>

      {/* Secondary Emergency Engine Shut-Off Box along LH Mid Catwalk */}
      <group position={[2.6, 1.24, -2.25]}>
        <mesh material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.08, 0.22, 0.16]} />
        </mesh>
        <mesh position={[0.045, 0.03, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.safetyRed}>
          <cylinderGeometry args={[0.024, 0.024, 0.03, 10]} />
        </mesh>
      </group>

      {/* Elevated Cab Riser Pedestal (spans UpperBody y = 0.50..3.04, cleanly supporting elevated cab) */}
      <group position={[2.25, 1.77, 1.24]}>
        <mesh material={mats.yellowPaint} castShadow receiveShadow>
          <boxGeometry args={[1.32, 2.54, 1.94]} />
        </mesh>
        <mesh position={[0, -0.96, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[1.36, 0.62, 1.98]} />
        </mesh>
        <mesh position={[0, 1.22, 0.06]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[1.36, 0.12, 2.0]} />
        </mesh>
        <mesh position={[0.67, 0.04, -0.06]} material={mats.darkFrame}>
          <boxGeometry args={[0.03, 1.22, 0.96]} />
        </mesh>
        <mesh position={[0, 0.25, 0.98]} material={mats.darkFrame}>
          <boxGeometry args={[0.88, 0.64, 0.03]} />
        </mesh>
      </group>

      {/* Segment 3 & 4: LH Cab Access Staircase (z=-1.32->+0.58) + Upper Cab Door Landing Deck (z=+0.58..+2.02) */}
      <group position={[3.3, 0, 0]}>
        <group position={[-0.02, 3.04, 1.3]}>
          <mesh material={mats.diamondPlate} castShadow receiveShadow>
            <boxGeometry args={[0.74, 0.08, 1.44]} />
          </mesh>
          {[-0.45, 0.45].map((gz, idx) => (
            <mesh key={idx} position={[-0.18, -0.1, gz]} material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.38, 0.12, 0.1]} />
            </mesh>
          ))}
          {/* Outer & Front Yellow Safety Toe-Boards */}
          <mesh position={[0.35, 0.08, 0]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[0.035, 0.12, 1.42]} />
          </mesh>
          <mesh position={[0, 0.08, 0.7]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[0.72, 0.12, 0.035]} />
          </mesh>
          {/* Step-In Cab Door Sill Plate */}
          <mesh position={[-0.31, 0.05, -0.16]} material={mats.diamondPlate}>
            <boxGeometry args={[0.16, 0.03, 0.96]} />
          </mesh>
          {/* Outer landing guardrail aligned seamlessly at x = +3.62 (+0.34 local) */}
          <mesh position={[0.34, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 1.44, 8]} />
          </mesh>
          <mesh position={[0.34, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.yellowPaint}>
            <cylinderGeometry args={[0.022, 0.022, 1.44, 8]} />
          </mesh>
          {/* Front return rails */}
          <mesh position={[0, 1.02, 0.72]} rotation={[0, 0, Math.PI / 2]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 0.68, 8]} />
          </mesh>
          <mesh position={[0, 0.54, 0.72]} rotation={[0, 0, Math.PI / 2]} material={mats.yellowPaint}>
            <cylinderGeometry args={[0.022, 0.022, 0.68, 8]} />
          </mesh>
          <mesh position={[-0.34, 0.51, 0.72]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.026, 0.026, 1.02, 8]} />
          </mesh>
          {/* Inner rear return tie from inner stair rail (x = +2.98) into cab rear corner (x = +2.90) */}
          <mesh position={[-0.34, 1.02, -0.72]} rotation={[0, 0, Math.PI / 2]} material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.026, 0.026, 0.14, 8]} />
          </mesh>
          <mesh position={[-0.34, 0.54, -0.72]} rotation={[0, 0, Math.PI / 2]} material={mats.yellowPaint}>
            <cylinderGeometry args={[0.02, 0.02, 0.14, 8]} />
          </mesh>
          {[-0.72, 0, 0.72].map((pz, idx) => (
            <mesh key={idx} position={[0.34, 0.51, pz]} material={mats.yellowPaint} castShadow>
              <cylinderGeometry args={[0.028, 0.028, 1.02, 8]} />
            </mesh>
          ))}
        </group>

        {[-0.32, 0.32].map((sx, idx) => (
          <group key={idx}>
            <mesh position={[sx, 1.64, -0.37]} rotation={[-0.9746, 0, 0]} material={mats.yellowPaint} castShadow>
              <boxGeometry args={[0.06, 0.16, 3.4]} />
            </mesh>
            <mesh position={[sx, 2.66, -0.37]} rotation={[0.5962, 0, 0]} material={mats.yellowPaint} castShadow>
              <cylinderGeometry args={[0.028, 0.028, 3.384, 8]} />
            </mesh>
            <mesh position={[sx, 2.18, -0.37]} rotation={[0.5962, 0, 0]} material={mats.yellowPaint}>
              <cylinderGeometry args={[0.022, 0.022, 3.384, 8]} />
            </mesh>
            {[
              { y: 0.75, z: -1.32 },
              { y: 2.15, z: -0.37 },
              { y: 3.55, z: 0.58 },
            ].map((st, sIdx) => (
              <mesh key={sIdx} position={[sx, st.y, st.z]} material={mats.yellowPaint} castShadow>
                <cylinderGeometry args={[0.028, 0.028, 1.02, 8]} />
              </mesh>
            ))}
          </group>
        ))}
        <HighDetailStairTreads treads={lhCabStairTreads} width={0.58} mats={mats} />
      </group>

      {/* High-Mounted Pressurized Mining ROPS/OPG Level 2 Cab (world floor Y = 5.46m, OPG roof top = 7.60m) */}
      <group position={[2.25, 3.04, 1.38]}>
        <mesh position={[0, 0.07, 0]} material={mats.darkFrame} castShadow receiveShadow>
          <boxGeometry args={[1.32, 0.14, 1.96]} />
        </mesh>
        <mesh position={[0, 0.12, 0]} material={mats.diamondPlate} receiveShadow>
          <boxGeometry args={[1.22, 0.04, 1.8]} />
        </mesh>

        {/* Suspension Seat & Joysticks (exact 1:1 cab-local ergonomic coords -> seatPos [2.25, 3.595, 1.14]) */}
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

          {/* Left Pilot Pod & Joystick (grip UpperBody [2.55, 3.89, 1.32]) */}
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

          {/* Right Pilot Pod & Joystick (grip UpperBody [1.95, 3.89, 1.32]) */}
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

        {/* Slim Travel Pedestal + Twin Travel Levers (grips UpperBody [2.302/2.198, 3.85, 1.63]) */}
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

        {/* Dual Mining Displays: 7" Machine Monitor + 10" KomVision Bird's-Eye Monitor */}
        <mesh position={[-0.52, 0.66, 0.82]} rotation={[0, -0.55, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.18, 0.028, 0.028]} />
        </mesh>
        <group position={[-0.44, 0.66, 0.72]} rotation={[-0.35, 0.36, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.2, 0.15, 0.036]} />
          </mesh>
          <mesh position={[0, 0, -0.019]} rotation={[0, Math.PI, 0]} material={mats.monitorScreen}>
            <planeGeometry args={[0.17, 0.12]} />
          </mesh>
        </group>
        <group position={[-0.44, 0.88, 0.74]} rotation={[-0.25, 0.38, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.25, 0.18, 0.036]} />
          </mesh>
          <mesh position={[0, 0, -0.019]} rotation={[0, Math.PI, 0]} material={mats.monitorScreen}>
            <planeGeometry args={[0.22, 0.15]} />
          </mesh>
        </group>

        {/* Tall Mining ROPS Structural Frame Pillars */}
        {[
          [0.61, 1.09, 0.92],
          [-0.61, 1.09, 0.92],
          [0.61, 1.09, -0.92],
          [-0.61, 1.09, -0.92],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.08, 1.9, 0.08]} />
          </mesh>
        ))}

        {/* Exterior Yellow Lower Cab Skirts + High-Detail Left-Side Entry Door (facing Upper Landing) */}
        <mesh position={[-0.64, 0.38, -0.02]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.055, 0.48, 1.88]} />
        </mesh>
        <mesh position={[0, 0.38, -0.955]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[1.26, 0.48, 0.06]} />
        </mesh>
        {/* Front-left fixed skirt ahead of door B-pillar */}
        <mesh position={[0.64, 0.39, 0.63]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.055, 0.46, 0.54]} />
        </mesh>

        {/* Left-Side Cab Entry Door Surround Frame, B-Pillar Mullion, Hinges, Handle & Grab Rail */}
        <mesh position={[0.62, 1.05, -0.82]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.06, 1.82, 0.06]} />
        </mesh>
        <mesh position={[0.62, 1.05, 0.34]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.065, 1.82, 0.075]} />
        </mesh>
        <mesh position={[0.62, 1.94, -0.24]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.06, 0.07, 1.18]} />
        </mesh>
        <mesh position={[0.62, 0.16, -0.24]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.07, 0.06, 1.18]} />
        </mesh>
        <mesh position={[0.64, 0.45, -0.235]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.055, 0.54, 1.08]} />
        </mesh>
        <mesh position={[0.67, 0.46, -0.235]} material={mats.darkFrame}>
          <boxGeometry args={[0.015, 0.08, 1.06]} />
        </mesh>
        {/* 3 Heavy Exterior Door Hinges along Rear Stile */}
        {[0.38, 1.04, 1.7].map((hy, idx) => (
          <group key={idx} position={[0.665, hy, -0.8]}>
            <mesh material={mats.darkFrame} castShadow>
              <cylinderGeometry args={[0.024, 0.024, 0.09, 8]} />
            </mesh>
            <mesh position={[-0.015, 0, 0.03]} material={mats.darkFrame}>
              <boxGeometry args={[0.025, 0.085, 0.06]} />
            </mesh>
          </group>
        ))}
        {/* Exterior Door Latch Housing & Machined Pull Handle */}
        <mesh position={[0.665, 0.92, 0.22]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.02, 0.18, 0.14]} />
        </mesh>
        <mesh position={[0.69, 0.92, 0.22]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.032, 0.12, 0.028]} />
        </mesh>
        {/* Exterior Vertical Yellow Boarding Grab Rail beside Cab Door */}
        <group position={[0.71, 1.18, 0.42]}>
          <mesh material={mats.yellowPaint} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.78, 8]} />
          </mesh>
          {[-0.36, 0.36].map((sy, idx) => (
            <mesh key={idx} position={[-0.04, sy, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.yellowPaint}>
              <cylinderGeometry args={[0.016, 0.016, 0.09, 8]} />
            </mesh>
          ))}
        </group>

        {/* OPG Level 2 Heavy Front Windshield Rock-Guard Slats & Brackets */}
        {[-0.54, 0.54].map((gx, idx) => (
          <mesh key={idx} position={[gx, 1.32, 1.01]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.04, 1.12, 0.04]} />
          </mesh>
        ))}
        {[0.84, 1.03, 1.22, 1.41, 1.6, 1.79].map((gy, idx) => (
          <mesh key={idx} position={[0, gy, 1.01]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[1.12, 0.03, 0.036]} />
          </mesh>
        ))}

        {/* Large Mining Rearview Mirrors */}
        <group position={[0.72, 1.56, 0.96]}>
          <mesh position={[-0.055, 0, -0.04]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
          </mesh>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.075, 0.28, 0.15]} />
          </mesh>
        </group>

        {/* Cab Roof + OPG Level 2 Falling-Object Top Guard Cage + Twin Work Lights + Beacon (top world Y = 7.60m) */}
        <group position={[0, 2.04, 0]}>
          <mesh material={mats.darkFrame} castShadow receiveShadow>
            <boxGeometry args={[1.32, 0.1, 1.96]} />
          </mesh>
          <mesh position={[0, 0.02, 0.96]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[1.34, 0.075, 0.14]} />
          </mesh>
          <mesh position={[0, 0.14, 0.04]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[1.24, 0.05, 1.72]} />
          </mesh>
          {[
            [-0.56, 0.09, -0.74],
            [0.56, 0.09, -0.74],
            [-0.56, 0.09, 0.82],
            [0.56, 0.09, 0.82],
          ].map((sp, idx) => (
            <mesh key={idx} position={sp as [number, number, number]} material={mats.darkFrame}>
              <boxGeometry args={[0.06, 0.1, 0.06]} />
            </mesh>
          ))}
          {[-0.4, 0.4].map((lx, idx) => (
            <group key={idx} position={[lx, -0.07, 0.94]}>
              <mesh material={mats.darkFrame} castShadow>
                <boxGeometry args={[0.13, 0.095, 0.095]} />
              </mesh>
              <mesh position={[0, 0, 0.05]} material={mats.workLightLens}>
                <planeGeometry args={[0.105, 0.072]} />
              </mesh>
            </group>
          ))}
          <mesh ref={refs.beaconRef} position={[0, 0.24, -0.7]} material={mats.amberBeacon}>
            <cylinderGeometry args={[0.085, 0.1, 0.18, 12]} />
          </mesh>
          <mesh position={[-0.48, 0.26, -0.78]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.015, 0.022, 0.34, 8]} />
          </mesh>
        </group>

        {/* 4 Thin Translucent Cab Window Panes */}
        <mesh position={[0, 1.09, 0.92]} material={mats.cabGlass}>
          <boxGeometry args={[1.18, 1.8, 0.014]} />
        </mesh>
        <mesh position={[0, 1.09, -0.92]} material={mats.cabGlass}>
          <boxGeometry args={[1.18, 1.8, 0.014]} />
        </mesh>
        <mesh position={[0.61, 1.09, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.014, 1.8, 1.76]} />
        </mesh>
        <mesh position={[-0.61, 1.09, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.014, 1.8, 1.76]} />
        </mesh>
      </group>

      {/* Massive Central Mining Boom Mount Bracket (x = 0) + Dual Forward Lower Cylinder Lugs */}
      <group position={[0, 1.4, 1.6]}>
        <mesh position={[0, -0.16, -0.08]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[1.48, 1.32, 1.34]} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.18, 0.18, 1.6, 16]} />
        </mesh>
        {[-0.72, 0.72].map((lx, idx) => (
          <mesh key={idx} position={[lx, -0.78, 0.86]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.28, 0.52, 0.74]} />
          </mesh>
        ))}
      </group>

      {/* Dual Boom Cylinder Anchors A (symmetric ±0.72 around BOOM_PIVOT.x = 0) */}
      <object3D ref={refs.boomCylA1} position={[0.72, 0.62, 2.52]} />
      <object3D ref={refs.boomCylA2} position={[-0.72, 0.62, 2.52]} />
    </group>
  );
}

export function PC2000_11RBoomColliders() {
  return (
    <>
      <CuboidCollider args={[0.4, 0.54, 2.45]} position={[0, 1.64, 2.15]} rotation={[-0.62, 0, 0]} />
      <CuboidCollider args={[0.38, 0.44, 2.52]} position={[0, 1.92, 6.26]} rotation={[0.48, 0, 0]} />
    </>
  );
}

export function PC2000_11RBoomVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC2000Materials();

  const { boomBodyGeo, leftPipeGeo, rightPipeGeo } = useMemo(() => {
    // Massive 8.70m mining backhoe boom ending at ARM_PIVOT = [0, 0.85, 8.66]
    const shape = new THREE.Shape();
    shape.moveTo(-0.34, -0.36);
    shape.quadraticCurveTo(2.15, 0.96, 4.08, 2.58);
    shape.lineTo(8.72, 0.54);
    shape.quadraticCurveTo(8.92, 0.82, 8.72, 1.18);
    shape.lineTo(4.52, 3.52);
    shape.quadraticCurveTo(3.98, 3.82, 3.44, 3.48);
    shape.quadraticCurveTo(1.72, 1.84, -0.28, 0.48);
    shape.quadraticCurveTo(-0.52, 0.04, -0.34, -0.36);
    shape.closePath();

    const boomGeo = createSideProfileGeometry(shape, 0.78, 0.048, 2);

    const makePipe = (sideSign: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideSign * 0.31, 0.68, 0.46),
          new THREE.Vector3(sideSign * 0.32, 2.08, 2.08),
          new THREE.Vector3(sideSign * 0.32, 3.52, 4.06),
          new THREE.Vector3(sideSign * 0.31, 2.4, 6.42),
          new THREE.Vector3(sideSign * 0.3, 1.38, 8.34),
        ]),
        24,
        0.048,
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
      <mesh position={[0.442, 1.98, 6.42]} rotation={[0.48, Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[3.1, 0.52]} />
      </mesh>
      <mesh position={[-0.442, 1.98, 6.42]} rotation={[0.48, -Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[3.1, 0.52]} />
      </mesh>

      {/* Massive Elbow Casting, Underside Boom Cyl Lug & Arm Cylinder Bracket */}
      <mesh position={[0, 3.06, 4.2]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.92, 0.96, 1.12]} />
      </mesh>
      <mesh position={[0, 3.6, 4.24]} rotation={[0.35, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.64, 0.68, 0.64]} />
      </mesh>
      <mesh position={[0, 2.1, 3.68]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.92, 0.48, 0.54]} />
      </mesh>
      <mesh position={[0, 2.02, 3.68]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.135, 0.135, 1.62, 14]} />
      </mesh>

      <mesh geometry={leftPipeGeo} material={mats.darkFrame} castShadow />
      <mesh geometry={rightPipeGeo} material={mats.darkFrame} castShadow />
      {[
        [0, 2.02, 2.04],
        [0, 3.38, 4.08],
        [0, 2.34, 6.48],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame}>
          <boxGeometry args={[0.92, 0.13, 0.16]} />
        </mesh>
      ))}

      {/* Twin Bracketed Boom Side LED Work Lights */}
      {[-0.48, 0.48].map((lx, idx) => (
        <group key={idx} position={[lx, 2.48, 4.92]} rotation={[0.22, 0, 0]}>
          <mesh position={[lx > 0 ? -0.04 : 0.04, 0, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.08, 0.07, 0.07]} />
          </mesh>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.18, 0.19, 0.18]} />
          </mesh>
          <mesh position={[0, 0, 0.095]} material={mats.workLightLens}>
            <planeGeometry args={[0.14, 0.145]} />
          </mesh>
        </group>
      ))}

      {/* Arm Pivot Pin Boss & Pin at [0, 0.85, 8.66] */}
      <mesh position={[0, 0.85, 8.66]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.28, 0.28, 0.94, 16]} />
      </mesh>
      <mesh position={[0, 0.85, 8.66]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.16, 0.16, 1.08, 14]} />
      </mesh>

      <object3D ref={refs.boomCylB1} position={[0.72, 2.02, 3.68]} />
      <object3D ref={refs.boomCylB2} position={[-0.72, 2.02, 3.68]} />
      <object3D ref={refs.armCylA} position={[0, 3.74, 4.24]} />
    </group>
  );
}

export function PC2000_11RArmColliders() {
  return <CuboidCollider args={[0.3, 2.02, 0.36]} position={[0, -1.9, 0]} />;
}

export function PC2000_11RArmVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC2000Materials();

  const { armBodyGeo, hoseGeo, linkGeo } = useMemo(() => {
    // Massive 3.90m mining arm ending at BUCKET_PIVOT = [0, -3.90, 0]
    const shape = new THREE.Shape();
    shape.moveTo(-0.3, 1.12);
    shape.lineTo(0.2, 1.12);
    shape.lineTo(0.4, 0.08);
    shape.lineTo(0.32, -3.22);
    shape.lineTo(0.18, -3.98);
    shape.lineTo(-0.19, -3.98);
    shape.lineTo(-0.33, -3.18);
    shape.lineTo(-0.4, 0.12);
    shape.closePath();

    const armGeo = createSideProfileGeometry(shape, 0.56, 0.04, 2);

    const hGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.31, 0.48, -0.11),
        new THREE.Vector3(0.32, -1.16, 0.04),
        new THREE.Vector3(0.31, -2.74, 0.095),
      ]),
      14,
      0.044,
      8,
      false
    );

    const lGeo = new THREE.BoxGeometry(0.118, 0.155, PC2000_LINK_LEN);
    lGeo.translate(0, 0, PC2000_LINK_LEN * 0.5);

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

      <mesh position={[0.325, -1.68, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.016, 2.34, 0.115]} />
      </mesh>
      <mesh position={[-0.325, -1.68, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.016, 2.34, 0.115]} />
      </mesh>

      <mesh position={[0, -0.62, 0.42]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.46, 0.52, 0.44]} />
      </mesh>

      <mesh geometry={hoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      {/* Massive Bucket Pivot Boss at [0, -3.90, 0] */}
      <mesh position={[0, -3.9, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.23, 0.23, 0.74, 16]} />
      </mesh>
      <mesh position={[0, -3.9, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.135, 0.135, 0.86, 14]} />
      </mesh>

      <group ref={refs.linkage?.guideLinkRef} position={[0, PC2000_LINK_G_Y, PC2000_LINK_G_Z]}>
        <mesh position={[0.215, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.215, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.082, 0.082, 0.66, 12]} />
        </mesh>
      </group>

      <group ref={refs.linkage?.powerLinkRef} position={[0, -3.17, 1.005]}>
        <mesh position={[0.16, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.16, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
      </group>

      <group ref={refs.linkage?.jointPinRef} position={[0, -3.17, 1.005]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.086, 0.086, 0.66, 12]} />
        </mesh>
        <object3D ref={refs.bucketCylB} position={[0, 0, 0]} />
      </group>

      <object3D ref={refs.armCylB} position={[0, 1.06, -0.16]} />
      <object3D ref={refs.bucketCylA} position={[0, -0.62, 0.48]} />
    </group>
  );
}

export function PC2000_11RBucketColliders() {
  return (
    <>
      <CuboidCollider args={[1.32, 0.15, 1.24]} position={[0, -2.04, -0.32]} friction={0.8} />
      <CuboidCollider args={[1.32, 0.64, 0.15]} position={[0, -1.4, 0.88]} friction={0.8} />
      <CuboidCollider
        args={[1.32, 0.62, 0.15]}
        position={[0, -0.52, 0.6]}
        rotation={[-0.4, 0, 0]}
        friction={0.8}
      />
      <CuboidCollider args={[0.11, 1.0, 1.24]} position={[1.32, -1.2, -0.28]} friction={0.7} />
      <CuboidCollider args={[0.11, 1.0, 1.24]} position={[-1.32, -1.2, -0.28]} friction={0.7} />
    </>
  );
}

export function PC2000_11RBucketVisuals() {
  const mats = usePC2000Materials();

  const { cheekPlateGeo, wrapperShellGeo } = useMemo(() => {
    // Colossal 12.0m³ (2,720mm wide) mining backhoe rock bucket
    const cheek = new THREE.Shape();
    cheek.moveTo(0.32, 0.18);
    cheek.lineTo(0.84, 0.4);
    cheek.quadraticCurveTo(1.04, -0.82, 0.78, -1.8);
    cheek.quadraticCurveTo(0.36, -2.22, -1.52, -2.08);
    cheek.lineTo(-1.12, -1.36);
    cheek.lineTo(-0.34, -0.06);
    cheek.closePath();

    const cGeo = createSideProfileGeometry(cheek, 0.1, 0.008, 1);

    const shell = new THREE.Shape();
    shell.moveTo(0.36, -0.06);
    shell.lineTo(0.82, -0.56);
    shell.quadraticCurveTo(1.02, -1.46, 0.7, -2.02);
    shell.quadraticCurveTo(0.06, -2.18, -1.48, -2.08);
    shell.lineTo(-1.48, -1.94);
    shell.quadraticCurveTo(0.0, -2.02, 0.54, -1.88);
    shell.quadraticCurveTo(0.82, -1.42, 0.65, -0.6);
    shell.lineTo(0.28, -0.09);
    shell.closePath();
    const wGeo = createSideProfileGeometry(shell, 2.48, 0.008, 1);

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
      <mesh position={[1.28, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />
      <mesh position={[-1.28, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />

      {[-0.34, 0.34].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.12, 0.34]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.13, 0.62, 0.78]} />
        </mesh>
      ))}
      <mesh
        position={[0, PC2000_BUCKET_EAR_Y, PC2000_BUCKET_EAR_Z]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.machinedSteel}
      >
        <cylinderGeometry args={[0.092, 0.092, 0.84, 12]} />
      </mesh>

      {/* Heavy Mining Bottom Wear Shroud Ribs */}
      {[-0.84, -0.28, 0.28, 0.84].map((rx, idx) => (
        <mesh key={idx} position={[rx, -1.62, 0.84]} rotation={[0.38, 0, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.14, 1.04, 0.085]} />
        </mesh>
      ))}

      {/* 2,720mm Spade Rock Cutting Edge + Lip Shrouds + 5 Giant KMAX Rock Teeth */}
      <mesh position={[0, -2.04, -1.5]} material={mats.machinedSteel} castShadow>
        <boxGeometry args={[2.72, 0.16, 0.32]} />
      </mesh>
      {[-1.34, 1.34].map((sx, idx) => (
        <mesh key={idx} position={[sx, -1.7, -1.06]} rotation={[-0.5, 0, 0]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.1, 0.76, 0.27]} />
        </mesh>
      ))}
      {[-1.02, -0.51, 0, 0.51, 1.02].map((tx, idx) => (
        <mesh
          key={idx}
          position={[tx, -2.05, -1.74]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.machinedSteel}
          castShadow
        >
          <coneGeometry args={[0.11, 0.44, 4]} />
        </mesh>
      ))}
    </group>
  );
}

export function PC2000_11RCylinders({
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
        tubeLength={2.95}
        rodLength={2.75}
        tubeRadius={0.165}
        rodRadius={0.108}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={boomCylRef2}
        tubeLength={2.95}
        rodLength={2.75}
        tubeRadius={0.165}
        rodRadius={0.108}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={armCylRef}
        tubeLength={3.45}
        rodLength={3.25}
        tubeRadius={0.175}
        rodRadius={0.112}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={bucketCylRef}
        tubeLength={2.05}
        rodLength={1.9}
        tubeRadius={0.145}
        rodRadius={0.092}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
    </>
  );
}
