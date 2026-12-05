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

/**
 * Returns a fresh CanvasTexture per call for molded black rubber micro-excavator tracks
 * so left & right tracks can scroll UV offsets independently.
 */
export function getRubberTrackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#17191c';
  ctx.fillRect(0, 0, 128, 256);

  // Subtle vertical sidewall border
  ctx.fillStyle = '#101214';
  ctx.fillRect(0, 0, 6, 256);
  ctx.fillRect(122, 0, 6, 256);

  const cleatCount = 10;
  const step = 256 / cleatCount;
  for (let i = 0; i < cleatCount; i++) {
    const y = i * step;
    // Left staggered rubber lug
    ctx.fillStyle = '#2a2e33';
    ctx.fillRect(10, y + 3, 46, step * 0.56);
    ctx.fillStyle = '#383d44';
    ctx.fillRect(14, y + 5, 38, step * 0.22);

    // Right staggered rubber lug (offset half step)
    const yR = (y + step * 0.5) % 256;
    ctx.fillStyle = '#2a2e33';
    ctx.fillRect(72, yR + 3, 46, step * 0.56);
    ctx.fillStyle = '#383d44';
    ctx.fillRect(76, yR + 5, 38, step * 0.22);

    // Center drive lug groove & metal core notch
    ctx.fillStyle = '#0e1012';
    ctx.fillRect(58, y + 4, 12, step * 0.45);
    ctx.fillStyle = '#40454c';
    ctx.fillRect(60, y + step * 0.58, 8, step * 0.22);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getKomatsuBoomDecalTexture(): THREE.CanvasTexture {
  if (cache.komatsuBoomDecal) return cache.komatsuBoomDecal;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 128);

  // Subtle top/bottom weld line shading
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 0, 512, 5);
  ctx.fillRect(0, 123, 512, 5);

  ctx.fillStyle = '#003893';
  ctx.font = '900 72px "Arial Black", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOMATSU', 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.komatsuBoomDecal = tex;
  return tex;
}

export function getPc01e2SidePanelTexture(mirror = false): THREE.CanvasTexture {
  const key = mirror ? 'pc01e2SideMirror' : 'pc01e2Side';
  if (cache[key]) return cache[key];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Komatsu Natural Yellow base
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle lower dark navy chamfer stripe
  ctx.fillStyle = '#1b2430';
  ctx.fillRect(0, 214, 512, 42);

  // Electric cyan accent swoosh line
  ctx.fillStyle = '#0095d9';
  ctx.fillRect(28, 188, 456, 12);

  // Model typography: "PC01" (navy) + "E" (electric cyan) + "-2" (navy)
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 84px "Arial Black", "Segoe UI", sans-serif';
  const startX = 46;
  const textY = 104;

  ctx.fillStyle = '#1c2635';
  ctx.fillText('PC01', startX, textY);
  const wPc01 = ctx.measureText('PC01').width;

  ctx.fillStyle = '#0095d9';
  ctx.fillText('E', startX + wPc01 + 2, textY);
  const wE = ctx.measureText('E').width;

  ctx.fillStyle = '#1c2635';
  ctx.fillText('-2', startX + wPc01 + wE + 2, textY);

  // Sub-label "ELECTRIC"
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "Segoe UI", sans-serif';
  ctx.fillText('ELECTRIC MICRO EXCAVATOR', 48, 160);

  // Small blue/white badge on lower trim
  ctx.fillStyle = '#0095d9';
  ctx.fillRect(34, 224, 92, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.fillText('eGX POWER', 42, 235);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache[key] = tex;
  return tex;
}

export function getPc01e2RearDecalTexture(): THREE.CanvasTexture {
  if (cache.pc01e2Rear) return cache.pc01e2Rear;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = '#003893';
  ctx.font = '900 58px "Arial Black", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOMATSU', 256, 52);

  // Electric cyan accent bar below logo
  ctx.fillStyle = '#0095d9';
  ctx.fillRect(64, 96, 384, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc01e2Rear = tex;
  return tex;
}

export function getPc01e2MonitorTexture(): THREE.CanvasTexture {
  if (cache.pc01e2Monitor) return cache.pc01e2Monitor;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Dark LCD bezel & screen
  ctx.fillStyle = '#0a1520';
  ctx.fillRect(0, 0, 256, 192);

  // Subtle top bar
  ctx.fillStyle = '#112638';
  ctx.fillRect(10, 10, 236, 30);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOMATSU e:', 18, 25);

  // Ready indicator pill
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(224, 25, 7, 0, Math.PI * 2);
  ctx.fill();

  // Battery icon outline
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 58, 120, 48);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(144, 72, 8, 20);

  // 5 Battery bars
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < 4 ? '#10b981' : '#34d399';
    ctx.fillRect(31 + i * 22, 65, 17, 34);
  }

  // Percentage
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 28px monospace';
  ctx.fillText('100%', 165, 84);

  // Hour meter & mode strip
  ctx.fillStyle = '#142230';
  ctx.fillRect(14, 126, 228, 50);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 14px monospace';
  ctx.fillText('MODE: ECO/STD', 24, 144);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 16px monospace';
  ctx.fillText('HR: 0012.4 h', 24, 165);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc01e2Monitor = tex;
  return tex;
}

