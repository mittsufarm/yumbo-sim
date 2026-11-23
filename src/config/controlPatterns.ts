export type ControlPatternId = 'jis' | 'komatsu' | 'mitsubishi' | 'yanmar';
export type WorkAxis = 'swing' | 'boom' | 'arm' | 'bucket';
export type StickAxisKey = 'leftX' | 'leftY' | 'rightX' | 'rightY';

export interface AxisMapping {
  target: WorkAxis;
  invert?: boolean;
  positiveLabel: string;
  negativeLabel: string;
}

export interface ControlPatternConfig {
  id: ControlPatternId;
  name: string;
  shortName: string;
  description: string;
  map: Record<StickAxisKey, AxisMapping>;
}

export const CONTROL_PATTERNS: Record<ControlPatternId, ControlPatternConfig> = {
  jis: {
    id: 'jis',
    name: 'JIS方式（標準）',
    shortName: 'JIS',
    description: '現在の日本で最も標準的な操作方式（ISO準拠）',
    map: {
      leftY: { target: 'arm', positiveLabel: 'アーム伸', negativeLabel: 'アーム引' },
      leftX: { target: 'swing', positiveLabel: '右旋回', negativeLabel: '左旋回' },
      rightY: { target: 'boom', positiveLabel: 'ブーム下', negativeLabel: 'ブーム上' },
      rightX: { target: 'bucket', positiveLabel: '排土', negativeLabel: '掘削' },
    },
  },
  komatsu: {
    id: 'komatsu',
    name: 'コマツ方式（旧）',
    shortName: 'コマツ',
    description: '左レバーの旋回とアームがJISと90度入れ替わる方式',
    map: {
      leftY: { target: 'swing', positiveLabel: '右旋回', negativeLabel: '左旋回' },
      leftX: { target: 'arm', invert: true, positiveLabel: 'アーム引', negativeLabel: 'アーム伸' },
      rightY: { target: 'boom', positiveLabel: 'ブーム下', negativeLabel: 'ブーム上' },
      rightX: { target: 'bucket', positiveLabel: '排土', negativeLabel: '掘削' },
    },
  },
  mitsubishi: {
    id: 'mitsubishi',
    name: '三菱（CAT）方式',
    shortName: '三菱/CAT',
    description: '左レバー上下がブーム、右レバー上下がアームの方式',
    map: {
      leftY: { target: 'boom', positiveLabel: 'ブーム下', negativeLabel: 'ブーム上' },
      leftX: { target: 'swing', positiveLabel: '右旋回', negativeLabel: '左旋回' },
      rightY: { target: 'arm', positiveLabel: 'アーム伸', negativeLabel: 'アーム引' },
      rightX: { target: 'bucket', positiveLabel: '排土', negativeLabel: '掘削' },
    },
  },
  yanmar: {
    id: 'yanmar',
    name: 'ヤンマー方式',
    shortName: 'ヤンマー',
    description: '左レバー縦旋回・横ブームの方式',
    map: {
      leftY: { target: 'swing', invert: true, positiveLabel: '左旋回', negativeLabel: '右旋回' },
      leftX: { target: 'boom', positiveLabel: 'ブーム下', negativeLabel: 'ブーム上' },
      rightY: { target: 'arm', positiveLabel: 'アーム伸', negativeLabel: 'アーム引' },
      rightX: { target: 'bucket', positiveLabel: '排土', negativeLabel: '掘削' },
    },
  },
};

export const CONTROL_PATTERN_LIST: ControlPatternConfig[] = [
  CONTROL_PATTERNS.jis,
  CONTROL_PATTERNS.komatsu,
  CONTROL_PATTERNS.mitsubishi,
  CONTROL_PATTERNS.yanmar,
];
