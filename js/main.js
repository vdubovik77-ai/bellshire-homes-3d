// Ultra-High-Resolution ArchViz 3D House Engine (v4 — Pure Interactive 3D Model)
// Features:
//  - Native Retina High-DPI (up to 2.5x) + Hardware 4x MSAA HalfFloat HDR RenderTarget (zero jagged edges!)
//  - Physical THREE.RectAreaLight Window & Chandelier Area Emitters (authentic specular sheen on oak, marble & walnut)
//  - 4096x4096 PCFSoftShadowMap + Multi-Bounce Architectural Studio/Sky PMREM Environment Probe
//  - 1.5K/1K Multi-Octave PBR Material Maps + Perspective-Rectified Real Artworks from 218 109th Ave SE

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { PROPERTY_INFO, HEIGHTS, MATERIAL_SPECS, ROOMS, GALLERY_ITEMS } from './data.js';
import { createMaterials } from './textures.js';
import { buildArchitecturalShell } from './builder-shell.js';
import { buildInterior } from './builder-interior.js';
import { buildSiteAndLandscape } from './builder-site.js';
import { NavigationController } from './navigation.js';

// Initialize physically-based RectAreaLight LTC lookup tables for satin wood, quartz & walnut reflections
RectAreaLightUniformsLib.init();

const viewportContainer = document.getElementById('viewport-container');
const canvas = document.getElementById('viewport-canvas');
const pinOverlay = document.getElementById('pin-overlay');
const photoCompareLayer = document.getElementById('photo-compare-layer');
const photoCompareImg = document.getElementById('photo-compare-img');
const sharedMinimapCard = document.getElementById('shared-minimap-card');
const liveStatus = document.getElementById('live-status');

let activeRoom = ROOMS[0];
let minimapFloor = 1;
let qualityMode = 'ultra'; // 'ultra' (Retina 4K + 4x MSAA + 4096 shadows) | 'standard'

function announce(msg) {
  if (liveStatus) liveStatus.textContent = msg;
}

function getTargetDpr() {
  const raw = window.devicePixelRatio || 1;
  return qualityMode === 'ultra' ? Math.min(raw, 2.5) : Math.min(raw, 1.35);
}

// =========================================================================
// 1. ULTRA-HIGH-RESOLUTION 4x MSAA HDR WEBGL RENDERER & COMPOSER
// =========================================================================
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
const initialW = Math.max(320, viewportContainer.clientWidth);
const initialH = Math.max(240, viewportContainer.clientHeight);
const initialDpr = getTargetDpr();

renderer.setPixelRatio(initialDpr);
renderer.setSize(initialW, initialH);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, initialW / initialH, 0.25, 450);
camera.position.set(-4.5, 11.8, 64);

// Procedural Pacific Northwest Sky Dome Shader
function createSkyShaderMaterial(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 groundColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 d = normalize(vWorldPos);
        float h = d.y;
        vec3 col;
        if (h < 0.0) {
          col = mix(horizonColor * 0.58, groundColor, clamp(-h * 3.5, 0.0, 1.0));
        } else if (h < 0.24) {
          col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
        } else {
          col = mix(midColor, topColor, smoothstep(0.24, 0.84, h));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

const skyUniforms = {
  topColor: { value: new THREE.Color(0x11366e) },
  midColor: { value: new THREE.Color(0x486b9e) },
  horizonColor: { value: new THREE.Color(0xe8a478) },
  groundColor: { value: new THREE.Color(0x28231d) }
};
scene.add(new THREE.Mesh(new THREE.SphereGeometry(240, 40, 28), createSkyShaderMaterial(skyUniforms)));

// High-Sharpness Multi-Bounce Architectural HDRI Environment Probe (PMREM)
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
let activeEnvRT = null;

function rebuildSkyEnvironment(isNightLike) {
  const envScene = new THREE.Scene();
  envScene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(64, 32, 20),
      createSkyShaderMaterial({
        topColor: { value: skyUniforms.topColor.value.clone() },
        midColor: { value: skyUniforms.midColor.value.clone() },
        horizonColor: { value: skyUniforms.horizonColor.value.clone() },
        // Warm honey-oak bounce ground so interior white walls, quartz & oak have natural ArchViz warmth
        groundColor: { value: new THREE.Color(isNightLike ? 0x765a3c : 0xc6aa86) }
      })
    )
  );

  // Soft sunlit & warm chandelier area cards inside probe for realistic glass, brass & marble reflections
  const windowCardMat = new THREE.MeshBasicMaterial({ color: isNightLike ? 0xffd6a0 : 0xffffff });
  const warmOakCardMat = new THREE.MeshBasicMaterial({ color: isNightLike ? 0xe0b27c : 0xeed2ad });
  for (const [bx, by, bz, w, h, mat] of [
    [-26, 14, -18, 22, 14, windowCardMat],
    [26, 13, 22, 20, 12, windowCardMat],
    [0, 28, 0, 24, 24, windowCardMat],
    [0, -10, 0, 34, 34, warmOakCardMat]
  ]) {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    card.position.set(bx, by, bz);
    card.lookAt(0, 4, 0);
    envScene.add(card);
  }

  const nextRT = pmrem.fromScene(envScene, 0.018);
  if (activeEnvRT) activeEnvRT.dispose();
  activeEnvRT = nextRT;
  scene.environment = nextRT.texture;
}

// Multisampled 4x MSAA + HalfFloat HDR Post-Processing Composer (Eliminates jagged edges completely!)
let composer = null;
let bloomPass = null;

