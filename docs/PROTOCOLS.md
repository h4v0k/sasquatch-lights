# Bluetooth protocols

Both protocols come from open-source integrations, not from havok's hardware. Treat them as the starting assumption and confirm with `tools/lights-test.html` (live at https://67sasquatch.us/lights-test, Chrome on Android) on install day.

All UUIDs below are 16-bit shorthand for `0000XXXX-0000-1000-8000-00805f9b34fb`. All writes are **write without response**. Leave ~100–300 ms between writes to the same box.

## ELK-BLEDOM family (Opt7 boxes, VERIFIED 2026-10-25)

Confirmed on havok's car with the Web Bluetooth tester (Chrome, Android 10). All three boxes advertise as `ELK-BLEDOB xx`, expose service `fff0` with `fff3` [read, write, write-no-response] and `fff4` [read, notify], and run the full red/green/blue/white/off test with the generic ELK commands (the other ELK variants also work; the box ignores the filler bytes).

| Advertised name | Zone |
|---|---|
| ELK-BLEDOB F7 | Grille |
| ELK-BLEDOB 4B | Engine bay |
| ELK-BLEDOB E7 | Underglow |

Gotcha: color commands do nothing while the box is off. Always send power-on right after connecting, before any color. A box takes one connection at a time; OPT7 PLUS on another phone will hold it.

### Original notes

Source: Home Assistant integration [dave-code-ruiz/elkbledom](https://github.com/dave-code-ruiz/elkbledom) v1.6.5 (`models.json`, `elkbledom.py`, `model.py`).

- Advertised names: `ELK*`, `MELK*`, `LEDBLE*`, `LED-*`, `JACKYLED*`, `XROCKER*`, `DMRRBA*`.
- Service `fff0`, write `fff3`, notify `fff4` (ELK/MELK). LEDBLE / LED- / JACKYLED / XROCKER use `ffe1`.
- Frame: 9 bytes, `7e … ef`. `i` = brightness 0–100. RGB 0–255.
- No handshake, except MELK: send `7e 07 83`, wait 1 s, `7e 04 04`, wait 1 s.
- State can't be read back reliably (the integration doesn't parse notifications). The app keeps its own state.

| Variant | Power on | Power off | Color | Brightness |
|---|---|---|---|---|
| ELK-BLEDOM (generic) | `7e 00 04 f0 00 01 ff 00 ef` | `7e 00 04 00 00 00 ff 00 ef` | `7e 00 05 03 r g b 00 ef` | `7e 00 01 i ff 00 ff 00 ef` |
| ELK-BLEDOM (handle 13) | `7e 04 04 f0 00 01 ff 00 ef` | `7e 04 04 00 00 00 ff 00 ef` | `7e 07 05 03 r g b 0a ef` | `7e 04 01 i 01 ff 02 01 ef` |
| ELK-BLEDOB / BLEDOM0E | `7e 07 04 ff 00 01 02 01 ef` | `7e 07 04 00 00 00 02 01 ef` | `7e 07 05 03 r g b 0a ef` | `7e 04 01 i 01 ff 02 01 ef` |
| ELK-BLEDDM | `7e 04 04 f0 00 01 ff 00 ef` | `7e 04 04 00 00 00 ff 00 ef` | `7e 00 05 03 r g b 00 ef` | `7e 04 01 i ff 00 ff 00 ef` |
| ELK-BTC | `7e 00 04 f0 00 01 ff 00 ef` | `7e 00 04 00 00 00 ff 00 ef` | `7e 00 05 03 r g b 0a ef` | `7e 00 01 i 00 00 00 00 ef` |
| MELK | `7e 00 04 01 00 00 00 00 ef` | `7e 00 04 00 00 00 ff 00 ef` | `7e 00 05 03 r g b 00 ef` | `7e 04 01 i ff 00 ff 00 ef` |
| LEDBLE (`ffe1`) | `7e 00 04 01 00 00 00 00 ef` | `7e 00 04 00 00 00 ff 00 ef` | `7e 00 05 03 r g b 00 ef` | `7e 04 01 i ff 00 ff 00 ef` |
| LED- / JACKYLED (`ffe1`) | `7e 04 04 01 ff ff ff 00 ef` | `7e 04 04 00 00 00 00 00 ef` | `7e 07 05 03 r b g 00 ef` (r, b, g order) | `7e 04 01 i ff ff ff 00 ef` |

