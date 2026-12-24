// The BLE system: three anchors measure the signal of the tag on the truck.
//
// The signals are simulated with the same formula the method is based on, plus noise.
// Everything after that (average, distance, position) is the real calculation.

const ANCHOR_HEIGHT = 3;

const ANCHORS = [
  { name: 'A1', x: -9.75, z: 3.4, turn: Math.PI / 2 },
  { name: 'A2', x: 2.6, z: -7.25, turn: 0 },
  { name: 'A3', x: 9.4, z: 6.9, turn: -2.45, onPost: true },
];

/* ---------- How the anchors look ---------- */

const anchorLights = [];

// The same white box that "Inside the box" opens up.
function buildAnchorBox() {
  const box = new THREE.Group();
  const light = createGlow(PAINT.ble, 0.7);

  addBox(box, [0.62, 0.74, 0.34], PAINT.white);
  addBox(box, [0.66, 0.1, 0.38], PAINT.silver, [0, -0.37, 0]);
  addBox(box, [0.4, 0.44, 0.06], PAINT.dark, [0, 0.04, 0.17]);
  addBox(box, [0.2, 0.2, 0.06], light, [0, 0.04, 0.2]);
  anchorLights.push(light);

  return box;
}

// A steel post with a hazard sleeve, for devices that are not on a wall.
function buildPost(x, z, height) {
  addBox(hall, [0.8, 0.12, 0.8], PAINT.steel, [x, 0.06, z]);
  addBox(hall, [0.34, height, 0.34], PAINT.silver, [x, height / 2, z]);

  for (let i = 0; i < 4; i++) {
    addBox(hall, [0.4, 0.18, 0.4], i % 2 ? PAINT.black : PAINT.yellow, [
      x,
      0.45 + i * 0.18,
      z,
    ]);
  }
}

for (const { x, z, turn, onPost } of ANCHORS) {
  const box = buildAnchorBox();

  if (onPost) {
    buildPost(x, z, ANCHOR_HEIGHT - 0.35);
  }

  box.position.set(x, ANCHOR_HEIGHT, z);
  box.rotation.y = turn;
  hall.add(box);
}

const getAnchorPosition = ({ x, z }) => vector(x, ANCHOR_HEIGHT, z);

/* ---------- What the anchors measure ---------- */

// Signal of the tag one metre away. In a real system this is measured once.
const SIGNAL_AT_ONE_METRE = -59;

const EMPTY_HALL = { oneMetre: SIGNAL_AT_ONE_METRE, fading: 2, noise: 1.8 };
const FULL_HALL = { oneMetre: SIGNAL_AT_ONE_METRE, fading: 2.3, noise: 2.2 };

const LOSS_PER_STACK = 1.5;
const READINGS_PER_SECOND = 20;
const READINGS_KEPT = 12;

const getRealChannel = () => (hallIsFull ? FULL_HALL : EMPTY_HALL);

const ble = {
  // What the system believes about the hall. Only a calibration changes it.
  channel: { oneMetre: SIGNAL_AT_ONE_METRE, fading: 2 },
  calibratedForFullHall: false,

  readings: ANCHORS.map(() => []),
  signals: ANCHORS.map(() => -80),
  distances: ANCHORS.map(() => 10),

  // In metres, on the server's map
  position: { x: 0, y: 0 },
  realPosition: { x: 0, y: 0 },
  error: 0,
};

// Random numbers around zero, in the shape of a bell curve.
function getNoise(size) {
  const a = 1 - Math.random();
  const b = Math.random();

  return size * Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
}

function getFloorDistance(from, to) {
  return Math.hypot(from.x - to.x, from.z - to.z) * METRES_PER_UNIT;
}

// One reading of the signal between two points of the hall.
function measureSignal(from, to, noiseFactor = 1) {
  const channel = getRealChannel();
  const distance = Math.max(0.5, getFloorDistance(from, to));
  const loss = countStacksBetween(from, to) * LOSS_PER_STACK;

  return getSignalAt(distance, channel) - loss + getNoise(channel.noise * noiseFactor);
}

const getAverage = (values) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

function locateWithBle() {
  const tag = getContainerPosition();

  ANCHORS.forEach((anchor, i) => {
    const readings = ble.readings[i];

    readings.push(measureSignal(tag, anchor));
    if (readings.length > READINGS_KEPT) readings.shift();

    ble.signals[i] = getAverage(readings);
    ble.distances[i] = getDistanceFrom(ble.signals[i], ble.channel);
  });

  const position = trilaterate(ANCHORS.map(toMapPoint), ble.distances);

  // Follow the new position a little slower, so the dot does not jump around.
  ble.position.x += (position.x - ble.position.x) * 0.3;
  ble.position.y += (position.y - ble.position.y) * 0.3;

  ble.realPosition = toMapPoint(tag);
  ble.error = Math.hypot(
    ble.position.x - ble.realPosition.x,
    ble.position.y - ble.realPosition.y,
  );
}

let sinceLastReading = 0;

function updateBle(seconds) {
  sinceLastReading += seconds;

  while (sinceLastReading > 1 / READINGS_PER_SECOND) {
    sinceLastReading -= 1 / READINGS_PER_SECOND;
    locateWithBle();
  }
}

// Forgets old readings, for when the truck is suddenly somewhere else.
function restartBle() {
  ble.readings.forEach((readings) => (readings.length = 0));

  for (let i = 0; i < 30; i++) {
    locateWithBle();
  }
}

/* ---------- Calibration ---------- */

// Every pair of anchors. Their distance never changes, so it is known exactly.
const ANCHOR_PAIRS = [
  [0, 1],
  [1, 2],
  [2, 0],
];

function measureAnchorLinks() {
  return ANCHOR_PAIRS.map(([from, to]) => ({
    distance: getFloorDistance(ANCHORS[from], ANCHORS[to]),
    // The average of many readings has much less noise.
    signal: measureSignal(ANCHORS[from], ANCHORS[to], 0.2),
  }));
}

let lastLinks = measureAnchorLinks();

function calibrateBle() {
  lastLinks = measureAnchorLinks();
  ble.channel = calibrateChannel(lastLinks, SIGNAL_AT_ONE_METRE);
  ble.calibratedForFullHall = hallIsFull;
}

const needsCalibration = () => ble.calibratedForFullHall !== hallIsFull;
