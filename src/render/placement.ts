import * as T from 'three';
import { catalog } from '../railway/catalog.ts';
import type { Copy, Pose } from '../railway/layout.ts';
import { contains, footprint, onPlot, type Plots } from '../world/plots.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import type { Navigation } from './navigation.ts';
import { headerEnd } from './selection.ts';
import fragmentShader from '../shaders/footprint.glsl?raw';

// One small tessellated patch follows the ground triangles and platform surface.
// It is only drawn while placing or selecting scenery.
class Footprint {
  private geo = new T.PlaneGeometry(1, 1, 40, 36);
  private settings = {
    size: { value: new T.Vector2() },
    corner: { value: 0 },
    scale: { value: 1 },
    blocked: { value: 0 },
  };
  private material = new T.ShaderMaterial({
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
  });
  mesh = new T.Mesh(this.geo, this.material);

  constructor(scene: T.Scene) {
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
    this.mesh.visible = false;
    this.mesh.raycast = () => {};
    (this.geo.attributes.position as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    scene.add(this.mesh);
  }

  show(item: Copy, plots: Plots, blocked: boolean) {
    const pose = item.pose!;
    const p = footprint(item, pose);
    const person = catalog[item.model].kind === 'People';
    const scale = person ? 0.34 : 1;
    const w = person ? 0.624 : p.w + 0.69,
      d = person ? 0.624 : p.d + 0.69;
    this.settings.size.value.set(w, d);
    this.settings.corner.value = person ? 0.62 : 0.527;
    this.settings.scale.value = scale;
    this.settings.blocked.value = blocked ? 1 : 0;
    this.mesh.position.set(pose.x, 0, pose.z);
    this.mesh.rotation.y = pose.yaw;
    const { position, uv } = this.geo.attributes;
    for (let i = 0; i < position.count; ++i) {
      const u = (2 * uv.getX(i) - 1) * (w + 0.86 * scale);
      const v = (1 - 2 * uv.getY(i)) * (d + 0.86 * scale);
      const { x, z } = onPlot(p, u, v);
      const level = person ? plots.level(x, z) : Math.max(plots.level(x, z), pose.y);
      position.setXYZ(i, u, level + (person ? 0.038 : 0.162), v);
    }
    position.needsUpdate = true;
    this.mesh.visible = true;
  }
}

export class PlacementView {
  private nav: Navigation;
  private ring: Footprint;
  private plots: Plots;
  private library: ModelLibrary;
  private caster = new T.Raycaster();
  private terrain: T.Object3D[];
  private plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  private probe = new T.Vector3();
  private bounds = new T.Box3();
  private top = new T.Vector3();
  private canvas: HTMLCanvasElement;
  private item?: Copy;
  private saved?: { eye: T.Vector3; center: T.Vector3; fov: number };

