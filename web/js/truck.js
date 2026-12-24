// The truck: how it looks, how it drives and where it is allowed to go.

const CONTAINER_LENGTH = 3;

// The trailer turns around this point behind the cab.
const HITCH_DISTANCE = 0.35;

// From the hitch to the middle of the container.
const TRAILER_REACH = 1.75;

const cab = new THREE.Group();
const trailer = new THREE.Group();
hall.add(cab, trailer);

// Lights up while a signal is sent.
const bleTagLight = createGlow(PAINT.ble, 0.9);
const rfidTagLight = createGlow(PAINT.rfid, 0.25);

function buildWheels(parent, positions) {
  for (const z of positions) {
    for (const side of [-1, 1]) {
      addBox(parent, [0.22, 0.44, 0.44], PAINT.black, [side * 0.52, 0.24, z]);
      addBox(parent, [0.04, 0.2, 0.2], PAINT.silver, [side * 0.645, 0.24, z]);
    }
  }
}

// The cab looks towards -z.
function buildCab() {
  const front = -0.95;

  // Chassis
  addBox(cab, [0.9, 0.16, 1.9], PAINT.dark, [0, 0.34, -0.1]);
  buildWheels(cab, [-0.62, 0.42]);

  // Body, with a wind deflector on the roof
  addBox(cab, [1.22, 1.1, 0.95], PAINT.white, [0, 0.98, -0.5]);
  addBox(cab, [1.1, 0.26, 0.7], PAINT.white, [0, 1.64, -0.38]);
  addBox(cab, [0.5, 0.04, 0.24], PAINT.dark, [0, 1.79, -0.42]);

  // Windows
  addBox(cab, [1.06, 0.42, 0.04], PAINT.black, [0, 1.26, front - 0.04]);
  addBox(cab, [1.26, 0.36, 0.42], PAINT.black, [0, 1.24, -0.62]);

  // Grille, bumper and lights
  addBox(cab, [0.8, 0.24, 0.04], PAINT.dark, [0, 0.8, front - 0.04]);
  addBox(cab, [1.24, 0.2, 0.12], PAINT.silver, [0, 0.44, front - 0.02]);

  for (const side of [-1, 1]) {
    addBox(cab, [0.2, 0.12, 0.05], createGlow(0xfff2c0, 0.6), [
      side * 0.46,
      0.6,
      front - 0.05,
    ]);
    addBox(cab, [0.08, 0.3, 0.12], PAINT.dark, [side * 0.7, 1.2, front + 0.1]);
    addBox(cab, [0.2, 0.26, 0.5], PAINT.silver, [side * 0.5, 0.42, -0.1]);
  }
}

// The origin of the trailer is the hitch. Its container lies behind it, towards +z.
function buildTrailer() {
  const container = buildContainer(CONTAINER_LENGTH, PAINT.container, PAINT.containerRib);
  container.position.set(0, 0.52, TRAILER_REACH);
  trailer.add(container);

  addBox(trailer, [0.8, 0.14, 3.3], PAINT.dark, [0, 0.45, TRAILER_REACH]);
  buildWheels(trailer, [2.2, 2.75]);

  // Back lights
  addBox(trailer, [1.1, 0.12, 0.08], PAINT.dark, [0, 0.42, 3.36]);

  for (const side of [-1, 1]) {
    addBox(trailer, [0.2, 0.1, 0.05], createGlow(PAINT.red, 0.6), [
      side * 0.42,
      0.42,
      3.42,
    ]);
  }
}

// The two tags sit next to each other on the roof of the container.
const TAG_HEIGHT = 1.98;

function buildTags() {
  addBox(trailer, [0.42, 0.14, 0.42], PAINT.white, [0, TAG_HEIGHT, TRAILER_REACH - 0.45]);
  addBox(trailer, [0.2, 0.05, 0.2], bleTagLight, [
    0,
    TAG_HEIGHT + 0.08,
    TRAILER_REACH - 0.45,
  ]);

  addBox(trailer, [0.62, 0.05, 0.4], PAINT.white, [
    0,
    TAG_HEIGHT - 0.04,
    TRAILER_REACH + 0.45,
  ]);
  addBox(trailer, [0.5, 0.03, 0.06], rfidTagLight, [0, TAG_HEIGHT, TRAILER_REACH + 0.34]);
  addBox(trailer, [0.5, 0.03, 0.06], rfidTagLight, [0, TAG_HEIGHT, TRAILER_REACH + 0.56]);
  addBox(trailer, [0.12, 0.04, 0.12], rfidTagLight, [
    0,
    TAG_HEIGHT,
    TRAILER_REACH + 0.45,
  ]);
}

