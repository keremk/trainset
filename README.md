# Layout Yard · Trainset

A navigable H0 model railway workshop. Ride the Santa Express around a Christmas market in Lapland, run a steam train around Falkenried, ride a red Swiss electric train through the snow on Bernina Pass, watch the Shinkansen pass Kyoto in cherry blossom, haul freight below the Rockies in Montana in 1905, or take a wartime train through Falkenried in April 1945. Preview the track and its elevations, assemble a train, place houses and figures, then follow it through the finished scene. Switch the signals to Manual, set the points yourself, and see what happens when two trains meet.

[Open Layout Yard](https://layoutyard.com/) · [Ride the Santa Express](https://layoutyard.com/?layout=lapland&view=follow) · [Ride the Bernina Express](https://layoutyard.com/?layout=bernina&view=follow) · [Visit Kyoto](https://layoutyard.com/?layout=kyoto&view=layout) · [Ride through Montana](https://layoutyard.com/?layout=montana&view=follow) · [See Falkenried in 1945](https://layoutyard.com/?layout=falkenried-1945&view=layout) · [Preview High Crossing](https://layoutyard.com/?layout=bernina&track) · [Place a cottage](https://layoutyard.com/?place=cottage) · [Watch the steam train](https://layoutyard.com/?play) · [Drive the trains in Lapland](https://layoutyard.com/?layout=lapland&play&signals=manual)

![Falkenried with the tank engine and its train at the station](docs/images/falkenried.jpg)

The browser builds the models, scenery, lettering and materials from code. Three.js renders them, and [UI SDK](https://ui-sdk.dev/) runs the menus, drop-downs, dialogs and sliders. All vehicle designs are original approximations. Their dimensions and compatibility with specific products such as Märklin models remain unverified.

## Start here

The generated `dist/falkenried.html` opens directly in a modern browser with WebGL 2, even offline. To rebuild from a clean checkout, use Node.js 24 and pnpm 10.14.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the start page](http://127.0.0.1:5187/), [build](http://127.0.0.1:5187/?build), [place a cottage](http://127.0.0.1:5187/?place=cottage), [inspect the tank engine](http://127.0.0.1:5187/?model=engine) or [start the train](http://127.0.0.1:5187/?play). Vite prints a different port if that one is busy. The same query strings work on the portable file.

## Choose a railway

The [start page](http://127.0.0.1:5187/) shows each layout as a railway coach in its own colors. The train runs behind the window and the whole table stands below it. Drag the table to turn it, then choose **Play**, **Build** or **Plan**. With **Play** you go through the coach window into the running railway. A line under the header fills up while the layout is built. The bottom row and [All layouts](http://127.0.0.1:5187/?layouts) show every table from above at the same scale.

Inside a layout, the header has the same place for everything: the engine and **Layouts** lead back to the start page and its other layouts, the menu at the name belongs to this layout, and **Play**, **Build** and **Plan** in the middle are the three things to do with it. Sound, **View** and help are on the right. On a phone held upright the three modes stand at the bottom.

| Layout | Track | Try it locally |
| --- | --- | --- |
| Christmas in Lapland · Arctic Circle, Christmas Eve | Polar Circle · a big oval with a night train, a raised oval around the Christmas market, two joining lines and three gift sidings | [Track](http://127.0.0.1:5187/?layout=lapland&track) · [Play](http://127.0.0.1:5187/?layout=lapland&view=follow) · [Build](http://127.0.0.1:5187/?layout=lapland&build) |
| Falkenried · Bavaria, steam era | Single Loop · one continuous circuit with a decorative siding in the finished scene | [Track](http://127.0.0.1:5187/?layout=falkenried&track) · [Play](http://127.0.0.1:5187/?layout=falkenried&view=follow) |
| Bernina Pass · Swiss Alps, modern era | High Crossing · three circuits, two shuttles, a crossover and a viaduct | [Track](http://127.0.0.1:5187/?layout=bernina&track) · [Play](http://127.0.0.1:5187/?layout=bernina&view=follow) · [Build](http://127.0.0.1:5187/?layout=bernina&build) |
| Kyoto in Spring · Japan, modern era | Double Loop · two level circuits with a train each, an island platform and four river bridges | [Track](http://127.0.0.1:5187/?layout=kyoto&track) · [Play](http://127.0.0.1:5187/?layout=kyoto&view=follow) · [Build](http://127.0.0.1:5187/?layout=kyoto&build) |
| Montana Steam, 1905 · Rural Montana, summer 1905 | Valley and Bluff · a valley main line, a raised town loop with its own train on canyon trestles and a yard with four tracks | [Track](http://127.0.0.1:5187/?layout=montana&track) · [Play](http://127.0.0.1:5187/?layout=montana&view=follow) · [Build](http://127.0.0.1:5187/?layout=montana&build) |
| Falkenried 1945 · Bavaria, April 1945 | Falkenried 1945 · a valley loop, a mountain line through a tunnel, a freight siding and an engine depot with a working turntable and roundhouse | [Track](http://127.0.0.1:5187/?layout=falkenried-1945&track) · [Play](http://127.0.0.1:5187/?layout=falkenried-1945&view=follow) · [Build](http://127.0.0.1:5187/?layout=falkenried-1945&build) |

### Design your own

**Design with AI** on the start page connects Claude, ChatGPT or Codex to Layout Yard. Give it a drawing of a track and describe the place and time. It proposes Märklin H0 track on the table. Once you say yes in the chat, it builds the landscape, trains and colors around it. The layout then works like the ones above, and **Parts and budget** in **Plan** shows the track to order with prices. [How it works](docs/ai-layouts.md).

Your own layouts have a yellow **Yours** label, and come first in the bottom row under **Yours**. **Export layout**, on the coach and in the menu at the name, saves everything as one zip file, in a folder of your choice. **Import a layout** opens that zip in any browser, and **Delete** removes the layout from this one.

Every layout comes with sound effects. Claude and Claude Code can choose built-in sounds and may lack the tools to generate new recordings. For a custom effect, try asking Codex with the Sound plugin to add gulls to a harbor railway. Your browser saves the recording with the layout and includes it in **Export layout**. [How custom sounds work](docs/ai-layouts.md#sound-effects).

Open **Plan**, choose **From above** and scrub along the elevation profile. **Play** shows how the railway fits into its landscape, with the train where you left it. See the [Bernina Pass guide](docs/bernina.md) for routes, cameras, inspiration and physical limits.

## Build

![Build in Kyoto in Spring: the whole table with its stations, homes and shops standing in front of it](docs/images/build-front.jpg)

[The models for a layout](docs/builder.md#models-in-front) stand in front of its table: those made for it, those it uses and those you added. Take one, and the ground where it fits lights up. The [catalog](docs/builder.md#the-catalog) has everything: the models of all five starters, seven engines and cars after real [Märklin products](docs/assets.md#models-after-real-products), and whatever your own layouts brought along.

| Action | How to do it |
| --- | --- |
| Look around | W A S D moves over the table, Q and E turn it, and scrolling or pinching zooms to the pointer. A drag turns the table, wherever it starts. 0 shows the whole table, Home the chosen model. |
| Place a building or person | Click it in front of the table, or pull it up. Click lit ground, or press Enter. R turns it, Escape puts it back. |
| Choose what stands there | Point at a building, person, animal or cart to see its name, and click it. Click open ground to let go. |
| Work on it | **Move** (M) takes it up, and a click puts it down. The other actions turn it (R), paint it, or take it off (Delete). To put a different one there, take it off and pick the other one from the front. |
| Find a model | **Trains**, **Buildings** and **People** below the row, **Find a model** (/), or **All** for everything at once. |
| Choose a train | Under **Trains**, click its name above the coupled cars, or any of its cars on the table. |
| Assemble a train | Click a vehicle to couple it, or drag it to its place. Engines work like cars: put them in front, at the back or in between, and take them off. **R** turns a car around. |
| Change the engine | Take it off, then click another one. It goes in the same place. |
| Add a train | **New train** lights the free track. Click where it should stand. All trains drive in Play. |
| Bring more models | **From the catalog**. Browse by kind, maker or layout, or search. **+** adds a model to this layout. |
| Look at a model up close | The **i** beside it. Drag to turn it. A traveler shows the size. |
| Paint a model | Choose **Paint**, then a part, a color and sheen. **Presets** has three schemes per model. A story such as **Forgotten** and its age [weather it in layers](docs/finishes.md#stories-age-and-layers). **Apply** changes only that copy. Try a slate roof with cream woodwork on [the house](http://127.0.0.1:5187/?model=house). |
| Keep a favorite finish | **Save as variant** puts it in **My creations** in the catalog, for all your layouts. |
| Change the season | **Season** above the table: dry, autumn, snow or just rained, [for the whole table](docs/finishes.md#the-season-of-the-table). |
| Ask AI | Above the table, or on a model or a train. [Claude, ChatGPT or Codex](docs/builder.md#ask-ai) changes it next to this window, and you decide what stays. |
| Undo and redo | Use the arrows above the table, Ctrl or ⌘ + Z, and Shift for redo. The paint bench has its own history. |
| Leave or start over | P goes to **Play**, B comes back. The menu at the name has **Restore starting layout**. **?** has help. |

The first change to a starter makes [your own copy](docs/builder.md#your-own-copy), such as “My Falkenried”. The starter stays as it is, and later versions of the app leave the copy alone.

Applied edits and saved variants are stored locally for this browser and address. The development server, preview server and standalone file have separate storage. A warning appears if storage fails. Undo history lasts for this session. Each layout has its own save. The editor can move buildings, people, animals and carts. The railway and landscape remain fixed, including platforms, the ski lift and the parked timber wagon at Falkenried. Going back to the start page clears the undo history. Play and Plan keep it.

## Play

Play opens with every train running and the signals on **Automatic**, so nothing can crash. It restores the previous speed, direction and play or pause state. For a still look at the train, start at [the station](http://127.0.0.1:5187/?still). Everything on the table waits there. Press Space to start it all.

**Press M or tap the speaker to listen.** Try the Station camera as a train passes, then Cab to hear the difference. Engines and wheels follow the train's speed and position. Christmas in Lapland has a steam train in the winter wind, Falkenried has a short steam whistle and meadow birds, Bernina Pass has an electric train in the mountain wind, Kyoto has high-speed trains by the river, and Montana has a long steam whistle over the prairie. Falkenried 1945 has only its trains, without a background.

Each visit starts muted. A paused train is quiet while the scenery and the other trains go on. Entering Build or Plan or hiding the tab silences the railway. On the site, only the sounds needed for the current layout load when you turn them on.

| Action | Control |
| --- | --- |
| Orbit, zoom, pan | Drag, scroll or pinch, right-drag or Shift-drag |
| Explore the table | Select Orbit, then use W A S D. Select Orbit again for the wide view. |
| Inspect | Double-click or double-tap. Pick another car to follow it, or a detail on the current car to keep it centred. |
| Choose a train | Click its button above the speed, click the train in the scene or on the track board, or press N. Speed, direction and the cameras then belong to that train. |
| Choose a camera | 1 Orbit · 2 Follow · 3 Cab · 6 Layout. Other views depend on the layout, including 4 Station and 5 Bridge on Falkenried and 7 Ski run on Bernina Pass. |
| Look around Falkenried 1945 | 4 [Fighter patrol](http://127.0.0.1:5187/?layout=falkenried-1945&play&view=flight) · 5 [Sherman advance](http://127.0.0.1:5187/?layout=falkenried-1945&play&view=armor) · 8 [Barricaded street](http://127.0.0.1:5187/?layout=falkenried-1945&play&view=street). Drag or zoom while following a plane or tank to inspect it in motion. |
| Follow the next or previous car | Left or right arrow, or the arrows beside the car name |
| Start, stop, reverse, adjust speed | Space, R, up or down arrow, or the speed slider. Only the chosen train stops. The other trains and the scenery go on. |
| Stop all trains | X or **Stop all** |
| Whistle or horn | T or the button beside the speed while the train runs with sound on |
| Sound on or off | M or the speaker button |
| Turn a turntable | Click a number on the dial, or press , and . for the next track and U for half a turn. An engine stops in the middle of the bridge by itself, and turns with it. Try it at the [roundhouse of Falkenried 1945](http://127.0.0.1:5187/?layout=falkenried-1945&play&view=roundhouse). |
| Back to the start | Home |

### Signals: Automatic or Manual

The switch is on the track board, and G turns it. The trains keep running where they are.

| | Automatic | Manual |
| --- | --- | --- |
| Who sets the points and signals | The app | You. Click them in the scene or on the track board. |
| Can trains crash | No. Each one waits until the track ahead is free. | Yes |
| Change the route | Click points on the track board. **Next route** shows while the train still has to clear them. | Set the points ahead of the train. The glowing rails show the way that is set. Points under a train, or just ahead of one, stay as they are until it has passed. |
| Hold a train | Pause it | Click a signal, and click again to release it |
| Move a train by hand | Click the line on the track board. Station and Bridge have a placement button. | Drive it |

At Falkenried, Bernina Pass and Kyoto an extra train arrives with the first switch to Manual. Trains that touch slowly stop with a clank. Faster ones crash: cars leave the rails, and the layout adds something of its own, such as presents in Lapland. **Watch again** replays the crash from another side, and **Put the trains back** returns everything to the start. With reduced motion set in the system, the camera doesn't shake.

### The View menu

**View** in the header holds everything about the picture and the volume. Its choices stay in this browser for all layouts.

| Choice | What it does |
| --- | --- |
| **Light** (L) | Day or dusk |
| **Graphics** | **Auto** adjusts resolution and distant detail as the train runs. **Smoother** favors motion and **More detail** favors sharpness. Try [tracking the tanker](http://127.0.0.1:5187/?car=1&s=36) to compare the lettering in motion. |
| **Animation** | How much of the scenery moves. **Full** shows everything, **Less** thins out snow, petals and smoke, and **Off** leaves a still landscape around the running trains. **Auto** starts with everything, thins it out when the picture can't keep up, and stands still for people who asked their system for reduced motion. |
| **Trains** and **Scenery** | Their volumes |
| **Miniature focus** (F) | A narrow range of focus, as in a photo of a small model |
| **Hide controls** (H) | Only the picture. Escape brings them back. |
| **Full screen** | Where the browser allows it |

Some scenes notice the train: barriers close, cattle and sheep look up, a rider races along, petals and leaves whirl up behind it, and Falkenried's stationmaster gives the signal to leave.

To inspect the planting, try [the station verge](http://127.0.0.1:5187/?still&cam=-5,2.4,42.5,6,1.85,34&s=32), [the riverside spruce](http://127.0.0.1:5187/?still&cam=-48,6.7,37,-40.5,5.85,26&s=32) or [the woodland path](http://127.0.0.1:5187/?still&cam=6,5,13,22,3.8,11&s=32). These are starting points for the Orbit camera. Press 2 to follow the locomotive and Space to set it moving.

For the sharpest picture, open a view with `still` in its address, or pause every train with **Animation** off, and let the camera settle for a moment. On supported devices the view averages eight samples for smoother edges, then stops drawing. Cab looks forward along the engine, including when reversing. Drag to turn around.

See [how Play works](docs/architecture.md#play).

## Review and design notes

- [Proposed iterations](docs/plans/README.md) start with three playable railways, then cover editing by conversation, external agents and sketch input.
- [High Crossing geometry notes](docs/plans/high-crossing.md) explain the overpass, crossover and unresolved physical fit. The [standalone study](http://127.0.0.1:5187/tools/track-study/) runs the same track with a short freight train.
- [Finishes, figures and motion checks](docs/finishes.md) explains the paint controls and records comparisons with the previous build.
- [Turn the figures side by side](http://127.0.0.1:5187/tools/figures.html) with the development server running. This page shows the seven original platform figures.
- [Interface guide](docs/interface.md) explains the start page, layout colors, shared controls and how to add a layout.
- [Designing a layout with an AI app](docs/ai-layouts.md) explains the project format, the track solver, how scenery code is kept apart and the connector.
- [Builder guide and design studies](docs/builder.md) cover the train, inspector and scenery editor.
- [Adding a model](docs/assets.md) walks through a new wagon, a building or figure, the reusable components and checks for future assets.
- [Compare six landscape views](docs/comparison.html#meadow) from the same camera before and after the scenery update. Each pair links to the corresponding spot in the railway. See the [square capture alongside the original artwork](docs/comparison.html#reference).
- [Compare the first and revised models](docs/comparison.html) with the same camera. The [In motion view](docs/comparison.html#motion) compares the earlier and revised image filters with both trains running. The launch link uses the portable file when opened from disk.
- [Shader guide](shaders-for-a-model-railway.html) contains the original concept artwork and the educational examples.
- [Vertical slice review](docs/vertical-slice.md) covers the rendering techniques, repeatable views, speed measurements and current limits.
- [Analytics](docs/analytics.md) lists what the site counts, the consent banner and the PostHog dashboard.
- [Architecture under evaluation](docs/architecture.md) explains how editable layout data, railway logic and the 3D scene fit together.
- [Product direction](docs/vision.md) describes the potential path from a virtual layout to a checked physical parts list.

## Build and verify

```sh
pnpm test
pnpm build
pnpm preview
```

The build type-checks the app and creates a cacheable static site in `dist/`, plus the self-contained `dist/falkenried.html`. This file includes all six layouts and their sounds. Its start page shows still pictures in place of the moving windows and turning tables. Use the printed preview URL for the normal web build. The generated folder is ignored by Git.

With Google Chrome installed, run the browser checks against the production build in another terminal.

```sh
pnpm check:builder --models --shots --lap
pnpm check:placement --shots --lap
pnpm check:start --shots
pnpm check:bernina --shots --lap
pnpm check:season
pnpm check:ask
pnpm check:starters
pnpm check:browser --profile --shots --lap
pnpm check:play
pnpm check:sound --shots
pnpm check:connector
pnpm check:analytics
```

The Bernina check changes layouts over the start page, inspects the track in Plan, tries all seven cameras, edits a train and places winter scenery. It checks mobile widths and an offline round trip. Add `--shots` for screenshots under `.local/bernina/` and `--lap` for a timed station circuit.

The Play check drives two trains, holds one at a signal, goes back to **Automatic**, crashes them, watches the replay and puts them back. It also tries ten window sizes on three layouts. Add `--shots` for screenshots under `.local/review/`.

The season check changes all six tables with the menu, and checks the picture, undo and reloading. The Ask AI check plays the AI app and paints, weathers, rebuilds and adds models through the real connector on this computer. Add `--shots` to the season check for screenshots under `.local/season/`.

The sound check measures the audio from all six layouts inside Chrome. It covers changing locomotives, speed, mute, pause, hidden tabs, phone controls, offline use and browsers without audio support. Screenshots go to `.local/sounds/`. The connector check also attaches a whistle, restores it, and plays it from browser storage and from an exported copy.

The start page check turns a table, visits every coach and link, and tries eight window sizes with All layouts at each. It serves the build with the published headers, so a blocked font, picture or clip fails the check. Screenshots go to `.local/start/`. After changing a model file of a set, run `pnpm catalog <set>`. After changing a scene, build, run `pnpm start-media` to refresh its pictures and clips, then build again. See [the interface guide](docs/interface.md#pictures-and-clips).

These checks start and stop a private preview server. They use the installed Chrome through `playwright-core`. All flags are optional. The builder check exercises mouse, keyboard and touch, verifies edits after reloading, and opens the portable inspector offline. It also brings a model from the catalog to a layout and removes it again. Its `--models` flag checks each catalog entry, `--shots` saves PNGs in `.local/builder/`, and `--lap` runs an edited train for a full circuit.

The placement check takes models in the hand, puts them down with mouse, touch and keyboard, tries free and blocked ground, undo, removal, figure and building finishes, old saves, reload and offline use. Its `--lap` option adds nine buildings and nine figures and follows the original train through a complete circuit.

The browser check first verifies that [contact shadows](docs/architecture.md#contact-shadows) leave smooth surfaces clear and darken the base of a raised edge. Use `--profile` to measure three moving views, `--shots` to save local PNGs under `.local/review/` including matched moving frames of all four original vehicles, and `--lap` to check a full circuit in the standalone file.

For a performance comparison, save a copy of the portable file in `.local/` before an edit. Rebuild, then use the following command to alternate the two builds over complete laps. Omit `--before` to measure the current build alone. See the [editor measurements](docs/builder.md#scenery-editor-performance) and the [original landscape comparison](docs/vertical-slice.md#performance-record) for conditions and results.

```sh
pnpm check:landscape --before .local/before.html --passes 2 --views follow,cab,layout
pnpm check:landscape --layout falkenried-1945 --views follow,flight,armor
pnpm check:orbit --before .local/before.html --views tank,engine,master,cottage,house,layout,far --timing --shots
```

Use `--layout` to measure a starter over the length of its first circuit. The camera names come from that layout.
The results include median time to the first submitted scene (`readyMs`) and frame times over the full distance.
For a comparison, choose cameras that exist in both builds.

The orbit check runs matched turns at two rates, then times real motion without reading pixels back. The image comparisons in `.local/orbit/` include moving edges as well as flicker. Review them alongside [the test conditions](docs/finishes.md#motion-and-performance).

## Publishing

[Cloudflare deployment](docs/deploy.md) covers the two hostnames, local authentication, dry runs, release checks and rollback. Publishing runs from a maintainer's machine. A Git push alone does not publish the site.

```sh
pnpm deploy:production --dry-run
pnpm deploy:connector
pnpm deploy:production
pnpm check:live
```

## Source layout

| Directory | Responsibility |
| --- | --- |
| [src/railway](src/railway) | Catalog, layout commands, local save format, route, gauge, vehicle poses, crank geometry and motion |
| [src/play](src/play) | Points, signals, several drivers on one track, collisions and their effects |
| [src/catalog](src/catalog) | The catalog of everything, as a page and over a layout: types, brands, facts and pictures of all models, their bodies on demand. Which models belong to a layout |
| [src/maerklin](src/maerklin) | Models after Märklin products, with article numbers and sources |
| [src/vehicles](src/vehicles) | Individual models, common running gear, finishes, coupling and exhaust |
| [src/sound](src/sound) | Sound effects made with the Sound plugin, train and scenery playback, camera position and volume |
| [src/track](src/track) | The track plan, elevations, routes, shared train movement, preview controls and tabletop |
| [src/project](src/project) | The format of a layout, drafts from AI apps, their storage and the panel beside the track |
| [src/box](src/box) · [src/made](src/made) | The scenery kit and its isolated worker · building, placing, lighting and photographing what comes out of it |
| [src/ai](src/ai) | Ask AI: the dialog, the AI apps, the connection and the strip beside the model |
| [src/parts](src/parts) | The parts list with order numbers and budget |
| [connector](connector) · [plugin](plugin) | The MCP connector for AI apps · the guides and the plugin for Claude and Codex |
| [src/alps](src/alps) | Winter terrain, forest, structures, ski run, travelers and camera sight lines |
| [src/world](src/world) | Landscape, water, buildings, track, vegetation, people and workshop |
| [src/render](src/render) | Camera, lighting, geometry batching, render resolution and photographic effects |
| [src/shaders](src/shaders) | GLSL for paint, foliage, ground, placement outlines, water, shadows and the lens |
| [src/start](src/start) | Start page, its pictures and window clips |
| [src/analytics](src/analytics) | Page counts, the consent banner and the privacy notice |
| [src/interface](src/interface) | Shared controls, Build with the models in front of the table, paint bench, driver controls, keyboard and touch |
| [tests](tests) · [tools](tools) | Simulation, landscape and placement tests, browser checks, lap comparisons and offline packaging |
| [docs](docs) | Product, design and visual review material |

The local shader skill installation is optional for building the project. Its source revision is recorded in [skills-lock.json](skills-lock.json). See [third-party notices](public/third-party.txt) for Three.js, UI SDK, the Archivo typeface, Tabler Icons, PostHog and the adapted GLSL functions.
