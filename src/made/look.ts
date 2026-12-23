// Pictures of the layout for the AI model that works on it. They come from the same
// renderer as the page, so the model judges what its owner will see.
import * as T from 'three';
import { sceneOf, tableTop } from '../project/draft.ts';
import type { Vec } from '../project/format.ts';
import type { Look } from '../project/messages.ts';
import { catalog, isVehicle, type ModelId } from '../railway/catalog.ts';
import { original } from '../railway/layout.ts';
import type { OpenProject } from '../railway/projects.ts';
import type { Frame } from '../railway/line.ts';
import { modelBounds, studioLight } from '../render/portraits.ts';
import type { Navigation } from '../render/navigation.ts';
import { displayTrack } from '../render/studio.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import { sleeperWood } from '../world/ballast.ts';
import type { Route } from '../track/network.ts';
import { unit } from '../track/running.ts';

export interface Stage {
  renderer: T.WebGLRenderer;
  scene: T.Scene;
  nav: Navigation;
  library: ModelLibrary;
  photograph: (w: number, h: number, evening: boolean, aim: () => void, sharp: boolean, at?: number) => HTMLCanvasElement;
  frames: () => Frame[];
  distance: () => number;
  // The main train's route, and how far its locomotive is ahead of its middle
  route: () => Route | undefined;
  lead: () => number;
}
export type Shown = { canvas: HTMLCanvasElement; text: string };
const one = (n: number) => Math.round(n * 10) / 10;
const spot = (v: { x: number; y: number; z: number }) => `[${one(v.x)}, ${one(v.y - tableTop)}, ${one(v.z)}]`;
const good = (v: unknown): v is Vec =>
  Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n) && Math.abs(n) < 900);

export function look(stage: Stage, project: OpenProject, wish: Look): Shown {
  const w = Math.round(Math.min(1600, Math.max(320, wish.width ?? 1280))),
    h = Math.round(Math.min(1200, Math.max(240, wish.height ?? 800)));
  if (wish.model !== undefined) return model(stage, wish, wish.model, w, h);
  const { nav } = stage,
    { camera, controls } = nav;
  const places = project.scene.kind === 'made' ? project.scene.places : [];
  const line = project.line,
    { x: wide, z: deep } = line.extent;
  const evening = !!wish.evening;
  const view = wish.view === 'table' ? 'layout' : (wish.view ?? (wish.from ? 'camera' : 'layout'));
  const place = places.find((p) => p.id === view);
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
  } else if (view === 'layout' || view === 'follow' || view === 'cab' || shots.includes(view)) {
    aim = () => {
      nav.mode(view);
      nav.move(0, stage.frames(), stage.distance());
    };
    text = view === 'layout' ? 'The whole table' : view === 'follow' ? 'Behind the train' : view === 'cab' ? 'From the cab' : view;
  } else
    throw Error(
      'There is no view "' + String(view).slice(0, 40) + '". Use table, above, follow, cab' +
        [...places.map((p) => p.id), ...shots].map((id) => ', ' + id).join('') + ', or give from and look.',
    );
  // Park the train at a place, for this picture only.
  const stop = wish.train === undefined ? (place?.kind === 'station' ? place : undefined) : places.find((p) => p.id === wish.train);
  if (wish.train !== undefined && !stop)
    throw Error('There is no place "' + String(wish.train).slice(0, 40) + '" for the train. ' + (places.length ? 'Places: ' + places.map((p) => p.id).join(', ') : 'This track has no places.'));
  let at: number | undefined;
  const route = stage.route();
  if (stop && route) {
    let best = 90;
    for (let s = 0; s < route.length; s += 10) {
      const p = route.at(s),
        d = Math.hypot(p.x - stop.x, p.z - stop.z);
      if (d < best) [best, at] = [d, s * unit + stage.lead()];
    }
    if (at !== undefined) text += ', with the train at ' + stop.name;
  }
  let where = '';
  const canvas = stage.photograph(
    w,
    h,
    evening,
    () => {
      aim();
      where = `Camera at ${spot(camera.position)}, looking at ${spot(controls.target)}, ${Math.round(camera.fov)}° high`;
      if (view === 'above' || view === 'plan') pins.length = 0;
      if (view === 'above' || view === 'plan') grid(camera, w, h, wide, deep);
    },
    sharp,
    at,
  );
  if (pins.length && (view === 'above' || view === 'plan')) label(canvas);
  return { canvas, text: `${text}${evening ? ', in the evening' : ''}. ${where}.` };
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
function model({ renderer, scene, library }: Stage, wish: Look, name: string, w: number, h: number): Shown {
  const own = good(wish.from) && good(wish.look) ? { from: wish.from, look: wish.look } : undefined;
  if (!own && (wish.from || wish.look)) throw Error('Give both from and look, each as [x, y, z] in the model’s own metres.');
  const id = (Object.hasOwn(catalog, 'made/' + name) ? 'made/' + name : name) as ModelId;
  if (!Object.hasOwn(catalog, id)) {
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
  const { root, finish } = library.display(original(id));
  const bounds = modelBounds(root),
    size = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3()),
    most = Math.max(size.x, size.y, size.z);
  const extras = new T.Group();
  const vehicle = isVehicle(id);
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
  // Fill the frame: every corner of the model just fits.
  const slope = Math.tan((camera.fov * Math.PI) / 360) * 0.88,
    side = new T.Vector3(),
    top = new T.Vector3(),
    back = new T.Vector3(),
    corner = new T.Vector3();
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
  if (own) {
    camera.fov = Math.min(90, Math.max(10, wish.angle ?? 38));
    camera.near = 0.05;
    camera.position.fromArray(own.from);
    camera.lookAt(...(own.look as [number, number, number]));
  }
  for (const [i, dir] of (own ? [[0, 0, 1]] : vehicle ? [[0.55, 0.26, 1], [-0.75, 0.3, -1]] : [[0.62, 0.42, 1], [-0.7, 0.5, -1]]).entries()) {
    if (!own) {
      camera.position.fromArray(dir).normalize().multiplyScalar(range(dir)).add(center);
      camera.lookAt(center);
    }
    camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(null);
    renderer.render(studio, camera);
    c.drawImage(renderer.domElement, vehicle ? 0 : i * across, vehicle ? i * tall : 0, across, tall);
  }
  studio.remove(root, extras);
  finish.dispose();
  const { x, y, z } = size;
  return {
    canvas: out,
    text: `${catalog[id].name}: ${one(x)} m along x, ${one(z)} m along z and ${one(y)} m high. ${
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
