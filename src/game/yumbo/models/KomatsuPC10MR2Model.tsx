import { useEffect, useMemo } from 'react';
import { CuboidCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { solveFourBarLinkage2D } from '../../../utils/kinematics';
import {
  getDiamondPlateTexture,
  getKomatsuBoomDecalTexture,
  getPaintRoughnessTexture,
  getPc10mr2GaugeTexture,
  getPc10mr2RearDecalTexture,
  getPc10mr2SidePanelTexture,
} from '../../../utils/proceduralTextures';
import { HydraulicCylinder, type HydraulicCylinderHandle } from '../HydraulicCylinder';
import { createSideProfileGeometry, type LinkageRefs, type YumboModelRefs } from './types';

// Komatsu PC10MR-2 4-bar bucket linkage constants (1:1 real-world meters)
const PC10MR2_LINK_G_Y = -0.83;
const PC10MR2_LINK_G_Z = 0.035;
const PC10MR2_BUCKET_EAR_Y = 0.060;
const PC10MR2_BUCKET_EAR_Z = 0.120;
const PC10MR2_LINK_LEN = 0.185;

export function updatePC10MR2Linkage(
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
  const eY = bucketPivot[1] + (PC10MR2_BUCKET_EAR_Y * cosT - PC10MR2_BUCKET_EAR_Z * sinT);
  const eZ = bucketPivot[2] + (PC10MR2_BUCKET_EAR_Y * sinT + PC10MR2_BUCKET_EAR_Z * cosT);

  const j = solveFourBarLinkage2D(
    PC10MR2_LINK_G_Y,
    PC10MR2_LINK_G_Z,
    eY,
    eZ,
    PC10MR2_LINK_LEN,
    PC10MR2_LINK_LEN,
    true
  );

  guideLink.rotation.x = Math.atan2(-(j.y - PC10MR2_LINK_G_Y), j.z - PC10MR2_LINK_G_Z);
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

function usePC10MR2Materials() {
  const mats = useMemo(() => {
    const paintRoughnessTex = getPaintRoughnessTexture();
    const diamondPlateTex = getDiamondPlateTexture();
    const boomDecalTex = getKomatsuBoomDecalTexture();
    const sidePanelTex = getPc10mr2SidePanelTexture();
    const rearDecalTex = getPc10mr2RearDecalTexture();
    const gaugeTex = getPc10mr2GaugeTexture();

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
        metalness: 0.55,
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
        roughness: 0.42,
        metalness: 0.35,
      }),
      gaugePanel: new THREE.MeshStandardMaterial({
        map: gaugeTex,
        emissive: '#fbbf24',
        emissiveMap: gaugeTex,
        emissiveIntensity: 0.28,
        roughness: 0.3,
        metalness: 0.2,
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

export function PC10MR2UndercarriageColliders() {
  return (
    <>
      <CuboidCollider args={[0.50, 0.16, 0.68]} position={[0, 0.165, 0]} friction={1.1} />
      <CuboidCollider args={[0.50, 0.10, 0.08]} position={[0, 0.11, 0.84]} friction={0.8} />
    </>
  );
}

export function PC10MR2UndercarriageVisuals({
  leftTrackTex,
  rightTrackTex,
}: {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
}) {
  const mats = usePC10MR2Materials();

  const { bladeMoldboardGeo, rubberTrackSideGeo } = useMemo(() => {
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.025, -0.095);
    bladeShape.quadraticCurveTo(-0.045, 0.0, 0.015, 0.105);
    bladeShape.lineTo(0.048, 0.105);
    bladeShape.quadraticCurveTo(-0.01, 0.0, 0.058, -0.095);
    bladeShape.closePath();
    const bladeGeo = createSideProfileGeometry(bladeShape, 0.88, 0.005, 1);

    const frameShape = new THREE.Shape();
    const halfLen = 0.5225;
    const rad = 0.16;
    frameShape.moveTo(-halfLen, -rad);
    frameShape.lineTo(halfLen, -rad);
    frameShape.absarc(halfLen, 0, rad, -Math.PI / 2, Math.PI / 2, false);
    frameShape.lineTo(-halfLen, rad);
    frameShape.absarc(-halfLen, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
    const trackGeo = createSideProfileGeometry(frameShape, 0.17, 0.008, 2);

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
      {/* Left & Right 180mm Rubber Crawler Tracks (1,000mm expanded gauge, 1,365mm length) */}
      {[
        { x: 0.41, tex: leftTrackTex },
        { x: -0.41, tex: rightTrackTex },
      ].map((track, idx) => (
        <group key={idx} position={[track.x, 0.165, 0]}>
          <mesh geometry={rubberTrackSideGeo} castShadow receiveShadow>
            <meshStandardMaterial map={track.tex} roughness={0.86} metalness={0.06} />
          </mesh>
          <mesh position={[0, 0.145, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.18, 0.03, 1.045]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, -0.145, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.18, 0.03, 1.045]} />
            <meshStandardMaterial map={track.tex} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.5225]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.16, 0.16, 0.18, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0, -0.5225]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.16, 0.16, 0.18, 16]} />
            <meshStandardMaterial map={track.tex} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.01, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.19, 0.1, 0.96]} />
          </mesh>
          <mesh position={[0, 0, 0.5225]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.105, 0.105, 0.195, 14]} />
          </mesh>
          <mesh position={[0, 0, 0.5225]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.048, 0.048, 0.205, 10]} />
          </mesh>
          <mesh position={[0, 0, -0.5225]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.112, 0.112, 0.195, 14]} />
          </mesh>
          <mesh position={[0, 0, -0.5225]} rotation={[0, 0, Math.PI / 2]} material={mats.counterweightCast}>
            <cylinderGeometry args={[0.065, 0.065, 0.205, 10]} />
          </mesh>
          {[-0.30, 0, 0.30].map((rz, rIdx) => (
            <mesh key={rIdx} position={[0, -0.10, rz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
              <cylinderGeometry args={[0.044, 0.044, 0.19, 10]} />
            </mesh>
          ))}
          <mesh position={[0, 0.10, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
            <cylinderGeometry args={[0.036, 0.036, 0.185, 10]} />
          </mesh>
        </group>
      ))}

      {/* Link-Style Variable-Gauge Cross Tubes & Slewing Bearing */}
      {[-0.24, 0.24].map((tz, idx) => (
        <mesh key={idx} position={[0, 0.20, tz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.042, 0.042, 0.78, 12]} />
        </mesh>
      ))}
      <mesh position={[0, 0.22, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.56, 0.11, 0.64]} />
      </mesh>
      <mesh position={[0, 0.31, 0]} material={mats.counterweightCast} castShadow>
        <cylinderGeometry args={[0.28, 0.30, 0.09, 24]} />
      </mesh>
      <mesh position={[0, 0.356, 0]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.25, 0.25, 0.018, 24]} />
      </mesh>

      {/* 1,000mm x 200mm Extendable Front Dozer Blade */}
      <group position={[0, 0.11, 0.84]}>
        <mesh geometry={bladeMoldboardGeo} material={mats.yellowPaint} castShadow receiveShadow />
        {[-0.455, 0.455].map((sx, idx) => (
          <mesh key={idx} position={[sx, 0.005, 0]} material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.09, 0.19, 0.075]} />
          </mesh>
        ))}
        <mesh position={[0, -0.095, 0.045]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[1.00, 0.025, 0.035]} />
        </mesh>
        <mesh position={[0, -0.01, -0.03]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.82, 0.05, 0.045]} />
        </mesh>
        {[-0.26, 0.26].map((ax, idx) => (
          <group key={idx}>
            <mesh position={[ax, -0.01, -0.24]} rotation={[0.12, 0, 0]} material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.055, 0.06, 0.44]} />
            </mesh>
            <mesh position={[ax, -0.01, -0.02]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.018, 0.018, 0.075, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.06, -0.14]} rotation={[1.25, 0, 0]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.024, 0.024, 0.24, 10]} />
        </mesh>
        <mesh position={[0, 0.035, -0.05]} rotation={[1.25, 0, 0]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.015, 0.015, 0.16, 10]} />
        </mesh>
      </group>
    </group>
  );
}

