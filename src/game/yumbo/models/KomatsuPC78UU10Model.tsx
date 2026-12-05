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
  getPc78uu10SidePanelTexture,
} from '../../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from '../HydraulicCylinder';
import { createSideProfileGeometry, type LinkageRefs, type YumboModelRefs } from './types';

// Komatsu PC78UU-10 4-bar bucket linkage constants (1:1 real-world meters)
const PC78UU10_LINK_G_Y = -1.64;
const PC78UU10_LINK_G_Z = 0.068;
const PC78UU10_BUCKET_EAR_Y = 0.116;
const PC78UU10_BUCKET_EAR_Z = 0.24;
const PC78UU10_LINK_LEN = 0.355;

export function updatePC78UU10Linkage(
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
  const eY = bucketPivot[1] + (PC78UU10_BUCKET_EAR_Y * cosT - PC78UU10_BUCKET_EAR_Z * sinT);
  const eZ = bucketPivot[2] + (PC78UU10_BUCKET_EAR_Y * sinT + PC78UU10_BUCKET_EAR_Z * cosT);

  const j = solveFourBarLinkage2D(
    PC78UU10_LINK_G_Y,
    PC78UU10_LINK_G_Z,
    eY,
    eZ,
    PC78UU10_LINK_LEN,
    PC78UU10_LINK_LEN,
    true
  );

  guideLink.rotation.x = Math.atan2(-(j.y - PC78UU10_LINK_G_Y), j.z - PC78UU10_LINK_G_Z);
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

function usePC78UU10Materials() {
  const mats = useMemo(() => {
    const paintRoughnessTex = getPaintRoughnessTexture();
    const diamondPlateTex = getDiamondPlateTexture();
    const boomDecalTex = getKomatsuBoomDecalTexture();
    const sidePanelTex = getPc78uu10SidePanelTexture();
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
      counterweightCast: new THREE.MeshStandardMaterial({
        color: '#20242b',
        roughness: 0.62,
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
      rearDecal: new THREE.MeshStandardMaterial({
        map: rearDecalTex,
        roughness: 0.5,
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

export function PC78UU10UndercarriageColliders() {
  return (
    <>
      <CuboidCollider args={[1.165, 0.31, 1.42]} position={[0, 0.315, 0]} friction={1.1} />
      <CuboidCollider args={[1.165, 0.22, 0.11]} position={[0, 0.225, 1.64]} friction={0.8} />
    </>
  );
}

export function PC78UU10UndercarriageVisuals({
  leftTrackTex,
  rightTrackTex,
}: {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
}) {
  const mats = usePC78UU10Materials();

  const { bladeMoldboardGeo, steelTrackSideGeo } = useMemo(() => {
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.055, -0.205);
    bladeShape.quadraticCurveTo(-0.095, 0.0, 0.03, 0.225);
    bladeShape.lineTo(0.095, 0.225);
    bladeShape.quadraticCurveTo(-0.025, 0.0, 0.12, -0.205);
    bladeShape.closePath();
    const bladeGeo = createSideProfileGeometry(bladeShape, 2.30, 0.009, 1);

    const frameShape = new THREE.Shape();
    const halfLen = 1.11;
    const rad = 0.31;
    frameShape.moveTo(-halfLen, -rad);
    frameShape.lineTo(halfLen, -rad);
    frameShape.absarc(halfLen, 0, rad, -Math.PI / 2, Math.PI / 2, false);
    frameShape.lineTo(-halfLen, rad);
    frameShape.absarc(-halfLen, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
    const trackGeo = createSideProfileGeometry(frameShape, 0.43, 0.01, 2);

    return { bladeMoldboardGeo: bladeGeo, steelTrackSideGeo: trackGeo };
  }, []);

  useEffect(() => {
    return () => {
      bladeMoldboardGeo.dispose();
      steelTrackSideGeo.dispose();
    };
  }, [bladeMoldboardGeo, steelTrackSideGeo]);

  return (
    <group>
      {/* Left & Right 450mm Steel Crawler Tracks (2,330mm overall width, 2,840mm length) */}
      {[
        { x: 0.94, tex: leftTrackTex },
        { x: -0.94, tex: rightTrackTex },
      ].map((track, idx) => (
        <group key={idx} position={[track.x, 0.315, 0]}>
          <mesh geometry={steelTrackSideGeo} castShadow receiveShadow>
            <meshStandardMaterial map={track.tex} roughness={0.78} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0.285, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.45, 0.05, 2.22]} />
            <meshStandardMaterial map={track.tex} roughness={0.8} metalness={0.3} />
          </mesh>
          <mesh position={[0, -0.285, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.45, 0.05, 2.22]} />
            <meshStandardMaterial map={track.tex} roughness={0.82} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, 1.11]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.31, 0.31, 0.45, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.8} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, -1.11]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.31, 0.31, 0.45, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.8} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.015, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.46, 0.21, 2.06]} />
          </mesh>
          <mesh position={[0, 0, 1.11]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.20, 0.20, 0.465, 14]} />
          </mesh>
          <mesh position={[0, 0, 1.11]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.088, 0.088, 0.48, 10]} />
          </mesh>
          <mesh position={[0, 0, -1.11]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.215, 0.215, 0.465, 14]} />
          </mesh>
          <mesh position={[0, 0, -1.11]} rotation={[0, 0, Math.PI / 2]} material={mats.counterweightCast}>
            <cylinderGeometry args={[0.125, 0.125, 0.48, 10]} />
          </mesh>
          {[-0.68, -0.34, 0, 0.34, 0.68].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, -0.19, rz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.078, 0.078, 0.46, 10]} />
            </mesh>
          ))}
          <mesh position={[0, 0.19, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.068, 0.068, 0.455, 10]} />
          </mesh>
        </group>
      ))}

      {/* Heavy X-Frame Carbody & Slewing Bearing */}
      <mesh position={[0, 0.44, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[1.36, 0.21, 1.44]} />
      </mesh>
      <mesh position={[0, 0.61, 0]} material={mats.counterweightCast} castShadow>
        <cylinderGeometry args={[0.62, 0.66, 0.17, 24]} />
      </mesh>
      <mesh position={[0, 0.708, 0]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.55, 0.55, 0.028, 24]} />
      </mesh>

      {/* 2,330mm x 440mm Front Dozer Blade */}
      <group position={[0, 0.225, 1.64]}>
        <mesh geometry={bladeMoldboardGeo} material={mats.yellowPaint} castShadow receiveShadow />
        <mesh position={[0, -0.205, 0.095]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[2.33, 0.052, 0.065]} />
        </mesh>
        <mesh position={[0, -0.015, -0.06]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[2.00, 0.11, 0.085]} />
        </mesh>
        {[-0.56, 0.56].map((ax, idx) => (
          <group key={idx}>
            <mesh position={[ax, -0.015, -0.48]} rotation={[0.14, 0, 0]} material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.105, 0.12, 0.90]} />
            </mesh>
            <mesh position={[ax, -0.015, -0.035]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.036, 0.036, 0.14, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.13, -0.29]} rotation={[1.25, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.048, 0.048, 0.48, 10]} />
        </mesh>
        <mesh position={[0, 0.08, -0.10]} rotation={[1.25, 0, 0]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.03, 0.03, 0.31, 10]} />
        </mesh>
      </group>
    </group>
  );
}

