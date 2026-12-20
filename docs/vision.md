# From a virtual train room to a buildable railway

The long-term goal is a browser-based model railway workshop. Someone should be able to describe a dream layout, see it from the table edge, walk the platform, run trains through it, and take home a plan that respects the physical products they can buy.

Falkenried is a visual and motion study. Its locomotive, wagons and scenery are original, generically styled models. The current stock numbers and painted markings are decorative. No vehicle, turnout or structure in this study represents a verified catalogue item.

## A first experience worth building toward

1. **Measure the space.** Start with a spare-room footprint, door swing, access aisle, reach constraints, scale and track system. Mark the areas that cannot be occupied.
2. **Sketch a journey.** Ask for a station with a passing loop, a stream crossing, a small sawmill and a line that vanishes behind a hill. Show the proposed changes before applying them.
3. **Run it.** Test the longest intended coach through the curves and points. Inspect clearance under bridges and past platforms. Walk the track at ground level or watch from the edge of the table.
4. **Personalise the scene.** Hand-place details, change colours and weathering, vary the season, add figures and generate custom building finishes. Keep these changes editable when the track moves.
5. **Build in the real world.** Export a dimensioned plan and a bill of materials with quantities, compatible alternatives, sources and checked dates. Let the user review availability and initiate purchases separately.

## What must remain true

- A part has an identity, scale, dimensions, connectors and clearance envelope independent of its displayed detail. A distant train and a close train must occupy the same space.
- Keep layout dimensions in physical units. Record which measurements are vendor specifications, measured estimates, visual approximations, or unknown. Never infer actual product geometry from an attractive photograph.
- An example of why this matters is the [Märklin 24130 curve](https://www.marklin.com/products/details/article/24130). Its 360 mm radius and 30° sweep imply 12 pieces for a circle and a 720 mm centreline diameter. Roadbed, vehicle overhang, reach and scenery all require extra space. The prototype uses a different, continuous curve.
- The user and an assistant should edit the same saved layout through the same validated actions. An assistant can propose a diff, explain conflicts and offer alternatives. Support undo, explicit acceptance and reproducible generation.
- Preserve the origin, permissions, version and fit checks of any future vendor assets or generated textures. An illustrative livery should stay distinct from a specific product listing.

## What this experiment should settle

| Question | A useful test |
| --- | --- |
| Can code-built models feel like finely finished metal miniatures? | Inspect the same engine at arm’s length, at rail height, and from above. Compare a moving pass and a paused close-up against the guide. |
| Can visitors navigate without losing the train? | Start from the station, follow a coach, orbit the entire table and return to the engine in one action. |
| Is the download and first frame affordable? | Measure production transfer size and time to interaction on a cold connection. Track slow frames separately. |
| Is a model economically repeatable? | Build a second substantially different engine and record how many components can be reused, how much needs special art work, and whether it meets the same detail bar. |
| Can it become a physical plan? | Try a small closed loop of known real track pieces with verified connectors and a reproducible parts count. This remains future work. |

## Next decisions

The [builder](builder.md) supports catalog browsing, individual finishes, one editable train, movable buildings and figures, and browser-local saves. The tracks and station furniture stay in place. Placement checks use the approximate footprints of the virtual models.

1. Review visual quality with a fixed set of close-ups and a lap on actual target devices. Pick a level of detail for the moving view and the model inspector.
2. Build the first verified track family with straight pieces, curves and one turnout. Test closure, clearances and an invalid placement before a large catalogue.
3. Compare a second procedural locomotive against a compact, separately authored GLB at equal scale, lighting and fidelity. Measure download size, build time, memory, accuracy and effort per variation.
4. Add named layout revisions and reviewable groups of train, finish and scenery changes. Then connect a conversational assistant to those commands.
5. Introduce live supplier data and ordering only after compatibility, provenance and review flows are credible.

Figures are painted static miniatures for the current study. Walking cycles, multiple independently routed trains, operational signals, purchases and generated scene edits are separate experiments.

## Parked for later

**Foliage and landscape realism** is on hold while we explore the builder. Keep the current scenery as the baseline. When we return to it, check close-up spruce needles, repeated branch shapes, fine grass shimmer in motion and the soft shadows where trees, rocks and building foundations meet the ground. Use the [same six cameras](comparison.html#meadow) and [matched lap tests](vertical-slice.md#performance-record). Preserve the train detail, rendering resolution and moving frame rate.
