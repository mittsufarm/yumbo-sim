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
  getPc55mr5SidePanelTexture,
} from '../../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from '../HydraulicCylinder';
import { createSideProfileGeometry, type LinkageRefs, type YumboModelRefs } from './types';

// Komatsu PC55MR-5 4-bar bucket linkage constants (1:1 real-world meters)
const PC55MR5_LINK_G_Y = -1.55;
const PC55MR5_LINK_G_Z = 0.065;
const PC55MR5_BUCKET_EAR_Y = 0.108;
const PC55MR5_BUCKET_EAR_Z = 0.224;
const PC55MR5_LINK_LEN = 0.335;

export function updatePC55MR5Linkage(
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
  const eY = bucketPivot[1] + (PC55MR5_BUCKET_EAR_Y * cosT - PC55MR5_BUCKET_EAR_Z * sinT);
  const eZ = bucketPivot[2] + (PC55MR5_BUCKET_EAR_Y * sinT + PC55MR5_BUCKET_EAR_Z * cosT);

  const j = solveFourBarLinkage2D(
    PC55MR5_LINK_G_Y,
    PC55MR5_LINK_G_Z,
    eY,
    eZ,
    PC55MR5_LINK_LEN,
    PC55MR5_LINK_LEN,
    true
  );

  guideLink.rotation.x = Math.atan2(-(j.y - PC55MR5_LINK_G_Y), j.z - PC55MR5_LINK_G_Z);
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

function usePC55MR5Materials() {
  const mats = useMemo(() => {
    const paintRoughnessTex = getPaintRoughnessTexture();
    const diamondPlateTex = getDiamondPlateTexture();
    const boomDecalTex = getKomatsuBoomDecalTexture();
    const sidePanelTex = getPc55mr5SidePanelTexture();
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
        roughness: 0.65,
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

export function PC55MR5UndercarriageColliders() {
  return (
    <>
      <CuboidCollider args={[0.98, 0.27, 1.26]} position={[0, 0.275, 0]} friction={1.1} />
      <CuboidCollider args={[0.98, 0.18, 0.10]} position={[0, 0.19, 1.46]} friction={0.8} />
    </>
  );
}

export function PC55MR5UndercarriageVisuals({
  leftTrackTex,
  rightTrackTex,
}: {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
}) {
  const mats = usePC55MR5Materials();

  const { bladeMoldboardGeo, rubberTrackSideGeo } = useMemo(() => {
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.045, -0.17);
    bladeShape.quadraticCurveTo(-0.08, 0.0, 0.025, 0.19);
    bladeShape.lineTo(0.08, 0.19);
    bladeShape.quadraticCurveTo(-0.02, 0.0, 0.10, -0.17);
    bladeShape.closePath();
    const bladeGeo = createSideProfileGeometry(bladeShape, 1.94, 0.008, 1);

    const frameShape = new THREE.Shape();
    const halfLen = 0.99;
    const rad = 0.27;
    frameShape.moveTo(-halfLen, -rad);
    frameShape.lineTo(halfLen, -rad);
    frameShape.absarc(halfLen, 0, rad, -Math.PI / 2, Math.PI / 2, false);
    frameShape.lineTo(-halfLen, rad);
    frameShape.absarc(-halfLen, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
    const trackGeo = createSideProfileGeometry(frameShape, 0.38, 0.01, 2);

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
      {/* Left & Right 400mm Rubber Crawler Tracks (1,960mm overall width, 2,520mm length) */}
      {[
        { x: 0.78, tex: leftTrackTex },
        { x: -0.78, tex: rightTrackTex },
      ].map((track, idx) => (
        <group key={idx} position={[track.x, 0.275, 0]}>
          <mesh geometry={rubberTrackSideGeo} castShadow receiveShadow>
            <meshStandardMaterial map={track.tex} roughness={0.86} metalness={0.06} />
          </mesh>
          <mesh position={[0, 0.248, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.40, 0.044, 1.98]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, -0.248, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.40, 0.044, 1.98]} />
            <meshStandardMaterial map={track.tex} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.99]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.27, 0.27, 0.40, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0, -0.99]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.27, 0.27, 0.40, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.015, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.41, 0.18, 1.84]} />
          </mesh>
          <mesh position={[0, 0, 0.99]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.175, 0.175, 0.415, 14]} />
          </mesh>
          <mesh position={[0, 0, 0.99]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.078, 0.078, 0.43, 10]} />
          </mesh>
          <mesh position={[0, 0, -0.99]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.19, 0.19, 0.415, 14]} />
          </mesh>
          <mesh position={[0, 0, -0.99]} rotation={[0, 0, Math.PI / 2]} material={mats.counterweightCast}>
            <cylinderGeometry args={[0.11, 0.11, 0.43, 10]} />
          </mesh>
          {[-0.60, -0.30, 0, 0.30, 0.60].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, -0.17, rz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.07, 0.07, 0.41, 10]} />
            </mesh>
          ))}
          <mesh position={[0, 0.17, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.06, 0.06, 0.405, 10]} />
          </mesh>
        </group>
      ))}

      {/* Heavy X-Frame Carbody & Slewing Bearing */}
      <mesh position={[0, 0.38, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[1.12, 0.18, 1.24]} />
      </mesh>
      <mesh position={[0, 0.53, 0]} material={mats.counterweightCast} castShadow>
        <cylinderGeometry args={[0.52, 0.56, 0.15, 24]} />
      </mesh>
      <mesh position={[0, 0.61, 0]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.46, 0.46, 0.025, 24]} />
      </mesh>

      {/* 1,960mm x 360mm Heavy-Duty Front Dozer Blade */}
      <group position={[0, 0.19, 1.46]}>
        <mesh geometry={bladeMoldboardGeo} material={mats.yellowPaint} castShadow receiveShadow />
        <mesh position={[0, -0.17, 0.08]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[1.96, 0.045, 0.055]} />
        </mesh>
        <mesh position={[0, -0.015, -0.05]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[1.68, 0.09, 0.075]} />
        </mesh>
        {[-0.46, 0.46].map((ax, idx) => (
          <group key={idx}>
            <mesh position={[ax, -0.015, -0.42]} rotation={[0.14, 0, 0]} material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.09, 0.10, 0.78]} />
            </mesh>
            <mesh position={[ax, -0.015, -0.03]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.032, 0.032, 0.12, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.11, -0.25]} rotation={[1.25, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.042, 0.042, 0.42, 10]} />
        </mesh>
        <mesh position={[0, 0.07, -0.09]} rotation={[1.25, 0, 0]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.026, 0.026, 0.28, 10]} />
        </mesh>
      </group>
    </group>
  );
}

