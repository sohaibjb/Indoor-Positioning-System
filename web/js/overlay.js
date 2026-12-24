// Shows or hides the signals, lines and labels that explain what is happening.
//
// Every view, and every step of a walk, says what it wants to see with these names:
//
//   tagRings      rings around the BLE tag
//   tagLines      dotted lines from the tag to the anchors
//   anchorLinks   dotted lines between the anchors
//   circles       a circle around each anchor, as large as the measured distance
//   marker        a pin at the calculated position
//   anchorLabels  'name', 'signal' or 'distance'
//   bleData       packets from the anchors to the server
//   zones         the zones of the RFID readers
//   readerWaves   'power' (reader to tag) or 'answer' (and back)
//   readerData    'cable' (inside the reader) or 'wifi' (to the server)

let shown = {};

const tagLines = ANCHORS.map(() => createDottedLine(PAINT.ble));
const anchorLinks = ANCHOR_PAIRS.map(() => createDottedLine(0xffffff));
const anchorLabels = ANCHORS.map(() => createLabel('ble'));
const readerLabels = READERS.map(() => createLabel('rfid'));
const marker = createMarker();

const distanceCircles = ANCHORS.map(() =>
  createFloorCircle(PAINT.ble, 0.07, { fill: 0.06, line: 0.95 }),
);

const zoneCircles = READERS.map(({ zone }) => {
  const circle = createFloorCircle(PAINT.rfid, 0.05, { fill: 0.16, line: 0.9 });

  circle.setRadius(zone.radius);
  circle.group.position.x = zone.x;
  circle.group.position.z = zone.z;

  return circle;
});

function showSignals(names) {
  shown = names;
}

/* ---------- Things that are always in the same place, or follow the truck ---------- */

function updateLines(seconds) {
  const tag = getBleTagPosition();

  tagLines.forEach((line, i) => {
    if (shown.tagLines) {
      line.show(tag, getAnchorPosition(ANCHORS[i]), seconds);
    } else {
      line.hide();
    }
  });

  anchorLinks.forEach((line, i) => {
    if (shown.anchorLinks) {
      const [from, to] = ANCHOR_PAIRS[i];

      line.show(
        getAnchorPosition(ANCHORS[from]),
        getAnchorPosition(ANCHORS[to]),
        seconds,
      );
    } else {
      line.hide();
    }
  });
}

function updateFloor() {
  distanceCircles.forEach((circle, i) => {
    circle.group.visible = Boolean(shown.circles);
    circle.group.position.x = ANCHORS[i].x;
    circle.group.position.z = ANCHORS[i].z;

    // Much larger than the hall looks the same as everywhere.
    circle.setRadius(Math.min(60, ble.distances[i] / METRES_PER_UNIT));
  });

  zoneCircles.forEach((circle, i) => {
    const isActive = READERS[i] === rfid.current;

    circle.group.visible = Boolean(shown.zones);
    circle.disc.material.opacity = isActive ? 0.5 : 0.16;
  });

  marker.visible = Boolean(shown.marker);

  if (shown.marker) {
    const point = toHallPoint(ble.position);

    // Stay inside the hall, even when the calculated position does not.
    marker.position.set(
      clamp(point.x, -HALL_X + 0.4, HALL_X - 0.4),
      2.3 + Math.sin(clock / 260) * 0.12,
      clamp(point.z, -HALL_Z + 0.4, HALL_Z - 0.4),
    );
    marker.rotation.y = clock / 900;
  }
}

function getAnchorText(i) {
  const { name } = ANCHORS[i];

  if (shown.anchorLabels === 'name') {
    return name;
  }

  if (shown.anchorLabels === 'signal') {
    return `${name}: ${Math.round(ble.signals[i])} dBm`;
  }

  return `${name}: ${ble.distances[i].toFixed(1)} m`;
}

