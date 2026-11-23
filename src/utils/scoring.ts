import type { MissionConfig } from '../config/missions';
import type { MissionResult } from '../stores/useGameStore';

export function evaluateMissionResult(
  mission: MissionConfig,
  cleared: boolean,
  elapsedSeconds: number,
  collisionCount: number,
  previousBestScore = 0
): MissionResult {
  let stars: 0 | 1 | 2 | 3 = 0;
  if (cleared) {
    stars = 1;
    if (elapsedSeconds <= mission.targetTimeForStar) stars = (stars + 1) as 0 | 1 | 2 | 3;
    if (collisionCount <= mission.maxCollisionsForStar) stars = (stars + 1) as 0 | 1 | 2 | 3;
  }

  const timeBonus = Math.max(0, Math.floor((mission.timeLimitSeconds - elapsedSeconds) * 10));
  const penalty = collisionCount * 150;
  const score = cleared ? Math.max(100, 1000 + timeBonus - penalty) : 0;
  const isNewBest = cleared && score > previousBestScore;

  return {
    missionId: mission.id,
    cleared,
    stars,
    clearTimeSeconds: Math.round(elapsedSeconds * 10) / 10,
    collisionCount,
    score,
    isNewBest,
  };
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
