// Structural & Photorealistic Exterior/Interior Shell Builder (v2)
// Adds: Walkable raycast slabs, interior white Craftsman window casings & sills, 6" satin-white baseboards,
//       chevron walnut entry door, architectural gutters & downspouts, and blue-ember outdoor fireplace

import { HEIGHTS } from './data.js';

function createHipRoofGeometry(THREE, x0, x1, z0, z1, yBase, yPeak) {
  const w = x1 - x0;
  const d = z1 - z0;
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;

  let rx0 = cx, rx1 = cx, rz0 = cz, rz1 = cz;
  if (w >= d) {
    const halfRidge = (w - d) * 0.5;
    rx0 = cx - halfRidge;
    rx1 = cx + halfRidge;
  } else {
    const halfRidge = (d - w) * 0.5;
    rz0 = cz - halfRidge;
    rz1 = cz + halfRidge;
  }

  const p0 = [x0, yBase, z0];
  const p1 = [x1, yBase, z0];
  const p2 = [x1, yBase, z1];
  const p3 = [x0, yBase, z1];
  const rA = [rx0, yPeak, rz0];
  const rB = w >= d ? [rx1, yPeak, rz0] : [rx0, yPeak, rz1];

  const positions = [];
  const uvs = [];
  const pushTri = (a, b, c) => {
    positions.push(...a, ...b, ...c);
    uvs.push(a[0] * 0.08, a[2] * 0.08, b[0] * 0.08, b[2] * 0.08, c[0] * 0.08, c[2] * 0.08);
  };

  if (w >= d) {
    pushTri(p1, p0, rA);
    pushTri(p1, rA, rB);
    pushTri(p3, p2, rB);
    pushTri(p3, rB, rA);
    pushTri(p0, p3, rA);
    pushTri(p2, p1, rB);
  } else {
    pushTri(p0, p3, rB);
    pushTri(p0, rB, rA);
    pushTri(p2, p1, rA);
    pushTri(p2, rA, rB);
    pushTri(p1, p0, rA);
    pushTri(p3, p2, rB);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function buildArchitecturalShell(THREE, mats, colliders, lightTargets, walkableMeshes = []) {
  const floor1Group = new THREE.Group();
  floor1Group.name = 'Floor1Shell';

  const floor2Group = new THREE.Group();
  floor2Group.name = 'Floor2Shell';

  const roofGroup = new THREE.Group();
  roofGroup.name = 'RoofShell';

  const addBox = (parent, w, h, d, x, y, z, mat, cast = true, receive = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  };

  const addWalkSlab = (parent, w, h, d, x, y, z, mat, floorTag = 1) => {
    const m = addBox(parent, w, h, d, x, y, z, mat, false, true);
    m.userData.walkable = true;
    m.userData.floorTag = floorTag;
    walkableMeshes.push(m);
    return m;
  };

  const wallMats = ({ posX, negX, posZ, negZ, base }) => [
    posX || base || mats.wallWhite,
    negX || base || mats.wallWhite,
    mats.sectionCap,
    mats.wallWhite,
    posZ || base || mats.wallWhite,
    negZ || base || mats.wallWhite
  ];

  // Segmented Wall Builder with Baseboards, Interior White Window Casings & Sills
  function buildWall({
    group,
    floor = 1,
    axis,
    pos,
    s0,
    s1,
    y0,
    y1,
    thickness = 0.55,
    faces = {},
    openings = [],
    collide = true,
    interiorSide = 0 // -1 or +1 for exterior walls; 0 for interior partition walls (both sides get baseboards!)
  }) {
    const mArr = wallMats(faces);
    const sorted = [...openings].sort((a, b) => a.a - b.a);
    let cur = s0;

    const emitBaseboard = (a, b) => {
      const len = b - a;
      if (len <= 0.15) return;
      const midS = (a + b) * 0.5;
      const bbH = 0.48; // Crisp 5.75" Craftsman baseboard + stepped top cap
      const floorBaseY = floor === 2 ? Math.max(y0, HEIGHTS.f2Floor - 0.08) : y0;
      const bbY = floorBaseY + bbH * 0.5 + 0.01;
      const sides = interiorSide === 0 ? [-1, 1] : [interiorSide];
      for (const sd of sides) {
        const off = sd * (thickness * 0.5 + 0.038);
        const capOff = sd * (thickness * 0.5 + 0.052);
        if (axis === 'x') {
          addBox(group, len, bbH, 0.075, midS, bbY, pos + off, mats.trimWhite, false, true);
          addBox(group, len, 0.06, 0.095, midS, floorBaseY + bbH + 0.02, pos + capOff, mats.trimWhite, false, true);
        } else {
          addBox(group, 0.075, bbH, len, pos + off, bbY, midS, mats.trimWhite, false, true);
          addBox(group, 0.095, 0.06, len, pos + capOff, floorBaseY + bbH + 0.02, midS, mats.trimWhite, false, true);
        }
      }
    };

    const emitSegment = (a, b, ya, yb, registerCollision, withBaseboard = false) => {
      const len = b - a;
      const h = yb - ya;
      if (len <= 0.02 || h <= 0.02) return;
      const midS = (a + b) * 0.5;
      const midY = (ya + yb) * 0.5;
      if (axis === 'x') {
        addBox(group, len, h, thickness, midS, midY, pos, mArr);
        if (collide && registerCollision) {
          colliders.push({ x0: a, x1: b, z0: pos - thickness * 0.5, z1: pos + thickness * 0.5, floor });
        }
      } else {
        addBox(group, thickness, h, len, pos, midY, midS, mArr);
        if (collide && registerCollision) {
          colliders.push({ x0: pos - thickness * 0.5, x1: pos + thickness * 0.5, z0: a, z1: b, floor });
        }
      }
      if (withBaseboard) emitBaseboard(a, b);
    };

    for (const op of sorted) {
      if (op.a > cur) {
        emitSegment(cur, op.a, y0, y1, true, true);
      }
      if (op.yBot > y0) {
        emitSegment(op.a, op.b, y0, op.yBot, op.yBot > 1.2, true);
      }
      if (op.yTop < y1) {
        emitSegment(op.a, op.b, op.yTop, y1, false, false);
      }
      buildOpeningFixture(group, floor, axis, pos, thickness, op, interiorSide);
      cur = op.b;
    }
    if (cur < s1) {
      emitSegment(cur, s1, y0, y1, true, true);
    }
  }

  function buildOpeningFixture(group, floor, axis, pos, thickness, op, interiorSide) {
    const w = op.b - op.a;
    const h = op.yTop - op.yBot;
    const midS = (op.a + op.b) * 0.5;
    const midY = (op.yBot + op.yTop) * 0.5;
    const frameDepth = thickness + 0.1;
    const frameT = 0.14;

    const placeLocal = (parent, lx, ly, lz, bw, bh, bd, mat, cast = false) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'x' ? bw : bd, bh, axis === 'x' ? bd : bw),
        mat
      );
      if (axis === 'x') {
        m.position.set(midS + lx, midY + ly, pos + lz);
      } else {
        m.position.set(pos + lz, midY + ly, midS + lx);
      }
      m.castShadow = cast;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    if (op.type === 'window') {
      // Matte Black Sash & Exterior Frame
      placeLocal(group, 0, h * 0.5 - frameT * 0.5, 0, w, frameT, frameDepth, mats.tricornBlack, true);
      placeLocal(group, 0, -h * 0.5 + frameT * 0.5, 0, w, frameT, frameDepth, mats.tricornBlack, true);
      placeLocal(group, -w * 0.5 + frameT * 0.5, 0, 0, frameT, h, frameDepth, mats.tricornBlack, true);
      placeLocal(group, w * 0.5 - frameT * 0.5, 0, 0, frameT, h, frameDepth, mats.tricornBlack, true);

      // Interior Crisp White Craftsman Casing + Projecting Window Sill (seen in photos 08, 12, 30, 35!)
      if (interiorSide !== 0 && !op.noInteriorTrim) {
        const iz = interiorSide * (thickness * 0.5 + 0.05);
        const trimW = 0.28;
        placeLocal(group, 0, h * 0.5 + trimW * 0.45, iz, w + trimW * 2, trimW, 0.09, mats.trimWhite);
        placeLocal(group, -w * 0.5 - trimW * 0.45, 0, iz, trimW, h + 0.1, 0.08, mats.trimWhite);
        placeLocal(group, w * 0.5 + trimW * 0.45, 0, iz, trimW, h + 0.1, 0.08, mats.trimWhite);
        // Projecting white window sill + apron
        placeLocal(group, 0, -h * 0.5 - 0.06, iz + interiorSide * 0.08, w + trimW * 2.3, 0.11, 0.26, mats.trimWhite);
        placeLocal(group, 0, -h * 0.5 - 0.2, iz, w + trimW * 1.9, 0.2, 0.07, mats.trimWhite);
      }

      const cols = op.cols || 1;
      if (op.mullionRatio && cols === 2) {
        const lx = -w * 0.5 + w * op.mullionRatio;
        placeLocal(group, lx, 0, 0, 0.12, h - frameT * 2, frameDepth * 0.9, mats.tricornBlack);
      } else {
        for (let c = 1; c < cols; c++) {
          const lx = -w * 0.5 + (w * c) / cols;
          placeLocal(group, lx, 0, 0, 0.11, h - frameT * 2, frameDepth * 0.9, mats.tricornBlack);
        }
      }
      if (op.transom) {
        const ty = h * 0.5 - h * op.transom;
        placeLocal(group, 0, ty, 0, w - frameT * 2, 0.18, frameDepth * 0.95, mats.tricornBlack);
        if (interiorSide !== 0) {
          placeLocal(group, 0, ty, interiorSide * (thickness * 0.5 + 0.04), w, 0.22, 0.08, mats.trimWhite);
        }
      }
      const glassMat = op.frosted ? mats.frostedGlass : mats.clearGlass;
      placeLocal(group, 0, 0, 0, w - frameT * 1.6, h - frameT * 1.6, 0.06, glassMat, false);

      if (op.yBot <= 1.2) {
        if (axis === 'x') {
          colliders.push({ x0: op.a, x1: op.b, z0: pos - 0.3, z1: pos + 0.3, floor });
        } else {
          colliders.push({ x0: pos - 0.3, x1: pos + 0.3, z0: op.a, z1: op.b, floor });
        }
      }
    } else if (op.type === 'sliding-door') {
      placeLocal(group, 0, h * 0.5 - frameT * 0.5, 0, w, frameT, frameDepth, mats.tricornBlack, true);
      placeLocal(group, 0, -h * 0.5 + 0.05, 0, w, 0.1, frameDepth, mats.tricornBlack);
      placeLocal(group, -w * 0.5 + frameT * 0.5, 0, 0, frameT, h, frameDepth, mats.tricornBlack, true);
      placeLocal(group, w * 0.5 - frameT * 0.5, 0, 0, frameT, h, frameDepth, mats.tricornBlack, true);

      const pw = w / 4;
      for (const side of [-1, 1]) {
        const fixedX = side * 1.5 * pw;
        placeLocal(group, fixedX, 0, -0.06, pw, h - 0.2, 0.06, mats.clearGlass);
        placeLocal(group, fixedX - side * pw * 0.5, 0, -0.06, 0.1, h - 0.2, 0.14, mats.tricornBlack);
        const slidX = side * 1.25 * pw;
        placeLocal(group, slidX, 0, 0.08, pw * 0.95, h - 0.22, 0.06, mats.clearGlass);
        placeLocal(group, slidX - side * pw * 0.46, 0, 0.08, 0.12, h - 0.2, 0.16, mats.tricornBlack);
      }
      if (axis === 'x') {
        colliders.push({ x0: op.a, x1: op.a + pw, z0: pos - 0.3, z1: pos + 0.3, floor });
        colliders.push({ x0: op.b - pw, x1: op.b, z0: pos - 0.3, z1: pos + 0.3, floor });
      }
    } else if (op.type === 'front-door') {
      placeLocal(group, 0, h * 0.5 - frameT * 0.5, 0, w, frameT, frameDepth, mats.tricornBlack, true);
      placeLocal(group, -w * 0.5 + frameT * 0.5, 0, 0, frameT, h, frameDepth, mats.tricornBlack, true);
      placeLocal(group, w * 0.5 - frameT * 0.5, 0, 0, frameT, h, frameDepth, mats.tricornBlack, true);

      // Interior white casing around Entry door & sidelights (exact match to photo 06!)
      placeLocal(group, 0, h * 0.5 + 0.14, -thickness * 0.5 - 0.04, w + 0.5, 0.28, 0.08, mats.trimWhite);

      const sideW = 1.65;
      const doorW = w - sideW * 2;
      for (const s of [-1, 1]) {
        placeLocal(group, s * (doorW * 0.5), 0, 0, 0.14, h, frameDepth, mats.tricornBlack, true);
        placeLocal(group, s * (doorW * 0.5 + sideW * 0.5), 0, 0, sideW - 0.2, h - 0.24, 0.06, mats.clearGlass);
      }
      const pivot = new THREE.Group();
      if (axis === 'x') pivot.position.set(midS - doorW * 0.48, midY, pos);
      else pivot.position.set(pos, midY, midS - doorW * 0.48);
      pivot.rotation.y = 0.48;
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(doorW - 0.08, h - 0.18, 0.18),
        mats.walnutFrontDoor || mats.walnutWood
      );
      leaf.position.set((doorW - 0.08) * 0.5, 0, 0);
      leaf.castShadow = true;
      pivot.add(leaf);
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.4, 0.28), mats.tricornBlack);
      pull.position.set(doorW - 0.42, -0.1, 0);
      pivot.add(pull);
      group.add(pivot);
    } else if (op.type === 'garage-door') {
      placeLocal(group, 0, h * 0.5 - 0.1, 0, w, 0.2, frameDepth, mats.tricornBlack, true);
      placeLocal(group, -w * 0.5 + 0.1, 0, 0, 0.2, h, frameDepth, mats.tricornBlack, true);
      placeLocal(group, w * 0.5 - 0.1, 0, 0, 0.2, h, frameDepth, mats.tricornBlack, true);

      const rows = 5;
      const cols = 3;
      const cellW = (w - 0.4) / cols;
      const cellH = (h - 0.2) / rows;
      for (let r = 0; r < rows; r++) {
        const ly = -h * 0.5 + 0.1 + (r + 0.5) * cellH;
        placeLocal(group, 0, ly - cellH * 0.5, 0.02, w - 0.2, 0.13, 0.16, mats.tricornBlack);
        for (let c = 0; c < cols; c++) {
          const lx = -w * 0.5 + 0.2 + (c + 0.5) * cellW;
          const pane = placeLocal(group, lx, ly, 0, cellW - 0.14, cellH - 0.15, 0.08, mats.garageFrostedLit, false);
          lightTargets.garagePanes.push(pane);
        }
      }
      for (let c = 1; c < cols; c++) {
        const lx = -w * 0.5 + 0.2 + c * cellW;
        placeLocal(group, lx, 0, 0.02, 0.14, h - 0.2, 0.16, mats.tricornBlack);
      }
      if (axis === 'x') {
        colliders.push({ x0: op.a, x1: op.b, z0: pos - 0.35, z1: pos + 0.35, floor });
      }
    } else if (op.type === 'door') {
      placeLocal(group, 0, h * 0.5 + 0.06, 0, w + 0.42, 0.24, frameDepth + 0.08, mats.trimWhite);
      placeLocal(group, -w * 0.5 - 0.08, 0, 0, 0.2, h, frameDepth + 0.08, mats.trimWhite);
      placeLocal(group, w * 0.5 + 0.08, 0, 0, 0.2, h, frameDepth + 0.08, mats.trimWhite);

      if (!op.noLeaf) {
        const pivot = new THREE.Group();
        const lw = w - 0.14;
        const lh = h - 0.14;
        const hinge = op.hinge || 'a';
        const into = op.into !== undefined ? op.into : (op.swing || 1);
        const alpha = op.openAngle !== undefined ? op.openAngle : 1.44; // ~82.5° neatly open against side wall

        let ux, uz;
        if (axis === 'x') {
          const hx = hinge === 'b' ? op.b - 0.08 : op.a + 0.08;
          pivot.position.set(hx, midY, pos);
          ux = (hinge === 'b' ? -1 : 1) * Math.cos(alpha);
          uz = into * Math.sin(alpha);
        } else {
          const hz = hinge === 'b' ? op.b - 0.08 : op.a + 0.08;
          pivot.position.set(pos, midY, hz);
          uz = (hinge === 'b' ? -1 : 1) * Math.cos(alpha);
          ux = into * Math.sin(alpha);
        }
        pivot.rotation.y = Math.atan2(-uz, ux);

        const leafMat = op.walnut ? mats.walnutWood : mats.trimWhite;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, 0.12), leafMat);
        leaf.position.set(lw * 0.5, 0, 0);
        leaf.castShadow = true;
        pivot.add(leaf);
        // 3D Shaker Stile & Rail Border Relief on Door Leaf
        for (const sx of [0.22, lw - 0.22]) {
          const stile = new THREE.Mesh(new THREE.BoxGeometry(0.36, lh - 0.04, 0.15), leafMat);
          stile.position.set(sx, 0, 0);
          pivot.add(stile);
        }
        for (const sy of [-lh * 0.5 + 0.35, -0.35, lh * 0.5 - 0.3]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.08, 0.42, 0.15), leafMat);
          rail.position.set(lw * 0.5, sy, 0);
          pivot.add(rail);
        }
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.32), mats.tricornBlack);
        handle.position.set(lw - 0.34, -0.35, 0);
        pivot.add(handle);
        group.add(pivot);
      }
    } else if (op.type === 'arch') {
      placeLocal(group, 0, h * 0.5 + 0.06, 0, w + 0.46, 0.26, frameDepth + 0.1, mats.trimWhite);
      placeLocal(group, -w * 0.5 - 0.06, 0, 0, 0.22, h, frameDepth + 0.1, mats.trimWhite);
      placeLocal(group, w * 0.5 + 0.06, 0, 0, 0.22, h, frameDepth + 0.1, mats.trimWhite);
    }
  }

  // =========================================================================
  // 1. FOUNDATION & WALKABLE FLOOR 1 SLABS
  // =========================================================================
  addBox(floor1Group, 60.4, 1.2, 46.5, 0, -0.62, 4.25, mats.retainingCap, false, true);

  addWalkSlab(floor1Group, 37.5, 0.24, 46.8, 11.25, -0.1, 3.4, mats.whiteOakFloor, 1);
  addWalkSlab(floor1Group, 22.8, 0.24, 26.8, -18.6, -0.1, -5.2, mats.whiteOakFloor, 1);
  addWalkSlab(floor1Group, 22.5, 0.22, 19.6, -18.75, -0.18, 17.7, mats.garageEpoxy, 1);
  addWalkSlab(floor1Group, 5.4, 0.06, 10.2, -27.2, 0.03, -13.3, mats.bathTile, 1);
  addWalkSlab(floor1Group, 5.8, 0.06, 7.2, 16.0, 0.03, 8.2, mats.bathTile, 1);

  // Veranda Porch & Steps
  addWalkSlab(floor1Group, 10.2, 0.5, 5.2, 11.0, -0.22, 25.0, mats.concreteDrive, 1);
  addWalkSlab(floor1Group, 8.6, 0.35, 2.2, 11.0, -0.52, 28.4, mats.concreteDrive, 0);
  addWalkSlab(floor1Group, 8.6, 0.25, 2.2, 11.0, -0.82, 30.2, mats.concreteDrive, 0);

  // Rear Covered Patio Slab
  addWalkSlab(floor1Group, 19.2, 0.36, 15.2, 18.0, -0.2, -27.5, mats.concreteDrive, 1);

  // =========================================================================
  // 2. FLOOR 1 EXTERIOR WALLS
  // =========================================================================
  const Y1 = HEIGHTS.f1Ceiling;

  // Garage Front (Z = +27.5, interior is -Z -> interiorSide = -1)
  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: 27.5, s0: -30.0, s1: -7.5,
    y0: 0, y1: HEIGHTS.parapetTop, thickness: 0.65, interiorSide: -1,
    faces: { posZ: mats.resystaVert, negZ: mats.wallWhite, negX: mats.resystaVert },
    openings: [{ a: -27.2, b: -9.2, yBot: 0, yTop: 8.2, type: 'garage-door' }]
  });
  addBox(floor1Group, 23.0, 0.28, 0.95, -18.7, HEIGHTS.parapetTop + 0.12, 27.5, mats.tricornBlack);

  // Office Front (Z = +26.4, interiorSide = -1)
  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: 26.4, s0: -7.5, s1: 6.0,
    y0: 0, y1: Y1, thickness: 0.6, interiorSide: -1,
    faces: { posZ: mats.panelBlackFox, negZ: mats.wallWhite },
    openings: [{ a: -5.2, b: 4.4, yBot: 1.6, yTop: 9.1, type: 'window', cols: 3, transom: 0.24 }]
  });
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: 6.0, s0: 22.5, s1: 26.4,
    y0: 0, y1: Y1, thickness: 0.55, interiorSide: -1,
    faces: { posX: mats.panelBlackFox, negX: mats.wallWhite },
    openings: [{ a: 23.3, b: 25.5, yBot: 1.8, yTop: 9.0, type: 'window', cols: 1, transom: 0.24 }]
  });

  // Entry Front Wall (Z = +22.5, interiorSide = -1)
  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: 22.5, s0: 6.0, s1: 16.0,
    y0: 0, y1: Y1, thickness: 0.6, interiorSide: -1,
    faces: { posZ: mats.panelBlackFox, negZ: mats.wallWhite },
    openings: [{ a: 7.2, b: 14.8, yBot: 0, yTop: 8.5, type: 'front-door' }]
  });

  // Dining Room Front Parapet (Z = +27.0, interiorSide = -1)
  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: 27.0, s0: 16.0, s1: 30.0,
    y0: 0, y1: HEIGHTS.parapetTop, thickness: 0.65, interiorSide: -1,
    faces: { posZ: mats.resystaVert, negZ: mats.diningWallpaper, posX: mats.resystaVert },
    openings: [{ a: 17.2, b: 28.8, yBot: 1.8, yTop: 9.2, type: 'window', cols: 3, transom: 0.24 }]
  });
  addBox(floor1Group, 14.5, 0.28, 0.95, 23.0, HEIGHTS.parapetTop + 0.12, 27.0, mats.tricornBlack);

  // Dining Room South Parapet (X = +30.0, interiorSide = -1)
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: 30.0, s0: 12.5, s1: 27.0,
    y0: 0, y1: HEIGHTS.parapetTop, thickness: 0.6, interiorSide: -1,
    faces: { posX: mats.resystaVert, negX: mats.diningWallpaper },
    openings: [{ a: 17.5, b: 25.6, yBot: 2.2, yTop: 9.2, type: 'window', cols: 2, transom: 0.24 }]
  });
  addBox(floor1Group, 0.95, 0.28, 15.0, 30.0, HEIGHTS.parapetTop + 0.12, 19.8, mats.tricornBlack);

  // Kitchen South Wall (X = +30.0, interiorSide = -1)
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: 30.0, s0: -20.0, s1: 12.5,
    y0: 0, y1: HEIGHTS.f2Floor, thickness: 0.6, interiorSide: -1,
    faces: { posX: mats.sidingAcier, negX: mats.wallWhite },
    openings: [{ a: -18.2, b: -13.8, yBot: 3.6, yTop: 8.4, type: 'window', cols: 2 }]
  });

  // Garage & Guest Suite North Wall (X = -30.0, interiorSide = +1)
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: -30.0, s0: 8.0, s1: 27.5,
    y0: 0, y1: HEIGHTS.parapetTop, thickness: 0.6, interiorSide: 1,
    faces: { negX: mats.resystaVert, posX: mats.wallWhite },
    openings: [{ a: 11.2, b: 14.2, yBot: 0, yTop: 7.4, type: 'door', hinge: 'a', into: -1 }]
  });
  addBox(floor1Group, 0.95, 0.28, 19.8, -30.0, HEIGHTS.parapetTop + 0.12, 17.7, mats.tricornBlack);
  addBox(floor1Group, 3.2, 0.4, 19.6, -28.6, 11.4, 17.7, mats.tricornBlack);
  addBox(floor1Group, 22.6, 0.4, 6.4, -18.8, 11.4, 24.3, mats.tricornBlack);
  addBox(floor1Group, 3.2, 0.4, 14.6, 28.6, 11.4, 19.8, mats.tricornBlack);
  addBox(floor1Group, 10.6, 0.4, 5.8, 24.8, 11.4, 24.2, mats.tricornBlack);

  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: -30.0, s0: -18.5, s1: 8.0,
    y0: 0, y1: HEIGHTS.f2Floor, thickness: 0.6, interiorSide: 1,
    faces: { negX: mats.sidingAcier, posX: mats.wallWhite },
    openings: [
      { a: -15.5, b: -12.0, yBot: 4.5, yTop: 8.2, type: 'window', cols: 1, frosted: true },
      { a: 3.0, b: 6.0, yBot: 0, yTop: 7.4, type: 'door', hinge: 'a', into: 1 }
    ]
  });
  const northSkirt = createHipRoofGeometry(THREE, -30.8, -27.2, -19.2, 8.2, 10.8, 12.1);
  const northSkirtMesh = new THREE.Mesh(northSkirt, mats.roofShingle);
  northSkirtMesh.castShadow = true;
  floor1Group.add(northSkirtMesh);

  // East Rear Walls (Z = -18.5 & -20.0, interiorSide = +1)
  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: -18.5, s0: -30.0, s1: -11.5,
    y0: 0, y1: HEIGHTS.f2Floor, thickness: 0.6, interiorSide: 1,
    faces: { negZ: mats.sidingAcier, posZ: mats.wallWhite },
    openings: [
      { a: -28.4, b: -26.2, yBot: 2.0, yTop: 8.4, type: 'window', cols: 1, frosted: true },
      { a: -21.8, b: -14.2, yBot: 2.2, yTop: 8.4, type: 'window', cols: 2 }
    ]
  });
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: -11.5, s0: -20.0, s1: -18.5,
    y0: 0, y1: HEIGHTS.f2Floor, thickness: 0.6, interiorSide: 1,
    faces: { negX: mats.sidingAcier, posX: mats.wallWhite }
  });

  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: -20.0, s0: -11.5, s1: 30.0,
    y0: 0, y1: HEIGHTS.f2Floor, thickness: 0.65, interiorSide: 1,
    faces: { negZ: mats.sidingAcier, posZ: mats.wallWhite },
    openings: [
      { a: -9.8, b: -6.2, yBot: 1.5, yTop: 9.6, type: 'window', cols: 1 },
      { a: -5.3, b: -1.7, yBot: 1.5, yTop: 9.6, type: 'window', cols: 1 },
      { a: -0.8, b: 2.8, yBot: 1.5, yTop: 9.6, type: 'window', cols: 1 },
      { a: 3.7, b: 7.3, yBot: 1.5, yTop: 9.6, type: 'window', cols: 1 },
      { a: 9.6, b: 21.6, yBot: 0, yTop: 8.6, type: 'sliding-door' }
    ]
  });

  // =========================================================================
  // 3. STONE PILASTERS, SCONCES, DOWNSPOUTS, CANOPY & PATIO FIREPLACE
  // =========================================================================
  addBox(floor1Group, 2.7, 10.3, 1.8, -7.4, 5.15, 27.3, mats.lavastone);
  addBox(floor1Group, 2.8, 10.3, 4.9, 15.8, 5.15, 25.0, mats.lavastone);

  const sconcePositions = [
    [-28.8, 5.8, 28.0],
    [-7.4, 5.8, 28.3],
    [15.8, 5.8, 27.55]
  ];
  for (const [sx, sy, sz] of sconcePositions) {
    addBox(floor1Group, 0.24, 3.6, 0.22, sx, sy, sz, mats.tricornBlack);
    const bar = addBox(floor1Group, 0.14, 3.3, 0.16, sx, sy, sz + 0.08, mats.warmLedGlow, false, false);
    lightTargets.sconces.push(bar);
  }
  for (const [lx, ly, lz] of [[-17.5, 6.2, 30.2], [9.5, 6.8, 29.0]]) {
    const pt = new THREE.PointLight(0xffb866, 2.4, 28, 1.6);
    pt.position.set(lx, ly, lz);
    floor1Group.add(pt);
    lightTargets.exteriorPointLights.push(pt);
  }

  // Architectural Black Rain Downspouts (visible in photos 01, 45, 46!)
  for (const [dx, dy, dz, dh] of [
    [-6.0, 5.1, 26.8, 10.2],
    [-11.8, 5.6, -18.8, 11.2],
    [8.7, 5.2, -34.4, 10.4]
  ]) {
    addBox(floor1Group, 0.22, dh, 0.22, dx, dy, dz, mats.tricornBlack);
  }

  // "218" House Numbers
  const buildNumber218 = () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 96);
    ctx.fillStyle = '#141619';
    ctx.font = '600 62px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2 1 8', 128, 50);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.95),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    plaque.position.set(-18.2, 9.15, 27.86);
    floor1Group.add(plaque);
  };
  buildNumber218();

  // Front Black Metal Canopy + Resysta Wood Soffit + Continuous Front Edge Warm LED Strip (photo 01 & 04!)
  addBox(floor1Group, 28.4, 0.52, 6.8, 4.4, 10.45, 25.7, mats.tricornBlack);
  addBox(floor1Group, 27.6, 0.08, 6.2, 4.4, 10.16, 25.6, mats.resystaSoffit, false, true);
  const canopyLedStrip = addBox(floor1Group, 27.6, 0.09, 0.14, 4.4, 10.22, 28.98, mats.warmLedGlow, false, false);
  lightTargets.sconces.push(canopyLedStrip);
  for (const lx of [8.2, 13.4]) {
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), mats.warmLedGlow);
    puck.position.set(lx, 10.11, 24.8);
    floor1Group.add(puck);
    lightTargets.sconces.push(puck);
  }
  // Walnut Veranda Bench + Cream Cushions beside right Lavastone pier (photo 04!)
  addBox(floor1Group, 1.5, 1.45, 3.4, 13.7, 0.72, 25.4, mats.walnutWood);
  addBox(floor1Group, 0.85, 0.85, 1.2, 14.0, 1.85, 26.2, mats.boucleCream);

  // Rear Covered Patio Soffit, Steel Knee-Brace Posts & Outdoor Lavastone Fireplace
  addBox(floor1Group, 18.6, 0.14, 14.6, 18.0, 10.2, -27.2, mats.resystaSoffit, false, true);
  addBox(floor1Group, 19.2, 0.45, 15.0, 18.0, 10.52, -27.3, mats.tricornBlack);
  const patioAwning = createHipRoofGeometry(THREE, 7.6, 11.5, -35.4, -20.0, 10.4, 12.2);
  const patioAwningMesh = new THREE.Mesh(patioAwning, mats.tricornBlack);
  patioAwningMesh.castShadow = true;
  floor1Group.add(patioAwningMesh);

  for (const pz of [-34.2, -25.0]) {
    addBox(floor1Group, 0.55, 10.3, 0.55, 9.0, 5.15, pz, mats.tricornBlack);
    colliders.push({ x0: 8.6, x1: 9.4, z0: pz - 0.4, z1: pz + 0.4, floor: 1 });
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.24), mats.tricornBlack);
    brace.position.set(10.0, 9.0, pz);
    brace.rotation.z = -Math.PI * 0.25;
    brace.castShadow = true;
    floor1Group.add(brace);
  }
  for (const [px, pz] of [[13.5, -24.0], [21.5, -24.0], [13.5, -31.0], [21.5, -31.0]]) {
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), mats.warmLedGlow);
    puck.position.set(px, 10.1, pz);
    floor1Group.add(puck);
    lightTargets.sconces.push(puck);
  }
  addBox(floor1Group, 4.6, 0.22, 0.55, 18.0, 9.55, -27.5, mats.tricornBlack);

  addBox(floor1Group, 2.4, 10.3, 6.2, 26.0, 5.15, -27.5, mats.lavastone);
  colliders.push({ x0: 24.7, x1: 27.3, z0: -30.7, z1: -24.3, floor: 1 });
  addBox(floor1Group, 0.6, 1.5, 4.2, 24.75, 3.1, -27.5, mats.tricornBlack);
  addBox(floor1Group, 0.35, 0.14, 3.8, 24.82, 2.45, -27.5, mats.blueEmbers || mats.warmLedGlow, false, false);
  const outFlame = addBox(floor1Group, 0.2, 0.72, 3.6, 24.85, 2.95, -27.5, mats.flameGlow, false, false);
  lightTargets.flames.push(outFlame);
  const patioFireLight = new THREE.PointLight(0xff8c38, 2.4, 18, 1.7);
  patioFireLight.position.set(23.2, 3.4, -27.5);
  floor1Group.add(patioFireLight);
  lightTargets.exteriorPointLights.push(patioFireLight);

  // =========================================================================
  // 4. FLOOR 1 INTERIOR PARTITIONS (Exact Hinge & Swing Directions per floor1.png!)
  // =========================================================================
  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: 8.0, s0: -30.0, s1: -7.5, y0: 0, y1: Y1, thickness: 0.5,
    openings: [{ a: -23.5, b: -20.5, yBot: 0, yTop: 7.4, type: 'door', hinge: 'a', into: -1 }]
  });
  // Continuous Garage & Stairwell West/North End Wall at X = -7.5 from Z = 4.92 to 27.2 (closes stairwell 100% flush — zero passage behind stairs!)
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: -7.5, s0: 4.92, s1: 27.2,
    y0: 0, y1: HEIGHTS.f2Floor, thickness: 0.5,
    faces: { negX: mats.wallWhite, posX: mats.wallWhite, top: mats.wallWhite }
  });
  buildWall({ group: floor1Group, floor: 1, axis: 'x', pos: 15.0, s0: -7.5, s1: 6.0, y0: 0, y1: Y1, thickness: 0.45 });
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: 6.0, s0: 15.0, s1: 22.5, y0: 0, y1: Y1, thickness: 0.45,
    openings: [{ a: 16.2, b: 19.4, yBot: 0, yTop: 8.0, type: 'door', hinge: 'a', into: -1 }]
  });

  // Under-Stair Storage + Seamless Stairwell Back Wall at Z = 11.6 (flush from X = -7.5 to +6.0!)
  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: 11.6, s0: -7.5, s1: 6.0,
    y0: 0, y1: HEIGHTS.f2Floor, thickness: 0.45,
    faces: { negZ: mats.wallWhite, posZ: mats.wallWhite, top: mats.wallWhite }
  });
  buildWall({ group: floor1Group, floor: 1, axis: 'z', pos: -1.5, s0: 11.6, s1: 15.0, y0: 0, y1: Y1, thickness: 0.42 });
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: 6.0, s0: 11.6, s1: 15.0, y0: 0, y1: Y1, thickness: 0.42,
    openings: [{ a: 12.0, b: 14.5, yBot: 0, yTop: 7.4, type: 'door', hinge: 'b', into: 1, openAngle: 1.25 }]
  });

  // Entry -> Dining Portal
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: 16.0, s0: 12.5, s1: 27.0, y0: 0, y1: Y1, thickness: 0.5,
    faces: { posX: mats.diningWallpaper, negX: mats.wallWhite },
    openings: [{ a: 15.2, b: 23.2, yBot: 0, yTop: 8.6, type: 'arch' }]
  });
  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: 12.5, s0: 13.0, s1: 30.0, y0: 0, y1: Y1, thickness: 0.48,
    faces: { posZ: mats.diningWallpaper, negZ: mats.wallWhite },
    openings: [{ a: 25.1, b: 27.9, yBot: 0, yTop: 8.4, type: 'arch' }]
  });

  // Powder Bath + Walk-In Pantry + Butler's Pantry Hallway (exact match to floor1.png & 15-kitchen.jpg!)
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: 13.0, s0: 4.0, s1: 12.5, y0: 0, y1: Y1, thickness: 0.45,
    openings: [{ a: 9.2, b: 11.9, yBot: 0, yTop: 7.8, type: 'door', hinge: 'b', into: 1 }]
  });
  buildWall({ group: floor1Group, floor: 1, axis: 'z', pos: 19.0, s0: 4.0, s1: 12.5, y0: 0, y1: Y1, thickness: 0.42 });
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: 24.8, s0: 4.0, s1: 12.5, y0: 0, y1: Y1, thickness: 0.45,
    openings: [{ a: 6.8, b: 9.6, yBot: 0, yTop: 7.8, type: 'door', hinge: 'b', into: -1 }]
  });
  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: 4.0, s0: 13.0, s1: 30.0, y0: 0, y1: Y1, thickness: 0.48,
    openings: [{ a: 25.1, b: 27.9, yBot: 0, yTop: 8.4, type: 'arch' }]
  });

  // Ground-Floor Guest Suite
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: -11.5, s0: -18.5, s1: 2.5, y0: 0, y1: Y1, thickness: 0.5,
    faces: { negX: mats.grassclothWall, posX: mats.wallWhite }
  });
  buildWall({
    group: floor1Group, floor: 1, axis: 'x', pos: 1.8, s0: -30.0, s1: -11.5, y0: 0, y1: Y1, thickness: 0.45,
    openings: [{ a: -16.2, b: -13.2, yBot: 0, yTop: 7.8, type: 'door', hinge: 'b', into: -1 }]
  });
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: -17.5, s0: 1.8, s1: 8.0, y0: 0, y1: Y1, thickness: 0.42,
    openings: [{ a: 3.4, b: 6.4, yBot: 0, yTop: 7.8, type: 'arch' }]
  });
  buildWall({
    group: floor1Group, floor: 1, axis: 'z', pos: -24.5, s0: -18.5, s1: 1.8, y0: 0, y1: Y1, thickness: 0.42,
    openings: [
      { a: -12.5, b: -9.8, yBot: 0, yTop: 7.6, type: 'door', hinge: 'b', into: -1 },
      { a: -4.8, b: -2.0, yBot: 0, yTop: 7.6, type: 'door', hinge: 'b', into: 1 }
    ]
  });
  buildWall({ group: floor1Group, floor: 1, axis: 'x', pos: -8.0, s0: -30.0, s1: -24.5, y0: 0, y1: Y1, thickness: 0.4 });

  // =========================================================================
  // 5. FLOOR 2 WALKABLE SLAB PLATES (Inset inside exterior walls so zero white slab edge bleeds outside!)
  // =========================================================================
  const addFloor2Plate = (x0, x1, z0, z1, topMat) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const m = addBox(floor2Group, w, 1.32, d, cx, 10.66, cz, [
      mats.tricornBlack,
      mats.tricornBlack,
      topMat,
      mats.ceilingWhite,
      mats.tricornBlack,
      mats.tricornBlack
    ], true, true);
    m.userData.walkable = true;
    m.userData.floorTag = 2;
    walkableMeshes.push(m);
  };

  addFloor2Plate(-27.25, -11.5, -18.25, 4.0, mats.bedroomCarpet);
  addFloor2Plate(-27.25, -14.5, 4.0, 9.0, mats.bathTile);
  addFloor2Plate(-27.25, -14.5, 9.0, 21.25, mats.bedroomCarpet);
  addFloor2Plate(-14.5, -11.5, 1.0, 21.25, mats.whiteOakFloor);

  addFloor2Plate(9.75, 27.25, -33.75, -14.5, mats.whiteOakFloor);
  addFloor2Plate(9.5, 13.5, -14.5, 11.6, mats.whiteOakFloor);
  addFloor2Plate(13.5, 27.25, -14.5, -2.5, mats.bathTile);
  addFloor2Plate(13.5, 27.25, -2.5, 5.0, mats.bedroomCarpet);
  addFloor2Plate(13.5, 27.25, 5.0, 11.5, mats.bathTile);

  addFloor2Plate(-11.95, 0.6, 11.6, 25.1, mats.bedroomCarpet);
  addFloor2Plate(0.6, 18.35, 11.6, 23.5, mats.bedroomCarpet);
  addFloor2Plate(18.35, 27.25, 11.5, 21.55, mats.bathTile);

  // Interior-only white bridge/hallway edge trim fascia facing the double-height Great Room atrium
  addBox(floor2Group, 21.0, 1.33, 0.08, -1.0, 10.66, 0.98, mats.wallWhite, false, true);
  addBox(floor2Group, 0.08, 1.33, 21.0, -11.52, 10.66, -9.5, mats.wallWhite, false, true);
  addBox(floor2Group, 0.08, 1.33, 21.0, 9.48, 10.66, -9.5, mats.wallWhite, false, true);

  addFloor2Plate(-11.5, 9.5, 1.0, 4.5, mats.whiteOakFloor);
  addFloor2Plate(-11.5, -7.5, 4.5, 11.6, mats.whiteOakFloor);
  addFloor2Plate(5.0, 9.5, 4.5, 11.6, mats.whiteOakFloor);

  // Dining Room Tray Ceiling + Warm Cove
  const dCx = 23.0, dCz = 19.8;
  addBox(floor1Group, 14.0, 0.55, 2.0, dCx, 9.72, 13.5, mats.ceilingWhite);
  addBox(floor1Group, 14.0, 0.55, 2.0, dCx, 9.72, 26.0, mats.ceilingWhite);
  addBox(floor1Group, 2.0, 0.55, 10.6, 17.0, 9.72, dCz, mats.ceilingWhite);
  addBox(floor1Group, 2.0, 0.55, 10.6, 29.0, 9.72, dCz, mats.ceilingWhite);
  const cove1 = addBox(floor1Group, 10.2, 0.1, 0.14, dCx, 9.52, 14.55, mats.coveGlow, false, false);
  const cove2 = addBox(floor1Group, 10.2, 0.1, 0.14, dCx, 9.52, 24.95, mats.coveGlow, false, false);
  const cove3 = addBox(floor1Group, 0.14, 0.1, 10.4, 18.05, 9.52, dCz, mats.coveGlow, false, false);
  const cove4 = addBox(floor1Group, 0.14, 0.1, 10.4, 27.95, 9.52, dCz, mats.coveGlow, false, false);
  lightTargets.coves.push(cove1, cove2, cove3, cove4);

  // =========================================================================
  // 6. FLOOR 2 EXTERIOR WALLS — STEPPED GREY CENTRAL PANELS & ACIER WINGS (photos 01-04!)
  // =========================================================================
  const F2B = HEIGHTS.f2Floor;
  const F2ExtBot = 10.35; // Wraps inter-floor rim joist continuously down to canopy/parapets (zero white gap!)
  const F2T = HEIGHTS.f2Ceiling;

  // 6a. Left Forward Grey Panel Volume (Bedroom 3 over Office: X = -12.2..+0.6, Z = +25.4, taller Y = 10.35..21.6)
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: 25.4, s0: -12.2, s1: 0.6,
    y0: F2ExtBot, y1: 21.6, thickness: 0.65, interiorSide: -1,
    faces: { posZ: mats.panelBlackFox, negZ: mats.wallWhite, posX: mats.panelBlackFox, negX: mats.panelBlackFox },
    openings: [
      // Asymmetric left casement + wide picture pane + upper transom (exact photo 01!)
      { a: -9.6, b: -1.2, yBot: 13.7, yTop: 19.8, type: 'window', cols: 2, mullionRatio: 0.33, transom: 0.23 }
    ]
  });
  // Left return of Forward Grey Panel Volume (X = -12.2, Z = 21.5..25.4)
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: -12.2, s0: 21.5, s1: 25.4,
    y0: F2ExtBot, y1: 21.6, thickness: 0.6, interiorSide: 1,
    faces: { negX: mats.panelBlackFox, posX: mats.wallWhite }
  });
  // Center Step Return between Forward & Recessed Grey Panel Bays (X = +0.6, Z = 23.8..25.4) + Vertical Downspout!
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 0.6, s0: 23.8, s1: 25.4,
    y0: F2ExtBot, y1: 21.6, thickness: 0.6, interiorSide: -1,
    faces: { posX: mats.panelBlackFox, negX: mats.wallWhite }
  });
  addBox(floor2Group, 0.22, 10.2, 0.22, 0.85, 16.2, 24.15, mats.tricornBlack);

  // 6b. Right Recessed Grey Panel Volume (Bedroom 4 over Veranda: X = +0.6..+18.6, Z = +23.8, Y = 10.35..20.6)
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: 23.8, s0: 0.6, s1: 18.6,
    y0: F2ExtBot, y1: 20.6, thickness: 0.65, interiorSide: -1,
    faces: { posZ: mats.panelBlackFox, negZ: mats.wallWhite, posX: mats.panelBlackFox },
    openings: [
      // Asymmetric 2-pane window WITHOUT transom on right half (exact photo 01 & 04!)
      { a: 7.8, b: 17.2, yBot: 13.7, yTop: 19.6, type: 'window', cols: 2, mullionRatio: 0.32 }
    ]
  });
  // Right return of Recessed Grey Panel Volume back to Acier wing (X = +18.6, Z = 21.8..23.8)
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 18.6, s0: 21.8, s1: 23.8,
    y0: F2ExtBot, y1: 20.6, thickness: 0.6, interiorSide: -1,
    faces: { posX: mats.panelBlackFox, negX: mats.wallWhite }
  });

  // 6c. Front-Left Setback Acier Wing (Bedroom 2 above Garage: X = -27.5..-12.2, Z = +21.5, Y = 10.35..20.42)
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: 21.5, s0: -27.5, s1: -12.2,
    y0: F2ExtBot, y1: 20.42, thickness: 0.6, interiorSide: -1,
    faces: { posZ: mats.sidingAcier, negZ: mats.wallWhite },
    openings: [{ a: -25.6, b: -18.2, yBot: 13.3, yTop: 18.8, type: 'window', cols: 2, mullionRatio: 0.65 }]
  });

  // 6d. Front-Right Setback Acier Wing (Bath 3 above Dining Room: X = +18.6..+27.5, Z = +21.8, Y = 10.35..20.55)
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: 21.8, s0: 18.6, s1: 27.5,
    y0: F2ExtBot, y1: 20.55, thickness: 0.6, interiorSide: -1,
    faces: { posZ: mats.sidingAcier, negZ: mats.bathTile },
    openings: [{ a: 19.6, b: 21.8, yBot: 13.5, yTop: 19.5, type: 'window', cols: 1, frosted: true }]
  });

  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: -27.5, s0: -18.5, s1: 21.5,
    y0: F2ExtBot, y1: 20.42, thickness: 0.6, interiorSide: 1,
    faces: { negX: mats.sidingAcier, posX: mats.wallWhite },
    openings: [
      { a: -14.5, b: -8.5, yBot: 14.0, yTop: 18.8, type: 'window', cols: 2 },
      { a: -4.0, b: -0.5, yBot: 14.0, yTop: 18.8, type: 'window', cols: 1 },
      { a: 12.0, b: 18.5, yBot: 14.0, yTop: 18.8, type: 'window', cols: 2 }
    ]
  });

  // Floor 2 South Wall (Primary Spa Bath has full-height taupe porcelain tile inside! — photo 38!)
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 27.5, s0: -34.0, s1: -14.5,
    y0: F2ExtBot, y1: 20.55, thickness: 0.6, interiorSide: -1,
    faces: { posX: mats.sidingAcier, negX: mats.wallWhite },
    openings: [{ a: -29.0, b: -24.0, yBot: 15.2, yTop: 18.8, type: 'window', cols: 2 }]
  });
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 27.5, s0: -14.5, s1: -2.5,
    y0: F2ExtBot, y1: 20.55, thickness: 0.6, interiorSide: -1,
    faces: { posX: mats.sidingAcier, negX: mats.bathTile },
    openings: [{ a: -11.2, b: -6.2, yBot: 14.2, yTop: 18.8, type: 'window', cols: 1, noInteriorTrim: true }]
  });
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 27.5, s0: -2.5, s1: 21.8,
    y0: F2ExtBot, y1: 20.55, thickness: 0.6, interiorSide: -1,
    faces: { posX: mats.sidingAcier, negX: mats.wallWhite },
    openings: [
      { a: 6.5, b: 10.0, yBot: 15.0, yTop: 18.6, type: 'window', cols: 1 },
      { a: 14.5, b: 18.0, yBot: 15.2, yTop: 18.6, type: 'window', cols: 1, frosted: true }
    ]
  });

  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: -18.5, s0: -27.5, s1: -11.5,
    y0: F2ExtBot, y1: 20.42, thickness: 0.6, interiorSide: 1,
    faces: { negZ: mats.sidingAcier, posZ: mats.wallWhite },
    openings: [{ a: -24.2, b: -14.2, yBot: 13.6, yTop: 19.2, type: 'window', cols: 2 }]
  });
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: -11.5, s0: -20.0, s1: -18.5,
    y0: F2ExtBot, y1: 21.55, thickness: 0.6, interiorSide: 1,
    faces: { negX: mats.sidingAcier, posX: mats.wallWhite }
  });

  // Double-Height Great Room Upper Clerestory Windows
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: -20.0, s0: -11.5, s1: 9.5,
    y0: F2ExtBot, y1: 21.55, thickness: 0.65, interiorSide: 1,
    faces: { negZ: mats.sidingAcier, posZ: mats.wallWhite },
    openings: [
      { a: -9.8, b: -6.2, yBot: 11.8, yTop: 19.4, type: 'window', cols: 1 },
      { a: -5.3, b: -1.7, yBot: 11.8, yTop: 19.4, type: 'window', cols: 1 },
      { a: -0.8, b: 2.8, yBot: 11.8, yTop: 19.4, type: 'window', cols: 1 },
      { a: 3.7, b: 7.3, yBot: 11.8, yTop: 19.4, type: 'window', cols: 1 }
    ],
    collide: false
  });

  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 9.5, s0: -34.0, s1: -20.0,
    y0: F2ExtBot, y1: 20.55, thickness: 0.6, interiorSide: 1,
    faces: { negX: mats.sidingAcier, posX: mats.wallWhite },
    openings: [{ a: -30.5, b: -27.2, yBot: 13.6, yTop: 19.2, type: 'window', cols: 1 }]
  });
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: -34.0, s0: 9.5, s1: 27.5,
    y0: F2ExtBot, y1: 20.55, thickness: 0.6, interiorSide: 1,
    faces: { negZ: mats.sidingAcier, posZ: mats.wallWhite },
    openings: [{ a: 13.0, b: 23.8, yBot: 13.6, yTop: 19.2, type: 'window', cols: 2 }]
  });

  // =========================================================================
  // 7. FLOOR 2 INTERIOR PARTITIONS (Exact Match to floor2.png!)
  // =========================================================================
  // Family Room East/Bridge Wall (X = -11.5, Z = -18.5..+1.0) + Exact 45° Chamfered Entrance Wall to (-14.5, +4.0)!
  buildWall({ group: floor2Group, floor: 2, axis: 'z', pos: -11.5, s0: -18.5, s1: 1.0, y0: F2B, y1: F2T, thickness: 0.5 });

  // 45° Angled Entrance Wall from (-11.5, 1.0) to (-14.5, 4.0) with Cased Doorway (exact match to floor2.png!)
  {
    const chamG = new THREE.Group();
    chamG.position.set(-13.0, F2B, 2.5);
    chamG.rotation.y = Math.PI * 0.25; // Local X runs along (-1/√2, +1/√2) from (-11.5,1.0) to (-14.5,4.0), length = 4.243'
    const cH = F2T - F2B;
    const dH = 7.5;
    // Left & right 45° jamb piers + upper header
    addBox(chamG, 0.68, cH, 0.45, -1.78, cH * 0.5, 0, mats.wallWhite);
    addBox(chamG, 0.68, cH, 0.45, 1.78, cH * 0.5, 0, mats.wallWhite);
    addBox(chamG, 2.9, cH - dH, 0.45, 0, dH + (cH - dH) * 0.5, 0, mats.wallWhite);
    // Craftsman White Door Casing + Shaker Door Leaf swinging inward (-Z local) into Family Room
    addBox(chamG, 3.28, 0.24, 0.54, 0, dH + 0.06, 0, mats.trimWhite);
    addBox(chamG, 0.2, dH, 0.54, -1.52, dH * 0.5, 0, mats.trimWhite);
    addBox(chamG, 0.2, dH, 0.54, 1.52, dH * 0.5, 0, mats.trimWhite);
    const fDoorPiv = new THREE.Group();
    fDoorPiv.position.set(1.38, dH * 0.5, 0);
    fDoorPiv.rotation.y = Math.atan2(Math.sin(1.38), -Math.cos(1.38)); // Opens inward into Family Room!
    const fLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.74, dH - 0.14, 0.12), mats.trimWhite);
    fLeaf.position.set(1.37, 0, 0);
    fLeaf.castShadow = true;
    fDoorPiv.add(fLeaf);
    const fHandle = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.32), mats.tricornBlack);
    fHandle.position.set(2.4, -0.35, 0);
    fDoorPiv.add(fHandle);
    chamG.add(fDoorPiv);
    floor2Group.add(chamG);
  }

  // Family Room South Wall (Z = 4.0, X = -27.5..-14.5 — solid behind Bath 2 vanity) + Reach-In Storage Closet (Z = 2.1..4.0)
  buildWall({ group: floor2Group, floor: 2, axis: 'x', pos: 4.0, s0: -27.5, s1: -14.5, y0: F2B, y1: F2T, thickness: 0.45 });
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: 2.1, s0: -19.2, s1: -15.0, y0: F2B, y1: F2T, thickness: 0.36,
    openings: [{ a: -18.5, b: -15.7, yBot: F2B, yTop: 18.6, type: 'door', hinge: 'a', into: -1, openAngle: 0.28 }]
  });
  buildWall({ group: floor2Group, floor: 2, axis: 'z', pos: -19.2, s0: 2.1, s1: 4.0, y0: F2B, y1: F2T, thickness: 0.36 });
  buildWall({ group: floor2Group, floor: 2, axis: 'z', pos: -15.0, s0: 2.1, s1: 4.0, y0: F2B, y1: F2T, thickness: 0.36 });

  // Upper Hallway West Wall (X = -14.5, Z = 4.0..21.5) with Bath 2 & Bedroom 2 Doors swinging INWARD (-X)
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: -14.5, s0: 4.0, s1: 21.5, y0: F2B, y1: F2T, thickness: 0.45,
    openings: [
      { a: 4.7, b: 7.4, yBot: F2B, yTop: 18.8, type: 'door', hinge: 'b', into: -1 },
      { a: 9.6, b: 12.5, yBot: F2B, yTop: 18.8, type: 'door', hinge: 'a', into: -1 }
    ]
  });
  buildWall({ group: floor2Group, floor: 2, axis: 'x', pos: 9.0, s0: -27.5, s1: -14.5, y0: F2B, y1: F2T, thickness: 0.42 });

  // Stairwell & Front Bedrooms Corridor Wall at Z = 11.6 (Seamless with Floor 1 Z = 11.6 wall!)
  // Bedroom 4 door moved past stairs to X = 6.0..9.0 and BOTH doors swing INWARD (+Z) into bedrooms!
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: 11.6, s0: -12.2, s1: 18.6, y0: F2B, y1: F2T, thickness: 0.45,
    openings: [
      { a: -11.4, b: -8.4, yBot: F2B, yTop: 18.8, type: 'door', hinge: 'a', into: 1 },
      { a: 6.0, b: 9.0, yBot: F2B, yTop: 18.8, type: 'door', hinge: 'a', into: 1 }
    ]
  });
  buildWall({ group: floor2Group, floor: 2, axis: 'z', pos: 0.6, s0: 11.6, s1: 23.8, y0: F2B, y1: F2T, thickness: 0.45 });
  // Bedroom 4 Closet Alcove Wall (X = 4.8, Z = 15.2..23.8) per floor2.png!
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 3.4, s0: 15.6, s1: 23.8, y0: F2B, y1: F2T, thickness: 0.38,
    openings: [{ a: 17.0, b: 22.0, yBot: F2B, yTop: 18.6, type: 'door', hinge: 'b', into: 1, openAngle: 0.25 }]
  });
  buildWall({ group: floor2Group, floor: 2, axis: 'x', pos: 15.6, s0: 0.6, s1: 3.4, y0: F2B, y1: F2T, thickness: 0.38 });

  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 18.6, s0: 11.5, s1: 21.8, y0: F2B, y1: F2T, thickness: 0.42,
    openings: [{ a: 17.8, b: 20.6, yBot: F2B, yTop: 18.8, type: 'door', hinge: 'b', into: 1 }]
  });
  buildWall({ group: floor2Group, floor: 2, axis: 'x', pos: 11.5, s0: 18.6, s1: 27.5, y0: F2B, y1: F2T, thickness: 0.42 });

  // Primary Wing Hallway & Vestibule (Exact match to floor2.png — zero colliding corner doors!)
  buildWall({ group: floor2Group, floor: 2, axis: 'z', pos: 9.5, s0: -20.0, s1: 1.0, y0: F2B, y1: F2T, thickness: 0.5 });

  // 1) Primary Suite Hallway Entry Door across X = 9.5..13.5 at Z = -8.0 (swings INWARD -Z into Primary Vestibule!)
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: -8.0, s0: 9.5, s1: 13.5, y0: F2B, y1: F2T, thickness: 0.45,
    openings: [{ a: 9.9, b: 12.9, yBot: F2B, yTop: 19.0, type: 'door', hinge: 'a', into: -1, walnut: true }]
  });

  // 2) X = 13.5 Wall: Split at Z = -2.5 so Primary Bath gets bathTile while WIC & Laundry get crisp wallWhite!
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 13.5, s0: -14.5, s1: -2.5, y0: F2B, y1: F2T, thickness: 0.45,
    faces: { posX: mats.bathTile, negX: mats.wallWhite },
    openings: [
      { a: -11.7, b: -8.9, yBot: F2B, yTop: 19.0, type: 'door', hinge: 'a', into: 1, walnut: true, openAngle: 1.35 }
    ]
  });
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 13.5, s0: -2.5, s1: 11.6, y0: F2B, y1: F2T, thickness: 0.45,
    faces: { posX: mats.wallWhite, negX: mats.wallWhite },
    openings: [
      { a: 5.6, b: 8.5, yBot: F2B, yTop: 18.8, type: 'door', hinge: 'a', into: 1 }
    ]
  });

  // 3) Solid Ribbed Spa Tile Vanity Wall (Z = -14.5, X = 13.5..27.5 — NO hallway door cutting through it!)
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: -14.5, s0: 13.5, s1: 27.5, y0: F2B, y1: F2T, thickness: 0.45,
    faces: { posZ: mats.ribbedSpaTile, negZ: mats.wallWhite }
  });

  // 4) Enclosed Primary Bath Water Closet (WC Room at X = 22.4..27.5, Z = -5.8..-2.5 — seen in 38-upper-bath.jpg & floor2.png!)
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: -5.8, s0: 22.4, s1: 27.5, y0: F2B, y1: F2T, thickness: 0.4,
    faces: { negZ: mats.bathTile, posZ: mats.bathTile }
  });
  buildWall({
    group: floor2Group, floor: 2, axis: 'z', pos: 22.4, s0: -5.8, s1: -2.5, y0: F2B, y1: F2T, thickness: 0.4,
    faces: { negX: mats.bathTile, posX: mats.bathTile },
    openings: [{ a: -5.4, b: -2.9, yBot: F2B, yTop: 18.8, type: 'door', hinge: 'b', into: 1, openAngle: 0.55 }]
  });

  // 5) Primary Bath -> Walk-In Closet Wall (Z = -2.5) with WIC Door centered at X = 18.6..21.6 (Shower is on X=13.5..17.8 side!)
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: -2.5, s0: 13.5, s1: 27.5, y0: F2B, y1: F2T, thickness: 0.42,
    faces: { negZ: mats.bathTile, posZ: mats.wallWhite },
    openings: [{ a: 18.6, b: 21.6, yBot: F2B, yTop: 18.8, type: 'door', hinge: 'b', into: 1 }]
  });

  // 6) Walk-In Closet -> Laundry Room Wall (Z = 5.0) WITH DIRECT PASS-THROUGH DOOR at X = 18.8..21.8 (exact floor2.png!)
  buildWall({
    group: floor2Group, floor: 2, axis: 'x', pos: 5.0, s0: 13.5, s1: 27.5, y0: F2B, y1: F2T, thickness: 0.42,
    openings: [{ a: 18.8, b: 21.8, yBot: F2B, yTop: 18.8, type: 'door', hinge: 'b', into: -1 }]
  });

  // =========================================================================
  // 8. EXACT 3-TIER ASYMMETRIC STEPPED 4:12 HIP ROOFS (Matte-Black Exterior Soffits per exterior_layout.pdf!)
  // =========================================================================
  const addHipVolume = (x0, x1, z0, z1, yEave, yPeak) => {
    const geo = createHipRoofGeometry(THREE, x0, x1, z0, z1, yEave + 0.38, yPeak);
    const roofMesh = new THREE.Mesh(geo, mats.roofShingle);
    // Keep castShadow false on roof lid so sun illuminates interior rooms naturally instead of greying walls!
    roofMesh.castShadow = false;
    roofMesh.receiveShadow = true;
    roofGroup.add(roofMesh);

    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    // Exterior eave soffit is SW 6258 Tricorn Black (NOT white!) per exterior_layout.pdf & photos 01/04!
    addBox(roofGroup, w, 0.42, d, cx, yEave + 0.18, cz, [
      mats.tricornBlack,
      mats.tricornBlack,
      mats.roofShingle,
      mats.tricornBlack,
      mats.tricornBlack,
      mats.tricornBlack
    ], false, true);

    // Matte-Black K-Style Eaves Gutters around Perimeter
    addBox(roofGroup, w + 0.24, 0.22, 0.2, cx, yEave + 0.28, z1 + 0.08, mats.tricornBlack, false, false);
    addBox(roofGroup, w + 0.24, 0.22, 0.2, cx, yEave + 0.28, z0 - 0.08, mats.tricornBlack, false, false);
    addBox(roofGroup, 0.2, 0.22, d + 0.24, x0 - 0.08, yEave + 0.28, cz, mats.tricornBlack, false, false);
    addBox(roofGroup, 0.2, 0.22, d + 0.24, x1 + 0.08, yEave + 0.28, cz, mats.tricornBlack, false, false);

    // Top Shingle Ridge Cap
    if (d >= w) {
      const ridgeLen = Math.max(0.8, d - w);
      addBox(roofGroup, 0.55, 0.16, ridgeLen, cx, yPeak + 0.04, cz, mats.tricornBlack, false, false);
    } else {
      const ridgeLen = Math.max(0.8, w - d);
      addBox(roofGroup, ridgeLen, 0.16, 0.55, cx, yPeak + 0.04, cz, mats.tricornBlack, false, false);
    }
  };

  // Tier 1 (Highest): Forward Left Grey Panel Volume + Great Room Core (photo 01 center-left!)
  addHipVolume(-14.0, 2.4, -21.6, 27.2, 21.55, 25.5);
  // Tier 2 (Middle): Recessed Right Grey Panel Volume + Right Acier Wing + Primary Suite
  addHipVolume(-0.2, 29.2, -35.8, 25.6, 20.55, 24.7);
  // Tier 3 (Lower-Left): North Acier Wing over Garage Bedroom & Family Room
  addHipVolume(-29.2, -11.2, -20.3, 23.2, 20.4, 24.0);

  // Dedicated Interior-Only White Ceiling Planes strictly inside Floor 2 rooms (zero exterior overhang bleed!)
  const addInteriorCeiling = (x0, x1, z0, z1, cy = 20.4) => {
    addBox(roofGroup, x1 - x0, 0.07, z1 - z0, (x0 + x1) * 0.5, cy, (z0 + z1) * 0.5, mats.ceilingWhite, false, true);
  };
  addInteriorCeiling(-27.15, -11.5, -18.15, 21.15, 20.4);
  addInteriorCeiling(-11.5, 9.5, -19.65, 11.6, 21.45);
  addInteriorCeiling(-11.85, 0.6, 11.6, 25.05, 20.4);
  addInteriorCeiling(0.6, 18.25, 11.6, 23.45, 20.4);
  addInteriorCeiling(18.25, 27.15, 11.5, 21.45, 20.4);
  addInteriorCeiling(9.85, 27.15, -33.65, -14.5, 20.4);
  addInteriorCeiling(9.5, 27.15, -14.5, 11.5, 20.4);

  return { floor1Group, floor2Group, roofGroup };
}
