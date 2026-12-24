// "Inside the box": the two devices, opened up, with a label for every part.

const boxView = new THREE.Group();
boxView.visible = false;
scene.add(boxView);

/* ---------- Building blocks ---------- */

// A device is a stack of layers. `lift` is how far a layer moves up when it is open.
function createDevice() {
  const device = new THREE.Group();

  device.levels = [];
  device.parts = {};
  device.visible = false;
  boxView.add(device);

  return device;
}

function addLayer(device, y, lift) {
  const layer = new THREE.Group();

  layer.userData = { y, lift };
  device.levels.push(layer);
  device.add(layer);

  return layer;
}

// A part has its own group, so it can hop up when the visitor selects it.
function addPart(device, layer, name) {
  const part = new THREE.Group();

  part.userData.raised = 0;
  device.parts[name] = part;
  layer.add(part);

  return part;
}

function addPins(parent, { x, z, count, gap, y = 0.12, color = 0xe2b64a }) {
  for (let i = 0; i < count; i++) {
    addBox(parent, [0.07, 0.24, 0.07], color, [x + (i - (count - 1) / 2) * gap, y, z]);
  }
}

// A small chip with legs on both sides. `y` is the height of the board it is on.
function addChip(parent, [width, height, depth], [x, z], legs, y = 0) {
  addBox(parent, [width, height, depth], PAINT.black, [x, y + height / 2 + 0.03, z]);

  for (let i = 0; i < legs; i++) {
    const legX = x + (i - (legs - 1) / 2) * (width / legs);

    for (const side of [-1, 1]) {
      addBox(parent, [0.05, 0.05, 0.12], PAINT.silver, [
        legX,
        y + 0.04,
        z + side * (depth / 2 + 0.04),
      ]);
    }
  }
}

// The open tray that holds everything
function buildTray(parent, width, depth, height, color) {
  addBox(parent, [width, 0.14, depth], color, [0, 0.07, 0]);

  for (const side of [-1, 1]) {
    addBox(parent, [width, height, 0.14], color, [
      0,
      height / 2,
      side * (depth / 2 - 0.07),
    ]);
    addBox(parent, [0.14, height, depth - 0.28], color, [
      side * (width / 2 - 0.07),
      height / 2,
      0,
    ]);

    for (const end of [-1, 1]) {
      addBox(parent, [0.34, height - 0.12, 0.34], PAINT.silver, [
        side * (width / 2 - 0.3),
        height / 2 - 0.05,
        end * (depth / 2 - 0.3),
      ]);
    }
  }
}

const BOARD_GREEN = 0x23814a;
const TRACE = 0xb9c24d;

/* ---------- BLE anchor. The board follows the layout drawn in Altium ---------- */

const anchorDevice = createDevice();

function buildAnchorHousing() {
  const bottom = addLayer(anchorDevice, 0, -1.5);
  const tray = addPart(anchorDevice, bottom, 'tray');
  buildTray(tray, 7.3, 3.6, 0.75, PAINT.white);

  const top = addLayer(anchorDevice, 0.75, 2.2);
  const lid = addPart(anchorDevice, top, 'lid');
  addBox(lid, [7.3, 0.6, 3.6], PAINT.white, [0, 0.42, 0]);
  addBox(lid, [7.4, 0.12, 3.7], PAINT.silver, [0, 0.08, 0]);
  addBox(lid, [3, 0.08, 2.4], PAINT.dark, [0.4, 0.75, 0]);

  const light = createGlow(PAINT.ble, 0.8);
  addBox(lid, [0.9, 0.12, 0.9], light, [0.4, 0.8, 0]);

  // Waves next to the light
  for (const [x, depth] of [
    [1.15, 1],
    [1.5, 1.7],
  ]) {
    addBox(lid, [0.12, 0.1, depth], light, [x, 0.8, 0]);
    addBox(lid, [0.12, 0.1, depth], light, [0.8 - x, 0.8, 0]);
  }
}

