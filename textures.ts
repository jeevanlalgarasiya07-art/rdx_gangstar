import * as THREE from 'three';

export interface RoadTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export function createAsphaltTextures(maxAnisotropy: number, rotate90 = false): RoadTextureSet {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Realistic weathered asphalt base
  ctx.fillStyle = '#1f2228';
  ctx.fillRect(0, 0, size, size);

  // Subtle worn tire tracks along all 2+2 lanes
  const drawTrack = (cx: number, w: number) => {
    const g = ctx.createLinearGradient(cx - w, 0, cx + w, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(10,12,15,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - w, 0, w * 2, size);
  };
  drawTrack(180, 70);
  drawTrack(330, 70);
  drawTrack(694, 70);
  drawTrack(844, 70);

  // Asphalt micro-aggregate + bump map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = 24 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  for (let i = 0; i < 8000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const bShade = 92 + Math.floor(Math.random() * 70);
    bCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  // Subtle tar crack lines for realism
  ctx.strokeStyle = 'rgba(8, 9, 12, 0.55)';
  ctx.lineWidth = 2;
  for (let c = 0; c < 6; c++) {
    let cx = 80 + Math.random() * 860;
    let cy = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 45;
      cy += 22 + Math.random() * 35;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Roadside storm drain grates & manhole covers
  ctx.fillStyle = '#333a45';
  ctx.fillRect(24, 180, 26, 48);
  ctx.fillRect(size - 50, 680, 26, 48);
  ctx.fillStyle = '#111318';
  for (let g = 0; g < 4; g++) {
    ctx.fillRect(28, 186 + g * 11, 18, 5);
    ctx.fillRect(size - 46, 686 + g * 11, 18, 5);
  }

  // Outer crisp white edge lines
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(18, 0, 12, size);
  ctx.fillRect(size - 30, 0, 12, size);

  // Double yellow median line
  ctx.fillStyle = '#eab308';
  ctx.fillRect(size / 2 - 12, 0, 8, size);
  ctx.fillRect(size / 2 + 4, 0, 8, size);

  // Dashed white lane dividers (left & right 2-lane)
  ctx.fillStyle = 'rgba(229, 231, 235, 0.88)';
  for (let y = 24; y < size; y += 128) {
    ctx.fillRect(256, y, 8, 64);
    ctx.fillRect(760, y, 8, 64);
  }

  // Painted directional road arrows
  const drawArrow = (ax: number, ay: number, dir: 1 | -1) => {
    ctx.save();
    ctx.translate(ax, ay);
    if (dir === -1) ctx.rotate(Math.PI);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(18, -8);
    ctx.lineTo(7, -8);
    ctx.lineTo(7, 32);
    ctx.lineTo(-7, 32);
    ctx.lineTo(-7, -8);
    ctx.lineTo(-18, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawArrow(160, 512, 1);
  drawArrow(360, 512, 1);
  drawArrow(664, 512, -1);
  drawArrow(864, 512, -1);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  if (rotate90) {
    map.center.set(0.5, 0.5);
    map.rotation = Math.PI / 2;
    bumpMap.center.set(0.5, 0.5);
    bumpMap.rotation = Math.PI / 2;
  }

  return { map, bumpMap };
}

export function createSidewalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#737882';
  ctx.fillRect(0, 0, 512, 512);

  // Realistic concrete slab pavers with expansion joints
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const tone = 108 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${tone},${tone + 2},${tone + 6})`;
      ctx.fillRect(x + 2, y + 2, 60, 60);
    }
  }

  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 88 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},0.28)`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTerrainTextures(maxAnisotropy: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#36442b';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 110; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const rad = 16 + Math.random() * 44;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, rad);
    const isDry = Math.random() > 0.6;
    grad.addColorStop(0, isDry ? 'rgba(98, 86, 56, 0.35)' : 'rgba(38, 64, 30, 0.38)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }

  for (let i = 0; i < 8500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 40 + Math.floor(Math.random() * 34);
    const g = 55 + Math.floor(Math.random() * 38);
    const b = 32 + Math.floor(Math.random() * 22);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x, y, 2, 2);

    const bVal = 88 + Math.floor(Math.random() * 78);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(44, 44);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(44, 44);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createBarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4e3b2c';
  ctx.fillRect(0, 0, 128, 256);

  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(28, 18, 12, 0.45)' : 'rgba(110, 86, 65, 0.25)';
    ctx.fillRect(0, y, 128, 4);
  }
  for (let i = 0; i < 600; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(20,14,10,0.35)' : 'rgba(120,96,74,0.22)';
    ctx.fillRect(x, y, 3, 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPalmFrondTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Central stem rib
  ctx.strokeStyle = '#3f6212';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 250);
  ctx.lineTo(128, 12);
  ctx.stroke();

  // Individual feathered palm leaflets along both sides
  for (let y = 24; y < 238; y += 10) {
    const t = 1 - Math.abs(y - 128) / 120;
    const len = 34 + t * 76;
    const shade = 75 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgb(${Math.floor(shade * 0.48)}, ${shade + 24}, ${Math.floor(shade * 0.28)})`;

    // Left leaflet
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(128 - len * 0.6, y - 10, 128 - len, y + 6);
    ctx.quadraticCurveTo(128 - len * 0.5, y + 4, 128, y + 5);
    ctx.fill();

    // Right leaflet
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(128 + len * 0.6, y - 10, 128 + len, y + 6);
    ctx.quadraticCurveTo(128 + len * 0.5, y + 4, 128, y + 5);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLeafClusterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Draw dense overlapping organic leaves inside circular cluster
  for (let i = 0; i < 160; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * 98;
    const cx = 128 + Math.cos(angle) * rad;
    const cy = 128 + Math.sin(angle) * rad;
    const leafRot = angle + (Math.random() - 0.5) * 1.1;
    const r = 34 + Math.floor(Math.random() * 30);
    const g = 78 + Math.floor(Math.random() * 58);
    const b = 26 + Math.floor(Math.random() * 24);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(leafRot);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface BuildingTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

export function createBuildingFacadeTextures(
  baseHex: string,
  windowHex: string,
  litColor: string,
  maxAnisotropy: number,
  isBrickStyle = false
): BuildingTextureSet {
  const w = 256;
  const h = 512;

  const colCanvas = document.createElement('canvas');
  colCanvas.width = w;
  colCanvas.height = h;
  const ctx = colCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = w;
  emCanvas.height = h;
  const eCtx = emCanvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  if (isBrickStyle) {
    // Subtle masonry courses
    for (let y = 0; y < h; y += 12) {
      ctx.fillStyle = y % 24 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(0, y, w, 2);
    }
  }

  rCtx.fillStyle = '#e0e0e0';
  rCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Horizontal concrete spandrels & vertical mullions
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let y = 0; y < h; y += 50) {
    ctx.fillRect(0, y, w, 5);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 0; x < w; x += 64) {
    ctx.fillRect(x, 0, 3, h);
  }

  const cols = 4;
  const rows = 10;
  const padX = 12;
  const padY = 12;
  const ww = (w - padX * (cols + 1)) / cols;
  const wh = (h - padY * (rows + 1)) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = padX + c * (ww + padX);
      const wy = padY + r * (wh + padY);
      const isLit = Math.random() > 0.5;

      const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      if (isLit) {
        g.addColorStop(0, litColor);
        g.addColorStop(1, '#785a28');
      } else {
        g.addColorStop(0, '#334a66');
        g.addColorStop(1, windowHex);
      }
      ctx.fillStyle = g;
      ctx.fillRect(wx, wy, ww, wh);

      // Window frames & sill
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      ctx.fillRect(wx, wy + wh * 0.55, ww, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(wx - 1, wy + wh, ww + 2, 3);

      rCtx.fillStyle = '#202020';
      rCtx.fillRect(wx, wy, ww, wh);

      if (isLit) {
        eCtx.fillStyle = litColor;
        eCtx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
      }
    }
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap, emissiveMap };
}

export function createWaterBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const wave = Math.sin(x * 0.08 + y * 0.05) * 45 + Math.cos(y * 0.1 - x * 0.04) * 35;
      const v = Math.max(0, Math.min(255, Math.round(128 + wave)));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 8, 8);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

export function createSignTexture(title: string, subtitle: string, bg = '#11141c', accent = '#d4af37'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = accent;
  ctx.font = 'bold 44px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 64);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 256, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlateTexture(plateText: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 26, 64);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(6, 20, 14, 24);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  ctx.fillStyle = '#09090b';
  ctx.font = 'bold 30px "Chakra Petch", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plateText.toUpperCase().slice(0, 10), 140, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
