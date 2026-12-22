# Falkenried · Train builder, model inspector and scenery editor

20 December 2026 · [Open Build](http://127.0.0.1:5187/?build) · [Inspect the tank engine](http://127.0.0.1:5187/?model=engine) · [Place a cottage](http://127.0.0.1:5187/?place=cottage) · [Place a stationmaster](http://127.0.0.1:5187/?place=master)

This review records the first version of these screens. Their colors, type and controls have changed since. See [the interface guide](docs/interface.md).

**Findings**

No open P0, P1 or P2 findings for the three studies. All three screens use the same navigable railway and catalog models. The scenery review covers both the placement preview and subsequent changes to individual copies.

## Visual evidence

| Screen and state | Design target | Browser capture |
| --- | --- | --- |
| Build, daylight at the station, initial four vehicles, red tank wagon selected | [Train study](docs/images/builder-train.png) | [Live train](docs/images/live-train.png) |
| Catalog, tank engine selected, factory paint, Finish tab, no pending changes | [Inspector study](docs/images/builder-model.png) | [Live inspector](docs/images/live-model.png) |
| Placement, daylight, original train, Buildings shelf open, cottage awaiting confirmation | [Placement study](docs/images/builder-place.png) | [Live placement](docs/images/live-place.png) |

Each source image and each live PNG is 1,487 × 1,058 pixels. Chrome 159 on Apple M2 used a 1,487 × 1,058 CSS pixel viewport and a device scale factor of 1. For the full-screen comparison, each pair was placed side by side at the same half scale. For close-ups, matching rectangles were compared side by side at native size, with no density adjustment. Local comparison sheets are in `.local/builder/compare-{train,model,place}.png` and `.local/builder/detail-*.png`. The six linked full-size images above are the preserved evidence.

### Train builder

![The live builder with the tank wagon selected, a catalog at left and the train in order below](docs/images/live-train.png)

The green header is 76 px tall and the catalog is 372 px wide. The new **Place scenery** button fits between the mode control and the history arrows. The wagon toolbar follows the tank, with a matching gold selection underneath the car in the strip. The train fills the central band of the photograph. The station, locomotive buffers, top walkway and first covered van are visible together. The existing workshop table edge is visible at bottom right.

### Model inspector

![The live inspector showing the green tank engine on its display track with paint and number controls](docs/images/live-model.png)

The timber header ends at 92 px, the controls begin at x = 1,119 and the alternatives span the full width below y = 856. The train fills about 85% of the stage width. The handrails, number plate, wheel spokes, connecting rods, rails and sleepers are distinct. The independent camera keeps the tabletop camera in place.

### Scenery editor

![The full railway view with the cottage highlighted above the coach and the Buildings catalog below](docs/images/live-place.png)

The station and engine occupy the left half, with the selected cottage uphill on the right. The toolbar is 381 × 54 px at (974, 99), just clear of the chimney. The gold outline follows the foundation, with the turn control to its right. The full-width shelf starts at (25, 775), is 262 px tall and shows the six buildings from the study in order. The arrow reveals the station, village house and timber mill. A collapsing shelf and two camera buttons leave room to navigate the table.

The design study puts a bridge by the platform. This camera shows the railway's existing bend, platform and forest. The actual river crossing lies farther down the line. Moving it to match the study would change the track layout. The extra controls above the shelf support returning, framing and finding the selected model.

## Comparison and changes

| Priority and area | Earlier finding and effect | Change and observed result |
| --- | --- | --- |
| P1 · Train framing | At the reference aspect ratio the leading buffers ran into the catalog edge. It was hard to judge the whole engine. | Adjusted the Build camera for vehicle length and aspect ratio. The full train capture shows both leading buffers clear of the catalog, with the selected tanker under its toolbar. |
| P2 · Inspector crop | The engine occupied about two thirds of the stage width and a dark horizon line competed with the wheels. | Tightened the camera fit, used a 19° field of view and softened the backdrop. The full inspector and wheel crop show a complete engine on a continuous warm surface. |
| P2 · Typography and spacing | The brand looked too heavy and the alternative engines ended at the inspector column. | Used regular Georgia for the brand, bold Georgia for model names, and a full-width desktop shelf. The three engine labels and next arrow fit on the same row of previews. |
| P1 · Cab and sight lines | The blue engine's cab view looked into a window post. A few site selections landed behind platform or landscape details. | Adjusted the cab position for each engine and the view angles for the starter sites. Reviewed the four cab views and 17 original selection views in `.local/builder/cabs.png` and `.local/builder/places.png`. Added position-based framing for moved copies. |
| P2 · Finish restoration | Returning to factory settings could leave a changed material on parts of the branch engine. | Restored the original materials. After paint, wear and applicable number changes, undo produced the identical original model capture on all 20 catalog entries. |
| P2 · Alternative engines | Enlarging the thumbnails introduced a few pixels of horizontal overflow. The next arrow scrolled without changing the model. | Clipped the image to its button. The options crop shows complete pantographs and labels. Clicking the arrow on the full shelf now opens Shunter. Narrow or longer shelves still scroll. |

### Scenery comparison history

| Priority and area | Earlier finding and effect | Change and observed result |
| --- | --- | --- |
| P1 · First cottage previews | The slope hid parts of the footprint. The turn control appeared over the coach. There was too little space for turning in place. | Adjusted the suggested site, fitted a foundation and raised the ground beneath the model. The cottage crop now shows a clear entrance, lit front edge and a turn control above the carriage. The default site accepts each of 24 successive 15° headings. |
| P1 · Conflicting placement | A previous save message could remain when the next position was blocked. It was unclear which position would persist. | Clear the old message as a preview starts. The blocked capture shows a red edge, “Too close to the track”, a disabled Apply button and Find space. Enter leaves the last saved position intact. |
| P2 · Second shelf review | The first two buildings faced away from the angles in the study, and the chimney crowded the selection border. | Reframed the transparent portraits. The two shelf crops show the cottage entrance and the shed loading doors, with room for the selection border, a single line of text and the paging arrow. |
| P2 · Figure and small screens | The toolbar could obscure a cap or chimney. The overview lost contrast on phones and the long board was difficult to reach. | Allowed space for the actual header and toolbar. On narrow phones the overhead view puts the long side down the screen and docks the controls below the table. Checked the visible cap, roofline, outline and controls in the stationmaster, phone, short-window and square captures. |

### Focused checks

- **Catalog and train order.** The `catalog` and `cars` crops show the cream panel, two-column spacing, readable labels, amber selection, side profiles and selected underline. Thumbnails use the actual 3D geometry with transparent backgrounds. No obvious halos or missing images were visible.
- **Wagon toolbar.** The `toolbar` pair shows the pointer above the selected wagon, a dark surface, gold Replace button and separate Edit and menu controls. The locomotive and wagon remain clear of the popup.
- **Finish controls.** The `finish` pair shows the serif model title, sans-serif labels, four color swatches, outlined custom color control, wear slider, running number and primary action. The default weathering value is zero so that opening the model preserves the factory finish. A reset-view control accompanies zoom and rotation.
- **Asset fidelity.** The `wheels` and `options` pairs show recognizable boiler fittings, wheel rims, rods, the diesel cab and twin pantographs. The live trains retain their own proportions, metal reflections and markings. The inspector, strip and railway use the same models.
- **Color and content.** The main interface uses pine green `#132d26`, warm paper `#fffaed` and amber `#ffb33f`. The action changes with context, including **Add to train**, **Apply to this wagon** and **Replace locomotive**. The Details tab identifies model origin and approximate dimensions.
- **Placement typography and contrast.** The header and shelf crops show regular Georgia with a serif fallback, about 43 px and 32 px respectively. Tight tracking (−0.043 and −0.032 em) and near-single line height distinguish them from the spaced scale caption. Model labels use the system sans-serif stack with Arial fallback at about 17 px, weight 460 and 1.15 line height. Both remain legible at native size with normal browser smoothing. None of the starter names wraps or clips. The selected tab is heavier, with an underline. Cream type contrasts with the shaded pine shelf. Amber `#ffbc53` marks selection and confirmation. A red warning includes the reason in text.
- **Placement detail.** The header, cottage, platform and both shelf crops show the inset gold rules, rounded corners, narrow gaps and subtle shadows. The rail crest, tools and actions use the project's icon set. Transparent portraits use the live model geometry and materials. The tower pipe, signal box stairs, inn awnings and chapel spire remain visible without obvious masking or compression artifacts. The station name, engine lining and tanker ladder are legible at the wider angle.

## Interaction and device checks

- Ran `pnpm test`, `pnpm build`, `pnpm check:builder --models --shots --lap`, `pnpm check:placement --shots --lap` and `pnpm check:browser --shots --lap`. All 26 unit tests passed. The browser checks reported no page, console, request or WebGL errors. The portable file also ran with HTTP requests blocked.
- Placed copies from the side catalog, inspector and shelf. Tested both catalog drags, tapping a destination, dragging in the scene, flipping through views, turning with the handle and keyboard, fine movement, canceling, undo, redo, repainting, duplication and removal. Checked independent finishes, older saves and reload. Confirmed the last copy can be removed and its model used again. The same 847 × 469 hillside crop matched byte for byte after restoring the ground, shadows and plants.
- Reviewed `desk-place-master.png`, `phone-place.png`, `place-blocked.png`, `place-overhead.png` and `place-populated.png` in `.local/builder/`. Tested the controls with touch emulation at 390 × 844. Checked the 905 × 560 layout, a 1,512 × 982 CSS pixel screen at scale factor 2 and the 1,225 × 1,246 in-app preview with an existing electric train. The preview opened without a placement being saved and the in-app console showed no errors.
- Exercised search, empty results, categories, canvas selection, rotation, zoom, reset, alternative engines, preview and cancel, draft discard, variants, independent copies, drag and drop, insertion, duplication, reordering, removal, undo, redo, page reload and reset. Confirmed the selected car, speed, direction and pause controls through Build and Run. See the [train builder](docs/builder.md#builder-performance-check) and [scenery editor](docs/builder.md#scenery-editor-performance) measurements for the edited train, expanded village and paired laps.
- Checked touch controls in a 390 × 844 phone browser simulation. Reviewed landscape phones at 667 × 375 and 844 × 390, portrait at 320 × 568, tablet at 768 × 1,024 and desktop at 1,024 × 728, 1,280 × 800 and 1,920 × 1,080. The phone train strip sits above the catalog. The inspector stacks the controls below the model. Smaller views allow scrolling within each panel.
- Checked accessible button names and selected states in the in-app browser, keyboard movement, switching with B, focusable controls, and menu alternatives to dragging. A complete screen-reader audit and testing on physical phones remain outside this check.
- Opened the live local preview with an existing electric train, inspected the tank engine and returned to Build. The original electric, tanker, van and coach remained in place. The in-app console showed no errors.

**Open Questions**

None for these three screens. The real-world article numbers, dimensions and physical clearances still require manufacturer references.

**Implementation Checklist**

1. [x] Compare all three states at the reference dimensions.
2. [x] Correct framing, typography, shelf and camera issues.
3. [x] Repeat full-screen and native-size close-up comparisons.
4. [x] Exercise editing, independent copies, alternate engines, scenery placement and Run.
5. [x] Verify touch operation, offline startup, reload and browser errors.

**Follow-up Polish**

- P3 · The rendered finish is a little more matte than the art direction study. Any adjustment should be reviewed in motion against the reference train.
- P3 · The existing planting now clears beneath buildings and returns after removal. Close-up work on individual trees and grass is still deferred in [the project vision](docs/vision.md#parked-for-later).

final result: passed
