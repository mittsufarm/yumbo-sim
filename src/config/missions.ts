export type MissionType =
  | 'tutorial'
  | 'dig_dump'
  | 'truck_load'
  | 'obstacle_clear'
  | 'precision_touch';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface DigZoneConfig {
  id: string;
  position: Vec3;
  size: Vec3;
  moundHeight?: number;
}

export interface DumpTruckConfig {
  id: string;
  position: Vec3;
  rotationY: number;
  capacityParticles: number;
}

export interface DropZoneConfig {
  id: string;
  position: Vec3;
  size: Vec3;
  targetCount: number;
}

export interface ObstacleConfig {
  id: string;
  kind: 'rock' | 'block' | 'log';
  position: Vec3;
  mass: number;
}

export interface ClearanceZoneConfig {
  position: Vec3;
  size: Vec3;
}

export interface PrecisionTargetConfig {
  id: string;
  position: Vec3;
  radius: number;
  holdSeconds: number;
}

export interface SafetyConeConfig {
  id: string;
  position: Vec3;
}

export interface MissionConfig {
  id: string;
  order: number;
  title: string;
  categoryLabel: string;
  description: string;
  objectiveSummary: string;
  type: MissionType;
  timeLimitSeconds: number;
  targetTimeForStar: number;
  maxCollisionsForStar: number;
  targetValue: number;
  yumboSpawn: { position: Vec3; rotationY: number };
  digZones?: DigZoneConfig[];
  dumpTrucks?: DumpTruckConfig[];
  dropZones?: DropZoneConfig[];
  obstacles?: ObstacleConfig[];
  clearanceZone?: ClearanceZoneConfig;
  precisionTargets?: PrecisionTargetConfig[];
  safetyCones?: SafetyConeConfig[];
}

