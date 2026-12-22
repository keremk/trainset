import * as T from 'three';
import { catalog, isVehicle } from '../railway/catalog.ts';
import type { Item } from '../railway/layout.ts';
import type { ModelLibrary } from '../vehicles/library.ts';

export function modelBounds(root: T.Group) {
  const box = new T.Box3(),
    part = new T.Box3();
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    if (node instanceof T.Sprite) node.visible = false;
    if (!(node instanceof T.Mesh) || node.parent?.name === 'Contact') return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    box.union(part.copy(node.geometry.boundingBox!).applyMatrix4(node.matrixWorld));
  });
  box.min.y = 0;
  return box;
}

export function studioLight(scene: T.Scene, environment: T.Texture | null) {
  scene.environment = environment;
  scene.environmentIntensity = 0.81;
  const key = new T.DirectionalLight(0xffefd7, 3.59);
  key.position.set(6, 9, -7);
  const rim = new T.DirectionalLight(0xffdfae, 1.61);
  rim.position.set(-5, 5, 4);
  scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xe5b68f, 0.53));
  return key;
}

type Task = { item: Item; profile: boolean; site?: string; elements: Set<HTMLImageElement> };

// Small stills from the actual models. One shared WebGL target, no extra canvases
// drawing in the frame loop and no catalog requests when using Run by itself.
export class Portraits {
  private library: ModelLibrary;
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  private target = new T.WebGLRenderTarget(440, 288, { samples: 4, colorSpace: T.SRGBColorSpace });
  private canvas = document.createElement('canvas');
  private pixels = new Uint8Array(this.target.width * this.target.height * 4);
  private cache = new Map<string, string>();
  private jobs = new Map<string, Task>();
  private scheduled = false;

  constructor(renderer: T.WebGLRenderer, environment: T.Texture | null, library: ModelLibrary) {
    this.renderer = renderer;
    this.library = library;
    studioLight(this.scene, environment);
    this.canvas.width = this.target.width;
    this.canvas.height = this.target.height;
  }

  fill(img: HTMLImageElement, item: Item, profile = false, site?: string) {
    const key = JSON.stringify([
      item.model,
      item.style,
      item.color,
      item.weather,
      item.number,
      item.paints,
      item.patina,
      profile,
      site,
    ]);
    const cached = this.cache.get(key);
    if (cached) {
      img.src = cached;
      return;
    }
    let job = this.jobs.get(key);
    if (!job) {
      job = { item, profile, site, elements: new Set() };
      this.jobs.set(key, job);
    }
    job.elements.add(img);
    if (!this.scheduled) {
      this.scheduled = true;
      requestAnimationFrame(this.flush);
    }
  }

  private flush = () => {
    const start = performance.now();
    for (const [key, job] of this.jobs) {
      this.jobs.delete(key);
      const images = [...job.elements].filter((img) => img.isConnected && img.getClientRects().length);
      if (!images.length) continue;
      const url = this.draw(job);
      this.cache.set(key, url);
      if (this.cache.size > 96) this.cache.delete(this.cache.keys().next().value!);
      for (const img of images) img.src = url;
      if (performance.now() - start > 10) break;
    }
    this.scheduled = this.jobs.size > 0;
    if (this.scheduled) requestAnimationFrame(this.flush);
  };

  private draw({ item, profile, site }: Task) {
    const { root, finish } = this.library.display(item, site);
    const { camera: cam, renderer, scene, target } = this;
    scene.add(root);
    const bounds = modelBounds(root),
      center = bounds.getCenter(new T.Vector3());
    const axis = isVehicle(item.model)
      ? new T.Vector3(
          profile ? 0 : item.model === 'engine' || item.model === 'shunter' ? 0.49 : 0.27,
          profile ? 0.035 : 0.167,
          -1,
        )
      : new T.Vector3(catalog[item.model].kind === 'People' ? 0.38 : -0.622, 0.23, 1);
    cam.position.copy(center).addScaledVector(axis.normalize(), 40);
    cam.lookAt(center);
    cam.updateMatrixWorld();
    const view = bounds.clone().applyMatrix4(cam.matrixWorldInverse),
      seen = view.getSize(new T.Vector3());
    const aspect = target.width / target.height;
    const span = Math.max(seen.x, seen.y * aspect) * (profile ? 1.014 : 0.988);
    cam.left = -span / 2;
    cam.right = span / 2;
    // Stand every model on the lower edge, ready for the floor of its case.
    cam.bottom = view.min.y - (span / aspect) * 0.007;
    cam.top = cam.bottom + span / aspect;
    cam.updateProjectionMatrix();

    const update = renderer.shadowMap.needsUpdate,
      old = renderer.getRenderTarget();
    const background = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha();
    renderer.shadowMap.needsUpdate = false;
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(target);
    try {
      renderer.render(scene, cam);
      renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, this.pixels);
    } finally {
      renderer.setRenderTarget(old);
      renderer.setClearColor(background, alpha);
      renderer.shadowMap.needsUpdate = update;
      scene.remove(root);
      finish.dispose();
    }
    const ctx = this.canvas.getContext('2d')!,
      { width, height } = target;
    const frame = ctx.createImageData(width, height);
    const line = 4 * width;
    for (let i = 0; i < height; i++)
      frame.data.set(this.pixels.subarray(i * line, (i + 1) * line), (height - 1 - i) * line);
    ctx.putImageData(frame, 0, 0);
    return this.canvas.toDataURL('image/webp', 0.94);
  }
}