buildCab();
buildTrailer();
buildTags();

/* ---------- Where it is ---------- */

const truck = {
  x: ROAD_X,
  z: 4,
  heading: 0, // 0 looks at the door, and it grows when turning left
  trailerHeading: 0,
  speed: 0,
  route: [], // points it still has to drive to
};

// The middle of the container. This is the position both systems look for.
const getContainerPosition = () => trailer.localToWorld(vector(0, 0, TRAILER_REACH));

const getBleTagPosition = () =>
  trailer.localToWorld(vector(0, TAG_HEIGHT, TRAILER_REACH - 0.45));

const getRfidTagPosition = () =>
  trailer.localToWorld(vector(0, TAG_HEIGHT, TRAILER_REACH + 0.45));

const getForward = (heading) => ({ x: -Math.sin(heading), z: -Math.cos(heading) });

let bounce = 0;

function placeTruck() {
  const forward = getForward(truck.heading);
  const hitchX = truck.x - forward.x * HITCH_DISTANCE;
  const hitchZ = truck.z - forward.z * HITCH_DISTANCE;

  // A little hop while driving
  const hop = Math.abs(Math.sin(bounce * 5)) * 0.05 * Math.min(1, truck.speed / 2);

  cab.position.set(truck.x, hop, truck.z);
  cab.rotation.y = truck.heading;
  trailer.position.set(hitchX, hop * 0.6, hitchZ);
  trailer.rotation.y = truck.trailerHeading;
  trailer.updateMatrixWorld();
}

// Puts the truck somewhere at once, with the trailer straight behind it.
function parkTruck(x, z, heading = 0) {
  Object.assign(truck, {
    x,
    z,
    heading,
    trailerHeading: heading,
    speed: 0,
    route: [],
  });
  placeTruck();
}

/* ---------- Driving ---------- */

const TOP_SPEED = 2.8;
const TURN_SPEED = 2.4;

// The truck may drive in the open part of the hall and on the road to the door.
const OPEN_AREA = { left: -3, right: 6.6, back: -1, front: 5.6 };
const DOOR_LANE = { left: -2.6, right: -1.4, back: -6.2, front: -1 };

function clampToHall({ x, z }) {
  const isBehindOpenArea = z < OPEN_AREA.back;
  const isNearLane = Math.abs(x - ROAD_X) < 2.2;
  const area = isBehindOpenArea && isNearLane ? DOOR_LANE : OPEN_AREA;

  return {
    x: clamp(x, area.left, area.right),
    z: clamp(z, area.back, area.front),
  };
}

// Drives to a point, by way of the start of the door lane when that is needed.
function driveTo(point) {
  const target = clampToHall(point);
  const laneStart = { x: ROAD_X, z: OPEN_AREA.back };

  const targetInLane = target.z < OPEN_AREA.back;
  const truckInLane = truck.z < OPEN_AREA.back;

  truck.route = targetInLane === truckInLane ? [target] : [laneStart, target];
}

// The smallest turn from one heading to another.
function getTurn(from, to) {
  const turn = (to - from) % (2 * Math.PI);

  if (turn > Math.PI) return turn - 2 * Math.PI;
  if (turn < -Math.PI) return turn + 2 * Math.PI;

  return turn;
}

/* ---------- Keeping the trailer clear of things ---------- */

// Everything the trailer could swing into: [x, z, half width, half depth]
function getObstacles() {
  const posts = [...READERS, ...ANCHORS.filter(({ onPost }) => onPost)];
  const office = [
    [4.9, -5.8, 0.2, 1.7],
    [6.1, -4.3, 1.4, 0.2],
  ];

  return [
    ...office,
    ...posts.map(({ x, z }) => [x, z, 0.4, 0.4]),
    ...(hallIsFull ? STACKS : []).map(({ x, z }) => [
      x,
      z,
      STACK_WIDTH / 2 + 0.05,
      STACK_LENGTH / 2 + 0.05,
    ]),
  ];
}

// Points along both sides of the trailer, seen from the hitch
const TRAILER_OUTLINE = [0.8, 1.7, 2.6, 3.45].flatMap((z) => [
  [-0.66, z],
  [0.66, z],
]);

function isTrailerFree(hitch, heading, obstacles) {
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);

  return TRAILER_OUTLINE.every(([sideways, back]) => {
    const x = hitch.x + sideways * cos + back * sin;
    const z = hitch.z - sideways * sin + back * cos;

    const isOnRoad = Math.abs(x - ROAD_X) < ROAD_WIDTH / 2;
    const isInHall = Math.abs(x) < HALL_X - 0.1 && Math.abs(z) < HALL_Z - 0.1;

    if (!isInHall && !isOnRoad) return false;

    return obstacles.every(
      ([centreX, centreZ, halfWidth, halfDepth]) =>
        Math.abs(x - centreX) > halfWidth || Math.abs(z - centreZ) > halfDepth,
    );
  });
}

