import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PrecisionTargetConfig } from '../../config/missions';
import { audioController } from '../../audio/AudioController';
import { missionRuntime, telemetryRuntime } from '../../stores/runtimeRefs';
import { useGameStore } from '../../stores/useGameStore';

interface PrecisionTargetsProps {
  targets?: PrecisionTargetConfig[];
  isTutorial?: boolean;
}

const _targetPos = new THREE.Vector3();

export function PrecisionTargets({ targets = [], isTutorial = false }: PrecisionTargetsProps) {
  const holdTimersRef = useRef<Record<string, number>>({});
  const meshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const ringRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const tickTimerRef = useRef(0);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { screen, playStatus, tutorialStepIndex } = useGameStore.getState();
    if (targets.length === 0) return;

    const tip = telemetryRuntime.bucketTipWorldPos;
    const canEvaluate =
      screen === 'playing' &&
      playStatus === 'running' &&
      (!isTutorial || tutorialStepIndex >= 4);

    tickTimerRef.current += dt;

    let maxHoldRatio = 0;
    for (const target of targets) {
      const completed = missionRuntime.completedTargetIds.has(target.id);
      const mesh = meshRefs.current[target.id];
      const ring = ringRefs.current[target.id];

      if (ring) {
        ring.rotation.z = state.clock.elapsedTime * 1.4;
      }

      if (completed) {
        if (mesh) {
          (mesh.material as THREE.MeshStandardMaterial).color.set('#10b981');
          (mesh.material as THREE.MeshStandardMaterial).emissive.set('#10b981');
          mesh.scale.setScalar(0.7);
        }
        continue;
      }

      let ratio = 0;
      if (canEvaluate) {
        _targetPos.set(target.position.x, target.position.y, target.position.z);
        const dist = tip.distanceTo(_targetPos);
        if (dist <= target.radius) {
          const nextHold = (holdTimersRef.current[target.id] ?? 0) + dt;
          holdTimersRef.current[target.id] = nextHold;
          ratio = Math.min(1, nextHold / target.holdSeconds);

          if (tickTimerRef.current > 0.22) {
            tickTimerRef.current = 0;
            audioController.playTargetTick();
          }

          if (nextHold >= target.holdSeconds) {
            missionRuntime.completedTargetIds.add(target.id);
            audioController.playTargetComplete();
            useGameStore.getState().showToast('ターゲットタッチ達成！', 'success');
          }
        } else {
          holdTimersRef.current[target.id] = Math.max(
            0,
            (holdTimersRef.current[target.id] ?? 0) - dt * 1.5
          );
          ratio = Math.min(1, (holdTimersRef.current[target.id] ?? 0) / target.holdSeconds);
        }
      }

      maxHoldRatio = Math.max(maxHoldRatio, ratio);

      if (mesh) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (ratio > 0.05) {
          mat.color.set('#38bdf8');
          mat.emissive.set('#0284c7');
          mesh.scale.setScalar(1 + ratio * 0.2);
        } else {
          mat.color.set('#f59e0b');
          mat.emissive.set('#d97706');
          mesh.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 3.5) * 0.06);
        }
      }
    }

    missionRuntime.activeTargetHoldProgress = maxHoldRatio;
  });

  return (
    <group>
      {targets.map((target) => (
        <group key={target.id} position={[target.position.x, target.position.y, target.position.z]}>
          {/* Main glowing sphere */}
          <mesh
            ref={(el) => {
              meshRefs.current[target.id] = el;
            }}
          >
            <sphereGeometry args={[target.radius * 0.62, 20, 20]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#d97706"
              emissiveIntensity={0.8}
              transparent
              opacity={0.72}
            />
          </mesh>

          {/* Outer target ring */}
          <mesh
            ref={(el) => {
              ringRefs.current[target.id] = el;
            }}
          >
            <torusGeometry args={[target.radius * 0.92, 0.04, 10, 28]} />
            <meshBasicMaterial color="#fde68a" transparent opacity={0.85} />
          </mesh>

          {/* Pedestal pole to ground */}
          <mesh position={[0, -target.position.y * 0.5, 0]}>
            <cylinderGeometry args={[0.035, 0.045, target.position.y, 8]} />
            <meshStandardMaterial color="#475569" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
