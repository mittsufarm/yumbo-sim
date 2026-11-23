import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { CuboidCollider, RigidBody, type IntersectionEnterPayload } from '@react-three/rapier';
import * as THREE from 'three';
import { COLLISION_GROUPS } from '../../config/collisionGroups';
import type { DumpTruckConfig } from '../../config/missions';
import { audioController } from '../../audio/AudioController';
import { missionRuntime } from '../../stores/runtimeRefs';
import { useGameStore } from '../../stores/useGameStore';

interface DumpTruckProps {
  config: DumpTruckConfig;
}

export function DumpTruck({ config }: DumpTruckProps) {
  const dirtMeshRef = useRef<THREE.Mesh>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  useFrame(() => {
    const count = missionRuntime.truckCounts[config.id] ?? 0;
    const ratio = Math.min(1, count / Math.max(1, config.capacityParticles));

    if (dirtMeshRef.current) {
      dirtMeshRef.current.visible = ratio > 0.02;
      dirtMeshRef.current.scale.set(1, Math.max(0.08, ratio), 1);
      dirtMeshRef.current.position.y = 1.05 + ratio * 0.35;
    }
    if (labelRef.current) {
      const pct = Math.min(100, Math.round(ratio * 100));
      labelRef.current.textContent = `荷台 ${pct}%`;
    }
  });

  const handleHazardTouch = (payload: IntersectionEnterPayload) => {
    const otherName = payload.other.rigidBodyObject?.name ?? '';
    if (!otherName.startsWith('yumbo-')) return;
    const now = performance.now();
    if (now - missionRuntime.lastCollisionAt < 1200) return;
    missionRuntime.lastCollisionAt = now;
    audioController.playCollision();
    useGameStore.getState().recordCollision('ダンプカーに接触！');
  };

  return (
    <group position={[config.position.x, config.position.y, config.position.z]} rotation={[0, config.rotationY, 0]}>
      {/* Physical Truck Structure */}
      <RigidBody type="fixed" collisionGroups={COLLISION_GROUPS.DUMP_TRUCK} name={`truck-${config.id}`}>
        {/* Chassis & Cab */}
        <CuboidCollider args={[1.1, 0.45, 2.75]} position={[0, 0.55, 0.25]} />
        <CuboidCollider args={[1.05, 0.72, 0.85]} position={[0, 1.48, 1.85]} />

        {/* Open Cargo Bed (Floor + 4 Walls) */}
        <CuboidCollider args={[1.15, 0.08, 1.55]} position={[0, 0.98, -0.58]} friction={0.95} />
        <CuboidCollider args={[0.08, 0.45, 1.55]} position={[1.15, 1.42, -0.58]} friction={0.7} />
        <CuboidCollider args={[0.08, 0.45, 1.55]} position={[-1.15, 1.42, -0.58]} friction={0.7} />
        <CuboidCollider args={[1.15, 0.45, 0.08]} position={[0, 1.42, 0.92]} friction={0.7} />
        <CuboidCollider args={[1.15, 0.42, 0.08]} position={[0, 1.38, -2.06]} friction={0.7} />

        {/* Hazard Sensor around Cab & Exterior Sides */}
        <CuboidCollider
          sensor
          args={[1.18, 0.82, 0.98]}
          position={[0, 1.52, 1.88]}
          onIntersectionEnter={handleHazardTouch}
        />
      </RigidBody>

      {/* Visual Chassis */}
      <mesh position={[0, 0.62, 0.3]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.42, 5.1]} />
        <meshStandardMaterial color="#1f2328" roughness={0.65} metalness={0.4} />
      </mesh>

      {/* Wheels (6 wheels) */}
      {[
        [0.98, 0.44, 1.85],
        [-0.98, 0.44, 1.85],
        [0.98, 0.44, -0.15],
        [-0.98, 0.44, -0.15],
        [0.98, 0.44, -1.45],
        [-0.98, 0.44, -1.45],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.44, 0.44, 0.34, 16]} />
          <meshStandardMaterial color="#16181b" roughness={0.9} />
        </mesh>
      ))}

      {/* Cab */}
      <mesh position={[0, 1.48, 1.85]} castShadow receiveShadow>
        <boxGeometry args={[2.05, 1.32, 1.55]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.35} metalness={0.2} />
      </mesh>
      {/* Windshield & Side Windows */}
      <mesh position={[0, 1.65, 2.64]}>
        <planeGeometry args={[1.76, 0.66]} />
        <meshStandardMaterial color="#1e293b" roughness={0.15} metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.12, 2.64]}>
        <planeGeometry args={[1.55, 0.25]} />
        <meshStandardMaterial color="#374151" />
      </mesh>

      {/* Open Cargo Bed Visuals */}
      <mesh position={[0, 0.98, -0.58]} castShadow receiveShadow>
        <boxGeometry args={[2.32, 0.14, 3.05]} />
        <meshStandardMaterial color="#3b4252" roughness={0.55} metalness={0.55} />
      </mesh>
      <mesh position={[1.12, 1.42, -0.58]} castShadow receiveShadow>
        <boxGeometry args={[0.12, 0.88, 3.05]} />
        <meshStandardMaterial color="#4c566a" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[-1.12, 1.42, -0.58]} castShadow receiveShadow>
        <boxGeometry args={[0.12, 0.88, 3.05]} />
        <meshStandardMaterial color="#4c566a" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[0, 1.46, 0.9]} castShadow>
        <boxGeometry args={[2.32, 0.96, 0.12]} />
        <meshStandardMaterial color="#4c566a" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[0, 1.38, -2.04]} castShadow>
        <boxGeometry args={[2.32, 0.8, 0.12]} />
        <meshStandardMaterial color="#4c566a" roughness={0.5} metalness={0.5} />
      </mesh>

      {/* Rising Dirt Pile Visual inside Bed */}
      <mesh ref={dirtMeshRef} position={[0, 1.05, -0.58]} visible={false} receiveShadow>
        <boxGeometry args={[1.95, 0.72, 2.65]} />
        <meshStandardMaterial color="#6b4627" roughness={0.95} />
      </mesh>

      {/* Floating Bed Fill Indicator */}
      <Html position={[0, 2.75, -0.58]} center distanceFactor={14} pointerEvents="none">
        <div
          ref={labelRef}
          className="px-2.5 py-1 rounded-full bg-slate-900/80 border border-amber-400/70 text-amber-300 text-xs font-bold whitespace-nowrap shadow"
        >
          荷台 0%
        </div>
      </Html>
    </group>
  );
}
