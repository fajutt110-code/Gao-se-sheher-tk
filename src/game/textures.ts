import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  tex.needsUpdate = true;
  return tex;
}

export interface TextureLibrary {
  mudWall: THREE.CanvasTexture;
  redBrick: THREE.CanvasTexture;
  concreteWall: THREE.CanvasTexture;
  plasterCream: THREE.CanvasTexture;
  dirtRoad: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  sidewalkTile: THREE.CanvasTexture;
  grassGround: THREE.CanvasTexture;
  farmSoil: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  charpaiWeave: THREE.CanvasTexture;
  tinRoof: THREE.CanvasTexture;
  marbleFloor: THREE.CanvasTexture;
  awningStripeGreen: THREE.CanvasTexture;
  awningStripeRed: THREE.CanvasTexture;
  shopShelf: THREE.CanvasTexture;
  windowGrid: THREE.CanvasTexture;
  tileFloor: THREE.CanvasTexture;
  truckArtStripe: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  faceSkin: THREE.CanvasTexture;
  signTextures: Map<string, THREE.CanvasTexture>;
  getSign: (title: string, subtitle: string, bg: string, fg: string, accent?: string) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createTextureLibrary(maxAniso: number): TextureLibrary {
  const created: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    created.push(t);
    return t;
  };