function buildComposer() {
  const w = Math.max(320, viewportContainer.clientWidth);
  const h = Math.max(240, viewportContainer.clientHeight);
  const dpr = getTargetDpr();
  const samples = qualityMode === 'ultra' ? Math.min(4, renderer.capabilities.maxSamples || 4) : 2;

  if (composer) {
    composer.renderTarget1.dispose();
    composer.renderTarget2.dispose();
  }
  try {
    const msaaRT = new THREE.WebGLRenderTarget(Math.floor(w * dpr), Math.floor(h * dpr), {
      type: THREE.HalfFloatType,
      samples
    });
    composer = new EffectComposer(renderer, msaaRT);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.18, 0.42, 0.9);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch {
    composer = null;
  }
}
buildComposer();

// =========================================================================
// 2. PHYSICALLY-BASED SUN, HEMISPHERE & RECT-AREA WINDOW/ISLAND LIGHTS
// =========================================================================
const ambientFill = new THREE.AmbientLight(0xfff5e8, 0.42);
scene.add(ambientFill);

const hemiLight = new THREE.HemisphereLight(0xfff9f2, 0xd4b996, 0.92);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff0d8, 1.45);
sunLight.position.set(-48, 52, 62);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(4096, 4096);
sunLight.shadow.camera.near = 8;
sunLight.shadow.camera.far = 215;
sunLight.shadow.camera.left = -70;
sunLight.shadow.camera.right = 70;
sunLight.shadow.camera.top = 70;
sunLight.shadow.camera.bottom = -70;
sunLight.shadow.bias = -0.00035;
sunLight.shadow.normalBias = 0.018;
sunLight.shadow.radius = 2.2;
scene.add(sunLight);

// Physical RectAreaLights for authentic window & chandelier specular sheen on satin oak, marble & walnut!
const windowAreaLights = [];
const fixtureAreaLights = [];

function addRectLight(list, color, intensity, width, height, pos, lookTarget) {
  const rl = new THREE.RectAreaLight(color, intensity, width, height);
  rl.position.set(pos[0], pos[1], pos[2]);
  rl.lookAt(lookTarget[0], lookTarget[1], lookTarget[2]);
  scene.add(rl);
  list.push(rl);
  return rl;
}

// Window Daylight/Twilight Area Portals
addRectLight(windowAreaLights, 0xddeeff, 1.6, 17.5, 16.5, [-1.2, 10.2, -19.4], [-1.2, 6.5, 0.0]); // Great Room 2x4 Windows
addRectLight(windowAreaLights, 0xddeeff, 1.5, 11.5, 8.2, [15.6, 4.4, -19.4], [15.6, 3.8, -5.0]);   // Kitchen Patio Sliders
addRectLight(windowAreaLights, 0xffe8cc, 1.4, 11.0, 7.2, [23.0, 5.5, 26.4], [23.0, 4.5, 16.0]);    // Dining West Windows
addRectLight(windowAreaLights, 0xffe8cc, 1.2, 9.2, 7.0, [-0.4, 5.4, 25.8], [-0.4, 4.5, 17.0]);     // Office West Windows
addRectLight(windowAreaLights, 0xddeeff, 1.4, 10.5, 5.4, [18.4, 16.4, -33.4], [18.4, 15.0, -20.0]); // Primary Suite Windows

// Interior Linear Chandelier & Island Specular Area Lights
addRectLight(fixtureAreaLights, 0xffdfba, 2.4, 9.6, 3.6, [21.9, 9.1, -9.35], [21.9, 3.0, -9.35]);   // Over Kitchen Quartz Island
addRectLight(fixtureAreaLights, 0xffdfba, 2.1, 6.8, 2.8, [14.5, 6.3, -11.2], [14.5, 2.5, -11.2]);   // Over Waterfall Marble Table
addRectLight(fixtureAreaLights, 0xffe2be, 1.9, 5.2, 5.2, [-2.2, 15.2, -10.2], [-2.2, 0.0, -10.2]);  // Great Room 3-Ring Chandelier

// =========================================================================
// 3. BUILD ULTRA-DETAILED 3D HOUSE SHELL, INTERIOR & BELLEVUE SITE
// =========================================================================
const mats = createMaterials(THREE, renderer);

const colliders = [];
const walkableMeshes = [];
const lightTargets = {
  sconces: [],
  garagePanes: [],
  stepLights: [],
  coves: [],
  flames: [],
  exteriorPointLights: [],
  interiorPointLights: []
};

const { floor1Group, floor2Group, roofGroup } = buildArchitecturalShell(
  THREE,
  mats,
  colliders,
  lightTargets,
  walkableMeshes
);
buildInterior(THREE, mats, floor1Group, floor2Group, colliders, lightTargets, walkableMeshes);
const siteGroup = buildSiteAndLandscape(THREE, mats, lightTargets, walkableMeshes);

scene.add(siteGroup);
scene.add(floor1Group);
scene.add(floor2Group);
scene.add(roofGroup);

// =========================================================================
// 4. LIGHTING, QUALITY & CUTAWAY CONTROLLERS
// =========================================================================
let currentLighting = 'twilight';
let interiorLightsEnabled = true;
let cutawayMode = 'full';
let targetF2Lift = 0;
let targetRoofLift = 0;
let showPins = true;
let showWaypoints = true;
let compareSpotlightOpen = false;

