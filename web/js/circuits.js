// The two circuits: which parts they have, where they are and how they are wired.

// One colour for each kind of wire.
const WIRE = {
  plus: '#e03131', // power
  low: '#f08c1a', // 3.3 V
  ground: '#20252c',
  fromReader: '#2f9e44',
  toReader: '#2f6fd0',
};

/* ---------- RFID reader ---------- */

const RFID_BREADBOARD = [420, 150];

const RFID_CIRCUIT = {
  name: 'RFID reader',
  size: [1130, 636],

  // The holes of the breadboard where the first pin of the board goes in
  board: { part: 'esp8266', column: 'b', otherColumn: 'i', row: 10 },
  breadboard: RFID_BREADBOARD,

  parts: {
    adapter: {
      at: [40, 60],
      draw: () => drawAdapter(9, 3),
      pins: { '+': [140, 33], '-': [140, 63] },
      label: ['Power supply', 0, -30],
      title: 'Power supply, 9 V and 3 A',
      text: 'One supply for everything. The reader runs on 9 V directly, the other parts on less.',
    },
    fuse: {
      at: [212, 60],
      draw: drawFuse,
      pins: { in: [0, 0], out: [60, 0] },
      label: ['Fuse 2 A', -10, -20],
      title: 'Fuse, 2 A',
      text: 'The whole circuit takes 1 A at most. If something shorts, the fuse opens before the supply gives its full 3 A.',
    },
    terminals: {
      at: [300, 44],
      draw: drawTerminals,
      pins: {
        '+in': [0, 16],
        '+reader': [68, 8],
        '+board': [16, 48],
        '-in': [108, 48],
        '-reader': [160, 8],
        '-board': [134, 48],
      },
      label: ['Screw terminals', 188, 30],
      title: 'Screw terminals',
      text: 'They split the power. The reader takes too much current for a breadboard, so its wires stay outside of it.',
    },
    stepDown: {
      at: [70, 364],
      draw: drawStepDown,
      pins: { 'IN+': [14, 28], 'IN-': [14, 84], 'OUT+': [202, 28], 'OUT-': [202, 84] },
      label: ['Step-down converter', 8, 140],
      title: 'Step-down converter (LM2596)',
      text: 'Turns 9 V into 5 V for the ESP8266 board. With 9 V the small regulator on that board would get too hot.',
    },
    breadboard: {
      at: RFID_BREADBOARD,
      draw: drawBreadboard,
      pins: {},
      label: ['Breadboard', 0, 469],
      title: 'Breadboard',
      text: 'Connects the parts without soldering. The left rail carries 5 V and ground.',
    },
    capacitor: {
      onBoard: ['+', '-', 5],
      draw: drawCapacitor,
      label: ['470 µF', -92, 6],
      title: 'Capacitor, 470 µF',
      text: 'Wi-Fi takes its current in short bursts. The capacitor keeps the 5 V steady. Its stripe goes to ground.',
    },
    esp8266: {
      draw: drawEsp8266Board,
      title: 'ESP8266 board (NodeMCU)',
      text: 'Reads the ID of the tag on D7 and sends it over Wi-Fi. D7 and D8 keep the USB port free for programming.',
    },
    converter: {
      at: [820, 366],
      draw: drawRs232Converter,
      pins: {
        VCC: [14, 24],
        GND: [14, 54],
        OUT: [14, 84],
        IN: [14, 114],
        5: [212, 32],
        3: [212, 72],
        2: [212, 112],
      },
      label: ['RS232 converter', 10, 168],
      title: 'RS232 converter (MAX3232)',
      text: 'The reader talks with plus and minus 5 V or more. The converter makes 0 and 3.3 V of it. It must run on 3.3 V: on 5 V it could damage the ESP8266.',
    },
    reader: {
      at: [780, 48],
      draw: drawReader,
      pins: {
        '+9V': [30, 210],
        GND: [66, 210],
        'signal GND': [118, 210],
        TXD: [154, 210],
        RXD: [190, 210],
      },
      label: ['UHF RFID reader', 26, -13],
      title: 'UHF RFID reader',
      text: 'Wakes up the tag and reads its ID. Its power is set to 23 dBm, so the signal stays under the legal limit of 2 W.',
    },
  },

  // Red wires run from the supply to the parts, black wires from the parts back to it.
  wires: [
    {
      from: 'adapter.+',
      to: 'fuse.in',
      color: WIRE.plus,
      via: [
        [196, 93],
        [196, 60],
      ],
    },
    { from: 'fuse.out', to: 'terminals.+in', color: WIRE.plus },
    { from: 'terminals.-in', to: 'adapter.-', color: WIRE.ground, via: [[408, 123]] },

    {
      from: 'terminals.+reader',
      to: 'reader.+9V',
      color: WIRE.plus,
      via: [
        [368, 16],
        [748, 16],
        [748, 296],
        [810, 296],
      ],
    },
    {
      from: 'reader.GND',
      to: 'terminals.-reader',
      color: WIRE.ground,
      via: [
        [846, 314],
        [732, 314],
        [732, 32],
        [460, 32],
      ],
    },

    {
      from: 'terminals.+board',
      to: 'stepDown.IN+',
      color: WIRE.plus,
      via: [
        [316, 206],
        [44, 206],
        [44, 392],
      ],
    },
    {
      from: 'stepDown.IN-',
      to: 'terminals.-board',
      color: WIRE.ground,
      via: [
        [26, 448],
        [26, 188],
        [390, 188],
        [390, 146],
        [434, 146],
      ],
    },
    {
      from: 'stepDown.OUT+',
      to: 'hole.+.18',
      color: WIRE.plus,
      via: [
        [330, 392],
        [330, 416],
      ],
    },
    {
      from: 'hole.-.25',
      to: 'stepDown.OUT-',
      color: WIRE.ground,
      via: [
        [330, 514],
        [330, 448],
      ],
    },

    {
      from: 'hole.+.27',
      to: 'hole.a.24',
      color: WIRE.plus,
      via: [
        [470, 542],
        [470, 500],
      ],
    },
    { from: 'hole.a.23', to: 'hole.-.23', color: WIRE.ground },

    {
      from: 'hole.j.15',
      to: 'converter.VCC',
      color: WIRE.low,
      via: [
        [776, 374],
        [776, 390],
      ],
    },
    {
      from: 'converter.GND',
      to: 'hole.j.16',
      color: WIRE.ground,
      via: [
        [760, 420],
        [760, 388],
      ],
    },
    {
      from: 'converter.OUT',
      to: 'hole.j.19',
      color: WIRE.fromReader,
      via: [
        [744, 450],
        [744, 430],
      ],
      isData: true,
    },
    {
      from: 'hole.j.20',
      to: 'converter.IN',
      color: WIRE.toReader,
      via: [
        [728, 444],
        [728, 480],
      ],
      isData: true,
    },

    {
      from: 'reader.signal GND',
      to: 'converter.5',
      color: WIRE.ground,
      via: [
        [898, 346],
        [1060, 346],
        [1060, 398],
      ],
    },
    {
      from: 'reader.TXD',
      to: 'converter.3',
      color: WIRE.fromReader,
      via: [
        [934, 328],
        [1078, 328],
        [1078, 438],
      ],
      isData: true,
    },
    {
      from: 'converter.2',
      to: 'reader.RXD',
      color: WIRE.toReader,
      via: [
        [1096, 478],
        [1096, 310],
        [970, 310],
      ],
      isData: true,
    },
  ],

  // Shown while the simulation runs
  readings: [
    { at: [600, 16], text: '9 V' },
    { at: [372, 416], text: '5 V' },
    { at: [752, 366], text: '3.3 V' },
    { at: [1000, 328], text: '± 5 V or more' },
  ],

  check: () => checkRfidCircuit(),
  note: 'All values are the worst case from the datasheets. The reader is a common long-range model, the CF-RU5112.',
};

