// The numbers behind the two circuits: does every part get what it needs?
// The values come from the datasheets, always the worst case:
//   MAX3232    https://www.ti.com/lit/gpn/max3232
//   ESP8266EX  https://documentation.espressif.com/0a-esp8266ex_datasheet_en.pdf
//   CF-RU5112  https://www.koncept-l.pl/file/16901/chc5112-product-specification-en.pdf

/* ---------- Formulas ---------- */

// Copper: 0.0175 ohm for one metre of 1 mm². The current goes there and back.
const getCableLoss = ({ amps, metres, area }) => (amps * 0.0175 * 2 * metres) / area;

// What a converter takes from its input to give this output.
const getInputCurrent = ({ volts, amps, inputVolts, efficiency }) =>
  (volts * amps) / (inputVolts * efficiency);

// A linear regulator turns the voltage it takes away into heat.
const getRegulatorHeat = ({ inputVolts, outputVolts, amps }) =>
  (inputVolts - outputVolts) * amps;

// 2.15 dB is the gain of a simple dipole, which the legal limit is compared to.
const getRadiatedWatts = ({ readerDbm, antennaDbi }) =>
  10 ** ((readerDbm + antennaDbi - 2.15 - 30) / 10);

// The MAX3232 turns RS232 into the voltage of its own supply.
const getConverterLevels = (supply) => ({
  highAtLeast: supply - 0.6,
  highAtMost: supply,
  lowAtMost: 0.4,
});

/* ---------- Datasheet values ---------- */

const BOARD = {
  inputAtLeast: 4.5, // the regulator on the board needs this for 3.3 V
  inputAtMost: 5,
  logic: 3.3,
  amps: 0.5, // short peaks while Wi-Fi sends
};

const ESP8266 = {
  highFrom: 0.75 * BOARD.logic,
  lowUpTo: 0.25 * BOARD.logic,
  pinAtMost: 3.6,
  sendsHighAtLeast: 0.8 * BOARD.logic,
  sendsLowAtMost: 0.1 * BOARD.logic,
  amps: 0.17,
};

const MAX3232 = { highFrom: 2, lowUpTo: 0.8, baudAtMost: 150000 };

const RFID_READER = { voltsAtLeast: 8, voltsAtMost: 12, amps: 0.65, baud: 57600 };

const RFID_SUPPLY = {
  volts: 9,
  amps: 3,
  fuse: 2,
  stepDownVolts: 5,
  stepDownEfficiency: 0.73,
  cable: { metres: 5, area: 0.5 },
  converterVolts: BOARD.logic,
};

// The legal limit in Morocco and in Europe is 2 W for 865 to 868 MHz.
const RADIO = { readerDbm: 23, antennaDbi: 12, wattsAtMost: 2 };

const BLE_SUPPLY = {
  batteryEmpty: 3,
  batteryNormal: 3.7,
  batteryFull: 4.2,
  batteryAmpHours: 3,
  stepUpVolts: 5,
  stepUpEfficiency: 0.85,
  stepUpAmps: 2,
  protectionAmps: 3,
  chargerResistor: 1200,
  listeningAmps: 0.12, // the radio is on all the time
};

/* ---------- The checks ---------- */

const show = (value, digits = 1) => value.toFixed(digits);

