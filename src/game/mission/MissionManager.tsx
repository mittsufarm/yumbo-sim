import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getMissionById } from '../../config/missions';
import { audioController } from '../../audio/AudioController';
import { inputManager } from '../../input/InputManager';
import { missionRuntime, telemetryRuntime } from '../../stores/runtimeRefs';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { evaluateMissionResult } from '../../utils/scoring';
import { ConstructionSite } from '../environment/ConstructionSite';
import { DumpTruck } from '../environment/DumpTruck';
import { Obstacles } from '../environment/Obstacles';
import { PrecisionTargets } from '../environment/PrecisionTargets';
import { SoilSystem } from '../environment/SoilSystem';
import { Terrain } from '../environment/Terrain';
import { YumboRig } from '../yumbo/YumboRig';

export function MissionManager() {
  const currentMissionId = useGameStore((s) => s.currentMissionId);
  const screen = useGameStore((s) => s.screen);
  const selectedModelId = useSettingsStore((s) => s.selectedModelId);
  const mission = useMemo(() => getMissionById(currentMissionId), [currentMissionId]);

  // Preserve current undercarriage world pose when switching models mid-mission
  const rigSpawn = useMemo(() => {
    if (screen === 'playing') {
      const p = telemetryRuntime.undercarriagePos;
      const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(
        telemetryRuntime.undercarriageQuat
      );
      const rotY = Math.atan2(forward.x, forward.z);
      return {
        position: { x: p.x, y: Math.max(0.05, p.y), z: p.z },
        rotationY: Number.isFinite(rotY) ? rotY : mission.yumboSpawn.rotationY,
      };
    }
    return mission.yumboSpawn;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedModelId, mission]);

  const elapsedRef = useRef(0);
  const hudSyncTimerRef = useRef(0);
  const finishedRef = useRef(false);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // Update Input & Audio smoothly every frame
    inputManager.update(dt);
    audioController.update(dt);

    const game = useGameStore.getState();
    if (screen !== 'playing' || game.playStatus !== 'running' || finishedRef.current) {
      return;
    }

    elapsedRef.current += dt;
    hudSyncTimerRef.current += dt;

    // Evaluate mission-specific currentValue
    let currentValue = 0;

    if (mission.type === 'tutorial') {
      const m = missionRuntime.tutorialMoved;
      let step = 0;
      if (m.swing) step = 1;
      if (m.swing && m.boom) step = 2;
      if (m.swing && m.boom && m.arm) step = 3;
      if (m.swing && m.boom && m.arm && m.bucket) step = 4;
      if (step >= 4 && missionRuntime.completedTargetIds.size >= 1) step = 5;

      if (step !== game.tutorialStepIndex) {
        game.setTutorialStepIndex(step);
        if (step > 0 && step < 5) {
          audioController.playTargetComplete();
        }
      }
      currentValue = step;
    } else if (mission.type === 'dig_dump') {
      for (const dz of mission.dropZones ?? []) {
        currentValue += missionRuntime.dropZoneCounts[dz.id] ?? 0;
      }
    } else if (mission.type === 'truck_load') {
      for (const truck of mission.dumpTrucks ?? []) {
        const count = missionRuntime.truckCounts[truck.id] ?? 0;
        currentValue += Math.min(truck.capacityParticles, count);
      }
    } else if (mission.type === 'obstacle_clear') {
      currentValue = missionRuntime.clearedObstacleIds.size;
    } else if (mission.type === 'precision_touch') {
      currentValue = missionRuntime.completedTargetIds.size;
    }

    const isFreeplay = mission.id === 'freeplay';
    const clampedVal = Math.min(mission.targetValue, currentValue);
    const pct = isFreeplay
      ? 0
      : Math.min(100, Math.round((clampedVal / Math.max(1, mission.targetValue)) * 100));

    // Throttled React HUD sync (~5Hz)
    if (hudSyncTimerRef.current >= 0.18) {
      hudSyncTimerRef.current = 0;
      game.updateProgress({
        currentValue: clampedVal,
        targetValue: mission.targetValue,
        percentage: pct,
        elapsedSeconds: elapsedRef.current,
      });
    }

    if (isFreeplay) return;

    // Check Clear Condition
    if (currentValue >= mission.targetValue) {
      finishedRef.current = true;
      const settings = useSettingsStore.getState();
      const prevScore = settings.records[mission.id]?.bestScore ?? 0;
      const result = evaluateMissionResult(
        mission,
        true,
        elapsedRef.current,
        game.progress.collisionCount,
        prevScore
      );
      settings.saveStageRecord(mission.id, result);
      audioController.playMissionClear();
      game.updateProgress({
        currentValue: mission.targetValue,
        percentage: 100,
        elapsedSeconds: elapsedRef.current,
      });
      game.completeMission(result);
      return;
    }

    // Check Timeout Condition
    if (elapsedRef.current >= mission.timeLimitSeconds) {
      finishedRef.current = true;
      audioController.playMissionFail();
      game.updateProgress({ elapsedSeconds: mission.timeLimitSeconds });
      game.failMission('timeout');
    }
  });

  return (
    <group>
      <ConstructionSite dropZones={mission.dropZones} />

      <YumboRig
        key={selectedModelId}
        spawnPosition={rigSpawn.position}
        spawnRotationY={rigSpawn.rotationY}
      />

      <Terrain digZones={mission.digZones} />

      <SoilSystem
        digZones={mission.digZones}
        dumpTrucks={mission.dumpTrucks}
        dropZones={mission.dropZones}
      />

      {(mission.dumpTrucks ?? []).map((truck) => (
        <DumpTruck key={truck.id} config={truck} />
      ))}

      <Obstacles
        obstacles={mission.obstacles}
        clearanceZone={mission.clearanceZone}
        safetyCones={mission.safetyCones}
      />

      <PrecisionTargets
        targets={mission.precisionTargets}
        isTutorial={mission.type === 'tutorial'}
      />
    </group>
  );
}