export function PC10MR2UpperBodyColliders() {
  return (
    <>
      <CuboidCollider args={[0.44, 0.22, 0.50]} position={[0, 0.24, 0.02]} />
      <CuboidCollider args={[0.45, 0.42, 0.45]} position={[0, 1.32, -0.04]} />
    </>
  );
}

export function PC10MR2UpperBodyVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC10MR2Materials();

  const { engineHoodGeo, exhaustPipeGeo, hoseArchGeo } = useMemo(() => {
    // Tight-tail-swing sculpted diesel engine hood under seat (steps cleanly at z = +0.07)
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-0.46, 0.09);
    hoodShape.lineTo(0.08, 0.09);
    hoodShape.lineTo(0.06, 0.36);
    hoodShape.quadraticCurveTo(-0.14, 0.41, -0.36, 0.39);
    hoodShape.quadraticCurveTo(-0.46, 0.35, -0.46, 0.16);
    hoodShape.closePath();
    const hGeo = createSideProfileGeometry(hoodShape, 0.78, 0.02, 2);

    // Curved diesel exhaust tailpipe on rear-left (+X)
    const exCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.26, 0.32, -0.34),
      new THREE.Vector3(0.29, 0.40, -0.42),
      new THREE.Vector3(0.31, 0.44, -0.49),
    ]);
    const exGeo = new THREE.TubeGeometry(exCurve, 10, 0.016, 10, false);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, 0.24, 0.36),
      new THREE.Vector3(0.07, 0.38, 0.48),
      new THREE.Vector3(0.065, 0.36, 0.62),
    ]);
    const hArch = new THREE.TubeGeometry(hoseCurve, 12, 0.014, 8, false);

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
      {/* Circular Ultra-Tight Tail-Swing Cast Counterweight (510mm Tail Swing Radius) */}
      <mesh position={[0, 0.14, -0.02]} material={mats.counterweightCast} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.49, 0.24, 28, 1, false, Math.PI * 0.55, Math.PI * 0.9]} />
      </mesh>
      <mesh position={[0, 0.05, 0.04]} material={mats.counterweightCast} castShadow receiveShadow>
        <boxGeometry args={[0.84, 0.08, 0.92]} />
      </mesh>

      {/* Sculpted Yellow Diesel Engine Hood */}
      <mesh geometry={engineHoodGeo} material={mats.yellowPaint} castShadow receiveShadow />

      {/* Walk-Through Flat Anti-Slip Diamond-Plate Floor (top y = 0.11 -> world Y = 0.47m) */}
      <mesh position={[0, 0.097, 0.28]} material={mats.diamondPlate} receiveShadow castShadow>
        <boxGeometry args={[0.80, 0.026, 0.52]} />
      </mesh>

      {/* Left & Right "PC10MR-2" Side Decals */}
      <mesh position={[0.415, 0.24, -0.18]} rotation={[0, Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[0.56, 0.22]} />
      </mesh>
      <mesh position={[-0.415, 0.24, -0.18]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideDecal}>
        <planeGeometry args={[0.56, 0.22]} />
      </mesh>

      {/* Rear Counterweight KOMATSU Decal + Diesel Engine Louvers + Fuel Cap */}
      <mesh position={[0, 0.16, -0.505]} rotation={[0, Math.PI, 0]} material={mats.rearDecal}>
        <planeGeometry args={[0.50, 0.13]} />
      </mesh>
      {[-0.24, 0.24].map((vx, idx) => (
        <group key={idx} position={[vx, 0.30, -0.46]}>
          {[0, 0.03, 0.06].map((vy, row) => (
            <mesh key={row} position={[0, vy, 0]} material={mats.darkFrame}>
              <boxGeometry args={[0.14, 0.015, 0.012]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[-0.26, 0.40, -0.28]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.026, 0.026, 0.024, 12]} />
      </mesh>

      {/* Diesel Exhaust Pipe */}
      <mesh geometry={exhaustPipeGeo} material={mats.darkFrame} castShadow />

      {/* Molded High-Back Seat + Left/Right Pilot Control Pods (seat top local y = 0.50 -> world Y = 0.86m) */}
      <group position={[0, 0.43, -0.13]}>
        <mesh position={[0, -0.025, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.20, 0.05, 0.22]} />
        </mesh>
        <mesh position={[0, 0.035, 0.03]} material={mats.seatVinyl} castShadow>
          <boxGeometry args={[0.36, 0.07, 0.34]} />
        </mesh>
        <mesh position={[0, 0.24, -0.12]} rotation={[-0.12, 0, 0]} material={mats.seatVinyl} castShadow>
          <boxGeometry args={[0.35, 0.36, 0.07]} />
        </mesh>

        {/* Left Control Pod & Joystick (grip world-upperBody [0.275, 0.80, 0.08]) */}
        <group position={[0.275, 0.06, 0.10]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.095, 0.085, 0.25]} />
          </mesh>
          <group ref={refs.leftCabinStickRef} position={[0, 0.055, 0.11]}>
            <mesh position={[0, 0.022, 0]} material={mats.rubber}>
              <cylinderGeometry args={[0.018, 0.024, 0.042, 10]} />
            </mesh>
            <mesh position={[0, 0.12, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.009, 0.01, 0.20, 8]} />
            </mesh>
            <mesh position={[0, 0.24, 0]} material={mats.seatVinyl} castShadow>
              <cylinderGeometry args={[0.02, 0.017, 0.075, 10]} />
            </mesh>
            <object3D ref={refs.leftWorkGripRef} position={[0, 0.255, 0]} />
          </group>
          <mesh position={[0.052, 0.04, 0.13]} rotation={[0.4, 0, 0]} material={mats.safetyRed}>
            <boxGeometry args={[0.022, 0.022, 0.16]} />
          </mesh>
        </group>

        {/* Right Control Pod & Joystick (grip world-upperBody [-0.275, 0.80, 0.08]) */}
        <group position={[-0.275, 0.06, 0.10]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.095, 0.085, 0.25]} />
          </mesh>
          <group ref={refs.rightCabinStickRef} position={[0, 0.055, 0.11]}>
            <mesh position={[0, 0.022, 0]} material={mats.rubber}>
              <cylinderGeometry args={[0.018, 0.024, 0.042, 10]} />
            </mesh>
            <mesh position={[0, 0.12, 0]} material={mats.machinedSteel}>
              <cylinderGeometry args={[0.009, 0.01, 0.20, 8]} />
            </mesh>
            <mesh position={[0, 0.24, 0]} material={mats.seatVinyl} castShadow>
              <cylinderGeometry args={[0.02, 0.017, 0.075, 10]} />
            </mesh>
            <object3D ref={refs.rightWorkGripRef} position={[0, 0.255, 0]} />
          </group>
        </group>
      </group>

      {/* Slim Front Travel Pedestal + Twin Levers + Clear-of-Knee Diesel Instrument Panel */}
      <group position={[0, 0.11, 0.40]}>
        <mesh position={[0, 0.12, 0]} rotation={[-0.12, 0, 0]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.15, 0.24, 0.12]} />
        </mesh>
        <group ref={refs.leftTravelLeverRef} position={[0.048, 0.23, -0.03]}>
          <mesh position={[0, 0.20, 0]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.0085, 0.01, 0.40, 8]} />
          </mesh>
          <mesh position={[0, 0.42, 0]} material={mats.seatVinyl}>
            <sphereGeometry args={[0.02, 8, 8]} />
          </mesh>
          <object3D ref={refs.leftTravelGripRef} position={[0, 0.42, 0]} />
        </group>
        <group ref={refs.rightTravelLeverRef} position={[-0.048, 0.23, -0.03]}>
          <mesh position={[0, 0.20, 0]} material={mats.machinedSteel}>
            <cylinderGeometry args={[0.0085, 0.01, 0.40, 8]} />
          </mesh>
          <mesh position={[0, 0.42, 0]} material={mats.seatVinyl}>
            <sphereGeometry args={[0.02, 8, 8]} />
          </mesh>
          <object3D ref={refs.rightTravelGripRef} position={[0, 0.42, 0]} />
        </group>

        {/* Right-Side Diesel Analog/LED Gauge Panel (mounted clear outside right foot/knee) */}
        <mesh position={[-0.31, 0.16, 0.04]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.014, 0.016, 0.32, 8]} />
        </mesh>
        <group position={[-0.31, 0.33, 0.04]} rotation={[-0.55, 0.32, 0]}>
          <mesh material={mats.darkFrame} castShadow>
            <boxGeometry args={[0.15, 0.095, 0.028]} />
          </mesh>
          <mesh position={[0, 0, -0.015]} rotation={[0, Math.PI, 0]} material={mats.gaugePanel}>
            <planeGeometry args={[0.13, 0.075]} />
          </mesh>
        </group>
      </group>

      {/* Signature 2-Post Rear ROPS Canopy (World Roof Top ~2.11m, ~29cm headroom above 1.715m operator) */}
      <group>
        {[-0.41, 0.41].map((px, idx) => (
          <group key={idx} position={[px, 1.03, -0.44]}>
            <mesh material={mats.darkFrame} castShadow>
              <cylinderGeometry args={[0.026, 0.028, 1.38, 12]} />
            </mesh>
            {/* Boarding grab handle */}
            <mesh
              position={[px > 0 ? 0.036 : -0.036, -0.14, 0.07]}
              rotation={[0.28, 0, 0]}
              material={mats.darkFrame}
            >
              <cylinderGeometry args={[0.011, 0.011, 0.30, 8]} />
            </mesh>
          </group>
        ))}
        {/* Rear horizontal ROPS cross-brace */}
        <mesh position={[0, 1.14, -0.45]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.82, 10]} />
        </mesh>
        {/* Cantilever Steel Canopy Roof */}
        <group position={[0, 1.72, -0.04]}>
          <mesh material={mats.darkFrame} castShadow receiveShadow>
            <boxGeometry args={[0.94, 0.055, 0.94]} />
          </mesh>
          {/* Komatsu Yellow Front Canopy Visor Trim */}
          <mesh position={[0, 0.01, 0.46]} material={mats.yellowPaint} castShadow>
            <boxGeometry args={[0.96, 0.042, 0.075]} />
          </mesh>
          {/* Canopy Roof Front Work Light */}
          <group position={[-0.30, -0.042, 0.40]}>
            <mesh material={mats.darkFrame} castShadow>
              <boxGeometry args={[0.065, 0.05, 0.05]} />
            </mesh>
            <mesh position={[0, 0, 0.027]} material={mats.workLightLens}>
              <planeGeometry args={[0.052, 0.038]} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Front Boom Swing Turret */}
      <group position={[0, 0.26, 0.52]}>
        <mesh position={[0, 0.01, -0.03]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.22, 0.30, 0.20]} />
        </mesh>
        <mesh position={[0, 0.19, -0.04]} material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.15, 0.20, 0.14]} />
        </mesh>
        <mesh position={[0, -0.08, -0.03]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.035, 0.035, 0.28, 12]} />
        </mesh>
        <mesh position={[0, 0, 0.01]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.028, 0.028, 0.25, 12]} />
        </mesh>
      </group>

      <mesh geometry={hoseArchGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseArchGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      <object3D ref={refs.boomCylA1} position={[0, 0.48, 0.48]} />
    </group>
  );
}