export function PC78UU10UpperBodyColliders() {
  return (
    <>
      <CuboidCollider args={[1.08, 0.44, 1.16]} position={[0, 0.46, -0.08]} />
      <CuboidCollider args={[0.50, 0.92, 0.72]} position={[0.58, 1.10, 0.08]} />
    </>
  );
}

export function PC78UU10UpperBodyVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC78UU10Materials();

  const { rightEngineHoodGeo, hoseArchGeo } = useMemo(() => {
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-1.02, 0.20);
    hoodShape.lineTo(0.86, 0.20);
    hoodShape.quadraticCurveTo(0.94, 0.56, 0.76, 0.78);
    hoodShape.lineTo(0.18, 0.92);
    hoodShape.quadraticCurveTo(-0.46, 1.02, -0.98, 0.86);
    hoodShape.quadraticCurveTo(-1.08, 0.72, -1.06, 0.36);
    hoodShape.closePath();
    const hGeo = createSideProfileGeometry(hoodShape, 0.96, 0.04, 3);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.06, 0.46, 0.64),
      new THREE.Vector3(-0.04, 0.74, 0.88),
      new THREE.Vector3(-0.05, 0.70, 1.14),
    ]);
    const hArch = new THREE.TubeGeometry(hoseCurve, 12, 0.024, 8, false);

    return { rightEngineHoodGeo: hGeo, hoseArchGeo: hArch };
  }, []);

  useEffect(() => {
    return () => {
      rightEngineHoodGeo.dispose();
      hoseArchGeo.dispose();
    };
  }, [rightEngineHoodGeo, hoseArchGeo]);

  return (
    <group>
      {/* Compact Ultra-Urban Tight-Tail Counterweight (1,390mm Tail Swing Radius) */}
      <mesh position={[0, 0.34, -0.10]} material={mats.counterweightCast} castShadow receiveShadow>
        <cylinderGeometry args={[1.24, 1.26, 0.52, 30, 1, false, Math.PI * 0.52, Math.PI * 0.96]} />
      </mesh>
      <mesh position={[0, 0.11, 0.0]} material={mats.counterweightCast} castShadow receiveShadow>
        <boxGeometry args={[2.04, 0.20, 2.12]} />
      </mesh>

      {/* Right-Side (-X) Engine & Hydraulic Bay */}
      <group position={[-0.54, 0, -0.10]}>
        <mesh geometry={rightEngineHoodGeo} material={mats.yellowPaint} castShadow receiveShadow />
        <mesh position={[-0.525, 0.58, -0.08]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideDecal}>
          <planeGeometry args={[1.26, 0.46]} />
        </mesh>
        {[-0.24, 0.24].map((lz, idx) => (
          <group key={idx} position={[-0.52, 0.40, lz]} rotation={[0, -Math.PI / 2, 0]}>
            {[0, 0.055, 0.11].map((ly, row) => (
              <mesh key={row} position={[0, ly, 0]} material={mats.darkFrame}>
                <boxGeometry args={[0.26, 0.024, 0.018]} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Top Deck Safety Handrail */}
        <group position={[0.04, 1.08, -0.22]}>
          <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.014, 0.014, 0.96, 8]} />
          </mesh>
          {[-0.42, 0.42].map((pz, idx) => (
            <mesh key={idx} position={[0, -0.03, pz]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.013, 0.013, 0.30, 8]} />
            </mesh>
          ))}
        </group>
        {/* Vertical Exhaust Stack */}
        <group position={[-0.20, 1.04, -0.70]}>
          <mesh material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.04, 0.044, 0.54, 12]} />
          </mesh>
          <mesh position={[0, 0.27, -0.035]} rotation={[-0.65, 0, 0]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.038, 0.04, 0.13, 12]} />
          </mesh>
        </group>
      </group>

      {/* Rear KOMATSU Badge & KomVision Camera Pod */}
      <mesh position={[0, 0.38, -1.368]} rotation={[0, Math.PI, 0]} material={mats.rearDecal}>
        <planeGeometry args={[1.14, 0.28]} />
      </mesh>
      <mesh position={[0, 0.64, -1.30]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.12, 0.075, 0.085]} />
      </mesh>

      {/* Left-Side (+X = +0.58) Large ROPS Cab with Rail-Line Sliding Door (World Roof Top = 2,730mm) */}
      <group position={[0.58, 0.16, 0.08]}>
        <mesh position={[0, 0.07, 0]} material={mats.darkFrame} castShadow receiveShadow>
          <boxGeometry args={[1.00, 0.14, 1.44]} />
        </mesh>
        <mesh position={[0, 0.13, 0]} material={mats.diamondPlate} receiveShadow>
          <boxGeometry args={[0.92, 0.02, 1.32]} />
        </mesh>
        <mesh position={[0.485, 0.32, -0.24]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.04, 0.40, 0.90]} />
        </mesh>
        <mesh position={[0.508, 0.32, -0.24]} rotation={[0, Math.PI / 2, 0]} material={mats.sideDecal}>
          <planeGeometry args={[0.86, 0.36]} />
        </mesh>

        {/* Rail-Line Sliding Door Rails & Handle (Signature PC78UU-10) */}
        <mesh position={[0.505, 0.56, -0.02]} material={mats.darkFrame}>
          <boxGeometry args={[0.024, 0.028, 1.24]} />
        </mesh>
        <mesh position={[0.505, 1.62, -0.02]} material={mats.darkFrame}>
          <boxGeometry args={[0.024, 0.028, 1.24]} />
        </mesh>
        <mesh position={[0.515, 0.94, 0.36]} material={mats.darkFrame}>
          <boxGeometry args={[0.03, 0.16, 0.036]} />
        </mesh>

        {/* Operator Seat & Joysticks (seat top cab-local y = 0.54 -> world Y = 1.42m) */}
        <group position={[0, 0.46, -0.24]}>
          <mesh position={[0, -0.16, 0]} material={mats.darkFrame}>
            <boxGeometry args={[0.26, 0.32, 0.28]} />
          </mesh>
          <mesh position={[0, 0.04, 0.04]} material={mats.seatVinyl} castShadow>
            <boxGeometry args={[0.44, 0.08, 0.40]} />
          </mesh>
          <mesh position={[0, 0.29, -0.14]} rotation={[-0.12, 0, 0]} material={mats.seatVinyl} castShadow>
            <boxGeometry args={[0.42, 0.44, 0.08]} />
          </mesh>

          {/* Left Control Pod & Joystick (grip UpperBody [0.875, 1.01, 0.06]) */}
          <group position={[0.295, 0.07, 0.11]}>
            <mesh material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.10, 0.09, 0.27]} />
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
            <mesh position={[0.06, 0.045, 0.13]} rotation={[0.4, 0, 0]} material={mats.safetyRed}>
              <boxGeometry args={[0.026, 0.026, 0.18]} />
            </mesh>
          </group>

          {/* Right Control Pod & Joystick (grip UpperBody [0.285, 1.01, 0.06]) */}
          <group position={[-0.295, 0.07, 0.11]}>
            <mesh material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.10, 0.09, 0.27]} />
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

        {/* Slim Travel Pedestal + Twin Travel Levers (grips UpperBody [0.632/0.528, 0.97, 0.37]) */}
        <group position={[0, 0.14, 0.36]}>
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

        {/* Front-Right Pillar-Mounted 7-inch LCD Multi-Monitor (clear of right leg/knee) */}
        <mesh position={[-0.39, 0.64, 0.62]} rotation={[0, -0.55, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.16, 0.026, 0.026]} />
        </mesh>
        <group position={[-0.32, 0.64, 0.55]} rotation={[-0.35, 0.36, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.19, 0.14, 0.036]} />
          </mesh>
          <mesh position={[0, 0, -0.019]} rotation={[0, Math.PI, 0]} material={mats.monitorScreen}>
            <planeGeometry args={[0.16, 0.112]} />
          </mesh>
        </group>

        {/* 4 ROPS Cab Structural Pillars */}
        {[
          [-0.46, 0.975, 0.68],
          [0.46, 0.975, 0.68],
          [-0.46, 0.975, -0.68],
          [0.46, 0.975, -0.68],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.06, 1.67, 0.062]} />
          </mesh>
        ))}

        {/* Side Mirror */}
        <group position={[0.54, 1.38, 0.72]}>
          <mesh position={[-0.04, 0, -0.04]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.011, 0.011, 0.12, 8]} />
          </mesh>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.055, 0.18, 0.105]} />
          </mesh>
        </group>

        {/* Cab Roof + Yellow Brow + Twin Work Lights (World Top = 2.730m) */}
        <group position={[0, 1.81, 0]}>
          <mesh material={mats.darkFrame} castShadow receiveShadow>
            <boxGeometry args={[1.00, 0.08, 1.48]} />
          </mesh>
          <mesh position={[0, 0.018, 0.72]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[1.02, 0.06, 0.10]} />
          </mesh>
          {[-0.30, 0.30].map((lx, idx) => (
            <group key={idx} position={[lx, -0.06, 0.69]}>
              <mesh material={mats.darkFrame} castShadow>
                <boxGeometry args={[0.09, 0.068, 0.068]} />
              </mesh>
              <mesh position={[0, 0, 0.036]} material={mats.workLightLens}>
                <planeGeometry args={[0.072, 0.05]} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 4 Thin Translucent Cab Window Panes */}
        <mesh position={[0, 0.96, 0.68]} material={mats.cabGlass}>
          <boxGeometry args={[0.88, 1.54, 0.012]} />
        </mesh>
        <mesh position={[0, 0.96, -0.68]} material={mats.cabGlass}>
          <boxGeometry args={[0.88, 1.54, 0.012]} />
        </mesh>
        <mesh position={[0.46, 1.12, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.012, 1.26, 1.30]} />
        </mesh>
        <mesh position={[-0.46, 0.96, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.012, 1.54, 1.30]} />
        </mesh>
      </group>

      {/* Front Boom Foot Bracket (x = -0.18, Solid Underside Boom Cylinder Mount) */}
      <group position={[-0.18, 0.44, 0.96]}>
        <mesh position={[0, -0.06, -0.05]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.42, 0.56, 0.42]} />
        </mesh>
        <mesh position={[0, -0.24, 0.10]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.22, 0.24, 0.26]} />
        </mesh>
        <mesh position={[0, 0, 0.015]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.054, 0.054, 0.46, 12]} />
        </mesh>
      </group>

      <mesh geometry={hoseArchGeo} material={mats.rubber} castShadow />
      <mesh position={[-0.36, 0, 0]} geometry={hoseArchGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      {/* Underside Boom Cylinder Anchor A */}
      <object3D ref={refs.boomCylA1} position={[-0.18, 0.20, 1.10]} />
    </group>
  );
}

