import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CAMERA_CONFIG, LANDMARK_PRESETS } from '../config/constants.js';

/**
 * Dual-mode navigation controller:
 * - 'orbit': OrbitControls aerial flycam with ground/water floor clamping
 * - 'walk': First-person street walk with WASD/Arrows, drag-to-look, optional sandbox-safe PointerLock,
 *           on-screen touch/button pad, and smooth vertical height tracking over bridges & amphitheater steps
 */
export function createControlsSystem(camera, canvas, navigation, terrainSystem, onModeChange) {
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.06;
  orbit.minDistance = 8.0;
  orbit.maxDistance = 320.0;
  orbit.minPolarAngle = 0.12;
  orbit.maxPolarAngle = Math.PI * 0.465;
  orbit.screenSpacePanning = false;
  orbit.rotateSpeed = 0.72;
  orbit.zoomSpeed = 0.95;
  orbit.panSpeed = 0.85;

  let mode = 'orbit';
  let activeLandmark = 0;

  // Walk state
  const walkPos = new THREE.Vector3(0, CAMERA_CONFIG.eyeHeight, 17);
  let walkYaw = Math.PI; // Facing North (-Z)
  let walkPitch = 0.04;
  let currentGroundY = 0;

  // Input flags
  const keys = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    turnLeft: false,
    turnRight: false,
  };

  let isDraggingWalk = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let pointerLocked = false;

  // Smooth camera transition (for HUD landmark clicks)
  const transition = {
    active: false,
    elapsed: 0,
    duration: 0.95,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  };

  const _lookTarget = new THREE.Vector3();
  const _dirXZ = new THREE.Vector3();
  const _walkStepOut = { x: 0, z: 0 };

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  function applyWalkCameraImmediate() {
    currentGroundY = navigation.getWalkableHeight(walkPos.x, walkPos.z);
    const eyeY = currentGroundY + CAMERA_CONFIG.eyeHeight;
    walkPos.y = eyeY;
    camera.position.set(walkPos.x, eyeY, walkPos.z);

    const cosP = Math.cos(walkPitch);
    const sinP = Math.sin(walkPitch);
    const lookX = walkPos.x + Math.sin(walkYaw) * cosP * 12;
    const lookY = eyeY + sinP * 12;
    const lookZ = walkPos.z + Math.cos(walkYaw) * cosP * 12;
    _lookTarget.set(lookX, lookY, lookZ);
    camera.lookAt(_lookTarget);
  }

  function safeExitPointerLock() {
    try {
      if (document.pointerLockElement === canvas && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore sandbox pointer lock restrictions
    }
  }

  function requestSafePointerLock() {
    if (mode !== 'walk') return;
    try {
      if (typeof canvas.requestPointerLock === 'function') {
        const res = canvas.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Gracefully fall back to drag-to-look
    }
  }

  function setMode(nextMode, { preservePosition = true } = {}) {
    if (nextMode !== 'orbit' && nextMode !== 'walk') {
      return { ok: false, error: 'INVALID_MODE' };
    }
    if (mode === nextMode) {
      return { ok: true, mode };
    }

    transition.active = false;
    mode = nextMode;

    if (mode === 'walk') {
      orbit.enabled = false;
      canvas.classList.add('walk-mode');

      if (preservePosition) {
        // Drop walker near current orbit target (or safe fallback) facing camera view direction
        const safe = navigation.findSafeWalkPosition(orbit.target.x, orbit.target.z);
        walkPos.x = safe.x;
        walkPos.z = safe.z;
        const dx = orbit.target.x - camera.position.x;
        const dz = orbit.target.z - camera.position.z;
        if (Math.hypot(dx, dz) > 0.1) {
          walkYaw = Math.atan2(dx, dz);
        }
        walkPitch = 0.02;
      }
      applyWalkCameraImmediate();
    } else {
      safeExitPointerLock();
      canvas.classList.remove('walk-mode');
      orbit.enabled = true;

      if (preservePosition) {
        // Pull camera smoothly back & up from current walk position
        const backX = -Math.sin(walkYaw);
        const backZ = -Math.cos(walkYaw);
        const groundY = navigation.getWalkableHeight(walkPos.x, walkPos.z);
        orbit.target.set(walkPos.x, Math.max(1.5, groundY + 1.5), walkPos.z);
        camera.position.set(
          walkPos.x + backX * 24,
          Math.max(16, groundY + 18),
          walkPos.z + backZ * 24
        );
        orbit.update();
      }
    }

    if (onModeChange) onModeChange(mode);
    return { ok: true, mode };
  }

  function teleportTo(index, options = {}) {
    if (!Number.isInteger(index) || index < 0 || index >= LANDMARK_PRESETS.length) {
      return { ok: false, error: 'INVALID_LANDMARK_INDEX' };
    }

    const preset = LANDMARK_PRESETS[index];
    activeLandmark = index;

    if (options.mode === 'orbit' || options.mode === 'walk') {
      setMode(options.mode, { preservePosition: false });
    } else if (options.fromHud && index === 0 && mode === 'walk') {
      // SPEC 4.3: pressing 1 or clicking Overview HUD from Walk transitions cleanly to Orbit flycam
      setMode('orbit', { preservePosition: false });
    }

    const instant = options.instant !== false;

    if (mode === 'orbit') {
      const [px, py, pz] = preset.orbit.position;
      const [tx, ty, tz] = preset.orbit.target;

      if (instant) {
        transition.active = false;
        camera.position.set(px, py, pz);
        orbit.target.set(tx, ty, tz);
        orbit.update();
      } else {
        transition.active = true;
        transition.elapsed = 0;
        transition.duration = 0.9;
        transition.fromPos.copy(camera.position);
        transition.toPos.set(px, py, pz);
        transition.fromTarget.copy(orbit.target);
        transition.toTarget.set(tx, ty, tz);
      }
    } else {
      transition.active = false;
      const [wx, wz] = preset.walk.position;
      const [lx, ly, lz] = preset.walk.lookAt;
      walkPos.x = wx;
      walkPos.z = wz;
      const gY = navigation.getWalkableHeight(wx, wz);
      const eyeY = gY + CAMERA_CONFIG.eyeHeight;
      const dx = lx - wx;
      const dy = ly - eyeY;
      const dz = lz - wz;
      walkYaw = Math.atan2(dx, dz);
      const horiz = Math.hypot(dx, dz) || 1;
      walkPitch = Math.max(-1.25, Math.min(1.25, Math.atan2(dy, horiz)));
      applyWalkCameraImmediate();
    }

    return {
      ok: true,
      index,
      mode,
      landmark: {
        index: preset.index,
        id: preset.id,
        name: preset.name,
        position: mode === 'orbit' ? [...preset.orbit.position] : [walkPos.x, walkPos.y, walkPos.z],
      },
      camera: getCameraSnapshot(),
    };
  }

  function syncCameraArrays(posA, targetA, posB, targetB) {
    const px = round2(camera.position.x);
    const py = round2(camera.position.y);
    const pz = round2(camera.position.z);
    posA[0] = px;
    posA[1] = py;
    posA[2] = pz;
    posB[0] = px;
    posB[1] = py;
    posB[2] = pz;

    let tx;
    let ty;
    let tz;
    if (mode === 'orbit') {
      tx = round2(orbit.target.x);
      ty = round2(orbit.target.y);
      tz = round2(orbit.target.z);
    } else {
      const cosP = Math.cos(walkPitch);
      const sinP = Math.sin(walkPitch);
      tx = round2(walkPos.x + Math.sin(walkYaw) * cosP * 10);
      ty = round2(walkPos.y + sinP * 10);
      tz = round2(walkPos.z + Math.cos(walkYaw) * cosP * 10);
    }
    targetA[0] = tx;
    targetA[1] = ty;
    targetA[2] = tz;
    targetB[0] = tx;
    targetB[1] = ty;
    targetB[2] = tz;
  }

  function getCameraSnapshot() {
    const pos = [
      round2(camera.position.x),
      round2(camera.position.y),
      round2(camera.position.z),
    ];
    let target;
    if (mode === 'orbit') {
      target = [
        round2(orbit.target.x),
        round2(orbit.target.y),
        round2(orbit.target.z),
      ];
    } else {
      const cosP = Math.cos(walkPitch);
      const sinP = Math.sin(walkPitch);
      target = [
        round2(walkPos.x + Math.sin(walkYaw) * cosP * 10),
        round2(walkPos.y + sinP * 10),
        round2(walkPos.z + Math.cos(walkYaw) * cosP * 10),
      ];
    }
    return { position: pos, target };
  }

  // --- Pointer & Keyboard Event Listeners ---
  function onKeyDown(e) {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' && e.target.type === 'text') return;
    if (tag === 'TEXTAREA') return;

    const sliderFocused = tag === 'INPUT' && e.target.type === 'range';

    switch (e.code) {
      case 'KeyW':
        keys.forward = true;
        break;
      case 'KeyS':
        keys.backward = true;
        break;
      case 'KeyA':
        keys.left = true;
        break;
      case 'KeyD':
        keys.right = true;
        break;
      case 'ArrowUp':
        if (!sliderFocused) keys.forward = true;
        break;
      case 'ArrowDown':
        if (!sliderFocused) keys.backward = true;
        break;
      case 'ArrowLeft':
        if (!sliderFocused) keys.left = true;
        break;
      case 'ArrowRight':
        if (!sliderFocused) keys.right = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        keys.sprint = true;
        break;
      default:
        break;
    }
  }

  function onKeyUp(e) {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        keys.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        keys.backward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        keys.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        keys.right = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        keys.sprint = false;
        break;
      default:
        break;
    }
  }

  function onPointerDown(e) {
    if (mode !== 'walk') return;
    if (e.button !== 0) return;
    isDraggingWalk = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    canvas.classList.add('dragging');
  }

  function onPointerMove(e) {
    if (mode !== 'walk') return;
    if (pointerLocked) {
      walkYaw -= (e.movementX || 0) * 0.0024;
      walkPitch = Math.max(-1.3, Math.min(1.3, walkPitch - (e.movementY || 0) * 0.0022));
      return;
    }
    if (!isDraggingWalk) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    walkYaw -= dx * 0.0045;
    walkPitch = Math.max(-1.3, Math.min(1.3, walkPitch - dy * 0.0038));
  }

  function onPointerUp() {
    isDraggingWalk = false;
    canvas.classList.remove('dragging');
  }

  function onDblClick() {
    if (mode === 'walk') {
      requestSafePointerLock();
    }
  }

  function onPointerLockChange() {
    pointerLocked = document.pointerLockElement === canvas;
  }

  function onWindowBlur() {
    keys.forward = false;
    keys.backward = false;
    keys.left = false;
    keys.right = false;
    keys.sprint = false;
    keys.turnLeft = false;
    keys.turnRight = false;
    isDraggingWalk = false;
    canvas.classList.remove('dragging');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('dblclick', onDblClick);
  document.addEventListener('pointerlockchange', onPointerLockChange);

  function setHoldAction(action, active) {
    if (action in keys) {
      keys[action] = Boolean(active);
    }
  }

  function update(dt) {
    if (mode === 'orbit') {
      if (transition.active) {
        transition.elapsed += dt;
        const rawT = Math.min(1, transition.elapsed / transition.duration);
        // Smooth cubic ease-in-out
        const k = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
        camera.position.lerpVectors(transition.fromPos, transition.toPos, k);
        orbit.target.lerpVectors(transition.fromTarget, transition.toTarget, k);
        if (rawT >= 1) transition.active = false;
      }

      orbit.update();

      // Clamp orbit target & camera height safely above terrain/bridges
      orbit.target.x = Math.max(-180, Math.min(180, orbit.target.x));
      orbit.target.z = Math.max(-200, Math.min(180, orbit.target.z));
      const minTargetY = Math.max(0.5, terrainSystem.getTerrainHeight(orbit.target.x, orbit.target.z) + 0.5);
      if (orbit.target.y < minTargetY) orbit.target.y = minTargetY;

      const minCamY = navigation.getWalkableHeight(camera.position.x, camera.position.z) + 2.0;
      if (camera.position.y < minCamY) camera.position.y = minCamY;
      return;
    }

    // Walk Mode Update
    if (keys.turnLeft) walkYaw += 1.65 * dt;
    if (keys.turnRight) walkYaw -= 1.65 * dt;

    const fwdX = Math.sin(walkYaw);
    const fwdZ = Math.cos(walkYaw);
    // Right vector = forward x up = (-cos(yaw), 0, sin(yaw))
    const rightX = -Math.cos(walkYaw);
    const rightZ = Math.sin(walkYaw);

    let moveX = 0;
    let moveZ = 0;
    if (keys.forward) {
      moveX += fwdX;
      moveZ += fwdZ;
    }
    if (keys.backward) {
      moveX -= fwdX;
      moveZ -= fwdZ;
    }
    if (keys.right) {
      moveX += rightX;
      moveZ += rightZ;
    }
    if (keys.left) {
      moveX -= rightX;
      moveZ -= rightZ;
    }

    if (moveX !== 0 || moveZ !== 0) {
      _dirXZ.set(moveX, 0, moveZ).normalize();
      const speed = keys.sprint ? CAMERA_CONFIG.sprintSpeed : CAMERA_CONFIG.walkSpeed;
      const stepX = walkPos.x + _dirXZ.x * speed * dt;
      const stepZ = walkPos.z + _dirXZ.z * speed * dt;
      const resolved = navigation.resolveWalkMovement(walkPos.x, walkPos.z, stepX, stepZ, _walkStepOut);
      walkPos.x = resolved.x;
      walkPos.z = resolved.z;
    }

    // Smooth vertical ground tracking across bridges & 7 amphitheater steps
    const targetGroundY = navigation.getWalkableHeight(walkPos.x, walkPos.z);
    const lerpAlpha = Math.min(1, dt * 14.0);
    currentGroundY += (targetGroundY - currentGroundY) * lerpAlpha;
    const eyeY = currentGroundY + CAMERA_CONFIG.eyeHeight;
    walkPos.y = eyeY;

    camera.position.set(walkPos.x, eyeY, walkPos.z);
    const cosP = Math.cos(walkPitch);
    const sinP = Math.sin(walkPitch);
    _lookTarget.set(
      walkPos.x + Math.sin(walkYaw) * cosP * 12,
      eyeY + sinP * 12,
      walkPos.z + Math.cos(walkYaw) * cosP * 12
    );
    camera.lookAt(_lookTarget);
  }

  // Initialize camera at Preset 0 (Flycam Original Vista)
  teleportTo(0, { instant: true });

  return {
    orbit,
    setMode,
    getMode: () => mode,
    getActiveLandmark: () => activeLandmark,
    teleportTo,
    requestSafePointerLock,
    setHoldAction,
    getCameraSnapshot,
    syncCameraArrays,
    update,
  };
}
