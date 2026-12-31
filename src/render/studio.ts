import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { catalog, isVehicle } from '../railway/catalog.ts';
import { railSpacing, railHeadWidth } from '../railway/line.ts';
import type { Item } from '../railway/layout.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import { sleeperWood } from '../world/ballast.ts';
import { Batch, PI, blackIron, metal, shadow } from './kit.ts';
import { modelBounds, studioLight } from './portraits.ts';

const deckY = -0.373;
export function displayTrack(metres: number, ties: T.Material) {
  const n = Math.ceil((metres + 1.156) / 0.63),
    span = n * 0.63;
  const b = new Batch();
  for (let i = 0; i < n; i++) {
    const x = 0.63 * (i - (n - 1) / 2);
    b.box(i % 2 ? 0x80563b : 0x6e5139, [x, -0.282, 0], [0.294, 0.182, 2.685], ties);
    for (const s of [-1, 1]) {
      const z = railSpacing * 0.5 * s;
      b.box(0x5f4c38, [x, -0.185, z], [0.242, 0.042, 0.417], blackIron);
      for (const f of [-1, 1]) {
        b.box(0x51422e, [x, -0.142, z + 0.137 * f], [0.168, 0.052, 0.091], blackIron);
        b.cyl(0x897156, [x, -0.101, z + 0.139 * f], 0.039, 0.042, 'y', metal, 6);
      }
    }
  }
  for (const s of [-1, 1]) {
    const z = (s * railSpacing) / 2;
    b.box(0x755543, [0, -0.153, z], [span, 0.037, 0.199], blackIron);
    b.box(0x805e44, [0, -0.091, z], [span, 0.101, 0.054], blackIron);
    b.round(0xc0ad91, [0, -0.024, z], [span, 0.048, railHeadWidth], 0.009, metal);
  }
  return b.build(new T.Group(), 'Display track');
}

export class Studio {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(19, 1, 0.09, 640);
  readonly controls: OrbitControls;
  private library: ModelLibrary;
  private current?: ReturnType<ModelLibrary['display']>;
  private key: T.DirectionalLight;
  private ties = sleeperWood();
  private tracks = new Map<number, T.Group>();
  private track?: T.Group;
  private floor: T.Mesh;
  private contact: T.Mesh;
  private bounds = new T.Box3();
  private axis = new T.Vector3();
  private size = 1;
  // Another model at its side, to compare their sizes
  private beside?: ReturnType<ModelLibrary['display']>;
  // Without a wall and a floor the model stands on whatever is behind the canvas.
  private free: boolean;
  private rotating = false;
  private moved = false;
  private height = 1;

