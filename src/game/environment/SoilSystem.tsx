import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  InstancedRigidBodies,
  type InstancedRigidBodyProps,
  type RapierRigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import { COLLISION_GROUPS } from '../../config/collisionGroups';
import { GRAPHICS_PRESETS } from '../../config/graphicsPresets';
import type { DigZoneConfig, DropZoneConfig, DumpTruckConfig } from '../../config/missions';
import { getYumboModel } from '../../config/yumboModels';
import { audioController } from '../../audio/AudioController';
import { digEventsQueue, missionRuntime, telemetryRuntime } from '../../stores/runtimeRefs';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';

interface SoilSystemProps {
  digZones?: DigZoneConfig[];
  dumpTrucks?: DumpTruckConfig[];
  dropZones?: DropZoneConfig[];
}

interface ClodMeta {
  active: boolean;
  spawnedAt: number;
  inTruckId: string | null;
}

const _clodPos = new THREE.Vector3();
const _clodVel = new THREE.Vector3();
const _localPos = new THREE.Vector3();
const _truckQuat = new THREE.Quaternion();
const _upAxis = new THREE.Vector3(0, 1, 0);

export function SoilSystem({
  digZones = [],
  dumpTrucks = [],
  dropZones = [],
}: SoilSystemProps) {
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const maxParticles = GRAPHICS_PRESETS[graphicsQuality].maxSoilParticles;

  const bodiesRef = useRef<RapierRigidBody[]>(null);
  const metaRef = useRef<ClodMeta[]>([]);
  const nextRecycleIdxRef = useRef(0);
  const evalTimerRef = useRef(0);

  // Determine initial active surface clods on top of dig mounds
  const { instances, initialActiveCount } = useMemo(() => {
    const list: InstancedRigidBodyProps[] = [];
    let preSpawned = 0;

    // Pre-spawn ~18 loose surface clods per dig zone so immediate scooping feels great
    for (const zone of digZones) {
      const countForZone = Math.min(18, Math.floor((maxParticles - preSpawned) * 0.4));
      const maxH = zone.moundHeight ?? 0.75;
      for (let k = 0; k < countForZone; k++) {
        const angle = (k / countForZone) * Math.PI * 2 + (k % 3) * 0.4;
        const rad = 0.35 + (k % 4) * 0.35;
        const px = zone.position.x + Math.cos(angle) * rad;
        const pz = zone.position.z + Math.sin(angle) * rad;
        const py = maxH + 0.16 + Math.floor(k / 6) * 0.25;
        list.push({
          key: `soil-${preSpawned}`,
          position: [px, py, pz],
          rotation: [Math.random() * Math.PI, Math.random() * Math.PI, 0],
          scale: [0.9 + Math.random() * 0.3, 0.8 + Math.random() * 0.25, 0.9 + Math.random() * 0.3],
        });
        preSpawned++;
      }
    }

    // Remaining pooled clods parked neatly spaced apart below the world
    for (let i = preSpawned; i < maxParticles; i++) {
      const col = i % 20;
      const row = Math.floor(i / 20);
      list.push({
        key: `soil-${i}`,
        position: [col * 1.1 - 10, -110 - row * 1.5, row * 1.1],
        rotation: [0, 0, 0],
      });
    }

    return { instances: list, initialActiveCount: preSpawned };
  }, [digZones, maxParticles]);

  // Reset pool metadata on mount / quality change
  useEffect(() => {
    const metas: ClodMeta[] = [];
    for (let i = 0; i < maxParticles; i++) {
      metas.push({
        active: i < initialActiveCount,
        spawnedAt: i < initialActiveCount ? 0 : -1,
        inTruckId: null,
      });
    }
    metaRef.current = metas;
    nextRecycleIdxRef.current = initialActiveCount;

    const bodies = bodiesRef.current;
    if (bodies) {
      for (let i = initialActiveCount; i < bodies.length; i++) {
        const b = bodies[i];
        if (b) {
          b.setGravityScale(0, false);
          b.setLinvel({ x: 0, y: 0, z: 0 }, false);
          b.setAngvel({ x: 0, y: 0, z: 0 }, false);
          b.sleep();
        }
      }
    }
  }, [initialActiveCount, maxParticles]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { screen, playStatus } = useGameStore.getState();
    const bodies = bodiesRef.current;
    const metas = metaRef.current;
    if (!bodies || bodies.length === 0 || metas.length === 0) return;

    if (screen !== 'playing' || playStatus !== 'running') return;

    const now = state.clock.elapsedTime;

    // 1. Spawn newly excavated soil clods from queue
    while (digEventsQueue.length > 0) {
      const evt = digEventsQueue.shift()!;
      let chosenIdx = -1;

      // Find inactive pooled clod first
      for (let attempt = 0; attempt < metas.length; attempt++) {
        const idx = (nextRecycleIdxRef.current + attempt) % metas.length;
        if (!metas[idx].active) {
          chosenIdx = idx;
          nextRecycleIdxRef.current = (idx + 1) % metas.length;
          break;
        }
      }

      // If all active, recycle oldest clod that is NOT inside a dump truck or drop zone
      if (chosenIdx === -1) {
        let oldestTime = Infinity;
        for (let i = 0; i < metas.length; i++) {
          if (!metas[i].inTruckId && metas[i].spawnedAt < oldestTime) {
            oldestTime = metas[i].spawnedAt;
            chosenIdx = i;
          }
        }
      }

      if (chosenIdx !== -1 && bodies[chosenIdx]) {
        const b = bodies[chosenIdx];
        metas[chosenIdx].active = true;
        metas[chosenIdx].spawnedAt = now;
        metas[chosenIdx].inTruckId = null;
        b.setGravityScale(1, true);
        b.setTranslation(evt.position, true);
        b.setLinvel(evt.velocity, true);
        b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        b.wakeUp();
      }
    }

    // 2. Bucket scoop stabilization + periodic mission count evaluation
    evalTimerRef.current += dt;
    const shouldEval = evalTimerRef.current >= 0.15;
    if (shouldEval) {
      evalTimerRef.current = 0;
      for (const truck of dumpTrucks) {
        missionRuntime.truckCounts[truck.id] = 0;
      }
      for (const drop of dropZones) {
        missionRuntime.dropZoneCounts[drop.id] = 0;
      }
    }

    const bucketCenter = telemetryRuntime.bucketCenterWorldPos;
    const cupFactor = telemetryRuntime.bucketCupFactor;
    const tipVel = telemetryRuntime.bucketTipVelocity;
    const scoopRadiusSq = getYumboModel(useSettingsStore.getState().selectedModelId).bucketScoopRadiusSq;
    let bucketCount = 0;

    for (let i = 0; i < bodies.length; i++) {
      const meta = metas[i];
      if (!meta || !meta.active) continue;
      const b = bodies[i];
      if (!b) continue;

      const t = b.translation();
      if (t.y < -10) {
        meta.active = false;
        b.setGravityScale(0, false);
        b.sleep();
        continue;
      }

      _clodPos.set(t.x, t.y, t.z);

      // Gentle scoop retention while bucket is cupped upright
      const distSqToBucket = _clodPos.distanceToSquared(bucketCenter);
      if (cupFactor > 0.15 && distSqToBucket < scoopRadiusSq) {
        bucketCount++;
        const v = b.linvel();
        _clodVel.set(v.x, v.y, v.z);
        const blend = Math.min(0.45, dt * 8 * cupFactor);
        _clodVel.lerp(tipVel, blend);
        b.setLinvel(_clodVel, true);
      }

      if (shouldEval) {
        let assignedZone: string | null = null;

        // Check DumpTruck beds
        for (const truck of dumpTrucks) {
          _truckQuat.setFromAxisAngle(_upAxis, truck.rotationY).invert();
          _localPos
            .set(t.x - truck.position.x, t.y - truck.position.y, t.z - truck.position.z)
            .applyQuaternion(_truckQuat);

          // Bed interior bounds (truck faces +Z, bed is at rear z = -1.9 .. +0.75, y = 1.05 .. 2.7)
          if (
            Math.abs(_localPos.x) < 1.1 &&
            _localPos.z > -1.95 &&
            _localPos.z < 0.8 &&
            _localPos.y > 0.95 &&
            _localPos.y < 2.75
          ) {
            missionRuntime.truckCounts[truck.id] =
              (missionRuntime.truckCounts[truck.id] ?? 0) + 1;
            if (meta.inTruckId !== truck.id) {
              audioController.playSoilDrop();
            }
            assignedZone = truck.id;
            break;
          }
        }

        // Check DropZones
        if (!assignedZone) {
          for (const drop of dropZones) {
            const dx = Math.abs(t.x - drop.position.x);
            const dz = Math.abs(t.z - drop.position.z);
            if (
              dx <= drop.size.x * 0.5 &&
              dz <= drop.size.z * 0.5 &&
              t.y >= -0.2 &&
              t.y <= drop.size.y
            ) {
              missionRuntime.dropZoneCounts[drop.id] =
                (missionRuntime.dropZoneCounts[drop.id] ?? 0) + 1;
              if (meta.inTruckId !== drop.id) {
                audioController.playSoilDrop();
              }
              assignedZone = drop.id;
              break;
            }
          }
        }

        meta.inTruckId = assignedZone;
      }
    }

    telemetryRuntime.bucketSoilCount = bucketCount;
  });

  if (maxParticles <= 0) return null;

  return (
    <InstancedRigidBodies
      ref={bodiesRef}
      instances={instances}
      colliders="ball"
      friction={0.92}
      restitution={0.04}
      angularDamping={4.2}
      linearDamping={0.45}
      mass={18}
      collisionGroups={COLLISION_GROUPS.SOIL}
    >
      <instancedMesh args={[undefined, undefined, maxParticles]} castShadow receiveShadow frustumCulled={false}>
        <dodecahedronGeometry args={[0.145, 0]} />
        <meshStandardMaterial color="#6e4a2b" roughness={0.95} metalness={0.02} />
      </instancedMesh>
    </InstancedRigidBodies>
  );
}
