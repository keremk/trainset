import * as T from 'three';
import { catalog } from '../railway/catalog.ts';
import { railTop } from '../railway/line.ts';
import type { Copy } from '../railway/layout.ts';
import type { Train } from '../vehicles/train.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import type { Navigation } from './navigation.ts';

// Sight lines through existing gaps between the trees and the station furniture.
// Frame the selected vehicle or the current position of a scenery copy.
const villageView: Record<string, number> = {
  'house-1': 0.843,
  'house-2': -0.425,
  'house-3': -0.89,
  'house-4': 0.633,
};

// On a phone the header's tools float over the scene, below the bar itself.
export const headerEnd = () =>
  Math.max(
    ...Array.from(
      document.querySelectorAll('.build-header, .build-header .bar-tools'),
      (part) => part.getBoundingClientRect().bottom,
    ),
  );

export class Selection {
  locked = false;
  private train: Train;
  private nav: Navigation;
  private library: ModelLibrary;
  private pin = new T.Vector3();
  private ray = new T.Raycaster();
  private marker = new T.Group();
  private canvas: HTMLCanvasElement;
  private anchor?: T.Vector3;
  private framed?: Copy;
  private aspect = 0;

  constructor(
    scene: T.Scene,
    canvas: HTMLCanvasElement,
    nav: Navigation,
    train: Train,
    library: ModelLibrary,
    select: (id: string) => void,
  ) {
    this.train = train;
    this.nav = nav;
    this.library = library;
    this.canvas = canvas;
    const edge = new T.BoxGeometry(1, 0.044, 0.08),
      amber = new T.MeshBasicMaterial({ color: 0xffae28, toneMapped: false });
    for (const s of [-1, 1]) {
      const line = new T.Mesh(edge, amber);
      line.position.z = 1.496 * s;
      line.raycast = () => {};
      this.marker.add(line);
    }
    this.marker.visible = false;
    scene.add(this.marker);
    let touch: PointerEvent | undefined;
    canvas.addEventListener('pointerdown', (e) => {
      touch = !this.locked && nav.building && e.button === 0 && e.isPrimary ? e : undefined;
    });
    canvas.addEventListener('pointercancel', () => (touch = undefined));
    canvas.addEventListener('pointerup', (e) => {
      if (
        !touch ||
        this.locked ||
        !nav.building ||
        touch.pointerId !== e.pointerId ||
        Math.hypot(touch.clientX - e.clientX, touch.clientY - e.clientY) > 5
      )
        return;
      touch = undefined;
      const rect = canvas.getBoundingClientRect();
      this.ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - rect.x) * 2) / rect.width - 1,
          1 - ((e.clientY - rect.y) * 2) / rect.height,
        ),
        nav.camera,
      );
      const hit = this.ray
        .intersectObjects([...train.cars, ...library.sites.map((s) => s.group)], true)
        .find((h) => !(h.object instanceof T.Sprite) && h.object.parent?.name !== 'Contact');
      let part = hit?.object;
      while (part) {
        if (part.userData.site || part.userData.vehicle !== undefined) {
          select(part.userData.site ?? train.items[part.userData.vehicle].id);
          return;
        }
        part = part.parent ?? undefined;
      }
    });
  }
  clear() {
    this.marker.visible = false;
    this.anchor = undefined;
    this.framed = undefined;
  }
  resize() {
    if (
      this.framed &&
      !this.nav.cameraAdjusted &&
      Math.abs(this.nav.camera.aspect - this.aspect) > 0.015
    ) {
      this.focus(this.framed);
    }
  }
  focus(copy: Copy, reframe = true) {
    const same = this.framed?.id === copy.id;
    this.clear();
    if (reframe || same) this.framed = copy;
    this.aspect = this.nav.camera.aspect;
    const nav = this.nav,
      index = this.train.items.findIndex((i) => i.id === copy.id);
    const center = new T.Vector3(),
      eye = new T.Vector3();
    const widen = Math.max(1, 1.51 / nav.camera.aspect);
    if (index >= 0) {
      const car = this.train.stock[index];
      const { x, z, dx, dz, y = railTop, pitch = 0 } = this.train.frames[index];
      const height =
        'truckSpan' in car && car.kind === 'Locomotives' ? 6.01 : copy.model === 'timber' ? 3.26 : 4.517;
      const span = this.train.stock[0].length + car.length * 0.5;
      const lead = index === 1 ? span * 0.323 : index === 0 ? -1.902 : 0;
      const forward = index === 1 ? 19.23 : index === 0 ? 17 : 12,
        side = index === 1 ? 23.58 : 25;
      center.set(x + dx * lead, y + height * (index === 1 ? 0.593 : 0.46), z + dz * lead);
      const framing =
        index === 1
          ? widen * Math.max(0.96, span / 14.75)
          : Math.max(0.86, 1.16 / nav.camera.aspect) * Math.max(1, car.length / 13.7);
      eye
        .set(
          dx * forward + dz * side,
          nav.mountain ? 8.23 : index === 1 ? 4.81 : 5.12,
          dz * forward - dx * side,
        )
        .multiplyScalar(framing);
      if (nav.mountain && z > 14)
        eye.set(dx * forward - dz * side, 7.16, dz * forward + dx * side).multiplyScalar(framing);
      this.anchor = new T.Vector3(x, y + height + (index === 1 ? 0.932 : 0.336), z);
      this.marker.position.set(x, y + 0.017, z);
      this.marker.scale.x = car.length - 0.5;
      this.marker.rotation.set(0, -Math.atan2(dz, dx), pitch, 'YXZ');
      this.marker.visible = true;
    } else {
      const site = this.library.sites.find((s) => s.base.id === copy.id);
      if (!site) return;
      const group = site.group,
        spec = catalog[copy.model];
      const isPerson = spec.kind === 'People';
      const box = new T.Box3().setFromObject(group);
      box.getCenter(center);
      center.y = (group.position.y + box.max.y) * 0.5;
      this.anchor = center.clone();
      this.anchor.y = box.max.y + (isPerson ? 0.1 : 0.51);
      const starter = this.library.village.starters.find((s) => s.id === copy.id)?.pose;
      const moved =
        copy.pose &&
        (!starter ||
          starter.x !== copy.pose.x ||
          starter.z !== copy.pose.z ||
          starter.yaw !== copy.pose.yaw);
      if (moved || nav.mountain) {
        const size = box.getSize(new T.Vector3());
        const distance = isPerson ? 5.31 : Math.max(size.x, size.y, size.z) * 2.34;
        eye
          .set(0, distance * (isPerson ? 0.51 : 0.61), distance)
          .applyAxisAngle(new T.Vector3(0, 1, 0), group.rotation.y + 0.38)
          .multiplyScalar(Math.min(widen, 1.98));
      } else if (isPerson) {
        // Look towards the figure's face, staying on the platform side of the train.
        const yaw = group.rotation.y + 0.37;
        const range = 4.83;
        const side = Math.sign(Math.sin(yaw)) || 1;
        const z = T.MathUtils.clamp(range * Math.cos(yaw), -25.3 - center.z, 30.77 - center.z);
        eye.set(side * Math.sqrt(range * range - z * z), 1.79, z);
        if (copy.id === 'person-2') eye.set(-1.07, 2.184, 3.911);
        if (copy.id === 'person-3') eye.set(1.37, 2.12, -4.641);
      } else if (copy.model === 'station') eye.set(-14, 14, 30).multiplyScalar(widen);
      else if (copy.model === 'timber') eye.set(11, 7, -24).multiplyScalar(widen);
      else
        eye
          .set(0, 14.4, 27.47)
          .applyAxisAngle(new T.Vector3(0, 1, 0), group.rotation.y + (villageView[copy.id] ?? 0.36))
          .multiplyScalar(widen);
    }
    if (reframe) {
      if (index >= 0) nav.clearView(center, eye);
      nav.frameModel(center, eye, 29);
    }
  }
  place(toolbar: HTMLElement) {
    if (!this.anchor || toolbar.hidden) return;
    const camera = this.nav.camera;
    camera.updateMatrixWorld();
    this.pin.copy(this.anchor).project(camera);
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    const edge = toolbar.offsetWidth / 2 + 8,
      window = toolbar.offsetParent!.getBoundingClientRect().top,
      top = toolbar.offsetHeight + 10 + Math.max(0, headerEnd() - window);
    const x = (this.pin.x * 0.5 + 0.5) * w,
      y = (0.5 - this.pin.y * 0.5) * h;
    const left = Math.round(Math.max(edge, Math.min(w - edge, x)));
    const bottom = Math.round(Math.max(top, Math.min(h - 15, y - 11)));
    toolbar.style.left = left + 'px';
    toolbar.style.top = bottom + 'px';
    const onScreen = Math.abs(this.pin.x) < 1 && Math.abs(this.pin.y) < 1 && this.pin.z < 1;
    toolbar.classList.toggle('outside', !onScreen);
    toolbar.style.setProperty(
      '--pin',
      Math.max(22, Math.min(edge * 2 - 38, x - left + edge - 8)) + 'px',
    );
  }
}
