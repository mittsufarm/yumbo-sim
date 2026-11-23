import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CuboidCollider,
  CylinderCollider,
  RigidBody,
  type CollisionEnterPayload,
  type RapierRigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import { COLLISION_GROUPS } from '../../config/collisionGroups';
import type { ClearanceZoneConfig, ObstacleConfig, SafetyConeConfig } from '../../config/missions';
import { audioController } from '../../audio/AudioController';
import { missionRuntime } from '../../stores/runtimeRefs';
import { useGameStore } from '../../stores/useGameStore';

interface ObstaclesProps {
  obstacles?: ObstacleConfig[];
  clearanceZone?: ClearanceZoneConfig;
  safetyCones?: SafetyConeConfig[];
}

export function Obstacles({
  obstacles = [],
  clearanceZone,
  safetyCones = [],
}: ObstaclesProps) {
  const obsRefs = useRef<Record<string, RapierRigidBody | null>>({});
  const holdTimersRef = useRef<Record<string, number>>({});
  const evalTimerRef = useRef(0);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!clearanceZone || obstacles.length === 0) return;

    const { screen, playStatus } = useGameStore.getState();
    if (screen !== 'playing' || playStatus !== 'running') return;

    evalTimerRef.current += dt;
    if (evalTimerRef.current < 0.15) return;
    const stepDt = evalTimerRef.current;
    evalTimerRef.current = 0;

    const { position, size } = clearanceZone;
    const halfX = size.x * 0.5;
    const halfZ = size.z * 0.5;

    for (const obs of obstacles) {
      const rb = obsRefs.current[obs.id];
      if (!rb) continue;
      const t = rb.translation();
      const inside =
        Math.abs(t.x - position.x) <= halfX &&
        Math.abs(t.z - position.z) <= halfZ &&
        t.y >= -0.2 &&
        t.y <= size.y;

      if (inside) {
        const nextHold = (holdTimersRef.current[obs.id] ?? 0) + stepDt;
        holdTimersRef.current[obs.id] = nextHold;
        if (nextHold >= 0.75 && !missionRuntime.clearedObstacleIds.has(obs.id)) {
          missionRuntime.clearedObstacleIds.add(obs.id);
          audioController.playTargetComplete();
          useGameStore.getState().showToast('障害物を撤去エリアに配置！', 'success');
        }
      } else {
        holdTimersRef.current[obs.id] = 0;
        missionRuntime.clearedObstacleIds.delete(obs.id);
      }
    }
  });

  const handleConeHit = (payload: CollisionEnterPayload) => {
    const otherName = payload.other.rigidBodyObject?.name ?? '';
    if (!otherName.startsWith('yumbo-')) return;
    const now = performance.now();
    if (now - missionRuntime.lastCollisionAt < 1200) return;
    missionRuntime.lastCollisionAt = now;
    audioController.playCollision();
    useGameStore.getState().recordCollision('パイロンに接触！');
  };

  return (
    <group>
      {/* Dynamic Obstacles */}
      {obstacles.map((obs) => (
        <RigidBody
          key={obs.id}
          ref={(el) => {
            obsRefs.current[obs.id] = el;
          }}
          position={[obs.position.x, obs.position.y, obs.position.z]}
          mass={obs.mass}
          friction={0.95}
          restitution={0.05}
          linearDamping={0.6}
          angularDamping={0.8}
          collisionGroups={COLLISION_GROUPS.OBSTACLE}
          name={`obstacle-${obs.id}`}
        >
          {obs.kind === 'rock' && (
            <>
              <CuboidCollider args={[0.45, 0.42, 0.45]} />
              <mesh castShadow receiveShadow>
                <dodecahedronGeometry args={[0.54, 0]} />
                <meshStandardMaterial color="#6b7280" roughness={0.92} />
              </mesh>
            </>
          )}
          {obs.kind === 'block' && (
            <>
              <CuboidCollider args={[0.52, 0.4, 0.52]} />
              <mesh castShadow receiveShadow>
                <boxGeometry args={[1.04, 0.8, 1.04]} />
                <meshStandardMaterial color="#9ca3af" roughness={0.85} />
              </mesh>
            </>
          )}
          {obs.kind === 'log' && (
            <>
              <CylinderCollider args={[0.95, 0.28]} rotation={[0, 0, Math.PI / 2]} />
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
                <cylinderGeometry args={[0.28, 0.3, 1.9, 12]} />
                <meshStandardMaterial color="#784b2a" roughness={0.9} />
              </mesh>
            </>
          )}
        </RigidBody>
      ))}

      {/* Clearance Zone Ground Pad */}
      {clearanceZone && (
        <group position={[clearanceZone.position.x, 0.02, clearanceZone.position.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[clearanceZone.size.x, clearanceZone.size.z]} />
            <meshBasicMaterial color="#10b981" transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.01, clearanceZone.size.z * 0.5]}>
            <boxGeometry args={[clearanceZone.size.x, 0.06, 0.12]} />
            <meshBasicMaterial color="#34d399" />
          </mesh>
          <mesh position={[0, 0.01, -clearanceZone.size.z * 0.5]}>
            <boxGeometry args={[clearanceZone.size.x, 0.06, 0.12]} />
            <meshBasicMaterial color="#34d399" />
          </mesh>
          <mesh position={[clearanceZone.size.x * 0.5, 0.01, 0]}>
            <boxGeometry args={[0.12, 0.06, clearanceZone.size.z]} />
            <meshBasicMaterial color="#34d399" />
          </mesh>
          <mesh position={[-clearanceZone.size.x * 0.5, 0.01, 0]}>
            <boxGeometry args={[0.12, 0.06, clearanceZone.size.z]} />
            <meshBasicMaterial color="#34d399" />
          </mesh>
        </group>
      )}

      {/* Safety Cones */}
      {safetyCones.map((cone) => (
        <RigidBody
          key={cone.id}
          position={[cone.position.x, cone.position.y, cone.position.z]}
          mass={18}
          friction={0.8}
          collisionGroups={COLLISION_GROUPS.OBSTACLE}
          onCollisionEnter={handleConeHit}
          name={`cone-${cone.id}`}
        >
          <CuboidCollider args={[0.22, 0.34, 0.22]} />
          <mesh position={[0, -0.3, 0]} castShadow>
            <boxGeometry args={[0.46, 0.06, 0.46]} />
            <meshStandardMaterial color="#f97316" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.02, 0]} castShadow>
            <coneGeometry args={[0.2, 0.62, 12]} />
            <meshStandardMaterial color="#f97316" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.1, 0.135, 0.16, 12]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
        </RigidBody>
      ))}
    </group>
  );
}
