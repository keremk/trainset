// Pictures of the layout for the AI model that works on it. They come from the same
// renderer as the page, so the model judges what its owner will see.
import * as T from 'three';
import { sceneOf, tableTop } from '../project/draft.ts';
import { turntableView } from '../project/facts.ts';
import type { Vec } from '../project/format.ts';
import type { Look } from '../project/messages.ts';
import { catalog, isVehicle, type ModelId } from '../railway/catalog.ts';
import { original, type Item } from '../railway/layout.ts';
import type { OpenProject } from '../railway/projects.ts';
import type { Frame } from '../railway/line.ts';
import { time } from '../motion/air.ts';
import type { Drift } from '../motion/drift.ts';
import { isReady } from '../catalog/bodies.ts';
import { Life } from '../motion/life.ts';
import { travel, type Motion } from '../motion/motions.ts';
import { modelBounds, studioLight } from '../render/portraits.ts';
import type { Navigation } from '../render/navigation.ts';
import { indoors } from '../render/season-kinds.ts';
import { displayTrack } from '../render/studio.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import { sleeperWood } from '../world/ballast.ts';
import type { Route } from '../track/network.ts';
import { unit } from '../track/running.ts';

export interface Stage {
  // Smoke and sparks of a model
  drifts?: (id: ModelId) => readonly Drift[] | undefined;
  renderer: T.WebGLRenderer;
  scene: T.Scene;
  nav: Navigation;
  library: ModelLibrary;
  // With "film", several moments while the trains run
  // Draws the table as it is in its season
  season: <R>(draw: () => R) => R;
  photograph: (w: number, h: number, evening: boolean, aim: () => void, sharp: boolean, at?: number, film?: Film) => HTMLCanvasElement[];
  frames: () => Frame[];
  distance: () => number;
  // The main train's route, and how far its locomotive is ahead of its middle
  route: () => Route | undefined;
  lead: () => number;
}
export type Film = { moments: number; seconds: number };
export type Shown = { canvas: HTMLCanvasElement; text: string };
const one = (n: number) => Math.round(n * 10) / 10;
const spot = (v: { x: number; y: number; z: number }) => `[${one(v.x)}, ${one(v.y - tableTop)}, ${one(v.z)}]`;
const good = (v: unknown): v is Vec =>
  Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n) && Math.abs(n) < 900);

