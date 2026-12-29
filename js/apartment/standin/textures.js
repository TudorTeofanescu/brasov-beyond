// Procedural canvas textures. Everything here is drawn at load time; there are
// no image files. Each texture covers a known number of metres so that UVs can
// be written in metres and scaled with texture.repeat.
import * as THREE from 'three';
import { seeded } from './random.js';

function canvas(size, h = size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = h;
  return [c, c.getContext('2d')];
}

function finish(c, metres, { srgb = true, wrap = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / metres, 1 / metres);
  t.anisotropy = 8;
  return t;
}

const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// Fine streaks along x inside a rectangle, used for all timber.
function grain(ctx, rnd, w, h, count, dark = 'rgba(60,34,14,', light = 'rgba(255,232,196,') {
  for (let i = 0; i < count; i++) {
    const y = rnd() * h;
    const amp = rnd() * h * 0.02;
    const phase = rnd() * 6;
    ctx.strokeStyle = (rnd() < 0.65 ? dark : light) + (0.03 + rnd() * 0.09).toFixed(3) + ')';
    ctx.lineWidth = 0.5 + rnd() * 1.6;
    ctx.beginPath();
    // Whole sine periods across the width keep the tile seamless.
    const k = 1 + Math.floor(rnd() * 2);
    for (let x = 0; x <= w; x += w / 16) {
      const yy = y + Math.sin((x / w) * Math.PI * 2 * k + phase) * amp;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

/** Oak herringbone. Planks 0.6 x 0.1 m, tile 1.2 m. */
export function herringbone(size) {
  const [c, ctx] = canvas(size);
  const rnd = seeded(11);
  const n = 6;
  const W = size / (2 * n);
  ctx.fillStyle = '#5d4226';
  ctx.fillRect(0, 0, size, size);
  const plank = (x, y, vertical) => {
    const [p, pc] = canvas(Math.ceil(n * W), Math.ceil(W));
    const l = 55 + rnd() * 9;
    pc.fillStyle = hsl(30 + rnd() * 5, 31 + rnd() * 7, l);
    pc.fillRect(0, 0, p.width, p.height);
    grain(pc, rnd, p.width, p.height, 26);
    const e = pc.createLinearGradient(0, 0, 0, p.height);
    e.addColorStop(0, 'rgba(50,28,10,.42)');
    e.addColorStop(0.045, 'rgba(50,28,10,0)');
    e.addColorStop(0.955, 'rgba(50,28,10,0)');
    e.addColorStop(1, 'rgba(50,28,10,.42)');
    pc.fillStyle = e;
    pc.fillRect(0, 0, p.width, p.height);
    pc.fillStyle = 'rgba(50,28,10,.4)';
    pc.fillRect(0, 0, 1.5, p.height);
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.save();
        ctx.translate(x * W + ox, y * W + oy);
        if (vertical) {
          ctx.translate(W, 0);
          ctx.rotate(Math.PI / 2);
        }
        ctx.drawImage(p, 0, 0, n * W, W);
        ctx.restore();
      }
    }
  };
  for (let k = 0; k < 2 * n; k++) {
    plank(k, k, false);
    plank((k + n) % (2 * n), (k + 1 - n + 2 * n) % (2 * n), true);
  }
  return finish(c, 1.2);
}

/** Straight veneer, grain along u. White-ish base so materials can tint it. */
export function veneer(size) {
  const [c, ctx] = canvas(size);
  const rnd = seeded(23);
  ctx.fillStyle = '#efe6da';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 9; i++) {
    const y = rnd() * size;
    const h = size * (0.05 + rnd() * 0.12);
    const g = ctx.createLinearGradient(0, y - h, 0, y + h);
    const a = 0.05 + rnd() * 0.09;
    g.addColorStop(0, 'rgba(80,48,20,0)');
    g.addColorStop(0.5, `rgba(80,48,20,${a})`);
    g.addColorStop(1, 'rgba(80,48,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - h, size, h * 2);
  }
  grain(ctx, rnd, size, size, size * 0.8);
  return finish(c, 1.1);
}

/** Large-format limestone tiles, 0.6 m, 2 x 2 per texture. */
export function limestone(size, { base = [36, 14, 79], grout = '#a59c8c', tile = 0.6, seed = 5 } = {}) {
  const [c, ctx] = canvas(size);
  const rnd = seeded(seed);
  const s = size / 2;
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(i * s, j * s, s, s);
      ctx.clip();
      ctx.fillStyle = hsl(base[0], base[1], base[2] + (rnd() - 0.5) * 3);
      ctx.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 60; k++) {
        const x = i * s + rnd() * s;
        const y = j * s + rnd() * s;
        const r = s * (0.05 + rnd() * 0.25);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const d = rnd() < 0.5;
        g.addColorStop(0, d ? 'rgba(90,76,56,.05)' : 'rgba(255,252,244,.07)');
        g.addColorStop(1, 'rgba(128,118,100,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let k = 0; k < 420; k++) {
        ctx.fillStyle = `rgba(80,68,50,${rnd() * 0.12})`;
        ctx.fillRect(i * s + rnd() * s, j * s + rnd() * s, 1 + rnd() * 2, 1);
      }
      ctx.restore();
    }
  }
  ctx.fillStyle = grout;
  const g = Math.max(1, size * 0.0028);
  for (const p of [0, s]) {
    ctx.fillRect(p, 0, g, size);
    ctx.fillRect(0, p, size, g);
  }
  return finish(c, tile * 2);
}