function checkRfidCircuit(supply = RFID_SUPPLY) {
  const loss = getCableLoss({ ...supply.cable, amps: RFID_READER.amps });
  const readerVolts = supply.volts - loss;

  const boardAmps = getInputCurrent({
    volts: supply.stepDownVolts,
    amps: BOARD.amps,
    inputVolts: supply.volts,
    efficiency: supply.stepDownEfficiency,
  });
  const totalAmps = RFID_READER.amps + boardAmps;

  const heat = getRegulatorHeat({
    inputVolts: supply.stepDownVolts,
    outputVolts: BOARD.logic,
    amps: ESP8266.amps,
  });

  const levels = getConverterLevels(supply.converterVolts);
  const watts = getRadiatedWatts(RADIO);

  return [
    {
      title: 'Voltage at the reader',
      text: `${show(readerVolts)} V after ${supply.cable.metres} m of cable. It needs ${RFID_READER.voltsAtLeast} to ${RFID_READER.voltsAtMost} V.`,
      ok:
        readerVolts >= RFID_READER.voltsAtLeast &&
        supply.volts <= RFID_READER.voltsAtMost,
    },
    {
      title: 'Total current',
      text: `${show(totalAmps)} A at most. The fuse is ${supply.fuse} A and the supply can give ${supply.amps} A.`,
      ok: totalAmps <= supply.fuse * 0.75 && supply.fuse < supply.amps,
    },
    {
      title: 'Voltage for the ESP8266 board',
      text: `${supply.stepDownVolts} V. Its regulator needs ${BOARD.inputAtLeast} to ${BOARD.inputAtMost} V and makes ${show(heat)} W of heat.`,
      ok:
        supply.stepDownVolts >= BOARD.inputAtLeast &&
        supply.stepDownVolts <= BOARD.inputAtMost,
    },
    {
      title: 'No pin gets too much',
      text: `The converter runs on ${supply.converterVolts} V, so it can never send more. An ESP8266 pin takes ${ESP8266.pinAtMost} V at most.`,
      ok: levels.highAtMost <= ESP8266.pinAtMost,
    },
    {
      title: 'Reader to ESP8266',
      text: `High is at least ${show(levels.highAtLeast)} V (needs ${show(ESP8266.highFrom)}), low at most ${show(levels.lowAtMost)} V (limit ${show(ESP8266.lowUpTo)}).`,
      ok: levels.highAtLeast >= ESP8266.highFrom && levels.lowAtMost <= ESP8266.lowUpTo,
    },
    {
      title: 'ESP8266 to reader',
      text: `High is at least ${show(ESP8266.sendsHighAtLeast)} V (needs ${show(MAX3232.highFrom)}), low at most ${show(ESP8266.sendsLowAtMost)} V (limit ${show(MAX3232.lowUpTo)}).`,
      ok:
        ESP8266.sendsHighAtLeast >= MAX3232.highFrom &&
        ESP8266.sendsLowAtMost <= MAX3232.lowUpTo,
    },
    {
      title: 'Speed of the data',
      text: `${RFID_READER.baud} bits per second. The converter handles at least ${MAX3232.baudAtMost}.`,
      ok: RFID_READER.baud <= MAX3232.baudAtMost,
    },
    {
      title: 'Radio power',
      text: `Reader set to ${RADIO.readerDbm} dBm with a ${RADIO.antennaDbi} dBi antenna: ${show(watts)} W. The limit is ${RADIO.wattsAtMost} W.`,
      ok: watts <= RADIO.wattsAtMost,
    },
  ];
}

function checkBleCircuit(supply = BLE_SUPPLY) {
  const peakAmps = getInputCurrent({
    volts: supply.stepUpVolts,
    amps: BOARD.amps,
    inputVolts: supply.batteryEmpty,
    efficiency: supply.stepUpEfficiency,
  });

  // The TP4056 charges with 1200 divided by its resistor.
  const chargeAmps = 1200 / supply.chargerResistor;

  const heat = getRegulatorHeat({
    inputVolts: supply.stepUpVolts,
    outputVolts: BOARD.logic,
    amps: supply.listeningAmps,
  });

  const wattHours = supply.batteryAmpHours * supply.batteryNormal;
  const hours =
    (wattHours * supply.stepUpEfficiency) / (supply.stepUpVolts * supply.listeningAmps);

  return [
    {
      title: 'Voltage for the ESP32 board',
      text: `The battery gives ${supply.batteryEmpty} to ${supply.batteryFull} V and the board needs ${BOARD.inputAtLeast}. The step-up converter makes ${supply.stepUpVolts} V.`,
      ok:
        supply.stepUpVolts >= BOARD.inputAtLeast &&
        supply.stepUpVolts <= BOARD.inputAtMost,
    },
    {
      title: 'Current from the battery',
      text: `${show(peakAmps)} A at most, with an almost empty battery. The converter takes ${supply.stepUpAmps} A and the protection stops at ${supply.protectionAmps} A.`,
      ok: peakAmps <= supply.stepUpAmps && peakAmps < supply.protectionAmps,
    },
    {
      title: 'Charging',
      text: `${show(chargeAmps)} A into a ${supply.batteryAmpHours} Ah battery. Up to half of its size is gentle.`,
      ok: chargeAmps <= supply.batteryAmpHours / 2,
    },
    {
      title: 'Heat on the board',
      text: `${show(heat)} W in the regulator of the ESP32 board. It stays cool.`,
      ok: heat < 0.5,
    },
    {
      title: 'Time on one charge',
      text: `About ${Math.round(hours)} hours, because an anchor listens all the time. It can stay on the charger.`,
      ok: hours > 12,
    },
  ];
}