export function PC55MR5UpperBodyColliders() {
  return (
    <>
      <CuboidCollider args={[0.92, 0.40, 0.96]} position={[0, 0.42, -0.04]} />
      <CuboidCollider args={[0.47, 0.90, 0.68]} position={[0.48, 1.07, 0.06]} />
    </>
  );
}

export function PC55MR5UpperBodyVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC55MR5Materials();

  const { rightEngineHoodGeo, hoseArchGeo } = useMemo(() => {
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-0.88, 0.18);
    hoodShape.lineTo(0.76, 0.18);
    hoodShape.quadraticCurveTo(0.84, 0.52, 0.68, 0.72);
    hoodShape.lineTo(0.16, 0.84);
    hoodShape.quadraticCurveTo(-0.42, 0.92, -0.86, 0.78);
    hoodShape.quadraticCurveTo(-0.96, 0.66, -0.94, 0.34);
    hoodShape.closePath();
    const hGeo = createSideProfileGeometry(hoodShape, 0.86, 0.035, 3);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 0.40, 0.58),
      new THREE.Vector3(-0.03, 0.66, 0.80),
      new THREE.Vector3(-0.04, 0.62, 1.04),
    ]);
    const hArch = new THREE.TubeGeometry(hoseCurve, 12, 0.022, 8, false);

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
      {/* Massive Tight-Tail Wraparound Cast Counterweight (1,040mm Tail Swing Radius) */}
      <mesh position={[0, 0.30, -0.05]} material={mats.counterweightCast} castShadow receiveShadow>
        <cylinderGeometry args={[0.97, 0.99, 0.46, 30, 1, false, Math.PI * 0.52, Math.PI * 0.96]} />
      </mesh>
      <mesh position={[0, 0.10, 0.02]} material={mats.counterweightCast} castShadow receiveShadow>
        <boxGeometry args={[1.76, 0.18, 1.82]} />
      </mesh>

      {/* Right-Side (-X) Sculpted Komatsu Yellow Engine & Hydraulic Bay */}
      <group position={[-0.48, 0, -0.06]}>
        <mesh geometry={rightEngineHoodGeo} material={mats.yellowPaint} castShadow receiveShadow />
        <mesh position={[-0.47, 0.54, -0.08]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideDecal}>
          <planeGeometry args={[1.14, 0.42]} />
        </mesh>
        {[-0.22, 0.22].map((lz, idx) => (
          <group key={idx} position={[-0.465, 0.36, lz]} rotation={[0, -Math.PI / 2, 0]}>
            {[0, 0.05, 0.10].map((ly, row) => (
              <mesh key={row} position={[0, ly, 0]} material={mats.darkFrame}>
                <boxGeometry args={[0.24, 0.022, 0.018]} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Upward-Pointing Diesel Exhaust Stack (PC55MR-5 Cab Spec) */}
        <group position={[-0.16, 1.06, -0.60]}>
          <mesh material={mats.darkFrame} castShadow>
            <cylinderGeometry args={[0.034, 0.038, 0.46, 12]} />
          </mesh>
          <mesh position={[0, 0.22, -0.03]} rotation={[-0.65, 0, 0]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.032, 0.034, 0.12, 12]} />
          </mesh>
        </group>
      </group>

      {/* Rear KOMATSU Counterweight Badge */}
      <mesh position={[0, 0.34, -1.038]} rotation={[0, Math.PI, 0]} material={mats.rearDecal}>
        <planeGeometry args={[0.96, 0.24]} />
      </mesh>

      {/* Left-Side (+X = +0.48) Full Enclosed MR-5 ROPS Glass Cab (World Roof Top = 2,590mm) */}
      <group position={[0.48, 0.16, 0.06]}>
        {/* Lower Cab Skirt & Diamond-Plate Interior Floor (top cab-local y = 0.14 -> world Y = 0.92m) */}
        <mesh position={[0, 0.07, 0]} material={mats.darkFrame} castShadow receiveShadow>
          <boxGeometry args={[0.94, 0.14, 1.36]} />
        </mesh>
        <mesh position={[0, 0.13, 0]} material={mats.diamondPlate} receiveShadow>
          <boxGeometry args={[0.86, 0.02, 1.24]} />
        </mesh>
        {/* Left-Side Yellow Lower Cab Body Panel & PC55MR-5 Decal */}
        <mesh position={[0.455, 0.31, -0.22]} material={mats.yellowPaint} castShadow>
          <boxGeometry args={[0.036, 0.38, 0.84]} />
        </mesh>
        <mesh position={[0.476, 0.31, -0.22]} rotation={[0, Math.PI / 2, 0]} material={mats.sideDecal}>
          <planeGeometry args={[0.80, 0.34]} />
        </mesh>

        {/* Suspension Operator Seat & Armrest Consoles (seat top cab-local y = 0.54 -> world Y = 1.32m) */}
        <group position={[0, 0.46, -0.22]}>
          <mesh position={[0, -0.16, 0]} material={mats.darkFrame}>
            <boxGeometry args={[0.24, 0.32, 0.26]} />
          </mesh>
          <mesh position={[0, 0.04, 0.04]} material={mats.seatVinyl} castShadow>
            <boxGeometry args={[0.42, 0.08, 0.38]} />
          </mesh>
          <mesh position={[0, 0.28, -0.13]} rotation={[-0.12, 0, 0]} material={mats.seatVinyl} castShadow>
            <boxGeometry args={[0.40, 0.42, 0.08]} />
          </mesh>

          {/* Left Pilot Control Pod & Joystick (grip UpperBody [0.765, 1.01, 0.06]) */}
          <group position={[0.285, 0.07, 0.11]}>
            <mesh material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.095, 0.09, 0.26]} />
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
            <mesh position={[0.058, 0.045, 0.13]} rotation={[0.4, 0, 0]} material={mats.safetyRed}>
              <boxGeometry args={[0.024, 0.024, 0.17]} />
            </mesh>
          </group>

          {/* Right Pilot Control Pod & Joystick (grip UpperBody [0.195, 1.01, 0.06]) */}
          <group position={[-0.285, 0.07, 0.11]}>
            <mesh material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.095, 0.09, 0.26]} />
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

        {/* Slim Travel Pedestal + Twin Travel Levers (grips UpperBody [0.530/0.430, 0.97, 0.37]) */}
        <group position={[0, 0.14, 0.38]}>
          <mesh position={[0, 0.12, 0]} rotation={[-0.10, 0, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.16, 0.24, 0.12]} />
          </mesh>
          <group ref={refs.leftTravelLeverRef} position={[0.05, 0.24, -0.07]}>
            <mesh position={[0, 0.21, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.0095, 0.011, 0.42, 8]} />
            </mesh>
            <mesh position={[0, 0.43, 0]} material={mats.seatVinyl}>
              <sphereGeometry args={[0.021, 8, 8]} />
            </mesh>
            <object3D ref={refs.leftTravelGripRef} position={[0, 0.43, 0]} />
          </group>
          <group ref={refs.rightTravelLeverRef} position={[-0.05, 0.24, -0.07]}>
            <mesh position={[0, 0.21, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.0095, 0.011, 0.42, 8]} />
            </mesh>
            <mesh position={[0, 0.43, 0]} material={mats.seatVinyl}>
              <sphereGeometry args={[0.021, 8, 8]} />
            </mesh>
            <object3D ref={refs.rightTravelGripRef} position={[0, 0.43, 0]} />
          </group>
        </group>

        {/* Front-Right Pillar-Mounted 3.5" Color LCD Multi-Monitor (clear of right leg/knee) */}
        <mesh position={[-0.37, 0.62, 0.58]} rotation={[0, -0.55, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.14, 0.024, 0.024]} />
        </mesh>
        <group position={[-0.30, 0.62, 0.52]} rotation={[-0.35, 0.38, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.16, 0.12, 0.032]} />
          </mesh>
          <mesh position={[0, 0, -0.017]} rotation={[0, Math.PI, 0]} material={mats.monitorScreen}>
            <planeGeometry args={[0.135, 0.096]} />
          </mesh>
        </group>

        {/* 4 ROPS Cab Structural Pillars */}
        {[
          [-0.435, 0.95, 0.64],
          [0.435, 0.95, 0.64],
          [-0.435, 0.95, -0.64],
          [0.435, 0.95, -0.64],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.055, 1.62, 0.058]} />
          </mesh>
        ))}

        {/* Boarding Grab Handle & Side Mirror */}
        <mesh position={[0.48, 0.94, 0.52]} material={mats.darkFrame}>
          <cylinderGeometry args={[0.013, 0.013, 0.56, 8]} />
        </mesh>
        <group position={[0.52, 1.32, 0.68]}>
          <mesh position={[-0.04, 0, -0.04]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.01, 0.01, 0.11, 8]} />
          </mesh>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.05, 0.16, 0.095]} />
          </mesh>
        </group>

        {/* Cab Roof + Yellow Brow + Twin Front Cab LED Work Lights (World Top = 2.590m) */}
        <group position={[0, 1.77, 0]}>
          <mesh material={mats.darkFrame} castShadow receiveShadow>
            <boxGeometry args={[0.94, 0.08, 1.40]} />
          </mesh>
          <mesh position={[0, 0.015, 0.68]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[0.96, 0.055, 0.095]} />
          </mesh>
          {[-0.28, 0.28].map((lx, idx) => (
            <group key={idx} position={[lx, -0.058, 0.65]}>
              <mesh material={mats.darkFrame} castShadow>
                <boxGeometry args={[0.085, 0.062, 0.062]} />
              </mesh>
              <mesh position={[0, 0, 0.033]} material={mats.workLightLens}>
                <planeGeometry args={[0.068, 0.048]} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 4 Thin Translucent ROPS Cab Window Panes */}
        <mesh position={[0, 0.94, 0.64]} material={mats.cabGlass}>
          <boxGeometry args={[0.84, 1.50, 0.012]} />
        </mesh>
        <mesh position={[0, 0.94, -0.64]} material={mats.cabGlass}>
          <boxGeometry args={[0.84, 1.50, 0.012]} />
        </mesh>
        <mesh position={[0.435, 1.08, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.012, 1.24, 1.24]} />
        </mesh>
        <mesh position={[-0.435, 0.94, 0]} material={mats.cabGlass}>
          <boxGeometry args={[0.012, 1.50, 1.24]} />
        </mesh>
      </group>

      {/* Front Center-Right Boom Swing Turret (x = -0.14, clear of cab) */}
      <group position={[-0.14, 0.40, 0.90]}>
        <mesh position={[0, 0.015, -0.04]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.38, 0.50, 0.36]} />
        </mesh>
        <mesh position={[0, 0.30, -0.06]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.26, 0.34, 0.24]} />
        </mesh>
        <mesh position={[0, -0.14, -0.04]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.062, 0.062, 0.48, 12]} />
        </mesh>
        <mesh position={[0, 0, 0.015]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.048, 0.048, 0.42, 12]} />
        </mesh>
      </group>

      <mesh geometry={hoseArchGeo} material={mats.rubber} castShadow />
      <mesh position={[-0.28, 0, 0]} geometry={hoseArchGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      <object3D ref={refs.boomCylA1} position={[-0.14, 0.80, 0.80]} />
    </group>
  );
}

