// The small pictures in the panel of "How BLE works" and "How RFID works".
// Each one draws on a canvas that is 640 pixels wide.

const PICTURE = {
  background: '#132238',
  text: '#eaf2fc',
  soft: '#9db4d3',
  line: '#3d5578',
  ble: toCss(PAINT.ble),
  rfid: toCss(PAINT.rfid),
  good: '#5fd38d',
  bad: '#ff8a7a',
};

function clearPicture(context) {
  const { width, height } = context.canvas;

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = PICTURE.background;
  context.fillRect(0, 0, width, height);
}

function write(
  context,
  text,
  x,
  y,
  { size = 28, color = PICTURE.text, align = 'left', weight = 500 } = {},
) {
  context.font = `${weight} ${size}px Rubik, sans-serif`;
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = 'middle';
  context.fillText(text, x, y);
}

/* ---------- BLE ---------- */

// One bar for the signal of every anchor
function drawSignals(context) {
  clearPicture(context);

  ANCHORS.forEach(({ name }, i) => {
    const y = 50 + i * 62;
    const signal = ble.signals[i];
    const strength = clamp((signal + 100) / 50, 0.03, 1);

    write(context, name, 28, y, { weight: 700 });
    context.fillStyle = PICTURE.line;
    context.fillRect(92, y - 15, 350, 30);
    context.fillStyle = PICTURE.ble;
    context.fillRect(92, y - 15, 350 * strength, 30);
    write(context, `${Math.round(signal)} dBm`, 612, y, { align: 'right', weight: 700 });
  });
}

// How the signal gets weaker with distance, and the three links between the anchors
function drawFading(context) {
  clearPicture(context);

  const left = 86;
  const top = 26;
  const width = 526;
  const height = 210;
  const farthest = 45;
  const toX = (distance) => left + (distance / farthest) * width;
  const toY = (signal) => top + ((-55 - signal) / 60) * height;

  // Axes
  context.strokeStyle = PICTURE.line;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(left, top);
  context.lineTo(left, top + height);
  context.lineTo(left + width, top + height);
  context.stroke();

  write(context, 'dBm', 14, top + 12, { size: 24, color: PICTURE.soft });
  write(context, 'distance', left + width, top + height + 26, {
    size: 24,
    color: PICTURE.soft,
    align: 'right',
  });

  // The curve that the calibration found
  context.strokeStyle = PICTURE.ble;
  context.lineWidth = 5;
  context.beginPath();

  for (let distance = 1; distance <= farthest; distance++) {
    context.lineTo(toX(distance), toY(getSignalAt(distance, ble.channel)));
  }

  context.stroke();

  for (const { distance, signal } of lastLinks) {
    context.fillStyle = '#ffffff';
    context.fillRect(toX(distance) - 8, toY(signal) - 8, 16, 16);
  }

  write(
    context,
    `Fading factor: ${ble.channel.fading.toFixed(1)}`,
    left + width,
    top + 18,
    {
      align: 'right',
      weight: 700,
    },
  );
}

// Signal on the left, distance on the right
function drawDistances(context) {
  clearPicture(context);

  ANCHORS.forEach(({ name }, i) => {
    const y = 50 + i * 62;

    write(context, name, 28, y, { weight: 700 });
    write(context, `${Math.round(ble.signals[i])} dBm`, 230, y, { align: 'right' });

    // Arrow
    context.fillStyle = PICTURE.ble;
    context.fillRect(268, y - 3, 90, 6);
    context.beginPath();
    context.moveTo(358, y - 13);
    context.lineTo(382, y);
    context.lineTo(358, y + 13);
    context.fill();

    write(context, `${ble.distances[i].toFixed(1)} m`, 612, y, {
      align: 'right',
      weight: 700,
      size: 34,
    });
  });
}

function drawBleMap(context) {
  drawMap(context.canvas, { ble: true, realTruck: true });
}

function drawBlePosition(context) {
  drawMap(context.canvas, { ble: true, circles: false });
}

/* ---------- RFID ---------- */

// The tag: a chip in the middle of a flat antenna, and the ID in it
function drawTag(context) {
  clearPicture(context);

  context.fillStyle = '#ffffff';
  context.fillRect(40, 40, 250, 144);
  context.strokeStyle = PICTURE.rfid;
  context.lineWidth = 7;

  for (const side of [-1, 1]) {
    context.beginPath();
    context.moveTo(165 + side * 16, 112);
    context.lineTo(165 + side * 40, 112);
    context.lineTo(165 + side * 40, 66);
    context.lineTo(165 + side * 64, 66);
    context.lineTo(165 + side * 64, 158);
    context.lineTo(165 + side * 88, 158);
    context.lineTo(165 + side * 88, 66);
    context.lineTo(165 + side * 108, 66);
    context.stroke();
  }

  context.fillStyle = '#1a1f27';
  context.fillRect(147, 94, 36, 36);

  write(context, 'Example ID', 330, 82, { size: 24, color: PICTURE.soft });
  write(context, TAG_ID, 330, 126, { size: 32, weight: 700 });
}

// The same bits as RS232 (high voltages, upside down) and as TTL (0 to 3.3 V)
function drawLevels(context) {
  clearPicture(context);

  const bits = [1, 0, 1, 1, 0, 0, 1, 0];
  const bitWidth = 46;

  const drawWave = (y, high, low, color) => {
    context.strokeStyle = color;
    context.lineWidth = 6;
    context.beginPath();

    bits.forEach((bit, i) => {
      const level = bit ? high : low;

      context.lineTo(240 + i * bitWidth, y + level);
      context.lineTo(240 + (i + 1) * bitWidth, y + level);
    });

    context.stroke();
  };

  write(context, 'RS232', 28, 56, { weight: 700 });
  write(context, 'about ±12 V', 28, 90, { size: 23, color: PICTURE.soft });
  drawWave(72, 44, -44, PICTURE.rfid);

  write(context, 'TTL', 28, 182, { weight: 700 });
  write(context, '0 to 3.3 V', 28, 216, { size: 23, color: PICTURE.soft });
  drawWave(198, -13, 13, PICTURE.good);
}

// The newest rows of the database
function drawTable(context) {
  clearPicture(context);

  const columns = [28, 210, 440];

  ['Time', 'Tag', 'Reader'].forEach((title, i) => {
    write(context, title, columns[i], 34, { size: 24, color: PICTURE.soft });
  });

  context.fillStyle = PICTURE.line;
  context.fillRect(20, 58, 600, 3);

  rfid.log.slice(0, 3).forEach(({ time, reader }, i) => {
    const y = 90 + i * 50;
    const style = { weight: i === 0 ? 700 : 500, size: 27 };

    write(context, time, columns[0], y, style);
    write(context, TAG_ID.slice(0, 9) + '…', columns[1], y, style);
    write(context, reader, columns[2], y, { ...style, color: PICTURE.rfid });
  });
}

function drawRfidMap(context) {
  drawMap(context.canvas, { rfid: true, realTruck: true });
}
