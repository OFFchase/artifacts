# Gaming desk wheel plugin

A desk with drawers that hides a PXN V10 racing wheel and its pedals. The wheel stays clamped to a tray that swings on parallelogram arms between a parked position behind your knees and a locked position in front of the desk edge. The pedals ride a floor sled with a hinged brace. All parts are sourced from Ozon, Wildberries or AliExpress.

## Contents

| File | What it is |
| --- | --- |
| `index.html` | Interactive 3D model (three.js r128 from cdnjs). Orbit, zoom, Work/Game animation, "See inside", tap a part for spec and marketplace links, untick a part to hide it. English or Russian (EN/RU switch; `?lang=ru` in the URL opens it in Russian). Single file, open directly in a browser. |
| `BUILD.md` | Key dimensions, cut list, hardware schedule and coordinates, condensed from the build document. |
| `parts.json` | The part catalogue used by the model: name, quantity, spec and resolved search URLs, with the Russian text under `ru` (and `query_ru`/`url_ru` where the Russian search differs). |

## Live versions

- 3D model: https://claude.ai/artifact/3NrL7Dw8cm86qpfWZS3Ag8
- Full build document with dimensioned drawings (export to PDF from the doc menu): https://claude.ai/code/artifact/08c2640f-c8a7-4618-8a8b-1c82b86fb919
- The other version of this desk, with the wheel sliding sideways along the front edge: [`gaming-wheel-side-over/`](../gaming-wheel-side-over/)
- On the SV-Мебель desk with a shelf unit, the wheel on an arm that swings between the shelf top and the desktop: [`gaming-wheel-swing-arm/`](../gaming-wheel-swing-arm/)

## Coordinates used everywhere

- `d` depth in mm toward the wall, 0 at the desk front edge (negative = in front of the desk)
- `h` height in mm from the floor
- `x` sideways in mm from the inner face of the nearest cheek

## Key geometry

- Desk 1600 × 800 × 750 mm; desktop 30 mm; pedestals 480 wide, total height 720.
- Centre module 640 wide: two 18 mm cheeks (780 × 720), back panel at d 762–780.
- Pivots on each cheek: P1 (d 420, h 650), P2 (d 420, h 580). Arms 450 mm centre to centre.
- Game: arms horizontal, platform top h 700, rim centre about h 850, tray pinned under the desktop and held by a plunger.
- Stow: arms at −124°, platform top h 327, wheel top h 617, tray held by magnetic catches.
- Gas springs 150 N, 550 mm extended, 200 stroke: T-nut (d 480, h 160) to the upper arm 120 mm from P1.
- Pedal sled travels 260 mm on 450 mm drawer slides; the brace (300 × 272) drops behind it.

The wheel model assumes a V10 base of about 270 × 230 × 180 mm with a 280 mm rim; measure the real unit before cutting.