export const MISSIONS: MissionConfig[] = [
  {
    id: 'stage-01',
    order: 1,
    title: '基本操作トレーニング',
    categoryLabel: 'チュートリアル',
    description: '2本レバーの操作感を順番に体験し、最後にターゲットマーカーへバケットを触れよう。',
    objectiveSummary: 'ガイドに沿って5ステップ完了',
    type: 'tutorial',
    timeLimitSeconds: 180,
    targetTimeForStar: 90,
    maxCollisionsForStar: 2,
    targetValue: 5,
    yumboSpawn: { position: { x: 0, y: 0.05, z: 0 }, rotationY: 0 },
    precisionTargets: [
      { id: 'tut-target', position: { x: 0, y: 1.6, z: 5.5 }, radius: 0.65, holdSeconds: 0.6 },
    ],
  },
  {
    id: 'stage-02',
    order: 2,
    title: 'はじめての掘削',
    categoryLabel: '掘削作業',
    description: '目の前の土山を掘削し、右側の仮置きエリア（緑の枠）へ土砂を移動しよう。',
    objectiveSummary: '仮置きエリアへ土砂を18個運ぶ',
    type: 'dig_dump',
    timeLimitSeconds: 180,
    targetTimeForStar: 100,
    maxCollisionsForStar: 2,
    targetValue: 18,
    yumboSpawn: { position: { x: 0, y: 0.05, z: -0.5 }, rotationY: 0 },
    digZones: [
      { id: 'dig-1', position: { x: 0, y: 0, z: 5.3 }, size: { x: 4.5, y: 1, z: 4.5 }, moundHeight: 0.72 },
    ],
    dropZones: [
      { id: 'drop-1', position: { x: -5.2, y: 0, z: 2.2 }, size: { x: 3.6, y: 2.5, z: 3.6 }, targetCount: 18 },
    ],
  },
  {
    id: 'stage-03',
    order: 3,
    title: 'ダンプカー積み込み（初級）',
    categoryLabel: '積載作業',
    description: '掘削した土砂を旋回してダンプカーの荷台へ積み込もう。車体への接触に注意！',
    objectiveSummary: 'ダンプ荷台へ土砂を22個積載',
    type: 'truck_load',
    timeLimitSeconds: 210,
    targetTimeForStar: 120,
    maxCollisionsForStar: 1,
    targetValue: 22,
    yumboSpawn: { position: { x: 0, y: 0.05, z: -0.5 }, rotationY: 0 },
    digZones: [
      { id: 'dig-1', position: { x: 0, y: 0, z: 5.4 }, size: { x: 4.8, y: 1, z: 4.8 }, moundHeight: 0.78 },
    ],
    dumpTrucks: [
      { id: 'truck-1', position: { x: -5.5, y: 0, z: 1.5 }, rotationY: 0.35, capacityParticles: 22 },
    ],
  },
  {
    id: 'stage-04',
    order: 4,
    title: '障害物クリアランス',
    categoryLabel: '障害物撤去',
    description: '作業通路にある岩やブロックを、走行とアーム操作を組み合わせて撤去エリアへ運ぼう。',
    objectiveSummary: '障害物3つを撤去エリアへ移動',
    type: 'obstacle_clear',
    timeLimitSeconds: 210,
    targetTimeForStar: 125,
    maxCollisionsForStar: 2,
    targetValue: 3,
    yumboSpawn: { position: { x: 0, y: 0.05, z: -2.0 }, rotationY: 0 },
    obstacles: [
      { id: 'obs-1', kind: 'block', position: { x: -1.4, y: 0.45, z: 3.8 }, mass: 750 },
      { id: 'obs-2', kind: 'rock', position: { x: 1.6, y: 0.5, z: 4.6 }, mass: 600 },
      { id: 'obs-3', kind: 'log', position: { x: 0.2, y: 0.35, z: 6.0 }, mass: 450 },
    ],
    clearanceZone: {
      position: { x: -6.5, y: 0, z: 4.5 },
      size: { x: 4.6, y: 3.0, z: 4.6 },
    },
    safetyCones: [
      { id: 'cone-1', position: { x: 4.2, y: 0.35, z: 3.0 } },
      { id: 'cone-2', position: { x: 4.2, y: 0.35, z: 6.5 } },
    ],
  },
  {
    id: 'stage-05',
    order: 5,
    title: '精密タッチチャレンジ',
    categoryLabel: '精密操作',
    description: 'パイロンに当てないよう慎重に操作し、3つのターゲットにバケット先端を静止させよう。',
    objectiveSummary: '3箇所のターゲットへ順にタッチ',
    type: 'precision_touch',
    timeLimitSeconds: 180,
    targetTimeForStar: 95,
    maxCollisionsForStar: 1,
    targetValue: 3,
    yumboSpawn: { position: { x: 0, y: 0.05, z: 0 }, rotationY: 0 },
    precisionTargets: [
      { id: 'pt-1', position: { x: 0, y: 2.3, z: 5.6 }, radius: 0.52, holdSeconds: 0.8 },
      { id: 'pt-2', position: { x: -4.8, y: 1.4, z: 3.2 }, radius: 0.48, holdSeconds: 0.8 },
      { id: 'pt-3', position: { x: 4.6, y: 3.1, z: 2.4 }, radius: 0.48, holdSeconds: 0.8 },
    ],
    safetyCones: [
      { id: 'cone-1', position: { x: -2.4, y: 0.35, z: 4.6 } },
      { id: 'cone-2', position: { x: 2.4, y: 0.35, z: 4.2 } },
      { id: 'cone-3', position: { x: -3.2, y: 0.35, z: 1.6 } },
      { id: 'cone-4', position: { x: 3.0, y: 0.35, z: 1.2 } },
    ],
  },
  {
    id: 'stage-06',
    order: 6,
    title: '現場総合ミッション（中級）',
    categoryLabel: '複合ミッション',
    description: '走行モードで掘削ポイントまで前進し、左右のダンプカー2台に土砂を積み込もう！',
    objectiveSummary: '2台のダンプへ合計36個積載',
    type: 'truck_load',
    timeLimitSeconds: 300,
    targetTimeForStar: 180,
    maxCollisionsForStar: 2,
    targetValue: 36,
    yumboSpawn: { position: { x: 0, y: 0.05, z: -5.5 }, rotationY: 0 },
    digZones: [
      { id: 'dig-1', position: { x: 0, y: 0, z: 5.5 }, size: { x: 5.4, y: 1, z: 5.4 }, moundHeight: 0.85 },
    ],
    dumpTrucks: [
      { id: 'truck-1', position: { x: -5.6, y: 0, z: 1.8 }, rotationY: 0.35, capacityParticles: 18 },
      { id: 'truck-2', position: { x: 5.6, y: 0, z: 1.8 }, rotationY: -0.35, capacityParticles: 18 },
    ],
    safetyCones: [
      { id: 'cone-1', position: { x: -2.6, y: 0.35, z: -1.5 } },
      { id: 'cone-2', position: { x: 2.6, y: 0.35, z: -1.5 } },
    ],
  },
];

export const FREEPLAY_CONFIG: MissionConfig = {
  id: 'freeplay',
  order: 0,
  title: 'フリープレイ現場',
  categoryLabel: 'サンドボックス',
  description: '時間制限なしで掘削・走行・ダンプ積載を自由に練習できます。',
  objectiveSummary: '自由に操作・練習しよう',
  type: 'truck_load',
  timeLimitSeconds: 99999,
  targetTimeForStar: 99999,
  maxCollisionsForStar: 999,
  targetValue: 999,
  yumboSpawn: { position: { x: 0, y: 0.05, z: -1.0 }, rotationY: 0 },
  digZones: [
    { id: 'dig-free', position: { x: 0, y: 0, z: 5.2 }, size: { x: 5.6, y: 1, z: 5.6 }, moundHeight: 0.85 },
  ],
  dumpTrucks: [
    { id: 'truck-free', position: { x: -5.8, y: 0, z: 1.8 }, rotationY: 0.35, capacityParticles: 30 },
  ],
  obstacles: [
    { id: 'free-obs-1', kind: 'rock', position: { x: 5.2, y: 0.5, z: 4.5 }, mass: 600 },
    { id: 'free-obs-2', kind: 'block', position: { x: 6.4, y: 0.45, z: 3.0 }, mass: 750 },
  ],
  precisionTargets: [
    { id: 'free-pt-1', position: { x: 4.8, y: 2.4, z: -0.8 }, radius: 0.55, holdSeconds: 0.8 },
  ],
};

export function getMissionById(id: string | null): MissionConfig {
  if (!id || id === 'freeplay') return FREEPLAY_CONFIG;
  return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0];
}
