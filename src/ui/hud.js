import {
  LANDMARK_PRESETS,
  formatTimeVietnam,
  hourToLightingPreset,
} from '../config/constants.js';

/**
 * Interactive HUD controller:
 * - 6 Landmark buttons + number keys 1..6
 * - Orbit <-> Walk toggle (V key) + PointerLock button + Walk on-screen pad
 * - Sun time slider + 4 quick lighting preset buttons (morning / afternoon / sunset / night)
 * - Live FPS readout + collapsible HUD (H key) + 140x140 live 2D minimap
 * - Fully sandbox-safe (in-memory state only)
 */
export function createHudSystem({
  controls,
  lighting,
  riverSystem,
  bridgesSystem,
  roadCurve,
  onSyncStats,
  onTriggerWave,
  frozenTime = null,
}) {
  const hudRoot = document.getElementById('hud-root');
  const btnShowHud = document.getElementById('btn-show-hud');
  const btnToggleHud = document.getElementById('btn-toggle-hud');
  const btnOrbit = document.getElementById('btn-mode-orbit');
  const btnWalk = document.getElementById('btn-mode-walk');
  const btnTriggerWave = document.getElementById('btn-trigger-wave');
  const btnPointerLock = document.getElementById('btn-pointer-lock');
  const fpsBadge = document.getElementById('fps-badge');
  const frozenBadge = document.getElementById('frozen-badge');
  const timeSlider = document.getElementById('time-slider');
  const timeDisplay = document.getElementById('time-display');
  const landmarksBar = document.getElementById('landmarks-bar');
  const controlsHint = document.getElementById('controls-hint');
  const walkPad = document.getElementById('walk-pad');
  const coordReadout = document.getElementById('coord-readout');
  const minimapCanvas = document.getElementById('minimap-canvas');
  const lightChipBtns = Array.from(document.querySelectorAll('[data-light]'));

  if (frozenBadge && frozenTime !== null) {
    frozenBadge.textContent = `t=${frozenTime}s`;
    frozenBadge.classList.remove('hidden');
  }

  let hudVisible = true;
  const landmarkButtons = [];

  // Build 6 landmark buttons
  for (const lm of LANDMARK_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'landmark-btn' + (lm.index === 0 ? ' active' : '');
    btn.dataset.index = String(lm.index);
    btn.innerHTML = `<span class="key-tag">${lm.index + 1}</span><span>${lm.name}</span>`;
    btn.addEventListener('click', () => {
      controls.teleportTo(lm.index, { instant: false, fromHud: true });
      syncActiveLandmark(lm.index);
      if (onSyncStats) onSyncStats();
    });
    landmarksBar.appendChild(btn);
    landmarkButtons.push(btn);
  }

  function syncActiveLandmark(index) {
    for (let i = 0; i < landmarkButtons.length; i++) {
      landmarkButtons[i].classList.toggle('active', i === index);
    }
  }

  function syncMode(mode) {
    const isWalk = mode === 'walk';
    btnOrbit.classList.toggle('active', !isWalk);
    btnWalk.classList.toggle('active', isWalk);
    btnPointerLock.classList.toggle('hidden', !isWalk);
    walkPad.classList.toggle('hidden', !isWalk);
    controlsHint.innerHTML = isWalk
      ? '<div><kbd>WASD</kbd> Đi bộ · <kbd>Shift</kbd> Chạy · <kbd>Kéo chuột</kbd> Nhìn quanh</div><div><kbd>1</kbd>–<kbd>6</kbd> Điểm dừng · <kbd>V</kbd> Bay lại · <kbd>G</kbd> Sóng mọc · <kbd>H</kbd> Ẩn HUD</div>'
      : '<div><kbd>Chuột trái</kbd> Xoay · <kbd>Cuộn</kbd> Thu phóng · <kbd>Chuột phải</kbd> Lia</div><div><kbd>1</kbd>–<kbd>6</kbd> Điểm dừng · <kbd>V</kbd> Đi bộ · <kbd>G</kbd> Sóng mọc · <kbd>H</kbd> Ẩn HUD</div>';
  }

  function syncTime(hour) {
    if (timeSlider) timeSlider.value = String(hour.toFixed(1));
    if (timeDisplay) timeDisplay.textContent = formatTimeVietnam(hour);
    const preset = hourToLightingPreset(hour);
    for (const chip of lightChipBtns) {
      chip.classList.toggle('active', chip.dataset.light === preset);
    }
  }

  function setHudVisible(visible) {
    hudVisible = visible;
    hudRoot.classList.toggle('hidden', !visible);
    btnShowHud.classList.toggle('hidden', visible);
  }

  // Bind Mode buttons
  btnOrbit.addEventListener('click', () => {
    controls.setMode('orbit');
    syncMode('orbit');
    if (onSyncStats) onSyncStats();
  });

  btnWalk.addEventListener('click', () => {
    controls.setMode('walk');
    syncMode('walk');
    if (onSyncStats) onSyncStats();
  });

  if (btnTriggerWave) {
    btnTriggerWave.addEventListener('click', () => {
      if (onTriggerWave) onTriggerWave();
    });
  }

  btnPointerLock.addEventListener('click', () => {
    controls.requestSafePointerLock();
  });

  btnToggleHud.addEventListener('click', () => setHudVisible(false));
  btnShowHud.addEventListener('click', () => setHudVisible(true));

  // Bind Time Slider & Lighting Preset Chips
  timeSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    const res = lighting.setTimeOfDay(val);
    syncTime(res.timeOfDay);
    if (onSyncStats) onSyncStats();
  });

  for (const chip of lightChipBtns) {
    chip.addEventListener('click', () => {
      const res = lighting.setTimeOfDay(chip.dataset.light);
      syncTime(res.timeOfDay);
      if (onSyncStats) onSyncStats();
    });
  }

  // Bind On-screen Walk Pad (works with mouse, touch, or pen)
  const padBtns = Array.from(document.querySelectorAll('[data-hold]'));
  for (const pb of padBtns) {
    const action = pb.dataset.hold;
    const startHold = (e) => {
      e.preventDefault();
      pb.classList.add('pressed');
      controls.setHoldAction(action, true);
    };
    const endHold = () => {
      pb.classList.remove('pressed');
      controls.setHoldAction(action, false);
    };
    pb.addEventListener('pointerdown', startHold);
    pb.addEventListener('pointerup', endHold);
    pb.addEventListener('pointerleave', endHold);
    pb.addEventListener('pointercancel', endHold);
  }

  // Global Hotkeys: 1-6 Landmarks, V Mode Toggle, H Toggle HUD
  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' && e.target.type === 'text') return;
    if (tag === 'TEXTAREA') return;

    if (e.key >= '1' && e.key <= '6') {
      const idx = Number(e.key) - 1;
      controls.teleportTo(idx, { instant: false, fromHud: true });
      syncActiveLandmark(idx);
      syncMode(controls.getMode());
      if (onSyncStats) onSyncStats();
    } else if (e.code === 'KeyV') {
      const next = controls.getMode() === 'orbit' ? 'walk' : 'orbit';
      controls.setMode(next);
      syncMode(next);
      if (onSyncStats) onSyncStats();
    } else if (e.code === 'KeyG') {
      if (onTriggerWave) onTriggerWave();
    } else if (e.code === 'KeyH') {
      setHudVisible(!hudVisible);
    }
  });

  // --- Pre-render static 2D minimap background layer once ---
  const mapSize = 140;
  const mapRange = 175; // world coords [-175, +175]
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = mapSize;
  bgCanvas.height = mapSize;
  const bgCtx = bgCanvas.getContext('2d');

  function worldToMap(x, z) {
    return [
      ((x + mapRange) / (mapRange * 2)) * mapSize,
      ((z + mapRange) / (mapRange * 2)) * mapSize,
    ];
  }

  // Base terrain tint
  bgCtx.fillStyle = '#485a3b';
  bgCtx.fillRect(0, 0, mapSize, mapSize);
  // Town basin circle
  bgCtx.beginPath();
  bgCtx.arc(mapSize / 2, mapSize / 2, (148 / mapRange) * (mapSize / 2), 0, Math.PI * 2);
  bgCtx.fillStyle = '#7b875d';
  bgCtx.fill();

  // Ring road
  bgCtx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const pt = roadCurve.getPointAt(i / 80);
    const [mx, my] = worldToMap(pt.x, pt.z);
    if (i === 0) bgCtx.moveTo(mx, my);
    else bgCtx.lineTo(mx, my);
  }
  bgCtx.closePath();
  bgCtx.strokeStyle = 'rgba(220, 218, 210, 0.55)';
  bgCtx.lineWidth = 2.2;
  bgCtx.stroke();

  // S-curve river
  bgCtx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const pt = riverSystem.curve.getPoint(i / 80);
    const [mx, my] = worldToMap(pt.x, pt.z);
    if (i === 0) bgCtx.moveTo(mx, my);
    else bgCtx.lineTo(mx, my);
  }
  bgCtx.strokeStyle = '#3d746e';
  bgCtx.lineWidth = 8.5;
  bgCtx.lineCap = 'round';
  bgCtx.stroke();

  // Circular Plaza at (0, 0)
  const [px0, py0] = worldToMap(0, 0);
  bgCtx.beginPath();
  bgCtx.arc(px0, py0, (26 / (mapRange * 2)) * mapSize, 0, Math.PI * 2);
  bgCtx.fillStyle = '#d9b597';
  bgCtx.fill();
  bgCtx.beginPath();
  bgCtx.arc(px0, py0, 2.5, 0, Math.PI * 2);
  bgCtx.fillStyle = '#4ec5b7';
  bgCtx.fill();

  // 3 Bridges
  bgCtx.strokeStyle = '#f2d9c2';
  bgCtx.lineWidth = 3.2;
  for (const b of bridgesSystem.bridges) {
    const [x1, y1] = worldToMap(b.cx - b.dirX * b.halfL, b.cz - b.dirZ * b.halfL);
    const [x2, y2] = worldToMap(b.cx + b.dirX * b.halfL, b.cz + b.dirZ * b.halfL);
    bgCtx.beginPath();
    bgCtx.moveTo(x1, y1);
    bgCtx.lineTo(x2, y2);
    bgCtx.stroke();
  }

  const mmCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
  const invSpan = mapSize / (mapRange * 2);
  let lastFpsVal = -1;
  let lastCoordX = -1e9;
  let lastCoordZ = -1e9;
  let lastMmX = -1e9;
  let lastMmY = -1e9;
  let lastMmAng = -1e9;

  function updateFrame({ fps, cameraPos, cameraTarget }) {
    if (fpsBadge && fps !== lastFpsVal) {
      lastFpsVal = fps;
      fpsBadge.textContent = `${fps} FPS`;
    }
    if (coordReadout) {
      const rx = Math.round(cameraPos[0]);
      const rz = Math.round(cameraPos[2]);
      if (rx !== lastCoordX || rz !== lastCoordZ) {
        lastCoordX = rx;
        lastCoordZ = rz;
        coordReadout.textContent = `${rx}, ${rz}`;
      }
    }

    if (mmCtx && hudVisible) {
      const cx = (cameraPos[0] + mapRange) * invSpan;
      const cy = (cameraPos[2] + mapRange) * invSpan;
      const clampedX = Math.max(6, Math.min(mapSize - 6, cx));
      const clampedY = Math.max(6, Math.min(mapSize - 6, cy));
      const ang = Math.atan2(cameraTarget[2] - cameraPos[2], cameraTarget[0] - cameraPos[0]);

      if (
        Math.abs(clampedX - lastMmX) > 0.04 ||
        Math.abs(clampedY - lastMmY) > 0.04 ||
        Math.abs(ang - lastMmAng) > 0.004
      ) {
        lastMmX = clampedX;
        lastMmY = clampedY;
        lastMmAng = ang;

        mmCtx.clearRect(0, 0, mapSize, mapSize);
        mmCtx.drawImage(bgCanvas, 0, 0);

        // View cone indicator
        mmCtx.save();
        mmCtx.translate(clampedX, clampedY);
        mmCtx.rotate(ang);
        mmCtx.beginPath();
        mmCtx.moveTo(0, 0);
        mmCtx.lineTo(14, -6);
        mmCtx.lineTo(14, 6);
        mmCtx.closePath();
        mmCtx.fillStyle = 'rgba(255, 227, 179, 0.38)';
        mmCtx.fill();

        // Player/Camera arrow marker
        mmCtx.beginPath();
        mmCtx.moveTo(6, 0);
        mmCtx.lineTo(-4, -3.5);
        mmCtx.lineTo(-2, 0);
        mmCtx.lineTo(-4, 3.5);
        mmCtx.closePath();
        mmCtx.fillStyle = '#ffe3b3';
        mmCtx.fill();
        mmCtx.strokeStyle = '#1f1714';
        mmCtx.lineWidth = 1;
        mmCtx.stroke();
        mmCtx.restore();
      }
    }
  }

  // Initial sync (including initial minimap render on frame 0)
  syncMode(controls.getMode());
  syncTime(lighting.getTimeOfDay());
  const initSnap = controls.getCameraSnapshot();
  updateFrame({
    fps: 60,
    cameraPos: initSnap.position,
    cameraTarget: initSnap.target,
  });

  return {
    syncActiveLandmark,
    syncMode,
    syncTime,
    updateFrame,
  };
}
