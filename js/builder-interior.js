// Architecturally Accurate Interior Builder (v3)
// Fixes:
//  1) Exact Sloped Parallelogram Glass Staircase (47-exterior-view.jpg): stepped drywall wall, oak risers + treads,
//     continuous under-nosing LED strips on every step, twin vertical black posts & endpoint-exact black handrails!
//  2) Single-Mesh Smooth ExtrudeGeometry Curved Kidney Bouclé Sofas (18-interior.jpg) — zero cylinder poufs!
//  3) Flush 2nd-Floor Bridge Glass Balustrade (09-greatroom-stairs.jpg) & Primary Bedroom Crown Chandelier (48/49)!

import { HEIGHTS } from './data.js';

// Endpoint-exact 3D rectangular bar between (ax,ay,az) and (bx,by,bz) — zero Euler sign bugs ever!
function createBarMesh(THREE, ax, ay, az, bx, by, bz, thicknessX, thicknessY, mat) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.hypot(dx, dy, dz) || 0.001;
  const geom = new THREE.BoxGeometry(thicknessX, thicknessY, len);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  if (typeof mesh.lookAt === 'function') {
    mesh.lookAt(bx, by, bz);
  }
  mesh.castShadow = true;
  return mesh;
}

// Exact Parallelogram Glass Panel BufferGeometry following stair slope (x0,y0) -> (x1,y1) at fixed z
function createSlopedGlassPanel(THREE, x0, y0, x1, y1, z, hGlass, mat) {
  const positions = new Float32Array([
    x0, y0, z,
    x1, y1, z,
    x1, y1 + hGlass, z,
    x0, y0, z,
    x1, y1 + hGlass, z,
    x0, y0 + hGlass, z
  ]);
  const uvs = new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// Smooth Single-Mesh Asymmetric Chaise-Back Kidney Bouclé Sofa (Matches 07 & 09-greatroom-stairs.jpg!)
function buildSmoothKidneySofa(THREE, mats, cx, cz, yaw, addContactShadow) {
  const sg = new THREE.Group();
  sg.position.set(cx, 0, cz);
  sg.rotation.y = yaw;
  addContactShadow(sg, 9.6, 4.1, 0, 0.03, 0);

  if (THREE.Shape && THREE.ExtrudeGeometry) {
    // 1. Monolithic Smooth Curved Kidney Seat Base (curveSegments: 48, plush rounded bevels)
    const seatShape = new THREE.Shape();
    seatShape.moveTo(-4.2, -0.78);
    seatShape.bezierCurveTo(-4.48, 0.52, -3.55, 1.48, -1.2, 1.42);
    seatShape.bezierCurveTo(1.25, 1.36, 2.85, 1.56, 4.02, 0.92);
    seatShape.bezierCurveTo(4.62, 0.48, 4.55, -0.82, 3.68, -1.28);
    seatShape.bezierCurveTo(2.22, -1.68, -0.5, -1.14, -2.42, -1.46);
    seatShape.bezierCurveTo(-3.58, -1.62, -4.05, -1.35, -4.2, -0.78);

    const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
      depth: 1.02,
      bevelEnabled: true,
      bevelThickness: 0.22,
      bevelSize: 0.2,
      bevelSegments: 10,
      curveSegments: 48
    });
    const seatMesh = new THREE.Mesh(seatGeo, mats.boucleCream);
    seatMesh.rotation.x = -Math.PI * 0.5;
    seatMesh.position.y = 0.24;
    seatMesh.castShadow = true;
    seatMesh.receiveShadow = true;
    sg.add(seatMesh);

    // 2. Asymmetric Curved Wrap-Around Backrest leaving right Chaise End Open (exact photo 09!)
    const backShape = new THREE.Shape();
    backShape.moveTo(-4.22, -0.62);
    backShape.bezierCurveTo(-4.42, 0.68, -3.38, 1.54, -1.05, 1.48);
    backShape.bezierCurveTo(0.65, 1.43, 1.65, 1.48, 2.25, 1.24);
    backShape.bezierCurveTo(2.52, 1.12, 2.45, 0.72, 2.08, 0.8);
    backShape.bezierCurveTo(1.35, 0.94, 0.35, 0.88, -1.1, 0.92);
    backShape.bezierCurveTo(-2.95, 0.96, -3.66, 0.32, -3.58, -0.6);
    backShape.bezierCurveTo(-3.58, -0.94, -4.16, -0.94, -4.22, -0.62);

    const backGeo = new THREE.ExtrudeGeometry(backShape, {
      depth: 1.06,
      bevelEnabled: true,
      bevelThickness: 0.2,
      bevelSize: 0.17,
      bevelSegments: 10,
      curveSegments: 48
    });
    const backMesh = new THREE.Mesh(backGeo, mats.boucleCream);
    backMesh.rotation.x = -Math.PI * 0.5;
    backMesh.position.y = 1.28;
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    sg.add(backMesh);
  } else {
    const m = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.4, 3.0), mats.boucleCream);
    m.position.set(0, 0.7, 0);
    sg.add(m);
  }

  // Recessed Matte-Black Plinth Glides under Sofa
  for (const [fx, fz] of [[-3.1, -0.4], [0.0, 0.2], [3.1, -0.3]]) {
    const glide = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14), mats.tricornBlack);
    glide.position.set(fx, 0.04, fz);
    sg.add(glide);
  }

  // Plump Sculpted Designer Throw Pillows (Cream Bouclé, Cognac Leather, Taupe Velvet)
  const addPillow = (px, pz, rotY, sx, sy, mat) => {
    const pil = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 18), mat);
    pil.scale.set(sx, sy, 0.38);
    pil.position.set(px, 1.84, pz);
    pil.rotation.set(0.22, rotY, 0.05);
    pil.castShadow = true;
    sg.add(pil);
  };
  addPillow(-3.05, -0.48, -0.38, 1.15, 0.96, mats.velvetTaupe);
  addPillow(-2.22, -0.68, -0.18, 1.05, 0.88, mats.cognacAccent);
  addPillow(0.75, -0.78, 0.14, 1.18, 0.95, mats.boucleCream);
  addPillow(1.58, -0.68, 0.28, 1.05, 0.88, mats.velvetTaupe);

  // Naturally Draped Multi-Fold Espresso Knit Throw Blanket cascading down Front Seat Edge (photo 07 & 09!)
  const throwMat = mats.espressoThrow || mats.velvetTaupe;
  const topDrape = new THREE.Mesh(new THREE.SphereGeometry(0.72, 20, 16), throwMat);
  topDrape.scale.set(0.95, 0.16, 1.35);
  topDrape.position.set(-0.65, 1.49, 0.22);
  topDrape.rotation.y = 0.16;
  sg.add(topDrape);

  const frontCascade = new THREE.Mesh(new THREE.SphereGeometry(0.66, 20, 16), throwMat);
  frontCascade.scale.set(0.88, 0.92, 0.22);
  frontCascade.position.set(-0.55, 0.86, 1.28);
  frontCascade.rotation.set(0.18, 0.12, 0);
  frontCascade.castShadow = true;
  sg.add(frontCascade);

  return sg;
}

// Sculpted Thick 3D Velvet Barrel Accent Armchair (Matches 07-living-bridge.jpg & 09-greatroom-stairs.jpg!)
function buildSculptedBarrelChair(THREE, mats, cx, cz, yaw, addContactShadow) {
  const cg = new THREE.Group();
  cg.position.set(cx, 0, cz);
  cg.rotation.y = yaw;
  addContactShadow(cg, 3.1, 3.1, 0, 0.03, 0);

  // Sculptural Angled Split Velvet Legs (Backrest at -Z, Chair faces +Z at yaw = 0!)
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.18, 0.72), mats.velvetTaupe);
    leg.position.set(side * 0.82, 0.56, 0.15);
    leg.rotation.z = side * 0.14;
    leg.castShadow = true;
    cg.add(leg);
  }
  const rearLeg = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.25, 0.34), mats.velvetTaupe);
  rearLeg.position.set(0, 0.6, -0.92);
  rearLeg.rotation.x = 0.14;
  rearLeg.castShadow = true;
  cg.add(rearLeg);

  // Plush Rounded Seat Cushion
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.06, 0.44, 28), mats.velvetTaupe);
  seat.position.set(0, 1.28, 0.06);
  seat.castShadow = true;
  seat.receiveShadow = true;
  cg.add(seat);

  // Thick Sculpted U-Shaped Curved Barrel Backrest at -Z (sy > 0 -> lz = -sy < 0 after rotation.x = -PI/2!)
  if (THREE.Shape && THREE.ExtrudeGeometry) {
    const sh = new THREE.Shape();
    sh.moveTo(-1.26, -0.42);
    sh.bezierCurveTo(-1.38, 0.55, -0.82, 1.28, 0.0, 1.28);
    sh.bezierCurveTo(0.82, 1.28, 1.38, 0.55, 1.26, -0.42);
    sh.bezierCurveTo(1.22, -0.66, 0.92, -0.62, 0.92, -0.36);
    sh.bezierCurveTo(0.98, 0.35, 0.58, 0.88, 0.0, 0.88);
    sh.bezierCurveTo(-0.58, 0.88, -0.98, 0.35, -0.92, -0.36);
    sh.bezierCurveTo(-0.92, -0.62, -1.22, -0.66, -1.26, -0.42);

    const bGeo = new THREE.ExtrudeGeometry(sh, {
      depth: 1.18,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.12,
      bevelSegments: 8,
      curveSegments: 36
    });
    const bMesh = new THREE.Mesh(bGeo, mats.velvetTaupe);
    bMesh.rotation.x = -Math.PI * 0.5;
    bMesh.position.y = 1.12;
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    cg.add(bMesh);
  } else {
    const bMesh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 0.6), mats.velvetTaupe);
    bMesh.position.set(0, 1.8, -0.88);
    cg.add(bMesh);
  }
  return cg;
}

