// The hall: floor, walls, door, road, office and the stacks of containers.

// Everything in the hall is in this group, so "Inside the box" can hide it.
const hall = new THREE.Group();
scene.add(hall);

// The floor goes from -HALL_X to HALL_X and from -HALL_Z (back) to HALL_Z (front).
const HALL_X = 10;
const HALL_Z = 7.5;
const WALL_HEIGHT = 3.6;

// The road crosses the hall from the open front to the door at the back.
const ROAD_X = -2;
const ROAD_WIDTH = 4;

// The server's map uses metres, with (0, 0) in the front left corner of the hall.
function toMapPoint({ x, z }) {
  return {
    x: (x + HALL_X) * METRES_PER_UNIT,
    y: (HALL_Z - z) * METRES_PER_UNIT,
  };
}

function toHallPoint({ x, y }) {
  return vector(x / METRES_PER_UNIT - HALL_X, 0, HALL_Z - y / METRES_PER_UNIT);
}

/* ---------- Floor and road ---------- */

function buildFloor() {
  addBox(hall, [HALL_X * 2, 0.6, HALL_Z * 2], PAINT.floor, [0, -0.3, 0]);

  // Light edge on the two open sides
  addBox(hall, [HALL_X * 2 + 0.24, 0.62, 0.24], PAINT.wall, [0, -0.3, HALL_Z + 0.06]);
  addBox(hall, [0.24, 0.62, HALL_Z * 2 + 0.24], PAINT.wall, [HALL_X + 0.06, -0.3, 0]);

  // The road, which continues a little outside the hall
  addBox(hall, [ROAD_WIDTH, 0.05, HALL_Z * 2 + 7], PAINT.road, [ROAD_X, -0.005, 0]);
  addBox(hall, [ROAD_WIDTH, 0.56, 3.5], PAINT.road, [ROAD_X, -0.32, HALL_Z + 1.75]);
  addBox(hall, [ROAD_WIDTH, 0.56, 3.5], PAINT.road, [ROAD_X, -0.32, -HALL_Z - 1.75]);

  // Yellow lines
  for (const side of [-1, 1]) {
    addBox(hall, [0.12, 0.05, HALL_Z * 2], PAINT.yellow, [
      ROAD_X + (side * ROAD_WIDTH) / 2,
      0.015,
      0,
    ]);
  }

  for (let z = -6.4; z < HALL_Z; z += 1.6) {
    addBox(hall, [0.1, 0.05, 0.8], PAINT.silver, [ROAD_X, 0.005, z]);
  }
}

// The place where containers are loaded and unloaded.
const DOCK = { x: 5.2, z: 2.6, width: 5.4, depth: 4.4 };

function buildDock() {
  const { x, z, width, depth } = DOCK;

  for (const side of [-1, 1]) {
    addBox(hall, [width, 0.04, 0.12], PAINT.yellow, [x, 0.02, z + (side * depth) / 2]);
    addBox(hall, [0.12, 0.04, depth], PAINT.yellow, [x + (side * width) / 2, 0.02, z]);
  }
}

/* ---------- Walls and door ---------- */

const DOOR_HEIGHT = 2.7;

function buildWalls() {
  const y = WALL_HEIGHT / 2;
  const backZ = -HALL_Z - 0.12;
  const doorLeft = ROAD_X - ROAD_WIDTH / 2 - 0.2;
  const doorRight = ROAD_X + ROAD_WIDTH / 2 + 0.2;

  // Left wall
  addBox(hall, [0.24, WALL_HEIGHT, HALL_Z * 2 + 0.24], PAINT.wall, [
    -HALL_X - 0.12,
    y,
    0,
  ]);
  addBox(hall, [0.36, 0.14, HALL_Z * 2 + 0.36], PAINT.wallTop, [
    -HALL_X - 0.12,
    WALL_HEIGHT + 0.07,
    0,
  ]);

  // Back wall, in three pieces around the door
  const leftWidth = doorLeft + HALL_X;
  const rightWidth = HALL_X - doorRight;

  addBox(hall, [leftWidth, WALL_HEIGHT, 0.24], PAINT.wall, [
    -HALL_X + leftWidth / 2,
    y,
    backZ,
  ]);
  addBox(hall, [rightWidth, WALL_HEIGHT, 0.24], PAINT.wall, [
    HALL_X - rightWidth / 2,
    y,
    backZ,
  ]);
  addBox(hall, [doorRight - doorLeft, WALL_HEIGHT - DOOR_HEIGHT, 0.24], PAINT.wall, [
    ROAD_X,
    (WALL_HEIGHT + DOOR_HEIGHT) / 2,
    backZ,
  ]);
  addBox(hall, [HALL_X * 2 + 0.24, 0.14, 0.36], PAINT.wallTop, [
    0,
    WALL_HEIGHT + 0.07,
    backZ,
  ]);

  // Pillars
  for (const z of [-3.2, 5.6]) {
    addBox(hall, [0.2, WALL_HEIGHT, 0.4], PAINT.silver, [-HALL_X + 0.1, y, z]);
  }

  // Door frame with hazard stripes
  for (const x of [doorLeft, doorRight]) {
    addBox(hall, [0.3, DOOR_HEIGHT + 0.2, 0.5], PAINT.dark, [x, DOOR_HEIGHT / 2, backZ]);
  }

  addBox(hall, [ROAD_WIDTH + 0.7, 0.4, 0.5], PAINT.dark, [ROAD_X, DOOR_HEIGHT, backZ]);
  addHazardStripes(
    hall,
    [doorLeft + 0.1, backZ + 0.24],
    [doorRight - 0.1, backZ + 0.24],
    DOOR_HEIGHT,
    0.2,
  );

  // Painted stripes where the truck comes in
  addHazardStripes(hall, [-4.35, 2.6], [-4.35, 5.3], -0.1, 0.24, 'z');
}