export function PC55MR5BoomColliders() {
  return (
    <>
      <CuboidCollider args={[0.12, 0.16, 0.92]} position={[0, 0.66, 0.78]} rotation={[-0.72, 0, 0]} />
      <CuboidCollider args={[0.11, 0.14, 0.96]} position={[0, 0.90, 2.38]} rotation={[0.42, 0, 0]} />
    </>
  );
}

export function PC55MR5BoomVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC55MR5Materials();

  const { boomBodyGeo, leftHoseGeo, rightHoseGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.10, -0.11);
    shape.quadraticCurveTo(0.78, 0.42, 1.50, 1.10);
    shape.lineTo(3.26, 0.38);
    shape.quadraticCurveTo(3.34, 0.48, 3.28, 0.60);
    shape.lineTo(1.70, 1.42);
    shape.quadraticCurveTo(1.48, 1.52, 1.30, 1.38);
    shape.quadraticCurveTo(0.65, 0.76, -0.07, 0.14);
    shape.quadraticCurveTo(-0.14, 0.01, -0.10, -0.11);
    shape.closePath();

    const boomGeo = createSideProfileGeometry(shape, 0.20, 0.018, 2);

    const makeHose = (sideSign: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideSign * 0.114, 0.19, 0.14),
          new THREE.Vector3(sideSign * 0.118, 0.74, 0.76),
          new THREE.Vector3(sideSign * 0.122, 1.28, 1.50),
          new THREE.Vector3(sideSign * 0.114, 0.92, 2.38),
          new THREE.Vector3(sideSign * 0.110, 0.62, 3.12),
        ]),
        24,
        0.017,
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

      <mesh position={[0.122, 0.90, 2.38]} rotation={[0.42, Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[1.08, 0.18]} />
      </mesh>
      <mesh position={[-0.122, 0.90, 2.38]} rotation={[0.42, -Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[1.08, 0.18]} />
      </mesh>

      <mesh position={[0, 0.96, 0.74]} rotation={[-0.65, 0, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.16, 0.036, 0.48]} />
      </mesh>

      <mesh position={[0, 1.32, 1.36]} rotation={[-0.65, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.19, 0.24, 0.22]} />
      </mesh>
      <mesh position={[0, 1.48, 1.58]} rotation={[0.35, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.19, 0.25, 0.22]} />
      </mesh>

      <mesh geometry={leftHoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={rightHoseGeo} material={mats.rubber} castShadow />
      {[
        [0, 0.70, 0.74],
        [0, 1.22, 1.52],
        [0, 0.88, 2.42],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame}>
          <boxGeometry args={[0.27, 0.045, 0.058]} />
        </mesh>
      ))}

      {/* Bracketed Side-Mounted Boom LED Work Light */}
      <group position={[-0.145, 1.06, 1.80]} rotation={[0.2, 0, 0]}>
        <mesh position={[0.022, 0, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.04, 0.03, 0.03]} />
        </mesh>
        <mesh material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.064, 0.07, 0.07]} />
        </mesh>
        <mesh position={[0, 0, 0.037]} material={mats.workLightLens}>
          <planeGeometry args={[0.05, 0.054]} />
        </mesh>
      </group>

      <mesh position={[0, 0.50, 3.24]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.098, 0.098, 0.26, 14]} />
      </mesh>
      <mesh position={[0, 0.50, 3.24]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.055, 0.055, 0.30, 12]} />
      </mesh>

      <object3D ref={refs.boomCylB1} position={[0, 1.38, 1.42]} />
      <object3D ref={refs.armCylA} position={[0, 1.56, 1.58]} />
    </group>
  );
}