function buildAnchorBoard() {
  const layer = addLayer(anchorDevice, 0.28, 0);
  const part = (name) => addPart(anchorDevice, layer, name);

  // The board itself
  const board = part('board');
  addBox(board, [6.4, 0.1, 2.77], BOARD_GREEN, [0, -0.05, 0]);

  // Some copper tracks
  const tracks = [
    [2.6, 1.05, 1.1, 'x'],
    [2.6, -1.02, 1.1, 'x'],
    [0.75, 1.12, 1.6, 'x'],
    [1.62, 0.1, 1.5, 'z'],
    [1.52, 0.1, 1.9, 'z'],
    [2.55, 0.55, 0.9, 'x'],
    [2.7, -0.2, 0.7, 'x'],
  ];

  for (const [x, z, length, axis] of tracks) {
    const size = axis === 'x' ? [length, 0.015, 0.035] : [0.035, 0.015, length];
    addBox(board, size, TRACE, [x, 0.008, z]);
  }

  // ESP32 module on its own small board
  const esp32 = part('esp32');
  addBox(esp32, [3.4, 0.1, 1.74], PAINT.dark, [-1.45, 0.28, 0]);
  addPins(esp32, { x: -1.62, z: -0.82, count: 17, gap: 0.18, y: 0.18 });
  addPins(esp32, { x: -1.62, z: 0.82, count: 17, gap: 0.18, y: 0.18 });
  addBox(esp32, [1.16, 0.16, 1.02], PAINT.silver, [-0.76, 0.41, 0]);
  addBox(esp32, [0.38, 0.05, 1.12], PAINT.black, [0.02, 0.35, 0]);

  for (let i = 0; i < 4; i++) {
    addBox(esp32, [0.05, 0.02, 0.8], TRACE, [-0.1 + i * 0.085, 0.385, 0]);
  }

  addBox(esp32, [0.44, 0.2, 0.5], PAINT.silver, [-3.06, 0.42, 0]);
  addBox(esp32, [0.24, 0.1, 0.22], 0x9fb4d8, [-2.95, 0.38, -0.5]);
  addBox(esp32, [0.24, 0.1, 0.22], 0x9fb4d8, [-2.95, 0.38, 0.5]);
  addChip(esp32, [0.34, 0.09, 0.3], [-2.1, 0.1], 4, 0.3);

  // Two rows of pins that bring out every pin of the ESP32
  const headers = part('headers');
  for (const z of [-1.18, 1.27]) {
    addBox(headers, [3.36, 0.24, 0.17], PAINT.black, [-1.5, 0.12, z]);
    addPins(headers, { x: -1.5, z, count: 19, gap: 0.172, y: 0.32 });
  }

  // Battery holder
  const battery = part('battery');
  addBox(battery, [1.3, 0.16, 1.2], PAINT.white, [1.04, 0.08, 0.02]);
  addBox(battery, [0.95, 0.16, 1.7], PAINT.white, [1.04, 0.08, 0.02]);
  addBox(battery, [1.02, 0.12, 0.72], PAINT.silver, [1.04, 0.22, 0]);
  addBox(battery, [0.72, 0.12, 1.02], PAINT.silver, [1.04, 0.22, 0]);
  addBox(battery, [0.24, 0.05, 0.07], PAINT.steel, [1.04, 0.3, 0]);
  addBox(battery, [0.07, 0.05, 0.24], PAINT.steel, [1.04, 0.3, 0]);

  // Charger with its capacitors and resistor
  const charger = part('charger');
  addChip(charger, [0.36, 0.14, 0.3], [2.1, -0.99], 4);
  addBox(charger, [0.16, 0.14, 0.28], 0x9b8b6f, [1.72, 0.07, -1.05]);
  addBox(charger, [0.16, 0.14, 0.28], 0x9b8b6f, [2.52, 0.07, -0.87]);
  addBox(charger, [0.12, 0.07, 0.2], PAINT.black, [2.52, 0.04, -1.2]);

  // Status lights with their resistors
  const lights = part('lights');
  for (const [i, x] of [1.86, 2.06, 2.26].entries()) {
    addBox(lights, [0.1, 0.07, 0.2], PAINT.black, [x, 0.04, -0.46 + (i % 2) * 0.02]);
  }
  addBox(lights, [0.12, 0.1, 0.18], createGlow(PAINT.red, 0.9), [1.93, 0.05, -0.02]);
  addBox(lights, [0.12, 0.1, 0.18], createGlow(0x51e08a, 0.8), [2.26, 0.05, -0.02]);

  // USB socket
  const usb = part('usb');
  addBox(usb, [0.44, 0.22, 0.56], PAINT.silver, [3.02, 0.11, -0.3]);
  addBox(usb, [0.04, 0.12, 0.4], PAINT.black, [3.245, 0.11, -0.3]);

  // Protection: the small chip watches, the large one switches
  const protection = part('protection');
  addChip(protection, [0.2, 0.12, 0.36], [1.92, 0.64], 2);
  addChip(protection, [0.22, 0.1, 0.18], [2.1, 1.05], 3);
  addBox(protection, [0.18, 0.14, 0.26], 0x9b8b6f, [2.43, 0.07, 0.83]);
  addBox(protection, [0.1, 0.07, 0.18], PAINT.black, [2.4, 0.04, 0.5]);
  addBox(protection, [0.1, 0.07, 0.18], PAINT.black, [2.4, 0.04, 1.2]);

  // Output
  const output = part('output');
  addBox(output, [0.2, 0.24, 0.42], PAINT.black, [3.06, 0.12, 0.65]);
  addBox(output, [0.34, 0.06, 0.06], 0xe2b64a, [3.28, 0.14, 0.55]);
  addBox(output, [0.34, 0.06, 0.06], 0xe2b64a, [3.28, 0.14, 0.75]);
}

