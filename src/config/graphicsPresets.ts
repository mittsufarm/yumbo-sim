export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface GraphicsPreset {
  quality: GraphicsQuality;
  label: string;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  antialias: boolean;
  maxSoilParticles: number;
  terrainSegments: number;
}

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPreset> = {
  low: {
    quality: 'low',
    label: '低（軽量・省電力）',
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 512,
    antialias: false,
    maxSoilParticles: 120,
    terrainSegments: 14,
  },
  medium: {
    quality: 'medium',
    label: '中（標準・スマホ推奨）',
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1024,
    antialias: true,
    maxSoilParticles: 220,
    terrainSegments: 20,
  },
  high: {
    quality: 'high',
    label: '高（PC推奨）',
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    antialias: true,
    maxSoilParticles: 350,
    terrainSegments: 26,
  },
};

export function detectDefaultQuality(): GraphicsQuality {
  if (typeof window === 'undefined') return 'medium';
  const isTouch =
    'ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  if (!isTouch && cores >= 6) return 'high';
  if (isTouch && cores <= 4) return 'low';
  return 'medium';
}