// Between 2 and 6 moments, two side by side
const filmOf = ({ moments, seconds }: Look): Film | undefined => {
  if (moments === undefined && seconds === undefined) return;
  const n = Math.round(Number(moments ?? 4)),
    s = Number(seconds ?? 1);
  if (!(n >= 2 && n <= 6) || !(s >= 0.1 && s <= 10)) throw Error('A film has 2 to 6 moments, 0.1 to 10 seconds apart.');
  return { moments: n, seconds: s };
};
// "shown" is a model as the owner has painted it, instead of a plain one.
export function look(stage: Stage, project: OpenProject, wish: Look, shown?: Item): Shown {
  const film = filmOf(wish),
    w = Math.round(Math.min(1600, Math.max(320, wish.width ?? (film ? 800 : 1280)))),
    h = Math.round(Math.min(1200, Math.max(240, wish.height ?? (film ? 500 : 800))));
  if (shown || wish.model !== undefined) return model(stage, wish, wish.model ?? '', w, h, film, shown);
  const { nav } = stage,
    { camera, controls } = nav;
  const places = project.scene.kind === 'made' ? project.scene.places : [];
  const line = project.line,
    { x: wide, z: deep } = line.extent;
  const evening = !!wish.evening;
  const view = wish.view === 'table' ? 'layout' : (wish.view ?? (wish.from ? 'camera' : 'layout'));
  const place = places.find((p) => p.id === view),
    table = line.turntables.find((t) => t.id === view);
  const shots = project.look.cameras.shots.map((s) => s.id);
  let sharp = false,
    text = '';
  const free = (from: T.Vector3, to: T.Vector3, angle: number) => {
    nav.mode('free');
    camera.fov = angle;
    camera.updateProjectionMatrix();
    camera.position.copy(from);
    controls.target.copy(to);
    camera.lookAt(to);
  };
  const v = (p: Vec) => new T.Vector3(p[0], p[1] + tableTop, p[2]);
  let aim: () => void;
  if (good(wish.from) || good(wish.look)) {
    if (!good(wish.from) || !good(wish.look)) throw Error('Give both from and look, each as [x, y, z] in scene metres.');
    const from = v(wish.from),
      to = v(wish.look);
    if (from.distanceTo(to) < 0.5) throw Error('from and look are the same point.');
    sharp = true;
    aim = () => free(from, to, Math.min(90, Math.max(10, wish.angle ?? 38)));
    text = 'Your own camera';
  } else if (view === 'above' || view === 'plan') {
    sharp = true;
    text = 'From above. The back edge is at the top. Grid in scene metres';
    aim = () => {
      const fov = 16,
        range = Math.max(deep, (wide * h) / w) * 1.13;
      free(
        new T.Vector3(0, tableTop + range / Math.tan((fov * Math.PI) / 360), 0.01),
        new T.Vector3(0, tableTop, 0),
        fov,
      );
    };
  } else if (place) {
    const [x, z] = sceneOf(line as { center: { x: number; z: number } }, place.x, place.z),
      y = place.height * unit,
      a = (place.degrees * Math.PI) / 180,
      side = Math.cos(a) * (z > 0 ? 1 : -1) >= 0 ? 1 : -1;
    aim = () =>
      free(
        v([x - Math.cos(a) * 26 - Math.sin(a) * 38 * side, y + 24, z - Math.sin(a) * 26 + Math.cos(a) * 38 * side]),
        v([x, y + 2, z]),
        wish.angle ?? 38,
      );
    text = place.name;
  } else if (table && !shots.includes(view)) {
    const { look: to, from } = turntableView(line, table);
    aim = () => free(v(from), v(to), wish.angle ?? 44);
    text = table.name;
  } else if (view === 'layout' || view === 'follow' || view === 'cab' || shots.includes(view)) {
    aim = () => {
      nav.mode(view);
      nav.move(0, stage.frames(), stage.distance());
    };
    text = view === 'layout' ? 'The whole table' : view === 'follow' ? 'Behind the train' : view === 'cab' ? 'From the cab' : view;
  } else
    throw Error(
      'There is no view "' + String(view).slice(0, 40) + '". Use table, above, follow, cab' +
        [...places.map((p) => p.id), ...line.turntables.map((t) => t.id).filter((id) => !shots.includes(id)), ...shots].map((id) => ', ' + id).join('') + ', or give from and look.',
    );
  // Park the train at a place, for this picture only.
  const here = wish.train === 'here' && !places.some((p) => p.id === 'here');
  const stop = here ? undefined : wish.train === undefined ? (place?.kind === 'station' ? place : undefined) : places.find((p) => p.id === wish.train);
  if (wish.train !== undefined && !stop && !here)
    throw Error('There is no place "' + String(wish.train).slice(0, 40) + '" for the train. ' + (places.length ? 'Places: ' + places.map((p) => p.id).join(', ') : 'This track has no places.'));
  let at: number | undefined;
  const route = stage.route();
  if ((stop || here) && route) {
    let goal = stop as { x: number; z: number } | undefined;
    if (!goal) {
      // Where the camera looks, on the plan
      nav.borrow(w / h, () => {
        aim();
        const [x, z] = sceneOf(line as { center: { x: number; z: number } }, 0, 0);
        goal = { x: (controls.target.x - x) / unit, z: (controls.target.z - z) / unit };
      });
    }
    let best = stop ? 90 : 700;
    for (let s = 0; s < route.length; s += 10) {
      const p = route.at(s),
        d = Math.hypot(p.x - goal!.x, p.z - goal!.z);
      // A place is the middle of the train. Elsewhere the engine is what passes.
      if (d < best) [best, at] = [d, s * unit + (stop ? stage.lead() : 0)];
    }
    if (at !== undefined) text += (film ? ', the train passing ' : ', with the train ') + (stop ? 'at ' + stop.name : 'where you look');
    else if (here) throw Error('The main train does not come near what this camera looks at.');
  }
  let where = '';
  const pictures = stage.photograph(
    w,
    h,
    evening,
    () => {
      aim();
      where = `Camera at ${spot(camera.position)}, looking at ${spot(controls.target)}, ${Math.round(camera.fov)}° high`;
      pins.length = 0;
      if (view === 'above' || view === 'plan') grid(camera, w, h, wide, deep);
    },
    sharp,
    at,
    film,
  );
  if (pins.length) pictures.forEach(label);
  return {
    canvas: film ? strip(pictures, film) : pictures[0],
    text: `${text}${evening ? ', in the evening' : ''}. ${where}.${film ? told(film) : ''}`,
  };
}
const told = ({ moments, seconds }: Film) => ` ${moments} moments, ${seconds} s apart, from left to right and then down.`;
// The moments of a film on one sheet, each with its time
function strip(pictures: HTMLCanvasElement[], { seconds }: Film) {
  const { width: w, height: h } = pictures[0],
    sheet = document.createElement('canvas');
  sheet.width = w * 2 + 6;
  sheet.height = (h + 6) * Math.ceil(pictures.length / 2) - 6;
  const c = sheet.getContext('2d')!;
  c.fillStyle = '#111';
  c.fillRect(0, 0, sheet.width, sheet.height);
  c.font = '600 17px system-ui, sans-serif';
  c.textBaseline = 'top';
  c.lineJoin = 'round';
  c.lineWidth = 4;
  pictures.forEach((picture, i) => {
    const x = (i % 2) * (w + 6),
      y = Math.floor(i / 2) * (h + 6),
      text = one(i * seconds) + ' s';
    c.drawImage(picture, x, y);
    c.strokeStyle = '#000b';
    c.strokeText(text, x + 12, y + 11);
    c.fillStyle = '#fff';
    c.fillText(text, x + 12, y + 11);
  });
  return sheet;
}

