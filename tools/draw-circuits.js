// Saves both circuits as pictures for the README. Run with: node tools/draw-circuits.js

const fs = require('node:fs');
const path = require('node:path');

const { CIRCUITS, drawCircuit } = require('./load-circuits.js');

for (const [name, circuit] of Object.entries(CIRCUITS)) {
  const file = path.join(__dirname, `../docs/circuit_${name}.svg`);
  const picture = drawCircuit(circuit, { isLive: false });

  // Without empty lines and spaces at the start of each line
  fs.writeFileSync(file, picture.replace(/\n\s*/g, '\n') + '\n');
  console.log(`Saved docs/circuit_${name}.svg`);
}