function applyLightingPreset(preset) {
  currentLighting = preset;
  if (preset === 'twilight') {
    skyUniforms.topColor.value.setHex(0x11366e);
    skyUniforms.midColor.value.setHex(0x486b9e);
    skyUniforms.horizonColor.value.setHex(0xe8a478);
    skyUniforms.groundColor.value.setHex(0x1c221d);
    ambientFill.intensity = 0.34;
    hemiLight.color.setHex(0xa8c6f8);
    hemiLight.groundColor.setHex(0x886e4f);
    hemiLight.intensity = 0.88;
    sunLight.color.setHex(0xffbe88);
    sunLight.intensity = 0.82;
    sunLight.position.set(-55, 26, 48);
    scene.environmentIntensity = 0.65;
    renderer.toneMappingExposure = 1.12;
    if (bloomPass) bloomPass.strength = 0.2;
    for (const wl of windowAreaLights) {
      wl.color.setHex(0x9ec4f6);
      wl.intensity = qualityMode === 'ultra' ? 1.15 : 0;
    }
    rebuildSkyEnvironment(true);
  } else if (preset === 'day') {
    skyUniforms.topColor.value.setHex(0x3a82d6);
    skyUniforms.midColor.value.setHex(0x82baf2);
    skyUniforms.horizonColor.value.setHex(0xdff0ff);
    skyUniforms.groundColor.value.setHex(0x4a5e3e);
    ambientFill.intensity = 0.54;
    hemiLight.color.setHex(0xfffdf8);
    hemiLight.groundColor.setHex(0xd8be9a);
    hemiLight.intensity = 1.15;
    sunLight.color.setHex(0xfff7e8);
    sunLight.intensity = 2.05;
    sunLight.position.set(-42, 68, 54);
    scene.environmentIntensity = 0.85;
    renderer.toneMappingExposure = 1.06;
    if (bloomPass) bloomPass.strength = 0.09;
    for (const wl of windowAreaLights) {
      wl.color.setHex(0xf4f9ff);
      wl.intensity = qualityMode === 'ultra' ? 2.65 : 0;
    }
    rebuildSkyEnvironment(false);
  } else if (preset === 'sunset') {
    skyUniforms.topColor.value.setHex(0x233863);
    skyUniforms.midColor.value.setHex(0x885c78);
    skyUniforms.horizonColor.value.setHex(0xf29552);
    skyUniforms.groundColor.value.setHex(0x28201a);
    ambientFill.intensity = 0.42;
    hemiLight.color.setHex(0xffe2c4);
    hemiLight.groundColor.setHex(0x947352);
    hemiLight.intensity = 0.96;
    sunLight.color.setHex(0xffa458);
    sunLight.intensity = 1.65;
    sunLight.position.set(-65, 19, 44);
    scene.environmentIntensity = 0.72;
    renderer.toneMappingExposure = 1.09;
    if (bloomPass) bloomPass.strength = 0.16;
    for (const wl of windowAreaLights) {
      wl.color.setHex(0xffc896);
      wl.intensity = qualityMode === 'ultra' ? 1.85 : 0;
    }
    rebuildSkyEnvironment(true);
  }
  syncArchitecturalLights();
  updateRoomCard(activeRoom);
}

function syncArchitecturalLights() {
  const isNightLike = currentLighting !== 'day';
  const onFactor = interiorLightsEnabled ? 1.0 : 0.0;
  const extFactor = interiorLightsEnabled ? (isNightLike ? 1.0 : 0.3) : 0.0;
  const intFactor = interiorLightsEnabled ? (isNightLike ? 1.0 : 0.74) : 0.0;

  mats.warmLedGlow.emissiveIntensity = 2.15 * onFactor * (isNightLike ? 1.0 : 0.68);
  mats.coveGlow.emissiveIntensity = 1.58 * onFactor * (isNightLike ? 1.0 : 0.68);
  mats.garageFrostedLit.emissiveIntensity = 0.92 * extFactor;
  mats.flameGlow.emissiveIntensity = 2.65 * onFactor;
  if (mats.blueEmbers) mats.blueEmbers.emissiveIntensity = 2.25 * onFactor;

  for (const pt of lightTargets.exteriorPointLights) {
    pt.intensity = 1.8 * extFactor;
  }
  for (const pt of lightTargets.interiorPointLights) {
    pt.intensity = 1.82 * intFactor;
  }
  for (const fl of fixtureAreaLights) {
    fl.intensity = qualityMode === 'ultra' ? 2.2 * intFactor : 0;
  }
}

function setQualityMode(q) {
  qualityMode = q;
  const dpr = getTargetDpr();
  const w = Math.max(320, viewportContainer.clientWidth);
  const h = Math.max(240, viewportContainer.clientHeight);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  const shadowRes = q === 'ultra' ? 4096 : 2048;
  sunLight.shadow.mapSize.set(shadowRes, shadowRes);
  if (sunLight.shadow.map) {
    sunLight.shadow.map.dispose();
    sunLight.shadow.map = null;
  }
  buildComposer();
  applyLightingPreset(currentLighting);
  announce(
    q === 'ultra'
      ? 'Увімкнено режим Ультра 4K з 4-кратним згладжуванням MSAA та площинним світлом'
      : 'Увімкнено полегшений режим Стандарт HD'
  );
}

function setCutawayMode(mode) {
  cutawayMode = mode;
  if (mode === 'full') {
    floor1Group.visible = true;
    floor2Group.visible = true;
    roofGroup.visible = true;
    targetF2Lift = 0;
    targetRoofLift = 0;
  } else if (mode === 'dollhouse') {
    floor1Group.visible = true;
    floor2Group.visible = true;
    roofGroup.visible = false;
    targetF2Lift = 0;
    targetRoofLift = 0;
  } else if (mode === 'floor1') {
    floor1Group.visible = true;
    floor2Group.visible = false;
    roofGroup.visible = false;
    targetF2Lift = 0;
    targetRoofLift = 0;
  } else if (mode === 'exploded') {
    floor1Group.visible = true;
    floor2Group.visible = true;
    roofGroup.visible = true;
    targetF2Lift = 11.5;
    targetRoofLift = 23.0;
  }
}

const nav = new NavigationController(
  THREE,
  OrbitControls,
  scene,
  camera,
  canvas,
  colliders,
  walkableMeshes,
  (room) => {
    activeRoom = room;
    if (room.floor === 1 || room.floor === 2) {
      minimapFloor = room.floor;
      syncMinimapTabs();
    }
    updateRoomCard(room);
    highlightRoomButtons(room.id);
    syncQuickEnterBtn();
  },
  (mode) => {
    syncModeButtons(mode);
    syncQuickEnterBtn();
  }
);

