# Falkenried · Train builder and model inspector

20 December 2026 · [Open Build](http://127.0.0.1:5187/?build) · [Inspect the tank engine](http://127.0.0.1:5187/?model=engine)

**Findings**

No open P0, P1 or P2 findings for the first two studies. The comparisons use the existing railway and original procedural miniatures. Scenery placement belongs to the third study and is outside this review.

## Visual evidence

| Screen and state | Design target | Browser capture |
| --- | --- | --- |
| Build, daylight at the station, initial four vehicles, red tank wagon selected | [Train study](docs/images/builder-train.png) | [Live train](docs/images/live-train.png) |
| Catalog, tank engine selected, factory paint, Finish tab, no pending changes | [Inspector study](docs/images/builder-model.png) | [Live inspector](docs/images/live-model.png) |

Each source image is 1,487 × 1,058 pixels. Each live PNG is a 1,487 × 1,058 CSS pixel viewport at device pixel ratio 1, captured in Chrome 159 on Apple M2. One source pixel corresponds to one screenshot pixel. For the full-screen comparison, each pair was placed side by side at the same half scale. For close-ups, matching rectangles were compared side by side at native size, with no density adjustment. Local comparison sheets are in `.local/builder/compare-{train,model}.png` and `.local/builder/detail-*.png`. The four linked full-size images above are the preserved evidence.

### Train builder

![The live builder with the tank wagon selected, a catalog at left and the train in order below](docs/images/live-train.png)

The green header is 76 px tall and the catalog is 372 px wide. The wagon toolbar follows the tank, with a matching gold selection underneath the car in the strip. The train fills the central band of the photograph. The station, locomotive buffers, top walkway and first covered van are visible together. The existing workshop table edge is visible at bottom right.

### Model inspector

![The live inspector showing the green tank engine on its display track with paint and number controls](docs/images/live-model.png)

The timber header ends at 92 px, the controls begin at x = 1,119 and the alternatives span the full width below y = 856. The train fills about 85% of the stage width. The handrails, number plate, wheel spokes, connecting rods, rails and sleepers are distinct. The independent camera keeps the tabletop camera in place.

## Comparison and changes

| Priority and area | Earlier finding and effect | Change and observed result |
| --- | --- | --- |
| P1 · Train framing | At the reference aspect ratio the leading buffers ran into the catalog edge. It was hard to judge the whole engine. | Adjusted the Build camera for vehicle length and aspect ratio. The full train capture shows both leading buffers clear of the catalog, with the selected tanker under its toolbar. |
| P2 · Inspector crop | The engine occupied about two thirds of the stage width and a dark horizon line competed with the wheels. | Tightened the camera fit, used a 19° field of view and softened the backdrop. The full inspector and wheel crop show a complete engine on a continuous warm surface. |
| P2 · Typography and spacing | The brand looked too heavy and the alternative engines ended at the inspector column. | Used regular Georgia for the brand, bold Georgia for model names, and a full-width desktop shelf. The three engine labels and next arrow fit on the same row of previews. |
| P1 · Cab and sight lines | The blue engine's cab view looked into a window post. A few site selections landed behind platform or landscape details. | Adjusted the cab position for each engine and the view angles for fixed sites. Reviewed the four cab views and 17 selection views in `.local/builder/cabs.png` and `.local/builder/places.png`. Scenery positions stayed fixed. |
| P2 · Finish restoration | Returning to factory settings could leave a changed material on parts of the branch engine. | Restored the original materials. After paint, wear and vehicle number changes, undo produced the identical original model capture on all 14 entries. |
| P2 · Alternative engines | Enlarging the thumbnails introduced a few pixels of horizontal overflow. The next arrow scrolled without changing the model. | Clipped the image to its button. The options crop shows complete pantographs and labels. Clicking the arrow on the full shelf now opens Shunter. Narrow or longer shelves still scroll. |

### Focused checks

- **Catalog and train order.** The `catalog` and `cars` crops show the cream panel, two-column spacing, readable labels, amber selection, side profiles and selected underline. Thumbnails use the actual 3D geometry with transparent backgrounds. No obvious halos or missing images were visible.
- **Wagon toolbar.** The `toolbar` pair shows the pointer above the selected wagon, a dark surface, gold Replace button and separate Edit and menu controls. The locomotive and wagon remain clear of the popup.
- **Finish controls.** The `finish` pair shows the serif model title, sans-serif labels, four color swatches, outlined custom color control, wear slider, running number and primary action. The default weathering value is zero so that opening the model preserves the factory finish. A reset-view control accompanies zoom and rotation.
- **Asset fidelity.** The `wheels` and `options` pairs show recognizable boiler fittings, wheel rims, rods, the diesel cab and twin pantographs. The live trains retain their own proportions, metal reflections and markings. The inspector, strip and railway use the same models.
- **Color and content.** The main interface uses pine green `#132d26`, warm paper `#fffaed` and amber `#ffb33f`. The action changes with context, including **Add to train**, **Apply to this wagon** and **Replace locomotive**. The Details tab identifies model origin and approximate dimensions.

## Interaction and device checks

- Ran `pnpm test`, `pnpm build`, `pnpm check:builder --models --shots --lap` and `pnpm check:browser --shots --lap`. All 18 unit tests passed. The browser checks reported no page, console, request or WebGL errors. The portable file also ran with HTTP requests blocked.
- Exercised search, empty results, categories, canvas selection, rotation, zoom, reset, alternative engines, preview and cancel, draft discard, variants, independent copies, drag and drop, insertion, duplication, reordering, removal, undo, redo, page reload and reset. Confirmed the selected car, speed, direction and pause controls through Build and Run. See [measurements](docs/builder.md#builder-performance-check) for the edited train lap and paired runs.
- Checked touch controls in a 390 × 844 phone browser simulation. Reviewed landscape phones at 667 × 375 and 844 × 390, portrait at 320 × 568, tablet at 768 × 1,024 and desktop at 1,024 × 728, 1,280 × 800 and 1,920 × 1,080. The phone train strip sits above the catalog. The inspector stacks the controls below the model. Smaller views allow scrolling within each panel.
- Checked accessible button names and selected states in the in-app browser, keyboard movement, switching with B, focusable controls, and menu alternatives to dragging. A complete screen-reader audit and testing on physical phones remain outside this check.
- Opened the live local preview with an existing electric train, inspected the tank engine and returned to Build. The original electric, tanker, van and coach remained in place. The in-app console showed no errors.

**Open Questions**

None for these two screens. The real-world article numbers and product dimensions still require manufacturer references.

**Implementation Checklist**

1. [x] Compare the two requested states at the reference dimensions.
2. [x] Correct framing, typography, shelf and camera issues.
3. [x] Repeat full-screen and native-size close-up comparisons.
4. [x] Exercise editing, independent copies, alternate engines and Run.
5. [x] Verify touch operation, offline startup, reload and browser errors.

**Follow-up Polish**

- P3 · The rendered finish is a little more matte than the art direction study. Any adjustment should be reviewed in motion against the reference train.
- P3 · Planting remains as in the previous railway. The deferred foliage work is recorded in [the project vision](docs/vision.md).

final result: passed