/* ---------- BLE anchor ---------- */

const BLE_BREADBOARD = [796, 72];

const BLE_CIRCUIT = {
  name: 'BLE anchor',
  size: [1130, 570],

  board: { part: 'esp32', column: 'b', otherColumn: 'j', row: 7 },
  breadboard: BLE_BREADBOARD,

  parts: {
    usbSupply: {
      at: [40, 66],
      draw: () => drawAdapter(5, 2),
      pins: { '+': [140, 33], '-': [140, 63] },
      label: ['USB charger', 0, -32],
      title: 'USB charger, 5 V',
      text: 'Only needed to charge the battery. The anchor also works while it is plugged in.',
    },
    battery: {
      at: [556, 60],
      draw: drawBattery,
      pins: { '+': [0, 40], '-': [0, 70] },
      label: ['Battery', 0, -14],
      title: 'Battery, Li-Po 3.7 V',
      text: 'Gives 4.2 V when it is full and about 3 V when it is almost empty.',
    },
    charger: {
      at: [290, 50],
      draw: drawCharger,
      pins: {
        'USB+': [-8, 49],
        'USB-': [-8, 79],
        'OUT+': [176, 20],
        'B+': [176, 50],
        'B-': [176, 80],
        'OUT-': [176, 110],
      },
      label: ['Charger and protection', 0, -14],
      title: 'Charger (TP4056) with protection (DW01A)',
      text: 'Charges the battery with 1 A. The protection switches off when the battery is too full, too empty or gives too much current.',
    },
    stepUp: {
      at: [330, 340],
      draw: drawStepUp,
      pins: { 'IN+': [14, 26], 'IN-': [14, 82], 'OUT+': [190, 26], 'OUT-': [190, 82] },
      label: ['Step-up converter', 12, 134],
      title: 'Step-up converter (MT3608)',
      text: 'Lifts the battery voltage to 5 V, because the ESP32 board needs at least 4.5 V. The board drawn in Altium does not have this part yet.',
    },
    breadboard: {
      at: BLE_BREADBOARD,
      draw: drawBreadboard,
      pins: {},
      label: ['Breadboard', 0, 471],
      title: 'Breadboard',
      text: 'Connects the parts without soldering. The left rail carries 5 V and ground.',
    },
    capacitor: {
      onBoard: ['+', '-', 11],
      draw: drawCapacitor,
      label: ['470 µF', -92, 6],
      title: 'Capacitor, 470 µF',
      text: 'Wi-Fi takes its current in short bursts. The capacitor keeps the 5 V steady. Its stripe goes to ground.',
    },
    esp32: {
      draw: drawEsp32Board,
      title: 'ESP32 board (DevKitC)',
      text: 'Listens to the BLE tag, measures the strength of the signal and sends it over Wi-Fi. BLE and Wi-Fi are both inside, so it only needs power.',
    },
  },

  wires: [
    {
      from: 'usbSupply.+',
      to: 'charger.USB+',
      color: WIRE.plus,
      isIdle: true,
    },
    {
      from: 'charger.USB-',
      to: 'usbSupply.-',
      color: WIRE.ground,
      isIdle: true,
    },

    { from: 'battery.+', to: 'charger.B+', color: WIRE.plus },
    { from: 'charger.B-', to: 'battery.-', color: WIRE.ground },

    {
      from: 'charger.OUT+',
      to: 'stepUp.IN+',
      color: WIRE.plus,
      via: [
        [516, 70],
        [516, 262],
        [300, 262],
        [300, 366],
      ],
    },
    {
      from: 'stepUp.IN-',
      to: 'charger.OUT-',
      color: WIRE.ground,
      via: [
        [282, 422],
        [282, 244],
        [498, 244],
        [498, 160],
      ],
    },

    { from: 'stepUp.OUT+', to: 'hole.+.20', color: WIRE.plus },
    { from: 'hole.-.24', to: 'stepUp.OUT-', color: WIRE.ground },

    {
      from: 'hole.+.28',
      to: 'hole.a.25',
      color: WIRE.plus,
      via: [
        [846, 478],
        [846, 436],
      ],
    },
    { from: 'hole.a.20', to: 'hole.-.20', color: WIRE.ground },
  ],

  // The simulation runs on the battery, without the USB charger.
  readings: [
    { at: [400, 262], text: '3 to 4.2 V' },
    { at: [660, 366], text: '5 V' },
  ],

  check: () => checkBleCircuit(),
  note: 'These are the parts of the IPS-BLE board as ready-made modules. The step-up converter and the capacitor are new.',
};