/* ---------- Office with the local server ---------- */

const ROUTER_POSITION = vector(4.2, 2.75, -7.25);
const SERVER_POSITION = vector(9.05, 1.35, -6.6);

// The map on this screen is drawn in map.js.
const wallScreenCanvas = createCanvas(640, 480);
const wallScreenTexture = createTexture(wallScreenCanvas);

const serverLight = createGlow(PAINT.ble, 0.4);

function buildOffice() {
  // Low walls
  addBox(hall, [0.2, 1.1, 3.2], PAINT.silver, [4.9, 0.55, -5.8]);
  addBox(hall, [2.6, 1.1, 0.2], PAINT.silver, [6.1, 0.55, -4.3]);
  addBox(hall, [0.3, 0.1, 3.3], PAINT.wallTop, [4.9, 1.14, -5.8]);
  addBox(hall, [2.7, 0.1, 0.3], PAINT.wallTop, [6.1, 1.14, -4.3]);

  // Large screen on the wall
  addBox(hall, [3, 2.3, 0.12], PAINT.black, [6.9, 2.3, -7.36]);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 2.1),
    new THREE.MeshBasicMaterial({ map: wallScreenTexture }),
  );
  screen.position.set(6.9, 2.3, -7.29);
  hall.add(screen);

  // Desk with a laptop and a chair
  addBox(hall, [2.2, 0.1, 0.8], PAINT.white, [6.7, 0.85, -6.3]);

  for (const x of [5.7, 7.7]) {
    addBox(hall, [0.1, 0.8, 0.7], PAINT.silver, [x, 0.4, -6.3]);
  }

  addBox(hall, [0.7, 0.05, 0.45], PAINT.dark, [6.6, 0.93, -6.2]);
  addBox(hall, [0.7, 0.45, 0.05], PAINT.dark, [6.6, 1.15, -6.45]);
  addBox(hall, [0.62, 0.36, 0.02], serverLight, [6.6, 1.16, -6.41]);
  addBox(hall, [0.6, 0.1, 0.6], PAINT.black, [6.7, 0.55, -5.4]);
  addBox(hall, [0.6, 0.6, 0.1], PAINT.black, [6.7, 0.9, -5.1]);
  addBox(hall, [0.12, 0.5, 0.12], PAINT.steel, [6.7, 0.27, -5.4]);

  // Server
  const { x, z } = SERVER_POSITION;
  addBox(hall, [1.1, 1.9, 1], PAINT.black, [x, 0.95, z]);

  for (let i = 0; i < 4; i++) {
    addBox(hall, [0.92, 0.3, 0.05], PAINT.dark, [x, 0.4 + i * 0.4, z + 0.52]);
    addBox(hall, [0.3, 0.07, 0.03], serverLight, [x - 0.24, 0.4 + i * 0.4, z + 0.56]);
    addBox(hall, [0.07, 0.07, 0.03], PAINT.green, [x + 0.3, 0.4 + i * 0.4, z + 0.56]);
  }
}

function buildRouter() {
  const { x, y, z } = ROUTER_POSITION;

  addBox(hall, [0.8, 0.2, 0.35], PAINT.white, [x, y, z]);
  addBox(hall, [0.06, 0.55, 0.06], PAINT.dark, [x - 0.32, y + 0.33, z]);
  addBox(hall, [0.06, 0.55, 0.06], PAINT.dark, [x + 0.32, y + 0.33, z]);

  for (const offset of [-0.18, 0, 0.18]) {
    addBox(hall, [0.07, 0.05, 0.03], serverLight, [x + offset, y, z + 0.18]);
  }

  // Cable along the wall to the server
  addBox(hall, [0.05, 1.85, 0.05], PAINT.dark, [x + 0.45, 1.83, z - 0.12]);
  addBox(hall, [4.4, 0.05, 0.05], PAINT.dark, [x + 2.63, 0.93, z - 0.12]);
}

/* ---------- People ---------- */