function updateLabels() {
  anchorLabels.forEach((label, i) => {
    if (shown.anchorLabels) {
      const point = getAnchorPosition(ANCHORS[i]);

      point.y += 0.65;
      label.show(point, getAnchorText(i));
    } else {
      label.hide();
    }
  });

  readerLabels.forEach((label, i) => {
    // On a phone there is no room for them while driving. The map has them too.
    const isCrowded = isPhone() && mode === 'drive';

    if (shown.zones && shown.readerNames !== false && !isCrowded) {
      const { x, z, name } = READERS[i];

      label.show(vector(x, READER_HEIGHT + 0.85, z), name);
    } else {
      label.hide();
    }
  });
}

/* ---------- Things that are sent again and again ---------- */

function sendTagRing() {
  const position = getBleTagPosition();

  position.y += 0.12;
  sendRing(position, PAINT.ble);
}

function sendReaderWaves() {
  const index = READERS.indexOf(rfid.current);

  // Without a tag in its zone, only the first reader keeps searching.
  if (index < 0) {
    if (shown.readerWaves === 'power') {
      const { antenna } = getReaderPoints(0);
      const { zone } = READERS[0];

      sendWave(antenna, vector(zone.x, 0.4, zone.z), PAINT.rfid, 800);
    }

    return;
  }

  sendTagWaves(index, shown.readerWaves === 'answer');
}

async function sendTagWaves(index, withAnswer) {
  const { antenna } = getReaderPoints(index);

  await sendWave(antenna, getRfidTagPosition(), PAINT.rfid, 600);

  rfidTagLight.emissiveIntensity = 1;

  if (withAnswer) {
    await sendWave(getRfidTagPosition(), antenna, 0xffffff, 600);
  } else {
    await wait(300);
  }

  rfidTagLight.emissiveIntensity = 0.25;
}

const getServerPath = () => [
  ROUTER_POSITION.clone(),
  SERVER_POSITION.clone().add(vector(0, 0.7, 0)),
];

function sendAnchorData() {
  ANCHORS.forEach((anchor) => {
    sendPacket([getAnchorPosition(anchor), ...getServerPath()], 'ble');
  });
}

async function sendReaderData(index, route) {
  const { antenna, converter, controller, wifi } = getReaderPoints(index);

  if (route === 'cable') {
    await sendPacket([antenna, converter, controller], 'rfid', 1.1, 0.12);
  } else {
    await sendPacket([controller, wifi, ...getServerPath()], 'rfid');
  }
}

// `isShown` decides if it runs, `every` is the time between two runs in milliseconds.
const repeating = [
  { isShown: () => shown.tagRings, every: 900, run: sendTagRing },
  { isShown: () => shown.readerWaves, every: 1500, run: sendReaderWaves },
  { isShown: () => shown.bleData, every: 2600, run: sendAnchorData },
  {
    isShown: () => shown.readerData,
    every: 2400,
    run: () =>
      sendReaderData(Math.max(0, READERS.indexOf(rfid.current)), shown.readerData),
  },
];

repeating.forEach((task) => (task.waited = task.every));

function updateRepeating(passed) {
  for (const task of repeating) {
    if (!task.isShown()) {
      task.waited = task.every;
      continue;
    }

    task.waited += passed;

    if (task.waited >= task.every) {
      task.waited = 0;
      task.run();
    }
  }
}

function updateOverlay(passed) {
  updateLines(clock / 1000);
  updateFloor();
  updateLabels();
  updateRepeating(passed);
}

// Called by rfid.js when a reader sees the tag for the first time.
async function onTagRead(index) {
  if (mode !== 'home' && mode !== 'drive') return;

  await sendTagWaves(index, true);
  await sendReaderData(index, 'wifi');
}

// Waves between the anchors, for a calibration.
function sendCalibrationWaves() {
  for (const [from, to] of ANCHOR_PAIRS) {
    const start = getAnchorPosition(ANCHORS[from]);
    const end = getAnchorPosition(ANCHORS[to]);

    sendWave(start, end, 0xffffff, 800, 0.8);
    sendWave(end, start, 0xffffff, 800, 0.8);
  }
}