export function PC78UU10BoomColliders() {
  return (
    <>
      <CuboidCollider args={[0.14, 0.18, 0.98]} position={[0, 0.72, 0.84]} rotation={[-0.72, 0, 0]} />
      <CuboidCollider args={[0.13, 0.15, 1.02]} position={[0, 0.92, 2.54]} rotation={[0.42, 0, 0]} />
    </>
  );
}

export function PC78UU10BoomVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC78UU10Materials();

  const { lowerBoomGeo, upperOffsetBoomGeo, leftHoseGeo, rightHoseGeo } = useMemo(() => {
    // 1. Lower boom segment up to offset knuckle (z = 1.76, y = 1.32)
    const lowerShape = new THREE.Shape();
    lowerShape.moveTo(-0.12, -0.12);
    lowerShape.quadraticCurveTo(0.84, 0.44, 1.70, 1.08);
    lowerShape.lineTo(1.84, 1.38);
    lowerShape.quadraticCurveTo(1.62, 1.54, 1.38, 1.40);
    lowerShape.quadraticCurveTo(0.70, 0.78, -0.08, 0.15);
    lowerShape.quadraticCurveTo(-0.16, 0.01, -0.12, -0.12);
    lowerShape.closePath();
    const lGeo = createSideProfileGeometry(lowerShape, 0.23, 0.018, 2);

    // 2. Upper offset head segment from knuckle (z = 1.66, y = 1.24) to ARM_PIVOT (z = 3.44, y = 0.48)
    const upperShape = new THREE.Shape();
    upperShape.moveTo(1.64, 1.18);
    upperShape.lineTo(3.46, 0.36);
    upperShape.quadraticCurveTo(3.54, 0.46, 3.46, 0.60);
    upperShape.lineTo(1.80, 1.46);
    upperShape.closePath();
    const uGeo = createSideProfileGeometry(upperShape, 0.21, 0.016, 2);

    const makeHose = (sideSign: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideSign * 0.125, 0.20, 0.15),
          new THREE.Vector3(sideSign * 0.128, 0.78, 0.82),
          new THREE.Vector3(sideSign * 0.132, 1.34, 1.64),
          new THREE.Vector3(sideSign * 0.122, 0.94, 2.56),
          new THREE.Vector3(sideSign * 0.118, 0.60, 3.32),
        ]),
        24,
        0.018,
        8,
        false
      );

    return {
      lowerBoomGeo: lGeo,
      upperOffsetBoomGeo: uGeo,
      leftHoseGeo: makeHose(1),
      rightHoseGeo: makeHose(-1),
    };
  }, []);

  useEffect(() => {
    return () => {
      lowerBoomGeo.dispose();
      upperOffsetBoomGeo.dispose();
      leftHoseGeo.dispose();
      rightHoseGeo.dispose();
    };
  }, [lowerBoomGeo, upperOffsetBoomGeo, leftHoseGeo, rightHoseGeo]);

  return (
    <group>
      <mesh geometry={lowerBoomGeo} material={mats.yellowPaint} castShadow receiveShadow />
      <mesh geometry={upperOffsetBoomGeo} material={mats.yellowPaint} castShadow receiveShadow />

      {/* Signature PC78UU-10 Offset Hinge Pin Bosses, Parallel Link Rod & Horizontal Offset Cylinder */}
      <group position={[0, 1.24, 1.72]} rotation={[0.44, 0, 0]}>
        <mesh position={[0, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.105, 0.105, 0.35, 14]} />
        </mesh>
        <mesh position={[0, 0.03, 0.88]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.095, 0.095, 0.34, 14]} />
        </mesh>
        {/* Parallel offset link rod on right flank */}
        <mesh position={[-0.17, 0.015, 0.44]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.056, 0.082, 0.96]} />
        </mesh>
        {/* Horizontal boom-offset hydraulic cylinder on left flank */}
        <mesh position={[0.18, 0.015, 0.32]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.052, 0.052, 0.58, 12]} />
        </mesh>
        <mesh position={[0.18, 0.015, 0.72]} rotation={[Math.PI / 2, 0, 0]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.029, 0.029, 0.36, 12]} />
        </mesh>
      </group>

      {/* KOMATSU Blue Boom Decals */}
      <mesh position={[0.128, 0.90, 2.60]} rotation={[0.42, Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[1.10, 0.19]} />
      </mesh>
      <mesh position={[-0.128, 0.90, 2.60]} rotation={[0.42, -Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[1.10, 0.19]} />
      </mesh>

      {/* Underside Boom Cylinder Mount Bracket */}
      <mesh position={[0, 0.86, 1.40]} rotation={[-0.65, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.20, 0.24, 0.24]} />
      </mesh>
      {/* Arm Cylinder Top Bracket */}
      <mesh position={[0, 1.48, 1.70]} rotation={[0.35, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.20, 0.26, 0.23]} />
      </mesh>

      <mesh geometry={leftHoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={rightHoseGeo} material={mats.rubber} castShadow />
      {[
        [0, 0.74, 0.78],
        [0, 1.28, 1.64],
        [0, 0.90, 2.60],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame}>
          <boxGeometry args={[0.29, 0.048, 0.062]} />
        </mesh>
      ))}

      {/* Bracketed Side-Mounted Boom LED Work Light */}
      <group position={[-0.155, 1.12, 1.92]} rotation={[0.2, 0, 0]}>
        <mesh position={[0.022, 0, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.04, 0.03, 0.03]} />
        </mesh>
        <mesh material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.068, 0.075, 0.075]} />
        </mesh>
        <mesh position={[0, 0, 0.039]} material={mats.workLightLens}>
          <planeGeometry args={[0.054, 0.058]} />
        </mesh>
      </group>

      <mesh position={[0, 0.48, 3.44]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.104, 0.104, 0.28, 14]} />
      </mesh>
      <mesh position={[0, 0.48, 3.44]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.058, 0.058, 0.32, 12]} />
      </mesh>

      <object3D ref={refs.boomCylB1} position={[0, 0.82, 1.44]} />
      <object3D ref={refs.armCylA} position={[0, 1.56, 1.70]} />
    </group>
  );
}

