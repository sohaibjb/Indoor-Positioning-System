# Indoor Positioning System

GPS does not work inside buildings. This project looks at two ways to find a truck and its container in a hall: **BLE**, which calculates a position, and **UHF RFID**, which tells which gate the container passed.

2nd year engineering project, Electronic and Automatic Systems, ENSA Tangier, 2021–2022.

[![The 3D hall](web/preview.png)](web/)

## Try it in the browser

[`web/`](web/) is a 3D hall you can play with, with no build step.

- **Drive the truck** and see what each system knows about it. Fill the hall with containers, watch BLE go wrong, and calibrate it again.
- **How BLE works** and **How RFID works** explain both systems step by step.
- **Inside the box** opens the devices. The BLE board follows the real PCB layout.
- **The circuits** shows how both devices are wired. Press *Simulate* to see the current, the data and the voltages.

| Drive the truck | How BLE works |
|---|---|
| ![Both systems follow the truck](docs/page_drive.jpg) | ![Three circles meet at the truck](docs/page_ble.jpg) |

| How RFID works | Inside the box |
|---|---|
| ![The tag answers the reader](docs/page_rfid.jpg) | ![The BLE anchor opened up](docs/page_box.jpg) |

The radio signals on the page are simulated. The calculation from signal to position is real, but the errors it shows are not measurements.

## Two ways to find a container

<img src="assets/project1.png" width="560" alt="Concept image: a truck with a container in a hall with readers on the walls">

| | BLE | UHF RFID |
|---|---|---|
| What you know | A position (x, y), anywhere in the hall | Which reader saw it last, and when |
| On the container | A small sender with a battery | A flat tag with no battery |
| In the hall | Three anchors at known places | One reader for each zone |
| Before you start | A calibration of the hall | Nothing |
| Weak point | Metal and moving things change the signal | Sees nothing between two readers |

## BLE: from signal to position

```mermaid
flowchart LR
    A[Tag on the container] -->|BLE| B[Three ESP32 anchors]
    B -->|Signal strength, RSSI| C[Calibrated model]
    C -->|Three distances| D[Trilateration]
    D --> E[Position x, y on the map]
```

1. **Measure.** Three anchors measure how strong the signal of the tag is (RSSI).
2. **Calibrate.** Walls, metal and people change how fast a signal fades. The calibration finds the fading factor `n` of the hall.
3. **Calculate the distances.** `RSSI = A - 10 · n · log10(distance)`, where `A` is the signal at one metre. Turned around, it gives the distance to each anchor.
4. **Find the position.** Each distance is a circle around its anchor. The point where the three circles meet is the position (2D trilateration).

![Tag, beacons, network and server](assets/ble/ble-localization-architecture.png)

The formulas are in [`web/js/positioning.js`](web/js/positioning.js).

### The IPS-BLE board

A board for the anchors was designed in Altium Designer. It holds:

- an **ESP32-DevKitC**, with BLE and Wi-Fi
- a **battery holder** and a **TP4056** charger with a micro USB socket and two status lights
- a **DW01A** with an **8205A**, which protect the battery
- two **pin headers** for all pins of the ESP32, and a power output

| Top | Bottom |
|---|---|
| ![3D view of the top](assets/ble/top.png) | ![3D view of the bottom](assets/ble/bottom.png) |

![PCB layout](assets/ble/2d-card.png)

<details>
<summary>Schematics</summary>

![Complete schematic](assets/ble/schematique-view-card.png)

ESP32 and battery:

![ESP32 and battery](assets/ble/espandbatterie.png)

TP4056 charger:

![Battery charger](assets/ble/chargerbatterie.png)

DW01A battery protection:

![Battery protection](assets/ble/protection_batterie.png)

</details>

### The same circuit with ready-made modules

![Circuit of the BLE anchor](docs/circuit_ble.svg)

One part is new. On the board, the battery goes straight to the 5 V pin of the ESP32 board. That pin needs at least 4.5 V and the battery gives 3.0 to 4.2 V, so this version has a **step-up converter** that makes 5 V. The next version of the board should have one too.

## UHF RFID: from tag to database

