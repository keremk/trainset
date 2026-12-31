// Pictures of single models that stand free: no box, no floor, only a soft shadow. They look right on
// any color. The catalog tool takes them once for every model. The app itself draws only what the
// tool can't know: a model in the owner's paint, and models of the owner's layouts.
import * as T from 'three';
import { catalog, isVehicle } from '../railway/catalog.ts';
import type { Item } from '../railway/layout.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import { indoors } from './season-kinds.ts';

// "stand" is a portrait from the front corner. "train" shows every vehicle at one scale and without
// perspective, so that the pictures couple into a train.
export type View = 'stand' | 'train';
export interface Frame {
  // The picture, and the model without its shadow within it
  w: number;
  h: number;
  box: readonly [x: number, y: number, w: number, h: number];
  // Where the picture was cut out of the whole shot
  cut: readonly [x: number, y: number];
  // Pixels for each full-size meter at the middle of the model
  per: number;
  // Width, height and depth in full-size meters
  size: readonly [number, number, number];
  // Where the back and the front of a vehicle stand on the rails
  ends?: readonly [back: number, y: number, front: number, y2: number];
}
// A vehicle can look to the end of its train.
export type Sitter = Item & { turned?: true };
export interface Picture {
  canvas: HTMLCanvasElement;
  frame: Frame;
}

const high = 560,
  trainScale = 30;
const up = new T.Vector3(0, 1, 0);
const layerOf = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true })! };
};

