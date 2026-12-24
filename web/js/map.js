// The map on the server: what each system knows about the truck, seen from above.

const MAP_COLORS = {
  floor: '#132238',
  line: '#3d5578',
  text: '#9db4d3',
  stack: '#33496a',
  truck: '#ffffff',
  ble: toCss(PAINT.ble),
  rfid: toCss(PAINT.rfid),
};

const MAP_WIDTH = HALL_X * 2 * METRES_PER_UNIT;
const MAP_HEIGHT = HALL_Z * 2 * METRES_PER_UNIT;

// Draws in metres, with the open front of the hall at the bottom.
function createMapDrawing(canvas) {
  const context = canvas.getContext('2d');
  const scale = canvas.width / MAP_WIDTH;

  const toCanvas = ({ x, y }) => ({ x: x * scale, y: (MAP_HEIGHT - y) * scale });

  return {
    context,
    scale,
    toCanvas,

    clear() {
      context.fillStyle = MAP_COLORS.floor;
      context.fillRect(0, 0, canvas.width, canvas.height);
    },

    // A rectangle around a point of the hall
    rectangle(centre, width, depth, { fill, stroke, dash = [], line = 1.5 }) {
      const { x, y } = toCanvas(toMapPoint(centre));
      const size = [width * METRES_PER_UNIT * scale, depth * METRES_PER_UNIT * scale];
      const box = [x - size[0] / 2, y - size[1] / 2, ...size];

      if (fill) {
        context.fillStyle = fill;
        context.fillRect(...box);
      }

      if (stroke) {
        context.strokeStyle = stroke;
        context.lineWidth = line * (canvas.width / 400);
        context.setLineDash(dash);
        context.strokeRect(...box);
        context.setLineDash([]);
      }
    },

    circle(centre, radius, { fill, stroke, opacity = 1, line = 2 }) {
      const { x, y } = toCanvas(centre);

      context.globalAlpha = opacity;
      context.beginPath();
      context.arc(x, y, Math.max(0, radius * scale), 0, Math.PI * 2);

      if (fill) {
        context.fillStyle = fill;
        context.fill();
      }

      if (stroke) {
        context.strokeStyle = stroke;
        context.lineWidth = line * (canvas.width / 400);
        context.stroke();
      }

      context.globalAlpha = 1;
    },

    text(centre, text, color, size = 15) {
      const { x, y } = toCanvas(centre);

      context.fillStyle = color;
      context.font = `700 ${size * (canvas.width / 400)}px Rubik, sans-serif`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(text, x, y);
    },
  };
}

function drawHall(map) {
  map.clear();

  // Road, dock and office
  map.rectangle({ x: ROAD_X, z: 0 }, ROAD_WIDTH, HALL_Z * 2, { fill: '#1b2d47' });
  map.rectangle(DOCK, DOCK.width, DOCK.depth, { stroke: MAP_COLORS.line, dash: [6, 6] });
  map.rectangle({ x: 7.4, z: -5.8 }, 5, 3.2, { stroke: MAP_COLORS.line });

  if (hallIsFull) {
    for (const stack of STACKS) {
      map.rectangle(stack, STACK_WIDTH, STACK_LENGTH, { fill: MAP_COLORS.stack });
    }
  }
}

// The real truck, which the server does not know. It is only here to compare.
function drawRealTruck(map) {
  const { context, scale, toCanvas } = map;
  const { x, y } = toCanvas(toMapPoint(getContainerPosition()));
  const width = 1.25 * METRES_PER_UNIT * scale;
  const length = CONTAINER_LENGTH * METRES_PER_UNIT * scale;

  context.save();
  context.translate(x, y);
  context.rotate(-truck.trailerHeading);
  context.globalAlpha = 0.85;
  context.strokeStyle = MAP_COLORS.truck;
  context.lineWidth = 1.6 * (context.canvas.width / 400);
  context.strokeRect(-width / 2, -length / 2, width, length);
  context.restore();
}

function drawBleLayer(map, { circles = true } = {}) {
  ANCHORS.forEach((anchor, i) => {
    const point = toMapPoint(anchor);

    if (circles) {
      map.circle(point, ble.distances[i], { stroke: MAP_COLORS.ble, opacity: 0.55 });
    }

    map.circle(point, 1.1, { fill: MAP_COLORS.ble });
  });

  // Keep the dot on the map, even when the position is far outside.
  const dot = {
    x: clamp(ble.position.x, 1, MAP_WIDTH - 1),
    y: clamp(ble.position.y, 1, MAP_HEIGHT - 1),
  };

  map.circle(dot, 2.6, { fill: MAP_COLORS.ble, opacity: 0.35 });
  map.circle(dot, 1.3, { fill: '#ffffff' });
}

function drawRfidLayer(map) {
  for (const reader of READERS) {
    const { zone, name } = reader;
    const centre = toMapPoint(zone);
    const radius = zone.radius * METRES_PER_UNIT;
    const isLast = reader === rfid.last;
    const isCurrent = reader === rfid.current;

    if (isLast) {
      map.circle(centre, radius, {
        fill: MAP_COLORS.rfid,
        opacity: isCurrent ? 0.9 : 0.4,
      });
    }

    map.circle(centre, radius, { stroke: MAP_COLORS.rfid, opacity: 0.9 });
    map.text(centre, name, isCurrent ? '#2a1600' : '#ffffff', 17);
  }
}

function drawMap(canvas, layers) {
  const map = createMapDrawing(canvas);

  drawHall(map);

  if (layers.rfid) drawRfidLayer(map);
  if (layers.ble) drawBleLayer(map, layers);
  if (layers.realTruck) drawRealTruck(map);
}
