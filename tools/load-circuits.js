// Loads the scripts of the circuits, which are written for the browser, into Node.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const FILES = ['circuit-checks.js', 'circuit-parts.js', 'circuits.js'];

for (const file of FILES) {
  const filePath = path.join(__dirname, '../web/js', file);

  vm.runInThisContext(fs.readFileSync(filePath, 'utf8'), { filename: filePath });
}

module.exports = vm.runInThisContext(`({
  BLE_SUPPLY,
  CIRCUITS,
  ESP32_PINS,
  ESP8266_PINS,
  RFID_SUPPLY,
  checkBleCircuit,
  checkRfidCircuit,
  drawCircuit,
  getCableLoss,
  getInputCurrent,
  getRadiatedWatts,
  getRegulatorHeat,
})`);