// ---- A grid over the picture from above, to read positions from
const pins: { text: string; from: [number, number]; to: [number, number] }[] = [];
function grid(camera: T.PerspectiveCamera, w: number, h: number, wide: number, deep: number) {
  camera.updateMatrixWorld();
  const p = new T.Vector3();
  const at = (x: number, z: number): [number, number] => {
    p.set(x, tableTop, z).project(camera);
    return [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h];
  };
  const step = wide > 130 ? 40 : 20;
  for (let x = -Math.floor(wide / step) * step; x <= wide; x += step)
    pins.push({ text: 'x ' + x, from: at(x, -deep - 3), to: at(x, deep + 3) });
  for (let z = -Math.floor(deep / step) * step; z <= deep; z += step)
    pins.push({ text: 'z ' + z, from: at(-wide - 3, z), to: at(wide + 3, z) });
}
function label(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!;
  c.font = '600 15px system-ui, sans-serif';
  c.textBaseline = 'middle';
  c.lineWidth = 1;
  for (const { text, from, to } of pins) {
    c.strokeStyle = '#ffffff55';
    c.beginPath();
    c.moveTo(...from);
    c.lineTo(...to);
    c.stroke();
    const upright = text[0] === 'x';
    c.textAlign = upright ? 'center' : 'right';
    const x = from[0] - (upright ? 0 : 5),
      y = from[1] - (upright ? 11 : 0);
    c.strokeStyle = '#000b';
    c.lineWidth = 3.5;
    c.strokeText(text, x, y);
    c.lineWidth = 1;
    c.fillStyle = '#fff';
    c.fillText(text, x, y);
  }
}

