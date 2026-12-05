import { useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { CuboidCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { COLLISION_GROUPS } from '../../config/collisionGroups';
import { GRAPHICS_PRESETS } from '../../config/graphicsPresets';
import type { DropZoneConfig } from '../../config/missions';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { getCautionStripeTexture, getGroundTexture } from '../../utils/proceduralTextures';

interface ConstructionSiteProps {
  dropZones?: DropZoneConfig[];
}

export function ConstructionSite({ dropZones = [] }: ConstructionSiteProps) {
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const preset = GRAPHICS_PRESETS[graphicsQuality];

  const groundTex = useMemo(() => getGroundTexture(), []);
  const cautionTex = useMemo(() => getCautionStripeTexture(), []);

  return (
    <group>
      {/* Sky Background & Atmospheric Fog */}
      <color attach="background" args={['#b7d8f0']} />
      <fog attach="fog" args={['#b7d8f0', 28, 78]} />

      {/* Offline procedural IBL environment for realistic metal/paint reflections */}
      {graphicsQuality !== 'low' && (
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={1.9}
            color="#e0f2fe"
            scale={[24, 12, 1]}
            position={[0, 12, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={2.6}
            color="#fffbeb"
            scale={6}
            position={[12, 10, 10]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.75}
            color="#b5946e"
            scale={[28, 28, 1]}
            position={[0, -6, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </Environment>
      )}

      {/* Lighting */}
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#e0f2fe', '#8b6f4e', 0.6]} />
      <directionalLight
        position={[18, 26, 16]}
        intensity={1.55}
        castShadow={preset.shadows}
        shadow-mapSize={[preset.shadowMapSize, preset.shadowMapSize]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={2}
        shadow-camera-far={65}
        shadow-bias={-0.0005}
      />

      {/* Main Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial map={groundTex} roughness={0.96} metalness={0.0} />
      </mesh>

      {/* Work Pad Center Reference */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[12.5, 12.75, 48]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.3} side={THREE.DoubleSide} />
      </mesh>

      {/* Drop Zones (for Dig & Dump Missions) */}
      {dropZones.map((dz) => (
        <group key={dz.id} position={[dz.position.x, 0.02, dz.position.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[dz.size.x, dz.size.z]} />
            <meshBasicMaterial color="#22c55e" transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.03, dz.size.z * 0.5]}>
            <boxGeometry args={[dz.size.x, 0.07, 0.12]} />
            <meshBasicMaterial color="#4ade80" />
          </mesh>
          <mesh position={[0, 0.03, -dz.size.z * 0.5]}>
            <boxGeometry args={[dz.size.x, 0.07, 0.12]} />
            <meshBasicMaterial color="#4ade80" />
          </mesh>
          <mesh position={[dz.size.x * 0.5, 0.03, 0]}>
            <boxGeometry args={[0.12, 0.07, dz.size.z]} />
            <meshBasicMaterial color="#4ade80" />
          </mesh>
          <mesh position={[-dz.size.x * 0.5, 0.03, 0]}>
            <boxGeometry args={[0.12, 0.07, dz.size.z]} />
            <meshBasicMaterial color="#4ade80" />
          </mesh>
        </group>
      ))}

      {/* Perimeter Caution Barriers & Invisible Physics Walls (keep excavator in 32x32 site) */}
      {[
        { pos: [0, 0.45, 16] as [number, number, number], args: [32, 0.9, 0.4] as [number, number, number] },
        { pos: [0, 0.45, -16] as [number, number, number], args: [32, 0.9, 0.4] as [number, number, number] },
        { pos: [16, 0.45, 0] as [number, number, number], args: [0.4, 0.9, 32] as [number, number, number] },
        { pos: [-16, 0.45, 0] as [number, number, number], args: [0.4, 0.9, 32] as [number, number, number] },
      ].map((wall, idx) => (
        <group key={idx}>
          <CuboidCollider
            args={[wall.args[0] * 0.5, 1.5, wall.args[2] * 0.5]}
            position={[wall.pos[0], 1.5, wall.pos[2]]}
            collisionGroups={COLLISION_GROUPS.GROUND}
          />
          <mesh position={wall.pos} receiveShadow castShadow>
            <boxGeometry args={wall.args} />
            <meshStandardMaterial map={cautionTex} roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Distant Site Props / Silhouettes for Depth */}
      {[
        [-22, 2.5, 22, 8, 5, 6, '#94a3b8'],
        [24, 3.2, 18, 7, 6.4, 7, '#cbd5e1'],
        [-25, 1.8, -18, 9, 3.6, 5, '#78716c'],
        [22, 2.2, -21, 6, 4.4, 6, '#a8a29e'],
      ].map(([x, y, z, w, h, d, col], idx) => (
        <mesh key={idx} position={[x as number, y as number, z as number]}>
          <boxGeometry args={[w as number, h as number, d as number]} />
          <meshStandardMaterial color={col as string} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