  constructor(
    scene: T.Scene,
    canvas: HTMLCanvasElement,
    nav: Navigation,
    library: ModelLibrary,
    plots: Plots,
  ) {
    this.nav = nav;
    this.canvas = canvas;
    this.library = library;
    this.plots = plots;
    this.ring = new Footprint(scene);
    this.terrain = scene.getObjectsByProperty('name', 'Sculpted terrain');
  }
  save() {
    const n = this.nav;
    this.saved = {
      eye: n.camera.position.clone(),
      center: n.controls.target.clone(),
      fov: n.camera.fov,
    };
  }
  restore() {
    if (!this.saved) return;
    const { center, eye, fov } = this.saved;
    this.nav.frameModel(center, eye.sub(center), fov);
    this.saved = undefined;
  }
  // The station camera leaves room for the bottom catalog and the floating
  // controls. A second, closer camera works at the scale of a painted figure.
  frame(item?: Copy, wide = false, station = false) {
    const n = this.nav;
    const aspect = n.camera.aspect;
    const p = item?.pose;
    const eye = new T.Vector3(),
      center = new T.Vector3();
    const person = item && catalog[item.model].kind === 'People';
    const { arrange } = n.cameras;
    if (arrange && (wide || !p)) {
      const portrait = aspect < 0.75,
        [least, across, tall] = arrange.height;
      eye
        .set(portrait ? 0.14 : 0, 1, portrait ? 0 : 0.165)
        .setLength(Math.max(least, (portrait ? tall : across) / aspect));
      center.set(...(portrait ? arrange.tall : arrange.wide));
      n.frameModel(center, eye, 48);
      return;
    }
    if (wide) {
      // Allow for the header, navigation and shelf above the near table edge.
      // In portrait, run the long side of the table down the display.
      const portrait = aspect < 0.655;
      const distance = portrait
        ? Math.max(328, 112 / aspect)
        : Math.max(181, 199 / aspect, Math.min(284, 83600 / this.canvas.clientHeight));
      eye.set(portrait ? 0.126 : 0, 1, portrait ? 0 : 0.154).setLength(distance);
      center
        .copy(eye)
        .setY(0)
        .setLength(Math.min(distance * (portrait ? 0.122 : 0.119), portrait ? 68 : 43));
      n.frameModel(center, eye, 48);
      return;
    }
    if (
      !p ||
      (!arrange &&
        station &&
        !person &&
        p.x >= 26 &&
        p.x < 44 &&
        p.z > 19 &&
        p.z < 29 &&
        this.bounds.max.y < 14 &&
        aspect >= 0.87)
    ) {
      // Keep the locomotive and the front door in the same frame on square displays.
      const fit = Math.max(1, 1.4 / aspect);
      center.set(16.35, 2.38 - Math.min(4.5, (fit - 1) * 7.4), 29.2);
      const headroom =
        (headerEnd() + document.getElementById('plot-toolbar')!.offsetHeight + 15) /
        this.canvas.clientHeight;
      const clearance = 0.343 / Math.max(0.224, 0.5 - headroom);
      eye.set(-29.31, 38.93, 71.94).multiplyScalar(Math.max(fit, clearance));
      n.frameModel(center, eye, 29.5);
      return;
    }
    const size = person ? 1 : Math.max(1.3, this.bounds.max.y - p.y);
    center.set(p.x, p.y + (person ? 0.28 : size * 0.18), p.z);
    let extent = person ? 11.2 : Math.max(42, size * 4.37);
    if (!person) extent = Math.max(extent, this.bounds.getSize(new T.Vector3()).length() * 2.29);
    const fit = Math.max(1, (person ? 0.59 : 0.85) / aspect);
    eye.set(-0.355, person ? 0.684 : 0.587, 1).multiplyScalar(extent * fit);
    if (person && p.z > 24 && p.z < 31) {
      // Stay on the station side of the passing train or look over its roof.
      eye.set(-1.34, 8.17, 6.965).multiplyScalar(fit);
    }
    n.frameModel(center, eye, person ? 33 : 35);
  }
  show(item?: Copy, invalid = false) {
    this.item = item;
    if (!item?.pose) {
      this.ring.mesh.visible = false;
      return;
    }
    const group = this.library.sites.find((s) => s.base.id === item.id)!.group;
    this.bounds.setFromObject(group);
    this.top.set(item.pose.x, this.bounds.max.y, item.pose.z);
    this.ring.show(item, this.plots, invalid);
  }
  private ray(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    this.nav.camera.updateMatrixWorld();
    this.caster.setFromCamera(
      new T.Vector2(
        (2 * (clientX - rect.x)) / rect.width - 1,
        1 - (2 * (clientY - rect.y)) / rect.height,
      ),
      this.nav.camera,
    );
    return this.caster.ray;
  }
  hit(x: number, y: number) {
    this.ray(x, y);
    const candidates = this.library.sites.filter((s) => s.current.pose).map((s) => s.group);
    const hit = this.caster
      .intersectObjects(candidates, true)
      .find((h) => h.object instanceof T.Mesh && !h.object.material.transparent);
    let node = hit?.object;
    while (node) {
      if (node.userData.site) return node.userData.site as string;
      node = node.parent ?? undefined;
    }
    // A generous hit zone helps with small people when zoomed out.
    let nearest: string | undefined,
      radius = 16;
    for (const { current } of this.library.sites) {
      const pos = current.pose;
      if (!pos || catalog[current.model].kind !== 'People') continue;
      const p = this.screen(pos, 0.95);
      const d = Math.hypot(p.x - x, p.y - y);
      if (p.visible && d < radius) {
        nearest = current.id;
        radius = d;
      }
    }
    return nearest;
  }
  point(x: number, y: number, level?: number) {
    const ray = this.ray(x, y);
    const flat = (h: number) => {
      this.plane.constant = -h;
      const pt = ray.intersectPlane(this.plane, this.probe);
      return pt && { x: pt.x, z: pt.z };
    };
    if (level !== undefined) return flat(level);
    const surface = this.caster.intersectObjects(this.terrain, false)[0];
    const hit = surface?.point;
    for (const [plot, h] of this.plots.surfaces) {
      const p = flat(h);
      if (
        p &&
        contains(plot, p.x, p.z) &&
        (!surface || this.probe.distanceTo(ray.origin) < surface.distance)
      )
        return p;
    }
    return hit ? { x: hit.x, z: hit.z } : flat(this.plots.base);
  }

