// High-Resolution Photorealistic PBR Texture, Normal-Map & Material Library (v2)
// Uses 1024px procedural heightfields -> Sobel tangent-space normal maps + MeshPhysicalMaterial clearcoat & fabric sheen

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

function toTex(THREE, canvas, repX = 1, repY = 1, isColor = true, maxAniso = 8) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

// Convert a grayscale height canvas into a true tangent-space RGB Normal Map via Sobel filter
function heightCanvasToNormal(THREE, hCanvas, strength = 2.0, repX = 1, repY = 1, aniso = 8) {
  const w = hCanvas.width;
  const h = hCanvas.height;
  const hCtx = hCanvas.getContext('2d');
  if (!hCtx || typeof hCtx.getImageData !== 'function') {
    return toTex(THREE, hCanvas, repX, repY, false, aniso);
  }
  const src = hCtx.getImageData(0, 0, w, h).data;
  const { canvas: nCanvas, ctx: nCtx } = makeCanvas(w, h);
  const outImg = nCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255.0;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const inv = 1.0 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nCtx.putImageData(outImg, 0, 0);
  return toTex(THREE, nCanvas, repX, repY, false, aniso);
}

// 1. Wide-Plank Satin European White Oak (1024x1024)
function buildOakPBR(THREE, aniso) {
  const S = 1024;
  const { canvas, ctx } = makeCanvas(S, S);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(S, S);

  ctx.fillStyle = '#cbb08d';
  ctx.fillRect(0, 0, S, S);
  hCtx.fillStyle = '#b0b0b0';
  hCtx.fillRect(0, 0, S, S);

  const planks = 9;
  const ph = S / planks;
  let seed = 421;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  for (let row = 0; row < planks; row++) {
    const y = row * ph;
    const j1 = Math.floor(140 + rand() * 320);
    const j2 = Math.min(S - 90, j1 + Math.floor(340 + rand() * 260));
    const pts = [0, j1, j2, S];

    for (let i = 0; i < pts.length - 1; i++) {
      const x0 = pts[i];
      const w = pts[i + 1] - x0;
      const tone = (rand() - 0.5) * 14;
      const r = Math.round(216 + tone);
      const g = Math.round(181 + tone * 0.85);
      const b = Math.round(138 + tone * 0.68);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x0, y, w, ph);

      const hv = Math.round(176 + tone * 0.8);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(x0 + 2, y + 2, w - 4, ph - 4);

      // Cathedral wood grain & fine pores
      const catX = x0 + w * (0.3 + rand() * 0.4);
      const catY = y + ph * (0.25 + rand() * 0.5);
      for (let ring = 1; ring <= 9; ring++) {
        ctx.strokeStyle = `rgba(${152 + Math.round(tone)}, ${122 + Math.round(tone)}, 88, ${0.06 + rand() * 0.07})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse?.(catX, catY, ring * (w * 0.055), ring * (ph * 0.048), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let f = 0; f < 38; f++) {
        const fy = y + rand() * ph;
        ctx.strokeStyle = `rgba(${145 + Math.round(tone)}, ${115 + Math.round(tone)}, 82, ${0.06 + rand() * 0.09})`;
        ctx.lineWidth = 0.7 + rand() * 1.4;
        ctx.beginPath();
        ctx.moveTo(x0, fy);
        ctx.bezierCurveTo(x0 + w * 0.35, fy + (rand() - 0.5) * 6, x0 + w * 0.7, fy + (rand() - 0.5) * 6, x0 + w, fy);
        ctx.stroke();

        hCtx.strokeStyle = 'rgba(128,128,128,0.22)';
        hCtx.lineWidth = 1;
        hCtx.beginPath();
        hCtx.moveTo(x0, fy);
        hCtx.lineTo(x0 + w, fy);
        hCtx.stroke();
      }
      if (x0 > 0) {
        ctx.fillStyle = 'rgba(92,68,45,0.42)';
        ctx.fillRect(x0 - 1.5, y, 2.5, ph);
        hCtx.fillStyle = '#2a2a2a';
        hCtx.fillRect(x0 - 2, y, 3.5, ph);
      }
    }
    ctx.fillStyle = 'rgba(86,64,42,0.46)';
    ctx.fillRect(0, y, S, 2.2);
    hCtx.fillStyle = '#242424';
    hCtx.fillRect(0, y, S, 3.5);
  }

  return {
    map: toTex(THREE, canvas, 3.5, 3.5, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 1.35, 3.5, 3.5, aniso)
  };
}

// 2. Bookmatched Vertical-Grain American Walnut (1024x1024) + Chevron Front Door variant
function buildWalnutPBR(THREE, aniso, withChevron = false) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(S, S);

  ctx.fillStyle = '#6c452b';
  ctx.fillRect(0, 0, S, S);
  hCtx.fillStyle = '#9a9a9a';
  hCtx.fillRect(0, 0, S, S);

  let s = 319;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);

  for (let i = 0; i < 240; i++) {
    const x = rnd() * S;
    const w = 0.8 + rnd() * 4.5;
    const dark = rnd() > 0.44;
    ctx.fillStyle = dark
      ? `rgba(42, 23, 12, ${0.12 + rnd() * 0.22})`
      : `rgba(148, 100, 65, ${0.09 + rnd() * 0.16})`;
    ctx.fillRect(x, 0, w, S);

    hCtx.fillStyle = dark ? 'rgba(110,110,110,0.35)' : 'rgba(175,175,175,0.25)';
    hCtx.fillRect(x, 0, w, S);
  }
  // Subtle cathedral walnut figure waves
  for (let c = 0; c < 6; c++) {
    const cx = (c + 0.5) * (S / 6);
    const cy = S * (0.25 + rnd() * 0.5);
    for (let r = 1; r <= 7; r++) {
      ctx.strokeStyle = 'rgba(40, 21, 10, 0.12)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse?.(cx, cy, r * 6, r * 36, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (withChevron) {
    // Diagonal architectural V-grooves seen on 218 109th front entry door (photo 06!)
    ctx.strokeStyle = '#26140a';
    ctx.lineWidth = 5;
    hCtx.strokeStyle = '#181818';
    hCtx.lineWidth = 7;
    for (const [y0, y1] of [[110, 220], [240, 145], [340, 435]]) {
      for (const target of [ctx, hCtx]) {
        target.beginPath();
        target.moveTo(0, y0);
        target.lineTo(S, y1);
        target.stroke();
      }
    }
  }

  const rep = withChevron ? 1 : 1.4;
  return {
    map: toTex(THREE, canvas, rep, rep, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, withChevron ? 2.4 : 0.9, rep, rep, aniso)
  };
}

// 3. James Hardie 8" Smooth Lap Siding — SW 9170 Acier (Cool Light Silver-Grey)
function buildLapSidingPBR(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(512, 512);
  const courses = 12;
  const ch = 512 / courses;

  for (let i = 0; i < courses; i++) {
    const y = i * ch;
    const grad = ctx.createLinearGradient(0, y, 0, y + ch);
    grad.addColorStop(0, '#9fa6ae');
    grad.addColorStop(0.16, '#adb4bc');
    grad.addColorStop(0.88, '#b4bbc3');
    grad.addColorStop(1.0, '#78808a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 512, ch);
    ctx.fillStyle = 'rgba(26,30,36,0.72)';
    ctx.fillRect(0, y + ch - 2.5, 512, 2.5);

    const hGrad = hCtx.createLinearGradient(0, y, 0, y + ch);
    hGrad.addColorStop(0, '#626262');
    hGrad.addColorStop(0.9, '#dadada');
    hGrad.addColorStop(1.0, '#181818');
    hCtx.fillStyle = hGrad;
    hCtx.fillRect(0, y, 512, ch);
  }
  return {
    map: toTex(THREE, canvas, 2, 1.3, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 2.2, 2, 1.3, aniso)
  };
}

// 4. James Hardie Architectural Panels — Cool Charcoal-Slate Grey (2nd Floor Central Facade)
function buildBlackFoxPBR(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(512, 512);
  ctx.fillStyle = '#525862';
  ctx.fillRect(0, 0, 512, 512);
  hCtx.fillStyle = '#b8b8b8';
  hCtx.fillRect(0, 0, 512, 512);

  const splits = [0, 170, 341, 512];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const d = ((r * 5 + c) % 3 - 1) * 3;
      ctx.fillStyle = `rgb(${84 + d}, ${90 + d}, ${99 + d})`;
      ctx.fillRect(splits[c] + 3, splits[r] + 3, splits[c + 1] - splits[c] - 6, splits[r + 1] - splits[r] - 6);
    }
  }
  ctx.fillStyle = '#181b20';
  hCtx.fillStyle = '#181818';
  for (const p of [0, 170, 341]) {
    ctx.fillRect(p, 0, 4.5, 512);
    ctx.fillRect(0, p, 512, 4.5);
    hCtx.fillRect(p, 0, 5, 512);
    hCtx.fillRect(0, p, 512, 5);
  }
  return {
    map: toTex(THREE, canvas, 0.55, 0.68, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 1.8, 0.55, 0.68, aniso)
  };
}

// 5. Resysta C29 Dark Taupe Wood Boards
function buildResystaPBR(THREE, aniso, horizontal = false) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(512, 512);
  const boards = 16;
  const bw = 512 / boards;
  let s = 23;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);

  for (let i = 0; i < boards; i++) {
    const tone = (rnd() - 0.5) * 18;
    const r = Math.round(125 + tone);
    const g = Math.round(92 + tone * 0.76);
    const b = Math.round(68 + tone * 0.56);
    if (!horizontal) {
      const x = i * bw;
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, 0, bw, 512);
      for (let k = 0; k < 18; k++) {
        ctx.fillStyle = `rgba(54,35,22,${0.06 + rnd() * 0.09})`;
        ctx.fillRect(x + rnd() * bw, 0, 1.2, 512);
      }
      ctx.fillStyle = '#251810';
      ctx.fillRect(x, 0, 2.5, 512);
      hCtx.fillStyle = '#c2c2c2';
      hCtx.fillRect(x + 3, 0, bw - 3, 512);
      hCtx.fillStyle = '#202020';
      hCtx.fillRect(x, 0, 3, 512);
    } else {
      const y = i * bw;
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, y, 512, bw);
      ctx.fillStyle = '#251810';
      ctx.fillRect(0, y, 512, 2.5);
      hCtx.fillStyle = '#c2c2c2';
      hCtx.fillRect(0, y + 3, 512, bw - 3);
      hCtx.fillStyle = '#202020';
      hCtx.fillRect(0, y, 512, 3);
    }
  }
  return {
    map: toTex(THREE, canvas, 2.4, 1.6, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 2.0, 2.4, 1.6, aniso)
  };
}

// 6. Norstone Planc — Platinum Lavastone Split-Face Ashlar (Deep Normal Relief!)
function buildLavastonePBR(THREE, aniso) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(S, S);
  let y = 0;
  let s = 99;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);

  while (y < S) {
    const h = 20 + Math.floor(rnd() * 20);
    let x = 0;
    while (x < S) {
      const w = 90 + Math.floor(rnd() * 135);
      const base = 182 + Math.round((rnd() - 0.5) * 30);
      ctx.fillStyle = `rgb(${base + 3}, ${base + 1}, ${base - 4})`;
      ctx.fillRect(x, y, w, h);

      const hv = 115 + Math.round((rnd() - 0.5) * 95);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(x + 1, y + 1, w - 2, h - 2);

      for (let st = 0; st < 8; st++) {
        const sy = y + rnd() * h;
        ctx.fillStyle = `rgba(98,94,88,${0.07 + rnd() * 0.1})`;
        ctx.fillRect(x + 2, sy, w - 4, 1.5);
        hCtx.fillStyle = 'rgba(80,80,80,0.35)';
        hCtx.fillRect(x + 2, sy, w - 4, 1.5);
      }
      ctx.strokeStyle = 'rgba(72,69,65,0.65)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(x, y, w, h);
      hCtx.strokeStyle = '#161616';
      hCtx.lineWidth = 2.2;
      hCtx.strokeRect(x, y, w, h);
      x += w;
    }
    y += h;
  }
  return {
    map: toTex(THREE, canvas, 1.4, 2.2, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 2.8, 1.4, 2.2, aniso)
  };
}

// 7. Calacatta Veined Quartz + Warm Taupe Large-Format Spa Porcelain + Ribbed Spa Tile
function buildCalacattaQuartz(THREE, aniso) {
  const S = 1024;
  const { canvas, ctx } = makeCanvas(S, S);
  ctx.fillStyle = '#f4f2ee';
  ctx.fillRect(0, 0, S, S);
  let s = 701;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);

  for (let v = 0; v < 22; v++) {
    const warm = v % 4 === 0;
    ctx.strokeStyle = warm
      ? `rgba(182, 158, 122, ${0.1 + rnd() * 0.12})`
      : `rgba(146, 144, 142, ${0.11 + rnd() * 0.18})`;
    ctx.lineWidth = 0.8 + rnd() * 4.2;
    ctx.beginPath();
    let x = rnd() * S;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < S) {
      y += 48;
      x += (rnd() - 0.43) * 75;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return toTex(THREE, canvas, 1.4, 1.4, true, aniso);
}

function buildPorcelainSlabPBR(THREE, aniso, toneHex = '#6d6561') {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(S, S);
  ctx.fillStyle = toneHex;
  ctx.fillRect(0, 0, S, S);
  hCtx.fillStyle = '#c8c8c8';
  hCtx.fillRect(0, 0, S, S);

  let s = 509;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);

  ctx.strokeStyle = 'rgba(42,38,36,0.42)';
  ctx.lineWidth = 2;
  hCtx.strokeStyle = '#383838';
  hCtx.lineWidth = 3;
  for (const target of [ctx, hCtx]) {
    target.strokeRect(0, 0, 256, 256);
    target.strokeRect(256, 0, 256, 256);
    target.strokeRect(0, 256, 256, 256);
    target.strokeRect(256, 256, 256, 256);
  }
  for (let v = 0; v < 24; v++) {
    ctx.strokeStyle = `rgba(222, 216, 208, ${0.08 + rnd() * 0.15})`;
    ctx.lineWidth = 0.7 + rnd() * 1.6;
    ctx.beginPath();
    let x = rnd() * S, y = rnd() * S;
    ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += (rnd() - 0.5) * 95;
      y += (rnd() - 0.5) * 95;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return {
    map: toTex(THREE, canvas, 1.3, 1.8, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 1.5, 1.3, 1.8, aniso)
  };
}

function buildRibbedSpaTilePBR(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(256, 256);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(256, 256);
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? '#9c8c7c' : '#857667';
    ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = '#65584c';
    ctx.fillRect(x + 4, 0, 2, 256);

    hCtx.fillStyle = '#dcdcdc';
    hCtx.fillRect(x, 0, 4, 256);
    hCtx.fillStyle = '#383838';
    hCtx.fillRect(x + 4, 0, 2, 256);
  }
  return {
    map: toTex(THREE, canvas, 3, 2, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 2.4, 3, 2, aniso)
  };
}

// 8. Fabrics & Rugs (Cream Bouclé, Plush Shag Rug, Dining Geometric Wallpaper, Grasscloth)
function buildBouclePBR(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(256, 256);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(256, 256);
  ctx.fillStyle = '#eee9e0';
  ctx.fillRect(0, 0, 256, 256);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, 256, 256);
  let s = 44;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 3200; i++) {
    const x = rnd() * 256, y = rnd() * 256;
    const v = 224 + Math.round((rnd() - 0.5) * 26);
    ctx.fillStyle = `rgb(${v},${v - 4},${v - 11})`;
    ctx.fillRect(x, y, 2.5, 2.5);
    const hv = Math.round(90 + rnd() * 140);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, 2.5, 2.5);
  }
  return {
    map: toTex(THREE, canvas, 6, 6, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 1.8, 6, 6, aniso)
  };
}

function buildShagRugPBR(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(512, 512);
  ctx.fillStyle = '#e7dfd3';
  ctx.fillRect(0, 0, 512, 512);
  hCtx.fillStyle = '#787878';
  hCtx.fillRect(0, 0, 512, 512);
  let s = 812;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 4200; i++) {
    const x = rnd() * 512, y = rnd() * 512;
    const ang = rnd() * Math.PI * 2;
    const len = 5 + rnd() * 9;
    const v = 218 + Math.round((rnd() - 0.5) * 34);
    ctx.strokeStyle = `rgb(${v},${v - 7},${v - 16})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    const hv = Math.round(70 + rnd() * 170);
    hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.lineWidth = 2.2;
    hCtx.beginPath();
    hCtx.moveTo(x, y);
    hCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    hCtx.stroke();
  }
  return {
    map: toTex(THREE, canvas, 3, 3, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 2.2, 3, 3, aniso)
  };
}

function buildDiningWallpaper(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(256, 256);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(256, 256);
  ctx.fillStyle = '#c5ae91';
  ctx.fillRect(0, 0, 256, 256);
  hCtx.fillStyle = '#909090';
  hCtx.fillRect(0, 0, 256, 256);

  const cell = 32;
  for (let gy = 0; gy < 256; gy += cell) {
    for (let gx = 0; gx < 256; gx += cell) {
      const alt = ((gx + gy) / cell) % 2 === 0;
      ctx.fillStyle = alt ? '#b59a7a' : '#d2be9f';
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + cell, gy);
      ctx.lineTo(gx + cell * 0.5, gy + cell * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = alt ? '#ccb596' : '#a78b6b';
      ctx.beginPath();
      ctx.moveTo(gx, gy + cell);
      ctx.lineTo(gx + cell, gy + cell);
      ctx.lineTo(gx + cell * 0.5, gy + cell * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(244,236,225,0.48)';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx + 1, gy + 1, cell - 2, cell - 2);
      hCtx.strokeStyle = '#d8d8d8';
      hCtx.strokeRect(gx + 1, gy + 1, cell - 2, cell - 2);
    }
  }
  return {
    map: toTex(THREE, canvas, 4, 3, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 1.1, 4, 3, aniso)
  };
}

function buildGrasscloth(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(256, 256);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(256, 256);
  ctx.fillStyle = '#ab957c';
  ctx.fillRect(0, 0, 256, 256);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, 256, 256);
  let s = 88;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let y = 0; y < 256; y += 2) {
    const d = Math.round((rnd() - 0.5) * 22);
    ctx.fillStyle = `rgb(${171 + d}, ${149 + d}, ${124 + d})`;
    ctx.fillRect(0, y, 256, 1.6);
    const hv = 128 + d * 2;
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(0, y, 256, 1.6);
  }
  return {
    map: toTex(THREE, canvas, 3, 3, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 1.4, 3, 3, aniso)
  };
}

