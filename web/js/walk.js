// The panel that goes through the steps of BLE or RFID.

let walkStep = 0;

const getWalkStep = () => WALKS[mode].steps[walkStep];

const pictureCanvas = byId('walk-picture');
const pictureContext = pictureCanvas.getContext('2d');

/* ---------- Line with the result, for steps that need one ---------- */

let getResult = null;

function showWalkResult(getText, className) {
  getResult = getText;
  byId('walk-result').className = className;
  updateWalkPanel();
}

function hideWalkResult() {
  getResult = null;
}

/* ---------- Panel ---------- */

// Drawn a few times per second, because the numbers in it are live.
function updateWalkPanel() {
  const { picture } = getWalkStep();

  if (picture) {
    picture.draw(pictureContext);
  }

  byId('walk-result').hidden = !getResult;

  if (getResult) {
    byId('walk-result').textContent = getResult();
  }
}

function drawWalkSteps() {
  const { steps } = WALKS[mode];
  const { title, text, picture } = getWalkStep();

  byId('walk-progress').innerHTML = steps
    .map((step, i) => {
      const filled = i <= walkStep ? 'filled' : '';

      return `<button class="${filled}" data-step="${i}" aria-label="Step ${i + 1}: ${step.title}"></button>`;
    })
    .join('');

  byId('walk-title').textContent = title;
  byId('walk-text').textContent = text;
  byId('walk-back').disabled = walkStep === 0;
  byId('walk-next').textContent = walkStep === steps.length - 1 ? 'Start again' : 'Next';

  pictureCanvas.hidden = !picture;

  if (picture) {
    pictureCanvas.height = picture.height;
  }
}

function showWalkStep(step) {
  const lastStep = WALKS[mode].steps.length - 1;
  walkStep = clamp(step, 0, lastStep);

  // Only the last step of BLE fills the hall.
  if (hallIsFull) {
    fillHall(false);
    calibrateBle();
  }

  hideWalkResult();
  drawWalkSteps();
  showSignals(getWalkStep().signals);
  getWalkStep().start();
  updateWalkPanel();

  turned = 0;
  aimCamera();
}

function openWalk() {
  byId('walk-name').textContent = WALKS[mode].name;

  if (mode === 'rfid') {
    clearRfidLog();
    parkTruck(ROAD_X, 3.2);
  }

  showWalkStep(0);
}

/* ---------- Buttons ---------- */

function showNextStep() {
  const isLastStep = walkStep === WALKS[mode].steps.length - 1;

  showWalkStep(isLastStep ? 0 : walkStep + 1);
}

byId('walk-next').addEventListener('click', showNextStep);

byId('walk-back').addEventListener('click', () => {
  showWalkStep(walkStep - 1);
});

byId('walk-progress').addEventListener('click', (event) => {
  const button = event.target.closest('button');

  if (button) {
    showWalkStep(Number(button.dataset.step));
  }
});