```mermaid
flowchart LR
    A[Passive tag] -->|UHF| B[Reader]
    B -->|RS232| C[RS232 to TTL converter]
    C -->|TTL| D[ESP8266]
    D -->|Wi-Fi| E[Local server]
    E --> F[(Database)]
    F --> G[Map and table]
```

A fixed reader sends radio waves into its zone. They give a passive tag enough energy to send back its ID. The reader speaks RS232, so a converter brings the signal down to the level of the ESP8266, which sends the ID over Wi-Fi to a local server.

This system uses ready-made modules in fixed places, so it did not need its own board.

![The RFID system, first sketch](assets/rfid/uhf-rfid-system-architecture.png)

### The circuit

![Circuit of the RFID reader](docs/circuit_rfid.svg)

| From | To | What it carries |
|---|---|---|
| 9 V supply, through a 2 A fuse | Reader and LM2596 input | 9 V |
| LM2596 output | `Vin` of the ESP8266 board | 5 V |
| `3V3` of the ESP8266 board | `VCC` of the MAX3232 | 3.3 V |
| Reader `TXD` | MAX3232 pin 3, then `D7` | Tag IDs |
| `D8` | MAX3232 pin 2, then reader `RXD` | Commands |
| All `GND` pins | Each other | Ground |

Three things are easy to get wrong:

- **Run the MAX3232 on 3.3 V, not on 5 V.** Its output is as high as its supply, and a pin of the ESP8266 takes 3.6 V at most.
- **Do not connect 9 V to the ESP8266 board.** Its small regulator would turn almost 1 W into heat.
- **Cross the data wires.** `TXD` goes to an input and `RXD` to an output. If both plugs are female, use a male-to-male null modem adapter.

### Does it work on paper?

The worst case of each part, from its datasheet. The reader is a common long-range model, the CF-RU5112.

| Check | Value | Limit |
|---|---|---|
| Voltage at the reader, after 5 m of 0.5 mm² cable | 9 − 0.65 A × 0.35 Ω = 8.8 V | 8 to 12 V |
| Total current | 0.65 A + 0.38 A = 1.0 A | 2 A fuse, 3 A supply |
| Voltage at `Vin` | 5 V | 4.5 to 5 V |
| Heat in the regulator of the board | (5 − 3.3 V) × 0.17 A = 0.3 W | |
| MAX3232 to ESP8266, high | at least 3.3 − 0.6 = 2.7 V | at least 0.75 × 3.3 = 2.5 V |
| MAX3232 to ESP8266, low | at most 0.4 V | at most 0.25 × 3.3 = 0.8 V |
| ESP8266 to MAX3232, high | at least 0.8 × 3.3 = 2.6 V | at least 2.0 V |
| ESP8266 to MAX3232, low | at most 0.1 × 3.3 = 0.3 V | at most 0.8 V |
| Speed | 57,600 bit/s | 150,000 bit/s |
| Radio power, reader at 23 dBm with a 12 dBi antenna | 1.9 W ERP | 2 W ERP |

`D8` must be low while the ESP8266 starts. The input of the MAX3232 does not pull it up, so the board starts normally. The container is made of metal, so the tag has to be an **on-metal** type.

This is a calculation, not a measurement. Datasheets: [MAX3232](https://www.ti.com/lit/gpn/max3232), [ESP8266EX](https://documentation.espressif.com/0a-esp8266ex_datasheet_en.pdf), [CF-RU5112](https://www.koncept-l.pl/file/16901/chc5112-product-specification-en.pdf). Radio limits: [ANRT decision 07/2020](https://ib-lenhardt.com/assets/pdf/archive/SRD_Decision_N%C2%B007-2020.pdf) for Morocco and [EN 302 208](https://www.etsi.org/deliver/etsi_en/302200_302299/302208/03.04.01_60/en_302208v030401p.pdf) for Europe.

## Tests

```bash
node --test
```

The tests check the positioning formulas. They also follow every wire of both drawings and check that each part gets the right voltage.

## What is in this repository

```text
web/      the interactive 3D page
tests/    tests for the formulas and the circuits
tools/    saves the circuits as pictures for this README
assets/   schematics, PCB layout and diagrams of the project
docs/     pictures of the page and of the circuits
```

The housings of the two devices on the page are an idea. The project covers the board, not the box. The two circuit drawings were added later, together with the page.
