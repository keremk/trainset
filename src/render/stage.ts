// The table while building: what the pointer means, the model in the hand, the marks around what is
// chosen, and the view of the whole table above the models in front.
import * as T from 'three';
import { catalog, isVehicle } from '../railway/catalog.ts';
import { railTop, type Frame, type Point } from '../railway/line.ts';
import type { Copy, Item, Pose } from '../railway/layout.ts';
import type { Berth } from '../railway/traffic.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import type { Train } from '../vehicles/train.ts';
import { contains, footprint, onPlot, type Plots } from '../world/plots.ts';
import fragmentShader from '../shaders/footprint.glsl?raw';
import type { Navigation } from './navigation.ts';
import { meets } from './pointer.ts';
import { FreeTrack } from './free-track.ts';
import { GroundLight, isPerson, OpenGround, tones, type Spot } from './open-ground.ts';

// One small tessellated patch follows the ground triangles and platform surface.
class Footprint {
  private geo = new T.PlaneGeometry(1, 1, 40, 36);
  private settings = {
    size: { value: new T.Vector2() },
    corner: { value: 0 },
    scale: { value: 1 },
    blocked: { value: 0 },
    snow: { value: 0 },
  };
  mesh = new T.Mesh<T.PlaneGeometry, T.ShaderMaterial>(
    this.geo,
    new T.ShaderMaterial({
      uniforms: this.settings,
      vertexShader: `
      varying vec2 point;
      void main(){
        point=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  constructor(scene: T.Scene, snow: boolean) {
    this.settings.snow.value = snow ? 1 : 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
    this.mesh.visible = false;
    this.mesh.raycast = () => {};
    (this.geo.attributes.position as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    scene.add(this.mesh);
  }
  // A place with a width and a depth. "scale" is the thickness of the line.
  show(plots: Plots, pose: Pose, w: number, d: number, corner: number, scale: number, blocked = false) {
    const { settings, mesh, geo } = this;
    settings.size.value.set(w, d);
    settings.corner.value = corner;
    settings.scale.value = scale;
    settings.blocked.value = blocked ? 1 : 0;
    // No room is seen through trees and walls, and on the model itself.
    mesh.material.depthTest = !blocked;
    mesh.position.set(pose.x, 0, pose.z);
    mesh.rotation.y = pose.yaw;
    const plot = { x: pose.x, z: pose.z, w, d, s: Math.sin(pose.yaw), c: Math.cos(pose.yaw) },
      { position, uv } = geo.attributes;
    for (let i = 0; i < position.count; ++i) {
      const u = (2 * uv.getX(i) - 1) * (w + 1.2 * scale),
        v = (1 - 2 * uv.getY(i)) * (d + 1.2 * scale),
        { x, z } = onPlot(plot, u, v),
        level = plots.level(x, z);
      position.setXYZ(i, u, (scale < 0.5 ? level : Math.max(level, pose.y)) + (scale < 0.5 ? 0.04 : 0.17), v);
    }
    position.needsUpdate = true;
    mesh.visible = true;
  }
}

export interface Free {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
const fov = 38;
// From the front corner, or from the short side where the screen is narrow
const wide = [-0.156, 0.734, 0.662] as const,
  upright = [0.63, 0.76, 0.16] as const;

export class Stage {
  readonly ground: OpenGround;
  private light: GroundLight;
  private track: FreeTrack;
  private nav: Navigation;
  private canvas: HTMLCanvasElement;
  private plots: Plots;
  private library: ModelLibrary;
  private traffic: { readonly trains: readonly Train[] };
  private scene: T.Scene;
  private ring: Footprint;
  private spot: Footprint;
  private rails: T.Group;
  private near: T.Group;
  // Beside every vehicle of the train that is being put together
  private along: T.Group[] = [];
  private tint = new T.MeshBasicMaterial({ toneMapped: false });
  private lines: (wide: number, paint?: T.Material) => T.Group;
  private caster = new T.Raycaster();
  private terrain: T.Object3D[];
  private plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  private probe = new T.Vector3();
  private box = new T.Box3();
  private held?: { item: Item; root: T.Group; finish: { dispose: () => void } };

  constructor(scene: T.Scene, canvas: HTMLCanvasElement, nav: Navigation, traffic: { readonly trains: readonly Train[] }, library: ModelLibrary, plots: Plots) {
    this.scene = scene;
    this.canvas = canvas;
    this.nav = nav;
    this.traffic = traffic;
    this.library = library;
    this.plots = plots;
    this.ground = new OpenGround(plots, nav.bounds);
    this.terrain = scene.getObjectsByProperty('name', 'Sculpted terrain');
    const snow = this.terrain.some((o) => ((o as T.Mesh).material as T.Material).userData.snow > 0.3);
    this.light = new GroundLight(scene, plots, nav.bounds, snow ? tones.snow : tones.day);
    this.track = new FreeTrack(scene, snow ? tones.snow : tones.day);
    this.ring = new Footprint(scene, snow);
    this.spot = new Footprint(scene, snow);
    const edge = new T.BoxGeometry(1, 0.06, 0.11),
      white = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    // A line on both sides of a vehicle
    this.lines = (wide, paint = white) => {
      const group = new T.Group();
      for (const s of [-1, 1]) {
        const line = new T.Mesh(edge, paint);
        line.position.z = 1.52 * s;
        line.scale.z = wide;
        line.raycast = () => {};
        group.add(line);
      }
      group.visible = false;
      scene.add(group);
      return group;
    };
    this.rails = this.lines(1);
    this.near = this.lines(0.6);
  }

  // ---- The view

  // The whole table, as large as it gets in the free part of the canvas
  frame(free: Free, quick = false) {
    const { nav, canvas } = this,
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w < 2 || h < 2 || free.bottom - free.top < 60) return;
    const front = this.fit(wide, free, w, h),
      side = free.bottom - free.top > (free.right - free.left) * 0.8 ? this.fit(upright, free, w, h) : undefined;
    // On an upright screen the table is much larger when it runs from the front to the back.
    const { center, offset } = side && side.range < front.range * 0.86 ? side : front;
    nav.glide(center, offset, fov, quick);
  }
  // The lower corners of the table, and the land with room for trees and houses on it
  private shape?: T.Vector3[];
  private get outline() {
    if (this.shape) return this.shape;
    const { x: bx, z: bz } = this.nav.bounds,
      { plots } = this,
      sides = [-1, 1].flatMap((i) => [-1, 1].map((k) => new T.Vector3(i * bx, plots.base - 3, k * bz))),
      steps = Array.from({ length: 13 }, (_, i) => (i / 6 - 1) * 0.985);
    return (this.shape = [...sides, ...steps.flatMap((i) => steps.map((k) => new T.Vector3(i * bx, plots.level(i * bx, k * bz) + 4.5, k * bz)))]);
  }
  private fit([x, y, z]: readonly [number, number, number], free: Free, w: number, h: number) {
    const { x: bx, z: bz } = this.nav.bounds,
      back = new T.Vector3(x, y, z).normalize(),
      right = new T.Vector3(0, 1, 0).cross(back).normalize(),
      up = new T.Vector3().crossVectors(back, right),
      ahead = new T.Vector3(back.x, 0, back.z).normalize();
    const { base } = this.plots,
      corners = this.outline;
    const tan = Math.tan((fov * Math.PI) / 360),
      aspect = w / h;
    const goal = {
      x: (free.left + free.right) / w - 1,
      y: 1 - (free.top + free.bottom) / h,
      w: (free.right - free.left) / w,
      h: (free.bottom - free.top) / h,
    };
    const center = new T.Vector3(0, base, 0),
      p = new T.Vector3();
    let range = Math.max(bx, bz) * 3;
    for (let i = 0; i < 40; i++) {
      let [l, r, b, t] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const corner of corners) {
        p.subVectors(corner, center);
        const deep = Math.max(1, range - p.dot(back)) * tan,
          u = p.dot(right) / (deep * aspect),
          v = p.dot(up) / deep;
        [l, r, b, t] = [Math.min(l, u), Math.max(r, u), Math.min(b, v), Math.max(t, v)];
      }
      range *= Math.max((r - l) / 2 / goal.w, (t - b) / 2 / goal.h) ** 0.8;
      // The table moves in the picture when the camera looks beside it.
      center.addScaledVector(right, ((l + r) / 2 - goal.x) * range * tan * aspect * 0.8);
      center.addScaledVector(ahead, ((-((b + t) / 2 - goal.y) * range * tan) / back.y) * 0.8);
      center.x = T.MathUtils.clamp(center.x, -bx, bx);
      center.z = T.MathUtils.clamp(center.z, -bz, bz);
    }
    return { center, offset: back.multiplyScalar(range), range };
  }
  // Close enough to put a figure on its feet
  approach({ x, z }: Point, free: Free, range = 62) {
    const { camera, controls } = this.nav,
      offset = camera.position.clone().sub(controls.target);
    const flat = Math.hypot(offset.x, offset.z) || 1,
      out = new T.Vector3(offset.x / flat, 0.86, offset.z / flat).setLength(range / Math.min(1, camera.aspect * 0.9 + 0.2));
    // A place at the edge shows more of the layout than of the room.
    const center = new T.Vector3(x * 0.96, this.plots.level(x, z), z * 0.9);
    // The middle of the free part, not of the canvas
    const low = 0.5 - (free.top + free.bottom) / 2 / this.canvas.clientHeight;
    center.addScaledVector(new T.Vector3(offset.x / flat, 0, offset.z / flat), low * 2 * out.length() * Math.tan((fov * Math.PI) / 360) * 1.3);
    this.nav.clearView(center, out);
    this.nav.glide(center, out, fov);
  }
  get distance() {
    return this.nav.controls.getDistance();
  }

  // ---- What is under the pointer

  private ray(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect(),
      { camera } = this.nav;
    camera.updateMatrixWorld();
    this.caster.setFromCamera(
      new T.Vector2((2 * (clientX - rect.x)) / rect.width - 1, 1 - (2 * (clientY - rect.y)) / rect.height),
      camera,
    );
    return this.caster.ray;
  }
  // The id of a piece or a vehicle, unless a hill hides it
  hit(x: number, y: number) {
    this.ray(x, y);
    const land = (meets(this.caster, this.terrain, false)[0]?.distance ?? Infinity) + 1.5;
    const sites = this.library.sites.filter((s) => s.current.pose),
      groups = [...this.traffic.trains.flatMap((t) => t.cars), ...sites.map((s) => s.group)];
    const hit = meets(this.caster, groups).find((h) => h.distance < land && h.object instanceof T.Mesh && !h.object.material.transparent && h.object.parent?.name !== 'Contact');
    let under: string | undefined;
    for (let node: T.Object3D | null | undefined = hit?.object; node && !under; node = node.parent)
      under = (node.userData.site as string) ?? (node.userData.train as Train | undefined)?.items[node.userData.vehicle as number]?.id;
    // Small things are hard to hit from far away. Someone in front of a house counts before the house.
    if (sites.some(({ current }) => current.id === under && isPerson(current))) return under;
    let nearest = under,
      radius = under ? 7 : 15;
    const box = this.canvas.getBoundingClientRect(),
      eye = this.nav.camera.position;
    for (const { current } of sites) {
      if (hit && !isPerson(current)) continue;
      const { x: px, y: py, z: pz } = current.pose!;
      if (Math.hypot(px - eye.x, py - eye.y, pz - eye.z) > Math.min(land + 6, hit?.distance ?? Infinity)) continue;
      const p = this.screen(current.pose!, 0.95),
        d = Math.hypot(p.x + box.x - x, p.y + box.y - y);
      if (p.visible && d < radius) [nearest, radius] = [current.id, d];
    }
    return nearest;
  }
  point(x: number, y: number, level?: number): Point | undefined {
    const ray = this.ray(x, y);
    const flat = (h: number) => {
      this.plane.constant = -h;
      const pt = ray.intersectPlane(this.plane, this.probe);
      return pt ? { x: pt.x, z: pt.z } : undefined;
    };
    if (level !== undefined) return flat(level);
    const surface = meets(this.caster, this.terrain, false)[0];
    for (const [plot, h] of this.plots.surfaces) {
      const p = flat(h);
      if (p && contains(plot, p.x, p.z) && (!surface || this.probe.distanceTo(ray.origin) < surface.distance)) return p;
    }
    return surface ? { x: surface.point.x, z: surface.point.z } : flat(this.plots.base);
  }
  onTable({ x, z }: Point) {
    const { bounds } = this.nav;
    return Math.abs(x) < bounds.x && Math.abs(z) < bounds.z;
  }
  screen({ x, y, z }: Pick<Pose, 'x' | 'y' | 'z'>, height = 0) {
    const { camera } = this.nav;
    camera.updateMatrixWorld();
    const p = this.probe.set(x, y + height, z).project(camera);
    return {
      x: ((p.x + 1) / 2) * this.canvas.clientWidth,
      y: ((1 - p.y) / 2) * this.canvas.clientHeight,
      visible: p.z <= 1 && p.z >= -1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1,
    };
  }

  // ---- The model in the hand

  hold(item?: Item) {
    if (this.held) {
      this.scene.remove(this.held.root);
      this.held.finish.dispose();
      this.held = undefined;
    }
    if (!item) return;
    this.held = { item, ...this.library.display(item) };
    this.held.root.visible = false;
    this.scene.add(this.held.root);
  }
  carry(pose?: Pose, blocked = false) {
    const { held } = this;
    if (!held) return;
    held.root.visible = !!pose;
    if (!pose) return void (this.ring.mesh.visible = false);
    held.root.position.set(pose.x, pose.y + 0.02, pose.z);
    held.root.rotation.y = pose.yaw;
    this.around(held.item, pose, blocked);
  }
  private around(item: Item, pose: Pose, blocked = false) {
    if (isPerson(item)) this.ring.show(this.plots, pose, 0.72, 0.72, 0.71, 0.42, blocked);
    else {
      const { w, d } = footprint(item, pose);
      this.ring.show(this.plots, pose, w + 0.7, d + 0.7, 0.6, 1, blocked);
    }
  }
  // The ground where it fits
  open(item?: Copy, spots?: readonly Spot[]) {
    if (!item || !spots) return this.light.hide();
    this.light.resize(this.canvas.clientWidth, this.canvas.clientHeight);
    this.light.show(item, spots, this.ground.step);
  }
  // The place on free track that a point of the canvas means, for a mouse or a finger
  berth(berths: readonly Berth[], x: number, y: number, reach = 90): Berth | undefined {
    const box = this.canvas.getBoundingClientRect();
    let best: Berth | undefined;
    for (const berth of berths) {
      const { x: px, z, y: high = railTop } = berth.at,
        p = this.screen({ x: px, y: high, z }),
        d = Math.hypot(p.x + box.x - x, p.y + box.y - y);
      if (p.visible && d < reach) [best, reach] = [berth, d];
    }
    return best;
  }
  openTrack(berths?: readonly Berth[]) {
    if (berths) this.track.show(berths, this.canvas.clientWidth, this.canvas.clientHeight);
    else this.track.hide();
  }
  // The first vehicle of a new train on the rails, before it's really there
  stand(at?: Frame, facing = 1) {
    const { held } = this;
    if (!held) return;
    held.root.visible = this.rails.visible = !!at;
    if (!at) return;
    const { x, z, dx, dz, y = railTop, pitch = 0 } = at;
    held.root.position.set(x, y, z);
    held.root.rotation.set(0, -Math.atan2(dz * facing, dx * facing), pitch * facing, 'YXZ');
    this.line(at, isVehicle(held.item.model) ? catalog[held.item.model].length : 10, this.rails);
  }
  // What a click would choose
  reachFor(item?: Copy) {
    this.spot.mesh.visible = this.near.visible = false;
    if (!item) return;
    if (!item.pose) return this.beside(item, this.near);
    const { w, d } = footprint(item, item.pose);
    if (isPerson(item)) this.spot.show(this.plots, item.pose, 0.72, 0.72, 0.71, 0.42);
    else this.spot.show(this.plots, item.pose, w + 0.7, d + 0.7, 0.6, 0.62);
  }

  // ---- What is chosen

  mark(item?: Copy) {
    this.rails.visible = false;
    if (!this.held) this.ring.mesh.visible = false;
    if (!item) return;
    if (item.pose) this.around(item, item.pose);
    else this.beside(item, this.rails);
  }
  // Rings and lines around what an AI app has just changed. They go again by themselves.
  private news: { rings: Footprint[]; lines: T.Group[]; timer: number } = { rings: [], lines: [], timer: 0 };
  announce(items: readonly Copy[], redraw: () => void) {
    const { news, nav } = this,
      { x, z } = nav.aim.center,
      // A ring follows the ground, which takes a moment to work out. The nearest come first.
      pieces = items
        .filter((c) => c.pose)
        .sort((a, b) => Math.hypot(a.pose!.x - x, a.pose!.z - z) - Math.hypot(b.pose!.x - x, b.pose!.z - z))
        .slice(0, 60),
      cars = items.filter((c) => !c.pose);
    const hide = () => {
      for (const ring of news.rings) ring.mesh.visible = false;
      for (const line of news.lines) line.visible = false;
      redraw();
    };
    clearTimeout(news.timer);
    hide();
    pieces.forEach((item, i) => {
      const { w, d } = footprint(item, item.pose!),
        ring = (news.rings[i] ??= new Footprint(this.scene, false)),
        person = isPerson(item);
      ring.show(this.plots, item.pose!, person ? 0.72 : w + 0.7, person ? 0.72 : d + 0.7, person ? 0.71 : 0.6, person ? 0.42 : 0.62);
    });
    cars.forEach((item, i) => this.beside(item, (news.lines[i] ??= this.lines(1))));
    redraw();
    news.timer = window.setTimeout(hide, 2600);
  }
  private beside(item: Copy, lines: T.Group) {
    const { train, i } = this.car(item);
    if (train) this.line(train.frames[i], train.stock[i].length, lines);
  }
  follow(train?: Train, color = '#fff') {
    this.tint.color.set(color);
    const n = train?.cars.length ?? 0;
    while (this.along.length < n) this.along.push(this.lines(0.75, this.tint));
    this.along.forEach((lines, i) => {
      lines.visible = i < n;
      if (train && i < n) {
        this.line(train.frames[i], train.stock[i].length + 1.6, lines);
        lines.position.y -= 0.03;
      }
    });
  }
  private car(item: Copy) {
    for (const train of this.traffic.trains) {
      const i = train.items.findIndex((c) => c.id === item.id);
      if (i >= 0) return { train, i };
    }
    return { i: -1 };
  }
  private line({ x, z, dx, dz, y = railTop, pitch = 0 }: Frame, length: number, lines: T.Group) {
    lines.position.set(x, y + 0.02, z);
    lines.scale.x = length - 0.4;
    lines.rotation.set(0, -Math.atan2(dz, dx), pitch, 'YXZ');
    lines.visible = true;
  }
  // The highest point of a piece or vehicle on the canvas, for the tag above it
  top(item: Copy) {
    const { train, i } = this.car(item),
      group = item.pose ? this.library.sites.find((s) => s.current.id === item.id)?.group : train?.cars[i];
    if (!group) return;
    this.box.makeEmpty();
    group.traverse((node) => {
      if (node instanceof T.Mesh && node.name !== 'Contact' && node.parent?.name !== 'Contact') this.box.expandByObject(node);
    });
    const { min, max } = this.box;
    let [x, y, left, right] = [0, Infinity, Infinity, -Infinity];
    for (const px of [min.x, max.x])
      for (const pz of [min.z, max.z]) {
        const p = this.screen({ x: px, y: max.y, z: pz });
        [y, left, right] = [Math.min(y, p.y), Math.min(left, p.x), Math.max(right, p.x)];
      }
    x = (left + right) / 2;
    const foot = this.screen({ x: (min.x + max.x) / 2, y: min.y, z: (min.z + max.z) / 2 });
    return { x, y, left, right, foot };
  }
  // The right end of the front edge, for the handle that turns a piece
  corner(item: Copy) {
    const pose = item.pose!,
      plot = footprint(item, pose),
      gap = isPerson(item) ? 0.7 : 1.6;
    const ends = [-1, 1].flatMap((f) =>
      [-1, 1].map((k) => {
        const { x, z } = onPlot(plot, (plot.w + gap) * f, (plot.d + gap * 0.3) * k);
        return this.screen({ x, z, y: Math.max(this.plots.level(x, z), pose.y) + 0.08 });
      }),
    );
    return ends.sort((a, b) => b.x + 0.55 * b.y - (a.x + 0.55 * a.y))[0];
  }
}
