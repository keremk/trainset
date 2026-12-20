# Vertical slice review

**Working hypothesis.** Three.js, procedural models and a few custom shaders can demonstrate the character of a high-detail model train from a moving browser camera. The test here is visual plausibility and handling, with a second decision still to come about production models and verified dimensions.

[Open the interactive comparison](comparison.html) or [start the local scene](http://127.0.0.1:5187/).

![A close view of the current green engine, steel rims, coupling rods and boiler pipes](images/wheels.jpg)

## What is actually rendered

The scene contains a steam tank engine, a tank wagon, a covered goods van and a passenger coach on one continuous loop. A loaded timber wagon stands on a scenic siding. The station, cottages, sawmill, two bridges, stream, woodland, workshop background and painted figures are all generated locally. People remain stationary.

The opening image in the [shader presentation](../shaders-for-a-model-railway.html) was AI-generated concept art. Every image in the comparison labelled as a build is a screenshot of the real scene. The artwork appears alongside the results solely for reference. It is never mapped onto a train or used as scenery.

### What changed after the first build

| Area | How to inspect it |
| --- | --- |
| Chassis | Pause and zoom to a driving wheel. Each wheel has a steel tyre, flange, cast spokes, counterweight and crank pin. Resume slowly to follow the connecting rod and crosshead. |
| Boiler | Orbit across the front. Look for individual smokebox dogs, hinge straps, valve bodies, pipe unions, turned lip and low lamps. The long reflections move across the metal as the viewpoint changes. |
| Cab | Orbit to the back. The open windows have actual holes, with controls, gauges and a pile of individually shaped coal behind the side panels. |
| Tank wagon | Follow the tanker and look along the body. The end caps join the barrel continuously. A ladder, catwalk, valves, tensioning rods and clamps sit above the sprung frame. |
| Goods van and coach | Check the door tracks, grained boards, louvers, curtains, seats, open balconies and end steps. A drawbar bridges the changing angle between adjacent frames. |
| Layout | Compare the polished rail head with the weathered side of the rail. Small stones rise above the textured ballast. The platform has separate masonry courses and a timber bench shelter. |

The initial local Git revision is `c36e534`. The first five comparisons use 1,728 × 1,080 browser viewports, hidden controls, the same fixed camera coordinates and the same distance along the route. The revised stills include the pause refinement pass.

### Dithering in motion

[Drag the divider across the moving tank wagon](comparison.html#motion). The sixth comparison shows the rendering update on the rebuilt model. Both images are lossless browser captures from a 1,280 × 800 viewport at 20 km/h. The test clock advances 960 ms with the engine starting at 37.3 metres. Both captures put its map marker at X −3.46, Z 33. The simulation is running in both frames, so the still refinement pass is inactive.

The earlier random sampling pattern left visible dots on the curved tank and behind its ladder. The new lens uses a stable sampling pattern and prefiltered versions of the scene for out-of-focus areas. A [separate contact pass](../src/shaders/contact.glsl) estimates crevice shadows and a depth-aware filter softens them. The final image has no added screen grain. Tiny printed transfers preserve partial coverage at the edges of letters. Material grain fades as the underlying features become too small to resolve.

For a spot check, compare [the earlier frame](images/motion-first.png) with [the corrected frame](images/motion.png). On two smooth patches, take the difference between each 8-bit grey value and the average of its four direct neighbours. The root mean square of that difference fell from 2.52 to 0.57 on the left and from 2.10 to 0.62 on the right. The sample rectangles start at (490, 307) and (620, 322) from the top left and measure 48 × 115 and 60 × 63 pixels respectively. This measures small-scale contrast on the paint. It does not measure overall fidelity or motion between frames.

![A frame captured with the engine in motion at the station](images/on-the-move.png)

## Rendering choices

**Procedural geometry.** Lathed profiles make smooth boilers, tank ends, wheels and chimney rims. Reusable components provide buffers, rivets, cab glazing, roofs and brake hardware. The route and track mesh sample the same path. A fixed seed keeps the scenery stable between visits.

**Surface shading.** Three.js standard materials handle reflection, roughness, metallic response and shadows. A procedurally lit reflection scene adds long highlights like workshop windows reflected in lacquer. [The finish shader](../src/shaders/lacquer.glsl) adds small colour, gloss and normal changes in local coordinates so the finish moves with each part.

**Water.** [The wave functions](../src/shaders/waves.glsl) adapt `waterDispersion` and `waterWaveD` from [gokayfem’s water module](https://github.com/gokayfem/shader-skills/blob/6b5b79a60355a65126fede68501b22306bfc43be/skills/shader-art-coding/glsl/water.glsl). Several waves perturb the water’s surface normal. There is no physical river simulation. The [MIT notices](../public/third-party.txt) ship with both builds.

**Lens.** [The screen shader](../src/shaders/lens.glsl) reads scene colour and depth. It estimates crevice shading, softens surfaces away from the focused distance, adds a vignette and maps the light to the display. At dusk it reconstructs surface positions to place warm light under the station lamps and in front of the engine. These are inexpensive approximations and do not simulate independent shadows from each lamp. Toggle miniature focus with F to see the underlying model more clearly.

**Paused detail.** After a pause, the camera can still orbit or zoom. When the view settles, devices with floating-point render targets average eight slightly different subpixel samples before display. The app then skips further draws until something changes. This improves the readability of very fine details. The moving scene uses a single multisampled view and can show some shimmer on the thinnest rods or wires.

## Repeatable views

Run `pnpm dev`, then open one of the following views. Remove `still` to move or add `clean` to hide the controls. Press H to bring them back.

- [Locomotive and stationmaster](http://127.0.0.1:5187/?still&s=32)
- [Wheel gear](http://127.0.0.1:5187/?still&cam=3.63,2.3,40.5,7.27,2.1,33&s=32)
- [Tank wagon](http://127.0.0.1:5187/?still&car=1&s=36)
- [Covered van](http://127.0.0.1:5187/?still&car=2&s=47)
- [Passenger coach](http://127.0.0.1:5187/?still&car=3&s=59)
- [Steam engine on the bridge at dusk](http://127.0.0.1:5187/?still&view=bridge&s=67&dusk)
- [Cab view approaching the stream](http://127.0.0.1:5187/?view=cab&s=57)
- [Entire board](http://127.0.0.1:5187/?view=layout)

The parameters also work on the portable file. `s` is the distance of the engine reference point along the route in represented metres. `car` ranges from 0 to 3. `view` takes `free`, `follow`, `cab`, `platform`, `bridge` or `layout`. For a free camera, `cam` takes six comma-separated coordinates in the order camera X, Y, Z and target X, Y, Z. The default budget stays fixed while running and paused. Use [`fullres`](http://127.0.0.1:5187/?fullres&car=1) for up to 3.9 million pixels, or [`adaptive`](http://127.0.0.1:5187/?adaptive) to allow automatic resolution reductions if frame times rise on a less powerful device.

## Performance record

A local production build ran in headless Chrome 159 on Apple M2 graphics through ANGLE Metal. The viewport was 1,280 × 800 at a device scale factor of one. The test waited 3.6 seconds plus 20 warm-up frames for each camera, then sampled 180 browser animation intervals per view. The in-app railway preview was also open. Results depend on the scene, display and current GPU load.

| Camera | Drawing buffer | Mean fps | Median interval | 95th percentile |
| --- | --- | ---: | ---: | ---: |
| Follow | 1,600 × 1,000 | 31.6 | 33.3 ms | 33.4 ms |
| Cab | 1,600 × 1,000 | 48.9 | 16.7 ms | 33.4 ms |
| Layout | 1,600 × 1,000 | 32.9 | 33.3 ms | 33.4 ms |

These intervals include browser scheduling and do not isolate GPU time. The default 3D view renders at 1.25 times the width and height on a standard 1× display, subject to a 2.35 million pixel cap. On dense displays the multiplier can reach 2× within that cap. The interface always retains the viewport resolution. The cost of the new default is a lower frame rate than the earlier automatically reduced view on a busy GPU.

A separate full-lap test in the portable file ran at 60 km/h, following all four map markers through both turns. It averaged 40.7 fps in the 1,280 × 800 viewport. Every frame used the same 1,600 × 1,000 drawing buffer. The largest displacement between sampled positions was 1.67 represented metres. The distance between adjacent centres never exceeded 11.30 m. This checks continuity and visible separation, without establishing physical clearance for an actual product.

The same three-camera run submitted its first frame about 1.95 seconds after navigation on the local preview server. That includes script startup, procedural construction and submission to WebGL. It excludes the final loading fade and does not measure internet latency or the first fully presented frame on a phone.

| Production output | Approximate size |
| --- | ---: |
| Three.js core and WebGL chunks, gzip combined | 142 kB |
| Railway JavaScript, gzip | 52 kB |
| HTML and CSS, gzip combined | 3.5 kB |
| Entire standalone file, uncompressed | 686 kB |

The cacheable site and the standalone file are two ways to open the same railway. A visit to the site downloads only the small HTML, stylesheet and script chunks. It does not fetch the offline file, guide or comparison images. Actual transfers depend on server compression and caching.

### What was measured and improved

- One shared sleeper assembly replaces hundreds of copies. The stored geometry for that assembly dropped from roughly 203,000 vertices to 656 across both track runs. Every placement still draws the assembly.
- A sampled terrain grid provides neighbouring heights for slope calculations. Construction in two local development profiles went from approximately 410 ms to 210 ms. Exact timings depend on load.
- Distant ballast thins out until the continuous textured bed supplies the detail. Static lighting can reuse a shadow map between small displacements. Grouping vegetation into patches lets the camera skip trees and grass outside the view. The whole exhaust plume now uses one draw call. Vegetation, shadows and the full-screen lens remain meaningful costs at high resolution.
- The tests cover the route, axle positions, buffer spacing, motion, crank linkage and resolution policy. Browser checks cover play and pause, speed and direction, placement, all six cameras, focus, touch controls, interface layout and a network-blocked run of the portable file.

Reproduce the measurements with `pnpm build` followed by `pnpm check:browser --profile --shots --lap`. The latter writes PNGs into `.local/review/`. The files `running-0.png` through `running-3.png` capture the four moving vehicles with a controlled browser clock. The performance and lap tests use normal time. Make visual comparisons from the same camera at the same distance, time of day and viewport.

## Limits and next tests

The target is the impression of finely finished model railway stock. These vehicles do not reproduce the geometry, product data, or motion of an authenticated vendor model. The printed labels are decorative. No verified track catalogue, operational turnout, layout editor, save format, agent integration or commerce workflow is present.

The most visible gaps against the concept are foliage and figure detail at very close range, the repeated workshop environment, and contact lighting. The camera can pass into scenery when deliberately orbiting through it. A moving car can pass out of a fixed shot. Use the placement button or Follow to recover the view.

Before selecting the production stack, check cold internet loads, memory and long sessions on actual target phones and laptops. Compare the cost of a second accurate vehicle in this pipeline with an optimised, separately authored asset. Retain the same railway coordinates for both trials.
