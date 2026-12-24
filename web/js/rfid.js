// The RFID system: fixed readers that see the tag only when it is close to them.

const READER_HEIGHT = 2.5;

// The tag has no battery and only answers inside the zone of a reader.
const READERS = [
  { name: 'Entrance', x: -5.6, z: 6.7, zone: { x: -2.2, z: 5, radius: 2.5 } },
  { name: 'Dock', x: 9.3, z: 2.4, zone: { x: 5.4, z: 2.4, radius: 2.4 } },
  { name: 'Exit', x: -4.8, z: -6.5, zone: { x: -1.9, z: -4.9, radius: 2.3 } },
];

// An example of the ID stored in a tag.
const TAG_ID = 'E200 3412 0137';

/* ---------- How the readers look ---------- */

const readerLights = [];

function buildReader({ x, z, zone }) {
  const reader = new THREE.Group();
  const light = createGlow(PAINT.rfid, 0.4);

  // Flat antenna that looks down at the zone
  const antenna = new THREE.Group();
  addBox(antenna, [1.05, 1.05, 0.12], PAINT.white);
  addBox(antenna, [0.85, 0.85, 0.04], PAINT.silver, [0, 0, 0.07]);
  addBox(antenna, [0.5, 0.08, 0.03], light, [0, 0, 0.1]);
  addBox(antenna, [0.08, 0.5, 0.03], light, [0, 0, 0.1]);
  antenna.position.set(0, READER_HEIGHT, 0.3);
  antenna.rotation.x = 0.35;
  reader.add(antenna);

  // Control box on the post. The converter and the ESP8266 are in here.
  addBox(reader, [0.7, 0.8, 0.12], PAINT.steel, [0, 1.5, 0.2]);
  addBox(reader, [0.24, 0.2, 0.06], 0x2f6fd0, [-0.18, 1.7, 0.28]);
  addBox(reader, [0.12, 0.08, 0.1], PAINT.silver, [-0.18, 1.84, 0.28]);
  addBox(reader, [0.24, 0.44, 0.05], PAINT.black, [0.16, 1.5, 0.28]);
  addBox(reader, [0.14, 0.16, 0.05], PAINT.silver, [0.16, 1.6, 0.31]);
  addBox(reader, [0.05, 0.05, 0.04], light, [0.16, 1.36, 0.32]);

  // Cable from the antenna, then four wires between the two boards
  addBox(reader, [0.05, 0.3, 0.05], PAINT.dark, [-0.18, 2.02, 0.24]);

  [0xe03131, 0x222225, 0x2f9e44, 0x2f6fd0].forEach((color, i) => {
    addBox(reader, [0.12, 0.02, 0.02], color, [-0.01, 1.62 + i * 0.045, 0.3]);
  });

  buildPost(x, z, READER_HEIGHT);
  reader.position.set(x, 0, z);
  reader.rotation.y = Math.atan2(zone.x - x, zone.z - z);
  hall.add(reader);
  reader.updateMatrixWorld();
  readerLights.push(light);

  return reader;
}

const readerModels = READERS.map(buildReader);

// Points on a reader, for the signals that travel through it.
function getReaderPoints(index) {
  const toHall = (x, y, z) => readerModels[index].localToWorld(vector(x, y, z));

  return {
    antenna: toHall(0, READER_HEIGHT, 0.45),
    converter: toHall(-0.18, 1.7, 0.42),
    controller: toHall(0.16, 1.5, 0.42),
    wifi: toHall(0.16, 1.95, 0.5),
  };
}

/* ---------- What the server knows ---------- */

const rfid = {
  // The reader that sees the tag right now, or null
  current: null,

  // The last reader that saw it
  last: null,

  // Newest first: { time, reader }
  log: [],
};

const LOG_LENGTH = 6;

function getTime() {
  const now = new Date();
  const twoDigits = (value) => String(value).padStart(2, '0');

  return [now.getHours(), now.getMinutes(), now.getSeconds()].map(twoDigits).join(':');
}

function findReader({ x, z }) {
  return (
    READERS.find(({ zone }) => Math.hypot(x - zone.x, z - zone.z) < zone.radius) || null
  );
}

function updateRfid() {
  const reader = truck.z > HALL_Z + 1.5 ? null : findReader(getContainerPosition());

  if (reader === rfid.current) return;

  rfid.current = reader;

  READERS.forEach((item, i) => {
    readerLights[i].emissiveIntensity = item === reader ? 1 : 0.4;
  });

  if (reader) {
    rfid.last = reader;
    rfid.log.unshift({ time: getTime(), reader: reader.name });
    rfid.log.length = Math.min(rfid.log.length, LOG_LENGTH);
    onTagRead(READERS.indexOf(reader));
  }
}

function clearRfidLog() {
  rfid.current = null;
  rfid.last = null;
  rfid.log = [];
}