// 9. Staging Artworks & Samsung Frame TV Mountain-Lake Reflection (matches photos 06, 07, 18, 28, 35!)
function buildMountainLakeTV(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(512, 288);
  // Crisp alpine blue sky
  const sky = ctx.createLinearGradient(0, 0, 0, 140);
  sky.addColorStop(0, '#2e6ec4');
  sky.addColorStop(1, '#8ec2f2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 150);

  // Dolomite/Cascade jagged limestone peaks
  ctx.fillStyle = '#9aa3b2';
  ctx.beginPath();
  ctx.moveTo(0, 145);
  for (const [px, py] of [[55, 88], [115, 112], [185, 52], [250, 95], [335, 44], [410, 82], [470, 62], [512, 118], [512, 145]]) {
    ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Golden autumn larch forest band along shoreline
  for (let x = 0; x < 512; x += 6) {
    const h = 18 + ((x * 17) % 24);
    ctx.fillStyle = x % 12 === 0 ? '#d9821e' : (x % 18 === 0 ? '#2e5834' : '#e6a329');
    ctx.fillRect(x, 146 - h, 7, h);
  }

  // Mirror lake reflection below y=146
  const lake = ctx.createLinearGradient(0, 146, 0, 288);
  lake.addColorStop(0, '#c8872e');
  lake.addColorStop(0.28, '#3b79a8');
  lake.addColorStop(1, '#184478');
  ctx.fillStyle = lake;
  ctx.fillRect(0, 146, 512, 142);

  // Ripples
  ctx.strokeStyle = 'rgba(255,220,150,0.22)';
  for (let y = 152; y < 284; y += 5) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  return toTex(THREE, canvas, 1, 1, true, aniso);
}

function buildAbstractNavyOchreArt(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(256, 340);
  ctx.fillStyle = '#edeae4';
  ctx.fillRect(0, 0, 256, 340);
  // Expressive navy, charcoal & warm ochre blocks matching 06-office-entry.jpg & 09-greatroom-stairs.jpg!
  const blocks = [
    ['#c99364', 28, 36, 95, 150],
    ['#1d2d44', 110, 54, 112, 175],
    ['#364966', 75, 130, 115, 120],
    ['#9e683c', 45, 220, 130, 82],
    ['#181c24', 142, 85, 68, 135]
  ];
  for (const [col, x, y, w, h] of blocks) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  }
  ctx.strokeStyle = '#181a1f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(42, 60);
  ctx.lineTo(68, 290);
  ctx.lineTo(195, 255);
  ctx.moveTo(130, 48);
  ctx.lineTo(175, 280);
  ctx.stroke();
  return toTex(THREE, canvas, 1, 1, true, aniso);
}

// 10. Roof Shingles, Wet Brushed Concrete Driveway, Retaining Stone, Lawn & Cedar Fence
function buildRoofShinglesPBR(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(512, 512);
  ctx.fillStyle = '#2b2e33';
  ctx.fillRect(0, 0, 512, 512);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, 512, 512);
  let s = 613;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);

  const ch = 32;
  for (let y = 0; y < 512; y += ch) {
    let x = -Math.floor(rnd() * 40);
    while (x < 512) {
      const w = 44 + Math.floor(rnd() * 32);
      const v = 40 + Math.round((rnd() - 0.5) * 14);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(x, y, w - 1, ch - 2);
      ctx.fillStyle = '#16181b';
      ctx.fillRect(x, y + ch - 2.5, w, 2.5);

      const hv = 105 + Math.round(rnd() * 75);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(x, y, w - 2, ch - 3);
      hCtx.fillStyle = '#202020';
      hCtx.fillRect(x, y + ch - 3, w, 3);
      x += w;
    }
  }
  return {
    map: toTex(THREE, canvas, 6, 4, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 2.0, 6, 4, aniso)
  };
}