// Turns the trailer by the smallest angle that keeps it clear.
function steerTrailerClear() {
  const forward = getForward(truck.heading);
  const hitch = {
    x: truck.x - forward.x * HITCH_DISTANCE,
    z: truck.z - forward.z * HITCH_DISTANCE,
  };
  const obstacles = getObstacles();

  for (let turn = 0; turn < 1.6; turn += 0.02) {
    for (const side of [1, -1]) {
      const heading = truck.trailerHeading + turn * side;

      if (isTrailerFree(hitch, heading, obstacles)) {
        truck.trailerHeading = heading;
        return;
      }
    }
  }
}

function driveTruck(seconds) {
  const target = truck.route[0];

  if (!target) {
    truck.speed = Math.max(0, truck.speed - 9 * seconds);
  } else {
    const distanceX = target.x - truck.x;
    const distanceZ = target.z - truck.z;
    const distance = Math.hypot(distanceX, distanceZ);

    if (distance < 0.25) {
      truck.route.shift();
      placeTruck();
      return;
    }

    // Turn towards the target, and slow down in sharp turns.
    const turn = getTurn(truck.heading, Math.atan2(-distanceX, -distanceZ));
    const isLastPoint = truck.route.length === 1;
    const turnFactor = Math.max(0.28, Math.cos(turn));
    const stopFactor = isLastPoint ? Math.min(1, 0.25 + distance / 1.6) : 1;
    const wantedSpeed = TOP_SPEED * turnFactor * stopFactor;
    const steering = Math.min(1, truck.speed + 0.4);

    truck.heading += clamp(
      turn,
      -TURN_SPEED * steering * seconds,
      TURN_SPEED * steering * seconds,
    );
    truck.speed += clamp(wantedSpeed - truck.speed, -9 * seconds, 4.5 * seconds);
  }

  const forward = getForward(truck.heading);
  const step = truck.speed * seconds;

  truck.x += forward.x * step;
  truck.z += forward.z * step;
  bounce += step;

  // The trailer follows the hitch.
  const angle = getTurn(truck.trailerHeading, truck.heading);
  const largest = 1.25;

  truck.trailerHeading += (Math.sin(angle) * step) / TRAILER_REACH;

  const left = getTurn(truck.trailerHeading, truck.heading);
  if (Math.abs(left) > largest) {
    truck.trailerHeading = truck.heading - Math.sign(left) * largest;
  }

  if (step > 0) {
    steerTrailerClear();
  }

  placeTruck();
}

/* ---------- Autopilot ---------- */

const ROAD_START = HALL_Z + 3;
const ROAD_END = -HALL_Z - 3;

// Through the hall by way of the dock, then out of the door.
const TOUR = [
  { x: ROAD_X, z: 4.6 },
  { x: 0.4, z: 1.2 },
  { x: 4.2, z: 0.9 },
  { x: 6.6, z: 2.8 },
  { x: 4.6, z: 4.6 },
  { x: 1.2, z: 3 },
  { x: -1.7, z: 0.6 },
  { x: ROAD_X, z: -1.8 },
  { x: ROAD_X, z: ROAD_END },
];

let autopilot = true;
let isLeaving = false;

function startTour() {
  autopilot = true;
  truck.route = TOUR.map((point) => ({ ...point }));
}

function setTruckScale(scale) {
  cab.scale.setScalar(Math.max(0.001, scale));
  trailer.scale.setScalar(Math.max(0.001, scale));
}

// At the end of the road the truck disappears, and a new one comes in at the front.
async function restartTour() {
  isLeaving = true;
  await animate(260, (t) => setTruckScale(1 - t));

  if (autopilot) {
    parkTruck(ROAD_X, ROAD_START);
    startTour();
  }

  await animate(320, (t) => setTruckScale(t));
  isLeaving = false;
}

function updateTruck(seconds) {
  driveTruck(seconds);

  if (autopilot && truck.route.length === 0 && !isLeaving) {
    if (truck.z < ROAD_END + 1) {
      restartTour();
    } else {
      startTour();
    }
  }
}

function stopAutopilot() {
  autopilot = false;
  truck.route = [];

  // Outside the hall nobody can see the truck, so bring it back in.
  if (Math.abs(truck.z) > OPEN_AREA.front + 0.6) {
    parkTruck(ROAD_X, 3.4);
  }
}

parkTruck(ROAD_X, ROAD_START);
