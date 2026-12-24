// "The circuits": the drawing, the text about each part and the checks next to it.

let circuitName = 'ble';
let isSimulating = false;

const FIRST_PART = { ble: 'esp32', rfid: 'esp8266' };

/* ---------- Parts ---------- */

function selectCircuitPart(name) {
  const { title, text } = CIRCUITS[circuitName].parts[name];

  byId('circuit-part-title').textContent = title;
  byId('circuit-part-text').textContent = text;

  for (const part of byId('circuit-drawing').querySelectorAll('.part')) {
    part.classList.toggle('selected', part.dataset.part === name);
  }
}

byId('circuit-drawing').addEventListener('click', (event) => {
  const part = event.target.closest('.part');

  if (part) selectCircuitPart(part.dataset.part);
});

byId('circuit-drawing').addEventListener('keydown', (event) => {
  const part = event.target.closest('.part');

  if (part && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    selectCircuitPart(part.dataset.part);
  }
});

/* ---------- Checks ---------- */

function drawChecks() {
  const { check, note } = CIRCUITS[circuitName];

  byId('check-list').innerHTML = check()
    .map(
      ({ title, text, ok }) => `
        <li class="${ok ? 'right' : 'wrong'}">
          <b>${title}</b>
          <span>${text}</span>
        </li>`,
    )
    .join('');

  byId('circuit-note').textContent = note;
}

/* ---------- Simulation ---------- */

// Shows the current in the wires and the voltages. The numbers are calculated, see
// circuit-checks.js.
function setSimulation(running) {
  isSimulating = running;

  byId('circuit-drawing').classList.toggle('running', running);
  byId('simulate-button').setAttribute('aria-pressed', running);
  byId('simulate-button').textContent = running ? 'Stop' : 'Simulate';
}

byId('simulate-button').addEventListener('click', () => setSimulation(!isSimulating));

/* ---------- Opening and changing the circuit ---------- */

function showCircuit(name) {
  circuitName = name;

  byId('circuit-ble').setAttribute('aria-selected', name === 'ble');
  byId('circuit-rfid').setAttribute('aria-selected', name === 'rfid');
  byId('circuit-drawing').innerHTML = drawCircuit(CIRCUITS[name]);

  selectCircuitPart(FIRST_PART[name]);
  drawChecks();
}

byId('circuit-ble').addEventListener('click', () => showCircuit('ble'));
byId('circuit-rfid').addEventListener('click', () => showCircuit('rfid'));

function openCircuit() {
  setSimulation(false);
  showCircuit(circuitName);
}