export function getDiamondPlateTexture(): THREE.CanvasTexture {
  if (cache.diamondPlate) return cache.diamondPlate;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e2228';
  ctx.fillRect(0, 0, 128, 128);

  const step = 16;
  for (let y = 0; y < 128; y += step) {
    for (let x = 0; x < 128; x += step) {
      const diag = ((x + y) / step) % 2 === 0;
      ctx.save();
      ctx.translate(x + step * 0.5, y + step * 0.5);
      ctx.rotate(diag ? Math.PI / 4 : -Math.PI / 4);
      ctx.fillStyle = '#363c46';
      ctx.fillRect(-5, -1.8, 10, 3.6);
      ctx.fillStyle = '#4c5462';
      ctx.fillRect(-4, -1.2, 8, 1.4);
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.diamondPlate = tex;
  return tex;
}

export function getHondaBatteryTexture(): THREE.CanvasTexture {
  if (cache.hondaBattery) return cache.hondaBattery;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Light gray/off-white Honda Mobile Power Pack e: top casing
  ctx.fillStyle = '#d9dee4';
  ctx.fillRect(0, 0, 256, 256);

  // Dark charcoal side & handle trim
  ctx.fillStyle = '#252a32';
  ctx.fillRect(0, 0, 256, 42);
  ctx.fillRect(0, 208, 256, 48);

  // Badge area
  ctx.fillStyle = '#1e2530';
  ctx.font = '800 18px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Mobile Power Pack', 128, 98);

  ctx.fillStyle = '#0095d9';
  ctx.font = '900 34px "Arial Black", sans-serif';
  ctx.fillText('e:', 128, 138);

  // Glowing green charge LEDs
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(92 + i * 24, 178, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.hondaBattery = tex;
  return tex;
}

export function getPaintRoughnessTexture(): THREE.CanvasTexture {
  if (cache.paintRoughness) return cache.paintRoughness;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b4b4b4';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 160 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  cache.paintRoughness = tex;
  return tex;
}

export function getPc05e1SidePanelTexture(): THREE.CanvasTexture {
  if (cache.pc05e1Side) return cache.pc05e1Side;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#1b2430';
  ctx.fillRect(0, 214, 512, 42);

  ctx.fillStyle = '#0095d9';
  ctx.fillRect(28, 188, 456, 12);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 84px "Arial Black", "Segoe UI", sans-serif';
  const startX = 46;
  const textY = 104;

  ctx.fillStyle = '#1c2635';
  ctx.fillText('PC05', startX, textY);
  const wPc = ctx.measureText('PC05').width;

  ctx.fillStyle = '#0095d9';
  ctx.fillText('E', startX + wPc + 2, textY);
  const wE = ctx.measureText('E').width;

  ctx.fillStyle = '#1c2635';
  ctx.fillText('-1', startX + wPc + wE + 2, textY);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "Segoe UI", sans-serif';
  ctx.fillText('ELECTRIC · DUAL e: PACK', 48, 160);

  ctx.fillStyle = '#0095d9';
  ctx.fillRect(34, 224, 118, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.fillText('ZERO EMISSION', 42, 235);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc05e1Side = tex;
  return tex;
}

export function getPc10mr2SidePanelTexture(): THREE.CanvasTexture {
  if (cache.pc10mr2Side) return cache.pc10mr2Side;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 256);

  // Classic charcoal lower trim & Komatsu blue accent stripe
  ctx.fillStyle = '#232830';
  ctx.fillRect(0, 212, 512, 44);

  ctx.fillStyle = '#003893';
  ctx.fillRect(28, 186, 456, 12);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 76px "Arial Black", "Segoe UI", sans-serif';
  const startX = 36;
  const textY = 104;

  ctx.fillStyle = '#1c2430';
  ctx.fillText('PC10', startX, textY);
  const wPc = ctx.measureText('PC10').width;

  ctx.fillStyle = '#003893';
  ctx.fillText('MR-2', startX + wPc + 6, textY);

  ctx.fillStyle = '#1c2430';
  ctx.font = '800 22px "Segoe UI", sans-serif';
  ctx.fillText('TIGHT TAIL SWING', 40, 158);

  ctx.fillStyle = '#f2b705';
  ctx.font = '800 14px "Segoe UI", sans-serif';
  ctx.fillText('ROPS CANOPY · 2D70E DIESEL', 36, 235);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc10mr2Side = tex;
  return tex;
}

export function getPc10mr2RearDecalTexture(): THREE.CanvasTexture {
  if (cache.pc10mr2Rear) return cache.pc10mr2Rear;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#232830';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 56px "Arial Black", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOMATSU', 256, 52);

  // Yellow & black warning band along bottom
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(48, 96, 416, 12);
  ctx.fillStyle = '#14171c';
  for (let x = 48; x < 464; x += 32) {
    ctx.fillRect(x, 96, 14, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc10mr2Rear = tex;
  return tex;
}

export function getPc10mr2GaugeTexture(): THREE.CanvasTexture {
  if (cache.pc10mr2Gauge) return cache.pc10mr2Gauge;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14181e';
  ctx.fillRect(0, 0, 256, 160);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 152);

  // Two analog dial arcs (Fuel + Coolant Temp)
  const drawDial = (cx: number, cy: number, label: string, needleAngle: number) => {
    ctx.fillStyle = '#0b0e12';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAngle) * 24, cy + Math.sin(needleAngle) * 24);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 22);
  };

  drawDial(64, 62, 'FUEL', -0.7);
  drawDial(152, 62, 'TEMP', -1.4);

  // Warning indicator LEDs on right
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(218, 42, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(218, 68, 7, 0, Math.PI * 2);
  ctx.fill();

  // Digital Hour Meter strip
  ctx.fillStyle = '#091118';
  ctx.fillRect(18, 114, 220, 30);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 16px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOMATSU  0418.2h', 28, 129);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc10mr2Gauge = tex;
  return tex;
}

export function getPc20mr5SidePanelTexture(): THREE.CanvasTexture {
  if (cache.pc20mr5Side) return cache.pc20mr5Side;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#20242b';
  ctx.fillRect(0, 212, 512, 44);

  ctx.fillStyle = '#003893';
  ctx.fillRect(28, 184, 456, 12);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 76px "Arial Black", "Segoe UI", sans-serif';
  const startX = 36;
  const textY = 102;

  ctx.fillStyle = '#1c2430';
  ctx.fillText('PC20', startX, textY);
  const wPc = ctx.measureText('PC20').width;

  ctx.fillStyle = '#003893';
  ctx.fillText('MR-5', startX + wPc + 6, textY);

  ctx.fillStyle = '#1c2430';
  ctx.font = '800 21px "Segoe UI", sans-serif';
  ctx.fillText('KOMATSU MR-5 SERIES', 40, 156);

  ctx.fillStyle = '#f2b705';
  ctx.font = '800 14px "Segoe UI", sans-serif';
  ctx.fillText('TIGHT TAIL SWING · ROPS/OPG', 36, 235);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc20mr5Side = tex;
  return tex;
}

export function getPc55mr5SidePanelTexture(): THREE.CanvasTexture {
  if (cache.pc55mr5Side) return cache.pc55mr5Side;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#20242b';
  ctx.fillRect(0, 212, 512, 44);

  ctx.fillStyle = '#003893';
  ctx.fillRect(28, 184, 456, 12);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 76px "Arial Black", "Segoe UI", sans-serif';
  const startX = 36;
  const textY = 102;

  ctx.fillStyle = '#1c2430';
  ctx.fillText('PC55', startX, textY);
  const wPc = ctx.measureText('PC55').width;

  ctx.fillStyle = '#003893';
  ctx.fillText('MR-5', startX + wPc + 6, textY);

  ctx.fillStyle = '#1c2430';
  ctx.font = '800 21px "Segoe UI", sans-serif';
  ctx.fillText('MR-5 · ROPS CAB', 40, 156);

  ctx.fillStyle = '#f2b705';
  ctx.font = '800 14px "Segoe UI", sans-serif';
  ctx.fillText('4D88E DIESEL · 5t CLASS', 36, 235);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc55mr5Side = tex;
  return tex;
}

export function getMr5ColorMonitorTexture(): THREE.CanvasTexture {
  if (cache.mr5Monitor) return cache.mr5Monitor;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c1420';
  ctx.fillRect(0, 0, 256, 192);

  // Header bar
  ctx.fillStyle = '#003893';
  ctx.fillRect(8, 8, 240, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 14px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOMATSU MR-5', 16, 22);

  // Mode badge
  ctx.fillStyle = '#10b981';
  ctx.fillRect(194, 12, 46, 20);
  ctx.fillStyle = '#052e16';
  ctx.font = '900 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P / E', 217, 22);

  // ECO Gauge Bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 12px sans-serif';
  ctx.fillText('ECO GAUGE', 16, 52);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(16, 62, 224, 16);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(18, 64, 140, 12);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(162, 64, 40, 12);

  // Fuel & Coolant Bars
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 13px monospace';
  ctx.fillText('FUEL', 16, 98);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(70, 90, 168, 14);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(72, 92, 134, 10);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('TEMP', 16, 124);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(70, 116, 168, 14);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(72, 118, 86, 10);

  // Hour meter footer
  ctx.fillStyle = '#172536';
  ctx.fillRect(12, 146, 232, 34);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 17px monospace';
  ctx.fillText('HR: 0128.6 h', 22, 163);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.mr5Monitor = tex;
  return tex;
}

export function getPc78uu10SidePanelTexture(): THREE.CanvasTexture {
  if (cache.pc78uu10Side) return cache.pc78uu10Side;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#20242b';
  ctx.fillRect(0, 212, 512, 44);

  ctx.fillStyle = '#003893';
  ctx.fillRect(28, 184, 456, 12);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 72px "Arial Black", "Segoe UI", sans-serif';
  const startX = 30;
  const textY = 102;

  ctx.fillStyle = '#1c2430';
  ctx.fillText('PC78', startX, textY);
  const wPc = ctx.measureText('PC78').width;

  ctx.fillStyle = '#003893';
  ctx.fillText('UU', startX + wPc + 4, textY);
  const wUu = ctx.measureText('UU').width;

  ctx.fillStyle = '#1c2430';
  ctx.fillText('-10', startX + wPc + wUu + 4, textY);

  ctx.fillStyle = '#1c2430';
  ctx.font = '800 20px "Segoe UI", sans-serif';
  ctx.fillText('ULTRA URBAN · OFFSET BOOM', 34, 156);

  ctx.fillStyle = '#f2b705';
  ctx.font = '800 14px "Segoe UI", sans-serif';
  ctx.fillText('ROPS CAB · SLIDING DOOR', 34, 235);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc78uu10Side = tex;
  return tex;
}

export function getPc200_11SidePanelTexture(): THREE.CanvasTexture {
  if (cache.pc200_11Side) return cache.pc200_11Side;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#20242b';
  ctx.fillRect(0, 212, 512, 44);

  ctx.fillStyle = '#003893';
  ctx.fillRect(28, 184, 456, 12);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 72px "Arial Black", "Segoe UI", sans-serif';
  const startX = 28;
  const textY = 102;

  ctx.fillStyle = '#1c2430';
  ctx.fillText('PC200', startX, textY);
  const wPc = ctx.measureText('PC200').width;

  ctx.fillStyle = '#003893';
  ctx.fillText('-11', startX + wPc + 6, textY);

  ctx.fillStyle = '#1c2430';
  ctx.font = '800 20px "Segoe UI", sans-serif';
  ctx.fillText('HYDRAULIC EXCAVATOR', 32, 156);

  ctx.fillStyle = '#f2b705';
  ctx.font = '800 14px "Segoe UI", sans-serif';
  ctx.fillText('KOMTRAX · KomVision · STAGE IV', 32, 235);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc200_11Side = tex;
  return tex;
}

export function getPc200_11RearCounterweightTexture(): THREE.CanvasTexture {
  if (cache.pc200_11Rear) return cache.pc200_11Rear;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 144);

  // Dark charcoal lower counterweight skirt
  ctx.fillStyle = '#20242b';
  ctx.fillRect(0, 144, 512, 48);

  // Bold Komatsu Blue brand lettering
  ctx.fillStyle = '#003893';
  ctx.font = '900 74px "Arial Black", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOMATSU', 256, 72);

  // Subtle corner caution markings
  ctx.fillStyle = '#1c1e22';
  ctx.fillRect(20, 152, 64, 18);
  ctx.fillRect(428, 152, 64, 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.pc200_11Rear = tex;
  return tex;
}

