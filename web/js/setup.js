// Shared helpers and the empty 3D scene that everything else is added to.

const byId = (id) => document.getElementById(id);

// Visitors who ask their system for less motion get much shorter animations.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// One 3D unit is two metres in the hall.
const METRES_PER_UNIT = 2;

const PAINT = {
  white: 0xf4f6f8,
  silver: 0xc3cad3,
  wall: 0x9aa3b0,
  wallTop: 0xd5dae1,
  floor: 0x6d7683,
  road: 0x59616d,
  steel: 0x7f8996,
  dark: 0x2a313c,
  black: 0x1a1f27,
  yellow: 0xf5b52e,
  red: 0xd64541,
  green: 0x2f9e5b,
  container: 0x2456b4,
  containerRib: 0x1d4797,
  ble: 0x2fb4ff,
  rfid: 0xff9a1f,
};

/* ---------- Colours, vectors and canvases ---------- */

const toLinear = (color) => new THREE.Color(color).convertSRGBToLinear();

const toCss = (color) => '#' + new THREE.Color(color).getHexString();

const vector = (x, y, z) => new THREE.Vector3(x, y, z);

const clamp = (value, smallest, largest) => Math.min(largest, Math.max(smallest, value));

function createCanvas(width, height = width) {
  const canvas = document.createElement('canvas');

  canvas.width = width;
  canvas.height = height;

  return canvas;
}

function createTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);

  texture.encoding = THREE.sRGBEncoding;

  return texture;
}

/* ---------- Renderer, lights and floor shadow ---------- */

function createRenderer() {
  if (!window.THREE) {
    byId('loading').textContent =
      'The 3D library did not load. Check your connection and reload.';
    throw new Error('three.js is missing');
  }

  try {
    return new THREE.WebGLRenderer({
      canvas: byId('stage'),
      antialias: true,
      alpha: true,
    });
  } catch (error) {
    byId('loading').textContent =
      'This page needs WebGL, which is turned off in this browser.';
    throw error;
  }
}

const renderer = createRenderer();
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Needed to cut the distance circles off at the edge of the hall.
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);

scene.add(new THREE.HemisphereLight(0xffffff, toLinear(0x8fa3c0), 0.82));

const sun = new THREE.DirectionalLight(0xfff8ec, 0.6);
sun.position.set(9, 18, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;

Object.assign(sun.shadow.camera, {
  left: -17,
  right: 17,
  top: 17,
  bottom: -17,
  near: 1,
  far: 60,
});

scene.add(sun);

// Just under the floor of the hall.
const GROUND_HEIGHT = -0.62;
const GROUND_SHADOW = 0.3;

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.ShadowMaterial({ color: toLinear(0x1d2c44), opacity: GROUND_SHADOW }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = GROUND_HEIGHT;
ground.receiveShadow = true;
scene.add(ground);

/* ---------- Boxes: everything on the page is built from these ---------- */

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const materials = {};

// Boxes with the same colour share one material.
function getMaterial(color, options = {}) {
  const key = color + JSON.stringify(options);

  if (!materials[key]) {
    materials[key] = new THREE.MeshLambertMaterial({
      color: toLinear(color),
      ...options,
    });
  }

  return materials[key];
}

// A material that shines by itself, such as a light or a signal.
function createGlow(color, strength = 0.8) {
  return new THREE.MeshLambertMaterial({
    color: toLinear(color),
    emissive: toLinear(color),
    emissiveIntensity: strength,
  });
}

// `size` is [width, height, depth] and `position` is the centre of the box.
// `paint` is a colour, or a material when the box needs one of its own.
function addBox(parent, size, paint, position = [0, 0, 0], options) {
  const material = typeof paint === 'number' ? getMaterial(paint, options) : paint;
  const box = new THREE.Mesh(boxGeometry, material);

  box.scale.set(...size);
  box.position.set(...position);
  box.castShadow = true;
  box.receiveShadow = true;
  parent.add(box);

  return box;
}

// Black and yellow stripes, from one end to the other along x or z.
function addHazardStripes(parent, start, end, y, thickness, axis = 'x') {
  const length = 0.45;
  const from = axis === 'x' ? start[0] : start[1];
  const to = axis === 'x' ? end[0] : end[1];
  const count = Math.round(Math.abs(to - from) / length);
  const step = (to - from) / count;

  for (let i = 0; i < count; i++) {
    const middle = from + step * (i + 0.5);
    const color = i % 2 ? PAINT.black : PAINT.yellow;

    if (axis === 'x') {
      addBox(parent, [Math.abs(step), thickness, thickness], color, [
        middle,
        y,
        start[1],
      ]);
    } else {
      addBox(parent, [thickness, thickness, Math.abs(step)], color, [
        start[0],
        y,
        middle,
      ]);
    }
  }
}
