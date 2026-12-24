// The maths behind the BLE system. No 3D here, so it can be tested on its own:
//
//     node --test
//
// All distances are in metres and all signals (RSSI) in dBm.
//
// A channel describes how radio waves behave in a building:
//   oneMetre  the signal one metre away from the sender
//   fading    how fast it gets weaker: about 2 in the open, more between obstacles

// Log-distance path loss model: RSSI = oneMetre - 10 * fading * log10(distance)
function getSignalAt(distance, channel) {
  return channel.oneMetre - 10 * channel.fading * Math.log10(distance);
}

// The same formula, turned around.
function getDistanceFrom(signal, channel) {
  return 10 ** ((channel.oneMetre - signal) / (10 * channel.fading));
}

// Finds the fading of a building from links whose length is already known.
// This is the least-squares line through the point at one metre.
function calibrateChannel(links, oneMetre) {
  let sumProducts = 0;
  let sumSquares = 0;

  for (const { distance, signal } of links) {
    const spread = 10 * Math.log10(distance);

    sumProducts += spread * (oneMetre - signal);
    sumSquares += spread * spread;
  }

  return { oneMetre, fading: sumProducts / sumSquares };
}

// Finds the point that is `distances[i]` away from `anchors[i]`, for three anchors.
//
// Each anchor gives a circle: (x - xi)^2 + (y - yi)^2 = di^2
// Subtracting the first circle from the other two removes the squares, which leaves
// two straight lines. The position is where they cross.
function trilaterate(anchors, distances) {
  const [first, second, third] = anchors;
  const [d1, d2, d3] = distances;

  const a1 = 2 * (second.x - first.x);
  const b1 = 2 * (second.y - first.y);
  const c1 =
    d1 ** 2 - d2 ** 2 + second.x ** 2 - first.x ** 2 + second.y ** 2 - first.y ** 2;

  const a2 = 2 * (third.x - first.x);
  const b2 = 2 * (third.y - first.y);
  const c2 =
    d1 ** 2 - d3 ** 2 + third.x ** 2 - first.x ** 2 + third.y ** 2 - first.y ** 2;

  const determinant = a1 * b2 - a2 * b1;

  // Three anchors on one line cannot give a position.
  if (Math.abs(determinant) < 1e-9) return null;

  return {
    x: (c1 * b2 - c2 * b1) / determinant,
    y: (a1 * c2 - a2 * c1) / determinant,
  };
}

if (typeof module !== 'undefined') {
  module.exports = { getSignalAt, getDistanceFrom, calibrateChannel, trilaterate };
}
