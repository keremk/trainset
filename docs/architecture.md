# Architecture under evaluation

**Status — experimental.** These decisions describe the working vertical slice. Revisit them after the visual review, tests on representative devices and a comparison with a measured manufacturer model. The long-term boundary is between the railway data and its visual representation.

## Why this stack

| Tool | Job in the prototype | Trade-off |
| --- | --- | --- |
| Three.js with WebGL 2 | Camera, scene graph, transforms, lights, shadows, surface materials, picking, instancing, render targets and orbit controls | Adds a library to the first download and makes some shader extensions version-sensitive. It saves writing and maintaining a renderer. |
| TypeScript and Vite | Types, rapid local iteration, importing shader text, and a static production bundle | Development tools only. Hosting needs a static file server. |
| Procedural geometry | Turn sections of boilers and wheels on a virtual lathe, sweep rails, build structured cab walls with window openings, and reuse standard parts | Compact input and easy variation. Detailed, unusual shapes still take time to author, and generating the meshes consumes CPU and memory. |
| Shaders and generated textures | Varnish, printed transfers, crushed stone, masonry, water, depth of field, surface texture and lighting | Reduce image transfers. Noise, transparency, reflection sampling and full-screen effects still cost time per frame. |
| Blender or another content tool | Optional future source for a complex cab, an identifiable locomotive casting or an animated person | No modelling program is required to run or build this prototype. If adopted, use it offline, export a measured asset, and load it only when needed. |