const CIRCUITS = { ble: BLE_CIRCUIT, rfid: RFID_CIRCUIT };

/* ---------- Where things are ---------- */

const addPoints = ([x1, y1], [x2, y2]) => [x1 + x2, y1 + y2];

function getPartPlace(circuit, name) {
  const { at, onBoard } = circuit.parts[name];

  if (at) return at;

  // Parts that sit on the breadboard, between two holes
  if (onBoard) {
    const [column, otherColumn, row] = onBoard;
    const [x1, y] = getHole(column, row);
    const [x2] = getHole(otherColumn, row);

    return addPoints(circuit.breadboard, [(x1 + x2) / 2, y]);
  }

  return addPoints(circuit.breadboard, getHole(circuit.board.column, circuit.board.row));
}

// 'fuse.in' is a pin of a part and 'hole.a.24' a hole of the breadboard.
function getEndPlace(circuit, end) {
  const [name, pin, row] = end.split('.');

  if (name === 'hole') {
    return addPoints(circuit.breadboard, getHole(pin, Number(row)));
  }

  return addPoints(getPartPlace(circuit, name), circuit.parts[name].pins[pin]);
}

/* ---------- Drawing ---------- */

// A line through all points, with round corners.
function getWirePath(points) {
  const [start, ...rest] = points;
  let path = `M${start[0]} ${start[1]}`;

  rest.forEach((point, i) => {
    const next = rest[i + 1];

    if (!next) {
      path += `L${point[0]} ${point[1]}`;
      return;
    }

    const before = i === 0 ? start : rest[i - 1];
    const towards = (target) => {
      const distance = Math.hypot(target[0] - point[0], target[1] - point[1]) || 1;
      const step = Math.min(10, distance / 2) / distance;

      return [
        point[0] + (target[0] - point[0]) * step,
        point[1] + (target[1] - point[1]) * step,
      ];
    };

    path += `L${towards(before)}Q${point} ${towards(next)}`;
  });

  return path;
}