function syncQuickEnterBtn() {
  const btn = document.getElementById('quick-enter-btn');
  if (!btn) return;
  const inside = nav.mode === 'walk' && activeRoom.floor !== 0;
  btn.textContent = inside ? 'Вийти до фасаду' : 'Увійти в дім (Мишкою)';
}

document.getElementById('quick-enter-btn').addEventListener('click', () => {
  const inside = nav.mode === 'walk' && activeRoom.floor !== 0;
  if (inside) {
    selectAndTeleportRoom(ROOMS[0], 'orbit');
  } else {
    selectAndTeleportRoom(ROOMS.find((r) => r.id === 'great-room') || ROOMS[1], 'walk');
  }
});

// =========================================================================
// 5. SIDEBAR, ROOM NAVIGATION & INTERACTIVE 2D MINIMAP
// =========================================================================
const roomListEl = document.getElementById('room-list');
const specsListEl = document.getElementById('specs-list');
const galleryGridEl = document.getElementById('gallery-grid');

function selectAndTeleportRoom(room, forceMode = null) {
  activeRoom = room;
  if (room.floor === 1 || room.floor === 2) {
    minimapFloor = room.floor;
    syncMinimapTabs();
  }
  if (room.floor === 2 && cutawayMode === 'floor1') {
    setCutawayMode('dollhouse');
    syncToolbarGroup('cutaway-group', 'dollhouse');
  }
  if (room.floor === 0 && cutawayMode !== 'full') {
    setCutawayMode('full');
    syncToolbarGroup('cutaway-group', 'full');
  }
  updateRoomCard(room);
  highlightRoomButtons(room.id);
  nav.flyToRoom(room, forceMode || (room.floor === 0 ? 'orbit' : 'walk'));
  syncQuickEnterBtn();
  announce(`Перехід у 3D до локації: ${room.name}`);
}

function renderSidebarContent() {
  roomListEl.innerHTML = '';
  for (const room of ROOMS) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'room-btn';
    btn.dataset.roomId = room.id;
    btn.setAttribute('aria-pressed', room.id === activeRoom.id ? 'true' : 'false');

    const badgeText = room.floor === 0 ? 'Ззовні' : `${room.floor} пов.`;
    btn.innerHTML = `
      <span class="room-btn-main">
        <span class="room-btn-name">${room.name}</span>
        <span class="room-btn-dims">${room.dimsMetric}</span>
      </span>
      <span class="room-floor-pill" data-floor="${room.floor}">${badgeText}</span>
    `;
    btn.addEventListener('click', () => selectAndTeleportRoom(room));
    li.appendChild(btn);
    roomListEl.appendChild(li);
  }

  specsListEl.innerHTML = '';
  for (const s of MATERIAL_SPECS) {
    const li = document.createElement('li');
    li.className = 'spec-item';
    li.style.setProperty('--swatch-color', s.swatch);
    li.innerHTML = `
      <span class="spec-swatch" aria-hidden="true"></span>
      <div class="spec-copy">
        <strong>${s.category}</strong>
        <span lang="en" class="spec-product">${s.product}</span>
        <small>${s.notes}</small>
      </div>
    `;
    specsListEl.appendChild(li);
  }

  galleryGridEl.innerHTML = '';
  for (const item of GALLERY_ITEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gallery-thumb-btn';
    btn.setAttribute('aria-label', `Відкрити ${item.title}`);
    btn.innerHTML = `
      <img src="${item.src}" alt="${item.title}" width="320" height="214" loading="lazy">
      <span class="gallery-tag">${item.tag}</span>
    `;
    btn.addEventListener('click', () => openMediaDialog(item.title, item.src, item.title));
    galleryGridEl.appendChild(btn);
  }
}

function highlightRoomButtons(activeId) {
  for (const b of roomListEl.querySelectorAll('.room-btn')) {
    b.setAttribute('aria-pressed', b.dataset.roomId === activeId ? 'true' : 'false');
  }
  for (const p of pinOverlay.querySelectorAll('.pin-marker')) {
    p.setAttribute('aria-pressed', p.dataset.roomId === activeId ? 'true' : 'false');
  }
}

function updateRoomCard(room) {
  document.getElementById('inspector-room-name').textContent = room.name;
  document.getElementById('inspector-room-en').textContent = room.enName;
  document.getElementById('inspector-dims').textContent = `${room.dims} (${room.dimsMetric})`;
  document.getElementById('inspector-area').textContent = room.area;
  document.getElementById('inspector-desc').textContent = room.description;

  const chosenSrc = currentLighting === 'day' && room.photoDay ? room.photoDay : room.photo;
  const img = document.getElementById('inspector-photo');
  img.src = chosenSrc;
  img.alt = room.photoAlt;

  if (photoCompareImg) {
    photoCompareImg.src = chosenSrc;
    photoCompareImg.alt = room.photoAlt;
  }
}

// Optional Spotlight Lens for Comparing 3D Model vs Reference Photo
let viewportRect = viewportContainer.getBoundingClientRect();
new ResizeObserver(() => {
  viewportRect = viewportContainer.getBoundingClientRect();
}).observe(viewportContainer);

viewportContainer.addEventListener('pointermove', (e) => {
  if (!compareSpotlightOpen) return;
  const x = ((e.clientX - viewportRect.left) / viewportRect.width) * 100;
  const y = ((e.clientY - viewportRect.top) / viewportRect.height) * 100;
  viewportContainer.style.setProperty('--mouse-x', `${x.toFixed(2)}%`);
  viewportContainer.style.setProperty('--mouse-y', `${y.toFixed(2)}%`);
});

