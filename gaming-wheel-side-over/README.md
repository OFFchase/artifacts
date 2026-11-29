# Sliding wheel desk

A desk with drawers where the PXN V10 wheel slides sideways along the front edge: parked at the right end for work, pinned at the centre for gaming. The wheel sits on a plywood sled that always rests on the desktop, so the desk carries its weight and the force feedback; an HGR20 linear rail under the front edge only keeps it running straight. The pedals ride a floor sled with a hinged brace. All parts are sourced from Ozon, Wildberries or AliExpress.

## Contents

| File | What it is |
| --- | --- |
| `index.html` | Interactive 3D model (three.js r128 from cdnjs). Orbit, zoom, Work/Game animation, "See inside", "Flip desk" (mirrors the whole desk so the wheel parks at the left end, swaps left and right in the text and remembers your choice), tap a part for its spec and where to buy it, untick a part to hide it. Includes the 14-step assembly guide (each step turns the model to its parts) and the full shopping list. English or Russian (EN/RU switch; `?lang=ru` opens it in Russian). Single file. |
| `BUILD.md` | Key geometry, cut list, shopping list and assembly guide as text. |
| `parts.json` | The part catalogue, shopping list and assembly steps used by the model, with resolved marketplace search URLs and the Russian text under `ru` (`query_ru`/`url_ru` where the Russian AliExpress search differs). |

## Live version

- 3D model: https://claude.ai/artifact/PTrauUVJzeU96M68Zhy3ox
- The other version of this desk, with the wheel swinging out from under it: [`gaming-wheel-under-desk/`](../gaming-wheel-under-desk/)
- On the SV-Мебель desk with a shelf unit, the wheel on an arm that swings between the shelf top and the desktop: [`gaming-wheel-swing-arm/`](../gaming-wheel-swing-arm/)

## Coordinates used everywhere

- `x` sideways in mm from the desk's left end
- `h` height in mm from the floor
- `d` depth in mm toward the wall, 0 at the desk front edge (negative = in front of the desk)

## Key geometry

- Desk 1600 × 800 × 750 mm; desktop 30 mm; pedestals 480 wide, 720 tall, set 40 mm back, 640 mm apart.
- Profile 2020 and HGR20 rail under the front edge from x 570 to 1570; two HGW20CC carriages 300 mm apart under an 8 mm plate.
- Wheel sled 420 × 340, top at h 777, front flush with the desk edge; game centre x 800, parking centre x 1340 (54 cm of travel), each set by an end stop.
- Two M12 index plungers lock the sled into M10 inserts in the desktop at both spots.
- Rim centre about h 927, roughly 3 cm higher than a V10 clamped straight to a desk.
- Pedal sled travels 264 mm on 450 mm slides on the pedestals' inner walls; the brace (300 × 272) drops behind it.

The model assumes a V10 base of about 270 × 230 × 180 mm with a 280 mm rim; measure the real unit before drilling.
