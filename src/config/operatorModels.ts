export type OperatorModelId = 'male' | 'female' | 'none';

export const DEFAULT_OPERATOR_MODEL_ID: OperatorModelId = 'male';

export interface OperatorBodySpec {
  totalHeight: number;
  seatedHeight: number;
  shoulderHeightFromSeat: number;
  shoulderHalfWidth: number;
  hipHalfWidth: number;
  hipHeightFromSeat: number;
  pelvisSize: readonly [number, number, number];
  waistSize: readonly [number, number, number];
  chestSize: readonly [number, number, number];
  bustOffsetZ: number;
  neckRadius: number;
  neckHeight: number;
  headRadii: readonly [number, number, number];
  upperArmLen: number;
  upperArmRadii: readonly [number, number];
  forearmLen: number;
  forearmRadii: readonly [number, number];
  handSize: readonly [number, number, number];
  thighLen: number;
  thighRadii: readonly [number, number];
  shinLen: number;
  shinRadii: readonly [number, number];
  footSize: readonly [number, number, number];
}

export interface OperatorGlbConfig {
  /** Path relative to Vite `public/` directory (e.g. `models/operators/sample_female.glb`) */
  path: string;
  /** Uniform scale multiplier when `targetHeight` is not specified (default: 1.0) */
  scale?: number;
  /** Optional target standing height in meters for automatic scaling */
  targetHeight?: number;
  /** Y-axis rotation (radians) so the character faces +Z in seated space (default: 0) */
  facingRotationY?: number;
  /** Vertical offset (m) of Hips bone above seat cushion reference `seat.seatPos[1]` */
  hipHeightAboveSeat?: number;
  /** Forward Z offset (m) of Hips bone relative to `seat.seatPos[2]` */
  hipForwardOffset?: number;
  /** Optional vertical offset (m) from shoe sole to Foot bone; auto-measured if omitted */
  footSoleOffsetY?: number;
}

export function resolveOperatorGlbUrl(
  path: string,
  baseUrl: string = import.meta.env.BASE_URL ?? '/'
): string {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const normalizedPath = path.replace(/^\/+/, '');
  return `${normalizedBase}${normalizedPath}`;
}

export interface OperatorModelDefinition {
  id: OperatorModelId;
  name: string;
  shortName: string;
  heightLabel: string;
  color: string;
  badgeBg: string;
  description: string;
  body: OperatorBodySpec | null;
  glb: OperatorGlbConfig | null;
}

export const OPERATOR_MODELS: Record<OperatorModelId, OperatorModelDefinition> = {
  male: {
    id: 'male',
    name: '男性オペレーター',
    shortName: '男性',
    heightLabel: '178.3 cm',
    color: '#3b78d8',
    badgeBg: 'rgba(59, 120, 216, 0.22)',
    description: '3Dキャラクターモデル (GLB) の男性オペレーターを搭乗表示します。',
    glb: {
      path: 'models/operators/sample_male.glb',
      scale: 1.0,
      facingRotationY: 0,
      hipHeightAboveSeat: 0.125,
      hipForwardOffset: 0.02,
    },
    body: {
      totalHeight: 1.715,
      seatedHeight: 0.89,
      shoulderHeightFromSeat: 0.575,
      shoulderHalfWidth: 0.20,
      hipHalfWidth: 0.105,
      hipHeightFromSeat: 0.092,
      pelvisSize: [0.33, 0.16, 0.21],
      waistSize: [0.29, 0.18, 0.19],
      chestSize: [0.37, 0.24, 0.22],
      bustOffsetZ: 0,
      neckRadius: 0.056,
      neckHeight: 0.085,
      headRadii: [0.084, 0.112, 0.098],
      upperArmLen: 0.305,
      upperArmRadii: [0.050, 0.041],
      forearmLen: 0.275,
      forearmRadii: [0.040, 0.030],
      handSize: [0.065, 0.080, 0.095],
      thighLen: 0.415,
      thighRadii: [0.080, 0.058],
      shinLen: 0.405,
      shinRadii: [0.055, 0.038],
      footSize: [0.095, 0.075, 0.255],
    },
  },
  female: {
    id: 'female',
    name: '女性オペレーター',
    shortName: '女性',
    heightLabel: '162.5 cm',
    color: '#e85d88',
    badgeBg: 'rgba(232, 93, 136, 0.22)',
    description: '3Dキャラクターモデル (GLB) の女性オペレーターを搭乗表示します。',
    glb: {
      path: 'models/operators/sample_female.glb',
      scale: 1.0,
      facingRotationY: 0,
      hipHeightAboveSeat: 0.115,
      hipForwardOffset: 0.02,
    },
    body: {
      totalHeight: 1.580,
      seatedHeight: 0.835,
      shoulderHeightFromSeat: 0.530,
      shoulderHalfWidth: 0.165,
      hipHalfWidth: 0.100,
      hipHeightFromSeat: 0.086,
      pelvisSize: [0.335, 0.16, 0.21],
      waistSize: [0.235, 0.16, 0.165],
      chestSize: [0.30, 0.21, 0.195],
      bustOffsetZ: 0.032,
      neckRadius: 0.046,
      neckHeight: 0.082,
      headRadii: [0.078, 0.104, 0.092],
      upperArmLen: 0.278,
      upperArmRadii: [0.041, 0.034],
      forearmLen: 0.252,
      forearmRadii: [0.033, 0.025],
      handSize: [0.056, 0.072, 0.084],
      thighLen: 0.382,
      thighRadii: [0.074, 0.052],
      shinLen: 0.372,
      shinRadii: [0.048, 0.033],
      footSize: [0.084, 0.066, 0.228],
    },
  },
  none: {
    id: 'none',
    name: '無人（搭乗なし）',
    shortName: 'なし',
    heightLabel: '—',
    color: '#64748b',
    badgeBg: 'rgba(100, 116, 139, 0.22)',
    description: 'オペレーターを非表示にして運転席・レバー単体を確認します。',
    glb: null,
    body: null,
  },
};

export const OPERATOR_MODEL_LIST: OperatorModelDefinition[] = [
  OPERATOR_MODELS.male,
  OPERATOR_MODELS.female,
  OPERATOR_MODELS.none,
];

export function getOperatorModel(id?: string): OperatorModelDefinition {
  if (id === 'male' || id === 'female' || id === 'none') {
    return OPERATOR_MODELS[id];
  }
  return OPERATOR_MODELS[DEFAULT_OPERATOR_MODEL_ID];
}