document.getElementById('compare-spotlight-btn').addEventListener('click', (e) => {
  const btn = e.currentTarget;
  compareSpotlightOpen = !compareSpotlightOpen;
  btn.setAttribute('aria-pressed', compareSpotlightOpen ? 'true' : 'false');
  photoCompareLayer.hidden = !compareSpotlightOpen;
  viewportContainer.dataset.spotlight = compareSpotlightOpen ? 'on' : 'off';
  if (compareSpotlightOpen) {
    nav.flyToRoom(activeRoom, activeRoom.floor === 0 ? 'orbit' : 'walk');
  }
});

// 3D Room Pins
const pinElements = [];
function create3DPins() {
  pinOverlay.innerHTML = '';
  for (const room of ROOMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pin-marker';
    btn.dataset.roomId = room.id;
    btn.dataset.floor = String(room.floor);
    btn.setAttribute('aria-pressed', room.id === activeRoom.id ? 'true' : 'false');
    btn.setAttribute('aria-label', `Перейти: ${room.name}`);
    btn.innerHTML = `<span class="pin-dot" aria-hidden="true"></span><span class="pin-label">${room.name}</span>`;
    btn.addEventListener('click', () => selectAndTeleportRoom(room));
    pinOverlay.appendChild(btn);
    pinElements.push({ room, el: btn });
  }
}

const _projVec = new THREE.Vector3();
function update3DPins() {
  if (!showPins) {
    pinOverlay.hidden = true;
    return;
  }
  pinOverlay.hidden = false;
  const w = viewportContainer.clientWidth;
  const h = viewportContainer.clientHeight;

  const isWalk = nav.mode === 'walk';
  const camFloor = camera.position.y > 10.5 ? 2 : 1;

  for (const { room, el } of pinElements) {
    if (cutawayMode === 'floor1' && room.floor === 2) {
      el.hidden = true;
      continue;
    }
    if (isWalk && room.floor !== camFloor) {
      el.hidden = true;
      continue;
    }
    const lift = room.floor === 2 ? floor2Group.position.y : 0;
    _projVec.set(room.center[0], room.center[1] + lift + 1.8, room.center[2]);
    const dist = camera.position.distanceTo(_projVec);
    const maxDist = isWalk ? 17.5 : 145;
    _projVec.project(camera);

    if (_projVec.z > 1.0 || _projVec.z < -1.0 || dist > maxDist) {
      el.hidden = true;
      continue;
    }
    const sx = (_projVec.x * 0.5 + 0.5) * w;
    const sy = (-_projVec.y * 0.5 + 0.5) * h;
    if (sx < 24 || sx > w - 24 || sy < 24 || sy > h - 24) {
      el.hidden = true;
      continue;
    }
    el.hidden = false;
    el.style.setProperty('--pin-x', `${sx.toFixed(1)}px`);
    el.style.setProperty('--pin-y', `${sy.toFixed(1)}px`);
  }
}

// =========================================================================
// 6. INTERACTIVE 2D MATTERPORT FLOORPLAN MINIMAP
// =========================================================================
const minimapCanvas = document.getElementById('minimap-canvas');
const mmCtx = minimapCanvas.getContext('2d');
const planImages = { 1: new Image(), 2: new Image() };
planImages[1].src = PROPERTY_INFO.floorplans.floor1;
planImages[2].src = PROPERTY_INFO.floorplans.floor2;

const PLAN_CALIB = {
  1: { x0: -30.0, x1: 30.0, z0: -35.0, z1: 27.5, u0: 0.2303, u1: 0.7901, v0: 0.056, v1: 0.8057 },
  2: { x0: -27.5, x1: 27.5, z0: -34.0, z1: 24.5, u0: 0.2655, u1: 0.7334, v0: 0.0708, v1: 0.7935 }
};
const CROP = { uMin: 0.17, uMax: 0.85, vMin: 0.03, vMax: 0.85 };

function worldToMinimap(x, z, floor, cw, ch) {
  const c = PLAN_CALIB[floor] || PLAN_CALIB[1];
  const u = c.u0 + ((x - c.x0) / (c.x1 - c.x0)) * (c.u1 - c.u0);
  const v = c.v0 + ((z - c.z0) / (c.z1 - c.z0)) * (c.v1 - c.v0);
  return {
    mx: ((u - CROP.uMin) / (CROP.uMax - CROP.uMin)) * cw,
    my: ((v - CROP.vMin) / (CROP.vMax - CROP.vMin)) * ch
  };
}

function minimapToWorld(mx, my, floor, cw, ch) {
  const c = PLAN_CALIB[floor] || PLAN_CALIB[1];
  const u = CROP.uMin + (mx / cw) * (CROP.uMax - CROP.uMin);
  const v = CROP.vMin + (my / ch) * (CROP.vMax - CROP.vMin);
  return {
    x: c.x0 + ((u - c.u0) / (c.u1 - c.u0)) * (c.x1 - c.x0),
    z: c.z0 + ((v - c.v0) / (c.v1 - c.v0)) * (c.z1 - c.z0)
  };
}