export function PC78UU10ArmColliders() {
  return <CuboidCollider args={[0.11, 1.00, 0.14]} position={[0, -0.95, 0]} />;
}

export function PC78UU10ArmVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC78UU10Materials();

  const { armBodyGeo, hoseGeo, linkGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.11, 0.49);
    shape.lineTo(0.072, 0.49);
    shape.lineTo(0.15, 0.03);
    shape.lineTo(0.115, -1.64);
    shape.lineTo(0.065, -2.01);
    shape.lineTo(-0.072, -2.01);
    shape.lineTo(-0.125, -1.61);
    shape.lineTo(-0.15, 0.045);
    shape.closePath();

    const armGeo = createSideProfileGeometry(shape, 0.185, 0.016, 2);

    const hGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.104, 0.20, -0.045),
        new THREE.Vector3(0.112, -0.55, 0.015),
        new THREE.Vector3(0.104, -1.36, 0.04),
      ]),
      14,
      0.016,
      8,
      false
    );

    const lGeo = new THREE.BoxGeometry(0.042, 0.056, PC78UU10_LINK_LEN);
    lGeo.translate(0, 0, PC78UU10_LINK_LEN * 0.5);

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

      <mesh position={[0.112, -0.82, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.007, 1.14, 0.042]} />
      </mesh>
      <mesh position={[-0.112, -0.82, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.007, 1.14, 0.042]} />
      </mesh>

      <mesh position={[0, -0.28, 0.17]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.16, 0.19, 0.17]} />
      </mesh>

      <mesh geometry={hoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      <mesh position={[0, -1.96, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.082, 0.082, 0.26, 14]} />
      </mesh>
      <mesh position={[0, -1.96, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.048, 0.048, 0.30, 12]} />
      </mesh>

      {/* 4-Bar Bucket Linkage */}
      <group ref={refs.linkage?.guideLinkRef} position={[0, PC78UU10_LINK_G_Y, PC78UU10_LINK_G_Z]}>
        <mesh position={[0.074, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.074, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.028, 0.028, 0.22, 10]} />
        </mesh>
      </group>

      <group ref={refs.linkage?.powerLinkRef} position={[0, -1.64, 0.423]}>
        <mesh position={[0.054, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.054, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
      </group>

      <group ref={refs.linkage?.jointPinRef} position={[0, -1.64, 0.423]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.032, 0.032, 0.22, 10]} />
        </mesh>
        <object3D ref={refs.bucketCylB} position={[0, 0, 0]} />
      </group>

      <object3D ref={refs.armCylB} position={[0, 0.46, -0.06]} />
      <object3D ref={refs.bucketCylA} position={[0, -0.28, 0.20]} />
    </group>
  );
}

