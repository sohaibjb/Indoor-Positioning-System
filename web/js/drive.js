// "Drive the truck": the visitor drives, and both systems follow the truck.

const stage = byId('stage');

const DRIVE_SIGNALS = {
  tagRings: true,
  circles: true,
  marker: true,
  zones: true,
  anchorLabels: 'distance',
};

const isTouchScreen = matchMedia('(pointer: coarse)').matches;

const DRIVE_HELP = isTouchScreen
  ? 'Tap the floor and the truck drives there.'
  : 'Click the floor to drive there, or use the arrow keys.';

/* ---------- Message ---------- */

function showMessage(message) {
  byId('message').textContent = message;
}

/* ---------- Results next to the maps ---------- */

function getBleText() {
  const { x, y } = ble.position;
  const isOutside = x < 0 || y < 0 || x > MAP_WIDTH || y > MAP_HEIGHT;

  return isOutside ? 'Outside the hall?' : `x ${x.toFixed(1)} m, y ${y.toFixed(1)} m`;
}

function getRfidText() {
  if (rfid.current) return `In zone: ${rfid.current.name}`;
  if (rfid.last) return `Last seen: ${rfid.last.name}`;

  return 'Not seen yet';
}

function updateDrivePanel() {
  drawMap(byId('ble-map'), { ble: true, realTruck: true });
  drawMap(byId('rfid-map'), { rfid: true, realTruck: true });

  byId('ble-result').textContent = getBleText();
  byId('ble-error').textContent = `Error: ${ble.error.toFixed(1)} m`;
  byId('ble-error').className = ble.error > 7 ? 'wrong' : '';

  byId('rfid-result').textContent = getRfidText();
  byId('rfid-time').textContent = rfid.last ? `Read at ${rfid.log[0].time}` : '';
}

/* ---------- Buttons ---------- */

function updateDriveButtons() {
  byId('fill-button').textContent = hallIsFull ? 'Empty the hall' : 'Fill the hall';
  byId('autopilot-button').setAttribute('aria-pressed', autopilot);
  byId('calibrate-button').classList.toggle('needed', needsCalibration());
}

byId('fill-button').addEventListener('click', () => {
  fillHall(!hallIsFull);
  updateDriveButtons();

  showMessage(
    hallIsFull
      ? 'Metal containers weaken the signals, so BLE is wrong now. Press Calibrate.'
      : 'The hall is open again, so the calibration no longer fits. Press Calibrate.',
  );
});

byId('calibrate-button').addEventListener('click', async () => {
  sendCalibrationWaves();
  showMessage('The anchors are measuring each other…');
  await wait(800);

  calibrateBle();
  updateDriveButtons();
  showMessage(
    `Calibrated. In this hall the signal fades with a factor of ${ble.channel.fading.toFixed(1)}.`,
  );
});

byId('autopilot-button').addEventListener('click', () => {
  if (autopilot) {
    stopAutopilot();
    showMessage(DRIVE_HELP);
  } else {
    startTour();
    showMessage('The truck drives by itself.');
  }

  updateDriveButtons();
});

/* ---------- Driving with the pointer ---------- */

let isSteering = false;

function takeOver() {
  if (autopilot) {
    stopAutopilot();
    updateDriveButtons();
  }
}

function steerTo(event) {
  const point = toFloorPosition(event.clientX, event.clientY);

  if (!point) return;

  takeOver();
  driveTo(point);
  showTarget();
}

// A yellow square on the floor where the truck is going.
const targetSquare = new THREE.Group();
hall.add(targetSquare);

for (const side of [-1, 1]) {
  addBox(targetSquare, [1, 0.05, 0.14], PAINT.yellow, [0, 0, side * 0.43]);
  addBox(targetSquare, [0.14, 0.05, 1], PAINT.yellow, [side * 0.43, 0, 0]);
}

targetSquare.visible = false;

function showTarget() {
  const target = truck.route[truck.route.length - 1];

  targetSquare.position.set(target.x, 0.1, target.z);
}

stage.addEventListener('pointerdown', (event) => {
  if (mode !== 'drive') return;

  isSteering = true;
  stage.setPointerCapture(event.pointerId);
  steerTo(event);
});

stage.addEventListener('pointermove', (event) => {
  if (isSteering) steerTo(event);
});

const stopSteering = () => (isSteering = false);
stage.addEventListener('pointerup', stopSteering);
stage.addEventListener('pointercancel', stopSteering);

/* ---------- Driving with the arrow keys ---------- */

const KEY_DIRECTIONS = {
  ArrowUp: { x: 0, z: -1 },
  ArrowDown: { x: 0, z: 1 },
  ArrowLeft: { x: -1, z: 0 },
  ArrowRight: { x: 1, z: 0 },
};

const pressedKeys = new Set();

window.addEventListener('keydown', (event) => {
  if (mode !== 'drive' || !KEY_DIRECTIONS[event.key]) return;

  event.preventDefault();
  takeOver();
  pressedKeys.add(event.key);
});

window.addEventListener('keyup', (event) => {
  pressedKeys.delete(event.key);
});

window.addEventListener('blur', () => pressedKeys.clear());

function followKeys() {
  if (pressedKeys.size === 0) return;

  let x = 0;
  let z = 0;

  for (const key of pressedKeys) {
    x += KEY_DIRECTIONS[key].x;
    z += KEY_DIRECTIONS[key].z;
  }

  if (x === 0 && z === 0) return;

  driveTo({ x: truck.x + x * 1.4, z: truck.z + z * 1.4 });
}

/* ---------- Every frame ---------- */

function updateDrive() {
  followKeys();

  targetSquare.visible =
    mode === 'drive' && !autopilot && pressedKeys.size === 0 && truck.route.length > 0;
}

function openDrive() {
  showSignals(DRIVE_SIGNALS);
  updateDriveButtons();
  updateDrivePanel();
  showMessage(DRIVE_HELP);
}
