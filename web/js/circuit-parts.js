// How the parts of the two circuits look, as SVG text. Seen from above, like on a desk.

// The distance between two holes of a breadboard (2.54 mm) in the drawing.
const HOLE = 14;

const COLORS = {
  board: '#1d2632',
  module: '#2360b8',
  moduleDark: '#1b4c94',
  metal: '#c6ccd4',
  metalDark: '#929ba7',
  gold: '#e2b64a',
  chip: '#15181d',
  paper: '#ffffff',
  soft: '#b4c0cf',
  bright: '#ffe08a',
};

/* ---------- SVG helpers ---------- */

const svgBox = (x, y, width, height, fill, round = 0, extra = '') =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${round}" fill="${fill}" ${extra}/>`;

const svgDot = (x, y, radius, fill, extra = '') =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" ${extra}/>`;

const svgLine = (path, color, width, extra = '') =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

function svgText(
  text,
  x,
  y,
  { size = 12, color = '#fff', align = 'start', bold = true } = {},
) {
  const weight = bold ? 700 : 500;

  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${align}">${text}</text>`;
}

const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');

// A golden hole or pin with its name next to it.
function svgPin(x, y, name, side) {
  const isLeft = side === 'left';
  const label = svgText(name, isLeft ? x + 12 : x - 12, y + 4, {
    align: isLeft ? 'start' : 'end',
  });

  return (
    svgBox(x - 7, y - 7, 14, 14, COLORS.gold, 3) + svgDot(x, y, 3.4, '#5c4a1b') + label
  );
}

/* ---------- Breadboard ---------- */

const ROWS = 30;
const COLUMNS = 'abcde..fghij';

// Where a hole is. The columns '+' and '-' are the power rails on the left,
// '+2' and '-2' the ones on the right.
function getHole(column, row) {
  const rails = { '+': 1.4, '-': 2.4, '+2': 19.4, '-2': 20.4 };
  const place = rails[column] ?? 4.9 + COLUMNS.indexOf(column);

  return [place * HOLE, (row + 1) * HOLE];
}

function drawBreadboard() {
  const width = 21.8 * HOLE;
  const height = (ROWS + 2) * HOLE;
  const columns = [...'abcdefghij'];
  const rails = ['+', '-', '+2', '-2'];

  const holes = [...columns, ...rails]
    .map((column) =>
      repeat(ROWS, (i) => {
        const [x, y] = getHole(column, i + 1);

        return svgBox(x - 2.5, y - 2.5, 5, 5, '#5d6570', 1);
      }),
    )
    .join('');

  const lines = rails
    .map((rail) => {
      const isPlus = rail.startsWith('+');
      const x = getHole(rail, 1)[0] + (isPlus ? -9 : 9);
      const color = isPlus ? '#e03131' : '#23272e';

      return svgLine(`M${x} ${1.4 * HOLE}V${height - 1.4 * HOLE}`, color, 1.6);
    })
    .join('');

  const rowNumbers = [1, 5, 10, 15, 20, 25, 30]
    .map((row) => {
      const y = getHole('a', row)[1] + 3;
      const style = { size: 9, color: '#7b838e', align: 'middle' };

      return svgText(row, 3.8 * HOLE, y, style) + svgText(row, 18 * HOLE, y, style);
    })
    .join('');

  const middle = 10.4 * HOLE;

  return (
    svgBox(0, 0, width, height, '#eceff2', 6, 'stroke="#c9ced5"') +
    svgBox(middle - 7, 4, 14, height - 8, '#d5dae0') +
    lines +
    holes +
    rowNumbers
  );
}

/* ---------- The two Wi-Fi boards. (0, 0) is their first pin on the left ---------- */

// Pins with a wire have a brighter name. `usedLeft` and `usedRight` hold their places.
function drawWifiBoard({ left, right, gap, usedLeft, usedRight, name }) {
  const rows = left.length;
  const width = gap * HOLE + 14;
  const top = -34;
  const height = (rows - 1) * HOLE + 70;
  const middle = (gap * HOLE) / 2;
  const coverWidth = gap * HOLE - 72;

  const names = (pins, used, x, align) =>
    pins
      .map((pin, i) =>
        svgText(pin, x, i * HOLE + 3.5, {
          size: 10,
          align,
          color: used.includes(i) ? COLORS.bright : '#7d8a9b',
        }),
      )
      .join('');

  const pins = (x) =>
    repeat(
      rows,
      (i) => svgDot(x, i * HOLE, 4.6, COLORS.gold) + svgDot(x, i * HOLE, 2, COLORS.board),
    );

  // The antenna is a thin copper line that goes up and down.
  const antenna = svgLine(
    `M${middle - 34} -8V-26h10v14h10v-14h10v14h10v-14h10v14h10v-14h8`,
    COLORS.gold,
    2,
  );

  return (
    svgBox(-7, top, width, height, COLORS.board, 6) +
    svgBox(middle - 42, top + 3, 84, 30, '#0f151d') +
    antenna +
    svgBox(middle - coverWidth / 2, 2, coverWidth, 80, COLORS.metal, 3) +
    svgText(name, middle, 40, { size: 11, color: '#2a313c', align: 'middle' }) +
    svgText('Wi-Fi', middle, 56, { size: 11, color: '#59616d', align: 'middle' }) +
    svgBox(middle - 13, 104, 26, 26, COLORS.chip, 2) +
    svgBox(middle - 26, height + top - 24, 52, 30, COLORS.metal, 3) +
    svgBox(middle - 18, height + top - 2, 36, 5, COLORS.metalDark) +
    svgDot(middle + 21, 117, 4, '#3f8cff', 'class="led"') +
    pins(0) +
    pins(gap * HOLE) +
    names(left, usedLeft, 9, 'start') +
    names(right, usedRight, gap * HOLE - 9, 'end')
  );
}