function drawMinimap() {
  if (sharedMinimapCard.hidden) return;
  const cw = minimapCanvas.width;
  const ch = minimapCanvas.height;
  mmCtx.clearRect(0, 0, cw, ch);
  mmCtx.fillStyle = '#f8f7f4';
  mmCtx.fillRect(0, 0, cw, ch);

  const img = planImages[minimapFloor];
  if (img && img.complete && img.naturalWidth > 0) {
    mmCtx.drawImage(
      img,
      CROP.uMin * img.naturalWidth,
      CROP.vMin * img.naturalHeight,
      (CROP.uMax - CROP.uMin) * img.naturalWidth,
      (CROP.vMax - CROP.vMin) * img.naturalHeight,
      0,
      0,
      cw,
      ch
    );
  }

  if (activeRoom && activeRoom.floor === minimapFloor) {
    const p0 = worldToMinimap(activeRoom.bounds.x0, activeRoom.bounds.z0, minimapFloor, cw, ch);
    const p1 = worldToMinimap(activeRoom.bounds.x1, activeRoom.bounds.z1, minimapFloor, cw, ch);
    mmCtx.fillStyle = 'rgba(229, 169, 82, 0.24)';
    mmCtx.strokeStyle = 'rgba(210, 132, 25, 0.85)';
    mmCtx.lineWidth = 2;
    mmCtx.fillRect(p0.mx, p0.my, p1.mx - p0.mx, p1.my - p0.my);
    mmCtx.strokeRect(p0.mx, p0.my, p1.mx - p0.mx, p1.my - p0.my);
  }

  const pose = nav.getCameraPose2D();
  const { mx, my } = worldToMinimap(pose.x, pose.z, minimapFloor, cw, ch);
  const clampedX = Math.max(8, Math.min(cw - 8, mx));
  const clampedY = Math.max(8, Math.min(ch - 8, my));
  const angle = Math.atan2(Math.cos(pose.yaw), Math.sin(pose.yaw));

  mmCtx.save();
  mmCtx.translate(clampedX, clampedY);
  mmCtx.beginPath();
  mmCtx.moveTo(0, 0);
  mmCtx.arc(0, 0, 30, angle - 0.48, angle + 0.48);
  mmCtx.closePath();
  mmCtx.fillStyle = 'rgba(20, 110, 220, 0.28)';
  mmCtx.fill();

  mmCtx.beginPath();
  mmCtx.arc(0, 0, 6, 0, Math.PI * 2);
  mmCtx.fillStyle = '#0f62fe';
  mmCtx.fill();
  mmCtx.lineWidth = 2.2;
  mmCtx.strokeStyle = '#ffffff';
  mmCtx.stroke();
  mmCtx.restore();
}

minimapCanvas.addEventListener('click', (e) => {
  const rect = minimapCanvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * minimapCanvas.width;
  const my = ((e.clientY - rect.top) / rect.height) * minimapCanvas.height;
  const { x, z } = minimapToWorld(mx, my, minimapFloor, minimapCanvas.width, minimapCanvas.height);

  if (minimapFloor === 2 && cutawayMode === 'floor1') {
    setCutawayMode('dollhouse');
    syncToolbarGroup('cutaway-group', 'dollhouse');
  }
  const targetY = minimapFloor === 2 ? HEIGHTS.f2Floor : 0.0;
  nav.walkToWorldPoint(new THREE.Vector3(x, targetY, z), minimapFloor);
});

// =========================================================================
// 7. TOOLBAR, DIALOG & ACCESSIBILITY CONTROLS
// =========================================================================
function syncToolbarGroup(groupId, activeVal) {
  const grp = document.getElementById(groupId);
  if (!grp) return;
  for (const btn of grp.querySelectorAll('button[data-val]')) {
    btn.setAttribute('aria-pressed', btn.dataset.val === activeVal ? 'true' : 'false');
  }
}

function syncModeButtons(mode) {
  syncToolbarGroup('nav-mode-group', mode);
  const walkHint = document.getElementById('walk-controls-pill');
  if (walkHint) {
    walkHint.textContent =
      mode === 'walk'
        ? 'Миша: Клік по підлозі / кільцю ◯ = Йти туди · Тягнути ЛКМ = Огляд 360° · Коліщатко = Вперед/Назад'
        : 'Миша: Клікніть будь-яке кільце ◯ на підлозі (або двічі клікніть), щоб увійти · Тягнути = Орбіта';
  }
}

function syncMinimapTabs() {
  for (const b of document.querySelectorAll('.minimap-tab-btn')) {
    b.setAttribute('aria-pressed', Number(b.dataset.floor) === minimapFloor ? 'true' : 'false');
  }
}

for (const btn of document.querySelectorAll('#mouse-nav-pad button[data-pad]')) {
  const act = btn.dataset.pad;
  const start = (e) => {
    if (act === 'floor1' || act === 'floor2' || act === 'outside') return;
    e.preventDefault();
    nav.setMouseHold(act, true);
  };
  const stop = () => nav.setMouseHold(act, false);
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('pointercancel', stop);
  btn.addEventListener('click', () => {
    if (act === 'floor1') selectAndTeleportRoom(ROOMS.find((r) => r.id === 'great-room'), 'walk');
    else if (act === 'floor2') selectAndTeleportRoom(ROOMS.find((r) => r.id === 'bridge'), 'walk');
    else if (act === 'outside') selectAndTeleportRoom(ROOMS[0], 'orbit');
  });
}

document.getElementById('nav-mode-group').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-val]');
  if (!btn) return;
  nav.setMode(btn.dataset.val);
  syncModeButtons(btn.dataset.val);
  syncQuickEnterBtn();
});

document.getElementById('cutaway-group').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-val]');
  if (!btn) return;
  setCutawayMode(btn.dataset.val);
  syncToolbarGroup('cutaway-group', btn.dataset.val);
});

document.getElementById('lighting-group').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-val]');
  if (!btn) return;
  applyLightingPreset(btn.dataset.val);
  syncToolbarGroup('lighting-group', btn.dataset.val);
});

document.getElementById('quality-group').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-val]');
  if (!btn) return;
  setQualityMode(btn.dataset.val);
  syncToolbarGroup('quality-group', btn.dataset.val);
});

document.getElementById('toggle-waypoints-btn').addEventListener('click', (e) => {
  const btn = e.currentTarget;
  showWaypoints = !showWaypoints;
  btn.setAttribute('aria-pressed', showWaypoints ? 'true' : 'false');
});

