# Trainset · Falkenried

A small, navigable H0 railway in a sunlit workshop. Follow the steam engine and its three wagons, zoom down to the moving coupling rods, or ride past the station and across the viaduct. Switch to dusk to see the lamps and the cottage windows.

![Falkenried with the tank engine and its train at the station](docs/images/falkenried.jpg)

This is a visual prototype. The browser builds the models, scenery, lettering and materials from code, with Three.js as the only runtime package. All vehicle designs are original approximations. The train is not a measured model of a particular Märklin item.

## Start here

The generated `dist/falkenried.html` opens directly in a modern browser with WebGL 2, even offline. To rebuild from a clean checkout, use Node.js 24 and pnpm 10.14.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the local railway](http://127.0.0.1:5187/). Vite prints a different port if that one is busy. For a still look at the train, start at [the station](http://127.0.0.1:5187/?still). Press Space to start it moving.

The normal view keeps a fixed rendering resolution. Try [tracking the tanker](http://127.0.0.1:5187/?car=1&s=36) to inspect the ladder and lettering in motion. [Extra detail](http://127.0.0.1:5187/?fullres&car=1&s=36) raises the pixel budget on capable machines. [Adaptive resolution](http://127.0.0.1:5187/?adaptive) is an optional trade-off on slower devices.

| Action | Control |
| --- | --- |
| Orbit, zoom, pan | Drag, scroll or pinch, right-drag or Shift-drag |
| Explore the table | Select Orbit, then use W A S D. Select Orbit again for the wide view. |
| Inspect | Double-click or double-tap. Pick another car to follow it, or a detail on the current car to keep it centred. |
| Choose a camera | 1 Orbit · 2 Follow · 3 Cab · 4 Station · 5 Bridge · 6 Layout |
| Follow the next or previous car | Left or right arrow, or the arrows beside the car name |
| Pause, reverse, adjust speed | Space, R, up or down arrow, or the speed slider |
| Reposition the train | Click the small route map. Station and Bridge have a placement button. Home returns to the starting composition. |
| Lighting, miniature focus, interface | L, F, H. Escape restores the interface. |
| Help | ? |

To inspect the planting, try [the station verge](http://127.0.0.1:5187/?still&cam=-5,2.4,42.5,6,1.85,34&s=32), [the riverside spruce](http://127.0.0.1:5187/?still&cam=-48,6.7,37,-40.5,5.85,26&s=32) or [the woodland path](http://127.0.0.1:5187/?still&cam=6,5,13,22,3.8,11&s=32). These are starting points for the Orbit camera. Press 2 to follow the locomotive and Space to set it moving.

While paused, let the camera settle for a moment. On supported devices the view averages eight samples for smoother edges, then stops drawing. Cab looks forward along the engine, including when reversing. Drag to turn around.

## Review and design notes

- [Compare six landscape views](docs/comparison.html#meadow) from the same camera before and after the scenery update. Each pair links to the corresponding spot in the railway. See the [square capture alongside the original artwork](docs/comparison.html#reference).
- [Compare the first and revised models](docs/comparison.html) with the same camera. The [In motion view](docs/comparison.html#motion) compares the earlier and revised image filters with both trains running. The launch link uses the portable file when opened from disk.
- [Shader guide](shaders-for-a-model-railway.html) contains the original concept artwork and the educational examples.
- [Vertical slice review](docs/vertical-slice.md) covers the rendering techniques, repeatable views, speed measurements and current limits.
- [Architecture under evaluation](docs/architecture.md) explains the separation between railway logic, the 3D scene, and future editor and catalogue data.
- [Product direction](docs/vision.md) describes the potential path from a virtual layout to a checked physical parts list.

## Build and verify

```sh
pnpm test
pnpm build
pnpm preview
```

The build type-checks the app and creates a cacheable static site in `dist/`, plus the self-contained `dist/falkenried.html`. Use the printed preview URL for the normal web build. The generated folder is ignored by Git.

With Google Chrome installed, run the browser checks against the production build in another terminal.

```sh
pnpm check:browser --profile --shots --lap
```

The checks start and stop their own private preview server. They use the installed Chrome through `playwright-core`. All three flags are optional. `--profile` measures three moving views, `--shots` saves local PNGs under `.local/review/` including matched moving frames of all four vehicles, and `--lap` checks a full circuit in the standalone file.

For a performance comparison, save a copy of the portable file in `.local/` before an edit. Rebuild, then use the following command to alternate the two builds over complete laps. Omit `--before` to measure the current build alone. See the [performance record](docs/vertical-slice.md#performance-record) for the conditions and results.

```sh
pnpm check:landscape --before .local/before.html --passes 2 --views follow,cab,layout
```

## Source layout

| Directory | Responsibility |
| --- | --- |
| [src/railway](src/railway) | Route, gauge, vehicle poses, crank geometry and motion |
| [src/vehicles](src/vehicles) | Individual models, common running gear, finishes, coupling and exhaust |
| [src/world](src/world) | Landscape, water, buildings, track, vegetation, people and workshop |
| [src/render](src/render) | Camera, lighting, geometry batching, render resolution and photographic effects |
| [src/shaders](src/shaders) | GLSL for paint, foliage, ground, water, shadows and the lens |
| [src/interface](src/interface) | Keyboard, touch and pointer controls |
| [tests](tests) · [tools](tools) | Simulation and landscape tests, browser checks, lap comparisons and offline packaging |
| [docs](docs) | Product, design and visual review material |

The local shader skill installation is optional for building the project. Its source revision is recorded in [skills-lock.json](skills-lock.json). See [third-party notices](public/third-party.txt) for Three.js and the adapted GLSL functions.
