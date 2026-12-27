# Build

**Placing models, assembling trains and painting · 27 December 2026**

After [starting the project](../README.md#start-here), open [Build at Falkenried](http://127.0.0.1:5187/?build), [a cottage in the hand](http://127.0.0.1:5187/?place=cottage) or [the tank engine on the paint bench](http://127.0.0.1:5187/?model=engine). The colors come from the layout. See [the interface guide](interface.md).

**Run** has the driving controls, cameras and track board. [Play](../README.md#play) hands over every train. **Build** pauses the clock in place. Switching back restores the previous camera, speed, direction and play or pause state. If you were following a car that moved in the train, the camera follows it to its new position.

## Look around and choose

Dragging, scrolling and the letter keys always look around, also with a model in the hand and wherever the drag starts. A model only moves after **Move** or M. So there is nothing to switch.

![The bell tower of Kyoto chosen on the table, with its actions above it and the round handle beside it](images/build-choose.jpg)

| You do | What happens |
| --- | --- |
| Drag, scroll, W A S D | You look around. |
| Point at a model | An outline and its name show what a click would choose. |
| Click it | It's chosen. Its actions appear above it: **Move**, turn, **Paint** and **Take off**. |
| **Move** or M, or take a new model | It's in your hand and follows the pointer. |
| Click the table | It stands there and stays chosen, so you can turn it. |
| Escape | A model that was moved goes back, a new one goes away. |
| Click open ground | Nothing is chosen anymore. |

Whatever can be placed can be chosen: buildings, people, animals and carts, also those that came with the layout. Track, water, bridges, platforms and trees belong to the land. They have no name under the pointer, and trees make room when you build. Small things such as lamps, benches and lanterns aren't models of their own.

| To get around | |
| --- | --- |
| Turn the table | Drag, or Q and E |
| Move over the table | W A S D, or drag with the right button |
| Zoom | Scroll or pinch. It goes to what is under the pointer. |
| Whole table, chosen model | 0, Home. The button at the top left also shows the whole table. |
| Day and dusk | L |

On a touch screen one finger turns the table, two move and zoom, and a tap is a click.

The camera comes closer by itself only from the view of the whole table, and goes back when the model is down. Once you have moved it, it stays where you put it.

## Models in front

![Build in Kyoto in Spring: the whole table with its stations, homes and shops standing in front of it](images/build-front.jpg)

The models for a layout stand in front of its table, without frames or boxes. Three things put a model there:

- It was made for this layout.
- The layout uses it. It stays when the last copy leaves the table.
- You added it from the catalog.

Each model is there once, however many copies stand on the table. Take as many as you like.

| To find a model | |
| --- | --- |
| By kind | **Trains**, **Buildings** and **People** below the row, each with its number of models. Where there is room, types such as **Homes** narrow it further. |
| By name | Press **/** or use **Find a model**. It looks through all three kinds, and offers the catalog for what isn't here. |
| All at once | **All** lifts everything into view, sorted by type, in three sizes. |

The round **i** on a model opens its card: the model in 3D beside a traveler for scale, its facts and its actions. **Remove from this layout** is there for a model that came from the catalog and isn't on the table. It stays in the catalog.

## Place buildings and people

![A family house in the hand over Kyoto, with the ground lit wherever the house fits](images/build-place.jpg)

Click a model, or pull it up onto the table. The ground lights up wherever it fits, and the row steps aside. The model stands on the ground under the pointer. Next to a track or a wall it slides along. Where it has no room it's red, and a click says what is in the way. Click, tap or press Enter to put it down. Escape or **Put back** returns it. Feet follow the ground, a platform or the loading dock.

The model keeps its direction until you turn it, with R or the arrows beside its name. The lit ground follows. Two new models start differently: one that fits nowhere in its usual direction, and one that follows a model you just took off. That one stands as the old one stood.

To see the place from another side, just look around. The model stays in your hand, and only a click puts it down.

Click a model on the table to choose it.

| Goal | Controls |
| --- | --- |
| Move it | Choose **Move** or press M, then click its new place. The arrow keys nudge it relative to the camera, with Shift in steps of 5 cm in full-size railway units. Enter puts it down. |
| Turn it | R or the arrows in its actions turn it by 15°, with Shift the other way. Drag the round handle at its foot for 5° steps, with Shift for 1°. |
| Paint it | **Paint** opens the [paint bench](#paint-a-model) for this copy. **Save as variant** there keeps the paint for more of them. |
| Take it off | **Take off** or Delete. The message offers **Undo**. |
| Put a different one there | Take it off, then take the other one from the front. It starts in the same direction, so it fits into a row of houses. |
| Go back | The header arrows or Ctrl/⌘ + Z, with Shift to redo. **?** has **Restore starting layout** for the original train and scenery. Painted variants survive it. |

The search for free ground checks the table edge, track, siding, water, slope, platform edges, fixtures and neighboring models. It allows people under an overhang and leaves extra room between roofs. These checks use approximate footprints. Inspect tight fits from several angles. A large building may have no free spot on a small table. A message says so and the layout stays as it is.

Track, benches, lamps, platforms, the loading dock and the parked wagon at Falkenried are fixed.

### Those who are on their way

Everyone stands still while you build. In Run they go on. Someone who walks a route takes it along to a new place, if there is room for it. Otherwise they stand still there. Someone also stands still when a building blocks the way, and walks on once it's gone. A copy from the front of the table always stands still.

## Assemble a train

![The trains of Kyoto in Spring above the coupled train, with a coach chosen](images/build-train.jpg)

**Trains** shows the coupled train below the vehicles that can join it. They stand at one scale, so a tank engine is shorter than an express coach.

| Goal | Controls |
| --- | --- |
| Add a car | Click it to couple it at the end, or drag it to its place in the train. |
| Change the engine | Click another engine. It takes the place of the old one, and the cars keep their order. |
| Change the order | Drag a car within the train, or choose it and use the arrows. The engine stays at the head. |
| Swap a car for another model | Choose it, then **Paint**. Pick another car in the strip of models, then **Replace**. |
| Take a car off | Choose it, then **Take off** or press Delete. The others close the gap. |

You can also choose a car on the rails. Two identical tankers are two cars, each with its own paint and number. Build refuses a train that would overlap its own tail. This is a geometric check on the virtual loop. Physical fit remains unverified.

## Paint a model

![The tank engine in its Branch service finish, showing four paint regions and the soot slider](images/finish-editor.webp)

**Paint** in the actions of a model on the table opens that copy. **Paint** on the card of a model starts from the original.

Click a surface such as the cab roof, or choose its name under **Parts**. The swatches and sheen follow. **Presets** offers three coordinated treatments for each model. Weathering applies to the whole miniature, with different effects on different surfaces. [See finish examples and shortcuts](finishes.md). Double-click or double-tap a detail to turn around it. Shift-drag or use two fingers to pan. **Home** or the target button frames the miniature again.

**Apply** changes only the copy you opened. **Save as variant** keeps the paint under a name as a model of its own, which stands in front with the others. Paint the second tanker cream, call it “Dairy wagon”, and couple as many as you like. The first tanker stays red.

A model's real identity is separate from its paint. The article number and dimensions of a product are facts on its card. A number painted on the body is editable.

## The catalog

![The catalog over Kyoto in Spring, in the colors of the app: the index on the left and buildings by type](images/catalog.jpg)

The catalog has every model of every maker, for all layouts. It always wears the colors of the app. There are two ways in:

- **From the catalog** or **Catalog** in Build, Run and Play. The layout waits underneath. **Back to Kyoto in Spring**, Escape or the back button of the browser returns to it. What you added stands in front, marked **New**.
- As a page of its own, from the start page or `?catalog`. The button at the top right says which layout gets the models. `?catalog=kyoto/pagoda` leads straight to one model.

It opens with the four kinds and a row for every maker and layout. The index on the left goes by kind and type, maker and layout. Each line shows how many models it leads to, and combinations add up: **Wagons**, then **Märklin**. A search starts from the whole catalog and looks at names, article numbers, railways, types, countries and eras. The index then shows where the finds are.

**+** adds a model to the layout without leaving the catalog. Click a model for its card, with scale, article, railway and era where they are known. **Place on the layout** and **Add to the train** go straight to the table.

| Maker | Models |
| --- | --- |
| Märklin | After real products, with article numbers and sources |
| Layout Yard Originals | Those of the five starters |
| My creations | Those that came with your own layouts. They stay in your browser. |

Falkenried brought nine buildings, seven figures, a cyclist and its sheep. Try [the Visitor](http://127.0.0.1:5187/?model=visitor) or compare the poses on the [development review page](http://127.0.0.1:5187/tools/figures.html).

## What is stored

The [layout](../src/railway/layout.ts) holds one ordered train, individual scenery copies and painted variants. Falkenried saves in this browser under `falkenried.layout.v1`. The loader upgrades older layouts in memory and writes the new format after an edit. The models that you added or removed are a note of their own beside it, under the same name with `.models` at the end. Undo and redo start afresh with every visit. Unfinished paint, camera position and driving state stay in memory.

The [builder check](../tools/builder-check.mjs) exercises the row, the catalog, painting, variants and trains. The [placement check](../tools/placement-check.mjs) covers looking around, choosing, taking, placing, moving, people on their way, blocked ground, reload, old saves, restoration of the hillside and the offline file. The [asset guide](assets.md) explains how to extend the catalog.

## Measurements

[The latest measurements](finishes.md#motion-and-performance) include the detailed scenery, figures and camera changes. The two checks below record earlier milestones, with the first version of these screens: [the train](images/builder-train.png), [the paint bench](images/builder-model.png) and [the placement view](images/builder-place.png) as designed, and [as](images/live-train.png) [first](images/live-model.png) [built](images/live-place.png).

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

Later, the [assistant](vision.md) can use the same commands. For “Make this a passenger train,” preview the proposed train in front of the table, show which freight cars would come off, and let the user adjust the order before applying the whole change in one undoable step.