buildAnchorHousing();
buildAnchorBoard();

/* ---------- RFID reader ---------- */

const readerDevice = createDevice();

const READER_WIDTH = 7.4;

// The converter, the wires and the ESP8266 sit in the left part of the box.
const BOARDS_X = -0.95;

function buildReaderBox() {
  const bottom = addLayer(readerDevice, 0, -1.7);
  const tray = addPart(readerDevice, bottom, 'housing');
  buildTray(tray, READER_WIDTH, 3.8, 0.8, PAINT.steel);

  const boards = addLayer(readerDevice, 0.3, -0.5);
  const part = (name) => addPart(readerDevice, boards, name);

  // RS232 to TTL converter with its nine-pin plug
  const converter = part('converter');
  converter.position.x = BOARDS_X;
  addBox(converter, [1.5, 0.1, 1.5], 0x2360b8, [-1.45, 0, 0]);
  addChip(converter, [0.5, 0.14, 0.34], [-1.45, 0.05], 5);
  addBox(converter, [1.1, 0.42, 0.5], PAINT.silver, [-1.45, 0.25, -0.82]);
  addBox(converter, [0.86, 0.26, 0.12], PAINT.dark, [-1.45, 0.25, -1.08]);
  addPins(converter, { x: -1.45, z: 0.62, count: 4, gap: 0.2, y: 0.17 });

  for (const x of [-1.95, -0.95]) {
    addBox(converter, [0.12, 0.08, 0.2], 0xb9a77c, [x, 0.08, 0.05]);
  }

  // ESP8266 board
  const esp8266 = part('esp8266');
  esp8266.position.x = BOARDS_X;
  addBox(esp8266, [1.4, 0.1, 2.6], PAINT.dark, [1.35, 0, 0]);
  addBox(esp8266, [0.84, 0.16, 0.95], PAINT.silver, [1.35, 0.13, -0.55]);
  addBox(esp8266, [0.9, 0.04, 0.34], PAINT.black, [1.35, 0.07, -1.18]);
  addBox(esp8266, [0.62, 0.02, 0.05], TRACE, [1.35, 0.1, -1.12]);
  addBox(esp8266, [0.62, 0.02, 0.05], TRACE, [1.35, 0.1, -1.24]);
  addChip(esp8266, [0.5, 0.1, 0.24], [1.35, 0.4], 5);
  addBox(esp8266, [0.42, 0.18, 0.3], PAINT.silver, [1.35, 0.14, 1.22]);

  for (let i = 0; i < 13; i++) {
    for (const side of [-1, 1]) {
      addBox(esp8266, [0.07, 0.2, 0.07], 0xe2b64a, [
        1.35 + side * 0.6,
        0.08,
        -1.05 + i * 0.18,
      ]);
    }
  }

  // Power, ground, and one wire for each direction of the data
  const wires = part('wires');
  wires.position.x = BOARDS_X;
  [0xf08c1a, 0x15181d, 0x2f9e44, 0x2f6fd0].forEach((color, i) => {
    const startX = -1.75 + i * 0.2;
    const z = 0.9 + i * 0.16;
    const endZ = 0.75 - i * 0.36;

    addBox(wires, [0.06, 0.06, z - 0.6], color, [startX, 0.2, (z + 0.6) / 2]);
    addBox(wires, [0.15 - startX + i * 0.12, 0.06, 0.06], color, [
      (startX + 0.15 + i * 0.12) / 2,
      0.2,
      z,
    ]);
    addBox(wires, [0.06, 0.06, z - endZ], color, [0.15 + i * 0.12, 0.2, (z + endZ) / 2]);
    addBox(wires, [0.6 - i * 0.12, 0.06, 0.06], color, [0.45 + i * 0.06, 0.2, endZ]);
  });

  // Step-down converter: a coil, a chip, two capacitors and a screw to set the voltage
  const power = part('power');
  addBox(power, [1.15, 0.1, 2.35], 0x2360b8, [2.45, 0, 0.2]);
  addBox(power, [0.62, 0.34, 0.62], PAINT.dark, [2.45, 0.22, 0.3]);
  addBox(power, [0.34, 0.06, 0.34], 0xb8743a, [2.45, 0.42, 0.3]);
  addBox(power, [0.4, 0.16, 0.4], PAINT.black, [2.45, 0.13, -0.32]);
  addBox(power, [0.4, 0.42, 0.4], PAINT.silver, [2.45, 0.26, 1.05]);
  addBox(power, [0.4, 0.42, 0.4], PAINT.silver, [2.45, 0.26, -0.75]);
  addBox(power, [0.2, 0.26, 0.24], 0x3f7fdd, [2.02, 0.18, -0.3]);

  // Screw terminals for the 9 V, and the wires to both boards
  addBox(power, [1.3, 0.34, 0.4], PAINT.green, [2.45, 0.12, -1.35]);

  for (let i = 0; i < 4; i++) {
    addBox(power, [0.17, 0.04, 0.17], PAINT.silver, [1.97 + i * 0.32, 0.31, -1.35]);
  }

  for (const [color, x, z] of [
    [0xe03131, 1.98, 1.24],
    [0x15181d, 1.98, 1.02],
  ]) {
    addBox(power, [0.86, 0.06, 0.06], color, [x - 0.43, 0.24, z]);
  }

  const cover = addLayer(readerDevice, 0.8, 0.75);
  const lid = addPart(readerDevice, cover, 'lid');
  addBox(lid, [READER_WIDTH, 0.16, 3.8], PAINT.steel, [0, 0.08, 0]);
  addBox(lid, [1.4, 0.06, 0.5], PAINT.yellow, [2.6, 0.18, 1.3]);
}

