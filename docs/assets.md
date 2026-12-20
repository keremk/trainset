# Adding a model to Falkenried

A cream tanker, a timber wagon and an electric locomotive are three different amounts of work. Start by deciding which one your idea resembles.

| What changes | Start here | What you still need to do |
| --- | --- | --- |
| Paint, wear or running number | [Model inspector](http://127.0.0.1:5187/?model=tank) | Change the finish and **Save as variant**. No code or new geometry is needed. Use **Apply** or **Add to train** separately to put it on the railway. |
| A different two-axle freight body | [Timber wagon](../src/vehicles/timber.ts) and [wagon recipes](../src/vehicles/wagons.ts) | Describe the body, load, fittings and lettering. The recipe supplies the wheels, brakes, springs, cross members, buffers and animation. |
| A related steam engine | [Branch engine](../src/vehicles/branch.ts) | Start with the tank engine's boiler, motion and cab. Replace the parts that change the silhouette, here the tanks, spark arrestor, coal rails and toolboxes. |
| A different wheel arrangement or power source | [Shunter](../src/vehicles/shunter.ts) or [Electric](../src/vehicles/electric.ts) | Reuse the [footplate, lamps, vents, steps and plates](../src/vehicles/motor-parts.ts). Build the new body, wheel mounting and moving parts. Test each cab view. |
| A building or person | [Village buildings](../src/world/village.ts) or [platform figures](../src/world/platform.ts) | Build a miniature at ground level, give it a paintable wall or coat and describe the space it occupies. The catalog, inspector and placement tool share that miniature. |

The original catalog models are procedural interpretations. Their names and painted numbers are decorative. A product listing will eventually need a manufacturer, article number, source, permission to use its artwork, measured dimensions, track system, connector positions and a stated degree of confidence in the fit. Keep those records separate from a user's artwork.

## Worked example · another two-axle wagon

Imagine a short open wagon carrying stone. Its closest relative is the timber wagon. Use this sequence to add it.

1. **Find the dimensions first.** Record the length over buffers, axle spacing, wheel radius, width and height. The engine and wagon builders use full-size metres. A 109 mm H0 wagon occupies about 9.48 units at 1∶87. Convert once. Avoid stretching an existing mesh, which also stretches the wheels and handrails.
2. **Register a permanent key** in [catalog.ts](../src/railway/catalog.ts), for example `stone`. Add the display name, `kind: 'Wagons'`, factory color, running number, short description, length, wheelbase and wheel radius. Preserve existing keys because saved layouts refer to them. Changing the display name is safe.
3. **Build the body.** Add a function that receives a [Batch](../src/render/kit.ts). The local origin is on the rail heads under the vehicle center. X runs toward the front, Y points up and Z runs across the rails. The common frame tops out around Y = 1.30. Start with the floor, inner and outer boards, open ends, stakes, hinges, and load. Leave room at the ends for the shared buffers and coupling. Check the silhouette from above and from wheel height.
4. **Give the surfaces different jobs.** Use [paint, casting, blued steel, bright metal, lining and glazing](../src/vehicles/finishes.ts). Use the catalog color for the paintable faces. Register related shades in [appearance.ts](../src/vehicles/appearance.ts) when panels need separate tints. The present mask recognizes those exact source colors. Giving a brass detail the body color would make it repaint with the boards. A model with several editable surfaces will benefit from explicit part labels.
5. **Mark the running number** using `numberPlate` from [kit.ts](../src/render/kit.ts). Use regular `lettering` for weights, company names and destinations. Check both sides. A blank running number removes the digits. Keep a dark plate or a contrasting panel behind small lettering.
6. **Connect the recipe** in [wagons.ts](../src/vehicles/wagons.ts). Add the body function and the fixed frame lettering under the new key. The type checker flags a missing recipe. The catalog grid, wagon picker, alternative models, preview, side profile, number field and train order all use the registration. No separate product photographs are required.
7. **Inspect and drive.** Open `?model=stone` on the local site. Check the first view, rotate through both ends and zoom in. Add two copies. Change one number and color, move that copy to the other end, undo, reload and run over both curves. Run the tests below.

The common wagon assumes two rigid axles and the present coupling height. Inspect the suspension before reusing it for an unusual wheel size. A wagon on swivelling trucks needs a different running assembly. The [electric locomotive](../src/vehicles/electric.ts) demonstrates how to sample the line independently for each truck.

## What makes the miniature convincing

| Observation from the iterations | Practical rule |
| --- | --- |
| A cylinder and a box read as a toy even with glossy paint. | Begin with proportions and negative space. Give the wheel spokes real gaps, carry pipes across the tanks, recess windows and separate the load from the body. |
| Sharp highlights on metal tell us the scale. | Give visible edges a small radius. Keep enamel, cast metal, bright wheel tires, brass lining and rubber-like hoses distinct. Use the existing reflection environment before tuning the color. |
| A car can look detailed from the front and empty underneath. | Check the springs, axle boxes, drawbar, buffer height, rods, steps and brake gear from track level. Reuse these assemblies. |
| A clean still can hide shimmer on a moving wagon. | Keep narrow lines wide enough to survive at running distance. Preserve filtered transparency on lettering and use mipmapped grain fixed to the model. Compare a moving pass with a settled close-up. Avoid frame-random noise and hard cutoffs on tiny decals. |
| A part can look correct in isolation and fail on the layout. | Check the longest adjacent pair through both curve entries. Check the cab, headlamp pool, exhaust origin and shadow footprint after a body change. The first electric cab camera landed in a window frame even though all four axles followed the track. |
| A catalog needs many copies of the same model. | Build the geometry once. Keep wheel transforms, editable materials and number textures local to each copy. Use the same geometry for the inspector, catalog stills and moving train. |

## When adding a locomotive

Register the engine in [catalog.ts](../src/railway/catalog.ts) and the engine factory in [library.ts](../src/vehicles/library.ts). The factory receives a group and returns a function that takes the distance travelled and the vehicle pose on the track. Separate rotating wheels and rods from the fixed parts. A steam engine can reuse [runningGear](../src/vehicles/chassis.ts) when the dimensions match.

- The cab tuple records forward distance from the center, eye height above the scene origin, lateral offset toward the camera side and initial yaw in radians. Other geometry uses the local rail-head origin. Check this distinction when framing a new window.
- The headlight offset positions the evening beam. Only engines with a chimney emit steam. Set the chimney position from the actual outlet.
- Both the station close-up and the shadow cache have framing assumptions. Revisit them for large overhangs or unusually tall stock. The cached shadow region includes an 8 m safety margin around each vehicle center.
- The current locomotive rig assumes one powered vehicle. A future double-headed train needs two independent animated rigs, even if they share the same geometry.

## When adding scenery

The [garden cottage](../src/world/village.ts) is a useful example. Opening the building shelf creates its model on demand. Removing the last cottage from the table leaves its template available for the next placement.

1. Pick a stable key in [catalog.ts](../src/railway/catalog.ts), set the category, name, description and paint color, and include the key once in `buildingShelf` or `peopleShelf`.
2. Register a function in [village.ts](../src/world/village.ts) that returns a group centered at ground level. Use full-size metres, Y up, with the entrance or figure facing positive Z. The small triangle on the placement outline marks that direction. Give editable surfaces the exact catalog color. The loaded table, inspector and portraits all use copies of this group.
3. Give [plots.ts](../src/world/plots.ts) the full width and depth at ground level, including steps. For example, the cottage uses 8.8 × 7.2 m. The checker leaves another 1.35 m between buildings for eaves and allows people under an overhang. Review any unusually wide roof or staircase on the table. These dimensions estimate visual clearance.
4. To put a model on the starting layout, add a separate [site](../src/world/sites.ts) with a permanent ID, position and rotation. Existing sites such as the station and platform figures can also supply the original model directly. [Settlement](../src/world/settlement.ts) retains the original finish for each style, including after deletion.
5. Try two copies with different finishes. Turn one, move it across a slope, cancel and check the plants and shadows. Confirm another move, reload and remove both. The model should still be available in the catalog. Check a figure on both raised platforms and a building at the track and river edges.

## Repeatable checks

From the repository root, using Node 24, pnpm and an installed Chrome, run

```sh
pnpm test
pnpm build
pnpm check:builder --models --shots --lap
pnpm check:placement --shots --lap
pnpm check:browser --shots --lap --profile
```

The tests cover train order, copy identity, undo, invalid edits, saved layouts, axle placement and spacing. The builder check visits each registered model and verifies visible changes to paint and weathering, plus running numbers on vehicles. After undo, it compares the rendered model with the original capture byte for byte. It also drives a six-vehicle train on a full circuit. Review the saved PNGs in `.local/builder/` and the controlled moving frames in `.local/review/`. A human still needs to judge proportions, unwanted repainting and shimmer.

The [placement check](../tools/placement-check.mjs) exercises both scenery shelves, touch and keyboard controls, drag placement, conflict messages, saved copies, earlier layouts and a full lap with an expanded village. It compares a hillside before placement and after all edited copies have been removed. See the [editor guide](builder.md#3--place-buildings-and-people) for the controls.

For a matched performance comparison, copy the earlier portable file before rebuilding and use the [lap comparison](vertical-slice.md#performance-record). Compare the same camera, speed, resolution and device. Avoid trading away resolution to hide a slower model.

As the collection grows, the next scaling step is to separate the rarely used model recipes from the initial download. Today geometry is made on demand, while the recipes ship together for the offline file. Only introduce an external authoring pipeline when a specific shape or animation justifies the extra work.