function buildBrushedConcretePBR(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(512, 512);
  ctx.fillStyle = '#c4c1ba';
  ctx.fillRect(0, 0, 512, 512);
  hCtx.fillStyle = '#a8a8a8';
  hCtx.fillRect(0, 0, 512, 512);
  let s = 211;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);

  for (let i = 0; i < 1600; i++) {
    const v = 186 + Math.round((rnd() - 0.5) * 24);
    ctx.fillStyle = `rgba(${v},${v - 1},${v - 4},0.32)`;
    ctx.fillRect(rnd() * 512, rnd() * 512, 16, 1.5);
  }
  // Architectural expansion saw-cuts
  ctx.strokeStyle = 'rgba(90,88,84,0.55)';
  ctx.lineWidth = 2.5;
  hCtx.strokeStyle = '#282828';
  hCtx.lineWidth = 3.5;
  for (const p of [0, 256]) {
    for (const target of [ctx, hCtx]) {
      target.beginPath();
      target.moveTo(p, 0);
      target.lineTo(p, 512);
      target.moveTo(0, p);
      target.lineTo(512, p);
      target.stroke();
    }
  }
  return {
    map: toTex(THREE, canvas, 3.5, 5.5, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 1.6, 3.5, 5.5, aniso)
  };
}

function buildRetainingBlocksPBR(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(512, 256);
  const { canvas: hCanvas, ctx: hCtx } = makeCanvas(512, 256);
  ctx.fillStyle = '#6c6e71';
  ctx.fillRect(0, 0, 512, 256);
  hCtx.fillStyle = '#a0a0a0';
  hCtx.fillRect(0, 0, 512, 256);
  let s = 123;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const rh = 64;
  for (let r = 0; r < 4; r++) {
    const off = (r % 2) * 48;
    for (let x = -off; x < 512; x += 96) {
      const v = 104 + Math.round((rnd() - 0.5) * 24);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      ctx.fillRect(x + 2, r * rh + 2, 92, rh - 4);
      ctx.strokeStyle = '#383a3d';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 1, r * rh + 1, 94, rh - 2);

      const hv = 135 + Math.round((rnd() - 0.5) * 65);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(x + 3, r * rh + 3, 90, rh - 6);
      hCtx.strokeStyle = '#1c1c1c';
      hCtx.lineWidth = 3;
      hCtx.strokeRect(x + 1, r * rh + 1, 94, rh - 2);
    }
  }
  return {
    map: toTex(THREE, canvas, 5, 1.2, true, aniso),
    normalMap: heightCanvasToNormal(THREE, hCanvas, 2.5, 5, 1.2, aniso)
  };
}