function drawWire(circuit, wire, isLive) {
  const { from, to, via = [], color, isData, isIdle } = wire;
  const points = [getEndPlace(circuit, from), ...via, getEndPlace(circuit, to)];
  const path = getWirePath(points);
  const ends = [points[0], points[points.length - 1]];

  // White dashes that move along the wire while the simulation runs
  const current =
    isLive && !isIdle
      ? svgLine(path, '#ffffff', 2.4, `class="flow ${isData ? 'data' : ''}"`)
      : '';

  return `
    <g class="wire">
      ${svgLine(path, '#ffffff', 8, 'opacity="0.75"')}
      ${svgLine(path, color, 5)}
      ${ends.map(([x, y]) => svgDot(x, y, 4, color, 'stroke="#fff" stroke-width="1"')).join('')}
      ${current}
    </g>`;
}

function drawPart(circuit, name) {
  const { draw, label, title } = circuit.parts[name];
  const [x, y] = getPartPlace(circuit, name);
  const text = label
    ? svgText(label[0], label[1], label[2], { size: 19, color: '#22303f' })
    : '';

  return `
    <g class="part" data-part="${name}" tabindex="0" role="button" aria-label="${title}" transform="translate(${x} ${y})">
      ${draw()}
      ${text}
    </g>`;
}

function drawReading({ at: [x, y], text }) {
  const width = text.length * 8.6 + 18;

  return (
    svgBox(
      x - width / 2,
      y - 14,
      width,
      28,
      '#22303f',
      8,
      'stroke="#fff" stroke-width="2"',
    ) + svgText(text, x, y + 5.5, { size: 15, color: '#8ff0b1', align: 'middle' })
  );
}

// The whole circuit as SVG. Without `isLive` it is a still picture, for the README.
function drawCircuit(circuit, { isLive = true } = {}) {
  const [width, height] = circuit.size;
  const names = Object.keys(circuit.parts);
  const readings = isLive
    ? `<g class="readings">${circuit.readings.map(drawReading).join('')}</g>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" font-family="Rubik, Arial, sans-serif" role="group" aria-label="Circuit of the ${circuit.name}">
    ${svgBox(0, 0, width, height, '#f7f9fb')}
    ${names.map((name) => drawPart(circuit, name)).join('')}
    ${circuit.wires.map((wire) => drawWire(circuit, wire, isLive)).join('')}
    ${readings}
  </svg>`;
}