export function PC55MR5ArmColliders() {
  return <CuboidCollider args={[0.10, 0.96, 0.13]} position={[0, -0.90, 0]} />;
}

export function PC55MR5ArmVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC55MR5Materials();

  const { armBodyGeo, hoseGeo, linkGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.10, 0.47);
    shape.lineTo(0.068, 0.47);
    shape.lineTo(0.14, 0.03);
    shape.lineTo(0.11, -1.55);
    shape.lineTo(0.06, -1.91);
    shape.lineTo(-0.068, -1.91);
    shape.lineTo(-0.115, -1.52);
    shape.lineTo(-0.14, 0.045);
    shape.closePath();

    const armGeo = createSideProfileGeometry(shape, 0.17, 0.015, 2);

    const hGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.095, 0.19, -0.045),
        new THREE.Vector3(0.102, -0.52, 0.015),
        new THREE.Vector3(0.095, -1.30, 0.04),
      ]),
      14,
      0.015,
      8,
      false
    );

    const lGeo = new THREE.BoxGeometry(0.038, 0.052, PC55MR5_LINK_LEN);
    lGeo.translate(0, 0, PC55MR5_LINK_LEN * 0.5);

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

      <mesh position={[0.102, -0.78, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.007, 1.08, 0.038]} />
      </mesh>
      <mesh position={[-0.102, -0.78, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.007, 1.08, 0.038]} />
      </mesh>

      <mesh position={[0, -0.27, 0.16]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.15, 0.18, 0.16]} />
      </mesh>

      <mesh geometry={hoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      <mesh position={[0, -1.86, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.075, 0.075, 0.24, 14]} />
      </mesh>
      <mesh position={[0, -1.86, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.044, 0.044, 0.28, 12]} />
      </mesh>

      {/* 4-Bar Bucket Linkage */}
      <group ref={refs.linkage?.guideLinkRef} position={[0, PC55MR5_LINK_G_Y, PC55MR5_LINK_G_Z]}>
        <mesh position={[0.068, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.068, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.026, 0.026, 0.20, 10]} />
        </mesh>
      </group>

      <group ref={refs.linkage?.powerLinkRef} position={[0, -1.55, 0.40]}>
        <mesh position={[0.05, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.05, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
      </group>

      <group ref={refs.linkage?.jointPinRef} position={[0, -1.55, 0.40]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.03, 0.03, 0.20, 10]} />
        </mesh>
        <object3D ref={refs.bucketCylB} position={[0, 0, 0]} />
      </group>

      <object3D ref={refs.armCylB} position={[0, 0.44, -0.06]} />
      <object3D ref={refs.bucketCylA} position={[0, -0.27, 0.19]} />
    </group>
  );
}

