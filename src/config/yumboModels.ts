import type { JointSpec } from './yumboSpecs';

export type YumboModelId =
  | 'pc01e2'
  | 'pc05e1'
  | 'pc10mr2'
  | 'pc20mr5'
  | 'pc55mr5'
  | 'pc78uu10'
  | 'pc200_11'
  | 'pc350lc11'
  | 'pc700_11'
  | 'pc2000_11r';

export const DEFAULT_YUMBO_MODEL_ID: YumboModelId = 'pc01e2';

export interface YumboSeatConfig {
  seatPos: readonly [number, number, number];
  leftFootPos: readonly [number, number, number];
  rightFootPos: readonly [number, number, number];
  baseTorsoPitch: number;
  kneeSpread: number;
}

export interface YumboPivots {
  UPPER_BODY_PIVOT: readonly [number, number, number];
  BOOM_PIVOT: readonly [number, number, number];
  ARM_PIVOT: readonly [number, number, number];
  BUCKET_PIVOT: readonly [number, number, number];
  BUCKET_TIP_LOCAL: readonly [number, number, number];
  BUCKET_CENTER_LOCAL: readonly [number, number, number];
  CABIN_EYE_LOCAL: readonly [number, number, number];
}

export interface YumboJointsConfig {
  swing: { init: number; maxSpeed: number; damping: number };
  boom: JointSpec;
  arm: JointSpec;
  bucket: JointSpec;
}

export interface YumboDriveConfig {
  maxLinearSpeed: number;
  maxYawRate: number;
  trackWidth: number;
  trackTexScrollScale: number;
  boomDownMultiplier: number;
  boomUpMultiplier: number;
  multiAxisFlowFactor: number;
}

export interface YumboCameraConfig {
  tpsOffset: [number, number, number];
  tpsTarget: [number, number, number];
  bucketOffset: [number, number, number];
  fpsLook: [number, number, number];
  titleOrbitRadius: number;
  titleOrbitHeight: number;
  titleTargetOffset: [number, number, number];
}

export interface YumboModelDefinition {
  id: YumboModelId;
  name: string;
  shortName: string;
  manufacturer: string;
  category: string;
  powerSource: 'electric' | 'diesel';
  trackTextureType: 'rubber' | 'steel';
  badgeLabel: string;
  description: string;
  specs: {
    weight: string;
    width: string;
    power: string;
    bucket: string;
  };
  accentColor: string;
  mass: number;
  projectionRingRadius: number;
  bucketScoopRadiusSq: number;
  viewerScale: number;
  viewerSeatCam: {
    pos: [number, number, number];
    target: [number, number, number];
  };
  seat: YumboSeatConfig;
  pivots: YumboPivots;
  joints: YumboJointsConfig;
  drive: YumboDriveConfig;
  camera: YumboCameraConfig;
}