export function PC10MR2BoomColliders() {
  return (
    <>
      <CuboidCollider args={[0.075, 0.095, 0.50]} position={[0, 0.36, 0.42]} rotation={[-0.72, 0, 0]} />
      <CuboidCollider args={[0.068, 0.082, 0.52]} position={[0, 0.52, 1.26]} rotation={[0.42, 0, 0]} />
    </>
  );
}

export function PC10MR2BoomVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC10MR2Materials();

  const { boomBodyGeo, leftHoseGeo, rightHoseGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.06, -0.06);
    shape.quadraticCurveTo(0.42, 0.24, 0.80, 0.60);
    shape.lineTo(1.73, 0.22);
    shape.quadraticCurveTo(1.78, 0.29, 1.74, 0.36);
    shape.lineTo(0.90, 0.78);
    shape.quadraticCurveTo(0.78, 0.84, 0.68, 0.76);
    shape.quadraticCurveTo(0.34, 0.40, -0.04, 0.08);
    shape.quadraticCurveTo(-0.08, 0.01, -0.06, -0.06);
    shape.closePath();

    const boomGeo = createSideProfileGeometry(shape, 0.115, 0.012, 2);

    const makeHose = (sideSign: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideSign * 0.065, 0.10, 0.08),
          new THREE.Vector3(sideSign * 0.068, 0.40, 0.41),
          new THREE.Vector3(sideSign * 0.070, 0.70, 0.82),
          new THREE.Vector3(sideSign * 0.065, 0.52, 1.28),
          new THREE.Vector3(sideSign * 0.062, 0.36, 1.66),
        ]),
        24,
        0.011,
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

      <mesh position={[0.072, 0.50, 1.26]} rotation={[0.42, Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[0.60, 0.10]} />
      </mesh>
      <mesh position={[-0.072, 0.50, 1.26]} rotation={[0.42, -Math.PI / 2, 0]} material={mats.boomDecal}>
        <planeGeometry args={[0.60, 0.10]} />
      </mesh>

      {/* Boom Cylinder Guard Plate */}
      <mesh position={[0, 0.52, 0.40]} rotation={[-0.65, 0, 0]} material={mats.darkFrame} castShadow>
        <boxGeometry args={[0.09, 0.022, 0.26]} />
      </mesh>

      <mesh position={[0, 0.70, 0.73]} rotation={[-0.65, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.11, 0.13, 0.12]} />
      </mesh>
      <mesh position={[0, 0.79, 0.85]} rotation={[0.35, 0, 0]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.11, 0.14, 0.12]} />
      </mesh>

      <mesh geometry={leftHoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={rightHoseGeo} material={mats.rubber} castShadow />
      {[
        [0, 0.38, 0.40],
        [0, 0.66, 0.82],
        [0, 0.49, 1.30],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} material={mats.darkFrame}>
          <boxGeometry args={[0.16, 0.028, 0.036]} />
        </mesh>
      ))}

      <group position={[-0.088, 0.60, 0.96]} rotation={[0.2, 0, 0]}>
        <mesh material={mats.darkFrame} castShadow>
          <boxGeometry args={[0.045, 0.052, 0.052]} />
        </mesh>
        <mesh position={[0, 0, 0.028]} material={mats.workLightLens}>
          <planeGeometry args={[0.036, 0.04]} />
        </mesh>
      </group>

      <mesh position={[0, 0.30, 1.72]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.058, 0.058, 0.15, 14]} />
      </mesh>
      <mesh position={[0, 0.30, 1.72]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.032, 0.032, 0.18, 12]} />
      </mesh>

      <object3D ref={refs.boomCylB1} position={[0, 0.72, 0.76]} />
      <object3D ref={refs.armCylA} position={[0, 0.84, 0.84]} />
    </group>
  );
}

