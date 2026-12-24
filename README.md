<div align="center">

# Indoor Positioning System

### [Open the 3D website](https://indoor-positioning-sys.vercel.app/)

<img src="assets/project1.png" width="640" alt="A truck with a container in a hall, with readers on the walls">

*2nd year engineering project, Electronic and Automatic Systems Engineering*<br>
*ENSA Tangier · 2021–2022*

</div>

## What it does

GPS does not work inside buildings. This project looks at two ways to find a truck and its container in a hall: BLE and UHF RFID.

On the [website](https://indoor-positioning-sys.vercel.app/) you can drive the truck, see what each system knows about it and look inside the devices. The circuits of both devices are there too. The radio signals are simulated.

## Two ways to find a container

| | BLE | UHF RFID |
|---|---|---|
| What you know | A position (x, y), anywhere in the hall | Which reader saw it last, and when |
| On the container | A small sender with a battery | A flat tag with no battery |
| In the hall | Three anchors at known places | One reader for each zone |
| Before you start | A calibration of the hall | Nothing |
| Weak point | Metal and moving things change the signal | Sees nothing between two readers |

## What is in this repository

```text
web/      the 3D website
assets/   schematics, PCB layout and diagrams of the project
docs/     pictures of the website and of the circuits
tests/    tests for the formulas and the circuits
tools/    saves the circuits as pictures in docs/
```