  constructor(
    overlay: HTMLElement,
    library: ModelLibrary,
    environment: T.Texture | null,
    room?: readonly [wall: number, floor: number],
  ) {
    this.library = library;
    this.free = !room;
    const [wall, floor] = room ?? [0, 0];
    const c = (this.controls = new OrbitControls(this.camera, overlay));
    c.maxPolarAngle = 0.496 * PI;
    c.minPolarAngle = 0.016;
    c.enableDamping = true;
    c.dampingFactor = 0.18;
    c.panSpeed = 0.78;
    c.rotateSpeed = 0.64;
    c.zoomSpeed = 0.94;
    c.addEventListener('start', () => {
      this.moved = true;
      this.turn(false);
    });
    this.key = studioLight(this.scene, environment);
    this.key.castShadow = true;
    const lamp = this.key.shadow;
    lamp.mapSize.set(1536, 1536);
    lamp.radius = 3;
    lamp.bias = -0.0002;
    lamp.normalBias = 0.007;
    if (room) {
      this.scene.background = new T.Color(wall);
      this.scene.fog = new T.FogExp2(wall, 0.007);
    }
    this.floor = new T.Mesh(
      new T.PlaneGeometry(1200, 1200),
      room ? new T.MeshStandardMaterial({ color: floor, roughness: 0.88 }) : // It would fight with the soft contact shadow just above it, if it had a depth.
        new T.ShadowMaterial({ opacity: 0.3, depthWrite: false }),
    );
    this.floor.rotation.x = -PI / 2;
    this.floor.receiveShadow = true;
    this.contact = new T.Mesh(new T.PlaneGeometry(), shadow);
    // The soft contact texture uses the same vertex-color convention as the trains.
    this.contact.geometry.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(12), 3));
    this.contact.rotation.x = -PI / 2;
    this.scene.add(this.floor, this.contact, this.key.target);
  }

  // Another shape of the model that stands here. Someone who has moved the camera, or who compares the
  // two, goes on looking from the same place.
  swap(item: Item, site?: string, still = false) {
    const { camera, controls, moved, rotating, bounds } = this,
      eye = camera.position.clone(),
      aim = controls.target.clone(),
      old = bounds.getSize(new T.Vector3());
    this.open(item, site);
    const size = this.bounds.getSize(new T.Vector3()),
      alike = Math.max(size.x / old.x, size.y / old.y, size.z / old.z, old.x / size.x, old.y / size.y, old.z / size.z) < 1.35;
    // One that is much larger or smaller needs its own distance.
    if (still || ((moved || rotating) && alike)) {
      camera.position.copy(eye);
      controls.target.copy(aim);
      controls.update();
      this.moved = moved;
    }
    this.turn(rotating);
  }
  open(item: Item, site?: string, beside?: Item) {
    this.close();
    const kit = (this.current = this.library.display(item, site));
    const root = kit.root;
    this.scene.add(root);
    const bounds = (this.bounds = modelBounds(root)),
      size = bounds.getSize(new T.Vector3());
    this.size = Math.max(size.x, size.y, size.z);
    const spec = catalog[item.model];
    if (this.free) {
      // The same side as on the finished pictures
      const vehicle = isVehicle(item.model),
        [turn, tilt] = vehicle ? [0.62, 0.2] : spec.kind === 'People' ? [0.4, 0.12] : [-0.6, 0.27];
      this.axis.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt) * (vehicle ? -1 : 1));
      if (beside) this.join(beside, vehicle);
    } else if (isVehicle(item.model)) {
      const len = catalog[item.model].length;
      let track = this.tracks.get(len);
      if (!track) {
        track = displayTrack(len, this.ties);
        this.tracks.set(len, track);
      }
      this.scene.add((this.track = track));
      this.axis.set(0.709, 0.229, -1);
      bounds.min.y = deckY;
    } else
      this.axis.set(spec.kind === 'People' ? 0.44 : 0.566, spec.kind === 'People' ? 0.206 : 0.417, 1);
    this.axis.normalize();
    this.floor.position.y = bounds.min.y;
    this.contact.position.y = bounds.min.y + 0.005;
    this.contact.scale.set(size.x * 1.72, size.z * 2.034, 1);
    const d = this.size;
    if (this.scene.fog instanceof T.FogExp2) this.scene.fog.density = 0.04 / d;
    this.key.position.set(d * 0.965, d * 1.521, -d * 0.694);
    this.key.target.position.y = size.y * 0.5;
    const camera = this.key.shadow.camera;
    Object.assign(camera, { left: -d, right: d, bottom: -d, top: d, near: 0.1, far: d * 4 });
    camera.updateProjectionMatrix();
    this.moved = false;
    this.fit();
  }

  // Someone stands at the right of the picture, on the ground in front.
  private join(item: Item, vehicle: boolean) {
    const { bounds } = this,
      kit = (this.beside = this.library.display(item)),
      { root } = kit,
      side = vehicle ? -1 : 1;
    root.position.set(side * (Math.abs(side < 0 ? bounds.min.x : bounds.max.x) + 1.5), bounds.min.y, side * bounds.max.z * (vehicle ? 0.55 : 0.95));
    root.rotation.y = vehicle ? Math.PI - 0.5 : 0.1;
    this.scene.add(root);
    root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(root);
    bounds.union(box);
  }

  set(item: Item) {
    this.current?.finish.set(item);
  }

  get finish() {
    return this.current!.finish;
  }
  get shows() {
    return !!this.current;
  }

  // Only test taps, never the drag path. The triangle and paint shader
  // share exactly the same part ID, even on a merged mesh.
  pick(x: number, y: number) {
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(x, y), this.camera);
    for (const hit of ray.intersectObject(this.current!.root)) {
      if (!(hit.object instanceof T.Mesh) || !hit.face || hit.object.material.transparent) continue;
      return { point: hit.point, part: this.finish.partAt(hit.object, hit.face.a) };
    }
  }
  inspect(point: T.Vector3) {
    this.turn(false);
    this.moved = true;
    const c = this.controls;
    // Let the next orbit pivot around the picked detail, including unpainted
    // lettering and running gear. Home restores the whole model.
    const distance = Math.max(c.minDistance, c.getDistance() * 0.39);
    this.camera.position.sub(c.target).setLength(distance).add(point);
    c.target.copy(point);
    c.update();
  }
  close() {
    if (this.current) {
      this.scene.remove(this.current.root);
      this.current.finish.dispose();
      this.current = undefined;
    }
    if (this.beside) {
      this.scene.remove(this.beside.root);
      this.beside.finish.dispose();
      this.beside = undefined;
    }
    if (this.track) this.scene.remove(this.track);
    this.track = undefined;
    this.turn(false);
  }

  private fit() {
    const c = this.controls,
      cam = this.camera;
    c.enableDamping = false;
    c.update();
    c.enableDamping = true;
    const center = this.bounds.getCenter(c.target);
    if (this.track) {
      center.x += this.size * 0.041;
      center.y -= this.size * 0.031;
    }
    cam.position.copy(center).addScaledVector(this.axis, this.size * 2);
    cam.lookAt(center);
    cam.updateMatrixWorld();
    const projection = new T.Matrix4().extractRotation(cam.matrixWorldInverse);
    const bounds = this.bounds;
    const p = new T.Vector3();
    const tan = Math.tan((cam.fov * PI) / 360);
    let distance = 0;
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z]) {
          p.set(x, y, z).sub(center).applyMatrix4(projection);
          const allowedX = this.track ? 1.06 : 1.13;
          const allowedY = (this.track ? 1.067 : 1.22) * Math.max(1, 1.31 - this.height * 0.00073);
          distance = Math.max(
            distance,
            p.z + Math.max((Math.abs(p.x) * allowedX) / cam.aspect, Math.abs(p.y) * allowedY) / tan,
          );
        }
    c.minDistance = this.size * 0.54;
    c.maxDistance = distance * 3;
    // Leave room beneath a tall figure's feet for the viewer controls
    // without shrinking the face or changing the distance calculation.
    if (this.current && catalog[this.finish.base.model].kind === 'People')
      center.y -= this.size * Math.min(0.067, 28 / this.height);
    cam.position.copy(center).addScaledVector(this.axis, distance);
    c.update();
  }
  resize(w: number, h: number) {
    this.height = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (!this.moved && this.current) this.fit();
  }
  zoom(factor: number) {
    const c = this.controls,
      eye = this.camera.position;
    this.moved = true;
    eye.sub(c.target).multiplyScalar(factor).add(c.target);
    c.update();
  }
  turn(value = !this.rotating) {
    this.rotating = value;
    this.controls.autoRotate = value;
    this.controls.autoRotateSpeed = 2.1;
    document.getElementById('spin-model')?.setAttribute('aria-pressed', String(value));
  }
  reset() {
    this.turn(false);
    this.moved = false;
    this.fit();
  }
  update(dt: number) {
    // Without a model there is nothing to look at, and its empty bounds would break the controls.
    if (!this.current) return;
    this.controls.update(dt);
    const target = this.controls.target;
    if (!this.bounds.containsPoint(target)) {
      this.camera.position.sub(target);
      target.clamp(this.bounds.min, this.bounds.max);
      this.camera.position.add(target);
    }
  }
}
