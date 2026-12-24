// Points the 3D camera so the scene always fits in the free part of the page.

// The open view: 'home', 'drive', 'ble', 'rfid', 'box' or 'circuit'.
let mode = 'home';

let pageWidth = 1;
let pageHeight = 1;

const DEGREES = Math.PI / 180;

const isPhone = () => pageWidth <= 560;

// A phone on its side has its panels next to the scene, like a large screen.
const isLow = () => pageHeight <= 480;
const isNarrow = () => pageWidth <= 860 && !isLow();

// Angles in degrees, the point the camera looks at, the width and height that must
// stay visible, and how far the visitor can turn the scene.
const HALL_FRAMING = {
  yaw: 40,
  pitch: 34,
  look: [0, 1.5, 0],
  width: 25.4,
  height: 18,
  turn: [-0.5, 0.65],
};

const FRAMING = {
  home: HALL_FRAMING,
  drive: { ...HALL_FRAMING, yaw: 36, pitch: 38, height: 19 },
  circuit: HALL_FRAMING,
  box: { yaw: 32, pitch: 24, look: [0, 0.1, 0], width: 9.4, height: 8.4, turn: [-9, 9] },
};

// `view` follows `viewTarget` a little on every frame, so moves are smooth.
const view = {
  yaw: 0.7,
  pitch: 0.6,
  scale: 0.03, // 3D units per pixel
  centreX: 0, // where the scene is centred on the page, in pixels
  centreY: 0,
  lookX: 0,
  lookY: 0,
  lookZ: 0,
};

const viewTarget = { ...view };

// Extra rotation from dragging.
let turned = 0;

// The part of the page that no panel or button covers.
function getFreeArea() {
  const area = {
    left: 24,
    right: pageWidth - 24,
    top: 96,
    bottom: pageHeight - 104,
  };

  if (isLow()) {
    area.top = 40;
    area.bottom = pageHeight - 60;
  } else if (isPhone()) {
    area.left = 6;
    area.right = pageWidth - 6;
    area.top = 66;
    area.bottom = pageHeight - 76;
  }

  if (mode === 'drive') {
    const panel = byId('drive-panel').getBoundingClientRect();
    const controls = byId('drive-controls').getBoundingClientRect();

    area.bottom = controls.top - 8;

    if (isNarrow()) {
      area.top = panel.bottom + 6;
    } else {
      area.left = panel.right + 8;
      area.top = isLow() ? 40 : 76;
    }
  }

  if (mode === 'ble' || mode === 'rfid') {
    const panel = byId('walk-panel').getBoundingClientRect();

    if (isNarrow()) {
      area.bottom = panel.top - 4;
    } else {
      area.right = panel.left - 12;
    }
  }

  if (mode === 'box') {
    const card = byId('part-card').getBoundingClientRect();
    const tabs = byId('box-tabs').getBoundingClientRect();

    if (isLow()) {
      area.left = tabs.right + 10;
      area.right = card.left - 10;
      area.top = 40;
    } else {
      area.top = tabs.bottom + 4;
      area.bottom = card.top - 8;
    }

    if (!useNumbers()) {
      area.left = 200;
      area.right = pageWidth - 200;
    }
  }

  return area;
}

function getFraming() {
  if (mode === 'ble' || mode === 'rfid') {
    return { ...HALL_FRAMING, ...getWalkStep().framing };
  }

  return FRAMING[mode];
}

// Works out where the camera should go. With `jump` it goes there at once.
function aimCamera(jump = false) {
  const area = getFreeArea();
  const areaWidth = Math.max(80, area.right - area.left);
  const areaHeight = Math.max(80, area.bottom - area.top);
  const { yaw, pitch, look, width, height } = getFraming();

  Object.assign(viewTarget, {
    yaw: yaw * DEGREES,
    pitch: pitch * DEGREES,
    scale: Math.max(width / areaWidth, height / areaHeight),
    centreX: (area.left + area.right) / 2,
    centreY: (area.top + area.bottom) / 2,
    lookX: look[0],
    lookY: look[1],
    lookZ: look[2],
  });

  if (jump) {
    Object.assign(view, viewTarget);
  }
}

function placeCamera() {
  const yaw = view.yaw + turned;
  const distance = 60;
  const flatDistance = Math.cos(view.pitch) * distance;

  camera.position.set(
    view.lookX + Math.sin(yaw) * flatDistance,
    view.lookY + Math.sin(view.pitch) * distance,
    view.lookZ + Math.cos(yaw) * flatDistance,
  );
  camera.lookAt(view.lookX, view.lookY, view.lookZ);

  camera.left = -view.centreX * view.scale;
  camera.right = (pageWidth - view.centreX) * view.scale;
  camera.top = view.centreY * view.scale;
  camera.bottom = -(pageHeight - view.centreY) * view.scale;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function turnCamera(angle) {
  const [smallest, largest] = getFraming().turn;

  turned = clamp(angle, smallest, largest);
}

// Where a 3D point is on the page, in pixels.
function toPagePosition(point) {
  const projected = point.clone().project(camera);

  return {
    x: ((projected.x + 1) / 2) * pageWidth,
    y: ((1 - projected.y) / 2) * pageHeight,
  };
}

// The point of the floor under the pointer.
const floorPlane = new THREE.Plane(vector(0, 1, 0), 0);
const raycaster = new THREE.Raycaster();

function toFloorPosition(pageX, pageY) {
  const pointer = new THREE.Vector2(
    (pageX / pageWidth) * 2 - 1,
    1 - (pageY / pageHeight) * 2,
  );

  raycaster.setFromCamera(pointer, camera);

  return raycaster.ray.intersectPlane(floorPlane, vector(0, 0, 0));
}
