# Interface guide

[Start page](http://127.0.0.1:5187/) · [All layouts](http://127.0.0.1:5187/?layouts) · [Falkenried builder](http://127.0.0.1:5187/?layout=falkenried&build) · [Bernina Pass builder](http://127.0.0.1:5187/?layout=bernina&build)

![The start page with Christmas in Lapland as a dark blue railway coach, its table below the window and Falkenried next in line](images/start-page.jpg)

## Start page

Every layout is a coach. A clip of the running train plays in its window, and the whole table stands below it at an angle. Drag the table, or use the arrow keys on it, to turn it 48° each way. Scroll sideways or use the arrow keys to reach the next coach.

The bottom row and **All layouts** show every table from above at one scale. The rule on All layouts marks 1 metre. On phones and upright tablets the scale of All layouts shrinks until its widest table fits, and on upright phones the header has only the engine and the name. Era filters appear there once there are six layouts.

The owner's layouts come first: [copies of starters](builder.md#your-own-copy) and layouts that AI made. A starter that has a copy links to it below its buttons. A copy has the pictures of its starter until Play or Build has made its own. The bottom row names both groups, **Yours** and **Starters**, as soon as there is one. The names stand above the tables, where they take no width on a phone, and stay in view while their group scrolls. On a phone on its side they stand beside the tables. Every coach has a label, **Yours** in yellow or **Starter**. On an own layout **Export layout** and **Delete** stand beside it. The yellow is the same on every livery. Delete always asks first, with the focus on **Keep it**.

The bare address opens the start page. A link with a layout, view or model opens that view directly, so older links still work. The page loads pictures and clips only. Once it rests, it fetches the header and controls of a layout, about 100 kB, so that the first click is answered at once. The 3D code arrives with the first layout.

The start page and the catalog are pages of their own. On the way from one to the other, the browser keeps the old page in view until the new one is built, and then fades it out ([index.html](../index.html), [entry.ts](../src/entry.ts)). A browser without this feature changes pages at once.

## Header

One bar on every page, in [header.ts](../src/interface/header.ts) for a layout and [site-header.ts](../src/interface/site-header.ts) for the start page and the catalog. In a layout it wears the colors of the coach. Everything in it has one kind of job:

| Place | What belongs there |
| --- | --- |
| Left | Where am I: the engine, **Layouts**, the name with its menu, **Yours** or **Starter**. The menu is about this layout only. Other layouts are on the start page. |
| Middle | What am I doing: **Play**, **Build**, **Plan**. They never disappear. |
| Right | How do I see and hear it: sound, **View**, help |

Tools that belong to one mode stand on the scene: undo, season and Ask AI in Build, the tabs and views in Plan, signals on the track board and the whistle beside the speed in Play. Help only explains.

[page.ts](../src/interface/page.ts) changes between the modes without loading a page. The last choice wins, however fast they follow each other. Plan doesn't need the scenery, so a link to it builds the scenery only when somebody asks for Play or Build.

On a phone held upright the name takes the header and the modes stand at the bottom, near the thumb. The menus open as sheets from below. The open track board shares the screen with the railway: below it upright, beside it on its side. Tablets do the same. Only a wide window has room for the board in a corner of the scene. A row that scrolls sideways, such as the cameras or the routes in Plan, fades out where it goes on (`slides` in [controls.ts](../src/interface/controls.ts)).

## Opening a layout

[opening.ts](../src/interface/opening.ts) covers the wait. Play goes through the coach window: its clip grows to the whole screen and keeps running until the scene stands behind it, seen from the same place. [films.ts](../src/start/films.ts) says where each clip was filmed. Build and Plan lift the picture of the table instead. The line under the header follows the real steps, and the panel names them. Should a step fail, the panel says what to do.

## Colors

Each layout has a livery: a set of colors named after the parts of a coach, such as `--body`, `--lining` and `--letter`. They live in `theme` of each layout in [src/project](../src/project). [theme.ts](../src/project/theme.ts) turns them into CSS and adds the ground under the models in Build, `--g0` to `--g2`. `data-livery` on an element applies a set to everything inside it.

| Rule | Reason |
| --- | --- |
| White is for lettering and thin lines, never for a surface. | Pale panels glare beside a dark scene. |
| Menus, toolbars and messages use `--raise` with a thin `--edge`. | They stay visible over snow and over dark forest. |
| Models stand on a mid-tone ground, from `--g0` to `--g2` in Build and from `--case-1` to `--case-3` beside the track plan. | Both black engines and white roofs keep their outline. |
| `--sel` marks the main button or current mode on the coach color. `--act` does the same on dark panels. | A red button would vanish on a red coach. |

The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo), in its wider cut for names and headings. One font file is part of the build.

## Controls

