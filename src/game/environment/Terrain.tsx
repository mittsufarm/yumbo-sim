import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { COLLISION_GROUPS } from '../../config/collisionGroups';
import type { DigZoneConfig } from '../../config/missions';
import { GRAPHICS_PRESETS } from '../../config/graphicsPresets';
import { audioController, triggerHaptic } from '../../audio/AudioController';
import { digEventsQueue, telemetryRuntime } from '../../stores/runtimeRefs';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';

interface TerrainProps {
  digZones?: DigZoneConfig[];
}

interface MoundState {
  config: DigZoneConfig;
  geometry: THREE.PlaneGeometry;
  baseHeights: Float32Array;
  accumulatedVolume: number;
  dirtyNormals: boolean;
}

const _tipOffset = new THREE.Vector3();

export function Terrain({ digZones = [] }: TerrainProps) {
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const segments = GRAPHICS_PRESETS[graphicsQuality].terrainSegments;
  const normalTimerRef = useRef(0);

  const mounds = useMemo<MoundState[]>(() => {
    return digZones.map((zone) => {
      const geo = new THREE.PlaneGeometry(zone.size.x, zone.size.z, segments, segments);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const count = pos.count;
      const baseHeights = new Float32Array(count);
      const colors = new Float32Array(count * 3);
      const maxH = zone.moundHeight ?? 0.75;
      const halfX = zone.size.x * 0.5;
      const halfZ = zone.size.z * 0.5;

      for (let i = 0; i < count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const nx = vx / halfX;
        const nz = vz / halfZ;
        const r = Math.min(1, Math.hypot(nx, nz));
        const h = r < 1 ? maxH * Math.pow(Math.cos((r * Math.PI) / 2), 1.4) : 0.01;
        baseHeights[i] = h;
        pos.setY(i, h);

        // Rich earthy dirt gradient
        const tone = 0.75 + 0.25 * (h / Math.max(0.1, maxH));
        colors[i * 3] = 0.45 * tone;
        colors[i * 3 + 1] = 0.31 * tone;
        colors[i * 3 + 2] = 0.18 * tone;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      return {
        config: zone,
        geometry: geo,
        baseHeights,
        accumulatedVolume: 0,
        dirtyNormals: false,
      };
    });
  }, [digZones, segments]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { playStatus, screen } = useGameStore.getState();
    if (screen !== 'playing' || playStatus !== 'running' || mounds.length === 0) {
      telemetryRuntime.isDigging = false;
      return;
    }

    const tip = telemetryRuntime.bucketTipWorldPos;
    const tipSpeed = telemetryRuntime.bucketTipVelocity.length();
    let diggingAny = false;

    if (tipSpeed > 0.28 && telemetryRuntime.bucketCupFactor > -0.2) {
      for (const mound of mounds) {
        const { position, size } = mound.config;
        const localX = tip.x - position.x;
        const localZ = tip.z - position.z;
        const halfX = size.x * 0.5;
        const halfZ = size.z * 0.5;

        if (Math.abs(localX) > halfX || Math.abs(localZ) > halfZ) continue;
        if (tip.y > (mound.config.moundHeight ?? 0.75) + 0.12) continue;

        const posAttr = mound.geometry.attributes.position as THREE.BufferAttribute;
        const digRadius = 0.78;
        const rSq = digRadius * digRadius;
        let carvedThisFrame = 0;

        for (let i = 0; i < posAttr.count; i++) {
          const vx = posAttr.getX(i);
          const vz = posAttr.getZ(i);
          const dx = vx - localX;
          const dz = vz - localZ;
          const dSq = dx * dx + dz * dz;
          if (dSq < rSq) {
            const curY = posAttr.getY(i);
            const targetFloor = 0.02;
            if (curY > targetFloor && tip.y < curY + 0.14) {
              const weight = 1 - Math.sqrt(dSq) / digRadius;
              const cut = Math.min(curY - targetFloor, weight * tipSpeed * dt * 0.95);
              if (cut > 0.0005) {
                posAttr.setY(i, curY - cut);
                carvedThisFrame += cut;
              }
            }
          }
        }

        if (carvedThisFrame > 0.004) {
          posAttr.needsUpdate = true;
          mound.dirtyNormals = true;
          mound.accumulatedVolume += carvedThisFrame;
          diggingAny = true;

          while (mound.accumulatedVolume >= 0.42) {
            mound.accumulatedVolume -= 0.42;
            _tipOffset.set(
              (Math.random() - 0.5) * 0.25,
              0.08 + Math.random() * 0.1,
              (Math.random() - 0.5) * 0.2
            );
            digEventsQueue.push({
              position: telemetryRuntime.bucketCenterWorldPos.clone().add(_tipOffset),
              velocity: new THREE.Vector3(
                (Math.random() - 0.5) * 0.3,
                0.35,
                (Math.random() - 0.5) * 0.3
              ),
            });
            audioController.playDig();
            triggerHaptic(18);
          }
        }
      }
    }

    telemetryRuntime.isDigging = diggingAny;
    normalTimerRef.current += dt;
    if (normalTimerRef.current > 0.08) {
      normalTimerRef.current = 0;
      for (const mound of mounds) {
        if (mound.dirtyNormals) {
          mound.geometry.computeVertexNormals();
          mound.dirtyNormals = false;
        }
      }
    }
  });

  return (
    <group>
      {/* Solid Site Floor Collider at y = 0 */}
      <CuboidCollider
        args={[50, 0.5, 50]}
        position={[0, -0.5, 0]}
        friction={1.0}
        restitution={0.05}
        collisionGroups={COLLISION_GROUPS.GROUND}
      />

      {/* Deformable Dig Zone Mounds */}
      {mounds.map((mound) => (
        <group
          key={mound.config.id}
          position={[mound.config.position.x, mound.config.position.y, mound.config.position.z]}
        >
          <mesh geometry={mound.geometry} receiveShadow castShadow>
            <meshStandardMaterial vertexColors roughness={0.95} metalness={0.02} />
          </mesh>
          {/* Dig Zone Boundary Marker */}
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry
              args={[
                Math.min(mound.config.size.x, mound.config.size.z) * 0.47,
                Math.min(mound.config.size.x, mound.config.size.z) * 0.5,
                32,
              ]}
            />
            <meshBasicMaterial color="#d97706" transparent opacity={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