const ESP8266_PINS = {
  left: 'A0 RSV RSV SD3 SD2 SD1 CMD SD0 CLK GND 3V3 EN RST GND Vin'.split(' '),
  right: 'D0 D1 D2 D3 D4 3V3 GND D5 D6 D7 D8 RX TX GND 3V3'.split(' '),
};

const ESP32_PINS = {
  left: '3V3 EN VP VN 34 35 32 33 25 26 27 14 12 GND 13 D2 D3 CMD 5V'.split(' '),
  right: 'GND 23 22 TX RX 21 GND 19 18 5 17 16 4 0 2 15 D1 D0 CLK'.split(' '),
};

const drawEsp8266Board = () =>
  drawWifiBoard({
    ...ESP8266_PINS,
    gap: 9,
    name: 'ESP8266',
    usedLeft: [13, 14],
    usedRight: [5, 6, 9, 10],
  });

const drawEsp32Board = () =>
  drawWifiBoard({
    ...ESP32_PINS,
    gap: 10,
    name: 'ESP32',
    usedLeft: [13, 18],
    usedRight: [],
  });

/* ---------- Power ---------- */

function drawAdapter(volts, amps) {
  return (
    svgBox(38, -22, 9, 24, COLORS.metalDark, 2) +
    svgBox(83, -22, 9, 24, COLORS.metalDark, 2) +
    svgBox(0, 0, 130, 96, '#23272e', 10) +
    svgBox(8, 8, 114, 80, '#30353e', 6) +
    svgText(`${volts} V`, 65, 46, { size: 28, align: 'middle' }) +
    svgText(`${amps} A`, 65, 70, { size: 16, color: COLORS.soft, align: 'middle' }) +
    svgBox(122, 26, 18, 14, '#b23a34', 3) +
    svgBox(122, 56, 18, 14, '#3a404a', 3) +
    svgText('+', 112, 38, { size: 15, align: 'middle' }) +
    svgText('−', 112, 68, { size: 15, align: 'middle' })
  );
}

function drawFuse() {
  return (
    // An invisible area that makes this small part easier to tap
    svgBox(-4, -36, 72, 52, 'transparent') +
    svgLine('M0 0H60', COLORS.metalDark, 4) +
    svgBox(10, -9, 40, 18, '#e4eef5', 4, 'stroke="#9fb0bf"') +
    svgBox(8, -9, 10, 18, COLORS.metalDark, 2) +
    svgBox(42, -9, 10, 18, COLORS.metalDark, 2) +
    svgLine('M18 0q6 -5 12 0t12 0', '#5b6672', 1.4)
  );
}

// Two rows of screw terminals that split the power, first plus and then minus.
function drawTerminals() {
  const block = (x, sign) =>
    svgBox(x, 0, 84, 48, '#2f9e5b', 4) +
    repeat(
      3,
      (i) =>
        svgDot(x + 16 + i * 26, 16, 9, COLORS.metal, 'stroke="#7f8996"') +
        svgLine(`M${x + 11 + i * 26} 16h10`, '#5b6672', 2.4),
    ) +
    svgText(sign, x + 42, 43, { size: 17, align: 'middle' });

  return block(0, '+') + block(92, '−');
}

// The blue adjustable converter modules look alike: a coil, a chip and a screw to set
// the voltage.
function drawConverterModule({ width, height, name, coil }) {
  const middle = height / 2;

  return (
    svgBox(0, 0, width, height, COLORS.module, 5) +
    svgDot(width * 0.42, middle, coil, '#2a313c') +
    svgDot(width * 0.42, middle, coil * 0.72, '#b8743a') +
    svgDot(width * 0.42, middle, coil * 0.34, COLORS.moduleDark) +
    svgBox(width * 0.57, middle - 34, 24, 16, '#3f7fdd', 2) +
    svgDot(width * 0.57 + 7, middle - 26, 4, COLORS.gold) +
    svgBox(width * 0.57, middle - 8, 24, 22, COLORS.chip, 2) +
    svgText(name, width / 2, height - 9, { size: 13, align: 'middle' })
  );
}

function drawStepDown() {
  return (
    drawConverterModule({ width: 216, height: 116, name: 'LM2596', coil: 25 }) +
    svgPin(14, 28, 'IN+', 'left') +
    svgPin(14, 84, 'IN−', 'left') +
    svgPin(202, 28, 'OUT+', 'right') +
    svgPin(202, 84, 'OUT−', 'right')
  );
}

