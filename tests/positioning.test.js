// Run with: node --test

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  getSignalAt,
  getDistanceFrom,
  calibrateChannel,
  trilaterate,
} = require('../web/js/positioning.js');

const ANCHORS = [
  { x: 0, y: 8 },
  { x: 26, y: 30 },
  { x: 38, y: 3 },
];

const isClose = (actual, expected, margin = 1e-6) =>
  assert.ok(
    Math.abs(actual - expected) < margin,
    `${actual} is not close to ${expected}`,
  );

test('the signal gets weaker with distance', () => {
  const channel = { oneMetre: -59, fading: 2 };

  isClose(getSignalAt(1, channel), -59);
  isClose(getSignalAt(10, channel), -79);
  isClose(getSignalAt(100, channel), -99);
});

test('a distance survives the trip to a signal and back', () => {
  const channel = { oneMetre: -59, fading: 2.7 };

  for (const distance of [0.5, 1, 7.3, 24, 60]) {
    isClose(getDistanceFrom(getSignalAt(distance, channel), channel), distance);
  }
});

test('calibration finds how fast the signal fades', () => {
  const hall = { oneMetre: -59, fading: 2.9 };
  const links = [27.7, 33.2, 36.6].map((distance) => ({
    distance,
    signal: getSignalAt(distance, hall),
  }));

  isClose(calibrateChannel(links, -59).fading, 2.9);
});

test('three exact distances give the exact position', () => {
  const truck = { x: 17.5, y: 11.25 };
  const distances = ANCHORS.map(({ x, y }) => Math.hypot(x - truck.x, y - truck.y));
  const position = trilaterate(ANCHORS, distances);

  isClose(position.x, truck.x);
  isClose(position.y, truck.y);
});

test('anchors on one line give no position', () => {
  const line = [
    { x: 0, y: 0 },
    { x: 10, y: 10 },
    { x: 20, y: 20 },
  ];

  assert.equal(trilaterate(line, [5, 5, 5]), null);
});

test('a wrong calibration puts the truck in the wrong place', () => {
  const hall = { oneMetre: -59, fading: 2.9 };
  const openAir = { oneMetre: -59, fading: 2 };
  const truck = { x: 12, y: 9 };

  const signals = ANCHORS.map(({ x, y }) =>
    getSignalAt(Math.hypot(x - truck.x, y - truck.y), hall),
  );

  const errorWith = (channel) => {
    const distances = signals.map((signal) => getDistanceFrom(signal, channel));
    const position = trilaterate(ANCHORS, distances);

    return Math.hypot(position.x - truck.x, position.y - truck.y);
  };

  isClose(errorWith(hall), 0);
  assert.ok(errorWith(openAir) > 10);
});