  screen(pos: Pick<Pose, 'x' | 'y' | 'z'>, height = 0) {
    const camera = this.nav.camera;
    camera.updateMatrixWorld();
    const p = this.probe.set(pos.x, pos.y + height, pos.z).project(camera);
    return {
      x: (p.x + 1) * this.canvas.clientWidth * 0.5,
      y: (1 - p.y) * this.canvas.clientHeight * 0.5,
      visible: p.z <= 1 && p.z >= -1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1,
    };
  }

  fits(toolbar: HTMLElement, shelf: HTMLElement) {
    if (!this.item?.pose) return false;
    const foot = this.screen(this.item.pose),
      peak = this.screen(this.top);
    const head = headerEnd();
    return (
      foot.visible &&
      peak.visible &&
      foot.y < shelf.getBoundingClientRect().top - 48 &&
      peak.y > head + toolbar.offsetHeight + 4 &&
      foot.x > 50 &&
      foot.x < this.canvas.clientWidth - 50
    );
  }

  position(toolbar: HTMLElement, handle: HTMLElement, shelf: HTMLElement, overview: boolean) {
    if (!this.item?.pose || toolbar.hidden) return;
    const pose = this.item.pose;
    const anchor = this.screen(this.top);
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    const bottom = shelf.getBoundingClientRect().top;
    const head = headerEnd();
    const pad = toolbar.offsetWidth * 0.5 + 7;
    const min = head + toolbar.offsetHeight + 1;
    // In the overview, dock outside the board to leave the entire map tappable.
    const docked = overview && this.nav.controls.getDistance() > 120;
    toolbar.classList.toggle('docked', docked);
    let tx = docked ? w / 2 : Math.max(pad, Math.min(w - pad, anchor.x));
    const plot = footprint(this.item, pose);
    const person = catalog[this.item.model].kind === 'People';
    const elevation = (this.nav.camera.position.y - pose.y) / this.nav.controls.getDistance();
    let top = anchor.y;
    if (elevation > 0.86 && !person)
      for (const u of [-plot.w, plot.w])
        for (const v of [-plot.d, plot.d]) {
          const corner = onPlot(plot, u, v);
          top = Math.min(top, this.screen({ ...corner, y: this.top.y }).y);
        }
    const warning = toolbar.querySelector<HTMLElement>('#plot-warning')!;
    const extra = warning.hidden ? 0 : warning.offsetHeight + 6;
    const ty = docked
      ? bottom - (w < 656 ? 52 : 8)
      : Math.max(
          min,
          Math.min(bottom - 58, top - (person ? Math.max(20, h * 0.03) : Math.max(12, h * 0.018))) -
            extra,
        );
    const center = this.screen(pose);
    // At platform height a close-up can push the controls down over the
    // figure's face. Use the clear space beside the head when available.
    if (person && !docked && ty + extra > top - 12) {
      const gap = pad + Math.max(32, Math.abs(center.y - top) * 0.16);
      if (anchor.x + gap <= w - pad) tx = anchor.x + gap;
      else if (anchor.x - gap >= pad) tx = anchor.x - gap;
    }
    // The warning can be wider than the toolbar it hangs from.
    const reach = warning.offsetWidth * 0.5 + 7;
    const shift = Math.max(reach, Math.min(w - reach, tx)) - tx;
    toolbar.style.setProperty('--shift', Math.round(shift) + 'px');
    toolbar.style.left = Math.round(tx) + 'px';
    toolbar.style.top = Math.round(ty) + 'px';
    // Choose the visible end of the right-hand edge for any orbit angle.
    const options = [];
    for (const f of [-1, 1])
      for (const k of [-1, 1]) {
        const gap = person ? 0.58 : 1.55;
        const { x, z } = onPlot(plot, (plot.w + gap) * f, (plot.d + gap * 0.12) * k);
        options.push(this.screen({ x, z, y: Math.max(this.plots.level(x, z), pose.y) + 0.08 }));
      }
    const p = options.sort((a, b) => b.x + 0.55 * b.y - (a.x + 0.55 * a.y))[0];
    const hx = Math.max(center.x + 34, p.x + (person ? 15 : 21));
    handle.hidden =
      !p.visible || p.y > bottom - (docked ? 65 : 32) || hx > w - 16 || p.y < Math.min(h, head + 16);
    handle.style.left = Math.round(hx) + 'px';
    handle.style.top = Math.round(p.y) + 'px';
  }
}