export function PC10MR2ArmColliders() {
  return <CuboidCollider args={[0.06, 0.52, 0.075]} position={[0, -0.48, 0]} />;
}

export function PC10MR2ArmVisuals({ refs }: { refs: YumboModelRefs }) {
  const mats = usePC10MR2Materials();

  const { armBodyGeo, hoseGeo, linkGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.055, 0.26);
    shape.lineTo(0.038, 0.26);
    shape.lineTo(0.082, 0.02);
    shape.lineTo(0.062, -0.82);
    shape.lineTo(0.034, -1.03);
    shape.lineTo(-0.038, -1.03);
    shape.lineTo(-0.066, -0.80);
    shape.lineTo(-0.082, 0.03);
    shape.closePath();

    const armGeo = createSideProfileGeometry(shape, 0.095, 0.01, 2);

    const hGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.058, 0.10, -0.028),
        new THREE.Vector3(0.062, -0.28, 0.01),
        new THREE.Vector3(0.058, -0.68, 0.025),
      ]),
      14,
      0.01,
      8,
      false
    );

    const lGeo = new THREE.BoxGeometry(0.024, 0.032, PC10MR2_LINK_LEN);
    lGeo.translate(0, 0, PC10MR2_LINK_LEN * 0.5);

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

      <mesh position={[0.06, -0.42, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.005, 0.58, 0.024]} />
      </mesh>
      <mesh position={[-0.06, -0.42, 0]} material={mats.komatsuBlue}>
        <boxGeometry args={[0.005, 0.58, 0.024]} />
      </mesh>

      <mesh position={[0, -0.14, 0.09]} material={mats.yellowPaint} castShadow>
        <boxGeometry args={[0.085, 0.11, 0.095]} />
      </mesh>

      <mesh geometry={hoseGeo} material={mats.rubber} castShadow />
      <mesh geometry={hoseGeo} scale={[-1, 1, 1]} material={mats.rubber} castShadow />

      <mesh position={[0, -1.00, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkFrame}>
        <cylinderGeometry args={[0.045, 0.045, 0.14, 14]} />
      </mesh>
      <mesh position={[0, -1.00, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
        <cylinderGeometry args={[0.026, 0.026, 0.165, 12]} />
      </mesh>

      {/* 4-Bar Bucket Linkage */}
      <group ref={refs.linkage?.guideLinkRef} position={[0, PC10MR2_LINK_G_Y, PC10MR2_LINK_G_Z]}>
        <mesh position={[0.04, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.04, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.016, 0.016, 0.12, 10]} />
        </mesh>
      </group>

      <group ref={refs.linkage?.powerLinkRef} position={[0, -0.83, 0.22]}>
        <mesh position={[0.03, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
        <mesh position={[-0.03, 0, 0]} geometry={linkGeo} material={mats.darkFrame} castShadow />
      </group>

      <group ref={refs.linkage?.jointPinRef} position={[0, -0.83, 0.22]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.machinedSteel}>
          <cylinderGeometry args={[0.018, 0.018, 0.12, 10]} />
        </mesh>
        <object3D ref={refs.bucketCylB} position={[0, 0, 0]} />
      </group>

      <object3D ref={refs.armCylB} position={[0, 0.24, -0.03]} />
      <object3D ref={refs.bucketCylA} position={[0, -0.14, 0.11]} />
    </group>
  );
}

export function PC10MR2BucketColliders() {
  return (
    <>
      <CuboidCollider args={[0.17, 0.025, 0.20]} position={[0, -0.38, -0.06]} friction={0.8} />
      <CuboidCollider args={[0.17, 0.11, 0.025]} position={[0, -0.25, 0.14]} friction={0.8} />
      <CuboidCollider
        args={[0.17, 0.10, 0.025]}
        position={[0, -0.10, 0.10]}
        rotation={[-0.4, 0, 0]}
        friction={0.8}
      />
      <CuboidCollider args={[0.02, 0.18, 0.20]} position={[0.17, -0.22, -0.05]} friction={0.7} />
      <CuboidCollider args={[0.02, 0.18, 0.20]} position={[-0.17, -0.22, -0.05]} friction={0.7} />
    </>
  );
}

export function PC10MR2BucketVisuals() {
  const mats = usePC10MR2Materials();

  const { cheekPlateGeo, wrapperShellGeo } = useMemo(() => {
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0.055, 0.035);
    cheekShape.lineTo(0.145, 0.075);
    cheekShape.quadraticCurveTo(0.17, -0.14, 0.13, -0.33);
    cheekShape.quadraticCurveTo(0.065, -0.41, -0.26, -0.385);
    cheekShape.lineTo(-0.19, -0.24);
    cheekShape.lineTo(-0.055, -0.01);
    cheekShape.closePath();
    const cheekGeo = createSideProfileGeometry(cheekShape, 0.018, 0.002, 1);

    const shellShape = new THREE.Shape();
    shellShape.moveTo(0.065, -0.01);
    shellShape.lineTo(0.13, -0.10);
    shellShape.quadraticCurveTo(0.165, -0.27, 0.11, -0.365);
    shellShape.quadraticCurveTo(0.01, -0.405, -0.25, -0.385);
    shellShape.lineTo(-0.25, -0.36);
    shellShape.quadraticCurveTo(0.0, -0.375, 0.088, -0.34);
    shellShape.quadraticCurveTo(0.135, -0.26, 0.102, -0.105);
    shellShape.lineTo(0.045, -0.02);
    shellShape.closePath();
    const wrapGeo = createSideProfileGeometry(shellShape, 0.32, 0.002, 1);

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
      <mesh position={[0.168, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />
      <mesh position={[-0.168, 0, 0]} geometry={cheekPlateGeo} material={mats.bucketSteel} castShadow />

      {[-0.055, 0.055].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.025, 0.06]} material={mats.bucketSteel} castShadow>
          <boxGeometry args={[0.024, 0.11, 0.15]} />
        </mesh>
      ))}
      <mesh
        position={[0, PC10MR2_BUCKET_EAR_Y, PC10MR2_BUCKET_EAR_Z]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.machinedSteel}
      >
        <cylinderGeometry args={[0.018, 0.018, 0.14, 10]} />
      </mesh>

      {[-0.10, 0, 0.10].map((rx, idx) => (
        <mesh key={idx} position={[rx, -0.29, 0.14]} rotation={[0.38, 0, 0]} material={mats.darkFrame}>
          <boxGeometry args={[0.024, 0.18, 0.014]} />
        </mesh>
      ))}

      {/* 350mm Reinforced Cutting Edge + Side Cutters + 3 Forged Digging Teeth */}
      <mesh position={[0, -0.38, -0.26]} material={mats.machinedSteel} castShadow>
        <boxGeometry args={[0.35, 0.028, 0.055]} />
      </mesh>
      {[-0.175, 0.175].map((sx, idx) => (
        <mesh key={idx} position={[sx, -0.315, -0.18]} rotation={[-0.5, 0, 0]} material={mats.machinedSteel} castShadow>
          <boxGeometry args={[0.018, 0.13, 0.048]} />
        </mesh>
      ))}
      {[-0.11, 0, 0.11].map((tx, idx) => (
        <mesh
          key={idx}
          position={[tx, -0.385, -0.31]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.machinedSteel}
          castShadow
        >
          <coneGeometry args={[0.018, 0.075, 4]} />
        </mesh>
      ))}
    </group>
  );
}

export function PC10MR2Cylinders({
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
        tubeLength={0.62}
        rodLength={0.58}
        tubeRadius={0.03}
        rodRadius={0.019}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={armCylRef}
        tubeLength={0.68}
        rodLength={0.64}
        tubeRadius={0.028}
        rodRadius={0.018}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
      <HydraulicCylinder
        ref={bucketCylRef}
        tubeLength={0.50}
        rodLength={0.46}
        tubeRadius={0.024}
        rodRadius={0.015}
        tubeColor={KOMATSU_DARK}
        rodEndColor={KOMATSU_DARK}
      />
    </>
  );
}
