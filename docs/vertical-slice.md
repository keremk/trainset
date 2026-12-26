# Vertical slice review

**Working hypothesis.** Three.js, procedural models and a few custom shaders can demonstrate the character of a high-detail model train from a moving browser camera. The test here is visual plausibility and handling, with a second decision still to come about production models and verified dimensions.

[Compare the landscape](comparison.html#meadow), [review the rolling stock](comparison.html) or [start the local scene](http://127.0.0.1:5187/).

![A close view of the current green engine, steel rims, coupling rods and boiler pipes](images/wheels.jpg)

## What is actually rendered

The scene contains a steam tank engine, a tank wagon, a covered goods van and a passenger coach on one continuous loop. A loaded timber wagon stands on a scenic siding. The station, cottages, sawmill, two bridges, stream, woodland, workshop background and painted figures are all generated locally. People remain stationary.

The opening image in the [shader presentation](../shaders-for-a-model-railway.html) was AI-generated concept art. Every image in the comparison labelled as a build is a screenshot of the real scene. The artwork appears alongside the results solely for reference. It is never mapped onto a train or used as scenery.

### Landscape and foliage

![Grass, wildflowers and the running gear from the trackside verge](images/verge.jpg)

The [landscape study](comparison.html#meadow) compares the scene at `b0068d7` with the planting in `d313525`. Both builds use the same train, camera coordinates, light, route position and 1,728 × 1,080 viewport. The train is paused to allow the camera to settle. Use **Explore this view in 3D** to orbit or zoom from that spot. Press Space to start the train.

| View | What to look for |
| --- | --- |
| [Station verge](comparison.html#meadow) | Grasses change colour and height between the gravel and the front edge of the board. The ground carries a finer layer of short fibres under the taller clumps. |
| [At grass height](comparison.html#verge) | Bent tufts, stalks, small white and yellow flower heads, and low shrubs break up the strip along the sleepers. |
| [Riverside spruce](comparison.html#pines) | Gaps between drooping boughs and fine twigs reveal the trunk. New growth catches light at the tips. |
| [Woodland path](comparison.html#footpath) | Forked deciduous branches, small plants at the roots and dark soil under the canopy give way to a worn path. |
| [Riverbank](comparison.html#viaduct) | Rock ledges, loose stones and moss continue down the slopes. The water shifts colour near the banks and breaks up reflections. |
| [Whole layout](comparison.html#elevated) | Groups of trees frame the station and leave the main line, siding, paths and buildings clear. |

The board has 105 conifers and 35 deciduous trees. Five tree shapes and two shrub shapes are reused with different sizes, rotations and colours. The planting rules favour damp ground and sheltered margins. Rocks, grass and foliage use the same underlying height samples. The shader skill’s vegetation and distance guidance informed the approach. The foliage and ground shaders in this repository were written for this scene.

[Compare the full artwork and a square camera capture](comparison.html#reference) or [open that camera in the railway](http://127.0.0.1:5187/?still&cam=-7.74,7.83,58.48,9.23,1.94,33&s=30.5). The two images are 1,254 × 1,254 pixels. The camera was positioned to approximate the composition of the illustration. A wider window shows more scenery on either side.

The closest match to the guide artwork is the combination of uneven grass, warm highlights, dark roots and gaps in the crowns at railway viewing distance. Extreme close-ups reveal that a spray of needles shares a small textured surface. Repeated tree shapes are easier to recognise from overhead. The stills make the thinnest blades look smoother than they can look in motion.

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

The landscape revision kept the same vehicle models, lens, reflection environment and resolution policy. In the fixed-clock moving capture, the 390 × 164 rectangle starting at (421, 269) on the tank wagon matched the corrected frame exactly. Both earlier paint samples lie inside it. Across all four vehicles, a 190 × 95 rectangle starting at (545, 349) also matched the earlier moving captures exactly. Changes to the scenery naturally alter other parts of the picture.

![A frame captured with the engine in motion at the station before the landscape pass](images/on-the-move.png)

## Rendering choices

**Procedural geometry.** Lathed profiles make smooth boilers, tank ends, wheels and chimney rims. Reusable components provide buffers, rivets, cab glazing, roofs and brake hardware. The route and track mesh sample the same path. A fixed seed keeps the scenery stable between visits.

**Surface shading.** Three.js standard materials handle reflection, roughness, metallic response and shadows. A procedurally lit reflection scene adds long highlights like workshop windows reflected in lacquer. [The finish shader](../src/shaders/lacquer.glsl) adds small colour, gloss and normal changes in local coordinates so the finish moves with each part.

**Water.** [The wave functions](../src/shaders/waves.glsl) adapt `waterDispersion` and `waterWaveD` from [gokayfem’s water module](https://github.com/gokayfem/shader-skills/blob/6b5b79a60355a65126fede68501b22306bfc43be/skills/shader-art-coding/glsl/water.glsl). Several waves perturb the water’s surface normal. There is no physical river simulation. The [MIT notices](../public/third-party.txt) ship with both builds.

**Lens.** [The screen shader](../src/shaders/lens.glsl) reads scene colour and depth. It estimates crevice shading, softens surfaces away from the focused distance, adds a vignette and maps the light to the display. At dusk it reconstructs surface positions to place warm light under the station lamps and in front of the engine. These are inexpensive approximations and do not simulate independent shadows from each lamp. Toggle miniature focus with F to see the underlying model more clearly.

**Paused detail.** In a view opened with `still`, or with all trains paused and **Animation** off, the camera can still orbit or zoom. When the view settles, devices with floating-point render targets average eight slightly different subpixel samples before display. The app then skips further draws until something changes. This improves the readability of very fine details. The moving scene uses a single multisampled view and can show some shimmer on the thinnest rods or wires.

## Repeatable views

Run `pnpm dev`, then open one of the following views. Remove `still` to move or add `clean` to hide the controls. Press H to bring them back.

- [Locomotive and stationmaster](http://127.0.0.1:5187/?still&s=32)
- [Trackside meadow](http://127.0.0.1:5187/?still&cam=-5,2.4,42.5,6,1.85,34&s=32)
- [Spruce above the stream](http://127.0.0.1:5187/?still&cam=-48,6.7,37,-40.5,5.85,26&s=32)
- [Cottage footpath](http://127.0.0.1:5187/?still&cam=6,5,13,22,3.8,11&s=32)
- [Wheel gear](http://127.0.0.1:5187/?still&cam=3.63,2.3,40.5,7.27,2.1,33&s=32)
- [Tank wagon](http://127.0.0.1:5187/?still&car=1&s=36)
- [Covered van](http://127.0.0.1:5187/?still&car=2&s=47)
- [Passenger coach](http://127.0.0.1:5187/?still&car=3&s=59)
- [Steam engine on the bridge at dusk](http://127.0.0.1:5187/?still&view=bridge&s=67&dusk)
- [Cab view approaching the stream](http://127.0.0.1:5187/?view=cab&s=57)
- [Entire board](http://127.0.0.1:5187/?view=layout)

The parameters also work on the portable file. `s` is the distance of the engine reference point along the route in represented metres. `car` ranges from 0 to 3. `view` takes `free`, `follow`, `cab`, `platform`, `bridge` or `layout`. For a free camera, `cam` takes six comma-separated coordinates in the order camera X, Y, Z and target X, Y, Z. Graphics defaults to Auto. During visible playback it adjusts rendering to sustained frame times. Use [`fullres`](http://127.0.0.1:5187/?fullres&car=1) for More detail or [`adaptive`](http://127.0.0.1:5187/?adaptive) for Auto regardless of the stored preference. The lap comparison uses `benchmark` to hold resolution steady.

## Performance record

### Matched laps

The comparison uses the portable builds before and after the scenery update on the same Apple M2, in headless Chrome 159 through ANGLE Metal. The viewport was 1,280 × 800. Each result combines two full laps per build, alternating the order between runs. The test follows the engine’s map marker, checks the active camera and records the drawing buffer size on every frame. It leaves the controls hidden in both builds.

| Camera | Drawing buffer | Speed | Earlier fps | Revised fps | Earlier → revised 95th percentile |
| --- | ---: | ---: | ---: | ---: | ---: |
| Follow | 1,600 × 1,000 | 60 km/h | 57.44 | 57.69 | 16.8 → 16.8 ms |
| Cab | 1,600 × 1,000 | 60 km/h | 59.80 | 60.00 | 16.8 → 16.7 ms |
| Layout | 1,600 × 1,000 | 60 km/h | 46.01 | 50.03 | 33.4 → 33.4 ms |
| Follow, 2× display | 1,939 × 1,211 | 20 km/h | 39.34 | 46.71 | 33.4 → 33.4 ms |
| Follow, extra detail | 2,497 × 1,561 | 60 km/h | 34.55 | 37.19 | 33.4 → 33.4 ms |

At the normal 20 km/h speed and the 2× display setting, the earlier laps ran at 40.1 and 38.6 fps, and the revised laps at 52.2 and 41.3 fps. The spread between runs is large enough that an exact gain should not be assumed on another device.

At 1× display scale, the two moving cameras were within 0.3 fps of the previous build. The overhead camera gained about 4 fps. All three had a median interval of 16.7 ms. The last column shows how long 95% of the intervals took or less. These are elapsed browser intervals, including scheduling and competing GPU work. A separate single run can produce quite different numbers.

The lap table covers the scenery update before a final startup optimization. The final change packs grass transforms in fixed-size buffers and reuses the weights for stone shapes and texture noise. In four instrumented loads per version the combined median for those construction steps fell from 285 to 219 ms. Ten moving frames at matched positions were identical with and without that change. A second comparison of Follow on the final build at 1,600 × 1,000 and 60 km/h produced 55.72 fps before and 59.06 fps after. The 95th percentile changed from 33.3 to 16.8 ms. Both comparisons support keeping the same pixel budget.

The moving train uses the same geometry, materials, resolution, multisampling, contact shading and lens. Fixed scenery casts its shadow once. The engine and carriages still cast and receive shadows as they move. Saving the needed area of the map adds 18.9 MiB on the test machine. In a separate diagnostic build, the saved-depth approach matched a full redraw at all 20 sampled positions, including large jumps, reversed travel and dusk. A [browser test](../tools/browser-check.mjs) returns the train to the same map point and checks for a leftover shadow.

To repeat this comparison, first save the current standalone file, then make the scenery change.

```sh
pnpm build
mkdir -p .local
cp dist/falkenried.html .local/before.html
# Make the change, then rebuild and measure
pnpm build
pnpm check:landscape --before .local/before.html --passes 2 --views follow,cab,layout
pnpm check:landscape --before .local/before.html --passes 2 --speed 20 --retina
pnpm check:landscape --before .local/before.html --passes 2 --fullres
```

The timing tool uses the installed Chrome. With no `--before` argument, it runs the current build by itself. A lap at the default test speed of 60 km/h takes about 22 seconds. The usual in-app speed of 20 km/h takes about 65 seconds per lap. The `--retina` setting simulates a 2× display using the app’s normal resolution cap. The separate `--fullres` option requests the higher cap.

### A second check with the controls visible

The normal browser suite uses the production site on localhost. It waits 3.6 seconds plus 20 warm-up frames for each camera, then samples 180 intervals. On the final build it measured 44.4 fps in Follow, 60 in Cab and 41.5 in Layout. Its offline lap averaged 51.8 fps. All four vehicle markers travelled around both turns, the greatest step was 1.67 represented metres and the largest gap between adjacent centres was 11.30 m. The drawing buffer stayed at 1,600 × 1,000. These shorter tests and the paired runs cover different intervals.

### Download and startup

The web build submitted its first frame about 1.55 seconds after local navigation in that run. The mark includes script startup, procedural construction and submission to WebGL. It excludes the final loading fade and internet latency. The portable file grew from 685,744 to 704,213 bytes. With gzip compression it grew from 195,596 to 203,204 bytes.

A separate startup check alternated the saved and final portable files four times each in the same Chrome session. Median time to the `railway-ready` mark went from 1.57 to 1.63 seconds. Individual loads ranged from 1.14 to 1.96 seconds in the earlier build and 1.32 to 1.98 seconds in the revision. The variation in local startup was larger than the difference between medians.

| Production output | Approximate size |
| --- | ---: |
| Three.js core and WebGL chunks, gzip combined | 142 kB |
| Railway JavaScript, gzip | 60 kB |
| HTML and CSS, gzip combined | 3.5 kB |
| Entire standalone file, uncompressed | 704 kB |
| Entire standalone file, gzip | 203 kB |

The cacheable site and the standalone file are two ways to open the same railway. A visit to the site downloads only the small HTML, stylesheet and script chunks. It does not fetch the offline file, guide or comparison images. Actual transfers depend on server compression and caching.

### What was measured and improved

- One shared sleeper assembly replaces hundreds of copies. The stored geometry for that assembly dropped from roughly 203,000 vertices to 656 across both track runs. Every placement still draws the assembly.
- A single height grid supports ground surfaces, slope calculations, colour, shadows and plant roots. The camera can reject terrain tiles and short sections of sleepers outside its view. Each gravel chip now shares six corners between eight flat faces.
- Distant ballast thins out until the continuous textured bed supplies the detail. Static lighting can reuse a shadow map between small displacements. Grouping vegetation into patches lets the camera skip trees and grass outside the view. The whole exhaust plume now uses one draw call. Vegetation, shadows and the full-screen lens remain meaningful costs at high resolution.
- The tests cover the route, axle positions, buffer spacing, motion, crank linkage, resolution policy, root placement, planting exclusions, patch boundaries and the terrain under the rails. Browser checks cover play and pause, speed and direction, placement, all six cameras, focus, touch controls, interface layout and a network-blocked run of the portable file.

Reproduce the measurements with `pnpm build` followed by `pnpm check:browser --profile --shots --lap`. The latter writes PNGs into `.local/review/`. The files `running-0.png` through `running-3.png` capture the four moving vehicles with a controlled browser clock. The performance and lap tests use normal time. Make visual comparisons from the same camera at the same distance, time of day and viewport.

## Limits and next tests

The target is the impression of finely finished model railway stock. These vehicles do not reproduce the geometry, product data, or motion of an authenticated vendor model. The printed labels are decorative. The [subsequent builder](builder.md) adds an editable train, scenery placement and browser-local saves. The track remains fixed. A verified track catalogue, an operational turnout, agent integration and ordering are future work.

The most visible gaps against the concept are individual needles and figures at very close range, the workshop background and the way light reaches small surface details. The camera can pass into scenery when deliberately orbiting through it. A moving car can pass out of a fixed shot. Use the placement button or Follow to recover the view.

Before selecting the production stack, check cold internet loads, memory and long sessions on actual target phones and laptops. Compare the cost of a second accurate vehicle in this pipeline with an optimised, separately authored asset. Retain the same railway coordinates for both trials.
