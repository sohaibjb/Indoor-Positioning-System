// Everything that travels through the air or a cable: rings, waves and data packets.

const signalGroup = new THREE.Group();
hall.add(signalGroup);

function createSignalMaterial(color, opacity) {
  return new THREE.MeshBasicMaterial({
    color: toLinear(color),
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

const flatRingGeometry = new THREE.RingGeometry(0.88, 1, 40);

function removeSignal(mesh) {
  signalGroup.remove(mesh);
  mesh.material.dispose();
}

// A ring that grows around a point, like the signal of a BLE tag.
async function sendRing(position, color, radius = 2.4, duration = 1300) {
  const ring = new THREE.Mesh(flatRingGeometry, createSignalMaterial(color, 0.8));

  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(position);
  signalGroup.add(ring);

  await animate(
    duration,
    (t) => {
      ring.scale.setScalar(0.15 + (radius - 0.15) * t);
      ring.material.opacity = 0.85 * (1 - t);
    },
    easeOut,
  );

  removeSignal(ring);
}

// A ring that flies from one point to another, like the beam of a reader.
async function sendWave(from, to, color, duration = 700, width = 0.55) {
  const wave = new THREE.Mesh(flatRingGeometry, createSignalMaterial(color, 0.9));

  wave.position.copy(from);
  wave.lookAt(to);
  signalGroup.add(wave);

  await animate(
    duration,
    (t) => {
      wave.position.lerpVectors(from, to, t);
      wave.scale.setScalar(0.15 + (width - 0.15) * t);
      wave.material.opacity = 0.9 * (1 - t * 0.6);
    },
    linear,
  );

  removeSignal(wave);
}

const packetMaterials = {
  ble: createGlow(PAINT.ble, 0.7),
  rfid: createGlow(PAINT.rfid, 0.6),
};

// A small block that hops along some points, carrying data.
async function sendPacket(points, system, speed = 9, size = 0.26) {
  const packet = addBox(signalGroup, [size, size, size], packetMaterials[system]);

  packet.position.copy(points[0]);

  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i];
    const to = points[i + 1];
    const length = from.distanceTo(to);
    const hop = Math.min(0.9, length * 0.22);

    await animate(
      Math.max(180, (length / speed) * 1000),
      (t) => {
        packet.position.lerpVectors(from, to, t);
        packet.position.y += Math.sin(t * Math.PI) * hop;
        packet.rotation.y = t * Math.PI;
      },
      linear,
    );
  }

  await animate(140, (t) => packet.scale.setScalar(size * (1 - t)));
  signalGroup.remove(packet);
}

/* ---------- Dotted lines ---------- */

const DOTS_PER_LINE = 18;

// A line of small blocks that flow from one point to another.
function createDottedLine(color) {
  const material = createGlow(color, 0.6);
  const dots = [];

  for (let i = 0; i < DOTS_PER_LINE; i++) {
    const dot = addBox(signalGroup, [0.1, 0.1, 0.1], material);

    dot.castShadow = false;
    dot.receiveShadow = false;
    dot.visible = false;
    dots.push(dot);
  }

  return {
    show(from, to, time) {
      dots.forEach((dot, i) => {
        const progress = ((i + time * 1.6) % DOTS_PER_LINE) / DOTS_PER_LINE;

        dot.visible = true;
        dot.position.lerpVectors(from, to, progress);
      });
    },

    hide() {
      dots.forEach((dot) => (dot.visible = false));
    },
  };
}

/* ---------- Flat shapes on the floor ---------- */

// Cuts shapes off at the edge of the hall.
const hallEdges = [
  new THREE.Plane(vector(1, 0, 0), HALL_X),
  new THREE.Plane(vector(-1, 0, 0), HALL_X),
  new THREE.Plane(vector(0, 0, 1), HALL_Z),
  new THREE.Plane(vector(0, 0, -1), HALL_Z),
];

function createFloorCircle(color, height, { fill, line }) {
  const group = new THREE.Group();

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1, 72),
    createSignalMaterial(color, fill),
  );

  // Drawn again for every size, so the line always has the same width.
  const edge = new THREE.Mesh(
    new THREE.RingGeometry(0.98, 1, 96),
    createSignalMaterial(color, line),
  );

  for (const mesh of [disc, edge]) {
    mesh.rotation.x = -Math.PI / 2;
    mesh.material.clippingPlanes = hallEdges;
    group.add(mesh);
  }

  edge.position.y = 0.01;
  group.position.y = height;
  signalGroup.add(group);

  let drawnRadius = 0;

  return {
    group,
    disc,
    edge,

    setRadius(radius) {
      if (Math.abs(radius - drawnRadius) < 0.02) return;

      drawnRadius = radius;
      disc.scale.setScalar(radius);
      edge.geometry.dispose();
      edge.geometry = new THREE.RingGeometry(Math.max(0.01, radius - 0.09), radius, 96);
    },
  };
}

/* ---------- Marker for the calculated position ---------- */

function createMarker() {
  const marker = new THREE.Group();
  const blue = createGlow(0x1488e0, 0.25);

  // A pin made of blocks that points at the floor
  addBox(marker, [0.16, 0.24, 0.16], blue, [0, 0.12, 0]);
  addBox(marker, [0.36, 0.2, 0.36], blue, [0, 0.34, 0]);
  addBox(marker, [0.6, 0.2, 0.6], blue, [0, 0.54, 0]);
  addBox(marker, [0.8, 0.56, 0.8], blue, [0, 0.92, 0]);
  addBox(marker, [0.6, 0.16, 0.6], blue, [0, 1.28, 0]);
  addBox(marker, [0.34, 0.3, 0.84], PAINT.white, [0, 0.92, 0]);
  addBox(marker, [0.84, 0.3, 0.34], PAINT.white, [0, 0.92, 0]);

  marker.visible = false;
  signalGroup.add(marker);

  return marker;
}