export function buildInterior(THREE, mats, floor1Group, floor2Group, colliders, lightTargets, walkableMeshes = []) {
  const f1 = new THREE.Group();
  f1.name = 'Floor1Interior';
  floor1Group.add(f1);

  const f2 = new THREE.Group();
  f2.name = 'Floor2Interior';
  floor2Group.add(f2);

  const box = (parent, w, h, d, x, y, z, mat, cast = true, receive = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    return m;
  };

  const cyl = (parent, rt, rb, h, seg, x, y, z, mat, cast = false) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const addContactShadow = (parent, w, d, x, y, z) => {
    if (!mats.contactShadow) return;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.contactShadow);
    plane.rotation.x = -Math.PI * 0.5;
    plane.position.set(x, y + 0.015, z);
    plane.renderOrder = 1;
    parent.add(plane);
  };

  const addCeilingWafers = (parent, yCeil, coords) => {
    for (const [wx, wz] of coords) {
      cyl(parent, 0.24, 0.24, 0.03, 14, wx, yCeil - 0.02, wz, mats.trimWhite, false);
      const lens = cyl(parent, 0.18, 0.18, 0.04, 14, wx, yCeil - 0.03, wz, mats.warmLedGlow, false);
      lightTargets.coves.push(lens);
    }
  };

  const addInteriorLight = (parent, x, y, z, intensity = 1.85, distance = 28, color = 0xffe6c4) => {
    const pt = new THREE.PointLight(color, intensity, distance, 1.5);
    pt.position.set(x, y, z);
    parent.add(pt);
    lightTargets.interiorPointLights.push(pt);
    return pt;
  };

  // =========================================================================
  // 1. EXACT GLASS STAIRCASE & BRIDGE BALUSTRADES (Matches 47-exterior-view.jpg!)
  // =========================================================================
  const stairGroup = new THREE.Group();
  f1.add(stairGroup);

  // Solid White Drywall Support Box under Mid-Landing flush all the way to X = -7.5 Garage wall (photo 06 — zero gap!)
  box(stairGroup, 5.35, 5.54, 6.44, -4.825, 2.77, 8.16, mats.wallWhite);
  box(stairGroup, 5.4, 0.48, 0.08, -4.825, 0.24, 4.92, mats.trimWhite, false, true);
  colliders.push({ x0: -7.5, x1: 3.2, z0: 4.88, z1: 5.2, floor: 1 });

  // Flight 1: 9 Single-Board White-Oak Bullnose Treads + Oak Risers + Stepped Drywall Wall + Under-Nosing LEDs!
  const oakStairMat = mats.whiteOakTread || mats.whiteOakFloor;
  const steps1 = 9;
  const run1Start = 4.4;
  const run1End = -2.15;
  const stepW1 = (run1Start - run1End) / steps1; // 0.728'
  const rise1 = 5.7 / steps1;                    // 0.633'

  for (let i = 0; i < steps1; i++) {
    const sx = run1Start - (i + 0.5) * stepW1;
    const sy = (i + 1) * rise1;

    // Solid stepped white drywall wall directly beneath each tread (exact match to 47-exterior-view.jpg!)
    const supportH = sy - 0.08;
    if (supportH > 0.1) {
      box(stairGroup, stepW1 + 0.02, supportH, 2.82, sx, supportH * 0.5, 6.42, mats.wallWhite);
      box(stairGroup, stepW1 + 0.04, 0.48, 0.08, sx, 0.24, 4.98, mats.trimWhite, false, true);
    }

    // Single-Board White-Oak Tread + Rounded Bullnose Front Edge + Oak Riser!
    const tread = box(stairGroup, stepW1 + 0.12, 0.14, 2.96, sx + 0.04, sy, 6.42, oakStairMat);
    tread.userData.walkable = true;
    tread.userData.floorTag = 1;
    walkableMeshes.push(tread);

    const bullnose = cyl(stairGroup, 0.068, 0.068, 2.96, 12, sx + stepW1 * 0.5 + 0.09, sy, 6.42, oakStairMat, true);
    bullnose.rotation.x = Math.PI * 0.5;

    box(stairGroup, 0.09, rise1, 2.9, sx + stepW1 * 0.5, sy - rise1 * 0.5, 6.42, oakStairMat);
    // Crisp Oak Stringer Trim Cap on Outer Edge of Stepped Wall (photo 47!)
    box(stairGroup, stepW1 + 0.14, 0.08, 0.1, sx + 0.04, sy - 0.04, 4.98, oakStairMat, false, true);

    // Continuous Warm Under-Nosing Linear LED Strip across full tread width (exact photo 47!)
    const nosingLed = box(stairGroup, 0.06, 0.05, 2.84, sx + stepW1 * 0.5 + 0.05, sy - 0.09, 6.42, mats.warmLedGlow, false, false);
    lightTargets.coves.push(nosingLed);
  }

  // White Louvered HVAC Return-Air Grille + Wall Outlet recessed into Stair Support Wall (photo 47!)
  box(stairGroup, 1.75, 2.15, 0.06, -3.3, 2.25, 4.91, mats.trimWhite);
  for (let lv = 0; lv < 14; lv++) {
    box(stairGroup, 1.52, 0.03, 0.08, -3.3, 1.32 + lv * 0.14, 4.89, mats.toeKickGrey || mats.wallWhite, false, false);
  }
  box(stairGroup, 0.16, 0.25, 0.04, -1.2, 1.35, 4.96, mats.trimWhite, false, false);

  // Mid-Landing White-Oak Floor + Oak Sill Edge flush to X = -7.5 (Y = 5.7)
  const midLanding = box(stairGroup, 5.38, 0.16, 6.46, -4.82, 5.62, 8.16, oakStairMat);
  midLanding.userData.walkable = true;
  midLanding.userData.floorTag = 1;
  walkableMeshes.push(midLanding);

  // Flight 2: 9 Single-Board White-Oak Treads + Oak Risers + Solid Stepped Support + Under-Nosing LEDs!
  const steps2 = 9;
  const run2Start = -2.15;
  const run2End = 5.0;
  const stepW2 = (run2End - run2Start) / steps2;
  for (let i = 0; i < steps2; i++) {
    const sx = run2Start + (i + 0.5) * stepW2;
    const sy = 5.7 + (i + 1) * rise1;

    const supportH = sy - 5.5;
    box(stairGroup, stepW2 + 0.02, supportH, 2.82, sx, 5.5 + supportH * 0.5, 9.85, mats.wallWhite);

    const tread = box(stairGroup, stepW2 + 0.12, 0.14, 2.96, sx - 0.04, sy, 9.85, oakStairMat);
    tread.userData.walkable = true;
    tread.userData.floorTag = 2;
    walkableMeshes.push(tread);

    const bullnose2 = cyl(stairGroup, 0.068, 0.068, 2.96, 12, sx - stepW2 * 0.5 - 0.09, sy, 9.85, oakStairMat, true);
    bullnose2.rotation.x = Math.PI * 0.5;

    box(stairGroup, 0.09, rise1, 2.9, sx - stepW2 * 0.5, sy - rise1 * 0.5, 9.85, oakStairMat);
    const nosingLed2 = box(stairGroup, 0.06, 0.05, 2.84, sx - stepW2 * 0.5 - 0.05, sy - 0.09, 9.85, mats.warmLedGlow, false, false);
    lightTargets.coves.push(nosingLed2);
  }

  // Twin Black Square Steel Post Helper (exact twin-post + circular standoff hardware in photo 47!)
  function addTwinBlackPost(parent, px, yBot, yTop, pz) {
    const h = yTop - yBot;
    const cy = (yBot + yTop) * 0.5;
    for (const off of [-0.075, 0.075]) {
      box(parent, 0.075, h, 0.075, px + off, cy, pz, mats.tricornBlack, true, false);
    }
    box(parent, 0.3, 0.045, 0.2, px, yBot + 0.022, pz, mats.tricornBlack, false, false);
    for (const clampY of [yBot + 0.45, yTop - 0.35]) {
      const c1 = cyl(parent, 0.068, 0.068, 0.15, 14, px - 0.13, clampY, pz, mats.tricornBlack);
      c1.rotation.x = Math.PI * 0.5;
      const c2 = cyl(parent, 0.068, 0.068, 0.15, 14, px + 0.13, clampY, pz, mats.tricornBlack);
      c2.rotation.x = Math.PI * 0.5;
    }
  }

  // Build Exact Sloped Parallelogram Glass Railing for Flight 1 + Polished Green Glass Edges + Drop Newel (photo 47!)
  const railH = 3.15;
  const edgeMat = mats.glassEdgeTint || mats.railingGlass || mats.clearGlass;
  const f1Glass = createSlopedGlassPanel(THREE, 4.1, 0.85, -2.15, 5.9, 5.06, railH - 0.32, mats.railingGlass || mats.clearGlass);
  stairGroup.add(f1Glass);
  stairGroup.add(createBarMesh(THREE, 4.1, 0.85, 5.06, -2.15, 5.9, 5.06, 0.05, 0.035, edgeMat));
  // Sloped matte-black top handrail + 90-degree vertical drop return newel at foot of Flight 1 (exact photo 47!)
  stairGroup.add(createBarMesh(THREE, 4.32, 0.63 + railH, 5.06, -2.2, 5.7 + railH, 5.06, 0.14, 0.11, mats.tricornBlack));
  box(stairGroup, 0.11, railH + 0.04, 0.14, 4.32, 0.63 + railH * 0.5, 5.06, mats.tricornBlack, true, false);
  addTwinBlackPost(stairGroup, 4.12, 0.63, 0.63 + railH, 5.06);
  addTwinBlackPost(stairGroup, 1.05, 3.16, 3.16 + railH, 5.06);
  addTwinBlackPost(stairGroup, -2.05, 5.7, 5.7 + railH, 5.06);

  // Horizontal Glass Balustrade on Mid-Landing & 2nd-Floor Bridge
  function buildHorizontalGlassRailing(parent, x0, z0, x1, z1, yBase, height = 3.2) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const ang = Math.atan2(dx, dz);

    const rg = new THREE.Group();
    rg.position.set(cx, yBase, cz);
    rg.rotation.y = ang;

    // Flush subtle oak sill strip + black top handrail
    box(rg, 0.2, 0.08, len, 0, 0.04, 0, oakStairMat, false, true);
    box(rg, 0.14, 0.11, len + 0.06, 0, height, 0, mats.tricornBlack, true, false);

    const panels = Math.max(1, Math.round(len / 4.2));
    const panLen = len / panels;
    for (let p = 0; p < panels; p++) {
      const pz = -len * 0.5 + (p + 0.5) * panLen;
      box(rg, 0.05, height - 0.34, panLen - 0.16, 0, height * 0.5 + 0.04, pz, mats.railingGlass || mats.clearGlass, false, false);
      box(rg, 0.052, 0.03, panLen - 0.16, 0, 0.22, pz, edgeMat, false, false);
    }
    for (let p = 0; p <= panels; p++) {
      const postZ = -len * 0.5 + p * panLen;
      for (const off of [-0.065, 0.065]) {
        const clampedZ = Math.max(-len * 0.5 + 0.06, Math.min(len * 0.5 - 0.06, postZ + off));
        box(rg, 0.075, height - 0.06, 0.075, 0, height * 0.5, clampedZ, mats.tricornBlack, true, false);
      }
    }
    parent.add(rg);
  }

  buildHorizontalGlassRailing(stairGroup, -7.32, 5.06, -2.15, 5.06, 5.7, railH);

  // Sloped Parallelogram Glass Railing for Flight 2 (rises from X=-2.15,Y=5.70 UP to X=5.0,Y=11.40 at Z=8.42)
  const f2Glass = createSlopedGlassPanel(THREE, -2.1, 5.95, 4.95, 11.6, 8.42, railH - 0.32, mats.railingGlass || mats.clearGlass);
  stairGroup.add(f2Glass);
  stairGroup.add(createBarMesh(THREE, -2.1, 5.95, 8.42, 4.95, 11.6, 8.42, 0.05, 0.035, edgeMat));
  stairGroup.add(createBarMesh(THREE, -2.15, 5.7 + railH, 8.42, 5.02, 11.4 + railH, 8.42, 0.14, 0.11, mats.tricornBlack));
  addTwinBlackPost(stairGroup, 1.45, 8.55, 8.55 + railH, 8.42);
  addTwinBlackPost(stairGroup, 4.92, 11.4, 11.4 + railH, 8.42);

  // 2nd-Floor Bridge Glass Balustrade Overlooking Great Room (Flush with drywall fascia — photo 09!)
  buildHorizontalGlassRailing(f2, -11.4, 1.08, 9.4, 1.08, HEIGHTS.f2Floor, 3.25);
  colliders.push({ x0: -11.5, x1: 9.5, z0: 0.85, z1: 1.3, floor: 2 });

  // Floor 2 Stairwell Guard Railings (aligned to X = -7.42)
  buildHorizontalGlassRailing(f2, -7.42, 4.58, 5.0, 4.58, HEIGHTS.f2Floor, 3.22);
  buildHorizontalGlassRailing(f2, -7.42, 4.58, -7.42, 11.55, HEIGHTS.f2Floor, 3.22);
  colliders.push({ x0: -7.5, x1: 5.0, z0: 4.35, z1: 4.8, floor: 2 });
  colliders.push({ x0: -7.65, x1: -7.2, z0: 4.5, z1: 11.7, floor: 2 });

  // Real Rectified Large Abstract Gallery Painting + Nest Thermostat + Switch Plate (exact photo 09!)
  box(f1, 0.14, 4.65, 4.15, 12.88, 5.45, 6.2, mats.darkEspressoWood);
  box(f1, 0.06, 4.45, 3.95, 12.81, 5.45, 6.2, mats.abstractPainting || mats.cognacAccent, false, false);
  const nest = cyl(f1, 0.16, 0.16, 0.06, 16, 12.82, 4.95, 3.85, mats.tricornBlack);
  nest.rotation.z = Math.PI * 0.5;
  box(f1, 0.04, 0.3, 0.28, 12.82, 3.95, 3.35, mats.trimWhite, false, false);

  // =========================================================================
  // 2. DOUBLE-HEIGHT GREAT ROOM (Smooth Curved Kidney Sofas, Lit Fireplace, 3-Ring Chandelier)
  // =========================================================================
  box(f1, 1.55, 10.2, 7.2, -10.5, 5.1, -9.8, mats.fireplacePorcelain);
  colliders.push({ x0: -11.5, x1: -9.6, z0: -13.5, z1: -6.1, floor: 1 });
  // Sleek Linear Gas Firebox with Sapphire Glass Embers & Layered Warm Flames
  box(f1, 0.46, 1.24, 5.05, -9.74, 2.38, -9.8, mats.tricornBlack);
  box(f1, 0.34, 0.12, 4.78, -9.7, 1.84, -9.8, mats.blueEmbers || mats.warmLedGlow, false, false);
  for (let fi = 0; fi < 9; fi++) {
    const fz = -11.8 + fi * 0.5;
    const fh = 0.38 + ((fi * 7) % 4) * 0.12;
    const tongue = box(f1, 0.08, fh, 0.34, -9.68, 1.92 + fh * 0.5, fz, mats.flameGlow, false, false);
    tongue.rotation.x = (fi % 2 === 0 ? 1 : -1) * 0.12;
    lightTargets.flames.push(tongue);
  }
  box(f1, 0.04, 1.16, 4.92, -9.54, 2.38, -9.8, mats.clearGlass, false, false);

  // 75" Samsung Frame TV displaying Real Rectified Dolomite Lake Artwork (photo 07!)
  box(f1, 0.11, 3.18, 5.58, -9.69, 5.85, -9.8, mats.tricornBlack);
  box(f1, 0.05, 3.02, 5.42, -9.62, 5.85, -9.8, mats.tvScreen, false, false);

  // Symmetrical Recessed Walnut Built-ins with Charcoal Backs, LED Shelves, Spotlights & Real Panoramic Art (photo 07!)
  for (const bz of [-15.75, -3.85]) {
    box(f1, 0.12, 9.6, 4.35, -11.16, 5.0, bz, mats.charcoalCabinetBack || mats.tricornBlack);
    // Grey painted toe-kick + 4-door walnut base cabinet
    box(f1, 1.22, 0.38, 4.35, -10.62, 0.19, bz, mats.toeKickGrey || mats.trimWhite);
    box(f1, 1.36, 2.15, 4.36, -10.54, 1.45, bz, mats.walnutWood);
    for (const dz of [-1.08, 0.0, 1.08]) {
      box(f1, 0.04, 2.08, 0.03, -9.85, 1.45, bz + dz, mats.tricornBlack);
    }
    for (const hz of [-1.22, -0.94, 0.94, 1.22]) {
      box(f1, 0.06, 0.65, 0.04, -9.82, 1.85, bz + hz, mats.tricornBlack);
    }
    // Walnut side stiles + top walnut soffit with 2 puck spotlights
    box(f1, 1.36, 7.55, 0.12, -10.54, 6.3, bz - 2.14, mats.walnutWood);
    box(f1, 1.36, 7.55, 0.12, -10.54, 6.3, bz + 2.14, mats.walnutWood);
    box(f1, 1.38, 0.16, 4.38, -10.54, 10.02, bz, mats.walnutWood);
    for (const pz of [-1.05, 1.05]) {
      const puck = cyl(f1, 0.11, 0.11, 0.04, 12, -10.45, 9.93, bz + pz, mats.warmLedGlow);
      lightTargets.coves.push(puck);
    }
    for (const sy of [4.15, 5.95, 7.85]) {
      box(f1, 1.32, 0.12, 4.26, -10.55, sy, bz, mats.walnutWood);
      const strip = box(f1, 0.08, 0.045, 4.05, -10.12, sy - 0.075, bz, mats.coveGlow, false, false);
      lightTargets.coves.push(strip);
    }
    // Curated Shelf Decor matching 07-living-bridge.jpg!
    cyl(f1, 0.34, 0.24, 0.95, 20, -10.5, 3.02, bz + 0.95, mats.trimWhite, true);
    box(f1, 0.85, 0.16, 1.15, -10.5, 2.62, bz - 0.95, mats.trimWhite);
    const wireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mats.brushedBrass);
    wireOrb.position.set(-10.5, 3.02, bz - 0.95);
    f1.add(wireOrb);
    cyl(f1, 0.24, 0.22, 0.78, 16, -10.5, 4.6, bz - 1.25, mats.boucleCream, true);
    cyl(f1, 0.42, 0.22, 0.32, 18, -10.5, 4.38, bz + 0.85, mats.brushedBrass, true);
    // Real Rectified Black-and-Gold Panoramic Painting in Brass Frame on Top Shelf (photo 07!)
    box(f1, 0.08, 1.26, 2.86, -10.88, 8.62, bz, mats.brushedBrass);
    box(f1, 0.05, 1.18, 2.78, -10.83, 8.62, bz, mats.shelfPanoramicArt || mats.abstractPainting, false, false);
  }
  // Crisp White Dropped Drywall Soffit Header above Fireplace & Built-ins (exact photo 07!)
  box(f1, 1.85, 0.55, 16.9, -10.35, 10.38, -9.8, mats.wallWhite);

  // Plush Cream High-Pile Shag Area Rug
  box(f1, 11.6, 0.08, 13.8, -3.0, 0.04, -10.2, mats.rugShag, false, true);

  // Two Smooth Asymmetric Chaise-Back Kidney Bouclé Sofas FACING EACH OTHER across Coffee Table (-3.2, -10.2)!
  // Sofa at cz=-15.4 faces +Z (yaw = 0); Sofa at cz=-4.7 faces -Z (yaw = Math.PI)!
  f1.add(buildSmoothKidneySofa(THREE, mats, -3.2, -15.4, 0, addContactShadow));
  f1.add(buildSmoothKidneySofa(THREE, mats, -3.6, -4.7, Math.PI, addContactShadow));

  // Two Sculpted Velvet Barrel Accent Armchairs at X=+2.25 angled inward toward Coffee Table (-3.2, -10.2)!
  f1.add(buildSculptedBarrelChair(THREE, mats, 2.25, -11.9, Math.atan2(-3.2 - 2.25, -10.2 - -11.9), addContactShadow));
  f1.add(buildSculptedBarrelChair(THREE, mats, 2.25, -8.1, Math.atan2(-3.2 - 2.25, -10.2 - -8.1), addContactShadow));

  // Kidney Glass Coffee Table + Ribbed White Vase with Feathery Pampas Grass Plumes + Art Book + Bronze Sculpture
  addContactShadow(f1, 4.8, 3.6, -3.2, 0.05, -10.2);
  const cTop = cyl(f1, 2.38, 2.38, 0.08, 40, -3.2, 1.34, -10.2, mats.clearGlass);
  cTop.scale.set(1.16, 1.0, 0.78);
  for (const [lx, lz] of [[-1.2, -0.6], [1.2, -0.5], [0, 0.85]]) {
    cyl(f1, 0.12, 0.28, 1.3, 18, -3.2 + lx, 0.65, -10.2 + lz, mats.tricornBlack, true);
  }
  cyl(f1, 0.2, 0.29, 1.22, 20, -3.55, 1.98, -10.42, mats.trimWhite, true);
  // 14 Feathery Cream Pampas Grass Plumes arching gracefully out of the Vase (photo 07 & 09!)
  for (let pi = 0; pi < 14; pi++) {
    const ang = (pi / 14) * Math.PI * 2;
    const tilt = 0.24 + (pi % 3) * 0.12;
    const plume = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mats.boucleCream);
    plume.scale.set(0.65, 3.8, 0.65);
    plume.position.set(-3.55 + Math.cos(ang) * 0.28, 2.92 + (pi % 2) * 0.14, -10.42 + Math.sin(ang) * 0.28);
    plume.rotation.set(Math.sin(ang) * tilt, 0, -Math.cos(ang) * tilt);
    f1.add(plume);
  }
  box(f1, 0.34, 0.32, 0.28, -2.78, 1.54, -9.9, mats.tricornBlack, true);
  const mobius = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.075, 16, 36), mats.darkEspressoWood);
  mobius.scale.set(0.82, 1.25, 0.6);
  mobius.position.set(-2.78, 2.15, -9.9);
  mobius.rotation.y = 0.55;
  f1.add(mobius);
  box(f1, 1.12, 0.09, 0.86, -3.08, 1.43, -9.42, mats.trimWhite);

  // 3-Ring Interlocking Black & Glowing LED Chandelier
  box(f2, 6.2, 0.35, 6.2, -2.2, 20.22, -10.2, mats.coveGlow, false, false);
  box(f2, 5.2, 0.38, 5.2, -2.2, 20.18, -10.2, mats.ceilingWhite, false, false);

  const ringGroup = new THREE.Group();
  ringGroup.position.set(-2.2, 15.6, -10.2);
  for (const rs of [
    { r: 2.75, x: -0.8, y: 0.45, z: -0.5, rx: 1.48, rz: 0.14 },
    { r: 2.35, x: 0.75, y: 0.0, z: 0.35, rx: 1.66, rz: -0.18 },
    { r: 1.95, x: 0.1, y: -0.48, z: 1.1, rx: 1.52, rz: 0.22 }
  ]) {
    const outerBlack = new THREE.Mesh(new THREE.TorusGeometry(rs.r, 0.085, 14, 48), mats.tricornBlack);
    outerBlack.position.set(rs.x, rs.y, rs.z);
    outerBlack.rotation.set(rs.rx, 0, rs.rz);
    ringGroup.add(outerBlack);

    const innerLed = new THREE.Mesh(new THREE.TorusGeometry(rs.r - 0.05, 0.055, 12, 48), mats.warmLedGlow);
    innerLed.position.set(rs.x, rs.y - 0.03, rs.z);
    innerLed.rotation.set(rs.rx, 0, rs.rz);
    ringGroup.add(innerLed);
    lightTargets.coves.push(innerLed);
    cyl(ringGroup, 0.012, 0.012, 4.8, 6, rs.x, 2.5, rs.z, mats.tricornBlack);
  }
  f2.add(ringGroup);

  addInteriorLight(f1, -2.5, 13.5, -10.0, 2.6, 36, 0xffead0);
  addInteriorLight(f1, -8.2, 4.5, -9.8, 1.45, 20, 0xffb36b);

  // =========================================================================
  // 3. CHEF'S KITCHEN, FULL-WALNUT ISLAND, DISPLAY BAR & WATERFALL NOOK
  // =========================================================================
  box(f1, 2.1, 3.0, 9.2, 28.65, 1.5, -14.5, mats.walnutWood);
  box(f1, 0.06, 0.09, 9.2, 27.58, 2.15, -14.5, mats.tricornBlack);
  box(f1, 0.06, 0.09, 9.2, 27.58, 2.92, -14.5, mats.tricornBlack);
  box(f1, 2.22, 0.16, 9.3, 28.6, 3.08, -14.5, mats.calacattaQuartz);

  box(f1, 1.8, 3.0, 9.6, 28.8, 1.5, -1.25, mats.walnutWood);
  box(f1, 0.06, 0.09, 9.6, 27.88, 2.15, -1.25, mats.tricornBlack);
  box(f1, 0.06, 0.09, 9.6, 27.88, 2.92, -1.25, mats.tricornBlack);
  box(f1, 1.9, 0.16, 9.7, 28.76, 3.08, -1.25, mats.calacattaQuartz);

  box(f1, 0.08, 4.2, 22.4, 29.65, 5.1, -7.8, mats.calacattaQuartz);
  const underCabLed = box(f1, 0.12, 0.05, 18.0, 28.4, 6.36, -7.8, mats.coveGlow, false, false);
  lightTargets.coves.push(underCabLed);

  // Commercial 6-Burner Stainless Range
  box(f1, 2.35, 3.05, 3.8, 28.5, 1.52, -8.0, mats.stainlessSteel);
  box(f1, 2.15, 0.14, 3.6, 28.5, 3.12, -8.0, mats.tricornBlack);
  for (const gz of [-9.2, -8.0, -6.8]) {
    for (const gx of [27.95, 29.0]) {
      cyl(f1, 0.24, 0.26, 0.08, 12, gx, 3.21, gz, mats.tricornBlack);
    }
  }
  for (let k = 0; k < 7; k++) {
    cyl(f1, 0.08, 0.08, 0.12, 10, 27.28, 2.82, -9.4 + k * 0.46, mats.stainlessSteel).rotation.z = Math.PI * 0.5;
  }
  box(f1, 0.1, 0.08, 3.3, 27.18, 2.42, -8.0, mats.stainlessSteel);
  box(f1, 0.12, 1.35, 0.95, 29.45, 3.82, -4.6, mats.cognacAccent);
  cyl(f1, 0.22, 0.22, 0.65, 14, 29.1, 3.48, -3.2, mats.trimWhite);
  cyl(f1, 0.2, 0.2, 0.55, 14, 29.1, 3.43, -2.6, mats.trimWhite);

  box(f1, 2.1, 0.9, 4.0, 28.65, 6.85, -8.0, mats.walnutWood);
  box(f1, 1.45, 2.1, 6.2, 28.95, 5.45, -14.2, mats.walnutWood);
  box(f1, 1.45, 2.1, 5.6, 28.95, 5.45, -3.1, mats.walnutWood);
  box(f1, 1.82, 2.3, 22.8, 28.79, 8.75, -7.8, mats.walnutWood);
  box(f1, 0.14, 0.12, 18.6, 27.86, 7.56, -8.4, mats.trimWhite);
  colliders.push({ x0: 27.85, x1: 30.0, z0: -19.5, z1: 3.8, floor: 1 });

  // Kitchen Back Wall: Walnut Fridge/Freezer + 4-Door Smoked-Glass Display Cabinet + Wine Cooler
  box(f1, 5.6, 9.4, 2.2, 22.0, 4.7, 2.65, mats.walnutWood);
  box(f1, 0.08, 3.5, 0.14, 21.82, 4.4, 1.48, mats.tricornBlack);
  box(f1, 0.08, 3.5, 0.14, 22.18, 4.4, 1.48, mats.tricornBlack);

  box(f1, 1.8, 3.0, 2.0, 14.4, 1.5, 2.75, mats.walnutWood);
  box(f1, 1.8, 3.0, 2.0, 18.2, 1.5, 2.75, mats.walnutWood);
  box(f1, 2.0, 2.95, 2.02, 16.3, 1.48, 2.75, mats.stainlessSteel);
  box(f1, 1.72, 2.45, 0.08, 16.3, 1.55, 1.72, mats.smokedGlass);
  box(f1, 5.6, 0.16, 2.15, 16.3, 3.08, 2.7, mats.calacattaQuartz);
  cyl(f1, 0.08, 0.08, 0.72, 10, 15.6, 3.52, 2.5, mats.tricornBlack);
  cyl(f1, 0.08, 0.08, 0.72, 10, 15.9, 3.52, 2.5, mats.tricornBlack);

  box(f1, 5.6, 3.9, 1.4, 16.3, 7.55, 3.05, mats.walnutWood);
  box(f1, 5.4, 3.65, 0.08, 16.3, 7.55, 2.32, mats.smokedGlass);
  for (const mx of [13.55, 14.92, 16.3, 17.68, 19.05]) {
    box(f1, 0.09, 3.85, 0.12, mx, 7.55, 2.32, mats.tricornBlack);
  }
  cyl(f1, 0.52, 0.52, 0.06, 20, 14.3, 7.1, 2.65, mats.trimWhite).rotation.x = Math.PI * 0.5;
  cyl(f1, 0.52, 0.52, 0.06, 20, 17.0, 7.1, 2.65, mats.trimWhite).rotation.x = Math.PI * 0.5;
  const barGlow = box(f1, 5.1, 0.08, 0.22, 16.3, 9.3, 2.65, mats.coveGlow, false, false);
  lightTargets.coves.push(barGlow);
  colliders.push({ x0: 13.4, x1: 25.0, z0: 1.4, z1: 4.0, floor: 1 });

  // Walnut Island + Bookmatched Door Reveals + Quartz Slab + Botanical Arrangement (photo 20!)
  const islX = 21.9, islZ = -9.35, islW = 4.2, islL = 10.4;
  addContactShadow(f1, islW + 0.8, islL + 0.8, islX, 0.03, islZ);
  box(f1, islW - 0.16, 2.98, islL - 0.16, islX, 1.49, islZ, mats.walnutWood);
  // Cabinet vertical door reveals on West side of Island
  for (const dz of [-2.6, 0.0, 2.6]) {
    box(f1, 0.04, 2.82, 0.03, islX - islW * 0.5 + 0.08, 1.52, islZ + dz, mats.tricornBlack);
  }
  box(f1, islW + 0.18, 0.2, islL + 0.18, islX, 3.06, islZ, mats.calacattaQuartz);
  box(f1, 1.65, 0.06, 2.5, islX + 0.45, 3.1, islZ + 1.1, mats.tricornBlack);
  // Square-Arch Matte Black Designer Faucet
  cyl(f1, 0.05, 0.06, 1.42, 12, islX + 0.95, 3.8, islZ + 1.1, mats.tricornBlack, true);
  box(f1, 0.72, 0.07, 0.07, islX + 0.62, 4.48, islZ + 1.1, mats.tricornBlack);
  cyl(f1, 0.045, 0.045, 0.35, 10, islX + 0.28, 4.32, islZ + 1.1, mats.tricornBlack);
  // Textured White Ceramic Vase + Leafy Green Branches + Carved Dough Bowl (photo 20!)
  const islVase = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), mats.trimWhite);
  islVase.scale.set(1.0, 1.12, 1.0);
  islVase.position.set(islX - 0.15, 3.68, islZ - 3.3);
  islVase.castShadow = true;
  f1.add(islVase);
  for (let bi = 0; bi < 6; bi++) {
    const ba = (bi / 6) * Math.PI * 2;
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mats.shrubFoliage);
    lf.scale.set(1.4, 0.35, 0.7);
    lf.position.set(islX - 0.15 + Math.cos(ba) * 0.45, 4.48 + (bi % 2) * 0.25, islZ - 3.3 + Math.sin(ba) * 0.45);
    lf.rotation.set(0.3, ba, 0.2);
    f1.add(lf);
  }
  box(f1, 0.78, 0.16, 1.65, islX - 0.65, 3.24, islZ - 2.05, mats.darkEspressoWood);
  colliders.push({ x0: 19.6, x1: 24.1, z0: -14.6, z1: -4.1, floor: 1 });

  // Butler's Pantry (Flush against X = +30.0 South Exterior Wall — exact match to floor1.png, 15-kitchen.jpg & 12-living-kitchen.jpg!)
  // Leaves X = 24.8 .. 28.05 completely clear so the Walk-In Pantry door on X = 24.8 is 100% unobstructed!
  box(f1, 1.65, 3.0, 7.6, 28.88, 1.5, 8.25, mats.walnutWood);
  box(f1, 1.76, 0.16, 7.72, 28.84, 3.06, 8.25, mats.calacattaQuartz);
  box(f1, 0.08, 3.5, 7.6, 29.66, 4.8, 8.25, mats.calacattaQuartz);
  // Stainless Built-In Under-Counter Microwave Drawer (seen in 15-kitchen.jpg!)
  box(f1, 0.08, 1.35, 2.15, 28.02, 2.05, 6.6, mats.stainlessSteel);
  box(f1, 0.09, 0.85, 1.85, 27.99, 2.05, 6.6, mats.tricornBlack);
  // Upper Walnut Cabinets + Warm Under-Cabinet Task LED Strip (seen in 12-living-kitchen.jpg!)
  box(f1, 1.25, 3.2, 7.6, 29.08, 8.1, 8.25, mats.walnutWood);
  const bpLed = box(f1, 0.12, 0.05, 7.2, 28.65, 6.46, 8.25, mats.coveGlow, false, false);
  lightTargets.coves.push(bpLed);
  cyl(f1, 0.32, 0.26, 0.48, 14, 28.85, 3.38, 10.6, mats.tricornBlack, true);
  colliders.push({ x0: 28.0, x1: 30.0, z0: 4.3, z1: 12.2, floor: 1 });

  // Walk-In Pantry Interior Shelving (inside X = 19.0..24.8, Z = 4.0..12.5 along X = 19.0 back wall!)
  for (const sy of [1.8, 3.4, 5.0, 6.6]) {
    box(f1, 1.35, 0.1, 7.8, 19.9, sy, 8.25, mats.trimWhite);
  }

  // Breakfast Nook Calacatta Waterfall Table + 6 Curved Velvet Brass-Leg Tub Chairs + Split-Saucer Orb Pendants (photo 20!)
  const nkX = 14.5, nkZ = -11.2;
  addContactShadow(f1, 4.6, 8.2, nkX, 0.03, nkZ);
  box(f1, 3.55, 0.24, 7.65, nkX, 2.52, nkZ, mats.calacattaQuartz);
  box(f1, 3.55, 2.64, 0.26, nkX, 1.32, nkZ - 3.7, mats.calacattaQuartz);
  box(f1, 3.55, 2.64, 0.26, nkX, 1.32, nkZ + 3.7, mats.calacattaQuartz);

  for (const side of [-1, 1]) {
    for (const dz of [-2.3, 0, 2.3]) {
      const cx = nkX + side * 2.15;
      const cz = nkZ + dz;
      const chairG = new THREE.Group();
      chairG.position.set(cx, 0, cz);
      // At yaw = 0 chair backrest is at -Z and chair faces +Z.
      // side = -1 (West of table) -> yaw = +PI/2 (faces +X into table); side = +1 (East of table) -> yaw = -PI/2 (faces -X into table)!
      chairG.rotation.y = Math.atan2(nkX - cx, 0);
      cyl(chairG, 0.92, 0.88, 0.28, 22, 0, 1.56, 0.05, mats.boucleCream, true);
      if (THREE.Shape && THREE.ExtrudeGeometry) {
        // sy > 0 maps to lz = -sy < 0 (backrest on -Z side, matching tall brass backrest legs at lz = -0.78!)
        const cSh = new THREE.Shape();
        cSh.moveTo(-0.92, -0.2);
        cSh.bezierCurveTo(-0.98, 0.45, -0.55, 0.95, 0.0, 0.95);
        cSh.bezierCurveTo(0.55, 0.95, 0.98, 0.45, 0.92, -0.2);
        cSh.bezierCurveTo(0.88, -0.35, 0.72, -0.32, 0.72, -0.16);
        cSh.bezierCurveTo(0.75, 0.32, 0.42, 0.74, 0.0, 0.74);
        cSh.bezierCurveTo(-0.42, 0.74, -0.75, 0.32, -0.72, -0.16);
        cSh.bezierCurveTo(-0.72, -0.32, -0.88, -0.35, -0.92, -0.2);
        const cGeo = new THREE.ExtrudeGeometry(cSh, {
          depth: 0.96,
          bevelEnabled: true,
          bevelThickness: 0.08,
          bevelSize: 0.07,
          bevelSegments: 5,
          curveSegments: 24
        });
        const cBack = new THREE.Mesh(cGeo, mats.boucleCream);
        cBack.rotation.x = -Math.PI * 0.5;
        cBack.position.y = 1.62;
        cBack.castShadow = true;
        chairG.add(cBack);
      } else {
        cyl(chairG, 0.94, 0.94, 0.96, 16, 0, 2.1, -0.25, mats.boucleCream, true);
      }
      // 4 Signature External Brushed-Brass Vertical Legs (tall 2.48' legs on -Z backrest side, 1.56' front legs on +Z!)
      for (const [lx, lz, lh] of [[-0.62, -0.82, 2.48], [0.62, -0.82, 2.48], [-0.78, 0.44, 1.56], [0.78, 0.44, 1.56]]) {
        cyl(chairG, 0.032, 0.032, lh, 10, lx, lh * 0.5, lz, mats.brushedBrass);
      }
      f1.add(chairG);

      const px = nkX + side * 1.02;
      box(f1, 0.95, 0.015, 1.25, px, 2.65, cz, mats.bedroomCarpet, false, false);
      cyl(f1, 0.44, 0.42, 0.03, 18, px, 2.67, cz, mats.velvetTaupe);
      cyl(f1, 0.34, 0.32, 0.04, 18, px, 2.7, cz, mats.trimWhite);
      const pear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), mats.goldenPear || mats.cognacAccent);
      pear.scale.set(1.0, 1.38, 1.0);
      pear.position.set(px, 2.84, cz);
      f1.add(pear);
      cyl(f1, 0.1, 0.03, 0.24, 12, px - side * 0.35, 2.89, cz + 0.42, mats.clearGlass);
    }
  }

  // 3 Matte-Black Flat Split-Saucer & Glowing Opal-Orb Pendants (exact match to 20-interior.jpg!)
  for (const pz of [-13.7, -11.2, -8.7]) {
    cyl(f1, 0.22, 0.22, 0.08, 16, nkX, 9.94, pz, mats.tricornBlack);
    cyl(f1, 0.022, 0.022, 3.48, 8, nkX, 8.22, pz, mats.tricornBlack);
    const saucer = cyl(f1, 0.98, 0.98, 0.045, 32, nkX, 6.46, pz, mats.tricornBlack, true);
    saucer.rotation.z = 0.04;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 20), mats.warmLedGlow);
    orb.position.set(nkX, 6.44, pz);
    f1.add(orb);
    lightTargets.coves.push(orb);
  }
  colliders.push({ x0: 12.4, x1: 16.6, z0: -15.1, z1: -7.3, floor: 1 });
  addInteriorLight(f1, 20.5, 8.8, -9.0, 2.1, 28, 0xffebd0);

  addCeilingWafers(f1, 9.98, [
    [13.5, -17.0], [19.5, -17.0], [25.2, -17.0],
    [13.5, -11.2], [19.5, -11.2], [25.2, -11.2],
    [13.5, -5.0], [19.5, -5.0], [25.2, -5.0],
    [13.5, 0.5], [25.2, 0.5],
    [9.5, 6.5], [9.5, 12.0], [10.8, 16.2]
  ]);

  // =========================================================================
  // 4. FORMAL DINING ROOM, ENTRY FOYER & OFFICE
  // =========================================================================
  const entryRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.05, 10, 36), mats.warmLedGlow);
  entryRing1.position.set(10.8, 8.75, 18.8);
  entryRing1.rotation.set(Math.PI * 0.5 + 0.14, 0.2, 0);
  f1.add(entryRing1);
  const entryRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 10, 32), mats.warmLedGlow);
  entryRing2.position.set(10.8, 8.45, 18.8);
  entryRing2.rotation.set(Math.PI * 0.5 - 0.18, -0.2, 0);
  f1.add(entryRing2);
  lightTargets.coves.push(entryRing1, entryRing2);

  const dnX = 23.0, dnZ = 19.8;
  box(f1, 9.8, 0.06, 10.6, dnX, 0.03, dnZ, mats.rugShag, false, true);
  addContactShadow(f1, 4.6, 8.2, dnX, 0.06, dnZ);
  box(f1, 3.8, 0.22, 7.4, dnX, 2.5, dnZ, mats.darkEspressoWood);
  box(f1, 2.2, 2.4, 0.45, dnX, 1.2, dnZ - 2.5, mats.darkEspressoWood);
  box(f1, 2.2, 2.4, 0.45, dnX, 1.2, dnZ + 2.5, mats.darkEspressoWood);
  for (const side of [-1, 1]) {
    for (const dz of [-2.2, 0, 2.2]) {
      const cx = dnX + side * 2.25;
      const cz = dnZ + dz;
      box(f1, 1.5, 0.25, 1.5, cx, 1.55, cz, mats.boucleCream);
      box(f1, 0.3, 1.7, 1.45, cx + side * 0.65, 2.38, cz, mats.boucleCream);
      for (const [lx, lz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
        cyl(f1, 0.04, 0.03, 1.5, 8, cx + lx, 0.75, cz + lz, mats.darkEspressoWood);
      }
    }
  }
  cyl(f1, 0.42, 0.34, 1.25, 16, dnX, 3.22, dnZ, mats.lavastone, true);
  for (const sz of [-1.45, 1.45]) {
    const sc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.13, 12, 20), mats.lavastone);
    sc.position.set(dnX, 3.1, dnZ + sz);
    sc.rotation.y = Math.PI * 0.5;
    f1.add(sc);
  }
  box(f1, 5.2, 2.7, 1.5, 21.8, 1.35, 13.6, mats.darkEspressoWood);
  cyl(f1, 0.42, 0.5, 0.75, 14, 20.2, 3.45, 13.6, mats.warmLedGlow);

  box(f1, 0.8, 0.14, 2.6, dnX, 9.88, dnZ, mats.tricornBlack);
  cyl(f1, 0.03, 0.03, 2.9, 8, dnX, 8.4, dnZ - 1.0, mats.tricornBlack);
  cyl(f1, 0.03, 0.03, 2.9, 8, dnX, 8.4, dnZ + 1.0, mats.tricornBlack);
  box(f1, 0.12, 0.12, 5.2, dnX, 6.95, dnZ, mats.tricornBlack);
  for (let g = 0; g < 8; g++) {
    const gz = dnZ - 2.35 + g * 0.67;
    const gx = dnX + ((g % 2) - 0.5) * 0.72;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 18), mats.warmLedGlow);
    globe.scale.set(0.65, 1.0, 1.0);
    globe.rotation.z = (g % 2 === 0 ? 1 : -1) * 0.35;
    globe.position.set(gx, 6.95 + ((g % 3) - 1) * 0.15, gz);
    f1.add(globe);
    lightTargets.coves.push(globe);
  }
  colliders.push({ x0: 20.8, x1: 25.2, z0: 16.0, z1: 23.6, floor: 1 });
  addInteriorLight(f1, dnX, 7.8, dnZ, 1.9, 22, 0xffe5c0);

  box(f1, 1.1, 2.6, 2.6, 15.0, 1.3, 13.5, mats.brushedBrass, true);
  cyl(f1, 0.55, 0.65, 0.8, 16, 15.0, 3.45, 13.5, mats.tricornBlack, true);
  addInteriorLight(f1, 11.0, 8.6, 18.5, 1.5, 20, 0xffe6c4);

  box(f1, 6.8, 0.05, 7.4, -1.2, 0.03, 20.8, mats.rugShag, false, true);
  addContactShadow(f1, 5.8, 3.0, -1.2, 0.05, 20.8);
  box(f1, 5.4, 0.18, 2.6, -1.2, 2.48, 20.8, mats.walnutWood);
  box(f1, 0.2, 2.45, 2.4, -3.7, 1.22, 20.8, mats.tricornBlack);
  box(f1, 0.2, 2.45, 2.4, 1.3, 1.22, 20.8, mats.tricornBlack);
  // Executive Leather Office Chair facing Desk at Z = 20.8 (+Z)
  box(f1, 1.85, 0.24, 1.75, -1.2, 1.52, 18.45, mats.blackLeather || mats.upholsteryCharcoal);
  box(f1, 1.8, 1.95, 0.28, -1.2, 2.52, 17.65, mats.blackLeather || mats.upholsteryCharcoal);
  cyl(f1, 0.08, 0.08, 1.4, 10, -1.2, 0.72, 18.45, mats.tricornBlack);
  cyl(f1, 1.05, 1.05, 0.08, 16, -1.2, 0.06, 18.45, mats.tricornBlack);
  box(f1, 6.4, 2.8, 1.4, -1.5, 1.4, 16.0, mats.walnutWood);
  colliders.push({ x0: -4.0, x1: 1.6, z0: 19.4, z1: 22.2, floor: 1 });
  addInteriorLight(f1, -1.0, 8.6, 20.8, 1.5, 20, 0xffe6c4);

  // =========================================================================
  // 5. GROUND-FLOOR GUEST SUITE, BATHS & PATIO LOUNGE
  // =========================================================================
  box(f1, 8.8, 0.05, 9.6, -17.2, 0.03, -10.2, mats.cognacAccent, false, true);
  addContactShadow(f1, 7.2, 6.4, -15.4, 0.05, -10.2);
  box(f1, 0.55, 4.3, 6.0, -12.1, 2.15, -10.2, mats.upholsteryCharcoal);
  box(f1, 6.6, 1.1, 5.6, -15.4, 0.65, -10.2, mats.upholsteryCharcoal);
  box(f1, 6.2, 0.85, 5.3, -15.5, 1.55, -10.2, mats.beddingWhite);
  for (const nz of [-14.2, -6.2]) {
    box(f1, 1.8, 2.1, 2.0, -12.8, 1.05, nz, mats.darkEspressoWood);
    cyl(f1, 0.45, 0.55, 0.85, 14, -12.8, 3.05, nz, mats.warmLedGlow, false);
  }
  cyl(f1, 1.1, 1.1, 0.25, 20, -17.2, 9.85, -10.2, mats.warmLedGlow);
  colliders.push({ x0: -18.8, x1: -11.8, z0: -13.2, z1: -7.2, floor: 1 });
  addInteriorLight(f1, -17.5, 8.5, -10.2, 1.7, 22, 0xffe6c4);

  box(f1, 1.8, 2.8, 3.6, -28.6, 1.4, -12.5, mats.walnutWood);
  box(f1, 1.9, 0.14, 3.7, -28.55, 2.86, -12.5, mats.calacattaQuartz);
  box(f1, 0.08, 3.2, 3.2, -29.55, 5.2, -12.5, mats.mirrorSurface || mats.clearGlass);
  box(f1, 4.6, 7.6, 0.1, -27.2, 3.8, -15.4, mats.clearGlass);
  cyl(f1, 0.75, 0.65, 1.5, 14, -28.2, 0.75, -9.5, mats.trimWhite);

  box(f1, 2.8, 2.6, 1.7, 16.2, 1.5, 5.2, mats.walnutWood);
  box(f1, 2.9, 0.14, 1.8, 16.2, 2.85, 5.2, mats.calacattaQuartz);
  cyl(f1, 1.15, 1.15, 0.08, 24, 16.2, 5.2, 4.35, mats.mirrorSurface || mats.clearGlass).rotation.x = Math.PI * 0.5;
  cyl(f1, 0.72, 0.62, 1.5, 14, 17.4, 0.75, 10.6, mats.trimWhite);

  box(f1, 6.2, 1.6, 1.6, -23.5, 0.8, 2.8, mats.walnutWood);
  addInteriorLight(f1, -18.5, 8.8, 17.5, 1.6, 26, 0xffe6c4);

  // Patio Lounge Set
  box(f1, 10.8, 0.05, 9.8, 16.8, 0.02, -27.5, mats.upholsteryCharcoal, false, true);
  box(f1, 2.8, 1.3, 6.2, 13.0, 0.65, -27.5, mats.tricornBlack);
  box(f1, 2.5, 0.35, 5.8, 13.1, 1.4, -27.5, mats.boucleCream);
  box(f1, 0.4, 1.2, 6.0, 11.8, 1.9, -27.5, mats.tricornBlack);
  for (const cz of [-31.2, -23.8]) {
    const outSide = cz < -27.5 ? -1 : 1; // Backrest on outer Z edge so both chairs face inward toward -27.5!
    box(f1, 2.5, 1.3, 2.5, 17.4, 0.65, cz, mats.tricornBlack);
    box(f1, 2.2, 0.32, 2.2, 17.4, 1.38, cz, mats.boucleCream);
    box(f1, 2.5, 1.15, 0.35, 17.4, 1.85, cz + outSide * 1.08, mats.tricornBlack);
  }
  box(f1, 2.2, 1.15, 3.8, 16.6, 0.58, -27.5, mats.clearGlass);
  cyl(f1, 0.85, 0.85, 1.6, 18, 14.2, 0.8, -31.2, mats.tricornBlack, true);

  // =========================================================================
  // 6. UPPER FLOOR SUITES (Exact Primary Crown Chandelier & Botanical Wall — photos 48/49!)
  // =========================================================================
  const Y2 = HEIGHTS.f2Floor;

  function addIndoorPlant(parent, px, py, pz, tall = false) {
    cyl(parent, 0.72, 0.52, 1.65, 16, px, py + 0.82, pz, mats.trimWhite, true);
    const h = tall ? 4.8 : 2.6;
    cyl(parent, 0.06, 0.09, h, 8, px, py + 1.4 + h * 0.4, pz, mats.treeTrunk);
    const leaves = tall ? 9 : 6;
    for (let i = 0; i < leaves; i++) {
      const ang = (i / leaves) * Math.PI * 2;
      const ly = py + 2.2 + (i / leaves) * (h * 0.75);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), mats.shrubFoliage);
      leaf.scale.set(1.3, 0.14, 0.85);
      leaf.position.set(px + Math.cos(ang) * 0.65, ly, pz + Math.sin(ang) * 0.65);
      leaf.rotation.set(0.35 * Math.sin(ang), ang, 0.28 * Math.cos(ang));
      leaf.castShadow = true;
      parent.add(leaf);
    }
  }

  // 6a. Primary Bedroom Suite (Embossed Botanical Wallpaper + Wingback Bed + Real Agate Art + Crown Chandelier — photo 49!)
  box(f2, 0.08, 8.9, 19.2, 27.12, Y2 + 4.45, -24.2, mats.botanicalWallpaper || mats.diningWallpaper);
  box(f2, 12.4, 0.08, 13.2, 19.2, Y2 + 0.04, -24.0, mats.rugShag, false, true);
  addContactShadow(f2, 7.6, 7.0, 23.2, Y2 + 0.05, -23.5);
  // Tall Charcoal-Espresso Winged Headboard (with side wings!)
  box(f2, 0.55, 5.25, 7.0, 26.68, Y2 + 2.62, -23.5, mats.velvetTaupe);
  box(f2, 1.25, 5.2, 0.38, 26.25, Y2 + 2.6, -26.9, mats.velvetTaupe);
  box(f2, 1.25, 5.2, 0.38, 26.25, Y2 + 2.6, -20.1, mats.velvetTaupe);
  box(f2, 7.0, 1.12, 6.5, 23.2, Y2 + 0.58, -23.5, mats.velvetTaupe);
  box(f2, 6.65, 0.94, 6.15, 23.1, Y2 + 1.52, -23.5, mats.beddingWhite);
  // Layered Euro Shams + Gold Lumbar Pillow + Soft Taupe Throw Blanket
  for (const pz of [-25.3, -23.5, -21.7]) {
    box(f2, 0.55, 1.35, 1.65, 25.85, Y2 + 2.38, pz, mats.boucleCream);
  }
  box(f2, 0.45, 0.72, 2.2, 25.2, Y2 + 2.1, -23.5, mats.brushedBrass);
  const bedThrow = new THREE.Mesh(new THREE.SphereGeometry(0.85, 18, 14), mats.bedroomCarpet);
  bedThrow.scale.set(1.25, 0.18, 2.2);
  bedThrow.position.set(20.6, Y2 + 2.02, -21.9);
  bedThrow.rotation.y = 0.25;
  f2.add(bedThrow);
  // Bouclé Waterfall Bench with Side Arms at Foot of Bed (photo 49!)
  box(f2, 1.68, 1.38, 4.7, 18.55, Y2 + 0.69, -23.5, mats.boucleCream);
  box(f2, 1.72, 1.78, 0.28, 18.55, Y2 + 0.89, -25.85, mats.boucleCream);
  box(f2, 1.72, 1.78, 0.28, 18.55, Y2 + 0.89, -21.15, mats.boucleCream);
  for (const nz of [-28.1, -18.9]) {
    cyl(f2, 1.08, 1.08, 2.18, 24, 25.8, Y2 + 1.09, nz, mats.ribbedSpaTile || mats.walnutWood, true);
    cyl(f2, 0.26, 0.3, 1.08, 16, 25.8, Y2 + 2.68, nz, mats.trimWhite);
    cyl(f2, 0.6, 0.68, 0.88, 20, 25.8, Y2 + 3.48, nz, mats.warmLedGlow);
  }
  // Real Rectified Gold-Framed Blue-Gold Agate Painting on Primary Suite Wall (exact photo 49!)
  box(f2, 7.05, 4.35, 0.1, 18.8, Y2 + 5.35, -14.84, mats.brushedBrass);
  box(f2, 6.85, 4.15, 0.08, 18.8, Y2 + 5.35, -14.89, mats.primaryAgateArt || mats.abstractPainting, false, false);
  // Sculptural 16-Cylinder Black-and-LED Crown Wave Chandelier + Suspension Cables (photo 49!)
  const crownRing = new THREE.Group();
  crownRing.position.set(19.5, Y2 + 7.45, -23.8);
  const cTorus = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.055, 14, 48), mats.warmLedGlow);
  cTorus.rotation.x = Math.PI * 0.5;
  crownRing.add(cTorus);
  lightTargets.coves.push(cTorus);
  for (let c = 0; c < 16; c++) {
    const a = (c / 16) * Math.PI * 2;
    const waveY = (c % 2 === 0 ? 0.1 : -0.1);
    cyl(crownRing, 0.14, 0.14, 0.44, 14, Math.cos(a) * 1.78, waveY, Math.sin(a) * 1.78, mats.tricornBlack);
    if (c % 4 === 0) {
      cyl(crownRing, 0.01, 0.01, 1.55, 6, Math.cos(a) * 0.9, 0.78, Math.sin(a) * 0.9, mats.tricornBlack);
    }
  }
  f2.add(crownRing);
  addInteriorLight(f2, 19.2, Y2 + 7.8, -24.0, 1.95, 26, 0xffebd0);

  // 6b. Primary Spa Bathroom
  box(f2, 2.2, 8.9, 2.15, 15.6, Y2 + 4.45, -13.2, mats.walnutWood);
  box(f2, 2.2, 8.9, 2.15, 26.1, Y2 + 4.45, -13.2, mats.walnutWood);
  box(f2, 8.3, 2.05, 2.0, 20.85, Y2 + 1.78, -13.25, mats.walnutWood);
  box(f2, 8.4, 0.16, 2.12, 20.85, Y2 + 2.88, -13.2, mats.calacattaQuartz);
  const toeKickGlow = box(f2, 7.8, 0.12, 0.25, 20.85, Y2 + 0.68, -12.6, mats.warmLedGlow, false, false);
  lightTargets.coves.push(toeKickGlow);

  for (const sx of [18.5, 23.2]) {
    box(f2, 1.7, 0.05, 1.15, sx, Y2 + 2.97, -13.15, mats.trimWhite);
    cyl(f2, 0.04, 0.05, 0.65, 10, sx, Y2 + 3.3, -13.85, mats.stainlessSteel);
    const halo = cyl(f2, 1.15, 1.15, 0.08, 28, sx, Y2 + 5.55, -14.18, mats.warmLedGlow);
    halo.scale.set(0.95, 1.0, 1.68);
    halo.rotation.x = Math.PI * 0.5;
    lightTargets.coves.push(halo);
    const mir = cyl(f2, 1.02, 1.02, 0.1, 28, sx, Y2 + 5.55, -14.15, mats.mirrorSurface);
    mir.scale.set(0.95, 1.0, 1.65);
    mir.rotation.x = Math.PI * 0.5;
  }
  for (const [gx, gy] of [[20.7, 6.4], [21.05, 5.75], [20.8, 5.15]]) {
    cyl(f2, 0.012, 0.012, 8.9 - gy, 6, gx, Y2 + (8.9 + gy) * 0.5, -13.5, mats.tricornBlack);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), mats.warmLedGlow);
    gl.position.set(gx, Y2 + gy, -13.5);
    f2.add(gl);
    lightTargets.coves.push(gl);
  }
  cyl(f2, 0.24, 0.18, 0.85, 14, 20.9, Y2 + 3.38, -13.3, mats.trimWhite, true);

  addContactShadow(f2, 3.2, 5.8, 24.8, Y2 + 0.03, -8.6);
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.32, 2.15, 32), mats.trimWhite);
  tub.scale.set(0.76, 1.0, 1.88);
  tub.position.set(24.8, Y2 + 1.08, -8.6);
  tub.castShadow = true;
  f2.add(tub);
  cyl(f2, 0.06, 0.08, 2.55, 12, 26.35, Y2 + 1.28, -8.6, mats.tricornBlack, true);
  cyl(f2, 0.82, 0.82, 0.06, 20, 22.8, Y2 + 1.95, -10.8, mats.clearGlass);
  cyl(f2, 0.84, 0.84, 0.05, 20, 22.8, Y2 + 1.94, -10.8, mats.brushedBrass);
  for (const [lx, lz] of [[-0.55, -0.55], [0.55, -0.55], [0, 0.65]]) {
    cyl(f2, 0.025, 0.025, 1.94, 8, 22.8 + lx, Y2 + 0.97, -10.8 + lz, mats.brushedBrass);
  }
  box(f2, 0.65, 0.24, 0.55, 22.85, Y2 + 2.1, -10.7, mats.trimWhite);

  // Walk-In Glass Shower on X = 13.5..18.0, Z = -6.8..-2.5 (opposite side of WIC door from Tub — exact floor2.png!)
  box(f2, 0.08, 7.8, 4.3, 18.0, Y2 + 3.9, -4.65, mats.railingGlass || mats.clearGlass);
  box(f2, 2.5, 7.8, 0.08, 16.75, Y2 + 3.9, -6.8, mats.railingGlass || mats.clearGlass);
  box(f2, 0.12, 0.12, 4.35, 18.0, Y2 + 7.8, -4.65, mats.tricornBlack);
  const showerNiche = box(f2, 0.18, 0.12, 2.2, 13.82, Y2 + 4.8, -4.65, mats.warmLedGlow, false, false);
  lightTargets.coves.push(showerNiche);
  cyl(f2, 0.45, 0.45, 0.05, 16, 15.8, Y2 + 7.95, -4.65, mats.tricornBlack);
  // Toilet inside Enclosed WC Room (X = 22.4..27.5, Z = -5.8..-2.5)
  cyl(f2, 0.72, 0.62, 1.5, 14, 25.6, Y2 + 0.75, -4.15, mats.trimWhite);
  addInteriorLight(f2, 20.5, Y2 + 7.8, -8.5, 1.8, 20, 0xfff0d6);

  // 6c. Pass-Through Primary Walk-In Closet (U-Shaped Custom R&S Organizers per Sheet A8!) -> Laundry Room
  {
    const garmentPalette = [
      mats.beddingWhite,
      mats.boucleCream,
      mats.upholsteryCharcoal,
      mats.velvetTaupe,
      mats.cognacAccent,
      mats.sheerLinen || mats.beddingWhite
    ];

    const addHangingRack = (axis, rx, rodY, rz, len, count, gHeight = 2.45) => {
      // Matte-black steel hanging rod + end wall/panel brackets
      const rod = cyl(f2, 0.032, 0.032, len, 12, rx, rodY, rz, mats.tricornBlack, true);
      if (axis === 'x') {
        rod.rotation.z = Math.PI * 0.5;
      } else {
        rod.rotation.x = Math.PI * 0.5;
      }
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0 : (i / (count - 1) - 0.5) * (len - 0.36);
        const gx = axis === 'x' ? rx + t : rx;
        const gz = axis === 'z' ? rz + t : rz;
        const gMat = garmentPalette[(i * 3 + Math.round(Math.abs(rx + rz))) % garmentPalette.length];
        const hDrop = gHeight * (0.86 + ((i * 7) % 4) * 0.06);
        const thick = 0.13 + ((i % 3) * 0.025);
        const shoulderW = 1.18;

        // Metal hanger hook + slim wooden/black shoulder bar
        cyl(f2, 0.008, 0.008, 0.16, 6, gx, rodY - 0.07, gz, mats.tricornBlack);
        if (axis === 'x') {
          box(f2, 0.035, 0.05, 0.92, gx, rodY - 0.16, gz, mats.walnutWood);
          box(f2, thick, hDrop, shoulderW, gx, rodY - 0.18 - hDrop * 0.5, gz, gMat, true);
        } else {
          box(f2, 0.92, 0.05, 0.035, gx, rodY - 0.16, gz, mats.walnutWood);
          box(f2, shoulderW, hDrop, thick, gx, rodY - 0.18 - hDrop * 0.5, gz, gMat, true);
        }
      }
    };

    const addFoldedStack = (fx, fy, fz, w = 0.95, d = 0.95) => {
      box(f2, w, 0.14, d, fx, fy + 0.07, fz, mats.upholsteryCharcoal);
      box(f2, w * 0.94, 0.14, d * 0.94, fx, fy + 0.21, fz, mats.boucleCream);
      box(f2, w * 0.88, 0.13, d * 0.88, fx, fy + 0.35, fz, mats.velvetTaupe);
    };

    const addShoeRow = (axis, sx, sy, sz, len, pairs = 3) => {
      const shoeMats = [mats.tricornBlack, mats.cognacAccent, mats.velvetTaupe, mats.boucleCream];
      for (let p = 0; p < pairs; p++) {
        const off = pairs === 1 ? 0 : (p / (pairs - 1) - 0.5) * (len - 0.55);
        const sm = shoeMats[p % shoeMats.length];
        for (const side of [-0.13, 0.13]) {
          if (axis === 'x') {
            box(f2, 0.21, 0.18, 0.72, sx + off + side, sy + 0.09, sz, sm);
          } else {
            box(f2, 0.72, 0.18, 0.21, sx, sy + 0.09, sz + off + side, sm);
          }
        }
      }
    };

    // --- 1. WEST U-SHAPED CUSTOM CLOSET SYSTEM (X = 13.76..18.12, Z = -2.24..+4.74) ---
    // Crisp satin-white vertical partition uprights (0.07' architectural melamine, NOT solid crates!)
    for (const pz of [-2.2, -0.15, 2.45, 4.7]) {
      box(f2, 1.34, 7.55, 0.07, 14.44, Y2 + 3.78, pz, mats.trimWhite);
    }
    // North & South U-return outer end panels at X = 18.10 (clear of X = 18.6..21.8 doors!)
    box(f2, 0.07, 7.55, 1.32, 18.1, Y2 + 3.78, -1.58, mats.trimWhite);
    box(f2, 0.07, 7.55, 1.32, 18.1, Y2 + 3.78, 4.08, mats.trimWhite);

    // Continuous U-Shaped Top Shelf (Y2 + 6.85) + Storage Linen Boxes above
    box(f2, 1.36, 0.08, 6.96, 14.44, Y2 + 6.85, 1.25, mats.trimWhite);
    box(f2, 3.0, 0.08, 1.32, 16.6, Y2 + 6.85, -1.58, mats.trimWhite);
    box(f2, 3.0, 0.08, 1.32, 16.6, Y2 + 6.85, 4.08, mats.trimWhite);
    for (const bz of [-1.25, 0.65, 1.75, 3.65]) {
      box(f2, 1.05, 0.58, 0.88, 14.42, Y2 + 7.18, bz, mats.boucleCream);
    }
    box(f2, 0.92, 0.55, 1.0, 16.5, Y2 + 7.17, -1.58, mats.velvetTaupe);
    box(f2, 0.92, 0.55, 1.0, 16.5, Y2 + 7.17, 4.08, mats.boucleCream);

    // Center West Built-In 4-Drawer Chest + Quartz Valet Counter + Open Display Shelves (Z = -0.15..+2.45)
    box(f2, 1.28, 2.84, 2.52, 14.42, Y2 + 1.42, 1.15, mats.trimWhite);
    for (let d = 0; d < 4; d++) {
      const dy = Y2 + 0.42 + d * 0.64;
      box(f2, 0.06, 0.56, 2.42, 15.09, dy, 1.15, mats.walnutWood);
      box(f2, 0.07, 0.035, 0.58, 15.14, dy + 0.1, 1.15, mats.tricornBlack);
    }
    box(f2, 1.38, 0.09, 2.58, 14.45, Y2 + 2.9, 1.15, mats.calacattaQuartz);
    box(f2, 0.62, 0.07, 0.95, 14.55, Y2 + 2.98, 1.15, mats.brushedBrass);
    for (const sy of [4.05, 5.18, 6.12]) {
      box(f2, 1.32, 0.07, 2.52, 14.43, Y2 + sy, 1.15, mats.trimWhite);
    }
    addFoldedStack(14.46, Y2 + 4.09, 0.55, 0.92, 0.95);
    addFoldedStack(14.46, Y2 + 4.09, 1.75, 0.92, 0.95);
    addFoldedStack(14.46, Y2 + 5.22, 1.15, 0.92, 1.05);
    // Designer handbag & hat box on upper cubbies
    box(f2, 0.55, 0.52, 0.78, 14.52, Y2 + 6.42, 0.65, mats.cognacAccent);
    cyl(f2, 0.42, 0.42, 0.44, 18, 14.5, Y2 + 6.38, 1.72, mats.boucleCream);
    // Warm vertical recessed LED closet strips inside center tower
    for (const lz of [-0.08, 2.38]) {
      const strip = box(f2, 0.04, 3.85, 0.04, 15.04, Y2 + 4.9, lz, mats.warmLedGlow, false, false);
      lightTargets.coves.push(strip);
    }

    // West Double-Hang Bays (Z = -2.16..-0.2 & Z = 2.5..4.66) + North/South U-Return Racks & Shoe Shelves
    for (const [zMid, span] of [[-1.18, 1.94], [3.58, 2.12]]) {
      box(f2, 1.3, 0.07, span, 14.43, Y2 + 3.62, zMid, mats.trimWhite);
      addHangingRack('z', 14.52, Y2 + 6.52, zMid, span - 0.08, 5, 2.35);
      addHangingRack('z', 14.52, Y2 + 3.32, zMid, span - 0.08, 5, 2.25);
    }
    // North U-Return (X = 15.12..18.06, Z = -1.58): Full-Length Coats/Dresses + Bottom Shoe Shelf
    addHangingRack('x', 16.58, Y2 + 6.52, -1.55, 2.86, 6, 3.85);
    box(f2, 2.94, 0.06, 1.26, 16.6, Y2 + 0.32, -1.58, mats.trimWhite);
    box(f2, 2.94, 0.06, 1.26, 16.6, Y2 + 1.05, -1.58, mats.trimWhite);
    addShoeRow('x', 16.6, Y2 + 0.35, -1.55, 2.6, 3);
    addShoeRow('x', 16.6, Y2 + 1.08, -1.55, 2.6, 3);

    // South U-Return (X = 15.12..18.06, Z = +4.08): Upper Shirts/Blazers + 3-Tier Open Shoe Display
    addHangingRack('x', 16.58, Y2 + 6.52, 4.05, 2.86, 6, 2.55);
    for (const shY of [0.32, 1.12, 1.92]) {
      box(f2, 2.94, 0.06, 1.26, 16.6, Y2 + shY, 4.08, mats.trimWhite);
      addShoeRow('x', 16.6, Y2 + shY + 0.03, 4.05, 2.6, 3);
    }

    // --- 2. EAST U-SHAPED CUSTOM CLOSET SYSTEM (X = 22.95..27.18, Z = -2.24..+4.74) ---
    for (const pz of [-2.2, 0.05, 2.45, 4.7]) {
      box(f2, 1.34, 7.55, 0.07, 26.52, Y2 + 3.78, pz, mats.trimWhite);
    }
    box(f2, 0.07, 7.55, 1.32, 22.96, Y2 + 3.78, -1.58, mats.trimWhite);
    box(f2, 0.07, 7.55, 1.32, 22.96, Y2 + 3.78, 4.08, mats.trimWhite);

    // Continuous East U-Shaped Top Shelf (Y2 + 6.85) + Storage Bins
    box(f2, 1.36, 0.08, 6.96, 26.52, Y2 + 6.85, 1.25, mats.trimWhite);
    box(f2, 2.88, 0.08, 1.32, 24.42, Y2 + 6.85, -1.58, mats.trimWhite);
    box(f2, 2.88, 0.08, 1.32, 24.42, Y2 + 6.85, 4.08, mats.trimWhite);
    for (const bz of [-1.15, 1.25, 3.65]) {
      box(f2, 1.05, 0.58, 0.92, 26.54, Y2 + 7.18, bz, mats.boucleCream);
    }

    // Center East Built-In 4-Drawer Vanity Bank + Backlit Dressing Mirror (Z = 0.05..2.45)
    box(f2, 1.28, 2.84, 2.34, 26.54, Y2 + 1.42, 1.25, mats.trimWhite);
    for (let d = 0; d < 4; d++) {
      const dy = Y2 + 0.42 + d * 0.64;
      box(f2, 0.06, 0.56, 2.24, 25.87, dy, 1.25, mats.walnutWood);
      box(f2, 0.07, 0.035, 0.56, 25.82, dy + 0.1, 1.25, mats.tricornBlack);
    }
    box(f2, 1.38, 0.09, 2.38, 26.51, Y2 + 2.9, 1.25, mats.calacattaQuartz);
    // Tall Framed Dressing Mirror + Warm Vertical Side LED Glow
    box(f2, 0.06, 3.55, 1.88, 27.1, Y2 + 4.92, 1.25, mats.tricornBlack);
    box(f2, 0.04, 3.4, 1.74, 27.06, Y2 + 4.92, 1.25, mats.mirrorSurface, false);
    for (const mz of [0.24, 2.26]) {
      const mGlow = box(f2, 0.04, 3.45, 0.04, 27.05, Y2 + 4.92, mz, mats.warmLedGlow, false, false);
      lightTargets.coves.push(mGlow);
    }

    // East Double-Hang Bays + North/South U-Return Racks
    for (const [zMid, span] of [[-1.08, 2.14], [3.58, 2.12]]) {
      box(f2, 1.3, 0.07, span, 26.53, Y2 + 3.62, zMid, mats.trimWhite);
      addHangingRack('z', 26.44, Y2 + 6.52, zMid, span - 0.08, 5, 2.35);
      addHangingRack('z', 26.44, Y2 + 3.32, zMid, span - 0.08, 5, 2.25);
    }
    addHangingRack('x', 24.42, Y2 + 6.52, -1.55, 2.74, 5, 2.65);
    box(f2, 2.8, 0.06, 1.26, 24.42, Y2 + 0.35, -1.58, mats.trimWhite);
    box(f2, 2.8, 0.06, 1.26, 24.42, Y2 + 1.15, -1.58, mats.trimWhite);
    addShoeRow('x', 24.42, Y2 + 0.38, -1.55, 2.45, 3);
    addShoeRow('x', 24.42, Y2 + 1.18, -1.55, 2.45, 3);

    addHangingRack('x', 24.42, Y2 + 6.52, 4.05, 2.74, 5, 3.75);
    box(f2, 2.8, 0.06, 1.26, 24.42, Y2 + 0.35, 4.08, mats.trimWhite);
    addShoeRow('x', 24.42, Y2 + 0.38, 4.05, 2.45, 3);

    // Ceiling Wafer Lights, Warm WIC Illumination & Blueprint 22"x30" Attic Access Trim ([X] on floor2.png!)
    addCeilingWafers(f2, Y2 + 8.98, [[16.9, 1.25], [23.5, 1.25], [20.2, 8.2]]);
    addInteriorLight(f2, 20.4, Y2 + 7.85, 1.25, 1.75, 16, 0xfff2dc);
    box(f2, 2.45, 0.04, 1.85, 23.6, Y2 + 8.98, 0.35, mats.trimWhite, false, false);
  }
  // Laundry Washer & Dryer + Quartz Countertop along Z = 10.1 (X = 22.4..27.1) & Utility Sink on X = 26.2 — clear of pass-through door!
  box(f2, 2.3, 2.9, 2.3, 23.4, Y2 + 1.45, 10.1, mats.trimWhite);
  box(f2, 2.3, 2.9, 2.3, 25.85, Y2 + 1.45, 10.1, mats.trimWhite);
  cyl(f2, 0.72, 0.72, 0.1, 20, 23.4, Y2 + 1.65, 8.92, mats.tricornBlack).rotation.x = Math.PI * 0.5;
  cyl(f2, 0.72, 0.72, 0.1, 20, 25.85, Y2 + 1.65, 8.92, mats.tricornBlack).rotation.x = Math.PI * 0.5;
  box(f2, 4.9, 0.16, 2.5, 24.6, Y2 + 3.0, 10.1, mats.calacattaQuartz);
  box(f2, 1.8, 2.9, 2.8, 26.25, Y2 + 1.45, 6.9, mats.walnutWood);
  box(f2, 1.9, 0.16, 2.9, 26.2, Y2 + 3.0, 6.9, mats.calacattaQuartz);

  // 6d. Family / Media Lounge
  box(f2, 11.2, 0.05, 12.6, -19.8, Y2 + 0.03, -9.5, mats.bedroomCarpet, false, true);
  addContactShadow(f2, 9.4, 8.8, -21.2, Y2 + 0.04, -10.8);
  box(f2, 8.8, 1.32, 3.15, -20.2, Y2 + 0.66, -13.2, mats.blackLeather);
  box(f2, 3.15, 1.32, 8.0, -23.1, Y2 + 0.66, -9.2, mats.blackLeather);
  box(f2, 8.8, 1.18, 0.75, -20.2, Y2 + 1.85, -14.4, mats.blackLeather);
  box(f2, 0.75, 1.18, 8.0, -24.3, Y2 + 1.85, -9.2, mats.blackLeather);
  box(f2, 3.2, 0.08, 3.2, -19.2, Y2 + 1.35, -9.4, mats.smokedGlass);
  box(f2, 3.1, 0.08, 3.1, -19.2, Y2 + 0.45, -9.4, mats.mirrorSurface);
  for (const [lx, lz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) {
    box(f2, 0.09, 1.38, 0.09, -19.2 + lx, Y2 + 0.69, -9.4 + lz, mats.tricornBlack);
  }
  addIndoorPlant(f2, -25.4, Y2, -16.4, true);
  box(f2, 1.5, 2.0, 6.8, -12.6, Y2 + 1.0, -9.5, mats.tricornBlack);
  box(f2, 0.14, 3.05, 5.3, -11.9, Y2 + 4.85, -9.5, mats.tvScreen, false, false);
  box(f2, 5.2, 3.0, 1.8, -23.8, Y2 + 1.5, 2.8, mats.walnutWood);
  box(f2, 5.3, 0.14, 1.9, -23.8, Y2 + 3.06, 2.8, mats.calacattaQuartz);
  addCeilingWafers(f2, Y2 + 8.98, [[-23.5, -13.5], [-16.0, -13.5], [-23.5, -5.5], [-16.0, -5.5], [-3.0, 2.8], [4.0, 2.8]]);
  addInteriorLight(f2, -19.5, Y2 + 7.8, -8.0, 1.85, 25, 0xffebd0);

  // 6e. Secondary Bedrooms 2, 3, 4 & Baths (Slim Channeled Headboard & Wall-Flush Framed Diptychs — photos 28 & 33!)
  const addBedroomSet = (bx, bz, bedRotY, opts = {}) => {
    const bg = new THREE.Group();
    bg.position.set(bx, Y2, bz);
    bg.rotation.y = bedRotY;
    addContactShadow(bg, 5.8, 6.8, 0, 0.03, 0.2);
    const hbMat = opts.whiteHeadboard ? mats.trimWhite : mats.upholsteryCharcoal;
    // Slim 2.2-inch Channeled Headboard flush against wall at lz = -3.32
    box(bg, 5.4, 3.85, 0.18, 0, 1.95, -3.22, hbMat);
    box(bg, 5.2, 0.95, 6.2, 0, 0.5, -0.05, mats.beddingWhite);
    box(bg, 4.9, 0.76, 5.8, 0, 1.32, 0.05, mats.beddingWhite);
    for (const px of [-1.25, 1.25]) {
      box(bg, 2.0, 0.95, 0.45, px, 2.05, -2.75, mats.boucleCream);
    }
    box(bg, 1.9, 0.58, 0.35, 0, 1.88, -2.35, mats.brushedBrass);
    box(bg, 4.2, 1.25, 1.45, 0, 0.62, 3.75, opts.whiteHeadboard ? mats.rugShag : mats.cognacAccent);
    // Gallery-Framed Diptych Paintings mounted FLUSH on the wall at lz = -3.30 (zero floating ledges!)
    for (const dx of [-1.22, 1.22]) {
      box(bg, 1.95, 2.55, 0.04, dx, 5.45, -3.31, mats.brushedBrass, false, false);
      box(bg, 1.83, 2.43, 0.05, dx, 5.45, -3.29, mats.abstractPainting || mats.cognacAccent, false, false);
    }
    for (const sx of [-3.55, 3.55]) {
      box(bg, 1.65, 1.95, 1.5, sx, 0.98, -2.55, opts.whiteNightstands ? mats.trimWhite : mats.tricornBlack);
      const shade = cyl(bg, 0.38, 0.44, 0.78, 16, sx, 2.42, -2.55, mats.warmLedGlow);
      lightTargets.coves.push(shade);
    }
    if (opts.hasDesk) {
      box(bg, 4.2, 0.15, 2.0, -3.2, 2.45, 3.2, mats.trimWhite);
      box(bg, 1.4, 2.4, 1.9, -4.5, 1.2, 3.2, mats.walnutWood);
    }
    f2.add(bg);
  };

  // Bedroom 2 (NW Corner — flush against X = -27.5 wall, photo 33!)
  addBedroomSet(-23.85, 15.2, Math.PI * 0.5, { hasDesk: true, whiteNightstands: true });
  addInteriorLight(f2, -21.0, Y2 + 7.6, 15.2, 1.65, 20, 0xffe6c4);

  // Bedroom 3 (Front-Center — flush against X = +0.6 right wall so window is on right, exact photo 28 & floor2.png!)
  addBedroomSet(-2.78, 18.8, -Math.PI * 0.5, { whiteHeadboard: true });
  // Built-in Closet Doors on X = -12.2 left wall of Bedroom 3 per floor2.png!
  box(f2, 0.16, 7.2, 5.2, -11.82, Y2 + 3.6, 18.2, mats.trimWhite);
  addInteriorLight(f2, -5.8, Y2 + 7.6, 18.8, 1.65, 20, 0xffe6c4);

  // Bedroom 4 (Front-Right En-Suite — flush against Z = 11.6 wall, photo 01!)
  addBedroomSet(12.2, 15.2, 0, { whiteHeadboard: false });
  addInteriorLight(f2, 11.8, Y2 + 7.6, 17.5, 1.7, 20, 0xffe6c4);

  // Upper Hall Bath 2 (Z = 4.0..9.0)
  box(f2, 4.6, 2.7, 1.8, -19.5, Y2 + 1.35, 5.15, mats.walnutWood);
  box(f2, 4.7, 0.14, 1.9, -19.5, Y2 + 2.75, 5.15, mats.calacattaQuartz);
  box(f2, 2.6, 1.9, 4.6, -25.8, Y2 + 0.95, 6.5, mats.trimWhite);

  // Bedroom 4 En-Suite Bath 3 (X = 18.6..27.5, Z = 11.5..21.8)
  box(f2, 1.8, 2.7, 4.2, 26.2, Y2 + 1.35, 16.6, mats.walnutWood);
  box(f2, 1.9, 0.14, 4.3, 26.15, Y2 + 2.75, 16.6, mats.calacattaQuartz);
  box(f2, 4.8, 7.4, 0.1, 21.2, Y2 + 3.7, 14.1, mats.railingGlass || mats.clearGlass);
  box(f2, 4.9, 0.12, 0.14, 21.2, Y2 + 7.35, 14.1, mats.tricornBlack);
  cyl(f2, 0.72, 0.62, 1.5, 14, 25.8, Y2 + 0.75, 20.1, mats.trimWhite);

  return { f1Interior: f1, f2Interior: f2 };
}