The `dependencies` are Three.js for the scene and [UI SDK](https://ui-sdk.dev/) for menus, drop-downs, dialogs and sliders. UI SDK provides plain custom elements, so the interface needs no framework. See [the interface guide](interface.md#controls). There is no physics engine, image service, downloaded mesh, external texture pack or remote font. The historical HTML guide has its own embedded images and scripts. It does not enter the app bundle.

## Why use geometry and shaders together?

A shader is a program the graphics processor runs many times, typically once for each vertex or visible surface sample. A standard material already uses shaders. Write a custom one when the ordinary material lacks an effect the user will actually see.

A wheel flange needs a silhouette and a measurable position. Its steel finish needs a response to light. A train controller needs distance, direction and a clock. Moving these responsibilities independently lets someone switch paint schemes, reverse the engine and inspect an axle without recalculating the route.

| Question | Where to answer it |
| --- | --- |
| Will the coach clear the platform? | Physical dimensions, swept envelopes and track geometry. A separate validator is future work. |
| Where is each end of the wagon? | Railway coordinates sampled along a path with a rigid wheelbase. |
| Will a handrail show against the sky? | Geometry, down to a distance where a simpler representation suffices. |
| How does paint glint as the train turns? | Shading, the surrounding light, surface roughness and normal variation. |
| Does this part go into the shopping list? | Verified catalogue identity on the saved layout. Rendered pixels and decorative lettering cannot determine it. |

### Lessons from the example repositories

- [gokayfem/shader-skills](https://github.com/gokayfem/shader-skills) provides GLSL building blocks, examples, a checker and a bundler. This is authoring assistance. The web page never loads an agent skill.
- [Winter Mail](https://github.com/gokayfem/winter-mail) demonstrates a carefully directed railway film. Its browser version uses a scene module compiled from C++ for geometry and camera poses alongside the GLSL. One shader file can still be part of a larger rendering system.
- [Tidal Marsh](https://github.com/gokayfem/tidal-marsh) combines navigable terrain and animated vegetation with WebGL 2. Its [package manifest](https://github.com/gokayfem/tidal-marsh/blob/main/package.json) lists Vite for development and no runtime package. Direct WebGL is viable if we take on that rendering infrastructure.
- [Waldo Stripes Soft](https://github.com/gokayfem/waldo-stripes-soft) constructs a large miniature town in code. Its [manifest](https://github.com/gokayfem/waldo-stripes-soft/blob/main/package.json) includes Three.js and Zod. A procedurally generated world can use a scene library.

The practical comparison for this project is the cost of our own camera, picking, material, resource and lighting code versus the compressed library cost. Replacing Three.js with direct WebGL makes sense only if measurements and maintenance estimates support that decision.

## The current program

[The entry point](../src/entry.ts) opens the [start page](../src/start/start.ts) at the bare address. It shows finished pictures and never loads the 3D code. With a layout, view or model in the address, the entry point reads the [starter project](../src/railway/projects.ts) and loads either the [track preview](../src/track/study.ts) or the [scenic app](../src/main.ts). Both build the selected train with the same model code. The optional [Bernina Pass scene](../src/alps/scene.ts) supplies the winter ground, vegetation, platform, buildings, people and camera obstacles. See [the handoff and coordinate conventions](bernina.md#one-railway-in-two-views).

```text
Browser controls ──→ movement, camera selection, time of day
                              │
                       distance along line
                              │
            railway/line.ts and railway/gear.ts
                              │
                     rigid poses and cranks
                              │
world/ ──────────→ Three.js scene ←────────── vehicles/
                              │
                 lit colour and depth images
                              │
                contact shading and lens simulation
                              │
                     final display image
```

- **Railway** holds the original closed path, distances, gauge, vehicle dimensions and motion in plain TypeScript. The [track plan](../src/track/plan.ts) and [driver](../src/track/drive.ts) add branches, elevation, route locking and reversals for High Crossing. The [timetable](../src/railway/timetable.ts) runs the trains of Play while its signals are on Automatic. It imports no rendering code. The same functions feed the track mesh, train, cameras, route map and tests.
- **Vehicles** generate assemblies from shared parts. The boiler, cab, rods, axles and each wagon are separate where they need to move. A batch groups static parts by material. Repeated wheelsets reuse geometry. The drawbars keep their ends fixed to neighbouring frames.
- **World** constructs terrain, board edges, workshop, stonework, track, viaducts, vegetation, people and buildings from fixed seeds. Instanced groups share meshes across foliage, small stones and grass.
- **Render** supplies geometry helpers, reflection lighting, shadow setup, camera movement, picking and the lens pass. The scene uses a procedural reflection environment with bright strips that appear as highlights on boiler and tank. The background workshop is drawn separately. A fixed pixel budget keeps small parts readable as the train travels. A separate low-resolution pass estimates contact shading, then the lens combines it with the scene using depth to keep nearby surfaces apart. The steam accumulates in the scene's alpha channel so distant foliage cannot punch a sharp pattern through it.
- **Interface** owns the HTML controls and keyboard bindings. Its callbacks change the simulation and camera. The frame loop advances motion by elapsed seconds and updates the graphics from the resulting poses.
- **Seasons** lie over all of it. [See below](#seasons).
- **Shaders** extend the Three.js material pipeline where needed. Check material injection points and deterministic screenshots when changing Three.js versions.

### The first editable layout

The [catalog](../src/railway/catalog.ts) defines the reusable models of every layout. [Layout data](../src/railway/layout.ts) holds the trains with their ordered vehicles, and the scenery copies. Two tankers can reference the same catalog key while retaining different IDs, colors, weathering and painted numbers. A train is any row of engines and wagons, and each can be turned around. The first train stands where the timetable starts. Every other one has a `stand`: a track, the place of its front and the way it faces. The trains and their gaps must fit on their loop, or on the shared approach before the junction at High Crossing.

The editor uses the same validated commands for preview and commit. A preview returns a proposed layout without writing storage. Accepting it adds one entry to the undo history. Cancel restores the committed layout. The [inspector](../src/interface/model-editor.ts) has its own draft and local undo while a model is open. Saving a variant adds a reusable template to [the owner's creations](../src/catalog/creations.ts), which belong to the catalog and not to a layout. Placing or modifying a copy is a separate action. A future assistant could propose these same commands.

The payload carries `version: 3`. Older saves held one train and the variants. The loader keeps that train and gives the other loops the trains they start with. For the oldest ones it also matches scenery finishes to the original positions by ID. The loader checks model keys, IDs, field ranges, positions, siding and trains before rendering. Unreadable data stays untouched and a warning explains that the fresh layout lasts for this session. Undo holds up to 80 revisions in memory. Camera state, speed, unsaved drafts and generated meshes stay out of storage.

### Starters and copies

A starter is part of the app and can change with it. What someone builds is theirs. So the first committed change on a starter makes a [copy](../src/project/copies.ts), and the page goes on under its name without a reload.

| What | Where a copy has it | When the app changes the starter |
| --- | --- | --- |
| Trains, scenery, paint | Its save, `layoutyard.project.copy-…` | Nothing changes |
| Track, light, colors, views, text | `copy.project` in IndexedDB | Nothing changes |
| Land of Lapland, Kyoto, Montana and Falkenried 1945 | The scenery code in `copy.project.scene.files` | Nothing changes |
| Land of Falkenried and Bernina Pass | The app, because it's written in TypeScript | It would change |
| Models | The catalog | The better model is there, too |

Two rules follow for anyone who works on the starters:

1. **A model never leaves, and never gets another size or shape.** Give the new one a name of its own. [A list](../tests/starter-models.json) with the size of each model guards this in `pnpm test`.
2. **The land of Falkenried and Bernina Pass stays as it is.** To change it, keep the old one in the app for the copies that were made of it.

Until there were copies, changes to a starter were saved under its own key, such as `falkenried.layout.v1`. When the app finds such a save, it makes a copy of it. Unreadable ones are kept under the same key with `.damaged` at the end.

The [train](../src/vehicles/train.ts) reuses the unchanged cars. After an edit it recomputes offsets from the vehicle lengths, updates the couplings and uses the same distance along the line. The map and cameras use that same list. A cab viewpoint belongs to a specific locomotive. Steam emission depends on a chimney. The electric engine's trucks have their own poses on curves.

### One catalog, and the models of a layout

Models belong to a set: a starter, a maker such as Märklin, or a layout of the owner. A model that is written as a file has the key `<set>/<name>`, for example `kyoto/pagoda`. The older hand-built ones keep their short keys. [Sets](../src/catalog/sets.ts) name the owner of each key, its brand and its country, and put the open layout first.

| Part | Job |
| --- | --- |
| [models.ts](../src/catalog/models.ts) | Names, sizes and colors of all model files. `pnpm catalog` writes it, and a test fails when a model file is newer. It keeps lists and saves independent of any 3D code. |
| [types.ts](../src/catalog/types.ts) | The types within each kind, such as Stations or Freight cars. A model file names its own. |
| [pictures](../src/catalog/pictures) | Cut-outs of every model with their own shadow, and one of every vehicle as it stands in a train, written by the same command, so that a long list needs no 3D work. [stills.ts](../src/catalog/stills.ts) knows where the model is within each picture. |
| [bodies.ts](../src/catalog/bodies.ts) | Builds a model in [the box](../src/box) when it is first shown in 3D, on whichever layout asks for it |
| [owners.ts](../src/catalog/owners.ts) | Adds the models from layouts that the owner made with an AI app. They stay in this browser. |
| [facets.ts](../src/catalog/facets.ts) | Search, index with counts, order and groups. Plain functions over a list. |
| [browser.ts](../src/catalog/browser.ts) · [wall.ts](../src/catalog/wall.ts) | The catalog itself. The wall keeps only the rows near the view in the page, so thousands of models scroll like fifty. |
| [page.ts](../src/catalog/page.ts) · [overlay.ts](../src/catalog/overlay.ts) | The catalog as a page of its own, and as a dialog over Build |
| [layout-models.ts](../src/catalog/layout-models.ts) | Which models belong to a layout |

The models of a layout are worked out from its set, the models in use and a short note in the browser: `{ "added": [...], "removed": [...] }` under the key of the layout with `.models` at the end. New models of a set therefore turn up in existing layouts, and a layout that nobody changed stores nothing. Exporting a layout takes the note along.

Two color themes meet here. The models in front of the table have the colors of the layout, as all of Build does. The catalog carries `data-livery="yard"` from [catalog.css](../src/catalog/catalog.css), whichever layout it lies over.

Older saves used `made/<name>` for the models of their own layout. The loader turns these into the full key. A model that no longer exists is left out, and the rest of the layout stays.

The start page must not load the 3D engine. `check:start` fails if an import from the catalog brings it in.

### Rendering a catalog

The [model library](../src/vehicles/library.ts) generates each vehicle's geometry on first use. The original, unanimated sample and the moving rig share mesh data. A [custom finish](../src/vehicles/appearance.ts) owns the materials and number textures it changes. The [palette](../src/railway/finish.ts) assigns each original shade to at most one editable region. On the first pick or edit the renderer caches two bytes per vertex for the region and its original relative brightness. A tap uses the same triangle data as the shader. Each copy owns a four-entry color and sheen palette, so dragging a slider reuses the geometry. Closing an edit releases its private materials. [Adding a model](assets.md) explains where to register each part.

The [builder](../src/interface/builder.ts) moves a single WebGL canvas between the table, the [paint bench](../src/render/studio.ts) and the driving view. Only the active view draws. The bench has its own camera, floor, track and lights. It reuses the renderer, reflection environment and still-image filter. Models that the owner painted have no picture on file, so [portraits.ts](../src/render/portraits.ts) draws them offscreen when they come into view and keeps a bounded cache. The [card](../src/catalog/card.ts) of a model turns it in 3D with [a viewer of its own](../src/catalog/viewer.ts), which also works without a layout. Play on its own skips the builder and all of this.

The primary color and vehicle number retain their original storage fields. An optional `paints` map records extra colors and sheen by part. `wear` holds the layers of weather with an amount for each, and the story and age that they came from. The amounts count, so a later change to a story leaves saved models alone. Finishes from before the layers have a `weather` percentage and a `patina` instead, and are drawn as that one layer. [Presets](../src/railway/presets.ts) expand to these same values, so changing a preset later leaves earlier saves intact. The [weathering shader](../src/shaders/weather.glsl) samples a [shared procedural texture](../src/render/patina.ts) with successively smaller filtered copies. Stains stay fixed to the model while the camera turns.

[Catalog choices](../src/railway/choices.ts) give each of the seven starter figures its own identity using the existing style keys. For example, the Visitor has the passenger base, style `person-6` and his own coat color. This also lets old layouts keep the pose and colors of a specific traveler. The [figure review page](../tools/figures.html) is available under the development server and is excluded from the shipping entry point.

### Reducing shimmer during a turn

The [lens](../src/render/lens.ts) adjusts the nearest visible distance as the camera moves. This gives the depth buffer more precision for close layers of paint, lining and trim. During model turns and wider layout orbits, the [shader](../src/shaders/lens.glsl) projects the visible surface back into the previous camera view. It rejects samples from outside the image, inconsistent depths and the bounding rectangle of the moving train. A strong color change lowers the previous frame's weight.

The inspector uses a lighter filter than a full-table orbit. The difference matters on cab numbers and handrails. At table distance the repeating sleepers and roof courses benefit from more smoothing. Once nothing moves any more, a stationary camera combines eight subpixel samples and then stops rendering.

The moving filter requires floating-point render targets. It shares the paused image buffer and allocates one extra eight-byte-per-pixel texture on demand, about 12.8 MiB at 1600 × 1050. Close tracking and cab views bypass that additional pass. A change of scene, size, lighting or a paused edit drops stale history. The [recorded comparisons](finishes.md#motion-and-performance) include a fixed-step image test and a separate real-time timing run.

### Placing scenery

The [settlement](../src/world/settlement.ts) holds a reusable model and a separate group for each placed copy. Each has a stable ID, model key, finish and a pose with X, Y, Z in railway metres and a turn around Y in radians. A style key preserves the particular geometry of a house or passenger already on the starting table. Templates survive removal of every placed copy. The parked timber wagon remains attached to the siding and has no editable pose.

Everything that can be placed is a piece of its own, also what came with a layout: 198 in Kyoto, 210 in Falkenried 1945, 235 in Montana, 251 in Lapland. [Copies](../src/render/copies.ts) keeps that fast. Pieces of the same model are drawn with one instanced call per finish, each with its own paint, its own moving parts and wherever it walks. The separate groups stay in place for the pointer, and draw nothing themselves.

[Walks](../src/world/walks.ts) keeps the ways of those who go somewhere. A way moves and turns with its walker, and ends when its new course touches a track, a wall, water or something the owner built. [Reconcile](../src/made/reconcile.ts) brings pieces that a layout got later into older saves, except where the owner has built since.

1. [Open ground](../src/render/open-ground.ts) tries the footprint across the whole table, a few milliseconds per frame so that the page stays smooth, and lights the places that pass. The model in the hand stands under the pointer. Beside a track it slides along the edge of the free ground, for as long as the pointer is still on the model, and it never turns by itself. The [stage](../src/render/stage.ts) casts the ray from the pointer to the terrain, station platform or loading dock, and frames the table in the space beside the models. The same stage finds the piece under the pointer. Something small and far away counts as hit within 15 px.
2. The [plot survey](../src/world/plots.ts) rotates the ground footprint, checks the interior and edges at intervals of at most one metre and compares its axes with neighboring rectangles. It protects track, siding, water, table edges, platform furniture and other models. A margin between buildings leaves space for eaves. The checks are approximate. Checking whether real models fit or a long coach clears a tight curve will require measured dimensions and a separate check along the route.
3. The [builder](../src/interface/builder.ts) temporarily displays the new or moved copy. Putting it down validates the same location again and records one place or relocate command. Removing a copy and changing its finish use the shared history.
4. [Terraces](../src/world/terraces.ts) blend the visible ground into a changed building's foundation. The original survey remains available for the next move. Trees and shrubs within the footprint are temporarily hidden and restored after a move or when the model goes back. The [shadow cache](../src/render/scenery-shadow.ts) rebuilds the scenery depths after a geometry change. Paint changes leave the depths alone. Running the train still updates only the moving region.

The [placement tests](../tests/placement.test.mjs) cover these geometric and save-format rules. The [browser checks](../tools/placement-check.mjs) exercise real placements, including a comparison of the restored hillside against its original pixels.

### Landscape generation

[Ground](../src/world/habitat.ts) samples the hills and river on a 0.5 m grid in railway coordinates. Its height query interpolates the same two triangles per cell as the drawn surface. This places each root on the visible ground, even on a steep bank. The main line, siding, cottage footprints and paths define planting exclusions. The planted scene is deterministic.

Build order matters. Trees mark the soil under their crowns and trunks. Stones add shadows where they meet the slope. The [terrain mesh](../src/world/ground.ts) uses these values to colour the soil, and the [meadow](../src/world/meadow.ts) uses them to choose the density of grass and flowers. The terrain tiles share vertices and normals so the camera can skip distant sections without opening seams. Instanced trees use a small set of branch and bark shapes. Near the track, curved strips carry groups of individually drawn blades. A filtered layer of short fibres bridges the gaps when fewer strips are visible.

[Leaf lighting](../src/shaders/foliage.vert.glsl) assumes one shadow-casting sun, a second directional fill and a hemisphere light. It samples shade at the corners of each spray. The [coverage shader](../src/shaders/foliage.frag.glsl) softens fine contours with the existing multisampling and preserves the alpha channel reserved for steam. The leaf and terrain textures are made at startup. They require no asset downloads.

### Static and moving shadows

[Scenery shadows](../src/render/scenery-shadow.ts) are captured after construction and before adding the moving stock. Trees behind the camera can still shade the train. Only the part of the sunlight depth image that the train can cross is saved. Each time the train needs a new shadow, restore the rectangle covering both the previous and current consist, then draw the moving parts with the original shadow settings. This also handles a jump across the board. The previous location advances only after an actual shadow pass.

At a 3,072 × 3,072 shadow resolution the saved 2,264 × 2,189 RGBA texture costs about 18.9 MiB in addition to the live shadow map. Day and dusk share the same light direction. Moving a building updates the affected ground and marks the static shadows for the next frame. Editing a tree or changing the sun angle in a future editor must also refresh the cache. A larger vehicle or a second route will also require revisiting the 8 m safety margin and the bounds of the saved region. Before upgrading Three.js, recheck packed depth encoding, shadow pass ordering and the map-jump test.

### Seasons

`season` in a layout is one word for the whole table, and missing while the table is as it was built. [season.ts](../src/render/season.ts) draws it. It adds [one piece of GLSL](../src/shaders/season.glsl) to every lit finish of three.js, just before the light, behind `#ifdef SEASON`. A table that never changes its season compiles and draws exactly what it did before.

- **What is special is tagged.** A finish says what it is with `userData.season`: land, water, track, plants, blossom, flowers, or snow that melts. [The list](../src/render/season-kinds.ts) is short. Everything else is a surface that snow, leaves or rain can lie on. Leaves have shaders of their own, which know needles from broad leaves.
- **Only what sees the sky.** A depth picture of the table from above, without trains and plants, tells every point whether something is over it. A train goes by the same picture, so it has no snow or rain on it for the moment that it passes under a bridge.
- **Worlds that were built in snow** have a thaw. The ground shaders then draw what lies below, and models of snow disappear.
- **Only on the table.** The bench, the pictures of the models and the catalog share finishes with it. Before they draw, `indoors()` takes the season off.
- **The first time takes a moment.** The graphics card has to prepare a second version of every finish. That starts when the menu opens, a few at a time between two frames. In a cold Chrome on an Apple M2 it took 2 seconds in Falkenried and 6 in Kyoto, while the page kept drawing. After that a change takes a second.

Median time for a frame of the whole table with all trains running, 1728 × 1000, waiting for the graphics card each time:

| | Dry | Autumn | Snow | Just rained |
| --- | ---: | ---: | ---: | ---: |
| Falkenried | 17.8 ms | 17.5 ms | 18.3 ms | 18.7 ms |
| Kyoto in Spring | 27.1 ms | 34.1 ms | 29.3 ms | 33.9 ms |
| Christmas in Lapland | 31.8 ms | 34.9 ms | 26.0 ms | 33.6 ms |

`pnpm check:season` changes the season of all six tables and compares the pictures.

### Motion in the scenery

An author, or an AI app, describes a motion as data: what it does, its hinge, its axis and its time. [Motions](../src/motion/motions.ts) turns that into a position for every part and moment, without three.js, so the sandbox, the page and the tests share it. The [batch](../src/render/kit.ts) marks each corner with the part it belongs to, and parts that move stay in the same draw call as everything else with that finish.

The [rig](../src/motion/rig.ts) writes three matrix rows and a wave for each part into a small float texture once per frame. The vertex shader reads the row of its part, or of its part in this copy. A page has room for 4,096 parts. Snow, petals, smoke and sparks are [points in the air](../src/motion/drift.ts) that the vertex shader moves from the clock alone, except for the pieces that a train whirls up, which also read the positions of up to 24 cars.

[Life](../src/motion/life.ts) holds it together. It has a clock of its own, apart from the trains, so that scenery can rest while trains run, and go on while they are paused. It moves walkers, keeps smoke at the chimneys when a house is moved, and puts everything back to its resting pose in Build, where people pick things up.

- A part that notices trains starts at its `reach` and lets go soon after the last car has passed. Someone who runs beside the train keeps its pace and strolls home afterwards, or turns round when the next one comes.
- A path is sampled by distance. Heading and bank use a window on either side of the current position. Banking paths look further along the bend at higher speeds. A vehicle can turn around or back up at a stop. Its wheels and the U coordinate of a repeating tread texture use the same signed distance. The rig uses the spare wave row for the texture offset.
- A tagged walker or travel can carry a camera. [Navigation](../src/render/navigation.ts) reads the actual pose from Life each frame, applies the horizontal bearing to the local target, and carries the current orbit and zoom with it. The horizon stays level through a bank. A missing subject falls back to the table when the view is selected.
- Bounds for culling and the clearance check sample the way there and back, the peak of a pulse and poses with and without a train. For each mesh the sampler evaluates the moving parts that its vertices use and their ancestors.
- Shadows of the scenery are captured once. Parts that move a little cast the shadow of their resting pose. Parts that leave their place cast none and get a soft disc on the ground instead.
- [The level](../src/motion/level.ts) comes from Controls. Auto follows the steps that [the resolution](../src/render/resolution.ts) gives up, and the system's wish for reduced motion.

For comparisons, `?motion=full`, `less`, `off` or `auto` overrides the stored choice.

### Contact shadows

The [contact shader](../src/shaders/contact.glsl) adds small shadows where surfaces meet, such as the base of a sleeper against the ballast. It compares distances at opposite points around each sample. On a smooth slope those differences should cancel.

The shadow image has half the width and height of the scene. The center of a 2 × 2 block falls between four depth pixels. Rounding the center and its neighbors independently produced horizontal bands across the workbench and the workshop windows. The shader now starts at the first pixel in each block and mirrors whole-pixel offsets around it. At a screen edge it shortens both offsets equally. The [lens](../src/shaders/lens.glsl) combines the resulting shadows with the scene using the same five samples as before.

![Electric Cab view before and after the fix. In the lower row, bright bands on the window and workbench disappear while the track keeps its shadows.](images/cab-shadows.webp)

The left column shows the original render and the right column shows the correction. Both use the electric locomotive at 293.86 m in daylight with miniature focus on. The bottom row isolates the contact shadows at eight times their strength. The fine slanted lines that remain on the tabletop follow the wood grain. To revisit the curve, select the electric locomotive and open [the paused Cab view](http://127.0.0.1:5187/?view=cab&s=293.86&still). Press Space to see it in motion.

The [browser check](../tools/contact-check.mjs) renders four smooth slopes with different combinations of even and odd image dimensions, including the 1519 × 1546 frame above. It also checks both sides of a 33 cm step so that disabling the shadows cannot pass the test.

At that resolution, Chrome 159 on an Apple M2 averaged 57.5 fps before the change (`b5dd9c8`) and 57.8 fps after. The test ran the electric locomotive at 60 km/h in Cab view, with one warm-up lap followed by two laps per build, reversing the order for the second pair. Both builds had a 16.7 ms median frame interval and a 16.8 ms 95th percentile. The difference in average frame rate was smaller than the variation between laps.

## Play

On **Automatic**, Play follows [a timetable](../src/railway/timetable.ts): each train keeps to its loop or to the chosen route, so nothing can go wrong. [Traffic](../src/railway/traffic.ts) knows where each one stands and where another has room. A train that is alone on its rails follows the line as it always did. As soon as two share rails, the dispatcher below drives them with its automatic signals. When every stretch is taken they close up on sight, at 25 km/h. Each train has its own pause. Only Build and a link with `still` stop the whole table. **Manual** replaces the timetable with one driver for each train on the same track. Each side hands over every train where it stands, with its speed, direction and points, so nothing jumps at the switch. Back on Automatic the trains go on from where they are. One that stands where trains only wait, such as a siding, goes back to where it began, or to the nearest free place.

| File | What it does |
| --- | --- |
| [yard.ts](../src/play/yard.ts) | Finds the points in any track plan, knows which way each is set, and gives every signal its place |
| [dispatcher.ts](../src/play/dispatcher.ts) | Moves the trains, brakes for signals and buffers, and notices when two trains touch. On Automatic a train gets a stretch of track to itself before it may enter. |
| [pileup.ts](../src/play/pileup.ts) | The collision. Every car is a stiff bar between its two ends, on the rails until the push from behind throws it off. The same crash always ends the same way. |
| [effects.ts](../src/play/effects.ts) | Sparks, smoke, dust and the litter of each layout. Bursts carry their time, so a replay can show them again. |
| [play.ts](../src/play/play.ts) | Ties these together, films the crash and plays it again |
| [signalling.ts](../src/play/signalling.ts) · [markers.ts](../src/play/markers.ts) | The signals, point levers and glowing rails in the scene · the signs over them |

The first four know nothing about the interface, and the first three don't draw anything, so `pnpm test` runs them without a browser. Below 9 km/h of closing speed trains only touch. Above it they crash.

For the crash camera, [surface.ts](../src/render/surface.ts) draws the table once from above into a depth picture. The camera then picks a direction in which no house or hill hides the wreck. The sounds are made in the browser by [crash.ts](../src/sound/crash.ts), without recordings.

### Turntables and roundhouses

A turntable is track. In a [piece plan](../src/project/format.ts) it has an ID, and lines meet it at the joints `shed:1` to `shed:30`, 12 degrees apart and counted clockwise. The dimensions are those of Märklin's C Track turntable. The [network](../src/track/network.ts) gives it one more line, the rails on the bridge, whose direction changes while it turns.

| File | What it does |
| --- | --- |
| [bridge.ts](../src/play/bridge.ts) | Where the bridge points, how it gets going and slows down, and which two tracks it joins when it stands still |
| [dispatcher.ts](../src/play/dispatcher.ts) | Trains wait at the pit until the bridge has come, stop in its middle and turn with it. It doesn't turn while a train is only partly on it. |
| [depot.ts](../src/railway/depot.ts) | The engines on Automatic: out over the bridge, a rest on the approach track, and home to the same stall. They never enter the main line. |
| [pit.ts](../src/track/pit.ts) · [turntable.ts](../src/track/turntable.ts) | The pit, which belongs to the land, and the bridge that turns in it. Scenery code chooses the materials. |
| [turntable.ts](../src/interface/turntable.ts) | The dial on the track board. On Manual the numbers also stand beside the pit. |
| [roundhouse.ts](../src/box/roundhouse.ts) | `kit.roundhouse`, the shed over the stalls with six roof shapes and any walls, doors and colors |

A stall is a line like any siding, so its engine is an ordinary train: people select, drive, paint and couple it, and copies store where it stands. Every line has one direction, and the bridge joins two that both start at the pit. The dispatcher therefore counts the bridge from its other end when that is what a train needs. Nothing on the table moves when it does.

The shed is scenery. Without `kit.roundhouse` the turntable stands in the open, or in a building that the layout draws itself. Its walls, the pit and the way of the bridge are part of the check for things that stand in the way of trains.

## Layouts from an AI app

A layout that an AI model designs uses the same track, train, camera and lens code as the starters. Its landscape and models come from code that runs in an isolated worker and returns plain geometry. [Designing a layout with an AI app](ai-layouts.md) describes the format, the solver, the isolation and the connector.

## Units and assumptions

X and Z span the board, Y is up. One world unit represents one full-sized metre. At 1∶87 that is about 11.49 mm on the board. The 16.5 mm model gauge maps to 1.4355 world units between the inner running faces. The track generator adds the rail head width to get the spacing of the two centrelines. The current rail profile and wheel flanges are illustrative.

The board is 160 × 92 world units, approximately 1,839 × 1,057 mm at model scale. Its running line has two 78 m straights and two semicircles of 33 m radius, equivalent to about 379 mm in the model. A full lap is approximately 363.35 m at full scale, or 4.18 m on the board.

Position is a distance along the line. A vehicle uses a chord between its outer wheelsets. The engine's leading truck samples an independent location, and the two outside cranks differ by a quarter turn. The centre driving axle follows the rigid frame. Rod motion is a visual mechanism, with a fixed-length main rod and an approximated secondary linkage. The scenic siding, signals and switch blades do not route traffic. There is no collision, traction or wheel-contact physics.

## Proposed extensions for a physical layout

Keep a versioned domain model with real dimensions and stable IDs. Derive meshes, connection checks, camera targets and the bill of materials from this model. Start with one interoperable track family. Avoid storing an entire Three.js scene as the product's source of truth.

| Proposed data | Contents |
| --- | --- |
| Layout | Scale, board outline, physical unit convention, terrain seed, edits, placed components and revision |
| Part | Manufacturer, product ID, measured geometry, connector frames, scale, clearance, provenance and model variants |
| Placement | Persistent ID, part reference, position, orientation, connection references and appearance overrides |
| Operation | Route, train composition, distances, speed and switch state |
| Appearance | Geometry recipe or versioned asset, detail levels, material choices and decals |

A future action such as “move the station 40 mm north” can produce a preview, validate nearby connectors and clearances, then commit a reversible transaction. The UI and an agent should share that path. Validate data before creating geometry. Keep prices, availability and checkout outside the renderer.

See [product direction](vision.md) and [the visual and performance review](vertical-slice.md).