function buildLawnTexture(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#3a6628';
  ctx.fillRect(0, 0, 512, 512);
  let s = 999;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92,148,56,0.14)' : 'rgba(34,72,22,0.13)';
    ctx.fillRect(i * 64, 0, 64, 512);
  }
  for (let i = 0; i < 5500; i++) {
    const g = 90 + Math.round(rnd() * 52);
    ctx.fillStyle = `rgb(${Math.round(g * 0.54)}, ${g}, ${Math.round(g * 0.35)})`;
    ctx.fillRect(rnd() * 512, rnd() * 512, 1.8, 3.0);
  }
  return toTex(THREE, canvas, 12, 12, true, aniso);
}

function buildCedarFence(THREE, aniso) {
  const { canvas, ctx } = makeCanvas(256, 256);
  const bw = 256 / 12;
  let s = 77;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 12; i++) {
    const d = Math.round((rnd() - 0.5) * 24);
    ctx.fillStyle = `rgb(${164 + d}, ${118 + Math.round(d * 0.8)}, ${79 + Math.round(d * 0.6)})`;
    ctx.fillRect(i * bw, 0, bw - 1.5, 256);
    ctx.fillStyle = '#4a301d';
    ctx.fillRect((i + 1) * bw - 1.5, 0, 1.5, 256);
  }
  ctx.fillStyle = 'rgba(112,76,46,0.48)';
  ctx.fillRect(0, 14, 256, 10);
  ctx.fillRect(0, 224, 256, 12);
  return toTex(THREE, canvas, 6, 1, true, aniso);
}

