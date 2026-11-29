# Swing-arm wheel desk

The SV-Мебель desk with a shelf unit, where the PXN V10 wheel rides a steel arm that swings in the gap between the shelf top and the desktop. In work mode the arm lies along the shelf and the wheel is parked over the shelf's free end. In game mode the arm turns 90° out under the desk's right edge, and the wheel's plate rests on top of the desktop, centred on it and pinned. All parts are sourced from Ozon, Wildberries or AliExpress.

## Contents

| File | What it is |
| --- | --- |
| `index.html` | Interactive 3D model (three.js r128 from cdnjs). Orbit, zoom, Work/Game animation, "See under the desktop", "Flip desk" (mirrors the whole desk and swaps left and right in the text; it opens with the shelves and the wheel on the right and remembers your choice), tap a part for its spec and where to buy it, untick a part to hide it. Includes the 13-step assembly guide (each step turns the model to its parts) and the full shopping list. English or Russian (EN/RU switch; `?lang=ru` opens it in Russian). Single file. |
| `BUILD.md` | Key geometry, cut list, positions, shopping list and assembly guide as text. |
| `parts.json` | The part catalogue, shopping list and assembly steps used by the model, with resolved marketplace search URLs and the Russian text under `ru` (`query_ru`/`url_ru` where the Russian AliExpress search differs). |

## Live version

- 3D model: https://claude.ai/artifact/B8fJXPzPPZZFAWB9YrWg2f

## Other versions

- Wheel sliding sideways along the front edge of a pedestal desk: [`gaming-wheel-side-over/`](../gaming-wheel-side-over/)
- Wheel swinging out from under a pedestal desk: [`gaming-wheel-under-desk/`](../gaming-wheel-under-desk/)

## Coordinates used everywhere

These docs describe the desk the way the page opens: shelf unit's free end and the wheel on the right. For the mirrored desk, read left for right; the numbers stay the same.

- `x` along the wall in mm from the shelf unit's right end
- `d` in mm out from the wall into the room
- `h` height in mm from the floor

Game-mode positions of moving parts are given as they sit in game mode; work mode is the same assembly turned 90° about the pivot.

## Key geometry

- Shelf unit 800 × 260 × 700 against the wall. Desktop 1050 × 460, taken as 16 mm thick, top at h 740, running out from the wall over x 340 to 800, so the right 340 mm of shelf top stays free and there is a 24 mm gap under the desktop. Leg 460 × 740 at the far end.
- Pivot: M12 bolt through the shelf top at x 480, d 225. Arm: steel flat bar 50 × 10, 500 long, at h 702 to 712, 380 mm from pivot to riser.
- Game: arm pointing out under the desk edge toward x 300, d 560. Four Ø16 × 30 spacers stand 7 mm outside the desk edge and carry the plate (h 743 to 767) on top of the desktop. V10 base front flush with the desk's right edge, centred at d 525, the middle of the desktop. Rim centre about h 917. An M12 index plunger pins the plate into an M10 insert at x 595, d 525.
- Work: arm along the shelf top toward x 145, d 45. The plate rests on the pivot, a glide under the arm tip and a 40 mm parking block at the shelf's right end. The base sits at x 45 to 315, d 85 to 315, rim facing the wall 30 mm off it.
- The swing sweeps the gap between the shelf top and the desktop. Any factory spacer or fitting there has to move outside the swept zone (shown in the model).

The model assumes a V10 base of about 270 × 230 × 170 mm with a 280 mm rim, and the desk sizes from the product photo. Measure yours before drilling.
