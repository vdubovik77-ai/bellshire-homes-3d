// Matterport-Style Mouse-First + Keyboard Navigation Engine (v2)
// Supports:
//   - Click-to-Walk on ANY floor, stair tread, landing, veranda, patio, driveway or lawn!
//   - Glowing 3D Floor Cursor Ring following mouse pointer + 30 Matterport-style Floor Waypoint Rings!
//   - Left-Drag 360° panoramic look, Scroll-Wheel forward/backward glide, Right-Drag lateral slide!
//   - Orbit / Dollhouse mode with 1-click swoop into any Floor Waypoint Ring (or double-click any floor)!
//   - On-screen Mouse D-Pad hold buttons + WASD / Arrow keys (EN & UK layouts via KeyboardEvent.code)!

import { HEIGHTS, ROOMS, WAYPOINTS } from './data.js';
import { sampleWalkableFloorY } from './builder-interior.js';

export class NavigationController {
  constructor(
    THREE,
    OrbitControls,
    scene,
    camera,
    domElement,
    colliders,
    walkableMeshes,
    onRoomChange,
    onModeChange
  ) {
    this.THREE = THREE;
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.colliders = colliders;
    this.walkableMeshes = walkableMeshes;
    this.onRoomChange = onRoomChange;
    this.onModeChange = onModeChange;

    this.mode = 'orbit'; // 'orbit' | 'walk'
    this.noClip = false;

    // OrbitControls
    this.orbit = new OrbitControls(camera, domElement);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.07;
    this.orbit.maxDistance = 175;
    this.orbit.minDistance = 2.0;
    this.orbit.maxPolarAngle = Math.PI * 0.492;
    this.orbit.target.set(0.5, 9.2, 12);

    // Walk look & velocity state
    this.yaw = 0;
    this.pitch = 0;
    this.footY = 0;
    this.wheelMomentum = 0;

    // Pointer / Raycaster state for Mouse Click-to-Walk
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(-99, -99);
    this.hoverHit = null;
    this.hoveredWaypoint = null;

    this.pointerDownPos = { x: 0, y: 0 };
    this.prevPointer = { x: 0, y: 0 };
    this.dragMovedPx = 0;
    this.activeButton = -1;

    // Keyboard & On-Screen Mouse Pad hold state
    this.keys = new Set();
    this.padActions = new Set();

    this.tween = null;
    this.currentRoomId = 'ext-front';

    this._build3DMouseVisuals();
    this._bindEvents();
  }

