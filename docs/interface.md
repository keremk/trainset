# Interface guide

[Start page](http://127.0.0.1:5187/) · [All layouts](http://127.0.0.1:5187/?layouts) · [Falkenried builder](http://127.0.0.1:5187/?layout=falkenried&build) · [Bernina Pass builder](http://127.0.0.1:5187/?layout=bernina&build)

![The start page with Christmas in Lapland as a dark blue railway coach, its table below the window and Falkenried next in line](images/start-page.jpg)

## Start page

Every layout is a coach. A clip of the running train plays in its window, and the whole table stands below it at an angle. Drag the table, or use the arrow keys on it, to turn it 48° each way. Scroll sideways or use the arrow keys to reach the next coach.

The bottom row and **All layouts** show every table from above at one scale. The rule on All layouts marks 1 metre. Era filters appear there once there are six layouts.

The owner's layouts come first. The bottom row names both groups, **My layouts** and **Starters**, as soon as there is one. The names stand above the tables, where they take no width on a phone, and stay in view while their group scrolls. On a phone on its side they stand beside the tables. On the coach and in All layouts a yellow **My layout** label has **Export layout** and **Delete** beside it. The label is the same on every livery. Delete always asks first, with the focus on **Keep it**.

The bare address opens the start page. A link with a layout, view or model opens that view directly, so older links still work. The page loads pictures and clips only. The 3D code arrives with the first layout.

## Colors

Each layout has a livery: a set of colors named after the parts of a coach, such as `--body`, `--lining` and `--letter`. They live at the top of [livery.css](../src/interface/livery.css). `data-livery` on an element applies a set to everything inside it.

| Rule | Reason |
| --- | --- |
| White is for lettering and thin lines, never for a surface. | Pale panels glare beside a dark scene. |
| Menus, toolbars and messages use `--raise` with a thin `--edge`. | They stay visible over snow and over dark forest. |
| Models stand in a mid-tone case from `--case-1` to `--case-3`. | Both black engines and white roofs keep their outline. |
| `--sel` marks the main button or current mode on the coach color. `--act` does the same on dark panels. | A red button would vanish on a red coach. |

The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo), in its wider cut for names and headings. One font file is part of the build.

## Controls

[UI SDK](https://ui-sdk.dev/) runs the controls that are hard to get right: drop-downs, menus, dialogs and sliders. [controls.ts](../src/interface/controls.ts) has a small helper for each, and `livery.css` styles their parts. Buttons, tabs, text fields and swatches are plain HTML.

The track board in the corner is one SVG in [board.ts](../src/interface/board.ts), used by Run and Play. Points, signals and trains on it are buttons that also work with the keyboard. Below 1180 px of width or 540 px of height it opens from a button instead. The signs over the scene in Play are HTML that follows the camera. They hide where a hill or the edge of the window is in the way, and signals give way to train names where there is no room.

The railway has single-key shortcuts. An open menu, list or dialog keeps the keyboard to itself, and so does a focused slider for its arrow keys. Use `keyboardTaken` and `movesSlider` when adding a shortcut.

Run starts muted. The speaker button and **M** enable sound. The next button and **T** play the lead engine's whistle or horn while the train runs. The **?** dialog holds the Trains and Scenery volume sliders. Their levels persist across layouts. Verify the buttons against each layout color and at phone widths with `pnpm check:sound --shots`.

The package is a beta, so its version is pinned. Run the browser checks before updating it.

The [analytics banner](analytics.md#consent) sits at the top right under the header and takes the colors of the layout. On phones it fills the width. It stays until the visitor answers. Every help dialog ends with the links to the privacy notice and to the banner.

## Phones

Safari's bars leave an iPhone about 714 px of page height upright and as little as
292 px on its side. `check:start`, `check:builder` and `check:play` test both sizes.

On its side, the camera cutout covers 62 px at each end. Backgrounds run under it;
buttons and text stay clear by padding with `--cut-l` and `--cut-r` from
`livery.css`, for example `max(var(--cut-l), 14px)`. Both are zero everywhere else.

Safari widens the page to run under the cutout after its last `resize` event. Anything
that measures the page needs a `ResizeObserver`, as the scene has in `main.ts`.

## Pictures and clips

[tools/start-media.mjs](../tools/start-media.mjs) renders the artwork in `src/start/media/` from the real scenes: 25 views of each table, two pictures from above, a still and a seven-second loop for the window. It needs Google Chrome, and [ffmpeg](https://ffmpeg.org/) for the clips.

```sh
pnpm build
pnpm start-media
pnpm build
```

Add a layout name, `tables` or `clips` to limit the work, for example `pnpm start-media bernina tables`.

Visitors who ask for less motion or less data keep the still. So does the offline file, which holds one view of each table to stay small.

## Adding a layout

1. Describe it in [projects.ts](../src/railway/projects.ts) with a title, place, era, track, ambience and save key. Choose an [engine sound](../plugin/skills/layout-yard/references/sounds.md) for each locomotive.
2. Choose `signals` for its era: `lights`, or `arms` for older railways. Give its trains `names`. If it has one train, add a `visitor` that comes for Play. Points and signal posts find their places from the track.
3. Give it a livery in `livery.css` and inspector colors in `bench` in [builder.ts](../src/interface/builder.ts).
4. Set the window crop and table size in `framing` in [start.ts](../src/start/start.ts).
5. Render its pictures and clip as above.
6. Run `pnpm check:start --shots` and look at the six window sizes in `.local/start/`. Run `pnpm test`, which checks that every signal stands clear of the track and that **Auto signals** keeps the trains apart.