// ---- One model alone, from the front and from behind, beside a person for scale
let table: { scene: T.Scene; floor: T.Mesh; key: T.DirectionalLight } | undefined;
function model({ renderer, scene, library, drifts }: Stage, wish: Look, name: string, w: number, h: number, film?: Film, shown?: Item): Shown {
  const own = good(wish.from) && good(wish.look) ? { from: wish.from, look: wish.look } : undefined;
  if (!own && (wish.from || wish.look)) throw Error('Give both from and look, each as [x, y, z] in the model’s own metres.');
  const id = shown?.model ?? ((Object.hasOwn(catalog, 'made/' + name) ? 'made/' + name : name) as ModelId);
  if (!Object.hasOwn(catalog, id) || !isReady(id)) {
    const known = Object.keys(catalog).filter((key) => key.startsWith('made/'));
    throw Error('There is no model "' + String(name).slice(0, 40) + '". ' + (known.length ? 'Yours: ' + known.map((k) => k.slice(5)).join(', ') : 'You have written none yet.'));
  }
  if (!table) {
    const s = new T.Scene(),
      key = studioLight(s, scene.environment);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = 3;
    key.shadow.bias = -0.0002;
    key.shadow.normalBias = 0.01;
    s.background = new T.Color(0xb9c0c2);
    const floor = new T.Mesh(new T.PlaneGeometry(1200, 1200), new T.MeshStandardMaterial({ color: 0xa3a9a8, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    s.add(floor, key.target);
    s.fog = new T.Fog(0xb9c0c2, 1, 2);
    table = { scene: s, floor, key };
  }
  const { scene: studio, floor, key } = table;
  const { root, finish } = library.display(shown ?? original(id));
  const bounds = modelBounds(root),
    size = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3()),
    most = Math.max(size.x, size.y, size.z);
  const extras = new T.Group();
  const vehicle = isVehicle(id);
  if (vehicle && film) throw Error('A vehicle alone stands still. To see its wheels turn, use the view follow with moments, or your own camera with train: "here".');
  if (vehicle) extras.add(displayTrack(catalog[id].length, sleeperWood()));
  if (catalog[id].kind !== 'People') {
    const person = library.display(original('passenger')).root;
    person.position.set(bounds.max.x + 1.2, 0, vehicle ? 2.6 : bounds.max.z * 0.7);
    extras.add(person);
  }
  studio.add(root, extras);
  root.traverse((o) => {
    if (o instanceof T.Mesh && !o.material.transparent) o.castShadow = o.receiveShadow = true;
  });
  floor.position.y = vehicle ? -0.373 : 0;
  key.position.set(most * 0.95, most * 1.5 + size.y, most * 0.85);
  key.target.position.copy(center);
  Object.assign(key.shadow.camera, { left: -most, right: most, bottom: -most, top: most, near: 0.1, far: most * 5 + 20 });
  key.shadow.camera.updateProjectionMatrix();
  Object.assign(studio.fog!, { near: most * 7, far: most * 26 });
  const camera = new T.PerspectiveCamera(24, 1, 0.1, most * 40 + 50);
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const c = out.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  const tall = h / (vehicle && !own ? 2 : 1),
    across = w / (vehicle || own ? 1 : 2);
  camera.aspect = across / tall;
  // Two samples in each direction, because this canvas has no smoothing of its own
  renderer.setDrawingBufferSize(across * 2, tall * 2, 1);
  // The model with its own motions. Legs walk on the spot, and a train comes halfway.
  const action = ({ moments, seconds }: Film) => {
    const life = new Life(),
      far = travel({ path: [[0, 0], [0, 400]], ends: 'again' }),
      walks = (root.children as T.Mesh[]).some((o) => (o.geometry?.userData.motions as Motion[] | undefined)?.some((m) => m.does === 'step'));
    life.figure(root, walks ? far : undefined);
    const site = { group: root, current: { model: id, pose: { x: 0, y: 0, z: 0, yaw: 0 } } };
    life.breathe(studio, [site], [], () => drifts?.(id));
    const train = [{ x: center.x, z: bounds.max.z + 3, speed: 12, fast: 0.4 }];
    const run = (span: number, near: boolean) => {
      for (let left = span; left > 1e-6; left -= 0.05) {
        const dt = Math.min(0.05, left);
        time.value += dt;
        life.update(dt, near ? train : []);
      }
      root.position.set(0, 0, 0);
      root.updateMatrixWorld(true);
    };
    run(2, false);
    camera.aspect = w / h;
    renderer.setDrawingBufferSize(w * 2, h * 2, 1);
    const dir = [0.62, 0.42, 1];
    aimed();
    const pictures = Array.from({ length: moments }, (_, k) => {
      if (k) run(seconds, k >= moments / 2);
      if (!own) {
        camera.position.fromArray(dir).normalize().multiplyScalar(range(dir)).add(center);
        camera.lookAt(center);
      }
      camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = true;
      renderer.setRenderTarget(null);
      indoors();
      renderer.render(studio, camera);
      const picture = document.createElement('canvas');
      picture.width = w;
      picture.height = h;
      const c = picture.getContext('2d')!;
      c.imageSmoothingQuality = 'high';
      c.drawImage(renderer.domElement, 0, 0, w, h);
      return picture;
    });
    life.dispose();
    return pictures;
  };
  // Fill the frame: every corner of the model just fits.
  const slope = Math.tan((camera.fov * Math.PI) / 360) * 0.88,
    side = new T.Vector3(),
    top = new T.Vector3(),
    back = new T.Vector3(),
    corner = new T.Vector3();
  const clear = () => {
    studio.remove(root, extras);
    finish.dispose();
  };
  const measured = () => `${catalog[id].name}: ${one(size.x)} m along x, ${one(size.z)} m along z and ${one(size.y)} m high. `;
  const aimed = () => {
    if (!own) return;
    camera.fov = Math.min(90, Math.max(10, wish.angle ?? 38));
    camera.near = 0.05;
    camera.position.fromArray(own.from);
    camera.lookAt(...(own.look as [number, number, number]));
  };
  const range = (dir: number[]) => {
    back.fromArray(dir).normalize();
    side.set(0, 1, 0).cross(back).normalize();
    top.crossVectors(back, side);
    let far = 0;
    for (let i = 0; i < 8; i++) {
      corner.set((i & 1 ? 0.5 : -0.5) * size.x, (i & 2 ? 0.5 : -0.5) * size.y, (i & 4 ? 0.5 : -0.5) * size.z);
      const wide = Math.max(Math.abs(corner.dot(side)) / camera.aspect, Math.abs(corner.dot(top)));
      far = Math.max(far, wide / slope + corner.dot(back));
    }
    return far;
  };
  if (film) {
    const pictures = action(film);
    clear();
    return { canvas: strip(pictures, film), text: `${measured()}${own ? 'Your own camera.' : 'Its front (+z).'}${told(film)} From the middle on, a train is near.` };
  }
  aimed();
  for (const [i, dir] of (own ? [[0, 0, 1]] : vehicle ? [[0.55, 0.26, 1], [-0.75, 0.3, -1]] : [[0.62, 0.42, 1], [-0.7, 0.5, -1]]).entries()) {
    if (!own) {
      camera.position.fromArray(dir).normalize().multiplyScalar(range(dir)).add(center);
      camera.lookAt(center);
    }
    camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(null);
    indoors();
    renderer.render(studio, camera);
    c.drawImage(renderer.domElement, vehicle ? 0 : i * across, vehicle ? i * tall : 0, across, tall);
  }
  clear();
  return {
    canvas: out,
    text: `${measured()}${
      own ? 'Your own camera.' : `The first picture shows its front (+z)${vehicle ? ' and +x is forward' : ''}, the second its back.`
    }${wish.evening ? ' A model alone is always shown by day.' : ''}`,
  };
}

// Base64 for the connector, small enough to send
export function encode(canvas: HTMLCanvasElement) {
  for (const quality of [0.88, 0.78, 0.62, 0.45]) {
    const data = canvas.toDataURL('image/jpeg', quality).split(',')[1];
    if (data.length < 1_300_000) return data;
  }
  throw Error('The picture is too large.');
}
