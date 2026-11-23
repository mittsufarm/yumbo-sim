import * as THREE from 'three';

const cache: Record<string, THREE.CanvasTexture> = {};

export function getGroundTexture(): THREE.CanvasTexture {
  if (cache.ground) return cache.ground;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#a48a69';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 2.4;
    const shade = Math.random();
    ctx.fillStyle =
      shade < 0.35 ? 'rgba(92,72,48,0.35)' : shade < 0.7 ? 'rgba(130,108,82,0.3)' : 'rgba(205,185,155,0.28)';
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.ground = tex;
  return tex;
}

export function getCrawlerTrackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#25272a';
  ctx.fillRect(0, 0, 128, 256);

  const cleatCount = 8;
  const step = 256 / cleatCount;
  for (let i = 0; i < cleatCount; i++) {
    const y = i * step;
    ctx.fillStyle = '#383b40';
    ctx.fillRect(4, y + 4, 120, step * 0.55);
    ctx.fillStyle = '#151719';
    ctx.fillRect(0, y + step * 0.65, 128, step * 0.25);
    ctx.fillStyle = '#4d5259';
    ctx.fillRect(22, y + 7, 16, step * 0.35);
    ctx.fillRect(90, y + 7, 16, step * 0.35);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getCautionStripeTexture(): THREE.CanvasTexture {
  if (cache.caution) return cache.caution;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f5b800';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#1b1d20';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i + 144, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.caution = tex;
  return tex;
}