// Soft Contact-Shadow Ambient Occlusion Decal Material
function buildContactShadowTex(THREE) {
  const { canvas, ctx } = makeCanvas(128, 128);
  if (typeof ctx.createRadialGradient === 'function') {
    const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
    g.addColorStop(0, 'rgba(10, 12, 16, 0.42)');
    g.addColorStop(0.65, 'rgba(10, 12, 16, 0.18)');
    g.addColorStop(1, 'rgba(10, 12, 16, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createMaterials(THREE, renderer) {
  const aniso = Math.min(16, renderer.capabilities.getMaxAnisotropy() || 8);

  const oak = buildOakPBR(THREE, aniso);
  const walnut = buildWalnutPBR(THREE, aniso, false);
  const walnutDoor = buildWalnutPBR(THREE, aniso, true);
  const lap = buildLapSidingPBR(THREE, aniso);
  const blackFox = buildBlackFoxPBR(THREE, aniso);
  const resystaV = buildResystaPBR(THREE, aniso, false);
  const resystaH = buildResystaPBR(THREE, aniso, true);
  const lavastone = buildLavastonePBR(THREE, aniso);
  const quartzMap = buildCalacattaQuartz(THREE, aniso);
  const porcelainDark = buildPorcelainSlabPBR(THREE, aniso, '#6b635f');
  const porcelainSpa = buildPorcelainSlabPBR(THREE, aniso, '#9e958d');
  const ribbedSpa = buildRibbedSpaTilePBR(THREE, aniso);
  const boucle = buildBouclePBR(THREE, aniso);
  const shag = buildShagRugPBR(THREE, aniso);
  const diningWP = buildDiningWallpaper(THREE, aniso);
  const grasscloth = buildGrasscloth(THREE, aniso);
  const shingles = buildRoofShinglesPBR(THREE, aniso);
  const concrete = buildBrushedConcretePBR(THREE, aniso);
  const retaining = buildRetainingBlocksPBR(THREE, aniso);
  const lawnMap = buildLawnTexture(THREE, aniso);
  const cedarMap = buildCedarFence(THREE, aniso);
  const tvMountainMap = buildMountainLakeTV(THREE, aniso);
  const abstractArtMap = buildAbstractNavyOchreArt(THREE, aniso);
  const shadowTex = buildContactShadowTex(THREE);

  // Load Ultra-High-Resolution 1.5K/1K PBR Textures & Rectified Real Artworks when running in Browser!
  const loader = THREE.TextureLoader ? new THREE.TextureLoader() : null;
  const loadTex = (url, rx = 1, ry = 1, srgb = true, fallback = null) => {
    if (!loader) return fallback;
    const t = loader.load(url);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (srgb && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    return t;
  };

  // High-resolution floor & stair oak maps
  const oakAlbedo = loadTex('assets/textures/oak_albedo.jpg', 5.5, 6.5, true, oak.map);
  const oakNormal = loadTex('assets/textures/oak_normal.jpg', 5.5, 6.5, false, oak.normalMap);
  const oakRough = loadTex('assets/textures/oak_roughness.jpg', 5.5, 6.5, false, null);

  // Single-board wide oak scale for Stair Treads, Risers & Bridge Cap (no tiny plank tiling!)
  const oakTreadAlbedo = loadTex('assets/textures/oak_albedo.jpg', 0.42, 0.16, true, oak.map);
  const oakTreadNormal = loadTex('assets/textures/oak_normal.jpg', 0.42, 0.16, false, oak.normalMap);

  // American Natural Walnut 1K PBR
  const walnutAlbedo = loadTex('assets/textures/walnut_albedo.jpg', 1.6, 1.6, true, walnut.map);
  const walnutNormal = loadTex('assets/textures/walnut_normal.jpg', 1.6, 1.6, false, walnut.normalMap);
  const walnutRough = loadTex('assets/textures/walnut_roughness.jpg', 1.6, 1.6, false, null);

  // Calacatta & Porcelain 1K PBR
  const calacattaHi = loadTex('assets/textures/calacatta_albedo.jpg', 1.5, 1.5, true, quartzMap);
  const porcDarkAlbedo = loadTex('assets/textures/porcelain_dark_albedo.jpg', 1.8, 2.2, true, porcelainDark.map);
  const porcDarkNormal = loadTex('assets/textures/porcelain_dark_normal.jpg', 1.8, 2.2, false, porcelainDark.normalMap);
  const porcSpaAlbedo = loadTex('assets/textures/porcelain_spa_albedo.jpg', 2.2, 2.2, true, porcelainSpa.map);

  // Exterior Lavastone, Resysta, Grey Architectural Panels, Acier Lap & Shingles 1K PBR
  const lavaAlbedo = loadTex('assets/textures/lavastone_albedo.jpg', 1.5, 3.2, true, lavastone.map);
  const lavaNormal = loadTex('assets/textures/lavastone_normal.jpg', 1.5, 3.2, false, lavastone.normalMap);
  const resVAlbedo = loadTex('assets/textures/resysta_albedo.jpg', 3.4, 1.8, true, resystaV.map);
  const resVNormal = loadTex('assets/textures/resysta_normal.jpg', 3.4, 1.8, false, resystaV.normalMap);
  const blackFoxAlbedo = loadTex('assets/textures/blackfox_albedo.jpg', 1.15, 0.95, true, blackFox.map);
  const blackFoxNormal = loadTex('assets/textures/blackfox_normal.jpg', 1.15, 0.95, false, blackFox.normalMap);
  const acierAlbedo = loadTex('assets/textures/acier_albedo.jpg', 2.0, 1.35, true, lap.map);
  const acierNormal = loadTex('assets/textures/acier_normal.jpg', 2.0, 1.35, false, lap.normalMap);
  const shingleAlbedo = loadTex('assets/textures/shingle_albedo.jpg', 7.0, 5.0, true, shingles.map);
  const shingleNormal = loadTex('assets/textures/shingle_normal.jpg', 7.0, 5.0, false, shingles.normalMap);

  // Bouclé, High-Pile Shag & Botanical Wallpaper 1K PBR
  const boucleAlbedo = loadTex('assets/textures/boucle_albedo.jpg', 4.5, 4.5, true, boucle.map);
  const boucleNormal = loadTex('assets/textures/boucle_normal.jpg', 4.5, 4.5, false, boucle.normalMap);
  const shagAlbedo = loadTex('assets/textures/shag_albedo.jpg', 4.0, 4.0, true, shag.map);
  const shagNormal = loadTex('assets/textures/shag_normal.jpg', 4.0, 4.0, false, shag.normalMap);
  const botanicalAlbedo = loadTex('assets/textures/wallpaper_botanical.jpg', 2.8, 1.8, true, diningWP.map);
  const botanicalNormal = loadTex('assets/textures/wallpaper_botanical_normal.jpg', 2.8, 1.8, false, diningWP.normalMap);

  // Concrete & Lawn 1K PBR
  const concAlbedo = loadTex('assets/textures/concrete_albedo.jpg', 3.5, 4.5, true, concrete.map);
  const concNormal = loadTex('assets/textures/concrete_normal.jpg', 3.5, 4.5, false, concrete.normalMap);
  const concRough = loadTex('assets/textures/concrete_roughness.jpg', 3.5, 4.5, false, null);
  const lawnAlbedo = loadTex('assets/textures/lawn_albedo.jpg', 9.0, 9.0, true, lawnMap);
  const lawnNormal = loadTex('assets/textures/lawn_normal.jpg', 9.0, 9.0, false, null);

  // Real Perspective-Rectified Artworks & Frame TV from 218 109th Ave SE Photos!
  const tvRealTex = loadTex('assets/textures/art_tv_mountain.jpg', 1, 1, true, tvMountainMap);
  const greatRoomArtTex = loadTex('assets/textures/art_great_room.jpg', 1, 1, true, abstractArtMap);
  const shelfArtTex = loadTex('assets/textures/art_shelf_panoramic.jpg', 1, 1, true, abstractArtMap);
  const primaryAgateTex = loadTex('assets/textures/art_primary_agate.jpg', 1, 1, true, abstractArtMap);

  const Vec2 = THREE.Vector2 || class { constructor(x, y) { this.x = x; this.y = y; } };

  return {
    // Exterior PBR Cladding
    sidingAcier: new THREE.MeshStandardMaterial({
      map: acierAlbedo,
      normalMap: acierNormal,
      normalScale: new Vec2(1.05, 1.05),
      roughness: 0.56,
      metalness: 0.05
    }),
    panelBlackFox: new THREE.MeshStandardMaterial({
      map: blackFoxAlbedo,
      normalMap: blackFoxNormal,
      normalScale: new Vec2(1.15, 1.15),
      roughness: 0.52,
      metalness: 0.08
    }),
    resystaVert: new THREE.MeshStandardMaterial({
      map: resVAlbedo,
      normalMap: resVNormal,
      normalScale: new Vec2(1.15, 1.15),
      roughness: 0.52,
      metalness: 0.04
    }),
    resystaSoffit: new THREE.MeshStandardMaterial({
      map: resystaH.map,
      normalMap: resystaH.normalMap,
      normalScale: new Vec2(0.75, 0.75),
      roughness: 0.44,
      metalness: 0.05
    }),
    lavastone: new THREE.MeshStandardMaterial({
      map: lavaAlbedo,
      normalMap: lavaNormal,
      normalScale: new Vec2(1.65, 1.65),
      roughness: 0.78,
      metalness: 0.04
    }),
    tricornBlack: new THREE.MeshStandardMaterial({
      color: 0x17191c,
      roughness: 0.28,
      metalness: 0.58
    }),
    charcoalCabinetBack: new THREE.MeshStandardMaterial({
      color: 0x1d1e22,
      roughness: 0.72,
      metalness: 0.08
    }),
    sectionCap: new THREE.MeshStandardMaterial({
      color: 0x262a31,
      roughness: 0.85,
      metalness: 0.05
    }),
    roofShingle: new THREE.MeshStandardMaterial({
      map: shingleAlbedo,
      normalMap: shingleNormal,
      normalScale: new Vec2(1.2, 1.2),
      roughness: 0.82,
      metalness: 0.05
    }),

    // Architectural Glass, Tempered Glass Edges, Mirrors & Emissive Lights
    clearGlass: new THREE.MeshPhysicalMaterial({
      color: 0xd8eaf6,
      transparent: true,
      opacity: 0.22,
      roughness: 0.03,
      metalness: 0.1,
      reflectivity: 0.96,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      side: THREE.DoubleSide,
      depthWrite: false
    }),
    railingGlass: new THREE.MeshPhysicalMaterial({
      color: 0xe3f2ee,
      transparent: true,
      opacity: 0.26,
      roughness: 0.02,
      metalness: 0.06,
      reflectivity: 0.98,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      side: THREE.DoubleSide,
      depthWrite: false
    }),
    glassEdgeTint: new THREE.MeshPhysicalMaterial({
      color: 0x8fc4b6,
      transparent: true,
      opacity: 0.68,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0
    }),
    mirrorSurface: new THREE.MeshStandardMaterial({
      color: 0xf4f7fa,
      roughness: 0.02,
      metalness: 0.97
    }),
    frostedGlass: new THREE.MeshPhysicalMaterial({
      color: 0xeaf0f5,
      transparent: true,
      opacity: 0.76,
      roughness: 0.35,
      metalness: 0.05,
      side: THREE.DoubleSide
    }),
    smokedGlass: new THREE.MeshPhysicalMaterial({
      color: 0x2f2722,
      transparent: true,
      opacity: 0.52,
      roughness: 0.05,
      metalness: 0.25,
      clearcoat: 0.95,
      side: THREE.DoubleSide
    }),
    sheerLinen: new THREE.MeshPhysicalMaterial({
      color: 0xfaf6ee,
      transparent: true,
      opacity: 0.82,
      roughness: 0.92,
      sheen: 0.65,
      side: THREE.DoubleSide
    }),
    garageFrostedLit: new THREE.MeshStandardMaterial({
      color: 0xedd7ac,
      emissive: 0xffba60,
      emissiveIntensity: 0.92,
      roughness: 0.32,
      metalness: 0.05
    }),
    warmLedGlow: new THREE.MeshStandardMaterial({
      color: 0xfff6e5,
      emissive: 0xffc272,
      emissiveIntensity: 2.25,
      roughness: 0.16
    }),
    coveGlow: new THREE.MeshStandardMaterial({
      color: 0xfff7e8,
      emissive: 0xffce86,
      emissiveIntensity: 1.6,
      roughness: 0.22
    }),
    flameGlow: new THREE.MeshStandardMaterial({
      color: 0xffbe55,
      emissive: 0xff721a,
      emissiveIntensity: 2.75,
      roughness: 0.14,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide
    }),
    blueEmbers: new THREE.MeshStandardMaterial({
      color: 0x3d88ff,
      emissive: 0x1f66ff,
      emissiveIntensity: 2.25,
      roughness: 0.18
    }),

    // Interior Satin Floors, Stair Treads, Trim, Millwork & Stone
    whiteOakFloor: new THREE.MeshPhysicalMaterial({
      map: oakAlbedo,
      normalMap: oakNormal,
      roughnessMap: oakRough,
      normalScale: new Vec2(0.65, 0.65),
      roughness: 0.36,
      metalness: 0.02,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24
    }),
    whiteOakTread: new THREE.MeshPhysicalMaterial({
      map: oakTreadAlbedo,
      normalMap: oakTreadNormal,
      normalScale: new Vec2(0.55, 0.55),
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22
    }),
    bedroomCarpet: new THREE.MeshStandardMaterial({
      map: boucleAlbedo,
      color: 0xd8d1c6,
      normalMap: boucleNormal,
      normalScale: new Vec2(0.55, 0.55),
      roughness: 0.94,
      metalness: 0.0
    }),
    bathTile: new THREE.MeshPhysicalMaterial({
      map: porcSpaAlbedo,
      normalMap: porcelainSpa.normalMap,
      normalScale: new Vec2(0.45, 0.45),
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.52,
      clearcoatRoughness: 0.16
    }),
    ribbedSpaTile: new THREE.MeshStandardMaterial({
      map: ribbedSpa.map,
      normalMap: ribbedSpa.normalMap,
      normalScale: new Vec2(1.25, 1.25),
      roughness: 0.54,
      metalness: 0.04
    }),
    garageEpoxy: new THREE.MeshPhysicalMaterial({
      color: 0x8e9297,
      roughness: 0.28,
      metalness: 0.06,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2
    }),
    wallWhite: new THREE.MeshStandardMaterial({
      color: 0xf8f5ef,
      emissive: 0x2c261f,
      emissiveIntensity: 0.13,
      roughness: 0.8,
      metalness: 0.01
    }),
    trimWhite: new THREE.MeshPhysicalMaterial({
      color: 0xfdfcf9,
      emissive: 0x2a251f,
      emissiveIntensity: 0.11,
      roughness: 0.3,
      metalness: 0.02,
      clearcoat: 0.32,
      clearcoatRoughness: 0.26
    }),
    toeKickGrey: new THREE.MeshStandardMaterial({
      color: 0x9fa3a8,
      roughness: 0.45,
      metalness: 0.04
    }),
    ceilingWhite: new THREE.MeshStandardMaterial({
      color: 0xfbf9f5,
      emissive: 0x2f2921,
      emissiveIntensity: 0.15,
      roughness: 0.84,
      metalness: 0.0,
      side: THREE.DoubleSide
    }),
    diningWallpaper: new THREE.MeshStandardMaterial({
      map: diningWP.map,
      normalMap: diningWP.normalMap,
      normalScale: new Vec2(0.65, 0.65),
      roughness: 0.72,
      metalness: 0.03
    }),
    botanicalWallpaper: new THREE.MeshStandardMaterial({
      map: botanicalAlbedo,
      normalMap: botanicalNormal,
      normalScale: new Vec2(0.95, 0.95),
      roughness: 0.74,
      metalness: 0.02
    }),
    grassclothWall: new THREE.MeshStandardMaterial({
      map: grasscloth.map,
      normalMap: grasscloth.normalMap,
      normalScale: new Vec2(0.85, 0.85),
      roughness: 0.82,
      metalness: 0.01
    }),
    walnutWood: new THREE.MeshPhysicalMaterial({
      map: walnutAlbedo,
      normalMap: walnutNormal,
      roughnessMap: walnutRough,
      normalScale: new Vec2(0.65, 0.65),
      roughness: 0.34,
      metalness: 0.03,
      clearcoat: 0.38,
      clearcoatRoughness: 0.26
    }),
    walnutFrontDoor: new THREE.MeshPhysicalMaterial({
      map: walnutDoor.map,
      normalMap: walnutDoor.normalMap,
      normalScale: new Vec2(1.25, 1.25),
      roughness: 0.34,
      clearcoat: 0.4,
      clearcoatRoughness: 0.24
    }),
    darkEspressoWood: new THREE.MeshPhysicalMaterial({
      map: walnutAlbedo,
      color: 0x453124,
      roughness: 0.36,
      clearcoat: 0.32
    }),
    calacattaQuartz: new THREE.MeshPhysicalMaterial({
      map: calacattaHi,
      roughness: 0.12,
      metalness: 0.03,
      clearcoat: 0.92,
      clearcoatRoughness: 0.06
    }),
    fireplacePorcelain: new THREE.MeshPhysicalMaterial({
      map: porcDarkAlbedo,
      normalMap: porcDarkNormal,
      normalScale: new Vec2(0.8, 0.8),
      roughness: 0.28,
      metalness: 0.06,
      clearcoat: 0.28
    }),
    stainlessSteel: new THREE.MeshStandardMaterial({
      color: 0xd8dce0,
      roughness: 0.18,
      metalness: 0.9
    }),
    brushedBrass: new THREE.MeshStandardMaterial({
      color: 0xd2ab5e,
      roughness: 0.22,
      metalness: 0.86
    }),

    // Photorealistic Upholstery, Soft Goods & Real Rectified Staging Art
    boucleCream: new THREE.MeshPhysicalMaterial({
      map: boucleAlbedo,
      normalMap: boucleNormal,
      normalScale: new Vec2(1.15, 1.15),
      roughness: 0.9,
      sheen: 0.92,
      sheenRoughness: 0.68,
      sheenColor: 0xfffaf0
    }),
    velvetTaupe: new THREE.MeshPhysicalMaterial({
      color: 0x4b4038,
      normalMap: boucleNormal,
      normalScale: new Vec2(0.35, 0.35),
      roughness: 0.76,
      sheen: 0.95,
      sheenRoughness: 0.48,
      sheenColor: 0x948072
    }),
    blackLeather: new THREE.MeshPhysicalMaterial({
      color: 0x1c1e22,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.22,
      clearcoatRoughness: 0.42
    }),
    espressoThrow: new THREE.MeshStandardMaterial({
      map: shagAlbedo,
      color: 0x261912,
      normalMap: shagNormal,
      normalScale: new Vec2(1.2, 1.2),
      roughness: 0.95
    }),
    upholsteryCharcoal: new THREE.MeshPhysicalMaterial({
      map: boucleAlbedo,
      color: 0x5c6066,
      normalMap: boucleNormal,
      normalScale: new Vec2(0.65, 0.65),
      roughness: 0.84,
      sheen: 0.65
    }),
    beddingWhite: new THREE.MeshPhysicalMaterial({
      color: 0xf9f7f3,
      normalMap: boucleNormal,
      normalScale: new Vec2(0.25, 0.25),
      roughness: 0.8,
      sheen: 0.55,
      sheenColor: 0xffffff
    }),
    cognacAccent: new THREE.MeshPhysicalMaterial({
      color: 0xb97a3d,
      roughness: 0.58,
      sheen: 0.55
    }),
    goldenPear: new THREE.MeshStandardMaterial({
      color: 0xe0a428,
      roughness: 0.32
    }),
    rugShag: new THREE.MeshStandardMaterial({
      map: shagAlbedo,
      normalMap: shagNormal,
      normalScale: new Vec2(1.45, 1.45),
      roughness: 0.96
    }),
    tvScreen: new THREE.MeshStandardMaterial({
      map: tvRealTex,
      emissiveMap: tvRealTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.68,
      roughness: 0.1
    }),
    abstractPainting: new THREE.MeshStandardMaterial({
      map: greatRoomArtTex,
      roughness: 0.48
    }),
    shelfPanoramicArt: new THREE.MeshStandardMaterial({
      map: shelfArtTex,
      roughness: 0.45
    }),
    primaryAgateArt: new THREE.MeshStandardMaterial({
      map: primaryAgateTex,
      roughness: 0.42
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    }),

    // Site & Landscape 1K PBR Materials
    concreteDrive: new THREE.MeshPhysicalMaterial({
      map: concAlbedo,
      normalMap: concNormal,
      roughnessMap: concRough,
      normalScale: new Vec2(0.85, 0.85),
      roughness: 0.48,
      metalness: 0.03,
      clearcoat: 0.38,
      clearcoatRoughness: 0.22
    }),
    retainingBlock: new THREE.MeshStandardMaterial({
      map: retaining.map,
      normalMap: retaining.normalMap,
      normalScale: new Vec2(1.35, 1.35),
      roughness: 0.78,
      metalness: 0.04
    }),
    retainingCap: new THREE.MeshStandardMaterial({
      color: 0x44474d,
      roughness: 0.54,
      metalness: 0.08
    }),
    riverGravel: new THREE.MeshStandardMaterial({
      map: lavaAlbedo,
      color: 0xc6c4be,
      normalMap: lavaNormal,
      roughness: 0.84
    }),
    lawnGrass: new THREE.MeshStandardMaterial({
      map: lawnAlbedo,
      normalMap: lawnNormal,
      normalScale: new Vec2(0.95, 0.95),
      roughness: 0.88,
      metalness: 0.0
    }),
    barkMulch: new THREE.MeshStandardMaterial({
      color: 0x3b271c,
      normalMap: shagNormal,
      normalScale: new Vec2(1.1, 1.1),
      roughness: 0.96
    }),
    asphaltRoad: new THREE.MeshStandardMaterial({
      map: concAlbedo,
      color: 0x2c2f36,
      normalMap: concNormal,
      roughness: 0.82,
      metalness: 0.05
    }),
    cedarFence: new THREE.MeshStandardMaterial({
      map: cedarMap,
      roughness: 0.78,
      metalness: 0.02
    }),
    boulderRock: new THREE.MeshStandardMaterial({
      map: lavaAlbedo,
      color: 0x7d807b,
      normalMap: lavaNormal,
      normalScale: new Vec2(1.5, 1.5),
      roughness: 0.84
    }),
    treeTrunk: new THREE.MeshStandardMaterial({
      map: resVAlbedo,
      color: 0x4f3827,
      normalMap: resVNormal,
      roughness: 0.92
    }),
    coniferFoliage: new THREE.MeshStandardMaterial({
      map: lawnAlbedo,
      color: 0x284d2e,
      roughness: 0.82
    }),
    shrubFoliage: new THREE.MeshStandardMaterial({
      map: lawnAlbedo,
      color: 0x3e6d2f,
      roughness: 0.8
    }),
    rhododendronBloom: new THREE.MeshStandardMaterial({
      color: 0x9b4d8a,
      roughness: 0.72
    })
  };
}
