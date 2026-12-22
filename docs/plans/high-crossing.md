# High Crossing · What the second track plan teaches us

[Iteration proposal](README.md) · [Three starter plans](starter-railways.md) · [Preview track](http://127.0.0.1:5187/?layout=bernina&track) · [Bernina Pass](../bernina.md) · [Freight study](http://127.0.0.1:5187/tools/track-study/)

Run `pnpm dev` for the local app. **Layouts → Bernina Pass → Preview track** opens the exposed railway with your saved train. **Show scenery** carries the train into the snowy scene. The preview and scenery use the same [plan](../../src/track/plan.ts) and [routes](../../src/track/drive.ts).

The separate [freight study](../../tools/track-study/) still runs a short locomotive and two wagons without reading your saves. For its portable version, run `node tools/offline.mjs --track-study` and open `.local/high-crossing.html`. The app's own offline build contains the full track and scenic modes.

## Three things to try

1. **Look down at the X.** Choose **Plan** and tap the central crossing. Choose **Other level**. Both pieces are [Märklin 24236 straights](https://www.marklin.com/products/details/article/24236). One is on the high siding at 130 mm, the other on the lower line at 34 mm. Orbit the table and the selected piece stays highlighted. A sentence like “extend this track” needs that particular instance.
2. **[Follow a terminating branch](http://127.0.0.1:5187/tools/track-study/?route=high&view=follow).** Choose **High siding**, **Go to approach** and **Follow**. The train goes above the lower line, brakes, stops and reverses with the two wagons leading. Repeat on **Short siding**. Try changing route while a wagon is over a switch. The request waits for the entire train to return to the shared line. **Go to approach** explicitly restarts a test run.
3. **[Change tracks](http://127.0.0.1:5187/tools/track-study/?route=transfer&view=plan).** Choose **Crossover**, **Go to approach** and **Plan**. The gold path takes the train from one station track to the other. Compare with **Station line** or **Passing loop**. Scrub the elevation profile to pause at a particular spot. Space plays or pauses, R reverses and 0 fits the table.

## What came from the reference

The screenshots match the arrangement of [NOCH easy TRACK St. Andreas 53620](https://www.noch.com/easy-track-railway-route-kit-st.-andreas/53620/). NOCH describes a 1∶87 H0 route kit with a minimum 2,200 × 1,610 mm footprint, a long parallel station track and two shunting tracks. The [kit description](https://www.noch.com/products/everything-to-get-started/easy-track-railway-route-kits/) distinguishes the support structure and plans from the rails to buy separately. The [support diagram and schedule](https://www.noch.com/media/e7/ea/02/1751981087/rs_24518_Anleitung_53620_St_Andreas.pdf?ts=1751981088#page=4) help identify the levels. The [Märklin C Track drawing on page 6](https://www.noch.com/media/e7/ea/02/1751981087/rs_24518_Anleitung_53620_St_Andreas.pdf?ts=1751981088#page=6) supplies the part references.

The reference has two [curved switches](https://www.marklin.com/products/details/article/24672) serving the station, two ordinary switches leading to the sidings and two [buffer stops](https://www.marklin.com/products/details/article/24977). The central X is an overpass. A train on the upper track cannot turn onto the lower line there.

**Our addition** is a crossover between the two station tracks. It replaces two [360 mm straights](https://www.marklin.com/products/details/article/24360) with two [24611 turnouts](https://www.marklin.com/products/details/article/24611) and two [24172 straights](https://www.marklin.com/products/details/article/24172). The study draws the pair to the nominal 360 × 77.5 mm pattern in [Märklin’s connection diagrams](https://static.maerklin.de/damcontent/30/2e/302ec7d7d64afb232492c7b878381e661493729997.pdf#page=58). It allows one diagonal path and its reverse. A scissors crossover would require the other diagonal, a central diamond and conflict checks.

## Where the numbers disagree

| Check | Result | Consequence |
| --- | --- | --- |
| Printed list vs drawing | The list totals 89 pieces. Our trace counts 86. It includes four [24107 curves](https://www.marklin.com/products/details/article/24107) where the list gives seven. | Reconcile against a full-size plan or physical set. Keep both counts. With our added crossover the study contains 88 physical pieces. |
| Nominal closure | Tracing on the flat misses the return connection by about 3.37 mm in X and 3.54 mm in Z, or 4.89 mm overall. | The visual preview distributes rotations smaller than 0.033° at individual joints. The nominal result remains unresolved. No manufacturer tolerance is assumed. |
| Central overpass | An illustrative 96 mm rail-to-rail difference minus an 18 mm upper track and deck assembly gives 78 mm of headroom above the lower rail. | Check the actual rolling stock, overhead equipment and swept clearances through the entire approach. |
| Other overlaps | The climbing line passes above itself at the right. The west station curve overlaps the lower line even though their centrelines miss each other. The three overlaps retain at least 76 mm of simulated headroom in our sampled check. | Check the full deck width along both approaches. Looking only for intersections between lines on a drawing would miss the west curve. The test threshold describes this preview only. |
| Ramps | The trial vertical profile peaks at 4.0% and keeps the front viaduct level. | Check the chosen train's load, traction and vertical transitions. With a 3% limit this profile would fail. |
| Running lengths | Three closed trips measure about 10.40 m, 10.28 m and 10.21 m in plan view. Two shuttles have finite ends. | These are distances along a selected path. Shared track is counted once for inventory. |

The positions, heights, deck, pier spacing and arch treatment are study choices. The model samples height over the plan distance. Physical approval would also need the effect of grades on projected lengths, connector tolerances, packaging around switch hardware, full vehicle envelopes, support placement and wiring. **Do not order from these estimates.**

## Decisions for the DIY planner

| Data to keep | Why |
| --- | --- |
| Plan revision, table polygon, scale, product system | The L-shaped cutout is a real boundary. A rectangular bounding box would allow floating track. |
| Placed piece ID, catalog ID, orientation and connection ports | Two identical products can occupy the same point in plan view. One physical switch can support more than one path. |
| Legal paths through each part, route history and occupied track | A crossing can be a bridge, an at-grade diamond or a switch connection. Only explicit connections allow a turn. A buffer ends the route. |
| Height, slope and transition length along each route | Two levels can overlap. A continuous rise and descent determine whether they can be reached. Terrain and bridge artwork must fit around this geometry. |
| Selected piece IDs, entry and exit, protected surroundings and base revision | Pointing scopes an AI edit. An ambiguous hit can offer the other level. Recheck if the route has changed since selection. |
| Source, nominal values, measured residuals and verification state | Keep a visually runnable proposal distinct from a layout that has passed physical checks. |
| Separate project references for location, era, vehicles, service and scene | Changing Japan today to the US in the 1880s should leave every connection, grade and piece ID intact. A scenery or vehicle conflict triggers a visible choice. |

[The study model](../../src/track/plan.ts) uses named paths, shared switch IDs and generated piece IDs within one fixed revision. [The driver](../../src/track/drive.ts) samples each vehicle's wheelbase on the same path. It conservatively changes the route only when all vehicles are on the common line. [Automated checks](../../tests/track-study.test.mjs) cover the preview joins, overlapping straights, track boundaries, bridges, buffer stops, reversals and complete laps.

For the catalog, replace index-based IDs with persistent instance IDs, move the geometry into serializable versioned data and validate paths independently of declaration order. Preserve existing project saves. For later AI changes, translate a sentence or a few pen strokes into a proposed change to those records. Run the same connection, fit and movement checks before showing **Apply**.