Effects exist (`7e 00 03 v 03 00 00 00 ef`, speed `7e 00 02 v 00 00 00 00 ef`, IDs in the integration's `definitions.json`, e.g. crossfade red = 0x8b) but are out of scope for v1.

## HappyLighting / Triones (Heritage X taillights, VERIFIED 2026-10-25)

Confirmed on the car: each taillight is its own controller, advertising as `Dream-xxxx`, with service `ffd5` / write `ffd9` [write, write-no-response] and `ffd0` / notify `ffd4`. Full red/green/blue/white/off test passed on both with the standard Triones commands (`cc 23 33` on, `56 r g b 00 f0 aa` color, `cc 24 33` off).

| Advertised name | Zone |
|---|---|
| Dream-F231 | Taillights (left) |
| Dream-24BB | Taillights (right) |

The Taillights zone drives both controllers together. Headlights are not installed (havok kept stock headlights).

### Original notes

Sources: [sysofwan/ha-triones](https://github.com/sysofwan/ha-triones) (`triones.py`, `const.py`) and [8none1/pytrionesmqtt](https://github.com/8none1/pytrionesmqtt). The upstream reference (madhead/saberlight `protocols/Triones/protocol.md`) couldn't be fetched.

- Advertised names: `Triones*`, `LEDBLE*` (QHM / Dream~ / Flash prefixes unconfirmed).
- Service `ffd5`; write `ffd9` (ha-triones also accepts `ffe9`); notify `ffd4` (or discovered at runtime from `ffd0 / ffe0 / ffe4`).
- "Fire and forget": the device doesn't acknowledge writes.

| Function | Bytes |
|---|---|
| Power on | `cc 23 33` |
| Power off | `cc 24 33` |
| Color | `56 r g b 00 f0 aa` |
| White channel | `56 00 00 00 ww 0f aa` |
| Built-in mode | `bb mm ss 44` (mm 0x25–0x38, ss speed 0x01–0xff, higher = slower) |
| Status query | `ef 01 77` |

There is no brightness command for RGB: scale r, g, b by brightness before sending.

Status reply (12 bytes, on notify): `66 04 PP MM 20 SS RR GG BB WW 03 99` — PP `23` on / `24` off, MM mode, SS speed, RR GG BB color, WW white. Use it to sync the app with the box after connecting.

## Name collision
`LEDBLE*` matches both families. Default to ELK for LEDBLE and let the user switch per device.

## Interior ambient (NOT YET KNOWN, added 2026-11-29)

Ambient kit going in 2026-11-30; the installer picks the brand (not Opt7). The zone already exists in the app (`interior`, listed in `PLANNED_ZONES`), so it shows in Garage, modes and the Builder with no controller.

After install:
1. Scan with `tools/lights-test.html` (or nRF Connect) and note the advertised name, services and write characteristic.
2. If it matches an existing driver (ELK, Triones, MELK, LEDBLE, LED-), assign it to Interior in Setup and add it to `KNOWN_CONTROLLERS`.
3. If not, capture the vendor app's writes (Android HCI snoop log → Wireshark), add a driver in `src/protocol/`, and test it here.
4. Then drop `interior` from `PLANNED_ZONES`.

Some ambient kits are addressable/multi-zone (dash, doors, footwells on separate channels). If so, decide then whether Interior stays one zone or splits.

## Built-in patterns (interior only, added 2026-12-03)

One shared list in `src/protocol/patterns.ts`, so every controller on the Interior zone runs the same pattern. Single-color patterns use the zone's color rounded to the seven built-in colors (red, green, blue, yellow, cyan, magenta, white; same order in both families).

| Pattern | ELK effect (`7e 00 03 MM 03 00 00 00 ef`) | Triones (`bb MM SS 44`) |
|---|---|---|
| Breathe (color) | `8b`–`91` | `26`–`2c` |
| Color fade | `8a` | `25` |
| Color jump | `88` | `38` |
| Flash (color) | `96`–`9c` | `31`–`37` |
| Rainbow flash | `95` | `30` |

ELK speed: `7e 00 02 SS 00 00 00 00 ef`, 0–100. Triones SS: `01` fastest, capped at `80` slowest. Unverified on the interior boxes: if a pattern does nothing or the wrong thing, check the vendor app's writes and fix the table.