[UI SDK](https://ui-sdk.dev/) runs the controls that are hard to get right: drop-downs, menus, dialogs and sliders. [controls.ts](../src/interface/controls.ts) has a small helper for each, and `livery.css` styles their parts. Buttons, tabs, text fields and swatches are plain HTML.

The track board in the corner is one SVG in [board.ts](../src/interface/board.ts), used in Play. Points, signals and trains on it are buttons that also work with the keyboard. Up to 1180 px of width or 540 px of height it opens from a button instead, and takes its own part of the screen (`--board`). The signs over the scene are HTML that follows the camera. Points and signals have them only on **Manual**. They hide where a hill or the edge of the window is in the way, and signals give way to train names where there is no room.

The season is a menu above the table in Build, with an icon that shows the current one. Its names and icons are in [season.ts](../src/railway/season.ts).

The railway has single-key shortcuts. An open menu, list or dialog keeps the keyboard to itself, and so does a focused slider for its arrow keys. Use `keyboardTaken` and `movesSlider` when adding a shortcut.

Play starts muted. The speaker button and **M** enable sound. The button beside the speed and **T** play the lead engine's whistle or horn while the train runs. **View** holds the Trains and Scenery volume sliders. Their levels persist across layouts. Verify the buttons against each layout color and at phone widths with `pnpm check:sound --shots`.

The package is a beta, so its version is pinned. Run the browser checks before updating it.

The [analytics banner](analytics.md#consent) sits at the top right under the header and takes the colors of the layout. On phones it fills the width. In Plan it leaves the tabs free. It stays until the visitor answers. Every help dialog ends with the links to the privacy notice and to the banner.

## Phones

Safari's bars leave an iPhone about 714 px of page height upright and as little as
292 px on its side. `check:start`, `check:builder` and `check:play` test both sizes.

On its side, the camera cutout covers 62 px at each end. Backgrounds run under it;
buttons and text stay clear by padding with `--cut-l` and `--cut-r` from
`livery.css`, for example `max(var(--cut-l), 14px)`. Both are zero everywhere else.

Safari widens the page to run under the cutout after its last `resize` event. Anything
that measures the page needs a `ResizeObserver`, as the scene has in `main.ts`.

## Models in front, and the catalog

The front of the table belongs to the layout and wears its colors. The catalog belongs to the app and wears cream, dark green and brass, also when it opens over a layout. [The builder guide](builder.md) describes both from the side of the user.

| Rule | Reason |
| --- | --- |
| Models stand free, with a shadow and a name. No frames, cards or boards. | The pictures have a clear background, so the model itself is the button. |
| Vehicles share one scale. Buildings and people have softened differences. | A hen house at the scale of a church would be a dot. |
| Names get two lines, then an ellipsis. No model is cut off or left out. | Every size of model has to fit. |
| The table keeps at least half of the window. A model in the hand gets all of it. | The table is what people came for. |
| Every control has one job. Keys, wheel and drags look around, a click chooses or puts down, and only **Move** takes something up. | A drag that turns the table or moves a house, depending on where it starts, does the wrong thing half the time. Tools to switch between are one more thing to think about. |
| What can be placed can be chosen, and shows its name under the pointer. | Two houses that look alike must not behave differently because one came with the layout. |
| Only the owner turns a model or takes back the camera. | What moves by itself has to be corrected by hand. |
| Numbers of models are always real. A choice that leads nowhere is dimmed. | Nobody clicks into an empty page. |

[front.ts](../src/interface/front.ts) draws the row and the coupled train, [everything.ts](../src/interface/everything.ts) the full view, and [builder.ts](../src/interface/builder.ts) holds what is chosen or in the hand. [stage.ts](../src/render/stage.ts) frames the table in the space that is left, and [open-ground.ts](../src/render/open-ground.ts) finds and lights the free ground.

[navigation.ts](../src/render/navigation.ts) moves the camera and knows nothing about models. The builder tells a click from a drag by the distance: 5 px with a mouse, 9 px with a finger.

On phones the kinds, search and catalog share one line, and the row scrolls sideways. A drag upwards takes a model. On its side, a phone gets smaller models. The catalog puts its index above the models, and a card fills the screen.

## Pictures and clips

[tools/start-media.mjs](../tools/start-media.mjs) renders the artwork in `src/start/media/` from the real scenes: 25 views of each table, two pictures from above, a still and a seven-second loop for the window, and the same loop upright for phones. It needs Google Chrome, and [ffmpeg](https://ffmpeg.org/) for the clips.

```sh
pnpm build
pnpm start-media
pnpm build
```

Add a layout name, `tables`, `clips` or `upright` to limit the work, for example `pnpm start-media bernina tables`.

When a recording skips or repeats frames, use `pnpm start-media falkenried-1945 clips upright --frames`.
This advances the railway by 1/30 second per picture and gives Chrome time to finish each frame. Check
the reported opening position against `at` and `up` in [films.ts](../src/start/films.ts) so the train
continues from the right spot when someone opens the layout. The extra capture time only affects production of the clips.

Visitors who ask for less motion or less data keep the still. So does the offline file, which holds one view of each table to stay small.

## Adding a layout

1. Describe it in [projects.ts](../src/railway/projects.ts) with a title, place, era, track, ambience and save key. Choose an [engine sound](../plugin/skills/layout-yard/references/sounds.md) for each locomotive.
2. Choose `signals` for its era: `lights`, or `arms` for older railways. Give its trains `names`. If it has one train, add a `visitor` that comes with the first switch to **Manual**. Points and signal posts find their places from the track.
3. Give it a `theme` and the colors of its paint bench in `bench`, both in its file in [src/project](../src/project).
4. Set the window crop and table size in `framing` in [start.ts](../src/start/start.ts).
5. Render its pictures and clip as above. Run `pnpm catalog <layout>` for its models, so that every other layout offers them.
6. Run `pnpm check:start --shots` and look at the eight window sizes in `.local/start/`. Run `pnpm test`, which checks that every signal stands clear of the track and that **Automatic** keeps the trains apart.
