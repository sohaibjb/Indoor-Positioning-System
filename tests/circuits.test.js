// Run with: node --test
//
// Follows every wire of the two drawings, the way a multimeter would.

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  BLE_SUPPLY,
  CIRCUITS,
  ESP32_PINS,
  ESP8266_PINS,
  RFID_SUPPLY,
  checkBleCircuit,
  checkRfidCircuit,
  getCableLoss,
  getInputCurrent,
  getRadiatedWatts,
  getRegulatorHeat,
} = require('../tools/load-circuits.js');

const BOARD_PINS = { esp32: ESP32_PINS, esp8266: ESP8266_PINS };

// Pins that are connected inside a part
const INSIDE = {
  rfid: [
    ['fuse.in', 'fuse.out'],
    ['terminals.+in', 'terminals.+reader', 'terminals.+board'],
    ['terminals.-in', 'terminals.-reader', 'terminals.-board'],
    ['stepDown.IN-', 'stepDown.OUT-'],
    ['converter.GND', 'converter.5'],
    ['reader.GND', 'reader.signal GND'],
  ],
  ble: [['stepUp.IN-', 'stepUp.OUT-']],
};

// The holes of a breadboard are connected in rails and in half rows.
function getStrip(column, row) {
  if ('+-'.includes(column[0])) return `rail ${column}`;

  return 'abcde'.includes(column) ? `left ${row}` : `right ${row}`;
}

function toPoint(end) {
  const [name, pin, row] = end.split('.');

  return name === 'hole' ? getStrip(pin, row) : end;
}

// Returns a function that tells which points are connected to a point.
function measure(name) {
  const circuit = CIRCUITS[name];
  const { part, column, otherColumn, row } = circuit.board;
  const [plus, minus, capacitorRow] = circuit.parts.capacitor.onBoard;

  const links = [
    ...circuit.wires.map(({ from, to }) => [toPoint(from), toPoint(to)]),
    ...INSIDE[name],
    ['capacitor.+', getStrip(plus, capacitorRow)],
    ['capacitor.-', getStrip(minus, capacitorRow)],
    ...BOARD_PINS[part].left.map((pin, i) => [
      `${part}.${pin}`,
      getStrip(column, row + i),
    ]),
    ...BOARD_PINS[part].right.map((pin, i) => [
      `${part}.${pin}`,
      getStrip(otherColumn, row + i),
    ]),
  ];

  return (start) => {
    const found = new Set([start]);

    for (let size = 0; size !== found.size;) {
      size = found.size;

      for (const link of links) {
        if (link.some((point) => found.has(point))) {
          link.forEach((point) => found.add(point));
        }
      }
    }

    // Only the pins of parts are interesting, not the breadboard.
    return [...found].filter((point) => point.includes('.')).sort();
  };
}

test('RFID: 9 V only goes to the reader and the step-down converter', () => {
  const connectedTo = measure('rfid');

  assert.deepEqual(
    connectedTo('adapter.+'),
    [
      'adapter.+',
      'fuse.in',
      'fuse.out',
      'reader.+9V',
      'stepDown.IN+',
      'terminals.+board',
      'terminals.+in',
      'terminals.+reader',
    ].sort(),
  );
});

test('RFID: 5 V goes to the ESP8266 board, and 3.3 V to the RS232 converter', () => {
  const connectedTo = measure('rfid');

  assert.deepEqual(connectedTo('stepDown.OUT+'), [
    'capacitor.+',
    'esp8266.Vin',
    'stepDown.OUT+',
  ]);
  assert.deepEqual(connectedTo('converter.VCC'), ['converter.VCC', 'esp8266.3V3']);
});

test('RFID: the data wires are crossed, so every output meets an input', () => {
  const connectedTo = measure('rfid');

  assert.deepEqual(connectedTo('reader.TXD'), ['converter.3', 'reader.TXD']);
  assert.deepEqual(connectedTo('converter.OUT'), ['converter.OUT', 'esp8266.D7']);
  assert.deepEqual(connectedTo('esp8266.D8'), ['converter.IN', 'esp8266.D8']);
  assert.deepEqual(connectedTo('converter.2'), ['converter.2', 'reader.RXD']);
});

test('RFID: every ground is connected to every other ground', () => {
  const ground = measure('rfid')('adapter.-');

  for (const pin of [
    'capacitor.-',
    'converter.5',
    'converter.GND',
    'esp8266.GND',
    'reader.GND',
    'reader.signal GND',
    'stepDown.IN-',
    'stepDown.OUT-',
  ]) {
    assert.ok(ground.includes(pin), `${pin} has no ground`);
  }

  assert.ok(!ground.includes('adapter.+'));
  assert.ok(!ground.includes('esp8266.Vin'));
  assert.ok(!ground.includes('esp8266.3V3'));
});

test('BLE: the battery reaches the ESP32 board only through both converters', () => {
  const connectedTo = measure('ble');

  assert.deepEqual(connectedTo('battery.+'), ['battery.+', 'charger.B+']);
  assert.deepEqual(connectedTo('battery.-'), ['battery.-', 'charger.B-']);
  assert.deepEqual(connectedTo('charger.OUT+'), ['charger.OUT+', 'stepUp.IN+']);
  assert.deepEqual(connectedTo('stepUp.OUT+'), [
    'capacitor.+',
    'esp32.5V',
    'stepUp.OUT+',
  ]);
  assert.deepEqual(connectedTo('charger.OUT-'), [
    'capacitor.-',
    'charger.OUT-',
    'esp32.GND',
    'stepUp.IN-',
    'stepUp.OUT-',
  ]);
});

test('the formulas give the values from the README', () => {
  const isClose = (actual, expected) =>
    assert.ok(Math.abs(actual - expected) < 0.01, `${actual} is not ${expected}`);

  isClose(getCableLoss({ amps: 0.65, metres: 5, area: 0.5 }), 0.23);
  isClose(
    getInputCurrent({ volts: 5, amps: 0.5, inputVolts: 9, efficiency: 0.73 }),
    0.38,
  );
  isClose(getRegulatorHeat({ inputVolts: 5, outputVolts: 3.3, amps: 0.17 }), 0.29);
  isClose(getRadiatedWatts({ readerDbm: 23, antennaDbi: 12 }), 1.93);
});

test('both circuits pass all checks', () => {
  for (const { title, ok } of [...checkRfidCircuit(), ...checkBleCircuit()]) {
    assert.ok(ok, title);
  }
});

test('the checks notice a wrong circuit', () => {
  const getFailed = (checks) => checks.filter(({ ok }) => !ok).map(({ title }) => title);

  // The RS232 converter on 5 V instead of 3.3 V
  assert.deepEqual(getFailed(checkRfidCircuit({ ...RFID_SUPPLY, converterVolts: 5 })), [
    'No pin gets too much',
  ]);

  // 9 V straight into the ESP8266 board
  assert.deepEqual(getFailed(checkRfidCircuit({ ...RFID_SUPPLY, stepDownVolts: 9 })), [
    'Voltage for the ESP8266 board',
  ]);

  // A battery without a step-up converter
  assert.ok(
    getFailed(checkBleCircuit({ ...BLE_SUPPLY, stepUpVolts: 3.7 })).includes(
      'Voltage for the ESP32 board',
    ),
  );
});