document.getElementById('toggle-pins-btn').addEventListener('click', (e) => {
  const btn = e.currentTarget;
  showPins = !showPins;
  btn.setAttribute('aria-pressed', showPins ? 'true' : 'false');
});

document.getElementById('toggle-lights-btn').addEventListener('click', (e) => {
  const btn = e.currentTarget;
  interiorLightsEnabled = !interiorLightsEnabled;
  btn.setAttribute('aria-pressed', interiorLightsEnabled ? 'true' : 'false');
  syncArchitecturalLights();
});

document.getElementById('reset-view-btn').addEventListener('click', () => {
  setCutawayMode('full');
  syncToolbarGroup('cutaway-group', 'full');
  selectAndTeleportRoom(ROOMS[0], 'orbit');
  announce('Вигляд скинуто до головного фасаду');
});

document.getElementById('noclip-checkbox').addEventListener('change', (e) => {
  nav.noClip = e.target.checked;
});

const fovSlider = document.getElementById('fov-slider');
fovSlider.addEventListener('input', (e) => {
  const val = Number(e.target.value);
  camera.fov = val;
  camera.updateProjectionMatrix();
  document.getElementById('fov-value').textContent = `${val}°`;
});

for (const btn of document.querySelectorAll('.minimap-tab-btn')) {
  btn.addEventListener('click', () => {
    minimapFloor = Number(btn.dataset.floor);
    syncMinimapTabs();
  });
}

document.getElementById('open-floorplan-btn').addEventListener('click', () => {
  const src = minimapFloor === 2 ? PROPERTY_INFO.floorplans.floor2 : PROPERTY_INFO.floorplans.floor1;
  openMediaDialog(`Офіційний обмірний план — Поверх ${minimapFloor}`, src, `План ${minimapFloor}-го поверху`);
});

document.getElementById('inspector-photo-btn').addEventListener('click', () => {
  const img = document.getElementById('inspector-photo');
  openMediaDialog(`${activeRoom.name} — Еталонне фото`, img.src, activeRoom.photoAlt);
});

const inspectorAside = document.getElementById('inspector-panel');
document.getElementById('toggle-sidebar-btn').addEventListener('click', (e) => {
  const btn = e.currentTarget;
  const collapsed = inspectorAside.dataset.collapsed === 'true';
  inspectorAside.dataset.collapsed = collapsed ? 'false' : 'true';
  btn.setAttribute('aria-expanded', collapsed ? 'true' : 'false');
  handleResize();
});

const mediaDialog = document.getElementById('media-dialog');
const mediaDialogImg = document.getElementById('media-dialog-img');
const mediaDialogTitle = document.getElementById('media-dialog-title');

function openMediaDialog(title, src, alt) {
  mediaDialogTitle.textContent = title;
  mediaDialogImg.src = src;
  mediaDialogImg.alt = alt || title;
  mediaDialog.showModal();
}

mediaDialog.addEventListener('close', () => {
  mediaDialog.returnValue = '';
});

// =========================================================================
// 7B. ONLINE SHARING, DEEP-LINK URL SYNC & INVOKER COPY BUTTON
// =========================================================================
const PUBLIC_ONLINE_URL = 'https://vdubovik77-ai.github.io/bellshire-homes-3d/';
const shareDialog = document.getElementById('share-dialog');
const shareUrlInput = document.getElementById('share-url-input');
const shareDeeplinkCheckbox = document.getElementById('share-deeplink-checkbox');
const shareRoomBadge = document.getElementById('share-room-badge');
const nativeShareBtn = document.getElementById('native-share-btn');
const shareTgLink = document.getElementById('share-tg-link');
const shareWaLink = document.getElementById('share-wa-link');
const shareMailLink = document.getElementById('share-mail-link');

function buildShareUrl(includeDeepState = true) {
  const isPublicHttps = window.location.protocol === 'https:';
  const base = isPublicHttps
    ? `${window.location.origin}${window.location.pathname}`
    : PUBLIC_ONLINE_URL;
  const u = new URL(base);
  if (includeDeepState) {
    if (activeRoom && activeRoom.id !== 'ext-front') u.searchParams.set('room', activeRoom.id);
    if (cutawayMode !== 'full') u.searchParams.set('cut', cutawayMode);
    if (currentLighting !== 'twilight') u.searchParams.set('time', currentLighting);
  }
  return u.toString();
}

function syncBrowserAddressBar() {
  try {
    const localUrl = new URL(window.location.href);
    localUrl.search = '';
    if (activeRoom && activeRoom.id !== 'ext-front') localUrl.searchParams.set('room', activeRoom.id);
    if (cutawayMode !== 'full') localUrl.searchParams.set('cut', cutawayMode);
    if (currentLighting !== 'twilight') localUrl.searchParams.set('time', currentLighting);
    window.history.replaceState(null, '', localUrl.toString());
  } catch {
    // Ignore file:// history restrictions
  }
}

function refreshShareModalFields() {
  const url = buildShareUrl(shareDeeplinkCheckbox.checked);
  const titleText = `Bellshire Homes — 218 109th Ave SE (${activeRoom.name})`;
  shareUrlInput.value = url;
  shareRoomBadge.textContent = activeRoom.name;

  shareTgLink.href = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(titleText)}`;
  shareWaLink.href = `https://wa.me/?text=${encodeURIComponent(`${titleText} — ${url}`)}`;
  shareMailLink.href = `mailto:?subject=${encodeURIComponent(titleText)}&body=${encodeURIComponent(`Інтерактивний 3D-макет будинку онлайн:\n${url}`)}`;

  if (typeof navigator.share === 'function') {
    nativeShareBtn.hidden = false;
  }
}

document.getElementById('share-page-btn').addEventListener('click', () => {
  refreshShareModalFields();
  shareDialog.showModal();
});