/** Dark honed stone with a few pale veins. */
export function darkStone(size) {
  const [c, ctx] = canvas(size);
  const rnd = seeded(31);
  ctx.fillStyle = '#35373a';
  ctx.fillRect(0, 0, size, size);
  for (let k = 0; k < 90; k++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = size * (0.04 + rnd() * 0.18);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() < 0.5 ? 'rgba(18,20,22,.22)' : 'rgba(120,122,120,.10)');
    g.addColorStop(1, 'rgba(50,50,50,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let k = 0; k < 14; k++) {
    let x = rnd() * size;
    let y = rnd() * size;
    let a = rnd() * 1.2 + 0.3;
    ctx.strokeStyle = `rgba(214,206,190,${0.06 + rnd() * 0.16})`;
    ctx.lineWidth = 0.5 + rnd() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < 26; i++) {
      a += (rnd() - 0.5) * 0.7;
      x += Math.cos(a) * size * 0.03;
      y += Math.sin(a) * size * 0.03;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return finish(c, 1.4);
}

/** Woven cloth, near white, for tinting. */
export function weave(size) {
  const [c, ctx] = canvas(size);
  const rnd = seeded(41);
  ctx.fillStyle = '#ece8e2';
  ctx.fillRect(0, 0, size, size);
  const step = 4;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const over = (x / step + y / step) % 2 === 0;
      const v = rnd() * 0.14;
      ctx.fillStyle = over ? `rgba(255,255,255,${0.1 + v})` : `rgba(60,48,34,${0.08 + v})`;
      ctx.fillRect(x, y, step - (over ? 0 : 1), step - (over ? 1 : 0));
    }
  }
  return finish(c, 0.22);
}

/** Boucle / wool pile: soft round loops. */
export function wool(size) {
  const [c, ctx] = canvas(size);
  const rnd = seeded(43);
  ctx.fillStyle = '#d9d3c9';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < size * 7; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 2 + rnd() * 3.5;
    for (const ox of [0, -size, size]) {
      ctx.strokeStyle = rnd() < 0.55 ? 'rgba(255,253,248,.35)' : 'rgba(96,84,66,.17)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x + ox, y, r, rnd() * 6, rnd() * 6 + 2.5);
      ctx.stroke();
    }
  }
  return finish(c, 0.3);
}

/** Lime plaster, almost flat. */
export function plaster(size) {
  const [c, ctx] = canvas(size);
  const rnd = seeded(47);
  ctx.fillStyle = '#f6f3ee';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = size * (0.03 + rnd() * 0.12);
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, i % 2 ? 'rgba(120,104,80,.022)' : 'rgba(255,255,255,.05)');
        g.addColorStop(1, 'rgba(200,190,170,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  }
  return finish(c, 2.2);
}

/** Hand-knotted style rug with a quiet Carpathian diamond border. UV 0..1. */
export function rug() {
  const [c, ctx] = canvas(1024, 720);
  const rnd = seeded(53);
  ctx.fillStyle = '#ddd4c3';
  ctx.fillRect(0, 0, 1024, 720);
  ctx.strokeStyle = '#6a5a48';
  ctx.lineWidth = 5;
  ctx.strokeRect(46, 46, 932, 628);
  ctx.lineWidth = 2;
  ctx.strokeRect(112, 112, 800, 496);
  const diamond = (x, y, s, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s, y);
    ctx.lineTo(x, y + s);
    ctx.lineTo(x - s, y);
    ctx.fill();
  };
  const along = (x0, y0, x1, y1, n) => {
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      diamond(x, y, 21, i % 2 ? '#8b4a35' : '#54503f');
      diamond(x, y, 9, '#ddd4c3');
    }
  };
  along(79, 79, 945, 79, 18);
  along(79, 641, 945, 641, 18);
  along(79, 126, 79, 594, 9);
  along(945, 126, 945, 594, 9);
  for (let i = 0; i < 52000; i++) {
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,250,240,.13)' : 'rgba(70,54,36,.12)';
    ctx.fillRect(rnd() * 1024, rnd() * 720, 3, 1.5);
  }
  const t = finish(c, 1, { wrap: false });
  return t;
}

/** Abstract layered ridgelines for the framed prints. UV 0..1. */
export function ridgePrint(seed, palette) {
  const [c, ctx] = canvas(384, 512);
  const rnd = seeded(seed);
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, 384, 512);
  ctx.fillStyle = palette[1];
  ctx.beginPath();
  ctx.arc(110 + rnd() * 160, 150, 42, 0, 7);
  ctx.fill();
  const layers = palette.length - 2;
  for (let i = 0; i < layers; i++) {
    const base = 210 + i * (260 / layers);
    const p1 = rnd() * 6;
    const p2 = rnd() * 6;
    ctx.fillStyle = palette[i + 2];
    ctx.beginPath();
    ctx.moveTo(0, 512);
    for (let x = 0; x <= 384; x += 6) {
      const y = base - Math.sin(x / 75 + p1) * 34 - Math.sin(x / 29 + p2) * 9 - Math.sin(x / 150 + p2) * 30;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(384, 512);
    ctx.fill();
  }
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`;
    ctx.fillRect(rnd() * 384, rnd() * 512, 2, 2);
  }
  return finish(c, 1, { wrap: false });
}

/** Round soft falloff used for the fake light pools. */
export function softDisc() {
  const [c, ctx] = canvas(128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(190,190,190,1)');
  g.addColorStop(0.55, 'rgba(70,70,70,1)');
  g.addColorStop(0.8, 'rgba(16,16,16,1)');
  g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finish(c, 1, { wrap: false });
}