function buildReaderAntenna() {
  const layer = addLayer(readerDevice, 1, 2.5);
  const antenna = addPart(readerDevice, layer, 'antenna');

  addBox(antenna, [3.9, 0.34, 3.9], PAINT.white, [0, 0.17, 0]);
  addBox(antenna, [3.4, 0.08, 3.4], PAINT.silver, [0, 0.38, 0]);

  const light = createGlow(PAINT.rfid, 0.5);

  for (const [size, thickness] of [
    [2.4, 0.16],
    [1.3, 0.16],
  ]) {
    for (const side of [-1, 1]) {
      addBox(antenna, [size, 0.06, thickness], light, [0, 0.44, (side * size) / 2]);
      addBox(antenna, [thickness, 0.06, size], light, [(side * size) / 2, 0.44, 0]);
    }
  }
}

// The cable gets longer when the box opens. See updateCable.
const readerCable = addBox(readerDevice, [0.2, 1, 0.2], PAINT.dark);
const cablePlug = addBox(readerDevice, [0.95, 0.34, 0.5], PAINT.black);

buildReaderBox();
buildReaderAntenna();

/* ---------- Texts ---------- */

// `point` is where the line of the label ends, measured inside the layer.
const DEVICES = {
  anchor: {
    model: anchorDevice,
    parts: [
      {
        name: 'esp32',
        point: [-0.8, 0.5, 0],
        side: 'left',
        title: 'ESP32',
        text: 'Listens to the BLE tag, measures the strength of the signal (RSSI) and sends the result over Wi-Fi.',
      },
      {
        name: 'lid',
        point: [-2.6, 0.7, 0.6],
        side: 'left',
        title: 'Housing',
        text: 'A closed box protects the electronics. The board is from the project, the housing is an idea made for this page.',
      },
      {
        name: 'headers',
        point: [-2.6, 0.4, 1.27],
        side: 'left',
        title: 'Pin headers',
        text: 'Two rows bring out the pins of the ESP32, for programming, testing and extra sensors.',
      },
      {
        name: 'board',
        point: [0.3, 0, 1.1],
        side: 'left',
        title: 'Circuit board',
        text: 'The IPS-BLE board, designed in Altium Designer. It puts all of these parts on one small card.',
      },
      {
        name: 'charger',
        point: [2.1, 0.17, -1],
        side: 'right',
        title: 'Charger (TP4056)',
        text: 'Charges the battery from USB. A resistor sets the charging current.',
      },
      {
        name: 'usb',
        point: [3.1, 0.2, -0.3],
        side: 'right',
        title: 'USB socket',
        text: 'Micro USB, only for charging the battery.',
      },
      {
        name: 'lights',
        point: [2.26, 0.1, -0.02],
        side: 'right',
        title: 'Status lights',
        text: 'One light is on while the battery is charging, the other one when it is full.',
      },
      {
        name: 'battery',
        point: [1.3, 0.28, 0.2],
        side: 'right',
        title: 'Battery holder',
        text: 'A rechargeable battery means an anchor can hang anywhere, without a power cable.',
      },
      {
        name: 'protection',
        point: [2.1, 0.14, 0.9],
        side: 'right',
        title: 'Battery protection',
        text: 'The DW01A watches the battery. If it gets too full, too empty or gives too much current, the 8205A switches it off.',
      },
      {
        name: 'output',
        point: [3.1, 0.2, 0.7],
        side: 'right',
        title: 'Power output',
        text: 'Two pins with the protected power of the battery.',
      },
    ],
  },

  reader: {
    model: readerDevice,
    parts: [
      {
        name: 'antenna',
        point: [-1.5, 0.42, 0.9],
        side: 'left',
        title: 'UHF RFID reader',
        text: 'A long-range reader with its antenna in one flat case. It gives the tag energy and hears its answer.',
      },
      {
        name: 'converter',
        point: [-1.9, 0.1, 0.4],
        side: 'left',
        title: 'RS232 to TTL converter',
        text: 'Changes the high voltages of the reader into the low level that the ESP8266 can read.',
      },
      {
        name: 'wires',
        point: [-0.6, 0.23, 1.06],
        side: 'left',
        title: 'Four wires',
        text: '3.3 V, ground, and one wire for each direction of the data (TX and RX).',
      },
      {
        name: 'lid',
        point: [2.9, 0.16, -0.8],
        side: 'right',
        title: 'Cover',
        text: 'These are ready-made modules for a fixed place, so no own board was needed. The box is an idea made for this page.',
      },
      {
        name: 'esp8266',
        point: [1.5, 0.22, -0.5],
        side: 'right',
        title: 'ESP8266',
        text: 'Receives the ID of the tag and sends it over Wi-Fi to the local server.',
      },
      {
        name: 'power',
        point: [2.45, 0.44, 0.3],
        side: 'right',
        title: 'Step-down converter',
        text: 'The reader runs on 9 V. This LM2596 module turns it into 5 V for the ESP8266 board. "The circuits" shows all the wires.',
      },
      {
        name: 'housing',
        point: [3.4, 0.6, 1.4],
        side: 'right',
        title: 'Control box',
        text: 'Hangs on the post under the reader and keeps dust and water out.',
      },
    ],
  },
};