function drawStepUp() {
  return (
    drawConverterModule({ width: 204, height: 108, name: 'MT3608', coil: 22 }) +
    svgPin(14, 26, 'IN+', 'left') +
    svgPin(14, 82, 'IN−', 'left') +
    svgPin(190, 26, 'OUT+', 'right') +
    svgPin(190, 82, 'OUT−', 'right')
  );
}

function drawCapacitor() {
  return (
    svgBox(-94, -18, 112, 36, 'transparent') +
    svgDot(0, 0, 17, '#20314e') +
    svgDot(0, 0, 12.5, '#c9d0d8') +
    svgLine('M-6 -6L6 6M6 -6L-6 6', '#8d97a4', 1.6) +
    `<path d="M10 -13.7A17 17 0 0 1 10 13.7L7.4 10A12.5 12.5 0 0 0 7.4 -10Z" fill="#dfe6ee"/>`
  );
}

function drawBattery() {
  return (
    svgBox(0, 0, 190, 112, '#c8ced6', 9) +
    svgBox(8, 8, 174, 96, '#dde2e8', 6) +
    svgBox(0, 0, 16, 112, '#e8a63a', 5) +
    svgText('Li-Po', 103, 40, { size: 20, color: '#2a313c', align: 'middle' }) +
    svgText('3.7 V', 103, 66, { size: 20, color: '#2a313c', align: 'middle' }) +
    svgText('3000 mAh', 103, 88, { size: 14, color: '#59616d', align: 'middle' })
  );
}

function drawCharger() {
  return (
    svgBox(0, 0, 190, 128, COLORS.module, 5) +
    svgBox(-8, 46, 34, 36, COLORS.metal, 3) +
    svgBox(-8, 52, 6, 24, COLORS.metalDark) +
    svgBox(52, 34, 34, 28, COLORS.chip, 2) +
    svgText('TP4056', 69, 28, { size: 11, align: 'middle' }) +
    svgBox(50, 82, 18, 16, COLORS.chip, 2) +
    svgBox(76, 82, 24, 16, COLORS.chip, 2) +
    svgText('DW01A  8205A', 76, 114, { size: 11, align: 'middle' }) +
    svgDot(104, 40, 4.5, '#ff5a52', 'class="led"') +
    svgDot(104, 54, 4.5, '#2f6d46') +
    svgPin(176, 20, 'OUT+', 'right') +
    svgPin(176, 50, 'B+', 'right') +
    svgPin(176, 80, 'B−', 'right') +
    svgPin(176, 110, 'OUT−', 'right')
  );
}

/* ---------- RFID ---------- */

function drawReader() {
  const pins = [
    [30, '+9 V'],
    [66, 'GND'],
    [118, 'GND'],
    [154, 'TXD'],
    [190, 'RXD'],
  ];

  const waves = [22, 38, 54]
    .map((size) =>
      svgLine(
        `M${110 - size} 92A${size} ${size} 0 0 1 ${110 + size} 92`,
        '#ff9a1f',
        6,
        'class="wave"',
      ),
    )
    .join('');

  return (
    svgBox(0, 0, 220, 214, '#f4f6f8', 14, 'stroke="#c3cad3" stroke-width="2"') +
    svgBox(14, 14, 192, 150, '#e6eaef', 10) +
    waves +
    svgDot(110, 96, 9, '#ff9a1f') +
    svgText('UHF RFID', 110, 134, { size: 17, color: '#2a313c', align: 'middle' }) +
    svgBox(14, 172, 192, 42, '#59616d', 6) +
    pins
      .map(
        ([x, name]) =>
          svgText(name, x, 189, { size: 11, align: 'middle' }) +
          svgBox(x - 6, 196, 12, 18, COLORS.gold, 2),
      )
      .join('')
  );
}

function drawRs232Converter() {
  const plugPins = [
    [32, '5  GND'],
    [72, '3  in'],
    [112, '2  out'],
  ];

  return (
    svgBox(0, 0, 176, 144, COLORS.module, 5) +
    svgBox(60, 44, 36, 56, COLORS.chip, 2) +
    repeat(
      6,
      (i) =>
        svgBox(54, 50 + i * 8, 6, 3, COLORS.metal) +
        svgBox(96, 50 + i * 8, 6, 3, COLORS.metal),
    ) +
    svgText('MAX3232', 78, 134, { size: 13, align: 'middle' }) +
    svgBox(164, 4, 26, 136, COLORS.metal, 4, 'stroke="#929ba7"') +
    svgBox(190, 14, 22, 116, COLORS.metalDark, 4) +
    plugPins
      .map(
        ([y, name]) =>
          svgText(name, 158, y + 4, { size: 11, align: 'end' }) +
          svgBox(196, y - 5, 16, 10, COLORS.gold, 2),
      )
      .join('') +
    svgPin(14, 24, 'VCC', 'left') +
    svgPin(14, 54, 'GND', 'left') +
    svgPin(14, 84, 'OUT', 'left') +
    svgPin(14, 114, 'IN', 'left')
  );
}