  // 1. Pakistani mud plaster (kacha house) with straw flecks
  const [mudC, mudCtx] = makeCanvas(256, 256);
  mudCtx.fillStyle = '#c4a47b';
  mudCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const s = 1 + Math.random() * 2.5;
    mudCtx.fillStyle = Math.random() > 0.5 ? 'rgba(155,122,82,0.28)' : 'rgba(222,196,158,0.24)';
    mudCtx.fillRect(x, y, s, s);
  }
  mudCtx.strokeStyle = 'rgba(218,195,140,0.45)';
  mudCtx.lineWidth = 1;
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const a = Math.random() * Math.PI * 2;
    mudCtx.beginPath();
    mudCtx.moveTo(x, y);
    mudCtx.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
    mudCtx.stroke();
  }
  const mudWall = track(configureTexture(mudC, 2, 1.5, maxAniso));

  // 2. Pakistani fired red brick
  const [brickC, brickCtx] = makeCanvas(256, 256);
  brickCtx.fillStyle = '#9c8c78'; // mortar
  brickCtx.fillRect(0, 0, 256, 256);
  const bw = 64;
  const bh = 28;
  for (let r = 0; r < 10; r++) {
    const offset = (r % 2) * (bw / 2);
    for (let c = -1; c < 5; c++) {
      const bx = c * bw + offset;
      const by = r * bh;
      const shade = 135 + Math.floor(Math.random() * 42);
      const green = 58 + Math.floor(Math.random() * 24);
      const blue = 40 + Math.floor(Math.random() * 18);
      brickCtx.fillStyle = `rgb(${shade},${green},${blue})`;
      brickCtx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      // weathered highlight
      brickCtx.fillStyle = 'rgba(255,220,190,0.08)';
      brickCtx.fillRect(bx + 3, by + 3, bw - 6, 4);
      brickCtx.fillStyle = 'rgba(20,10,5,0.12)';
      brickCtx.fillRect(bx + 3, by + bh - 6, bw - 6, 3);
    }
  }
  const redBrick = track(configureTexture(brickC, 2.5, 1.8, maxAniso));

  // 3. Weathered city concrete wall
  const [concC, concCtx] = makeCanvas(256, 256);
  concCtx.fillStyle = '#b9b4aa';
  concCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3500; i++) {
    concCtx.fillStyle = Math.random() > 0.5 ? 'rgba(90,88,82,0.14)' : 'rgba(240,236,228,0.14)';
    concCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  // Subtle grime bands
  for (let i = 0; i < 8; i++) {
    const grad = concCtx.createLinearGradient(0, i * 32, 0, i * 32 + 28);
    grad.addColorStop(0, 'rgba(60,56,48,0.07)');
    grad.addColorStop(1, 'rgba(60,56,48,0)');
    concCtx.fillStyle = grad;
    concCtx.fillRect(0, i * 32, 256, 28);
  }
  const concreteWall = track(configureTexture(concC, 2, 2, maxAniso));

  // 4. Warm interior plaster
  const [plasterC, plasterCtx] = makeCanvas(256, 256);
  plasterCtx.fillStyle = '#ded3be';
  plasterCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    plasterCtx.fillStyle = Math.random() > 0.5 ? 'rgba(180,165,140,0.18)' : 'rgba(255,248,236,0.18)';
    plasterCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const plasterCream = track(configureTexture(plasterC, 2, 1.5, maxAniso));

  // 5. Village dirt road with wheel ruts
  const [dirtC, dirtCtx] = makeCanvas(256, 256);
  dirtCtx.fillStyle = '#b49266';
  dirtCtx.fillRect(0, 0, 256, 256);
  // softer lighter center & darker ruts
  const rutGrad = dirtCtx.createLinearGradient(0, 0, 256, 0);
  rutGrad.addColorStop(0, 'rgba(110,82,50,0.35)');
  rutGrad.addColorStop(0.24, 'rgba(92,68,40,0.35)');
  rutGrad.addColorStop(0.5, 'rgba(218,188,142,0.22)');
  rutGrad.addColorStop(0.76, 'rgba(92,68,40,0.35)');
  rutGrad.addColorStop(1, 'rgba(110,82,50,0.35)');
  dirtCtx.fillStyle = rutGrad;
  dirtCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    dirtCtx.fillStyle = Math.random() > 0.45 ? 'rgba(95,70,42,0.28)' : 'rgba(232,208,166,0.28)';
    dirtCtx.fillRect(x, y, 2, 2);
  }
  const dirtRoad = track(configureTexture(dirtC, 1, 14, maxAniso));

  // 6. GT Road / City Asphalt with dashed center line & edge dust
  const [aspC, aspCtx] = makeCanvas(256, 256);
  aspCtx.fillStyle = '#383b40';
  aspCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5500; i++) {
    const v = 42 + Math.floor(Math.random() * 34);
    aspCtx.fillStyle = `rgb(${v},${v},${v + 2})`;
    aspCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Dust shoulders
  const shL = aspCtx.createLinearGradient(0, 0, 26, 0);
  shL.addColorStop(0, 'rgba(165,138,100,0.55)');
  shL.addColorStop(1, 'rgba(165,138,100,0)');
  aspCtx.fillStyle = shL;
  aspCtx.fillRect(0, 0, 26, 256);
  const shR = aspCtx.createLinearGradient(230, 0, 256, 0);
  shR.addColorStop(0, 'rgba(165,138,100,0)');
  shR.addColorStop(1, 'rgba(165,138,100,0.55)');
  aspCtx.fillStyle = shR;
  aspCtx.fillRect(230, 0, 26, 256);
  // White edge lines
  aspCtx.fillStyle = 'rgba(235,232,222,0.75)';
  aspCtx.fillRect(16, 0, 5, 256);
  aspCtx.fillRect(235, 0, 5, 256);
  // Yellow dashed center divider
  aspCtx.fillStyle = '#e0b341';
  aspCtx.fillRect(124, 18, 8, 92);
  aspCtx.fillRect(124, 148, 8, 92);
  const asphalt = track(configureTexture(aspC, 1, 14, maxAniso));

  // 7. Sidewalk pavers
  const [swC, swCtx] = makeCanvas(256, 256);
  swCtx.fillStyle = '#9c968b';
  swCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const tint = 148 + Math.floor(Math.random() * 18);
      swCtx.fillStyle = `rgb(${tint},${tint - 5},${tint - 12})`;
      swCtx.fillRect(x + 2, y + 2, 28, 28);
    }
  }
  const sidewalkTile = track(configureTexture(swC, 6, 6, maxAniso));

  // 8. Punjab grass & dry earth meadow
  const [grassC, grassCtx] = makeCanvas(256, 256);
  grassCtx.fillStyle = '#6f7f44';
  grassCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const r = Math.random();
    if (r < 0.45) grassCtx.fillStyle = 'rgba(85,108,42,0.38)';
    else if (r < 0.8) grassCtx.fillStyle = 'rgba(132,140,68,0.32)';
    else grassCtx.fillStyle = 'rgba(165,138,90,0.28)';
    grassCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const grassGround = track(configureTexture(grassC, 28, 28, maxAniso));

  // 9. Plowed farm soil
  const [soilC, soilCtx] = makeCanvas(256, 256);
  soilCtx.fillStyle = '#6b4e32';
  soilCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    soilCtx.fillStyle = 'rgba(48,33,20,0.4)';
    soilCtx.fillRect(0, y, 256, 6);
    soilCtx.fillStyle = 'rgba(130,98,64,0.25)';
    soilCtx.fillRect(0, y + 7, 256, 5);
  }
  const farmSoil = track(configureTexture(soilC, 5, 5, maxAniso));

  // 10. Wood planks (doors, benches, beams)
  const [woodC, woodCtx] = makeCanvas(256, 256);
  woodCtx.fillStyle = '#6e492d';
  woodCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) {
    woodCtx.fillStyle = i % 2 === 0 ? 'rgba(90,56,30,0.35)' : 'rgba(135,92,54,0.25)';
    woodCtx.fillRect(i * 64, 0, 62, 256);
    woodCtx.fillStyle = 'rgba(30,18,10,0.6)';
    woodCtx.fillRect(i * 64 + 62, 0, 2, 256);
  }
  for (let i = 0; i < 200; i++) {
    woodCtx.fillStyle = 'rgba(40,22,12,0.16)';
    woodCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 36);
  }
  const woodPlank = track(configureTexture(woodC, 1, 1, maxAniso));

  // 11. Charpai woven rope (manji)
  const [chC, chCtx] = makeCanvas(128, 128);
  chCtx.fillStyle = '#c8a972';
  chCtx.fillRect(0, 0, 128, 128);
  chCtx.strokeStyle = '#7e5c31';
  chCtx.lineWidth = 4;
  for (let i = 0; i < 128; i += 12) {
    chCtx.beginPath();
    chCtx.moveTo(i, 0);
    chCtx.lineTo(i, 128);
    chCtx.stroke();
    chCtx.strokeStyle = i % 24 === 0 ? '#a23d2d' : '#2d5c48';
    chCtx.beginPath();
    chCtx.moveTo(0, i);
    chCtx.lineTo(128, i);
    chCtx.stroke();
    chCtx.strokeStyle = '#7e5c31';
  }
  const charpaiWeave = track(configureTexture(chC, 2, 1.5, maxAniso));

  // 12. Corrugated tin roof
  const [tinC, tinCtx] = makeCanvas(256, 256);
  for (let x = 0; x < 256; x += 16) {
    const g = tinCtx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, '#5a6066');
    g.addColorStop(0.5, '#9ea4aa');
    g.addColorStop(1, '#4c5258');
    tinCtx.fillStyle = g;
    tinCtx.fillRect(x, 0, 16, 256);
  }
  for (let i = 0; i < 180; i++) {
    tinCtx.fillStyle = 'rgba(130,78,42,0.18)';
    tinCtx.fillRect(Math.random() * 256, Math.random() * 256, 8, 14);
  }
  const tinRoof = track(configureTexture(tinC, 3, 2, maxAniso));

  // 13. Marble floor (Luxury Villa & Business lobby)
  const [marC, marCtx] = makeCanvas(256, 256);
  marCtx.fillStyle = '#e7e2d9';
  marCtx.fillRect(0, 0, 256, 256);
  marCtx.strokeStyle = 'rgba(160,150,136,0.45)';
  marCtx.lineWidth = 2;
  for (let i = 0; i < 256; i += 64) {
    marCtx.beginPath();
    marCtx.moveTo(i, 0);
    marCtx.lineTo(i, 256);
    marCtx.moveTo(0, i);
    marCtx.lineTo(256, i);
    marCtx.stroke();
  }
  marCtx.strokeStyle = 'rgba(145,138,125,0.22)';
  marCtx.lineWidth = 1;
  for (let i = 0; i < 18; i++) {
    marCtx.beginPath();
    marCtx.moveTo(Math.random() * 256, Math.random() * 256);
    marCtx.bezierCurveTo(
      Math.random() * 256, Math.random() * 256,
      Math.random() * 256, Math.random() * 256,
      Math.random() * 256, Math.random() * 256
    );
    marCtx.stroke();
  }
  const marbleFloor = track(configureTexture(marC, 4, 4, maxAniso));

  // 14. Awning stripes
  const makeAwning = (c1: string, c2: string) => {
    const [ac, actx] = makeCanvas(128, 128);
    for (let x = 0; x < 128; x += 32) {
      actx.fillStyle = (x / 32) % 2 === 0 ? c1 : c2;
      actx.fillRect(x, 0, 32, 128);
    }
    return track(configureTexture(ac, 3, 1, maxAniso));
  };
  const awningStripeGreen = makeAwning('#1d5e3a', '#e8dfcd');
  const awningStripeRed = makeAwning('#9b2d24', '#f0e6d2');

  // 15. Stocked Kiryana / Bazaar shelf
  const [shC, shCtx] = makeCanvas(256, 256);
  shCtx.fillStyle = '#4b3626';
  shCtx.fillRect(0, 0, 256, 256);
  const packColors = ['#d94a38', '#e5b13a', '#2d7a4f', '#2e5f99', '#e6dfd0', '#c96f2e'];
  for (let row = 0; row < 4; row++) {
    const sy = row * 64;
    shCtx.fillStyle = '#6f5036';
    shCtx.fillRect(0, sy + 52, 256, 12);
    for (let x = 6; x < 246; x += 22) {
      const h = 24 + Math.floor(Math.random() * 22);
      shCtx.fillStyle = packColors[Math.floor(Math.random() * packColors.length)];
      shCtx.fillRect(x, sy + 52 - h, 18, h);
      shCtx.fillStyle = 'rgba(255,255,255,0.45)';
      shCtx.fillRect(x + 2, sy + 52 - h + 6, 14, 5);
    }
  }
  const shopShelf = track(configureTexture(shC, 2, 1, maxAniso));

  // 16. City apartment window facade grid
  const [winC, winCtx] = makeCanvas(256, 256);
  winCtx.fillStyle = '#c8c0b4';
  winCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const wx = c * 64 + 14;
      const wy = r * 64 + 14;
      winCtx.fillStyle = '#25313e';
      winCtx.fillRect(wx, wy, 36, 36);
      winCtx.fillStyle = 'rgba(130,175,210,0.32)';
      winCtx.fillRect(wx + 2, wy + 2, 15, 32);
      winCtx.strokeStyle = '#756e64';
      winCtx.lineWidth = 3;
      winCtx.strokeRect(wx, wy, 36, 36);
    }
  }
  const windowGrid = track(configureTexture(winC, 2, 2, maxAniso));

  // 17. Tiled restaurant / shop interior floor
  const [tfC, tfCtx] = makeCanvas(256, 256);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      tfCtx.fillStyle = (x + y) % 2 === 0 ? '#d8cfc0' : '#a89f90';
      tfCtx.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  const tileFloor = track(configureTexture(tfC, 4, 4, maxAniso));

  // 18. Pakistani truck-art inspired rickshaw trim stripe
  const [taC, taCtx] = makeCanvas(256, 64);
  taCtx.fillStyle = '#1f6b43';
  taCtx.fillRect(0, 0, 256, 64);
  const taColors = ['#f2b705', '#d93829', '#00a3c4', '#f7f3e8'];
  for (let x = 0; x < 256; x += 32) {
    taCtx.fillStyle = taColors[(x / 32) % taColors.length];
    taCtx.beginPath();
    taCtx.moveTo(x + 16, 8);
    taCtx.lineTo(x + 28, 32);
    taCtx.lineTo(x + 16, 56);
    taCtx.lineTo(x + 4, 32);
    taCtx.closePath();
    taCtx.fill();
  }
  const truckArtStripe = track(configureTexture(taC, 1, 1, maxAniso));

  // 19. Soft radial contact shadow decal
  const [csC, csCtx] = makeCanvas(128, 128);
  const csGrad = csCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  csGrad.addColorStop(0, 'rgba(0,0,0,0.48)');
  csGrad.addColorStop(0.65, 'rgba(0,0,0,0.18)');
  csGrad.addColorStop(1, 'rgba(0,0,0,0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = track(new THREE.CanvasTexture(csC));
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 20. Realistic subtle human face texture (warm South Asian complexion)
  const [fC, fCtx] = makeCanvas(128, 128);
  fCtx.fillStyle = '#b47f57';
  fCtx.fillRect(0, 0, 128, 128);
  // Subtle forehead & cheek warmth
  const cheek = fCtx.createRadialGradient(64, 72, 6, 64, 72, 56);
  cheek.addColorStop(0, 'rgba(198,132,96,0.35)');
  cheek.addColorStop(1, 'rgba(120,76,48,0.2)');
  fCtx.fillStyle = cheek;
  fCtx.fillRect(0, 0, 128, 128);
  // Eyebrows
  fCtx.fillStyle = '#1e1612';
  fCtx.fillRect(30, 44, 24, 5);
  fCtx.fillRect(74, 44, 24, 5);
  // Eyes
  fCtx.fillStyle = '#f2ede6';
  fCtx.fillRect(33, 52, 18, 8);
  fCtx.fillRect(77, 52, 18, 8);
  fCtx.fillStyle = '#1d140e';
  fCtx.beginPath();
  fCtx.arc(42, 56, 4, 0, Math.PI * 2);
  fCtx.arc(86, 56, 4, 0, Math.PI * 2);
  fCtx.fill();
  // Nose bridge shadow
  fCtx.fillStyle = 'rgba(84,48,26,0.45)';
  fCtx.fillRect(61, 52, 6, 20);
  fCtx.fillRect(57, 70, 14, 4);
  // Mustache & subtle beard stubble
  fCtx.fillStyle = 'rgba(28,20,16,0.45)';
  fCtx.fillRect(46, 80, 36, 5);
  fCtx.fillStyle = 'rgba(28,20,16,0.25)';
  fCtx.fillRect(38, 88, 52, 22);
  // Mouth
  fCtx.fillStyle = '#6c3b32';
  fCtx.fillRect(50, 88, 28, 5);
  const faceSkin = track(new THREE.CanvasTexture(fC));
  faceSkin.colorSpace = THREE.SRGBColorSpace;
  faceSkin.anisotropy = Math.min(8, maxAniso);

  const signTextures = new Map<string, THREE.CanvasTexture>();
  const getSign = (
    title: string,
    subtitle: string,
    bg: string,
    fg: string,
    accent = '#d9a441'
  ): THREE.CanvasTexture => {
    const key = `${title}|${subtitle}|${bg}|${fg}`;
    const existing = signTextures.get(key);
    if (existing) return existing;

    const [sc, sctx] = makeCanvas(512, 160);
    sctx.fillStyle = bg;
    sctx.fillRect(0, 0, 512, 160);
    sctx.strokeStyle = accent;
    sctx.lineWidth = 8;
    sctx.strokeRect(8, 8, 496, 144);
    sctx.fillStyle = fg;
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.font = '700 46px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
    sctx.fillText(title, 256, subtitle ? 64 : 82);
    if (subtitle) {
      sctx.fillStyle = accent;
      sctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
      sctx.fillText(subtitle, 256, 114);
    }
    const tex = track(new THREE.CanvasTexture(sc));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAniso);
    signTextures.set(key, tex);
    return tex;
  };

  return {
    mudWall,
    redBrick,
    concreteWall,
    plasterCream,
    dirtRoad,
    asphalt,
    sidewalkTile,
    grassGround,
    farmSoil,
    woodPlank,
    charpaiWeave,
    tinRoof,
    marbleFloor,
    awningStripeGreen,
    awningStripeRed,
    shopShelf,
    windowGrid,
    tileFloor,
    truckArtStripe,
    contactShadow,
    faceSkin,
    signTextures,
    getSign,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
