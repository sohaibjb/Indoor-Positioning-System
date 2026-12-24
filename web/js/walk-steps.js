// The steps of "How BLE works" and "How RFID works".
//
// framing:  what the camera looks at, and how much of it must fit on the page
// signals:  what overlay.js shows during this step
// start:    what happens in the hall when the step opens
// picture:  the drawing in the panel, with its height

const PARKED = { x: 2.4, z: 1.2, heading: 0.5 };

function parkForBle() {
  autopilot = false;

  const isParked = Math.hypot(truck.x - PARKED.x, truck.z - PARKED.z) < 0.1;

  if (!isParked) {
    parkTruck(PARKED.x, PARKED.z, PARKED.heading);
    restartBle();
  }
}

function parkAtEntrance() {
  autopilot = false;

  // Only when it is not on its way there already
  if (truck.z < 2.5 || truck.z > 4.2 || truck.x !== ROAD_X) {
    parkTruck(ROAD_X, 3.2);
  }
}

const WHOLE_HALL = { look: [0, 1.5, 0], width: 25.4, height: 18 };

const BLE_STEPS = [
  {
    title: 'The container carries a small sender',
    text: 'The BLE tag on the roof sends a short radio message several times a second. BLE means Bluetooth Low Energy, so a small battery lasts long.',
    framing: { look: [3.2, 1, 2.6], width: 8, height: 7 },
    signals: { tagRings: true },
    start: parkForBle,
  },

  {
    title: 'Three anchors listen',
    text: 'Three boxes with a fixed place, the anchors, hear the message. The ESP32 in each one measures how strong it is. This number is the RSSI, and closer to zero is stronger.',
    framing: WHOLE_HALL,
    signals: { tagRings: true, tagLines: true, anchorLabels: 'signal' },
    start: parkForBle,
    picture: { draw: drawSignals, height: 224 },
  },

  {
    title: 'First, learn the building',
    text: 'Walls and metal change how fast a signal fades. The distances between the anchors are known, so their signals to each other show how this hall behaves. This is the calibration.',
    framing: WHOLE_HALL,
    signals: { anchorLinks: true, anchorLabels: 'name' },
    start() {
      parkForBle();
      sendCalibrationWaves();
      calibrateBle();
    },
    picture: { draw: drawFading, height: 280 },
  },

  {
    title: 'A signal becomes a distance',
    text: 'With the calibration, every signal can be turned into metres. A strong signal means the truck is near, a weak one means it is far.',
    framing: WHOLE_HALL,
    signals: { tagRings: true, tagLines: true, anchorLabels: 'distance' },
    start: parkForBle,
    picture: { draw: drawDistances, height: 224 },
  },

  {
    title: 'Three circles meet at the truck',
    text: 'The truck must be somewhere on a circle around each anchor. Two circles can cross in two places, and the third one shows which place is right. This is trilateration.',
    framing: { ...WHOLE_HALL, pitch: 48, height: 22 },
    signals: { circles: true, marker: true, anchorLabels: 'distance' },
    start: parkForBle,
    picture: { draw: drawBleMap, height: 480 },
  },

  {
    title: 'The server shows the position',
    text: 'The measurements go over Wi-Fi to a local server. It calculates the position and draws the truck on the map, with an x and a y in metres.',
    framing: { look: [4.4, 1.2, -4], width: 15, height: 10.5 },
    signals: { bleData: true, marker: true },
    start: parkForBle,
    picture: { draw: drawBlePosition, height: 480 },
  },

  {
    title: 'When the hall changes',
    text: 'Containers weaken the signals, so every distance looks too long and the position is wrong. After a new calibration it is right again.',
    framing: { ...WHOLE_HALL, pitch: 42, height: 20.5 },
    signals: { circles: true, marker: true, anchorLabels: 'distance' },
    start: showChangingHall,
    picture: { draw: drawBleMap, height: 480 },
  },
];