function buildDash11SidePanelTexture(
  cacheKey: string,
  modelPrefix: string,
  subtitle: string,
  footer: string,
  modelSuffix = '-11',
): THREE.CanvasTexture {
  if (cache[cacheKey]) return cache[cacheKey];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#20242b';
  ctx.fillRect(0, 212, 512, 44);

  ctx.fillStyle = '#003893';
  ctx.fillRect(28, 184, 456, 12);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const titleFontSize = (modelPrefix + modelSuffix).length >= 9 ? 58 : 66;
  ctx.font = `900 ${titleFontSize}px "Arial Black", "Segoe UI", sans-serif`;
  const startX = 24;
  const textY = 102;

  ctx.fillStyle = '#1c2430';
  ctx.fillText(modelPrefix, startX, textY);
  const wPc = ctx.measureText(modelPrefix).width;

  ctx.fillStyle = '#003893';
  ctx.fillText(modelSuffix, startX + wPc + 4, textY);

  ctx.fillStyle = '#1c2430';
  ctx.font = '800 19px "Segoe UI", sans-serif';
  ctx.fillText(subtitle, 28, 156);

  ctx.fillStyle = '#f2b705';
  ctx.font = '800 14px "Segoe UI", sans-serif';
  ctx.fillText(footer, 28, 235);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache[cacheKey] = tex;
  return tex;
}

export function getPc350lc11SidePanelTexture(): THREE.CanvasTexture {
  return buildDash11SidePanelTexture(
    'pc350lc11Side',
    'PC350LC',
    'HEAVY HYDRAULIC EXCAVATOR',
    'SAA6D114E-6 · KomVision · LONG CRAWLER',
  );
}

export function getPc700_11SidePanelTexture(): THREE.CanvasTexture {
  return buildDash11SidePanelTexture(
    'pc700_11Side',
    'PC700',
    'MINING / QUARRY EXCAVATOR',
    'SAA6D140E-7 · KMAX ROCK BUCKET · OPG',
  );
}

export function getPc2000_11rSidePanelTexture(): THREE.CanvasTexture {
  return buildDash11SidePanelTexture(
    'pc2000_11rSide',
    'PC2000',
    '200t CLASS MINING EXCAVATOR',
    'SAA12V140E-7 · 780 kW · 12.0 m³ · KomVision',
    '-11R',
  );
}