export function PC78UU10BucketColliders() {
  return (
    <>
      <CuboidCollider args={[0.36, 0.044, 0.37]} position={[0, -0.68, -0.09]} friction={0.8} />
      <CuboidCollider args={[0.36, 0.21, 0.044]} position={[0, -0.46, 0.27]} friction={0.8} />
      <CuboidCollider
        args={[0.36, 0.19, 0.044]}
        position={[0, -0.18, 0.20]}
        rotation={[-0.4, 0, 0]}
        friction={0.8}
      />
      <CuboidCollider args={[0.035, 0.32, 0.37]} position={[0.36, -0.40, -0.08]} friction={0.7} />
      <CuboidCollider args={[0.035, 0.32, 0.37]} position={[-0.36, -0.40, -0.08]} friction={0.7} />
    </>
  );
}

export function PC78UU10BucketVisuals() {
  const mats = usePC78UU10Materials();

  const { cheekPlateGeo, wrapperShellGeo } = useMemo(() => {
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0.105, 0.064);
    cheekShape.lineTo(0.28, 0.14);
    cheekShape.quadraticCurveTo(0.325, -0.26, 0.25, -0.60);
    cheekShape.quadraticCurveTo(0.12, -0.73, -0.48, -0.68);
    cheekShape.lineTo(-0.36, -0.43);
    cheekShape.lineTo(-0.105, -0.015);
    cheekShape.closePath();
    const cheekGeo = createSideProfileGeometry(cheekShape, 0.032, 0.003, 1);

    const shellShape = new THREE.Shape();
    shellShape.moveTo(0.12, -0.015);
    shellShape.lineTo(0.25, -0.185);
    shellShape.quadraticCurveTo(0.32, -0.49, 0.215, -0.65);
    shellShape.quadraticCurveTo(0.015, -0.72, -0.465, -0.68);
    shellShape.lineTo(-0.465, -0.64);
    shellShape.quadraticCurveTo(0.0, -0.66, 0.17, -0.61);
    shellShape.quadraticCurveTo(0.26, -0.47, 0.20, -0.19);
    shellShape.lineTo(0.09, -0.03);
    shellShape.closePath();
    const wrapGeo = createSideProfileGeometry(shellShape, 0.66, 0.003, 1);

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
      <mesh position={[0.345, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />
      <mesh position={[-0.345, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />

      {[-0.105, 0.105].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.04, 0.12]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.04, 0.22, 0.29]} />
        </mesh>
      ))}
      <mesh
        position={[0, PC78UU10_BUCKET_EAR_Y, PC78UU10_BUCKET_EAR_Z]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.machinedSteel}
      >
        <cylinderGeometry args={[0.032, 0.032, 0.27, 10]} />
      </mesh>

      {[-0.21, 0, 0.21].map((rx, idx) => (
        <mesh key={idx} position={[rx, -0.53, 0.26]} rotation={[0.38, 0, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.045, 0.34, 0.025]} />
        </mesh>
      ))}

      {/* 750mm Reinforced Cutting Edge + Side Cutters + 4 Forged Digging Teeth */}
      <mesh position={[0, -0.68, -0.48]} material={mats.machinedSteel} castShadow>
        <boxGeometry args={[0.75, 0.052, 0.105]} />
      </mesh>
      {[-0.365, 0.365].map((sx, idx) => (
        <mesh key={idx} position={[sx, -0.56, -0.34]} rotation={[-0.5, 0, 0]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.032, 0.25, 0.09]} />
        </mesh>
      ))}
      {[-0.265, -0.088, 0.088, 0.265].map((tx, idx) => (
        <mesh
          key={idx}
          position={[tx, -0.685, -0.57]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.machinedSteel}
          castShadow
        >
          <coneGeometry args={[0.034, 0.14, 4]} />
        </mesh>
      ))}
    </group>
  );
}

export function PC78UU10Cylinders({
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
        tubeLength={1.18}
        rodLength={1.1}
        tubeRadius={0.056}
        rodRadius={0.035}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={armCylRef}
        tubeLength={1.38}
        rodLength={1.28}
        tubeRadius={0.052}
        rodRadius={0.032}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={bucketCylRef}
        tubeLength={1.0}
        rodLength={0.92}
        tubeRadius={0.045}
        rodRadius={0.028}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
    </>
  );
}
