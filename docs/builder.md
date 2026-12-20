# Building Falkenried

**First working editor · 20 December 2026**

Open [the train builder](http://127.0.0.1:5187/?build) or [the model inspector](http://127.0.0.1:5187/?model=engine) after [starting the project](../README.md#start-here). The pictures below are the original design references. Compare them with the current browser captures of [the train](images/live-train.png) and [the inspector](images/live-model.png). The third study describes future scenery placement.

## One table, two modes

**Run** has the driving controls, cameras and route map. **Build** pauses the clock in place and frames the selected miniature. Switching back restores the previous camera mode, speed, direction and play or pause state. If you were following a car that moved in the train, the camera follows its identity to the new position. A single undo history covers applied changes to the layout.

For a quick trial, add a second tanker with **+**, choose **Edit**, paint it cream and give it a new number. Save a variant called “Dairy wagon” and apply the finish. Move it ahead of the red one and replace the locomotive with the blue electric. Choose **Run**. Both tankers keep their finishes. The dairy wagon remains available in the catalog even if you remove the copy on the train.

## 1 · Assemble a train

![A selected red tank wagon at Falkenried, with the catalog beside the layout and the train in order below](images/builder-train.png)

**Catalog** shows what you can use. Search by name or filter by Locomotives, Wagons, Buildings and People. A tanker appears once, with a count such as “2 on layout.” This is a count of virtual copies. Physical ownership and purchasing can come later.

**On layout** lists individual copies with their car position or location. Two identical tankers have two entries. Select either one to bring it into view.

**My train** shows the actual order from engine to tail. Select a car in the strip or on the rails and both views highlight it. On a phone the train strip sits just above the catalog. The menu provides tap controls for every operation that uses dragging.

| I want to… | Interaction | Result |
| --- | --- | --- |
| Switch engines | Select the engine, choose **Replace**, preview another locomotive and confirm. | The engine stays at the same point on the route. The cars keep their order and recouple to fit the new length. |
| Replace the red tanker | Select it, choose **Replace**, then preview a goods van. | Only that slot changes. The other cars keep their finishes. **Cancel** brings the tanker back. |
| Add a second tanker | Choose **+** at the tail or between cars, then pick the tanker. | The new copy gets its own identity. The existing tanker is untouched. |
| Change the order | Drag a car to a gap or use **Move earlier** and **Move later**. | The strip and the train update together. The engine stays at the head in the first version. |
| Take a car off | Choose **Remove from train**. | The remaining cars close the gap. The catalog still holds the model. **Undo** restores the car and its customizations. |

The replacement picker filters by type. The preview updates the train length in model millimetres beside **My train** on larger screens. **Details** also shows the resulting train length. The builder rejects a train that would overlap its own tail. This is a geometric check on the current virtual loop. Physical fit remains unverified.

## 2 · Inspect and personalize a single model

![A single tank engine on a display track, with controls for paint, weathering and running number](images/builder-model.png)

Open a catalog item to rotate and zoom around it on a neutral background. Check its dimensions, source and available finishes. A wagon opened from the catalog offers **Add to train**. If you arrived through **Replace**, the button names the target, such as **Replace tank wagon**. Browsing alone leaves the table unchanged.

Open **Edit** on a placed item to work on that copy. For example, paint the second tanker cream and change its number. **Save as variant** adds a named cream tanker to the catalog for later use. Use **Apply to this wagon** to change the second tanker on the track. The first tanker stays red. The original catalog model remains available.

Keep the model's real-world identity separate from its paint. A future manufacturer part number and verified dimensions belong in **Details**. A decorative number painted on the body is editable.

## 3 · Place buildings and people · proposed

![A cottage preview beside the station with a highlighted footprint, rotation handle and Place action](images/builder-place.png)

Choose **Cottage**, then click or tap the intended spot. Show the actual footprint and entrance direction. Drag to adjust, turn with the handle or **Rotate**, then choose **Place**. If the house intrudes on the railway, highlight the affected edge and explain “Too close to the track.” Keep the preview movable. **Escape** or the close button cancels it.

For a stationmaster, snap the feet to the platform surface and let the user turn the figure toward the train. For either kind of object, selecting it later offers **Move**, **Rotate**, **Edit**, **Duplicate** and **Remove**. On a narrow screen, the catalog becomes a collapsible bottom sheet. All drag actions have a tap alternative.

## Current boundaries and next steps

The [layout](../src/railway/layout.ts) holds one ordered train, the existing scenery and reusable variants. It saves in this browser under `falkenried.layout.v1`. Reopening restores the last applied layout. Undo and redo start afresh. Model drafts, camera position and driving state stay in memory. A reset restores the original train and scenery while retaining variants.

The [browser test](../tools/builder-check.mjs) exercises the duplicate tanker, engine replacement, saved variants, independent numbering, movement and reload. The [asset guide](assets.md) explains how to extend the catalog and which visual checks still need human review.

### Builder performance check

The comparison used the original four-vehicle train in both builds. Headless Chrome 159 on Apple M2 with ANGLE Metal ran the portable files with a 1,280 × 800 viewport, 1,600 × 1,000 drawing buffer, hidden controls and a speed of 60 km/h. Each camera result combines two full laps per build, switching the test order between passes. This was a local run on one machine.

| Camera | Before | With builder | 95th percentile frame time before | With builder |
| --- | ---: | ---: | ---: | ---: |
| Follow | 60 fps | 60 fps | 16.8 ms | 16.7 ms |
| Cab | 60 fps | 60 fps | 16.7 ms | 16.7 ms |
| Layout | 60 fps | 60 fps | 16.7 ms | 16.8 ms |

Both versions reached the display refresh limit in this run. The comparison cannot tell us how much performance headroom remains. The four controlled moving screenshots also matched the earlier files byte for byte. The portable HTML grew from about 203 kB to 238 kB compressed. It includes all model recipes. Catalog images are generated locally when needed.

In a separate test the blue electric pulled two differently finished tank wagons, a timber wagon, a goods van and a coach. The six vehicles completed a full lap at 60 fps, with a 1,487 × 1,058 viewport and 1,817 × 1,293 drawing buffer. The [visual review](../design-qa.md) covers the editor screens and interactions.

To repeat the comparison, save the previous portable build and run the [paired lap check](../README.md#build-and-verify). Use `pnpm check:builder --models --shots --lap` for the separate editable train test.

### Possible next steps

Next, make one cottage and one platform figure placeable. Rebuild affected scenery shadows after placement.

Later, the [assistant](vision.md) can use the same controls. For “Make this a passenger train,” preview the proposed changes in the train strip, show which freight cars would come off, and let the user adjust the order before applying the whole change in one undoable step.