export const YUMBO_MODELS: Record<YumboModelId, YumboModelDefinition> = {
  pc01e2: {
    id: 'pc01e2',
    name: 'コマツ PC01E-2',
    shortName: 'PC01E-2',
    manufacturer: 'KOMATSU',
    category: '電動マイクロショベル',
    powerSource: 'electric',
    trackTextureType: 'rubber',
    badgeLabel: 'EV電動',
    description:
      'Hondaと共同開発の着脱式バッテリー搭載・超小型電動マイクロショベル。ミッドシップ構造のスリムボディと静粛な電動駆動を再現。',
    specs: {
      weight: '330 kg',
      width: '580 mm',
      power: '2.1 kW (電動)',
      bucket: '0.006 m³',
    },
    accentColor: '#0095d9',
    mass: 1200,
    projectionRingRadius: 0.16,
    bucketScoopRadiusSq: 0.18,
    viewerScale: 0.55,
    viewerSeatCam: {
      pos: [0, 1.52, -0.68],
      target: [0, 0.88, 0.45],
    },
    seat: {
      seatPos: [0, 0.405, -0.17],
      leftFootPos: [0.225, 0.068, 0.16],
      rightFootPos: [-0.225, 0.068, 0.16],
      baseTorsoPitch: 0.08,
      kneeSpread: 0.42,
    },
    pivots: {
      UPPER_BODY_PIVOT: [0, 0.27, 0] as const,
      BOOM_PIVOT: [0, 0.20, 0.42] as const,
      ARM_PIVOT: [0, 0.22, 1.16] as const,
      BUCKET_PIVOT: [0, -0.66, 0] as const,
      BUCKET_TIP_LOCAL: [0, -0.28, -0.21] as const,
      BUCKET_CENTER_LOCAL: [0, -0.16, -0.02] as const,
      CABIN_EYE_LOCAL: [0, 1.16, -0.16] as const,
    },
    joints: {
      swing: {
        init: 0,
        maxSpeed: 1.15,
        damping: 6.5,
      },
      boom: {
        min: -0.92,
        max: 0.54,
        init: -0.45,
        maxSpeed: 0.76,
        damping: 7.5,
      },
      arm: {
        min: -1.08,
        max: 1.15,
        init: 0.24,
        maxSpeed: 0.94,
        damping: 8.0,
      },
      bucket: {
        min: -1.35,
        max: 1.45,
        init: 0.32,
        maxSpeed: 1.42,
        damping: 10.5,
      },
    },
    drive: {
      maxLinearSpeed: 1.65,
      maxYawRate: 1.45,
      trackWidth: 0.58,
      trackTexScrollScale: 1.35,
      boomDownMultiplier: 1.12,
      boomUpMultiplier: 0.94,
      multiAxisFlowFactor: 0.88,
    },
    camera: {
      tpsOffset: [-1.45, 2.15, -2.75],
      tpsTarget: [0, 0.55, 1.05],
      bucketOffset: [-1.85, 1.75, -0.75],
      fpsLook: [0, 0.72, 2.0],
      titleOrbitRadius: 3.4,
      titleOrbitHeight: 1.55,
      titleTargetOffset: [0, 0.65, 0.35],
    },
  },
  pc05e1: {
    id: 'pc05e1',
    name: 'コマツ PC05E-1',
    shortName: 'PC05E-1',
    manufacturer: 'KOMATSU',
    category: '電動マイクロショベル',
    powerSource: 'electric',
    trackTextureType: 'rubber',
    badgeLabel: 'EV電動',
    description:
      '着脱式バッテリー「Honda Mobile Power Pack e:」を2個搭載した520kgクラス電動マイクロショベル。標準油圧取り出し口と広い足元フロアを再現。',
    specs: {
      weight: '520 kg',
      width: '690 mm',
      power: '3.3 kW (電動)',
      bucket: '0.011 m³',
    },
    accentColor: '#0095d9',
    mass: 1500,
    projectionRingRadius: 0.19,
    bucketScoopRadiusSq: 0.21,
    viewerScale: 0.64,
    viewerSeatCam: {
      pos: [0, 1.62, -0.74],
      target: [0, 0.96, 0.55],
    },
    seat: {
      seatPos: [0, 0.485, -0.16],
      leftFootPos: [0.20, 0.095, 0.30],
      rightFootPos: [-0.20, 0.095, 0.30],
      baseTorsoPitch: -0.02,
      kneeSpread: 0.22,
    },
    pivots: {
      UPPER_BODY_PIVOT: [0, 0.30, 0] as const,
      BOOM_PIVOT: [0, 0.24, 0.50] as const,
      ARM_PIVOT: [0, 0.26, 1.38] as const,
      BUCKET_PIVOT: [0, -0.78, 0] as const,
      BUCKET_TIP_LOCAL: [0, -0.34, -0.25] as const,
      BUCKET_CENTER_LOCAL: [0, -0.19, -0.025] as const,
      CABIN_EYE_LOCAL: [0, 1.24, -0.15] as const,
    },
    joints: {
      swing: {
        init: 0,
        maxSpeed: 1.08,
        damping: 6.2,
      },
      boom: {
        min: -0.90,
        max: 0.54,
        init: -0.42,
        maxSpeed: 0.72,
        damping: 7.2,
      },
      arm: {
        min: -1.06,
        max: 1.15,
        init: 0.24,
        maxSpeed: 0.90,
        damping: 7.8,
      },
      bucket: {
        min: -1.35,
        max: 1.45,
        init: 0.34,
        maxSpeed: 1.38,
        damping: 10.2,
      },
    },
    drive: {
      maxLinearSpeed: 1.75,
      maxYawRate: 1.38,
      trackWidth: 0.69,
      trackTexScrollScale: 1.18,
      boomDownMultiplier: 1.13,
      boomUpMultiplier: 0.93,
      multiAxisFlowFactor: 0.87,
    },
    camera: {
      tpsOffset: [-1.65, 2.45, -3.15],
      tpsTarget: [0, 0.62, 1.25],
      bucketOffset: [-2.10, 1.95, -0.85],
      fpsLook: [0, 0.80, 2.3],
      titleOrbitRadius: 3.9,
      titleOrbitHeight: 1.75,
      titleTargetOffset: [0, 0.72, 0.45],
    },
  },
  pc10mr2: {
    id: 'pc10mr2',
    name: 'コマツ PC10MR-2',
    shortName: 'PC10MR-2',
    manufacturer: 'KOMATSU',
    category: '後方超小旋回ミニショベル',
    powerSource: 'diesel',
    trackTextureType: 'rubber',
    badgeLabel: 'ディーゼル',
    description:
      '後端旋回半径510mmの後方超小旋回1tクラスミニショベル。2本柱ROPSキャノピー、可変ゲージ足回り、3本爪バケットとディーゼル駆動を再現。',
    specs: {
      weight: '1,030 kg',
      width: '850-1,000 mm',
      power: '6.8 kW (ディーゼル)',
      bucket: '0.017 m³',
    },
    accentColor: '#f2b705',
    mass: 2600,
    projectionRingRadius: 0.22,
    bucketScoopRadiusSq: 0.24,
    viewerScale: 0.78,
    viewerSeatCam: {
      pos: [0, 1.76, -0.78],
      target: [0, 1.06, 0.70],
    },
    seat: {
      seatPos: [0, 0.515, -0.10],
      leftFootPos: [0.22, 0.115, 0.34],
      rightFootPos: [-0.22, 0.115, 0.34],
      baseTorsoPitch: -0.02,
      kneeSpread: 0.22,
    },
    pivots: {
      UPPER_BODY_PIVOT: [0, 0.36, 0] as const,
      BOOM_PIVOT: [0, 0.26, 0.52] as const,
      ARM_PIVOT: [0, 0.30, 1.72] as const,
      BUCKET_PIVOT: [0, -1.00, 0] as const,
      BUCKET_TIP_LOCAL: [0, -0.39, -0.28] as const,
      BUCKET_CENTER_LOCAL: [0, -0.21, -0.025] as const,
      CABIN_EYE_LOCAL: [0, 1.32, -0.10] as const,
    },
    joints: {
      swing: {
        init: 0,
        maxSpeed: 1.00,
        damping: 5.8,
      },
      boom: {
        min: -0.88,
        max: 0.55,
        init: -0.40,
        maxSpeed: 0.68,
        damping: 7.0,
      },
      arm: {
        min: -1.06,
        max: 1.15,
        init: 0.24,
        maxSpeed: 0.86,
        damping: 7.5,
      },
      bucket: {
        min: -1.35,
        max: 1.45,
        init: 0.34,
        maxSpeed: 1.32,
        damping: 10.0,
      },
    },
    drive: {
      maxLinearSpeed: 1.95,
      maxYawRate: 1.30,
      trackWidth: 1.00,
      trackTexScrollScale: 0.98,
      boomDownMultiplier: 1.15,
      boomUpMultiplier: 0.91,
      multiAxisFlowFactor: 0.85,
    },
    camera: {
      tpsOffset: [-2.05, 3.05, -4.15],
      tpsTarget: [0, 0.72, 1.65],
      bucketOffset: [-2.65, 2.35, -1.05],
      fpsLook: [0, 0.96, 3.1],
      titleOrbitRadius: 4.9,
      titleOrbitHeight: 2.15,
      titleTargetOffset: [0, 0.85, 0.65],
    },
  },
  pc20mr5: {
    id: 'pc20mr5',
    name: 'コマツ PC20MR-5',
    shortName: 'PC20MR-5',
    manufacturer: 'KOMATSU',
    category: '2t後方超小旋回ミニショベル',
    powerSource: 'diesel',
    trackTextureType: 'rubber',
    badgeLabel: 'ディーゼル',
    description:
      '2tトラック積載可能な後方超小旋回ミニショベル。2本柱ROPS/OPGキャノピー、左側移設スイングシリンダー、ブーム下側作業灯を再現。',
    specs: {
      weight: '1,950 kg',
      width: '1,450 mm',
      power: '15.4 kW (ディーゼル)',
      bucket: '0.055 m³',
    },
    accentColor: '#f2b705',
    mass: 3800,
    projectionRingRadius: 0.26,
    bucketScoopRadiusSq: 0.27,
    viewerScale: 0.94,
    viewerSeatCam: {
      pos: [0, 1.98, -0.86],
      target: [0, 1.22, 0.85],
    },
    seat: {
      seatPos: [0, 0.555, -0.10],
      leftFootPos: [0.24, 0.145, 0.36],
      rightFootPos: [-0.24, 0.145, 0.36],
      baseTorsoPitch: -0.02,
      kneeSpread: 0.23,
    },
    pivots: {
      UPPER_BODY_PIVOT: [0, 0.48, 0] as const,
      BOOM_PIVOT: [0, 0.32, 0.68] as const,
      ARM_PIVOT: [0, 0.38, 2.26] as const,
      BUCKET_PIVOT: [0, -1.32, 0] as const,
      BUCKET_TIP_LOCAL: [0, -0.46, -0.34] as const,
      BUCKET_CENTER_LOCAL: [0, -0.25, -0.03] as const,
      CABIN_EYE_LOCAL: [0, 1.38, -0.10] as const,
    },
    joints: {
      swing: {
        init: 0,
        maxSpeed: 0.98,
        damping: 5.6,
      },
      boom: {
        min: -0.88,
        max: 0.56,
        init: -0.38,
        maxSpeed: 0.67,
        damping: 6.9,
      },
      arm: {
        min: -1.06,
        max: 1.15,
        init: 0.25,
        maxSpeed: 0.85,
        damping: 7.4,
      },
      bucket: {
        min: -1.35,
        max: 1.45,
        init: 0.35,
        maxSpeed: 1.30,
        damping: 9.8,
      },
    },
    drive: {
      maxLinearSpeed: 2.10,
      maxYawRate: 1.24,
      trackWidth: 1.45,
      trackTexScrollScale: 0.78,
      boomDownMultiplier: 1.15,
      boomUpMultiplier: 0.90,
      multiAxisFlowFactor: 0.85,
    },
    camera: {
      tpsOffset: [-2.35, 3.65, -4.95],
      tpsTarget: [0, 0.82, 2.10],
      bucketOffset: [-3.15, 2.85, -1.25],
      fpsLook: [0, 1.10, 3.7],
      titleOrbitRadius: 5.8,
      titleOrbitHeight: 2.55,
      titleTargetOffset: [0, 0.98, 0.85],
    },
  },
  pc55mr5: {
    id: 'pc55mr5',
    name: 'コマツ PC55MR-5',
    shortName: 'PC55MR-5',
    manufacturer: 'KOMATSU',
    category: '5t後方超小旋回ミニショベル',
    powerSource: 'diesel',
    trackTextureType: 'rubber',
    badgeLabel: 'ディーゼル',
    description:
      '広いガラス面積の新型ROPSキャブを備えた5tクラス後方超小旋回ショベル。上向き排気管、3.5インチカラー液晶モニタ、縦ピン式4本爪バケットを再現。',
    specs: {
      weight: '5,030 kg',
      width: '1,960 mm',
      power: '28.3 kW (ディーゼル)',
      bucket: '0.15 m³',
    },
    accentColor: '#f2b705',
    mass: 6200,
    projectionRingRadius: 0.33,
    bucketScoopRadiusSq: 0.32,
    viewerScale: 1.22,
    viewerSeatCam: {
      pos: [0.48, 2.22, -0.20],
      target: [0.22, 1.55, 1.75],
    },
    seat: {
      seatPos: [0.48, 0.715, -0.12],
      leftFootPos: [0.70, 0.305, 0.34],
      rightFootPos: [0.26, 0.305, 0.34],
      baseTorsoPitch: -0.02,
      kneeSpread: 0.22,
    },
    pivots: {
      UPPER_BODY_PIVOT: [0, 0.62, 0] as const,
      BOOM_PIVOT: [-0.14, 0.40, 0.90] as const,
      ARM_PIVOT: [0, 0.50, 3.24] as const,
      BUCKET_PIVOT: [0, -1.86, 0] as const,
      BUCKET_TIP_LOCAL: [0, -0.64, -0.46] as const,
      BUCKET_CENTER_LOCAL: [0, -0.36, -0.04] as const,
      CABIN_EYE_LOCAL: [0.48, 1.50, -0.06] as const,
    },
    joints: {
      swing: {
        init: 0,
        maxSpeed: 0.94,
        damping: 5.4,
      },
      boom: {
        min: -0.88,
        max: 0.58,
        init: -0.37,
        maxSpeed: 0.65,
        damping: 6.8,
      },
      arm: {
        min: -1.06,
        max: 1.15,
        init: 0.25,
        maxSpeed: 0.83,
        damping: 7.2,
      },
      bucket: {
        min: -1.35,
        max: 1.45,
        init: 0.35,
        maxSpeed: 1.28,
        damping: 9.6,
      },
    },
    drive: {
      maxLinearSpeed: 2.30,
      maxYawRate: 1.16,
      trackWidth: 1.96,
      trackTexScrollScale: 0.60,
      boomDownMultiplier: 1.16,
      boomUpMultiplier: 0.89,
      multiAxisFlowFactor: 0.85,
    },
    camera: {
      tpsOffset: [-2.85, 4.55, -6.35],
      tpsTarget: [0, 0.95, 2.75],
      bucketOffset: [-3.85, 3.45, -1.50],
      fpsLook: [0.24, 1.25, 4.5],
      titleOrbitRadius: 7.4,
      titleOrbitHeight: 3.10,
      titleTargetOffset: [0, 1.05, 1.15],
    },
  },
  pc78uu10: {
    id: 'pc78uu10',
    name: 'コマツ PC78UU-10',
    shortName: 'PC78UU-10',
    manufacturer: 'KOMATSU',
    category: '8t後方超小旋回オフセット機',
    powerSource: 'diesel',
    trackTextureType: 'steel',
    badgeLabel: 'ディーゼル',
    description:
      '左右1,050mmのオフセットブームとスライドドア式大型ROPSキャブを備えた都市土木向け後方超小旋回機。7インチLCDモニタと排土板を再現。',
    specs: {
      weight: '7,940 kg',
      width: '2,330 mm',
      power: '48.8 kW (ディーゼル)',
      bucket: '0.28 m³',
    },
    accentColor: '#f2b705',
    mass: 7600,
    projectionRingRadius: 0.37,
    bucketScoopRadiusSq: 0.35,
    viewerScale: 1.34,
    viewerSeatCam: {
      pos: [0.58, 2.34, -0.20],
      target: [0.24, 1.66, 1.95],
    },
    seat: {
      seatPos: [0.58, 0.715, -0.12],
      leftFootPos: [0.80, 0.305, 0.34],
      rightFootPos: [0.36, 0.305, 0.34],
      baseTorsoPitch: -0.02,
      kneeSpread: 0.22,
    },
    pivots: {
      UPPER_BODY_PIVOT: [0, 0.72, 0] as const,
      BOOM_PIVOT: [-0.18, 0.44, 0.96] as const,
      ARM_PIVOT: [0, 0.48, 3.44] as const,
      BUCKET_PIVOT: [0, -1.96, 0] as const,
      BUCKET_TIP_LOCAL: [0, -0.70, -0.52] as const,
      BUCKET_CENTER_LOCAL: [0, -0.40, -0.05] as const,
      CABIN_EYE_LOCAL: [0.58, 1.50, -0.06] as const,
    },
    joints: {
      swing: {
        init: 0,
        maxSpeed: 0.92,
        damping: 5.3,
      },
      boom: {
        min: -0.87,
        max: 0.58,
        init: -0.37,
        maxSpeed: 0.64,
        damping: 6.7,
      },
      arm: {
        min: -1.06,
        max: 1.15,
        init: 0.25,
        maxSpeed: 0.82,
        damping: 7.2,
      },
      bucket: {
        min: -1.35,
        max: 1.45,
        init: 0.35,
        maxSpeed: 1.26,
        damping: 9.5,
      },
    },
    drive: {
      maxLinearSpeed: 2.36,
      maxYawRate: 1.12,
      trackWidth: 2.33,
      trackTexScrollScale: 0.54,
      boomDownMultiplier: 1.16,
      boomUpMultiplier: 0.89,
      multiAxisFlowFactor: 0.85,
    },
    camera: {
      tpsOffset: [-3.10, 4.95, -6.95],
      tpsTarget: [0, 1.02, 2.95],
      bucketOffset: [-4.15, 3.75, -1.60],
      fpsLook: [0.26, 1.32, 4.8],
      titleOrbitRadius: 8.1,
      titleOrbitHeight: 3.35,
      titleTargetOffset: [0, 1.12, 1.25],
    },
  },
  pc200_11: {
    id: 'pc200_11',
    name: 'コマツ PC200-11',
    shortName: 'PC200-11',
    manufacturer: 'KOMATSU',
    category: '20t標準油圧ショベル',
    powerSource: 'diesel',
    trackTextureType: 'steel',
    badgeLabel: 'ディーゼル',
    description:
      '日本を代表する20tクラス主力油圧ショベル。2本ブームシリンダー、鉄履帯、上部安全手すり、KomVisionカメラ、5本爪大型バケットを再現。',
    specs: {
      weight: '19,800 kg',
      width: '2,805 mm',
      power: '123 kW (ディーゼル)',
      bucket: '0.80 m³',
    },
    accentColor: '#f2b705',
    mass: 14000,
    projectionRingRadius: 0.56,
    bucketScoopRadiusSq: 0.52,
    viewerScale: 2.05,
    viewerSeatCam: {
      pos: [0.80, 2.70, 0.08],
      target: [0.36, 1.98, 2.65],
    },
    seat: {
      seatPos: [0.80, 0.715, 0.12],
      leftFootPos: [1.02, 0.305, 0.58],
      rightFootPos: [0.58, 0.305, 0.58],
      baseTorsoPitch: -0.02,
      kneeSpread: 0.22,
    },
    pivots: {
      UPPER_BODY_PIVOT: [0, 1.05, 0] as const,
      BOOM_PIVOT: [-0.14, 0.68, 0.85] as const,
      ARM_PIVOT: [0, 0.56, 5.64] as const,
      BUCKET_PIVOT: [0, -2.92, 0] as const,
      BUCKET_TIP_LOCAL: [0, -1.06, -0.82] as const,
      BUCKET_CENTER_LOCAL: [0, -0.62, -0.07] as const,
      CABIN_EYE_LOCAL: [0.80, 1.50, 0.18] as const,
    },
    joints: {
      swing: {
        init: 0,
        maxSpeed: 0.88,
        damping: 5.0,
      },
      boom: {
        min: -0.86,
        max: 0.60,
        init: -0.40,
        maxSpeed: 0.62,
        damping: 6.5,
      },
      arm: {
        min: -1.06,
        max: 1.15,
        init: 0.28,
        maxSpeed: 0.80,
        damping: 7.0,
      },
      bucket: {
        min: -1.35,
        max: 1.45,
        init: 0.35,
        maxSpeed: 1.22,
        damping: 9.2,
      },
    },
    drive: {
      maxLinearSpeed: 2.55,
      maxYawRate: 0.98,
      trackWidth: 2.805,
      trackTexScrollScale: 0.42,
      boomDownMultiplier: 1.18,
      boomUpMultiplier: 0.88,
      multiAxisFlowFactor: 0.84,
    },
    camera: {
      tpsOffset: [-4.2, 6.8, -9.8],
      tpsTarget: [0, 1.35, 4.4],
      bucketOffset: [-5.6, 5.2, -2.2],
      fpsLook: [0.36, 1.55, 6.5],
      titleOrbitRadius: 11.8,
      titleOrbitHeight: 4.6,
      titleTargetOffset: [0, 1.45, 1.65],
    },
  },
  pc350lc11: {
    id: 'pc350lc11',
    name: 'コマツ PC350LC-11',
    shortName: 'PC350LC-11',
    manufacturer: 'KOMATSU',
    category: '35t級大型油圧ショベル',
    powerSource: 'diesel',
    trackTextureType: 'steel',
    badgeLabel: 'ディーゼル',
    description:
      '35tクラスLC（ロングクローラ）大型油圧ショベル。重掘削対応強化ブーム＆2本シリンダー、上下2段安全手すり、KomVisionカメラ、1.4m³重掘削バケットを再現。',
    specs: {
      weight: '34,600 kg',
      width: '3,190 mm',
      power: '192 kW (ディーゼル)',
      bucket: '1.40 m³',
    },
    accentColor: '#f2b705',
    mass: 20000,
    projectionRingRadius: 0.68,
    bucketScoopRadiusSq: 0.66,
    viewerScale: 2.40,
    viewerSeatCam: {
      pos: [0.92, 2.94, 0.16],
      target: [0.42, 2.18, 3.0],
    },
    seat: {
      seatPos: [0.92, 0.795, 0.20],
      leftFootPos: [1.14, 0.385, 0.66],
      rightFootPos: [0.70, 0.385, 0.66],
      baseTorsoPitch: -0.02,
      kneeSpread: 0.22,
    },
    pivots: {
      UPPER_BODY_PIVOT: [0, 1.20, 0] as const,
      BOOM_PIVOT: [-0.14, 0.76, 0.92] as const,
      ARM_PIVOT: [0, 0.62, 6.45] as const,
      BUCKET_PIVOT: [0, -3.18, 0] as const,
      BUCKET_TIP_LOCAL: [0, -1.24, -0.94] as const,
      BUCKET_CENTER_LOCAL: [0, -0.72, -0.08] as const,
      CABIN_EYE_LOCAL: [0.92, 1.58, 0.26] as const,
    },
    joints: {
      swing: {
        init: 0,
        maxSpeed: 0.80,
        damping: 4.8,
      },
      boom: {
        min: -0.86,
        max: 0.60,
        init: -0.40,
        maxSpeed: 0.56,
        damping: 6.2,
      },
      arm: {
        min: -1.06,
        max: 1.15,
        init: 0.28,
        maxSpeed: 0.74,
        damping: 6.8,
      },
      bucket: {
        min: -1.35,
        max: 1.45,
        init: 0.34,
        maxSpeed: 1.14,
        damping: 8.8,
      },
    },
    drive: {
      maxLinearSpeed: 2.38,
      maxYawRate: 0.92,
      trackWidth: 3.19,
      trackTexScrollScale: 0.36,
      boomDownMultiplier: 1.20,
      boomUpMultiplier: 0.86,
      multiAxisFlowFactor: 0.83,
    },
    camera: {
      tpsOffset: [-4.8, 7.8, -11.2],
      tpsTarget: [0, 1.55, 5.0],
      bucketOffset: [-6.4, 5.8, -2.5],
      fpsLook: [0.42, 1.75, 7.2],
      titleOrbitRadius: 13.8,
      titleOrbitHeight: 5.4,
      titleTargetOffset: [0, 1.65, 1.85],
    },
  },
  pc700_11: {
    id: 'pc700_11',
    name: 'コマツ PC700-11',
    shortName: 'PC700-11',
    manufacturer: 'KOMATSU',
    category: '70t級採石・鉱山ショベル',
    powerSource: 'diesel',
    trackTextureType: 'steel',
    badgeLabel: 'ディーゼル',
    description:
      '70tクラス採石・鉱山向け超大型油圧ショベル。両側サイドキャットウォーク＆手すり、右昇降ラダー、OPGキャブガード、大型カウンターウェイト、3.1m³ KMAX岩盤バケットを再現。',
    specs: {
      weight: '66,900 kg',
      width: '4,250 mm',
      power: '325 kW (ディーゼル)',
      bucket: '3.10 m³',
    },
    accentColor: '#f2b705',
    mass: 32000,
    projectionRingRadius: 0.86,
    bucketScoopRadiusSq: 0.90,
    viewerScale: 2.85,
    viewerSeatCam: {
      pos: [1.12, 3.30, 0.32],
      target: [0.54, 2.50, 3.6],
    },
    seat: {
      seatPos: [1.12, 0.815, 0.38],
      leftFootPos: [1.34, 0.405, 0.84],
      rightFootPos: [0.90, 0.405, 0.84],
      baseTorsoPitch: -0.02,
      kneeSpread: 0.22,
    },
    pivots: {
      UPPER_BODY_PIVOT: [0, 1.54, 0] as const,
      BOOM_PIVOT: [-0.14, 0.88, 1.08] as const,
      ARM_PIVOT: [0, 0.72, 7.65] as const,
      BUCKET_PIVOT: [0, -3.55, 0] as const,
      BUCKET_TIP_LOCAL: [0, -1.48, -1.14] as const,
      BUCKET_CENTER_LOCAL: [0, -0.86, -0.10] as const,
      CABIN_EYE_LOCAL: [1.12, 1.60, 0.44] as const,
    },
    joints: {
      swing: {
        init: 0,
        maxSpeed: 0.68,
        damping: 4.5,
      },
      boom: {
        min: -0.85,
        max: 0.60,
        init: -0.38,
        maxSpeed: 0.48,
        damping: 5.8,
      },
      arm: {
        min: -1.06,
        max: 1.15,
        init: 0.28,
        maxSpeed: 0.65,
        damping: 6.4,
      },
      bucket: {
        min: -1.35,
        max: 1.45,
        init: 0.32,
        maxSpeed: 1.02,
        damping: 8.4,
      },
    },
    drive: {
      maxLinearSpeed: 2.05,
      maxYawRate: 0.78,
      trackWidth: 4.25,
      trackTexScrollScale: 0.28,
      boomDownMultiplier: 1.22,
      boomUpMultiplier: 0.84,
      multiAxisFlowFactor: 0.82,
    },
    camera: {
      tpsOffset: [-5.8, 9.4, -13.4],
      tpsTarget: [0, 1.90, 5.9],
      bucketOffset: [-7.6, 6.8, -3.0],
      fpsLook: [0.54, 2.10, 8.6],
      titleOrbitRadius: 16.5,
      titleOrbitHeight: 6.5,
      titleTargetOffset: [0, 2.00, 2.20],
    },
  },
  pc2000_11r: {
    id: 'pc2000_11r',
    name: 'コマツ PC2000-11R',
    shortName: 'PC2000-11R',
    manufacturer: 'KOMATSU',
    category: '200t級超大型鉱山ショベル',
    powerSource: 'diesel',
    trackTextureType: 'steel',
    badgeLabel: '鉱山200t',
    description:
      '200tクラス鉱山向け超大型油圧ショベル。ハイマウントキャブ＆昇降ステップ、45度油圧昇降タラップ、両側キャットウォーク、V12ツインスタック機関室、OPGキャブガード、12.0m³岩盤バケットを実寸1:1で再現。',
    specs: {
      weight: '201,400 kg',
      width: '5,410 mm',
      power: '780 kW (ディーゼル)',
      bucket: '12.0 m³',
    },
    accentColor: '#f2b705',
    mass: 55000,
    projectionRingRadius: 1.28,
    bucketScoopRadiusSq: 1.75,
    viewerScale: 4.15,
    viewerSeatCam: {
      pos: [2.25, 6.68, 1.08],
      target: [1.35, 5.40, 5.80],
    },
    seat: {
      seatPos: [2.25, 3.595, 1.14],
      leftFootPos: [2.47, 3.185, 1.60],
      rightFootPos: [2.03, 3.185, 1.60],
      baseTorsoPitch: -0.02,
      kneeSpread: 0.22,
    },
    pivots: {
      UPPER_BODY_PIVOT: [0, 2.28, 0] as const,
      BOOM_PIVOT: [0, 1.40, 1.60] as const,
      ARM_PIVOT: [0, 0.85, 8.66] as const,
      BUCKET_PIVOT: [0, -3.90, 0] as const,
      BUCKET_TIP_LOCAL: [0, -2.08, -1.62] as const,
      BUCKET_CENTER_LOCAL: [0, -1.20, -0.15] as const,
      CABIN_EYE_LOCAL: [2.25, 4.38, 1.20] as const,
    },
    joints: {
      swing: {
        init: 0,
        maxSpeed: 0.52,
        damping: 4.8,
      },
      boom: {
        min: -0.82,
        max: 0.58,
        init: -0.34,
        maxSpeed: 0.40,
        damping: 6.2,
      },
      arm: {
        min: -1.06,
        max: 1.15,
        init: 0.32,
        maxSpeed: 0.54,
        damping: 6.8,
      },
      bucket: {
        min: -1.35,
        max: 1.45,
        init: 0.34,
        maxSpeed: 0.88,
        damping: 8.8,
      },
    },
    drive: {
      maxLinearSpeed: 1.65,
      maxYawRate: 0.58,
      trackWidth: 5.41,
      trackTexScrollScale: 0.22,
      boomDownMultiplier: 1.24,
      boomUpMultiplier: 0.80,
      multiAxisFlowFactor: 0.78,
    },
    camera: {
      tpsOffset: [-8.2, 13.5, -18.5],
      tpsTarget: [0, 3.2, 7.2],
      bucketOffset: [-10.5, 9.2, -3.8],
      fpsLook: [1.1, 4.2, 11.5],
      titleOrbitRadius: 23.0,
      titleOrbitHeight: 9.2,
      titleTargetOffset: [0, 3.0, 2.8],
    },
  },
};

export const YUMBO_MODEL_LIST: YumboModelDefinition[] = [
  YUMBO_MODELS.pc01e2,
  YUMBO_MODELS.pc05e1,
  YUMBO_MODELS.pc10mr2,
  YUMBO_MODELS.pc20mr5,
  YUMBO_MODELS.pc55mr5,
  YUMBO_MODELS.pc78uu10,
  YUMBO_MODELS.pc200_11,
  YUMBO_MODELS.pc350lc11,
  YUMBO_MODELS.pc700_11,
  YUMBO_MODELS.pc2000_11r,
];

export function getYumboModel(id?: string): YumboModelDefinition {
  if (
    id === 'pc01e2' ||
    id === 'pc05e1' ||
    id === 'pc10mr2' ||
    id === 'pc20mr5' ||
    id === 'pc55mr5' ||
    id === 'pc78uu10' ||
    id === 'pc200_11' ||
    id === 'pc350lc11' ||
    id === 'pc700_11' ||
    id === 'pc2000_11r'
  ) {
    return YUMBO_MODELS[id];
  }
  return YUMBO_MODELS[DEFAULT_YUMBO_MODEL_ID];
}
