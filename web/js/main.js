// Switches between the views, handles the page itself and draws every frame.

const VIEWS = ['drive', 'ble', 'rfid', 'box', 'circuit'];

/* ---------- Views ---------- */

function showView(name, updateAddress = true) {
  const previous = mode;
  mode = name;

  const isDrive = name === 'drive';
  const isWalk = name === 'ble' || name === 'rfid';
  const isBox = name === 'box';
  const isCircuit = name === 'circuit';

  for (const viewName of VIEWS) {
    byId(`view-${viewName}`).setAttribute('aria-pressed', viewName === name);
  }

  document.body.className = name;

  byId('drive-panel').hidden = !isDrive;
  byId('drive-controls').hidden = !isDrive;
  byId('walk-panel').hidden = !isWalk;
  byId('box-tabs').hidden = !isBox;
  byId('box-labels').hidden = !isBox;
  byId('circuit-panel').hidden = !isCircuit;

  hall.visible = !isBox && !isCircuit;
  ground.position.y = GROUND_HEIGHT;
  ground.material.opacity = GROUND_SHADOW;
  boxView.visible = isBox;
  turned = 0;
  stage.style.cursor = isDrive ? 'crosshair' : 'grab';
  byId('walk-panel').className = name;

  resetHall(previous);

  if (isWalk) {
    openWalk();
  } else if (isDrive) {
    openDrive();
  } else if (isBox) {
    showSignals({});
    openBox();
  } else if (isCircuit) {
    showSignals({});
    openCircuit();
  } else {
    showSignals({ tagRings: true, zones: true, readerNames: false });
  }

  aimCamera(isBox || previous === 'box' || previous === 'circuit');

  if (updateAddress) {
    saveViewInAddress(name);
  }
}

// Leaves the hall the way the start page expects it.
function resetHall(previous) {
  const wasWalk = previous === 'ble' || previous === 'rfid';

  if (wasWalk || previous === 'drive') {
    fillHall(false);
    calibrateBle();
  }

  if (mode === 'home' || mode === 'drive') {
    if (!autopilot || wasWalk) {
      const isInHall = Math.abs(truck.z) < OPEN_AREA.front;

      if (!isInHall) parkTruck(ROAD_X, ROAD_START);
      startTour();
    }
  }
}

// Each view has its own address, such as index.html#rfid, so it can be shared.
function saveViewInAddress(name) {
  const address = name === 'home' ? location.pathname + location.search : `#${name}`;

  try {
    history.replaceState(null, '', address);
  } catch (error) {
    // Some browsers do not allow this inside a frame. The page works without it.
  }
}

function getViewFromAddress() {
  const name = location.hash.slice(1);

  return VIEWS.includes(name) ? name : 'home';
}

for (const name of VIEWS) {
  // Pressing the button of the open view goes back to the start.
  byId(`view-${name}`).addEventListener('click', () => {
    showView(mode === name ? 'home' : name);
  });
}

window.addEventListener('hashchange', () => {
  const name = getViewFromAddress();

  if (name !== mode) {
    showView(name, false);
  }
});

/* ---------- Keyboard ---------- */

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mode !== 'home') {
    showView('home');
    return;
  }

  // Arrow keys move through the steps, unless a button or the 3D view needs them.
  const isWalk = mode === 'ble' || mode === 'rfid';

  if (!isWalk || event.target.closest('button, a, canvas')) return;

  if (event.key === 'ArrowRight') showWalkStep(walkStep + 1);
  if (event.key === 'ArrowLeft') showWalkStep(walkStep - 1);
});

/* ---------- Turning the scene, in every view except driving ---------- */

let turnStart = null;

function stopTurning() {
  turnStart = null;

  if (mode !== 'drive') {
    stage.style.cursor = 'grab';
  }
}

stage.addEventListener('pointerdown', (event) => {
  if (mode === 'drive') return;

  turnStart = { x: event.clientX, turned };
  stage.setPointerCapture(event.pointerId);
  stage.style.cursor = 'grabbing';
});

stage.addEventListener('pointermove', (event) => {
  if (turnStart) {
    turnCamera(turnStart.turned - (event.clientX - turnStart.x) * 0.008);
  }
});

stage.addEventListener('pointerup', stopTurning);
stage.addEventListener('pointercancel', stopTurning);

stage.addEventListener('keydown', (event) => {
  if (mode === 'drive') return;

  if (event.key === 'ArrowLeft') turnCamera(turned + 0.15);
  if (event.key === 'ArrowRight') turnCamera(turned - 0.15);
});

/* ---------- Page size ---------- */

function resizePage() {
  pageWidth = window.innerWidth;
  pageHeight = window.innerHeight;

  // More than 2 looks the same and is much slower.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(pageWidth, pageHeight, false);

  drawPartLabels();
  aimCamera(true);
}

window.addEventListener('resize', resizePage);

/* ---------- Drawing ---------- */

let lastTime = 0;
let clock = 0;
let sinceLastDrawing = 0;

// The maps and numbers do not need to change on every frame.
const TIME_BETWEEN_DRAWINGS = 120;

function updatePanels(passed) {
  sinceLastDrawing += passed;

  if (sinceLastDrawing < TIME_BETWEEN_DRAWINGS) return;

  sinceLastDrawing = 0;

  if (hall.visible) {
    drawMap(wallScreenCanvas, { ble: true, circles: false, rfid: true });
    wallScreenTexture.needsUpdate = true;
  }

  if (mode === 'drive') updateDrivePanel();
  if (mode === 'ble' || mode === 'rfid') updateWalkPanel();
}

function updateHall(passed) {
  const seconds = passed / 1000;

  updateTruck(seconds);
  updateBle(seconds);
  updateRfid();
  updateDrive();
}

function drawFrame(time) {
  requestAnimationFrame(drawFrame);

  // A browser tab in the background can skip a long time, so limit the step.
  const passed = Math.min(60, time - lastTime || 16);
  const amount = 1 - Math.exp(-passed / 160);
  lastTime = time;
  clock += passed;

  updateAnimations(passed);

  for (const key in viewTarget) {
    view[key] += (viewTarget[key] - view[key]) * amount;
  }

  // On the start page the hall sways a little.
  if (mode === 'home' && !turnStart && !reducedMotion) {
    turned = clamp(turned + (Math.sin(clock / 3200) * 0.0006 * passed) / 16, -0.5, 0.65);
  }

  placeCamera();

  if (mode === 'box') {
    updateBox(amount);
    placePartLabels();
  } else if (mode !== 'circuit') {
    updateHall(passed);
  }

  updateOverlay(passed);
  updatePanels(passed);
  renderer.render(scene, camera);
}

/* ---------- Start ---------- */

function startPage() {
  resizePage();

  // Start with the truck just inside, so there is something to see at once.
  parkTruck(ROAD_X, 5.4);
  startTour();
  restartBle();

  showView(getViewFromAddress(), false);
  aimCamera(true);

  byId('loading').remove();
  requestAnimationFrame(drawFrame);
}

startPage();