export function sampleWalkableFloorY(x, z, currentY) {
  if (z >= 4.7 && z <= 8.0 && x >= -2.5 && x <= 5.2 && currentY < 8.5) {
    const t = Math.max(0, Math.min(1, (4.6 - x) / 6.8));
    return t * 5.7;
  }
  if (z >= 4.7 && z <= 11.6 && x >= -7.5 && x <= -2.0 && currentY > 2.2 && currentY < 9.2) {
    return 5.7;
  }
  if (z >= 8.0 && z <= 11.6 && x >= -2.5 && x <= 5.6 && currentY > 3.2) {
    const t = Math.max(0, Math.min(1, (x - -2.2) / 7.2));
    return 5.7 + t * 5.7;
  }

  const inHouse2 =
    x >= -27.5 &&
    x <= 27.5 &&
    z >= -34.0 &&
    z <= 25.4 &&
    !(x > -11.3 && x < 9.3 && z > -20.0 && z < 1.0);
  if (currentY >= 8.8 && inHouse2) {
    return HEIGHTS.f2Floor;
  }

  if (x >= -30.2 && x <= 30.2 && z >= -35.2 && z <= 28.0) {
    return 0.0;
  }
  if (z > 28.0) {
    if (z > 46.0) return -2.2;
    return -0.65;
  }
  if (z < -41.5) {
    return 2.6;
  }
  return -0.25;
}
