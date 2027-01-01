# Bernina Pass · A winter railway on High Crossing

[All layouts](http://127.0.0.1:5187/?layouts) · [Bare track](http://127.0.0.1:5187/?layout=bernina&track) · [Ride the train](http://127.0.0.1:5187/?layout=bernina&view=follow) · [Build](http://127.0.0.1:5187/?layout=bernina&build)

Use `pnpm dev` for the local links. The same query strings work after the name of the portable HTML file.

![The Allegra at the front of the Swiss train crossing the viaduct in winter](../src/start/media/bernina-window.jpg)

## Try it in two minutes

1. On the start page, scroll to **Bernina Pass** and choose **Plan**. Lift the railway into view with **Side**, or pick **From above** to see how the two branches meet.
2. Select **Crossover** and **Trace route**. Drag the marker along the elevation profile. At the centre of the X, tap a rail and use **Other level**. There is no junction there. The change between lines takes place at the station.
3. Choose **Play**. In the overhead view, compare the exposed supports with the snowy banks and masonry viaduct. Switch to **Follow** and step forward three vehicles from the Allegra cab to the first panorama car. Use **Plan** to return to the bare table.
4. Choose **High siding**. If the panel says **Next route**, the last vehicle still needs to clear the switches. Let the train run or press **Go to approach** to reposition it. A siding run stops and reverses automatically.
5. Choose **Build** to replace the engine, assemble a different train or add scenery. Click a skier on the table to move or turn it. **Restore starting layout** only resets the active layout.

| View | What to look for |
| --- | --- |
| [Viaduct](http://127.0.0.1:5187/?layout=bernina&view=bridge&still) | Snow-capped parapets, a mountain stream and the raised railway. Press Space to start. |
| [First-class panorama car](http://127.0.0.1:5187/?layout=bernina&view=follow&car=3&s=161&still) | Curved glazing, small tables, upholstered seats and travelers. The camera follows the fourth vehicle in your saved train. |
| [Alp Grüm](http://127.0.0.1:5187/?layout=bernina&view=platform&route=bypass&s=753&still) | The platform clock, destination board and passengers on the passing loop. |
| [Ski run](http://127.0.0.1:5187/?layout=bernina&view=piste&still) | Slalom gates, skiers, cable cars, hillside chalets and snowy firs. |
| [Table](http://127.0.0.1:5187/?layout=bernina&view=layout&still) | A 2.20 × 1.61 m L-shaped model railway. Orbit, zoom and pan to examine both levels. |

## Trains and scenery

The starter train has a three-part red Allegra, a first-class panorama car and a second-class panorama car. The lead car is an engine in the editor. Its centre and driving cars can be moved like other wagons. The transparent saloons use a single seat on one side and two on the other in first class, with pairs on both sides in second class.

| Suggested service | Assemble it in Build |
| --- | --- |
| Bernina tourist service | Allegra ABe 8/12 + Allegra center car + Allegra driving car + Bernina Panorama 1 + Bernina Panorama 2 |
| Regional | RhB Ge 4/4 III + two or more RhB Regio cars |
| InterCity | SBB Re 460 + SBB IC2000 double-deck coaches |

These are visual combinations from a shared catalog. A short mixed train can enter a siding even if it straddles the last switch. The route stays locked until the whole train is clear. The editor checks overall length against the common approach.

The station, seven chalets, eight skiers and four winter passengers are individual placed copies. Seated travelers inside the panorama cars are part of the coach models. Ski gates, the cableway, benches, platform and permanent landscaping stay fixed. Snow is part of the ground, roofs and vegetation. There is no precipitation or moving lift, and the figures hold their poses.

## One railway in two views

- The [starter project](../src/railway/projects.ts) pairs a track with a place, era, service and save key. The [track plan](../src/track/plan.ts) contains no location or era. The two current landscapes are hand-tuned for their respective tracks. Swapping the entire setting independently is planned in [iteration 1D](plans/README.md).
- [Track preview](../src/track/study.ts) uses one millimetre per unit. It draws exposed supports, enables rail picking and shows the height profile. [Bernina Pass](../src/alps/scene.ts) uses full-sized metres. [The conversion](../src/track/running.ts) maps 1 model mm to 0.087 scene metres and adjusts for table centre and rail level.
- Both views use [the same driver](../src/track/drive.ts) and [train models](../src/vehicles/train.ts). The leading buffer is the common position reference. Axles and bogies sample the path along the grade. Three circuits and two reversing shuttles share sections. The train can only change routes where all its vehicles are on the common approach.
- Plan takes over the train of the railway with its position, direction, route, pending choice, speed and pause. Both stay open on one page. Somebody who moves, turns or stops the train in Plan finds it like that in Play. After only looking at the plan, it goes on from where it was. On Manual, and where a parked train is in the way, Plan changes nothing. The preview's half-speed and double-speed controls affect preview playback only. The address can say the same things (`route`, `front`, `reverse`, `paused`), so that a link opens at a certain place.
- Applied edits and variants live in browser storage under `layoutyard.bernina.v1` or `falkenried.layout.v1`. Reopening a project reads its last committed train and scenery. The bare table reads the train only. A fresh browser profile uses the default trains shown above.
- The web build loads one active scene. The start page shows pictures and clips [captured from the actual scenes](interface.md#pictures-and-clips). The railway builds all geometry, lettering, snow and materials locally with Three.js.
- [Follow](../src/alps/follow.ts) uses the selected car’s distance along the route. The camera rides low over the viaduct, eases up before the rock cutting and holds its angle through the pass. A fir, an overhead bridge or a building you placed may briefly cross the view. Scroll or pinch to zoom. Drag to choose your own angle. Press **2** or choose **Follow** to restore the automatic view.

## Reproducing the checks

Run `pnpm test` to check the Follow camera on all five routes. The tests limit the speed and acceleration of the tilt at 60 km/h, compare the angles where routes join and check the view across the terrain from the locomotive and first-class coach.

After `pnpm build`, run `pnpm check:bernina --shots --lap`. It opens Chrome with a clean profile, switches between both starters, checks the track and scene handoff, edits rolling stock and scenery and repeats the offline flow with network requests blocked. The lap check follows the lead vehicle on the station circuit at a scale 60 km/h and samples positions from the route map.

On 22 December 2026, Chrome 159 on the local Apple M2 averaged 60 frames per second over one circuit in Follow at a 1360 × 875 viewport. The 95th percentile frame time was 17 ms. A separate short sample of the entire table at 1440 × 932 with a 2× display scale averaged about 53 frames per second. These are local results with a fresh project. The browser checks at phone widths exercise touch and layout only. They do not measure mobile hardware.

## What the miniature represents

The railway combines the [High Crossing geometry study](plans/high-crossing.md) with an imagined winter scene inspired by the [Bernina line](https://www.rhb.ch/en/news/tips-bernina-line/). Landmark placement, timetable, service combinations, dimensions and markings are illustrative. The real [RhB network uses 1,000 mm gauge](https://www.rhb.ch/en/portrait/key-figures/infrastructure/). This H0 preview adapts its trains to the application's shared 16.5 mm model track so you can mix stock. Physical curve clearance, deck height, turnout closure, traction, wiring and actual part counts still require verification. Do not order parts from the scene.

The model silhouettes draw on [RhB panorama coaches](https://www.rhb.ch/en/charter-rides/panoramic-cars/), [Allegra](https://bahnbilder.ch/61700), [RhB Ge 4/4 III](https://bahnbilder.ch/34027), [SBB Re 460](https://bahnbilder.ch/59002?menu=travelogues) and [SBB IC2000](https://www.sbb.ch/en/travel-information/services-on-train/our-trains/ic2000-alt.html). Paint, roofs, windows, interiors and running gear are generated in the [Swiss vehicle modules](../src/vehicles/swiss.ts). No reference photography is shipped with the models.