let deviceName = 'anchor';
let selectedPart = 0;
let boxIsOpen = true;

// 0 is closed and 1 is open.
let openness = 0;

const getDevice = () => DEVICES[deviceName];

/* ---------- Labels ---------- */

const LABEL_COLOR = '#f4f8fd';
const SELECTED_COLOR = '#ffd15c';

// Small screens have no room for names, so the labels become numbers.
const useNumbers = () => pageWidth <= 860 || pageHeight <= 620;

function drawPartLabels() {
  const numbered = useNumbers();
  const { parts } = getDevice();

  byId('part-labels').innerHTML = parts
    .map(({ title }, i) => {
      const classes = ['part-label'];

      if (numbered) classes.push('numbered');
      if (i === selectedPart) classes.push('current');

      return `
        <button class="${classes.join(' ')}" data-part="${i}" aria-label="${title}">
          ${numbered ? i + 1 : title}
        </button>`;
    })
    .join('');

  const { title, text } = parts[selectedPart];
  byId('part-title').textContent = title;
  byId('part-text').textContent = text;
  byId('board-picture').hidden = deviceName !== 'anchor';
}

function getPartPositions() {
  const { model, parts } = getDevice();

  return parts.map(({ name, point }) =>
    toPagePosition(model.parts[name].localToWorld(vector(...point))),
  );
}