  _build3DMouseVisuals() {
    const THREE = this.THREE;

    // 1. Live 3D Floor Target Ring following pointer across floors & stairs
    this.floorCursor = new THREE.Group();
    this.floorCursor.visible = false;

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.88, 36),
      new THREE.MeshBasicMaterial({
        color: 0xf5c378,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    outerRing.rotation.x = -Math.PI * 0.5;

    const innerFill = new THREE.Mesh(
      new THREE.CircleGeometry(0.64, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    innerFill.rotation.x = -Math.PI * 0.5;

    const centerDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.14, 18),
      new THREE.MeshBasicMaterial({
        color: 0xf5c378,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    centerDot.rotation.x = -Math.PI * 0.5;

    this.floorCursor.add(innerFill, outerRing, centerDot);
    this.scene.add(this.floorCursor);

    // 2. Matterport-style Clickable Floor Waypoint Rings throughout Yard, Floor 1 & Floor 2
    this.waypointGroup = new THREE.Group();
    this.waypointGroup.name = 'WaypointRings';
    this.waypointMeshes = [];

    const wpRingGeo = new THREE.RingGeometry(0.5, 0.66, 28);
    const wpHitGeo = new THREE.CircleGeometry(0.95, 20);

    for (const wp of WAYPOINTS) {
      const holder = new THREE.Group();
      holder.position.set(wp.x, wp.y + 0.04, wp.z);
      holder.userData.waypoint = wp;

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ring = new THREE.Mesh(wpRingGeo, ringMat);
      ring.rotation.x = -Math.PI * 0.5;

      const hitDisc = new THREE.Mesh(
        wpHitGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf5c378,
          transparent: true,
          opacity: 0.08,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      hitDisc.rotation.x = -Math.PI * 0.5;
      hitDisc.userData.waypoint = wp;
      hitDisc.userData.ringMesh = ring;

      holder.add(hitDisc, ring);
      this.waypointGroup.add(holder);
      this.waypointMeshes.push(hitDisc);
    }
    this.scene.add(this.waypointGroup);
  }

  setWaypointsVisible(visible, cutawayMode = 'full', f2Lift = 0) {
    this.waypointGroup.visible = visible;
    for (const child of this.waypointGroup.children) {
      const wp = child.userData.waypoint;
      if (!wp) continue;
      if (cutawayMode === 'floor1' && wp.floor === 2) {
        child.visible = false;
      } else {
        child.visible = true;
        const lift = wp.floor === 2 ? f2Lift : 0;
        child.position.y = wp.y + 0.04 + lift;
      }
    }
  }

  setMouseHold(action, isActive) {
    if (isActive) {
      this.padActions.add(action);
      this.tween = null;
      if (this.mode !== 'walk') this.setMode('walk');
    } else {
      this.padActions.delete(action);
    }
  }

  _updatePointerNDC(e) {
    const rect = this.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  _raycastFloorAndWaypoints() {
    if (this.pointerNDC.x < -1.5) {
      this.floorCursor.visible = false;
      return;
    }
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    // 1. Check Matterport Waypoint Rings first
    if (this.waypointGroup.visible) {
      const wpHits = this.raycaster.intersectObjects(this.waypointMeshes, false);
      const validWp = wpHits.find((h) => h.object.parent?.visible && h.distance < 130);
      if (this.hoveredWaypoint && this.hoveredWaypoint !== validWp?.object) {
        this.hoveredWaypoint.userData.ringMesh.material.color.setHex(0xffffff);
        this.hoveredWaypoint.userData.ringMesh.material.opacity = 0.58;
        this.hoveredWaypoint.parent.scale.setScalar(1.0);
      }
      if (validWp) {
        this.hoveredWaypoint = validWp.object;
        validWp.object.userData.ringMesh.material.color.setHex(0xf5c378);
        validWp.object.userData.ringMesh.material.opacity = 0.98;
        validWp.object.parent.scale.setScalar(1.22);
        this.hoverHit = {
          point: validWp.object.parent.position.clone(),
          floorTag: validWp.object.userData.waypoint.floor,
          isWaypoint: true
        };
        this.floorCursor.visible = false;
        this.domElement.style.cursor = 'pointer';
        return;
      }
      this.hoveredWaypoint = null;
    }

    // 2. Intersect Walkable Floors, Stairs, Patio, Driveway & Lawns
    const activeWalkables = this.walkableMeshes.filter((m) => {
      let cur = m;
      while (cur) {
        if (cur.visible === false) return false;
        cur = cur.parent;
      }
      return true;
    });

    const hits = this.raycaster.intersectObjects(activeWalkables, false);
    // Pick closest hit whose world normal faces upward (ny > 0.55)
    const upHit = hits.find((h) => {
      if (!h.face || h.distance > 125) return false;
      const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
      return n.y > 0.55;
    });

    if (upHit) {
      this.hoverHit = {
        point: upHit.point.clone(),
        floorTag: upHit.object.userData.floorTag ?? 1,
        isWaypoint: false
      };
      // Show 3D Floor Cursor Ring in Walk mode (and subtly in Orbit mode when hovering interior floors!)
      this.floorCursor.position.set(upHit.point.x, upHit.point.y + 0.05, upHit.point.z);
      this.floorCursor.visible = this.mode === 'walk';
      this.domElement.style.cursor = this.mode === 'walk' ? 'pointer' : '';
    } else {
      this.hoverHit = null;
      this.floorCursor.visible = false;
      this.domElement.style.cursor = '';
    }
  }

  _bindEvents() {
    const isTypingTarget = (el) =>
      el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      const moveCodes = [
        'KeyW', 'KeyA', 'KeyS', 'KeyD',
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyE'
      ];
      if (moveCodes.includes(e.code)) {
        this.keys.add(e.code);
        this.tween = null;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.padActions.clear();
      this.activeButton = -1;
    });

    this.domElement.addEventListener('contextmenu', (e) => {
      if (this.mode === 'walk') e.preventDefault();
    });

    this.domElement.addEventListener('pointerdown', (e) => {
      this._updatePointerNDC(e);
      this.activeButton = e.button;
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
      this.prevPointer.x = e.clientX;
      this.prevPointer.y = e.clientY;
      this.dragMovedPx = 0;
    });

    window.addEventListener('pointermove', (e) => {
      if (e.target === this.domElement) {
        this._updatePointerNDC(e);
      }

      if (this.mode === 'walk' && document.pointerLockElement === this.domElement) {
        this.yaw -= e.movementX * 0.0022;
        this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - e.movementY * 0.0022));
        return;
      }

      if (this.activeButton === -1) return;

      const dx = e.clientX - this.prevPointer.x;
      const dy = e.clientY - this.prevPointer.y;
      this.prevPointer.x = e.clientX;
      this.prevPointer.y = e.clientY;
      this.dragMovedPx += Math.hypot(dx, dy);

      if (this.mode === 'walk') {
        if (this.activeButton === 0 && this.dragMovedPx > 4) {
          this.tween = null;
          this.domElement.style.cursor = 'grabbing';
          // Matterport / Street-View style panoramic drag look
          this.yaw += dx * 0.0044;
          this.pitch = Math.max(-1.34, Math.min(1.34, this.pitch + dy * 0.0038));
        } else if (this.activeButton === 2 && this.dragMovedPx > 3) {
          // Right-drag lateral slide/pan inside room!
          this.tween = null;
          const sinY = Math.sin(this.yaw);
          const cosY = Math.cos(this.yaw);
          const slideX = (-cosY * dx + sinY * dy) * 0.055;
          const slideZ = (sinY * dx + cosY * dy) * 0.055;
          this._stepPlayer(slideX, slideZ, 0.016);
        }
      }
    });

    window.addEventListener('pointerup', (e) => {
      const wasLeftClick = this.activeButton === 0 && e.target === this.domElement && this.dragMovedPx < 6.5;
      this.activeButton = -1;

      if (wasLeftClick) {
        this._updatePointerNDC(e);
        this._raycastFloorAndWaypoints();
        if (this.hoverHit) {
          // In Walk mode: ANY floor/stair/yard click glides right there!
          // In Orbit mode: Clicking a Glowing Floor Waypoint Ring swoops smoothly into Inside Walk mode!
          if (this.mode === 'walk' || this.hoverHit.isWaypoint) {
            this.walkToWorldPoint(this.hoverHit.point, this.hoverHit.floorTag);
          }
        }
      }
    });

    // Double-click any floor in Orbit mode -> Swoop straight into Eye-Level Walk mode at that exact spot!
    this.domElement.addEventListener('dblclick', (e) => {
      this._updatePointerNDC(e);
      this._raycastFloorAndWaypoints();
      if (this.hoverHit) {
        this.walkToWorldPoint(this.hoverHit.point, this.hoverHit.floorTag);
      }
    });

    // Mouse Scroll Wheel in Walk Mode -> Smoothly step forward / backward through the house!
    this.domElement.addEventListener(
      'wheel',
      (e) => {
        if (this.mode !== 'walk') return;
        e.preventDefault();
        if (e.altKey || e.ctrlKey) {
          this.camera.fov = Math.max(40, Math.min(85, this.camera.fov + Math.sign(e.deltaY) * 2.5));
          this.camera.updateProjectionMatrix();
          return;
        }
        this.tween = null;
        // Smooth forward/backward momentum from trackpad or scroll wheel
        const step = -Math.max(-1.8, Math.min(1.8, e.deltaY * 0.016));
        this.wheelMomentum = Math.max(-18, Math.min(18, this.wheelMomentum + step * 7.5));
      },
      { passive: false }
    );
  }

  // Smooth Matterport-style Click-to-Walk glide to any 3D floor/stair/yard point!
  walkToWorldPoint(pt, floorTag = 1) {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wasOrbit = this.mode !== 'walk';
    if (wasOrbit) {
      this.mode = 'walk';
      this.orbit.enabled = false;
      this.onModeChange?.('walk');
    }

    // Resolve destination point against wall colliders so clicking near a baseboard stops comfortably clear
    const floorNum = floorTag === 2 || pt.y > 9.0 ? 2 : (pt.y > 2.0 && pt.y < 8.8 ? 0 : 1);
    const safeXZ = this._resolveCollision(pt.x, pt.z, floorNum);
    const destFootY = floorTag === 2 || pt.y > 9.0
      ? HEIGHTS.f2Floor
      : sampleWalkableFloorY(safeXZ.x, safeXZ.z, pt.y);

    const endPos = new this.THREE.Vector3(safeXZ.x, destFootY + HEIGHTS.eyeHeight, safeXZ.z);

    // Compute natural yaw: if swooping in from Orbit, face the travel direction; in Walk, subtly align or keep comfortable view
    const dx = endPos.x - this.camera.position.x;
    const dz = endPos.z - this.camera.position.z;
    const dist = Math.hypot(dx, dz);

    const curDir = new this.THREE.Vector3();
    this.camera.getWorldDirection(curDir);
    const curYaw = Math.atan2(-curDir.x, -curDir.z);
    const curPitch = Math.asin(Math.max(-0.92, Math.min(0.92, curDir.y)));
    if (wasOrbit) {
      this.yaw = curYaw;
      this.pitch = curPitch;
    }

    let targetYaw = this.yaw;
    if (wasOrbit && dist > 1.5) {
      targetYaw = Math.atan2(-dx, -dz);
    }
    const targetPitch = wasOrbit ? -0.03 : Math.max(-0.35, Math.min(0.25, this.pitch));

    this.footY = destFootY;
    if (prefersReduced || dist < 0.25) {
      this.camera.position.copy(endPos);
      this.yaw = targetYaw;
      this.pitch = targetPitch;
      this._applyWalkRotation();
      this._detectActiveRoom();
      return;
    }

    this.tween = {
      startTime: performance.now(),
      duration: Math.min(820, Math.max(360, dist * 26)),
      startPos: this.camera.position.clone(),
      endPos,
      startYaw: this.yaw,
      endYaw: targetYaw,
      startPitch: this.pitch,
      endPitch: targetPitch,
      isWalk: true
    };
  }

  setMode(newMode) {
    if (this.mode === newMode) return;
    this.mode = newMode;
    this.tween = null;
    this.wheelMomentum = 0;

    if (newMode === 'walk') {
      this.orbit.enabled = false;
      if (this.camera.position.y > 24 || Math.hypot(this.camera.position.x, this.camera.position.z) > 62) {
        this.camera.position.set(9.5, HEIGHTS.eyeHeight - 0.5, 33.5);
        this.footY = -0.5;
        this.yaw = 0.04;
        this.pitch = 0.03;
      } else {
        const dir = new this.THREE.Vector3();
        this.camera.getWorldDirection(dir);
        this.yaw = Math.atan2(-dir.x, -dir.z);
        this.pitch = Math.asin(Math.max(-0.95, Math.min(0.95, dir.y)));
        this.footY = this.camera.position.y > 9.5 ? HEIGHTS.f2Floor : 0.0;
        this.camera.position.y = this.footY + HEIGHTS.eyeHeight;
      }
      this._applyWalkRotation();
    } else {
      if (document.pointerLockElement === this.domElement) {
        document.exitPointerLock?.();
      }
      this.floorCursor.visible = false;
      this.orbit.enabled = true;
      const dir = new this.THREE.Vector3();
      this.camera.getWorldDirection(dir);
      this.orbit.target.copy(this.camera.position).addScaledVector(dir, 14);
    }

    this.onModeChange?.(this.mode);
  }

  _applyWalkRotation() {
    const euler = new this.THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
  }

  flyToRoom(room, forceMode = null) {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (forceMode) this.setMode(forceMode);
    // Clicking an interior room automatically enters Mouse-Walk mode so user can explore right away with the mouse!
    if (!forceMode && room.floor > 0 && this.mode === 'orbit') {
      this.mode = 'walk';
      this.orbit.enabled = false;
      this.onModeChange?.('walk');
    }

    const endPos = new this.THREE.Vector3(...room.camPos);
    const endTarget = new this.THREE.Vector3(...room.camTarget);

    if (this.mode === 'walk') {
      const curDir = new this.THREE.Vector3();
      this.camera.getWorldDirection(curDir);
      this.yaw = Math.atan2(-curDir.x, -curDir.z);
      this.pitch = Math.asin(Math.max(-0.92, Math.min(0.92, curDir.y)));

      this.footY = room.floor === 2 ? HEIGHTS.f2Floor : (room.floor === 1 ? 0.0 : endPos.y - HEIGHTS.eyeHeight);
      endPos.y = this.footY + HEIGHTS.eyeHeight;
      const dx = endTarget.x - endPos.x;
      const dy = endTarget.y - endPos.y;
      const dz = endTarget.z - endPos.z;
      const horiz = Math.hypot(dx, dz) || 1;
      const targetYaw = Math.atan2(-dx, -dz);
      const targetPitch = Math.atan2(dy, horiz) * 0.55;

      if (prefersReduced) {
        this.camera.position.copy(endPos);
        this.yaw = targetYaw;
        this.pitch = targetPitch;
        this._applyWalkRotation();
        return;
      }

      this.tween = {
        startTime: performance.now(),
        duration: 740,
        startPos: this.camera.position.clone(),
        endPos,
        startYaw: this.yaw,
        endYaw: targetYaw,
        startPitch: this.pitch,
        endPitch: targetPitch,
        isWalk: true
      };
    } else {
      if (prefersReduced) {
        this.camera.position.copy(endPos);
        this.orbit.target.copy(endTarget);
        this.orbit.update();
        return;
      }
      this.tween = {
        startTime: performance.now(),
        duration: 850,
        startPos: this.camera.position.clone(),
        endPos,
        startTarget: this.orbit.target.clone(),
        endTarget,
        isWalk: false
      };
    }
  }

  _resolveCollision(nx, nz, floorNum) {
    if (this.noClip) return { x: nx, z: nz };
    const radius = 0.84;
    let x = Math.max(-72, Math.min(72, nx));
    let z = Math.max(-61.5, Math.min(78, nz));

    for (let pass = 0; pass < 2; pass++) {
      for (const c of this.colliders) {
        if (c.floor !== floorNum) continue;
        const cx = Math.max(c.x0, Math.min(x, c.x1));
        const cz = Math.max(c.z0, Math.min(z, c.z1));
        const dx = x - cx;
        const dz = z - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            x += (dx / dist) * push;
            z += (dz / dist) * push;
          } else {
            const penLeft = Math.abs(x - c.x0);
            const penRight = Math.abs(c.x1 - x);
            const penTop = Math.abs(z - c.z0);
            const penBot = Math.abs(c.z1 - z);
            const m = Math.min(penLeft, penRight, penTop, penBot);
            if (m === penLeft) x = c.x0 - radius;
            else if (m === penRight) x = c.x1 + radius;
            else if (m === penTop) z = c.z0 - radius;
            else z = c.z1 + radius;
          }
        }
      }
    }
    return { x, z };
  }

  _stepPlayer(vx, vz, dt) {
    const nextX = this.camera.position.x + vx;
    const nextZ = this.camera.position.z + vz;

    if (this.noClip) {
      this.camera.position.x = nextX;
      this.camera.position.z = nextZ;
      this.footY = this.camera.position.y - HEIGHTS.eyeHeight;
      return;
    }

    const onStairs = nextZ >= 4.5 && nextZ <= 11.7 && nextX >= -6.0 && nextX <= 5.6;
    const floorNum = onStairs ? 0 : (this.footY >= 8.5 ? 2 : 1);
    const resolved = this._resolveCollision(nextX, nextZ, floorNum);
    this.camera.position.x = resolved.x;
    this.camera.position.z = resolved.z;

    const targetFootY = sampleWalkableFloorY(resolved.x, resolved.z, this.footY);
    this.footY += (targetFootY - this.footY) * Math.min(1, dt * 13);
    this.camera.position.y = this.footY + HEIGHTS.eyeHeight;
  }

  update(dt, elapsed = 0) {
    const clampedDt = Math.min(dt, 0.06);

    // Subtle pulse on 3D Floor Cursor Ring
    if (this.floorCursor.visible) {
      const pulse = 1.0 + Math.sin(elapsed * 4.5) * 0.07;
      this.floorCursor.scale.setScalar(pulse);
    }

    // 1. Active smooth camera tween
    if (this.tween) {
      const now = performance.now();
      const rawT = Math.min(1, (now - this.tween.startTime) / this.tween.duration);
      const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      this.camera.position.lerpVectors(this.tween.startPos, this.tween.endPos, t);
      if (this.tween.isWalk) {
        let dYaw = ((this.tween.endYaw - this.tween.startYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (dYaw < -Math.PI) dYaw += Math.PI * 2;
        this.yaw = this.tween.startYaw + dYaw * t;
        this.pitch = this.tween.startPitch + (this.tween.endPitch - this.tween.startPitch) * t;
        this._applyWalkRotation();
      } else {
        this.orbit.target.lerpVectors(this.tween.startTarget, this.tween.endTarget, t);
        this.orbit.update();
      }
      if (rawT >= 1) this.tween = null;
      this._detectActiveRoom();
      return;
    }

    // Update live floor cursor hover when not actively dragging
    if (this.activeButton === -1) {
      this._raycastFloorAndWaypoints();
    }

    // 2. Combine Keyboard + On-Screen Mouse Pad + Scroll-Wheel Momentum
    const fwd =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.padActions.has('fwd') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.padActions.has('back') ? 1 : 0);
    const strafe =
      (this.keys.has('KeyD') || this.padActions.has('right') ? 1 : 0) -
      (this.keys.has('KeyA') || this.padActions.has('left') ? 1 : 0);
    const turnKey =
      (this.keys.has('ArrowLeft') || this.padActions.has('turnLeft') ? 1 : 0) -
      (this.keys.has('ArrowRight') || this.padActions.has('turnRight') ? 1 : 0);
    const boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1.95 : 1.0;

    if (this.mode === 'walk') {
      if (turnKey !== 0) {
        this.yaw += turnKey * 1.55 * clampedDt;
      }
      this._applyWalkRotation();

      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);

      // Apply scroll-wheel forward/backward glide smoothly
      if (Math.abs(this.wheelMomentum) > 0.05) {
        const wStep = this.wheelMomentum * clampedDt;
        this._stepPlayer(-sinY * wStep, -cosY * wStep, clampedDt);
        this.wheelMomentum *= Math.exp(-8.5 * clampedDt);
      } else {
        this.wheelMomentum = 0;
      }

      if (fwd !== 0 || strafe !== 0 || this.keys.has('KeyE') || this.keys.has('KeyQ')) {
        const speed = 13.5 * boost * clampedDt;
        let vx = -sinY * fwd + cosY * strafe;
        let vz = -cosY * fwd - sinY * strafe;
        const mag = Math.hypot(vx, vz);
        if (mag > 1e-4) {
          vx = (vx / mag) * speed;
          vz = (vz / mag) * speed;
        }
        this._stepPlayer(vx, vz, clampedDt);
        if (this.noClip) {
          if (this.keys.has('KeyE')) this.camera.position.y += speed * 0.8;
          if (this.keys.has('KeyQ')) this.camera.position.y -= speed * 0.8;
        }
      }
    } else {
      if (fwd !== 0 || strafe !== 0) {
        const panSpeed = 24.0 * boost * clampedDt;
        const forward = new this.THREE.Vector3();
        this.camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        const right = new this.THREE.Vector3(-forward.z, 0, forward.x);

        const delta = new this.THREE.Vector3()
          .addScaledVector(forward, fwd * panSpeed)
          .addScaledVector(right, strafe * panSpeed);
        this.camera.position.add(delta);
        this.orbit.target.add(delta);
      }
      this.orbit.update();
    }

    this._detectActiveRoom();
  }

  _detectActiveRoom() {
    const px = this.mode === 'walk' ? this.camera.position.x : this.orbit.target.x;
    const py = this.mode === 'walk' ? this.camera.position.y : this.orbit.target.y;
    const pz = this.mode === 'walk' ? this.camera.position.z : this.orbit.target.z;
    const activeFloor = py >= 10.6 ? 2 : 1;

    let matched = null;
    for (const r of ROOMS) {
      if (r.floor === 0) continue;
      if (r.floor !== activeFloor) continue;
      const b = r.bounds;
      if (px >= b.x0 && px <= b.x1 && pz >= b.z0 && pz <= b.z1) {
        matched = r;
        break;
      }
    }
    if (!matched) {
      matched = pz < -20 ? ROOMS.find((r) => r.id === 'ext-rear') : ROOMS.find((r) => r.id === 'ext-front');
    }
    if (matched && matched.id !== this.currentRoomId) {
      this.currentRoomId = matched.id;
      this.onRoomChange?.(matched);
    }
  }

  getCameraPose2D() {
    const dir = new this.THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const pos = this.camera.position;
    return {
      x: pos.x,
      y: pos.y,
      z: pos.z,
      yaw: Math.atan2(dir.x, dir.z),
      floor: pos.y >= 11.0 ? 2 : 1
    };
  }
}
