import * as THREE from 'three';

export interface RouterTextureBundle {
  brushedBump: THREE.CanvasTexture;
  brushedRoughness: THREE.CanvasTexture;
  frontTelemetryStrip: THREE.CanvasTexture;
  topEmblemPlate: THREE.CanvasTexture;
  rearIoLabels: THREE.CanvasTexture;
  pcbaAlbedo: THREE.CanvasTexture;
  pcbaRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  texture: THREE.CanvasTexture,
  maxAnisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  if (isColor) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  if (repeatX > 1 || repeatY > 1) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
  } else {
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
  }
  texture.needsUpdate = true;
  return texture;
}

function createBrushedMetalMaps(maxAnisotropy: number) {
  const size = 512;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#aeaeae';
  rCtx.fillRect(0, 0, size, size);

  let seed = 4099;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 2800; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const len = 40 + rand() * 160;
    const delta = Math.floor((rand() - 0.5) * 22);
    const bVal = 128 + delta;
    bCtx.strokeStyle = `rgba(${bVal},${bVal},${bVal},0.20)`;
    bCtx.lineWidth = 0.7 + rand() * 1.0;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + len, y);
    bCtx.stroke();

    const rVal = 160 + delta;
    rCtx.strokeStyle = `rgba(${rVal},${rVal},${rVal},0.16)`;
    rCtx.lineWidth = 1;
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + len, y);
    rCtx.stroke();
  }

  return {
    brushedBump: configureTexture(new THREE.CanvasTexture(bumpCanvas), maxAnisotropy, false, 2, 2),
    brushedRoughness: configureTexture(
      new THREE.CanvasTexture(roughCanvas),
      maxAnisotropy,
      false,
      2,
      2,
    ),
  };
}

/**
 * Sleek full-width horizontal router front telemetry strip (1536 x 192)
 * Displays subtle router port/radio indicators & Matter fabric status cleanly behind smoked glass.
 */
function createFrontTelemetryStrip(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1536;
  const height = 192;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal divider hairlines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, width - 24, height - 24);

  // Left Brand Signature on Front Strip
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 44px "Playfair Display", Georgia, serif';
  ctx.fillText('ARK-NEXUS', 54, 108);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText('EDGE AI ROUTER · MATTER 1.3', 56, 146);

  // Router Front LED / Telemetry Indicators
  const indicators = [
    { label: 'WAN 10G', active: true, color: '#34D399' },
    { label: 'WIFI 7', active: true, color: '#34D399' },
    { label: 'THREAD', active: true, color: '#34D399' },
    { label: 'MATTER', active: true, color: '#34D399' },
    { label: 'NPU 64T', active: true, color: '#E2E8F0' },
    { label: 'VLAN LOCK', active: true, color: '#34D399' },
  ];

  const startX = 630;
  const stepX = 145;
  indicators.forEach((ind, idx) => {
    const cx = startX + idx * stepX;

    // Minimal geometric illuminated indicator bar (sharp dash, not cartoon bubble)
    ctx.fillStyle = ind.color;
    ctx.fillRect(cx - 26, 62, 52, 8);

    // Glow halo around indicator dash
    ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
    ctx.fillRect(cx - 32, 56, 64, 20);

    // Label beneath dash
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(ind.label, cx, 118);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.font = '400 14px "JetBrains Mono", monospace';
    ctx.fillText('ONLINE', cx, 144);
  });
  ctx.textAlign = 'left';

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

/**
 * Brushed top aluminum deck nameplate featuring the geometric ARK compass emblem
 */
function createTopEmblemTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#15171C';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  // Geometric ARK A-frame triangle emblem on left
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(118, 56);
  ctx.lineTo(176, 188);
  ctx.moveTo(118, 56);
  ctx.lineTo(60, 188);
  ctx.moveTo(78, 148);
  ctx.lineTo(158, 148);
  ctx.stroke();

  // Sharp Playfair wordmark + Indian manufacturing engraving
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 58px "Playfair Display", Georgia, serif';
  ctx.fillText('ARK Innovative', 228, 128);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText('SOVEREIGN AI GATEWAY  ·  MANUFACTURED IN INDIA', 230, 178);

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

/**
 * Rear I/O Silkscreen Plate showing crisp hardware port labels aligned with rear ports
 */
function createRearIoLabelsTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 2048;
  const height = 384;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Dark anodized rear recess backing
  ctx.fillStyle = '#14161A';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, width - 32, height - 32);

  // Subtle top label header strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';

  // Labels positioned along normalized X matching 3D ports from left to right (looking at rear -Z):
  // Normalized coordinates mapped along [-0.94..+0.94] across 2.02 width
  const labels = [
    { x: 0.11, text: 'DC 12V', sub: '5A LOCK' },
    { x: 0.21, text: 'KILL SW', sub: 'HW ISOLATE' },
    { x: 0.31, text: 'USB-C 1', sub: 'HSM KEY' },
    { x: 0.39, text: 'USB-C 2', sub: 'STORAGE' },
    { x: 0.50, text: '10G SFP+', sub: 'FIBER WAN' },
    { x: 0.62, text: '10G WAN', sub: 'RJ45' },
    { x: 0.71, text: 'LAN 1', sub: '2.5GbE' },
    { x: 0.79, text: 'LAN 2', sub: '2.5GbE' },
    { x: 0.87, text: 'LAN 3', sub: 'VLAN-30' },
    { x: 0.94, text: 'LAN 4', sub: 'MATTER' },
  ];

  labels.forEach((lbl) => {
    const px = lbl.x * width;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
    ctx.font = '600 21px "JetBrains Mono", monospace';
    ctx.fillText(lbl.text, px, 72);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.fillText(lbl.sub, px, 98);
  });

  // Bottom engraved regulatory & PLI badge line
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(
    'MODEL: ARK-NX-M13   |   INPUT: 12V=5.0A   |   FCC / BIS / CE   |   DESIGNED & MANUFACTURED IN INDIA',
    52,
    height - 34,
  );

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

function createPcbaTextures(maxAnisotropy: number) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Matte deep green-slate / obsidian stealth PCB solder mask
  ctx.fillStyle = '#0F1517';
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#9c9c9c';
  rCtx.fillRect(0, 0, size, size);

  // Subtle internal copper power planes
  ctx.strokeStyle = '#1D292B';
  ctx.lineWidth = 2;
  for (let i = 48; i < size; i += 28) {
    ctx.beginPath();
    ctx.moveTo(32, i);
    ctx.lineTo(size - 32, i);
    ctx.stroke();
  }

  // Gold PCIe / SerDes differential trace buses fanning out from center NPU socket
  ctx.strokeStyle = '#D4AF63';
  ctx.lineWidth = 3.5;
  rCtx.strokeStyle = '#2d2d2d';
  rCtx.lineWidth = 3.5;

  const cx = size / 2;
  const cy = size / 2;
  for (let i = -10; i <= 10; i++) {
    const off = i * 14;
    // Left / Right differential pairs to Wi-Fi 7 FEM & Coax SMA pads
    ctx.beginPath();
    ctx.moveTo(cx - 110, cy + off);
    ctx.lineTo(cx - 210, cy + off * 1.4);
    ctx.lineTo(75, cy + off * 1.4);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + 110, cy + off);
    ctx.lineTo(cx + 210, cy + off * 1.4);
    ctx.lineTo(size - 75, cy + off * 1.4);
    ctx.stroke();

    // Rear high-speed lanes toward RJ45 Magnetics & SFP+
    if (Math.abs(i) <= 7) {
      ctx.beginPath();
      ctx.moveTo(cx + off * 1.6, cy - 110);
      ctx.lineTo(cx + off * 2.2, 68);
      ctx.stroke();
    }
  }

  // Gold edge test vias & EMI grounding stitching around perimeter
  ctx.fillStyle = '#DFBA6E';
  for (let p = 52; p <= size - 52; p += 36) {
    ctx.beginPath();
    ctx.arc(p, 38, 5, 0, Math.PI * 2);
    ctx.arc(p, size - 38, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silkscreen markings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(cx - 135, cy - 135, 270, 270);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('ARK-NPU64 EDGE REV 3.1', 70, 86);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('8-LAYER HDI // INDIA EMS SMT', 70, 114);
  ctx.fillText('WIFI-7 320MHZ + THREAD 802.15.4 + MATTER 1.3', 70, size - 68);

  return {
    pcbaAlbedo: configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, true),
    pcbaRoughness: configureTexture(new THREE.CanvasTexture(roughCanvas), maxAnisotropy, false),
  };
}

function createContactShadowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.49,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.45)');
  grad.addColorStop(0.78, 'rgba(0, 0, 0, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, false);
}

export function createRouterTextureBundle(maxAnisotropy: number): RouterTextureBundle {
  const { brushedBump, brushedRoughness } = createBrushedMetalMaps(maxAnisotropy);
  const frontTelemetryStrip = createFrontTelemetryStrip(maxAnisotropy);
  const topEmblemPlate = createTopEmblemTexture(maxAnisotropy);
  const rearIoLabels = createRearIoLabelsTexture(maxAnisotropy);
  const { pcbaAlbedo, pcbaRoughness } = createPcbaTextures(maxAnisotropy);
  const contactShadow = createContactShadowTexture(maxAnisotropy);

  return {
    brushedBump,
    brushedRoughness,
    frontTelemetryStrip,
    topEmblemPlate,
    rearIoLabels,
    pcbaAlbedo,
    pcbaRoughness,
    contactShadow,
    dispose: () => {
      brushedBump.dispose();
      brushedRoughness.dispose();
      frontTelemetryStrip.dispose();
      topEmblemPlate.dispose();
      rearIoLabels.dispose();
      pcbaAlbedo.dispose();
      pcbaRoughness.dispose();
      contactShadow.dispose();
    },
  };
}