function placePartLabels() {
  const labels = byId('part-labels').children;
  const lines = byId('leader-lines');
  const points = getPartPositions();

  if (!useNumbers()) {
    lines.innerHTML = placeNames(points, 'left') + placeNames(points, 'right');
    return;
  }

  const places = spreadOut(points, 35);

  places.forEach(({ x, y }, i) => {
    labels[i].style.left = x + 'px';
    labels[i].style.top = y + 'px';
  });

  lines.innerHTML = points
    .map((point, i) => drawLine(places[i], point, i === selectedPart))
    .join('');
}

// Moves points that are too close to each other apart, so every number can be tapped.
function spreadOut(points, gap) {
  const places = points.map((point) => ({ ...point }));

  for (let round = 0; round < 40; round++) {
    for (let i = 0; i < places.length; i++) {
      for (let j = i + 1; j < places.length; j++) {
        const x = places[j].x - places[i].x;
        const y = places[j].y - places[i].y;
        const distance = Math.hypot(x, y) || 1;
        const push = (gap - distance) / 2;

        if (push > 0) {
          places[i].x -= (x / distance) * push;
          places[i].y -= (y / distance) * push;
          places[j].x += (x / distance) * push;
          places[j].y += (y / distance) * push;
        }
      }
    }
  }

  return places;
}