export function PC55MR5BucketColliders() {
  return (
    <>
      <CuboidCollider args={[0.315, 0.04, 0.33]} position={[0, -0.62, -0.08]} friction={0.8} />
      <CuboidCollider args={[0.315, 0.19, 0.04]} position={[0, -0.42, 0.24]} friction={0.8} />
      <CuboidCollider
        args={[0.315, 0.17, 0.04]}
        position={[0, -0.16, 0.18]}
        rotation={[-0.4, 0, 0]}
        friction={0.8}
      />
      <CuboidCollider args={[0.032, 0.29, 0.33]} position={[0.315, -0.36, -0.07]} friction={0.7} />
      <CuboidCollider args={[0.032, 0.29, 0.33]} position={[-0.315, -0.36, -0.07]} friction={0.7} />
    </>
  );
}

export function PC55MR5BucketVisuals() {
  const mats = usePC55MR5Materials();

  const { cheekPlateGeo, wrapperShellGeo } = useMemo(() => {
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0.095, 0.058);
    cheekShape.lineTo(0.255, 0.13);
    cheekShape.quadraticCurveTo(0.295, -0.23, 0.225, -0.54);
    cheekShape.quadraticCurveTo(0.11, -0.66, -0.44, -0.62);
    cheekShape.lineTo(-0.33, -0.39);
    cheekShape.lineTo(-0.095, -0.015);
    cheekShape.closePath();
    const cheekGeo = createSideProfileGeometry(cheekShape, 0.028, 0.003, 1);

    const shellShape = new THREE.Shape();
    shellShape.moveTo(0.11, -0.015);
    shellShape.lineTo(0.225, -0.17);
    shellShape.quadraticCurveTo(0.29, -0.44, 0.195, -0.59);
    shellShape.quadraticCurveTo(0.015, -0.65, -0.425, -0.62);
    shellShape.lineTo(-0.425, -0.58);
    shellShape.quadraticCurveTo(0.0, -0.60, 0.155, -0.55);
    shellShape.quadraticCurveTo(0.235, -0.42, 0.18, -0.175);
    shellShape.lineTo(0.08, -0.03);
    shellShape.closePath();
    const wrapGeo = createSideProfileGeometry(shellShape, 0.585, 0.003, 1);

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
      <mesh position={[0.305, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />
      <mesh position={[-0.305, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />

      {[-0.095, 0.095].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.036, 0.11]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.036, 0.20, 0.27]} />
        </mesh>
      ))}
      <mesh
        position={[0, PC55MR5_BUCKET_EAR_Y, PC55MR5_BUCKET_EAR_Z]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.machinedSteel}
      >
        <cylinderGeometry args={[0.028, 0.028, 0.24, 10]} />
      </mesh>

      {[-0.185, 0, 0.185].map((rx, idx) => (
        <mesh key={idx} position={[rx, -0.48, 0.24]} rotation={[0.38, 0, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.04, 0.30, 0.022]} />
        </mesh>
      ))}

      {/* 650mm Reinforced Cutting Edge + Side Cutters + 4 Forged Vertical-Pin Teeth */}
      <mesh position={[0, -0.62, -0.43]} material={mats.machinedSteel} castShadow>
        <boxGeometry args={[0.65, 0.046, 0.09]} />
      </mesh>
      {[-0.32, 0.32].map((sx, idx) => (
        <mesh key={idx} position={[sx, -0.51, -0.30]} rotation={[-0.5, 0, 0]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.028, 0.22, 0.08]} />
        </mesh>
      ))}
      {[-0.23, -0.077, 0.077, 0.23].map((tx, idx) => (
        <mesh
          key={idx}
          position={[tx, -0.625, -0.51]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.machinedSteel}
          castShadow
        >
          <coneGeometry args={[0.03, 0.125, 4]} />
        </mesh>
      ))}
    </group>
  );
}

export function PC55MR5Cylinders({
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
        tubeLength={1.24}
        rodLength={1.18}
        tubeRadius={0.052}
        rodRadius={0.032}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={armCylRef}
        tubeLength={1.32}
        rodLength={1.24}
        tubeRadius={0.048}
        rodRadius={0.03}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={bucketCylRef}
        tubeLength={0.94}
        rodLength={0.86}
        tubeRadius={0.042}
        rodRadius={0.026}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
    </>
  );
}