export class Photographer {
  private renderer: T.WebGLRenderer;
  private library: ModelLibrary;
  private scene = new T.Scene();
  private key = new T.DirectionalLight(0xfff1dc, 3.5);
  private rim = new T.DirectionalLight(0xdfe9ff, 1.3);
  private floor = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: 1 }));
  private near = new T.PerspectiveCamera(16, 1.5, 1, 2000);
  private flat = new T.OrthographicCamera(-1, 1, 1, -1, 1, 2000);
  private target: T.WebGLRenderTarget;

  constructor(renderer: T.WebGLRenderer, reflections: T.Texture | null, library: ModelLibrary) {
    this.renderer = renderer;
    this.library = library;
    const { key, scene, floor } = this;
    scene.environment = reflections;
    scene.environmentIntensity = 0.9;
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.03;
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.visible = false;
    scene.add(key, key.target, this.rim, floor, new T.HemisphereLight(0xffffff, 0xd8c9b8, 0.75));
    this.target = new T.WebGLRenderTarget(16, 16, { samples: 4, colorSpace: T.SRGBColorSpace });
    // three gives only a canvas or a headset the film look of the app. This picture needs it, too,
    // and has to store what comes out as it is.
    Object.assign(this.target, { isXRRenderTarget: true });
    this.target.texture.internalFormat = 'RGBA8';
  }

  // The model with its shadow. More rays make a smoother shadow and take longer.
  shoot(item: Sitter, view: View, rays = 84, site?: string): Picture {
    return this.studio(item, view, site, (set) => {
      const { w, h } = set,
        shadow = this.shadow(set, rays),
        model = layerOf(w, h),
        whole = layerOf(w, h);
      const seen = this.render(set, model.ctx);
      const box = bounds(seen, w, h, 20);
      whole.ctx.putImageData(shadow, 0, 0);
      whole.ctx.drawImage(model.canvas, 0, 0);
      const [l, t, r, b] = bounds(whole.ctx.getImageData(0, 0, w, h), w, h, 3);
      const picture = layerOf(r - l + 1, b - t + 1);
      picture.ctx.drawImage(whole.canvas, -l, -t);
      const at = (x: number) => {
        const p = new T.Vector3(x, set.bounds.min.y, set.middle.z).project(set.eye);
        return [Math.round(((p.x + 1) / 2) * w - l), Math.round(((1 - p.y) / 2) * h - t)] as const;
      };
      return {
        canvas: picture.canvas,
        frame: {
          w: picture.canvas.width,
          h: picture.canvas.height,
          box: [box[0] - l, box[1] - t, box[2] - box[0] + 1, box[3] - box[1] + 1],
          cut: [l, t],
          per: set.per,
          size: set.size.toArray(),
          ...(view === 'train' ? { ends: [...at(set.bounds.min.x), ...at(set.bounds.max.x)] as const } : {}),
        },
      };
    });
  }

  // The same model in other colors. It covers the one on its picture exactly and keeps the shadow.
  paint(item: Item, view: View, picture: CanvasImageSource, frame: Frame, site?: string): HTMLCanvasElement {
    return this.studio(item, view, site, (set) => {
      const model = layerOf(set.w, set.h),
        out = layerOf(frame.w, frame.h);
      this.render(set, model.ctx);
      out.ctx.drawImage(picture, 0, 0, frame.w, frame.h);
      out.ctx.drawImage(model.canvas, -frame.cut[0], -frame.cut[1]);
      return out.canvas;
    });
  }

  // Put the model up, and leave the renderer as it was, because the layout is drawn with it, too.
  private studio<R>(item: Sitter, view: View, site: string | undefined, work: (set: Setting) => R): R {
    const { renderer, scene, target, floor } = this,
      { root, finish } = this.library.display(item, site);
    const { shadowMap } = renderer,
      before = {
        target: renderer.getRenderTarget(),
        color: renderer.getClearColor(new T.Color()),
        alpha: renderer.getClearAlpha(),
        update: shadowMap.needsUpdate,
        auto: shadowMap.autoUpdate,
        on: shadowMap.enabled,
        tone: renderer.toneMapping,
        exposure: renderer.toneMappingExposure,
        clear: renderer.autoClear,
      };
    if (item.turned) root.rotation.y = Math.PI;
    scene.add(root);
    try {
      const set = this.arrange(item, view, root);
      target.setSize(set.w, set.h);
      floor.scale.setScalar(set.radius * 12);
      floor.position.set(set.middle.x, set.bounds.min.y + 0.005, set.middle.z);
      Object.assign(renderer, { toneMapping: T.ACESFilmicToneMapping, toneMappingExposure: 1, autoClear: true });
      Object.assign(shadowMap, { autoUpdate: false, enabled: true });
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(target);
      return work(set);
    } finally {
      renderer.setRenderTarget(before.target);
      renderer.setClearColor(before.color, before.alpha);
      Object.assign(renderer, { toneMapping: before.tone, toneMappingExposure: before.exposure, autoClear: before.clear });
      Object.assign(shadowMap, { autoUpdate: before.auto, enabled: before.on, needsUpdate: before.update });
      scene.remove(root);
      finish.dispose();
    }
  }
  private arrange(item: Item, view: View, root: T.Group): Setting {
    root.updateMatrixWorld(true);
    const box = new T.Box3(),
      part = new T.Box3(),
      meshes: T.Mesh[] = [];
    root.traverse((node) => {
      if (node instanceof T.Sprite || node.name === 'Contact' || node.parent?.name === 'Contact') return void (node.visible = false);
      if (!(node instanceof T.Mesh)) return;
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      box.union(part.copy(node.geometry.boundingBox!).applyMatrix4(node.matrixWorld));
      node.castShadow = node.receiveShadow = true;
      meshes.push(node);
    });
    const vehicle = isVehicle(item.model),
      person = catalog[item.model].kind === 'People';
    // What is under the ground of the layout doesn't stand in the picture.
    if (!vehicle) box.min.y = Math.max(box.min.y, -0.05);
    const size = box.getSize(new T.Vector3()),
      middle = box.getCenter(new T.Vector3()),
      radius = size.length() / 2;
    const train = view === 'train',
      turn = train ? 0.3 : vehicle ? 0.62 : person ? 0.4 : -0.6,
      tilt = train ? 0.13 : vehicle ? 0.2 : person ? 0.12 : 0.27;
    const direction = new T.Vector3(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt) * (vehicle ? -1 : 1));
    const { near, flat } = this,
      slope = Math.tan((near.fov * Math.PI) / 360),
      far = (radius / Math.sin((near.fov * Math.PI) / 360)) * 1.25;
    near.position.copy(middle).addScaledVector(direction, far);
    near.near = Math.max(1, far - radius * 4);
    near.far = far + radius * 4;
    near.lookAt(middle);
    near.updateMatrixWorld();
    near.updateProjectionMatrix();
    let eye: T.Camera = near,
      w = high * 1.5,
      h = high,
      per = high / (2 * far * slope);
    if (train) {
      per = trainScale;
      const seen = size.x * Math.cos(turn) + size.z * Math.abs(Math.sin(turn));
      w = Math.ceil(((seen + 7) * per) / 2) * 2;
      h = Math.ceil(((size.y + 5.5) * per) / 2) * 2;
      Object.assign(flat, { left: -w / 2 / per, right: w / 2 / per, top: h / 2 / per, bottom: -h / 2 / per, near: near.near, far: near.far });
      flat.position.copy(near.position);
      flat.quaternion.copy(near.quaternion);
      flat.updateMatrixWorld();
      flat.updateProjectionMatrix();
      eye = flat;
    }
    const right = new T.Vector3().crossVectors(up, direction).normalize(),
      front = new T.Vector3(direction.x, 0, direction.z).normalize();
    // Light from the upper left of the picture, in front of the model
    const light = new T.Vector3().addScaledVector(right, -0.75).addScaledVector(front, 0.62).add(new T.Vector3(0, 1.35, 0)).normalize();
    this.rim.position.copy(middle).addScaledVector(right, 6).addScaledVector(front, -4).add(new T.Vector3(0, 5, 0));
    return { meshes, bounds: box, size, middle, radius, light, eye, w, h, per };
  }
  private aim({ middle, radius }: Setting, direction: T.Vector3, reach: number) {
    const { key } = this,
      { camera } = key.shadow;
    key.target.position.copy(middle);
    key.target.updateMatrixWorld();
    key.position.copy(middle).addScaledVector(direction, radius * 6);
    Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: radius * 2, far: radius * 12 });
    camera.updateProjectionMatrix();
    this.renderer.shadowMap.needsUpdate = true;
  }
  // The model alone, drawn into a layer of the picture
  private render(set: Setting, ctx: CanvasRenderingContext2D) {
    const { w, h } = set;
    this.aim(set, set.light, set.radius * 1.15);
    indoors();
    this.renderer.render(this.scene, set.eye);
    const pixels = new Uint8Array(w * h * 4),
      image = ctx.createImageData(w, h);
    this.renderer.readRenderTargetPixels(this.target, 0, 0, w, h, pixels);
    // The first line from the graphics card is the lowest one of the picture. Its edges are already
    // multiplied with their alpha.
    for (let y = 0; y < h; y++) {
      let from = (h - 1 - y) * w * 4,
        to = y * w * 4;
      for (let x = 0; x < w; x++, from += 4, to += 4) {
        const a = pixels[from + 3];
        if (!a) continue;
        for (let c = 0; c < 3; c++) image.data[to + c] = a < 255 ? (pixels[from + c] * 255) / a : pixels[from + c];
        image.data[to + 3] = a;
      }
    }
    ctx.putImageData(image, 0, 0);
    return image;
  }
  // The shadow of a large lamp and of a whole room, from many directions
  private shadow(set: Setting, rays: number) {
    const { renderer, scene, floor, target } = this,
      { w, h, radius, light, meshes } = set;
    const layer = new Float32Array(w * h),
      pixels = new Uint8Array(w * h * 4);
    const materials = [...new Set(meshes.flatMap((m) => m.material))],
      kept = materials.map((m) => [m, m.colorWrite, m.depthWrite] as const);
    for (const m of materials) m.colorWrite = m.depthWrite = false;
    floor.visible = true;
    const lamps = Math.round(rays * 0.36),
      room = rays - lamps;
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
    try {
      for (let i = 0; i < rays; i++) {
        const lamp = i < lamps,
          direction = light.clone();
        if (lamp) direction.add(new T.Vector3(random() * 0.55, random() * 0.3, random() * 0.55));
        else {
          const a = i * 2.39996,
            q = Math.sqrt((i - lamps + 0.5) / room) * 0.94;
          direction.set(Math.cos(a) * q, Math.sqrt(1 - q * q) + 0.12, Math.sin(a) * q);
        }
        this.aim(set, direction.normalize(), radius * 1.6);
        indoors();
        renderer.render(scene, set.eye);
        renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
        const share = (lamp ? 0.52 / lamps : 0.62 / room) / 255;
        for (let p = 0; p < layer.length; p++) layer[p] += pixels[p * 4 + 3] * share;
      }
    } finally {
      floor.visible = false;
      for (const [m, color, depth] of kept) [m.colorWrite, m.depthWrite] = [color, depth];
    }
    soften(layer, w, h, Math.max(1, Math.round((h / 160) * Math.sqrt(84 / rays))));
    const image = new ImageData(w, h),
      fade = h * 0.07;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        // The faint rest that covers everything goes, and the shadow ends before the picture does.
        const dark = Math.max(0, Math.min(1, layer[y * w + x]) - 0.055) * 1.058,
          edge = Math.min(1, x / fade, (w - 1 - x) / fade, y / fade);
        image.data[((h - 1 - y) * w + x) * 4 + 3] = dark * edge * 200;
      }
    return image;
  }
}
interface Setting {
  meshes: T.Mesh[];
  bounds: T.Box3;
  size: T.Vector3;
  middle: T.Vector3;
  radius: number;
  light: T.Vector3;
  eye: T.Camera;
  w: number;
  h: number;
  per: number;
}

function bounds({ data }: ImageData, w: number, h: number, least: number): [number, number, number, number] {
  let [l, t, r, b] = [w, h, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3] > least) {
        if (x < l) l = x;
        if (x > r) r = x;
        if (y < t) t = y;
        b = y;
      }
  return r < l ? [0, 0, w - 1, h - 1] : [l, t, r, b];
}
// Average over a small square, twice
function soften(layer: Float32Array, w: number, h: number, reach: number) {
  for (let round = 0; round < 2; round++)
    for (const [step, count, line, lines] of [
      [1, w, w, h],
      [w, h, 1, w],
    ]) {
      const row = new Float32Array(count);
      for (let k = 0; k < lines; k++) {
        const start = k * line;
        for (let i = 0; i < count; i++) row[i] = layer[start + i * step];
        let sum = 0;
        for (let i = -reach; i <= reach; i++) sum += row[Math.min(count - 1, Math.max(0, i))];
        for (let i = 0; i < count; i++) {
          layer[start + i * step] = sum / (reach * 2 + 1);
          sum += row[Math.min(count - 1, i + reach + 1)] - row[Math.max(0, i - reach)];
        }
      }
    }
}