shareDeeplinkCheckbox.addEventListener('change', refreshShareModalFields);

nativeShareBtn.addEventListener('click', async () => {
  const url = shareUrlInput.value;
  try {
    await navigator.share({
      title: `Bellshire Homes — 218 109th Ave SE (${activeRoom.name})`,
      text: 'Інтерактивний ультрареалістичний 3D-макет будинку у Bellevue, WA',
      url
    });
  } catch {
    // User dismissed native share sheet
  }
});

shareDialog.addEventListener('close', () => {
  shareDialog.returnValue = '';
});

// Invoker Command Copy Button + Clipboard / VoiceOver Feedback
const copyTimers = new WeakMap();
let lastCopyMessage = '';

function legacyCopyText(text) {
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

function reportCopyResult(button, ok) {
  const tip = button.nextElementSibling;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  let message = ok ? 'Скопійовано' : 'Помилка копіювання';
  if (message === lastCopyMessage) message += '\u00A0';
  lastCopyMessage = message;
  tip.textContent = '';
  void button.offsetWidth;
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  requestAnimationFrame(() => {
    tip.textContent = message;
  });
  copyTimers.set(
    button,
    setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      tip.textContent = '';
    }, 2200)
  );
}

async function copyFromTarget(button, target) {
  const text = target.matches('input, textarea') ? target.value : target.innerText.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    reportCopyResult(button, true);
  } catch {
    if (legacyCopyText(text)) {
      reportCopyResult(button, true);
    } else {
      reportCopyResult(button, false);
    }
  }
}

if ('CommandEvent' in window) {
  document.addEventListener(
    'command',
    (event) => {
      if (event.command && event.command.startsWith('--copy')) {
        copyFromTarget(event.source, event.target);
      }
    },
    true
  );
} else {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    const button = event.target.closest('button[command^="--copy"]');
    if (!button) return;
    const target = document.getElementById(button.getAttribute('commandfor'));
    if (target) copyFromTarget(button, target);
  });
}

// Light-dismiss fallback for all modal dialogs with closedby="any"
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dlg) => {
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dlg of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dlg.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dlg);
    });
    dlg.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dlg)) dlg.close();
    });
  }
}

// Single-Tab-Stop Toolbar Roving Tabindex Fallback (when native focusgroup is unsupported)
const mainToolbar = document.getElementById('scene-toolbar');
if (mainToolbar && !('focusGroup' in HTMLElement.prototype)) {
  const items = Array.from(mainToolbar.querySelectorAll('button'));
  items.forEach((b, i) => {
    b.tabIndex = i === 0 ? 0 : -1;
  });
  mainToolbar.addEventListener('focusin', ({ target }) => {
    if (items.includes(target)) {
      items.forEach((b) => {
        b.tabIndex = b === target ? 0 : -1;
      });
    }
  });
  mainToolbar.addEventListener('keydown', (e) => {
    const idx = items.indexOf(document.activeElement);
    if (idx === -1) return;
    const rtl = getComputedStyle(mainToolbar).direction === 'rtl';
    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + (rtl ? -1 : 1) + items.length) % items.length;
    else if (e.key === 'ArrowLeft') next = (idx + (rtl ? 1 : -1) + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    if (next !== -1) {
      e.preventDefault();
      items[next].focus();
    }
  });
}

function handleResize() {
  const w = viewportContainer.clientWidth;
  const h = viewportContainer.clientHeight;
  if (w <= 0 || h <= 0) return;
  const dpr = getTargetDpr();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  if (composer) {
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
  }
}
window.addEventListener('resize', handleResize);
new ResizeObserver(handleResize).observe(viewportContainer);

// =========================================================================
// 8. BOOTSTRAP, URL DEEP-LINK RESTORATION & REALTIME 3D RENDER LOOP
// =========================================================================
renderSidebarContent();
create3DPins();

const initParams = new URLSearchParams(window.location.search);
const initTime = initParams.get('time');
const initCut = initParams.get('cut');
const initRoomId = initParams.get('room');

if (initTime && ['twilight', 'day', 'sunset'].includes(initTime)) {
  applyLightingPreset(initTime);
  syncToolbarGroup('lighting-group', initTime);
} else {
  applyLightingPreset('twilight');
}

if (initCut && ['full', 'dollhouse', 'floor1', 'exploded'].includes(initCut)) {
  setCutawayMode(initCut);
  syncToolbarGroup('cutaway-group', initCut);
}

syncModeButtons('orbit');
const matchedInitRoom = initRoomId ? ROOMS.find((r) => r.id === initRoomId) : null;
if (matchedInitRoom) {
  selectAndTeleportRoom(matchedInitRoom);
} else {
  updateRoomCard(activeRoom);
}

// Keep browser address bar synced when changing rooms, cutaways or lighting
document.getElementById('cutaway-group').addEventListener('click', syncBrowserAddressBar);
document.getElementById('lighting-group').addEventListener('click', syncBrowserAddressBar);
document.getElementById('room-list').addEventListener('click', syncBrowserAddressBar);

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const elapsed = clock.elapsedTime;

  floor2Group.position.y += (targetF2Lift - floor2Group.position.y) * Math.min(1, dt * 8.5);
  roofGroup.position.y += (targetRoofLift - roofGroup.position.y) * Math.min(1, dt * 8.5);
  nav.setWaypointsVisible(showWaypoints, cutawayMode, floor2Group.position.y);

  if (interiorLightsEnabled) {
    const flicker = 2.55 + Math.sin(elapsed * 7.3) * 0.22 + Math.cos(elapsed * 13.1) * 0.14;
    mats.flameGlow.emissiveIntensity = flicker;
  }

  nav.update(dt, elapsed);
  update3DPins();

  if (composer) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }

  drawMinimap();
}

animate();