function buildWorker(x, z, turn, vest) {
  const worker = new THREE.Group();

  addBox(worker, [0.16, 0.4, 0.18], PAINT.dark, [-0.1, 0.2, 0]);
  addBox(worker, [0.16, 0.4, 0.18], PAINT.dark, [0.1, 0.2, 0]);
  addBox(worker, [0.44, 0.45, 0.28], vest, [0, 0.62, 0]);
  addBox(worker, [0.46, 0.07, 0.3], PAINT.silver, [0, 0.58, 0]);
  addBox(worker, [0.12, 0.4, 0.18], vest, [-0.28, 0.62, 0]);
  addBox(worker, [0.12, 0.4, 0.18], vest, [0.28, 0.62, 0]);
  addBox(worker, [0.32, 0.3, 0.3], 0xd9a47c, [0, 1, 0]);
  addBox(worker, [0.38, 0.12, 0.42], PAINT.yellow, [0, 1.19, 0.03]);

  worker.position.set(x, 0, z);
  worker.rotation.y = turn;
  hall.add(worker);

  return worker;
}

buildFloor();
buildDock();
buildWalls();
buildOffice();
buildRouter();
buildWorker(8.3, -4.4, 0.5, PAINT.rfid);
buildWorker(-9, 5.9, 1.4, 0xb7d334);

/* ---------- Containers ---------- */

// A container with its bottom at y = 0, lying along z.
function buildContainer(length, color, ribColor) {
  const container = new THREE.Group();
  const width = 1.25;
  const height = 1.35;
  const ribs = Math.round(length / 0.32);

  addBox(container, [width, height, length], color, [0, height / 2, 0]);

  // Ribs on the sides and the roof
  for (let i = 0; i < ribs; i++) {
    const z = -length / 2 + (length / ribs) * (i + 0.5);

    addBox(container, [width + 0.07, height - 0.24, 0.12], ribColor, [0, height / 2, z]);
    addBox(container, [width - 0.2, 0.05, 0.12], ribColor, [0, height + 0.01, z]);
  }

  // Strong corners
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      addBox(container, [0.12, height + 0.06, 0.12], ribColor, [
        (x * (width - 0.04)) / 2,
        height / 2,
        (z * (length - 0.06)) / 2,
      ]);
    }
  }

  // Doors at the back
  addBox(container, [width - 0.16, height - 0.16, 0.04], color, [
    0,
    height / 2,
    length / 2 + 0.03,
  ]);

  for (const x of [-0.42, -0.16, 0.16, 0.42]) {
    addBox(container, [0.04, height - 0.24, 0.05], PAINT.silver, [
      x,
      height / 2,
      length / 2 + 0.06,
    ]);
  }

  return container;
}

// Stacks that can fill the hall. None of them stands where the truck can drive.
const STACKS = [
  { x: -8.4, z: -5.4, height: 2, colors: [0xc2503d, 0x3a8a6a] },
  { x: -6.6, z: -5.4, height: 1, colors: [0xd8872d] },
  { x: -8.4, z: -1.2, height: 2, colors: [0x4d6fb0, 0xc2503d] },
  { x: 2.2, z: -4.8, height: 2, colors: [0x3a8a6a, 0xd8872d] },
  { x: 9, z: -1.7, height: 1, colors: [0xc2503d] },
];

const STACK_LENGTH = 3;
const STACK_WIDTH = 1.35;

const darker = (color) => new THREE.Color(color).multiplyScalar(0.82).getHex();

const stacks = STACKS.map(({ x, z, height, colors }) => {
  const stack = new THREE.Group();

  for (let level = 0; level < height; level++) {
    const container = buildContainer(STACK_LENGTH, colors[level], darker(colors[level]));

    container.position.y = level * 1.4;
    stack.add(container);
  }

  stack.position.set(x, 0, z);
  stack.visible = false;
  hall.add(stack);

  return stack;
});

let hallIsFull = false;

// Drops the containers in one after the other, or lifts them out again.
function fillHall(full) {
  if (full === hallIsFull) return;

  hallIsFull = full;

  stacks.forEach(async (stack, i) => {
    await wait(i * 110);

    if (hallIsFull !== full) return;

    stack.visible = true;

    if (full) {
      await animate(620, (t) => (stack.position.y = 9 * (1 - t)), easeBounce);
    } else {
      await animate(420, (t) => (stack.position.y = 9 * t * t), linear);
      stack.visible = hallIsFull;
    }
  });
}

// How many stacks stand between two points of the hall.
function countStacksBetween(from, to) {
  if (!hallIsFull) return 0;

  const steps = 40;
  let count = 0;

  for (const { x, z } of STACKS) {
    for (let i = 0; i <= steps; i++) {
      const pointX = from.x + ((to.x - from.x) * i) / steps;
      const pointZ = from.z + ((to.z - from.z) * i) / steps;

      const insideX = Math.abs(pointX - x) < STACK_WIDTH / 2;
      const insideZ = Math.abs(pointZ - z) < STACK_LENGTH / 2;

      if (insideX && insideZ) {
        count++;
        break;
      }
    }
  }

  return count;
}
