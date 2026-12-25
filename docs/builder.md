# Building Falkenried

**Train, model and scenery editors · 21 December 2026**

After [starting the project](../README.md#start-here), open [the train builder](http://127.0.0.1:5187/?build), [the model inspector](http://127.0.0.1:5187/?model=engine) or [the scenery editor](http://127.0.0.1:5187/?place=cottage). The three illustrations below are the original design studies. Compare them with the first browser captures of [the train](images/live-train.png), [the inspector](images/live-model.png) and [the cottage preview](images/live-place.png). The screens have kept this structure and now take their colors from the layout. See [the interface guide](interface.md).

## One table, two modes

**Run** has the driving controls, cameras and track board. [Play](../README.md#play) hands over every train. **Build** pauses the clock in place and frames the selected miniature. Switching back restores the previous camera mode, speed, direction and play or pause state. If you were following a car that moved in the train, the camera follows its identity to the new position. A single undo history covers applied changes to the layout.

For a quick trial, add a second tanker with **+**, choose **Edit**, paint it cream and give it a new number. Save a variant called “Dairy wagon” and apply the finish. Move it ahead of the red one and replace the locomotive with the blue electric. Choose **Run**. Both tankers keep their finishes. The dairy wagon remains available in the catalog even if you remove the copy on the train.

## 1 · Assemble a train

![A selected red tank wagon at Falkenried, with the catalog beside the layout and the train in order below](images/builder-train.png)

**Catalog** shows what you can use. Search by name, or jump to Locomotives, Wagons, Buildings and People with the buttons above the list. A tanker appears once, with a count such as “2 on layout.” This is a count of virtual copies. Physical ownership and purchasing can come later.

**On layout** lists individual copies with their car position or location. Two identical tankers have two entries. Select either one to bring it into view.

**My train** shows the actual order from engine to tail. Select a car in the strip or on the rails and both views highlight it. On a phone the train strip sits just above the catalog. The menu provides tap controls for every operation that uses dragging.

| I want to… | Interaction | Result |
| --- | --- | --- |
| Switch engines | Select the engine, choose **Replace**, preview another locomotive and confirm. | The engine stays at the same point on the route. The cars keep their order and recouple to fit the new length. |
| Replace the red tanker | Select it, choose **Replace**, then preview a goods van. | Only that slot changes. The other cars keep their finishes. **Cancel** brings the tanker back. |
| Add a second tanker | Choose **+** at the tail or between cars, then pick the tanker. | The new copy gets its own identity. The existing tanker is untouched. |
| Change the order | Drag a car to a gap or use **Move earlier** and **Move later**. | The strip and the train update together. The engine stays at the head in the first version. |
| Take a car off | Choose **Remove from train**. | The remaining cars close the gap. The catalog still holds the model. **Undo** restores the car and its customizations. |

The replacement picker shows only matching types. The preview updates the train length in model millimetres beside **My train** on larger screens. **Details** also shows the resulting train length. The builder rejects a train that would overlap its own tail. This is a geometric check on the current virtual loop. Physical fit remains unverified.

## 2 · Inspect and personalize a single model

![The tank engine in its Branch service finish, showing four paint regions and the soot slider](images/finish-editor.webp)

Click an editable surface such as the cab roof, or choose its name under **Parts**. The swatches and sheen controls follow the selection. **Presets** offers three coordinated treatments for each model type. Weathering applies to the whole miniature, with different effects on different surfaces. [See finish examples and shortcuts](finishes.md).

Double-click or double-tap a detail to make it the center of rotation. Shift-drag or use two fingers to pan. **Home** or the target button frames the miniature again.

Open a catalog item to rotate and zoom around it on a neutral background. Check its dimensions, source and available finishes. A wagon opened from the catalog offers **Add to train**. If you arrived through **Replace**, the button names the target, such as **Replace tank wagon**. Browsing alone leaves the table unchanged.

Open **Edit** on a placed item to work on that copy. For example, paint the second tanker cream and change its number. **Save as variant** adds a named cream tanker to the catalog for later use. Use **Apply to this wagon** to change the second tanker on the track. The first tanker stays red. The original catalog model remains available.

Keep the model's real-world identity separate from its paint. A future manufacturer part number and verified dimensions belong in **Details**. A decorative number painted on the body is editable.

## 3 · Place buildings and people

![A cottage preview beside the station with a highlighted footprint, rotation handle and Place action](images/builder-place.png)

Try [the cottage](http://127.0.0.1:5187/?place=cottage) first. The gold border shows its footprint, with a small triangle at the entrance. The model stays in preview until you confirm it. Tap a clearing, drag the cottage or use the arrow keys to position it. Turn it toward the station and choose **Place**. Switch to **People** and try [a stationmaster](http://127.0.0.1:5187/?place=master). A figure's feet follow the ground, station platform or loading dock. To see the scene from the driver's seat, choose **Run** and use the cab camera (3).

| Goal | Controls |
| --- | --- |
| Start from the catalog | Choose **Place scenery** or press P in Build. Alternatively, drag a catalog model onto the table, use its **+** button or customize it in the inspector and choose **Place on layout**. |
| Get a clear view | Drag empty space to orbit, right-drag to pan and pinch or scroll to zoom. Use **View whole layout** (0) to reach another corner, **Focus on selection** (Home) to check a doorway, and the chevron to collapse the catalog. L toggles dusk. |
| Turn a model | The curved arrow turns by 15° per click, as does R. Hold Shift to reverse. Drag the handle to turn in 5° steps, or hold Shift while dragging for 1° steps. The arrow keys nudge relative to the camera. Shift with an arrow moves 5 cm in full-size railway units. |
| Confirm or cancel | **Place** adds a new copy. **Apply** moves an existing copy. Enter confirms a valid preview. The close button or Escape cancels. A red outline explains a conflict. **Find space** previews a clear location at the current angle. |
| Change an existing copy | Select it on the table or under **On layout**. Use **Move**, **Edit**, or the menu for **Rotate**, **Duplicate** and **Remove from layout**. In the full-table view you can also drag a placed piece directly. A single click on Rotate for a selected, placed model applies a valid turn immediately. Undo reverses it. |
| Recover a mistake | The header arrows or Ctrl/⌘ + Z and Shift + Ctrl/⌘ + Z undo and redo changes. Use **?** and **Restore starting layout** to recover the original train and village. Saved variants survive a reset. |

The nine buildings are the cottage, goods shed, signal box, water tower, village inn, chapel, station, village house and timber mill. The seven figures are the Stationmaster, Porter, Attendant, Passenger, Traveler, Visitor and Commuter. Try [the Visitor](http://127.0.0.1:5187/?model=visitor) or compare the poses on the [development review page](http://127.0.0.1:5187/tools/figures.html). Duplicating an original miniature preserves its particular design and finish. Removing the last one leaves the catalog and any saved variants available.

The editor checks the table edge, track, siding, water, slope, platform edges, fixtures and neighboring models. It allows people under an overhang and leaves extra room between roofs. These checks use approximate footprints. Inspect tight fits from several angles. Track, benches, lamps, platforms, the loading dock and the parked wagon remain fixed. People are still miniatures.

## Current boundaries and next steps

The [layout](../src/railway/layout.ts) holds one ordered train, individual scenery copies and reusable variants. It saves in this browser under `falkenried.layout.v1`. The loader upgrades older layouts in memory and writes the new format after an edit. Reopening restores the last applied layout. Undo and redo start afresh. Model drafts, camera position and driving state stay in memory.

The [train and inspector checks](../tools/builder-check.mjs) exercise replacements, independent finishes, variants and running. The [placement checks](../tools/placement-check.mjs) cover drag and tap placement, blocked locations, editing, reload, old saves, restoration of the hillside and the offline file. The [asset guide](assets.md) explains how to extend the catalog and which visual checks still need human review.

[The latest measurements](finishes.md#motion-and-performance) include the detailed scenery, figures and camera changes. The two checks below record earlier milestones.

### Builder performance check

This first comparison measured the cost of adding the train builder and inspector. It used the original four-vehicle train in both builds. Headless Chrome 159 on Apple M2 with ANGLE Metal ran the portable files with a 1,280 × 800 viewport, 1,600 × 1,000 drawing buffer, hidden controls and a speed of 60 km/h. Each camera result combines two full laps per build, switching the test order between passes. This was a local run on one machine.

| Camera | Before | With builder | 95th percentile frame time before | With builder |
| --- | ---: | ---: | ---: | ---: |
| Follow | 60 fps | 60 fps | 16.8 ms | 16.7 ms |
| Cab | 60 fps | 60 fps | 16.7 ms | 16.7 ms |
| Layout | 60 fps | 60 fps | 16.7 ms | 16.8 ms |

Both versions reached the display refresh limit in this run. The comparison cannot tell us how much performance headroom remains. The four controlled moving screenshots also matched the earlier files byte for byte. The portable HTML grew from about 203 kB to 238 kB compressed. It includes all model recipes. Catalog images are generated locally when needed.

In a separate test the blue electric pulled two differently finished tank wagons, a timber wagon, a goods van and a coach. The six vehicles completed a full lap at 60 fps, with a 1,487 × 1,058 viewport and 1,817 × 1,293 drawing buffer. The [visual review](../design-qa.md) covers the editor screens and interactions.

To repeat the comparison, save the previous portable build and run the [paired lap check](../README.md#build-and-verify). Use `pnpm check:builder --models --shots --lap` for the separate editable train test.

### Scenery editor performance

The baseline for the third screen was [the train builder and inspector at 5657c31](https://github.com/keremk/trainset/commit/5657c310969d149431304baaecb20874ab5f5c79). The two portable builds ran with the same starting village, train, camera, speed, browser, device and pixel budget as above. Each pair alternated order on the second pass. The 95th percentile is the time within which 95% of the frames arrived.

| Camera | Builder only | With scenery editor | 95th percentile before | With scenery editor |
| --- | ---: | ---: | ---: | ---: |
| Follow | 60 fps | 60 fps | 16.7 ms | 16.8 ms |
| Cab | 59.98 fps | 60 fps | 16.8 ms | 16.7 ms |
| Layout | 60 fps | 60 fps | 16.8 ms | 16.7 ms |

All six runs of the scenery editor reached the 60 Hz refresh limit. A difference of 0.1 ms in either direction gives little reason to infer a change in running performance. For these six local launches, the first scene was submitted in 744–792 ms. This measures the start of rendering from the portable file. It excludes network transfer and the time it takes for catalog images to fill in.

The separate `pnpm check:placement --shots --lap` test added one copy of every building and three of every figure, saved and reloaded all 18 extra pieces, then ran a full circuit at 60 km/h. The result was 1,309 frames at 60 fps, with a 16.7 ms 95th percentile and the same 1,600 × 1,000 drawing buffer. The four controlled moving screenshots of the original train matched the baseline byte for byte.

The portable file grew from about 238 kB to 261 kB compressed. The extra code includes the new miniature recipes and editor. It adds no runtime dependency or asset request. The results describe local Chrome on this Mac. Internet startup, physical phones and much larger layouts need separate measurements.

### Possible next steps

Try named revisions so two layouts of the same station can be compared side by side. Consider groups for the platform, benches, signs and lamps when the track itself becomes editable.

Later, the [assistant](vision.md) can use the same controls. For “Make this a passenger train,” preview the proposed changes in the train strip, show which freight cars would come off, and let the user adjust the order before applying the whole change in one undoable step.