let hallShowNumber = 0;

// Fills the hall, shows the wrong position, calibrates, and does it all again.
async function showChangingHall() {
  const number = ++hallShowNumber;
  const isOpen = () =>
    number === hallShowNumber && mode === 'ble' && walkStep === BLE_STEPS.length - 1;

  parkForBle();
  fillHall(true);

  while (isOpen()) {
    ble.channel = { oneMetre: SIGNAL_AT_ONE_METRE, fading: EMPTY_HALL.fading };
    showWalkResult(() => `Not calibrated: ${ble.error.toFixed(0)} m off`, 'wrong');
    await wait(5200);

    if (!isOpen()) return;

    sendCalibrationWaves();
    await wait(800);

    if (!isOpen()) return;

    calibrateBle();
    showWalkResult(() => `Calibrated: ${ble.error.toFixed(1)} m off`, 'right');
    await wait(6200);
  }
}

const RFID_STEPS = [
  {
    title: 'A tag with no battery',
    text: 'The flat UHF RFID tag on the roof stores one thing: the ID of this container. It has no battery, so it can stay there for years.',
    framing: { look: [-2, 1, 4.6], width: 8, height: 7 },
    signals: {},
    start: parkAtEntrance,
    picture: { draw: drawTag, height: 224 },
  },

  {
    title: 'The reader wakes it up',
    text: 'A fixed reader sends radio waves into its zone all the time. When a tag comes in, the waves give it enough energy to start.',
    framing: { look: [-2.4, 0.8, 4.4], width: 13, height: 10 },
    signals: { zones: true, readerWaves: 'power' },
    start() {
      autopilot = false;
      parkTruck(ROAD_X, ROAD_START);
      truck.route = [{ x: ROAD_X, z: 3.2 }];
    },
  },

  {
    title: 'The tag answers with its ID',
    text: 'The tag has no sender of its own. It reflects the waves of the reader in a pattern, and that pattern is its ID. This is called backscatter.',
    framing: { look: [-3.2, 1.3, 5], width: 9, height: 7.6 },
    signals: { zones: true, readerWaves: 'answer' },
    start: parkAtEntrance,
    picture: { draw: drawTag, height: 224 },
  },

  {
    title: 'From the reader to the ESP8266',
    text: 'The reader talks over RS232, an older standard with high voltages. A small converter turns that into the low level that the ESP8266 needs.',
    framing: { yaw: 62, pitch: 18, look: [-5.2, 1.9, 6.5], width: 3.2, height: 2.6 },
    signals: { readerData: 'cable' },
    start: parkAtEntrance,
    picture: { draw: drawLevels, height: 250 },
  },

  {
    title: 'Over Wi-Fi to the server',
    text: 'The ESP8266 sends the ID over Wi-Fi to a server in the building, together with the place of the reader.',
    framing: WHOLE_HALL,
    signals: { zones: true, readerData: 'wifi' },
    start: parkAtEntrance,
  },

  {
    title: 'Saved and shown',
    text: 'Every reading goes into a database. The screen shows where each container was seen last, and at what time.',
    framing: { look: [6.4, 1.6, -6], width: 9, height: 7 },
    signals: {},
    start: parkAtEntrance,
    picture: { draw: drawTable, height: 224 },
  },

  {
    title: 'It knows the zone, not the exact spot',
    text: 'Between two readers nobody sees the container. RFID tells which zone it passed, and when. BLE follows it everywhere, but needs batteries and a calibration.',
    framing: WHOLE_HALL,
    signals: { zones: true, readerWaves: 'answer' },
    start() {
      clearRfidLog();
      parkTruck(ROAD_X, ROAD_START);
      startTour();
    },
    picture: { draw: drawRfidMap, height: 480 },
  },
];

const WALKS = {
  ble: { name: 'How BLE works', steps: BLE_STEPS },
  rfid: { name: 'How RFID works', steps: RFID_STEPS },
};
