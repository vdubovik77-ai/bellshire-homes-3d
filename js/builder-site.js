// Photorealistic Bellevue Site, Wet-Sheen Driveway, Retaining Walls, Ornamental Trees & PNW Forest (v2)
// Registers all exterior ground/driveway/lawn surfaces as mouse-clickable walkableMeshes!

export function buildSiteAndLandscape(THREE, mats, lightTargets, walkableMeshes = []) {
  const siteGroup = new THREE.Group();
  siteGroup.name = 'SiteLandscape';

  const box = (w, h, d, x, y, z, mat, cast = true, receive = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    siteGroup.add(m);
    return m;
  };

  const walkSurface = (mesh, floorTag = 0) => {
    mesh.userData.walkable = true;
    mesh.userData.floorTag = floorTag;
    walkableMeshes.push(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. GROUND PLANES, STREET (109th Ave SE) & WET-SHEEN CONCRETE DRIVEWAY
  // =========================================================================
  walkSurface(box(260, 0.6, 260, 0, -2.65, 0, mats.lawnGrass, false, true), 0);
  walkSurface(box(220, 0.25, 22, 0, -2.3, 79.0, mats.asphaltRoad, false, true), 0);
  walkSurface(box(220, 0.35, 4.5, 0, -2.18, 66.2, mats.concreteDrive, false, true), 0);

  // Upper Front Yard Terrace Pad
  walkSurface(box(43.5, 1.8, 19.0, 13.0, -1.55, 36.2, mats.lawnGrass, false, true), 0);

  // Mulch beds along house front & boulder bed
  box(13.5, 0.08, 4.2, -0.5, -0.6, 29.2, mats.barkMulch, false, true);
  box(14.5, 0.08, 3.8, 23.2, -0.6, 29.0, mats.barkMulch, false, true);
  box(9.2, 0.08, 8.6, -2.2, -0.58, 40.6, mats.barkMulch, false, true);
  box(5.8, 1.8, 40.0, 32.8, -1.52, 26.0, mats.barkMulch, false, true);

  // Front Concrete Walkways
  walkSurface(box(19.5, 0.16, 3.8, 1.2, -0.58, 32.0, mats.concreteDrive, false, true), 0);
  walkSurface(box(7.4, 0.16, 3.4, 11.0, -0.58, 31.8, mats.concreteDrive, false, true), 0);

  // Sloped Brushed Concrete Driveway with Clearcoat Reflection + Expansion Control Joints (photo 01!)
  const driveLen = 38.0;
  const driveDrop = 1.95;
  const driveSlopeAng = Math.atan2(driveDrop, driveLen);
  const driveMesh = new THREE.Mesh(new THREE.BoxGeometry(21.2, 0.35, driveLen), mats.concreteDrive);
  driveMesh.position.set(-19.2, -1.22, 46.4);
  driveMesh.rotation.x = driveSlopeAng;
  driveMesh.receiveShadow = true;
  siteGroup.add(driveMesh);
  walkSurface(driveMesh, 0);

  // Scored Architectural Concrete Control Joints & Street Curb
  for (const jz of [-9.5, 0.0, 9.5]) {
    const jLine = new THREE.Mesh(new THREE.BoxGeometry(21.1, 0.04, 0.06), mats.retainingCap);
    jLine.position.set(-19.2, -1.03 - jz * Math.sin(driveSlopeAng), 46.4 + jz);
    jLine.rotation.x = driveSlopeAng;
    siteGroup.add(jLine);
  }
  const midJoint = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, driveLen - 0.5), mats.retainingCap);
  midJoint.position.set(-19.2, -1.03, 46.4);
  midJoint.rotation.x = driveSlopeAng;
  siteGroup.add(midJoint);
  box(220, 0.42, 0.55, 0, -2.08, 68.3, mats.retainingCap, false, true);

  const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(43.5, 0.4, 19.5), mats.lawnGrass);
  frontSlope.position.set(13.2, -1.88, 55.2);
  frontSlope.rotation.x = 0.045;
  frontSlope.receiveShadow = true;
  siteGroup.add(frontSlope);
  walkSurface(frontSlope, 0);

  // =========================================================================
  // 2. ILLUMINATED FRONT RETAINING WALL, BOULDERS, ORNAMENTAL MAPLES & BLOOMS
  // =========================================================================
  box(33.3, 1.9, 1.1, 12.85, -1.35, 45.6, mats.retainingBlock);
  box(33.8, 0.22, 1.35, 12.85, -0.32, 45.6, mats.retainingCap);
  box(4.0, 1.2, 1.1, 31.5, -1.7, 45.6, mats.retainingBlock);
  box(4.2, 0.2, 1.35, 31.5, -1.02, 45.6, mats.retainingCap);

  // 4 Warm Under-Cap LED Retaining Wall Lights + Golden Wash Pools
  for (const lx of [1.0, 9.2, 17.5, 25.8]) {
    const led = box(0.78, 0.1, 0.18, lx, -0.46, 46.22, mats.warmLedGlow, false, false);
    lightTargets.stepLights.push(led);
  }
  const frontWallWash = new THREE.PointLight(0xffb457, 2.2, 28, 1.6);
  frontWallWash.position.set(13.5, 0.4, 48.0);
  siteGroup.add(frontWallWash);
  lightTargets.exteriorPointLights.push(frontWallWash);

  // Sculpted Granite Landscape Boulders + Gravel Pocket (photo 01 & 03!)
  const addBoulder = (x, y, z, sx, sy, sz) => {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), mats.boulderRock);
    b.position.set(x, y, z);
    b.scale.set(sx, sy, sz);
    b.rotation.set(x * 0.3, z * 0.2, 0.4);
    b.castShadow = true;
    b.receiveShadow = true;
    siteGroup.add(b);
  };
  box(4.2, 0.08, 3.2, -5.0, -1.15, 45.2, mats.riverGravel || mats.retainingCap, false, true);
  addBoulder(-5.6, -0.78, 44.2, 1.95, 1.18, 1.65);
  addBoulder(-4.4, -1.02, 45.8, 1.55, 0.98, 1.35);
  addBoulder(33.8, -1.4, 45.8, 1.6, 1.05, 1.3);

  // Flowering Purple Rhododendrons & Golden Carex Grasses in Front Mulch Beds (photo 01!)
  for (const [rx, rz] of [[-2.5, 42.8], [-3.6, 41.0], [-0.8, 41.8]]) {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), mats.shrubFoliage);
    bush.scale.set(1.15, 0.78, 1.1);
    bush.position.set(rx, -0.22, rz);
    siteGroup.add(bush);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), mats.rhododendronBloom || mats.cognacAccent);
    bloom.position.set(rx, 0.1, rz + 0.15);
    siteGroup.add(bloom);
  }
  for (const [gx, gz] of [[29.6, 43.2], [30.8, 41.8], [32.0, 43.4], [14.5, 29.5], [-8.0, 29.2]]) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.95, 8), mats.goldenPear || mats.shrubFoliage);
    tuft.position.set(gx, -0.2, gz);
    siteGroup.add(tuft);
  }

  // Architectural Multi-Stem Ornamental Specimen Trees (Delicate fine twigs matching photos 01, 02 & 04!)
  function addBranchingOrnamentalTree(tx, ty, tz, height = 10.5, lit = false) {
    const g = new THREE.Group();
    g.position.set(tx, ty, tz);
    const stems = [
      [-0.22, 0.1, 0.96, -0.14, 0.08],
      [0.2, -0.14, 1.0, 0.12, -0.1],
      [0.04, 0.22, 0.92, -0.05, 0.15],
      [-0.14, -0.18, 0.88, 0.09, -0.12]
    ];
    for (const [sx, sz, hRatio, tiltX, tiltZ] of stems) {
      const sLen = height * 0.44 * hRatio;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.075, sLen, 7), mats.treeTrunk);
      stem.position.set(sx * 0.55, sLen * 0.48, sz * 0.55);
      stem.rotation.set(tiltZ, 0, -tiltX);
      stem.castShadow = true;
      g.add(stem);

      const topX = sx * 0.55 + tiltX * sLen * 0.48;
      const topY = sLen * 0.94;
      const topZ = sz * 0.55 + tiltZ * sLen * 0.48;
      const forks = [
        [-0.26, 0.16, 0.54],
        [0.22, -0.18, 0.58],
        [0.06, 0.28, 0.52],
        [-0.16, -0.24, 0.5]
      ];
      for (const [fx, fz, fRatio] of forks) {
        const bLen = height * fRatio * hRatio;
        const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.034, bLen, 6), mats.treeTrunk);
        limb.position.set(topX + fx * bLen * 0.42, topY + bLen * 0.44, topZ + fz * bLen * 0.42);
        limb.rotation.set(fz * 0.95, 0, -fx * 0.95);
        limb.castShadow = true;
        g.add(limb);

        // Fine secondary twigs fanning out at the upper canopy
        for (const [twx, twz] of [[-0.22, 0.18], [0.24, -0.15]]) {
          const tLen = bLen * 0.48;
          const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.014, tLen, 5), mats.treeTrunk);
          twig.position.set(
            topX + fx * bLen * 0.78 + (fx + twx) * tLen * 0.36,
            topY + bLen * 0.8 + tLen * 0.4,
            topZ + fz * bLen * 0.78 + (fz + twz) * tLen * 0.36
          );
          twig.rotation.set((fz + twz) * 0.85, 0, -(fx + twx) * 0.85);
          g.add(twig);
        }
      }
    }
    if (lit) {
      const spot = box(0.28, 0.22, 0.28, tx, ty + 0.1, tz + 0.6, mats.warmLedGlow, false, false);
      lightTargets.stepLights.push(spot);
    }
    siteGroup.add(g);
  }
  addBranchingOrnamentalTree(-1.8, -0.55, 38.5, 11.2, false);
  addBranchingOrnamentalTree(31.8, -0.95, 38.0, 12.5, true);

  // Boxwood Hedge Rows along Office & Dining Front Windows
  for (let hx = -6.2; hx <= 4.8; hx += 1.6) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 10), mats.shrubFoliage);
    sh.scale.set(1.08, 0.82, 0.95);
    sh.position.set(hx, 0.1, 28.8);
    sh.castShadow = true;
    siteGroup.add(sh);
  }
  for (let hx = 17.2; hx <= 29.2; hx += 1.6) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 10), mats.shrubFoliage);
    sh.scale.set(1.08, 0.82, 0.95);
    sh.position.set(hx, 0.1, 28.6);
    sh.castShadow = true;
    siteGroup.add(sh);
  }

  // =========================================================================
  // 3. BACKYARD TERRACED LAWN, RIVER-GRAVEL DRAIN, RETAINING WALL & FENCES
  // =========================================================================
  walkSurface(box(68.0, 1.8, 24.0, 0, -1.15, -30.0, mats.lawnGrass, false, true), 0);

  // River-rock drainage gravel strip at foot of rear retaining wall (exact detail in photos 44 & 46!)
  box(42.4, 0.08, 0.95, 3.0, -0.21, -40.55, mats.riverGravel || mats.retainingCap, false, true);
  box(17.0, 0.08, 0.95, -26.2, -0.21, -36.55, mats.riverGravel || mats.retainingCap, false, true);

  // Mulch apron + 2 White Bryant Mini-Split Heat Pump Units on NE wall
  box(20.0, 0.08, 4.5, -22.5, -0.2, -20.5, mats.barkMulch, false, true);
  for (const mx of [-22.2, -27.0]) {
    box(2.8, 2.2, 1.1, mx, 0.95, -19.5, mats.trimWhite || mats.wallWhite);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 18), mats.tricornBlack);
    fan.rotation.x = Math.PI * 0.5;
    fan.position.set(mx - 0.35, 1.0, -20.06);
    siteGroup.add(fan);
  }

  // Rear Concrete-Block Retaining Wall + 5 Warm Under-Cap LED Lights
  box(42.0, 2.9, 1.2, 3.0, 1.15, -41.5, mats.retainingBlock);
  box(42.6, 0.24, 1.45, 3.0, 2.68, -41.5, mats.retainingCap);
  box(1.2, 2.9, 4.2, -18.0, 1.15, -39.5, mats.retainingBlock);
  box(1.45, 0.24, 4.5, -18.0, 2.68, -39.5, mats.retainingCap);
  box(16.5, 2.9, 1.2, -26.2, 1.15, -37.5, mats.retainingBlock);
  box(16.8, 0.24, 1.45, -26.2, 2.68, -37.5, mats.retainingCap);

  for (const lx of [-13.5, -5.0, 3.5, 12.0, 20.5]) {
    const led = box(0.8, 0.1, 0.18, lx, 2.52, -40.82, mats.warmLedGlow, false, false);
    lightTargets.stepLights.push(led);
  }
  const rearWallWash = new THREE.PointLight(0xffb457, 2.3, 36, 1.5);
  rearWallWash.position.set(2.0, 4.2, -44.0);
  siteGroup.add(rearWallWash);
  lightTargets.exteriorPointLights.push(rearWallWash);
  addBoulder(25.2, 0.8, -39.5, 2.1, 1.25, 1.6);

  // Upper Backyard Terraced Lawn + Forest Mulch Bed
  walkSurface(box(69.5, 3.2, 15.5, 0, 1.0, -49.2, mats.lawnGrass, false, true), 0);
  walkSurface(box(17.0, 3.2, 4.2, -26.2, 1.0, -39.6, mats.lawnGrass, false, true), 0);
  box(69.5, 3.3, 7.5, 0, 1.05, -60.2, mats.barkMulch, false, true);

  // 6' Cedar Privacy Perimeter Fence
  box(70.0, 6.4, 0.3, 0, 5.8, -63.5, mats.cedarFence);
  box(0.3, 6.4, 54.0, -34.8, 3.4, -36.5, mats.cedarFence);
  box(0.3, 6.4, 20.0, -34.8, 2.8, 17.5, mats.cedarFence);
  box(0.3, 6.4, 54.0, 34.8, 3.4, -36.5, mats.cedarFence);
  box(0.3, 6.4, 20.0, 34.8, 2.8, 17.5, mats.cedarFence);
  for (let fx = -34.5; fx <= 34.5; fx += 8.6) {
    box(0.48, 6.7, 0.48, fx, 5.9, -63.5, mats.walnutWood);
  }

  // =========================================================================
  // 4. ORGANIC MULTI-BOUGH PNW DOUGLAS FIRS & WESTERN RED CEDARS
  // =========================================================================
  function addConiferTree(x, yBase, z, height = 46, spread = 8.8, uplight = false) {
    const tg = new THREE.Group();
    tg.position.set(x, yBase, z);

    const trunkH = height * 0.56;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.18, trunkH, 10),
      mats.treeTrunk
    );
    trunk.position.y = trunkH * 0.5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tg.add(trunk);

    const tiers = 7;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const r = spread * (1.0 - t * 0.65);
      const ch = height * (0.24 - t * 0.02);
      const cy = height * 0.24 + t * (height * 0.68);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, ch, 12), mats.coniferFoliage);
      cone.position.y = cy;
      cone.rotation.y = i * 0.85;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tg.add(cone);

      // Organic side bough clusters to break conical symmetry
      if (i < tiers - 1) {
        for (let b = 0; b < 3; b++) {
          const ang = i * 1.3 + b * ((Math.PI * 2) / 3);
          const sub = new THREE.Mesh(new THREE.ConeGeometry(r * 0.52, ch * 0.72, 9), mats.coniferFoliage);
          sub.position.set(Math.cos(ang) * r * 0.48, cy - ch * 0.14, Math.sin(ang) * r * 0.48);
          sub.rotation.y = ang;
          tg.add(sub);
        }
      }
    }

    if (uplight) {
      const fixture = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.35, 8), mats.warmLedGlow);
      fixture.position.set(0, 0.25, 1.8);
      tg.add(fixture);
      lightTargets.stepLights.push(fixture);
    }
    siteGroup.add(tg);
  }

  addConiferTree(-24.0, 2.6, -59.5, 48, 8.8, true);
  addConiferTree(-11.5, 2.6, -60.0, 55, 9.8, true);
  addConiferTree(1.5, 2.6, -59.2, 52, 9.4, true);
  addConiferTree(14.5, 2.6, -59.8, 46, 8.4, true);
  addConiferTree(28.0, 2.6, -60.5, 40, 7.4, false);

  addConiferTree(-16.0, 2.6, -56.5, 11.5, 2.4, false);
  addConiferTree(-9.0, 2.6, -56.5, 10.5, 2.2, false);

  for (let sz = 28.0; sz <= 45.0; sz += 2.4) {
    const arb = new THREE.Mesh(new THREE.ConeGeometry(1.35, 6.4, 10), mats.shrubFoliage);
    arb.position.set(34.0, 2.2, sz);
    arb.castShadow = true;
    siteGroup.add(arb);
  }

  // Subtle Bellevue Neighboring Homes & Distant Evergreen Context (Matches Left & Right Edges of Photo 01!)
  // North Neighbor (Grey Lap Siding + Low-Slope Roof seen on left of 01-front-exterior.jpg)
  box(26.0, 11.5, 36.0, -52.0, 3.5, 16.0, mats.sidingAcier, true, true);
  box(27.5, 0.65, 37.5, -52.0, 9.5, 16.0, mats.tricornBlack, true, true);
  addConiferTree(-48.0, -1.5, -24.0, 44, 8.2, false);
  addConiferTree(-56.0, -1.5, 42.0, 38, 7.2, false);

  // South Neighbor (Modern Dark Standing-Seam Roof + Tall Evergreens seen on right of 01-front-exterior.jpg)
  box(24.0, 12.0, 34.0, 52.0, 3.2, 12.0, mats.panelBlackFox, true, true);
  box(25.6, 0.7, 35.6, 52.0, 9.5, 12.0, mats.tricornBlack, true, true);
  addConiferTree(50.0, -1.5, -18.0, 50, 9.0, false);
  addConiferTree(58.0, -1.5, 34.0, 42, 7.8, false);

  return siteGroup;
}