// Spreads the names along one side of the page. Returns the lines to their parts.
function placeNames(points, side) {
  const { parts } = getDevice();
  const labels = byId('part-labels').children;
  const isRight = side === 'right';
  const margin = 24;
  const top = 180;
  const bottom = pageHeight - 250;

  // Sorted by height, so the lines do not cross.
  const indexes = parts
    .map((part, i) => i)
    .filter((i) => parts[i].side === side)
    .sort((a, b) => points[a].y - points[b].y);

  const gap = (bottom - top) / Math.max(1, indexes.length - 1);

  return indexes
    .map((index, position) => {
      const label = labels[index];
      const y = top + position * gap;

      label.style.top = y - 16 + 'px';
      label.style.left = isRight ? 'auto' : margin + 'px';
      label.style.right = isRight ? margin + 'px' : 'auto';

      const labelEdge = margin + 8 + label.offsetWidth;
      const startX = isRight ? pageWidth - labelEdge : labelEdge;
      const bendX = isRight ? startX - 18 : startX + 18;

      return drawLine({ x: startX, y }, points[index], index === selectedPart, bendX);
    })
    .join('');
}

// A line from a label to its part. It first runs straight, up to `bendX`.
function drawLine(from, point, isSelected, bendX = from.x) {
  const color = isSelected ? SELECTED_COLOR : LABEL_COLOR;
  const width = isSelected ? 2.6 : 1.3;

  return `
    <path d="M${from.x} ${from.y}H${bendX}L${point.x} ${point.y}"
          fill="none" stroke="${color}" stroke-width="${width}"/>
    <circle cx="${point.x}" cy="${point.y}" r="4" fill="${color}"/>`;
}

byId('part-labels').addEventListener('click', (event) => {
  const button = event.target.closest('button');

  if (!button) return;

  selectedPart = Number(button.dataset.part);
  drawPartLabels();

  // The labels were drawn again, so give the keyboard focus back.
  byId('part-labels').children[selectedPart].focus();
});

/* ---------- Opening, closing and changing the device ---------- */

function updateBoxButtons() {
  byId('tab-anchor').setAttribute('aria-selected', deviceName === 'anchor');
  byId('tab-reader').setAttribute('aria-selected', deviceName === 'reader');
  byId('open-button').textContent = boxIsOpen ? 'Close it' : 'Open it';
}

function showDevice(name) {
  deviceName = name;
  selectedPart = 0;
  boxIsOpen = true;
  openness = 0;

  for (const key in DEVICES) {
    DEVICES[key].model.visible = key === name;
  }

  updateBoxButtons();
  drawPartLabels();
  aimCamera();
}

byId('tab-anchor').addEventListener('click', () => showDevice('anchor'));
byId('tab-reader').addEventListener('click', () => showDevice('reader'));

byId('open-button').addEventListener('click', () => {
  boxIsOpen = !boxIsOpen;
  updateBoxButtons();
});

/* ---------- Every frame ---------- */

function updateCable() {
  const [, boards, , antenna] = readerDevice.levels;
  const plugY = boards.position.y + 0.25;
  const top = antenna.position.y + 0.1;
  const x = BOARDS_X - 1.45;
  const z = -1.35;

  cablePlug.position.set(x, plugY, z);
  readerCable.position.set(x, (plugY + top) / 2, z - 0.05);
  readerCable.scale.y = Math.max(0.1, top - plugY);
}

function updateBox(amount) {
  const target = boxIsOpen ? 1 : 0;
  const { model, parts } = getDevice();

  openness += (target - openness) * amount * 0.7;

  for (const layer of model.levels) {
    layer.position.y = layer.userData.y - 0.6 + layer.userData.lift * openness;
  }

  // Only a closed box stands on the ground.
  ground.position.y = model.levels[0].position.y - 0.02;
  ground.material.opacity = GROUND_SHADOW * (1 - openness);

  // The selected part sits a little higher than the others.
  parts.forEach(({ name }, i) => {
    const part = model.parts[name];
    const raised = i === selectedPart ? 0.22 * openness : 0;

    part.userData.raised += (raised - part.userData.raised) * amount;
    part.position.y = part.userData.raised;
  });

  if (deviceName === 'reader') {
    updateCable();
  }

  // Labels only make sense when the parts are visible.
  const showLabels = openness > 0.6;
  byId('part-labels').hidden = !showLabels;
  byId('leader-lines').style.visibility = showLabels ? 'visible' : 'hidden';

  model.updateMatrixWorld();
}

function openBox() {
  showDevice(deviceName);
}
