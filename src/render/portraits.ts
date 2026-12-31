import * as T from 'three';
import { ensure, isReady } from '../catalog/bodies.ts';
import { stillOf } from '../catalog/stills.ts';
import { seedOf } from '../railway/finish.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import { makeWorkshopReflections } from './light.ts';
import { Photographer, type Frame, type Sitter, type View } from './photographer.ts';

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

export interface Drawn {
  url: string;
  frame: Frame;
}
// Pictures of what the catalog tool can't know: a model in the owner's paint, and models of the
// owner's layouts. One after the other, between two frames of the page.
export class Portraits {
  private library: ModelLibrary;
  private renderer: T.WebGLRenderer;
  private photographer?: Photographer;
  private cache = new Map<string, Promise<Drawn>>();
  private queue: Promise<unknown> = Promise.resolve();

  constructor(renderer: T.WebGLRenderer, library: ModelLibrary) {
    this.renderer = renderer;
    this.library = library;
  }
  // With a site, the picture shows the piece that stands there, not the one from the catalog.
  draw = (item: Sitter, view: View = 'stand', site?: string): Promise<Drawn> => {
    const { model, style, color, weather, number, paints, patina, wear, turned } = item,
      key = JSON.stringify([model, style, color, weather, number, paints, patina, wear, wear && seedOf(item), view, site, turned]);
    let picture = this.cache.get(key);
    if (picture) return picture;
    picture = this.queue.then(() => this.make(item, view, site));
    this.queue = picture.catch(() => {}).then(() => new Promise((resolve) => setTimeout(resolve)));
    this.cache.set(key, picture);
    picture.catch(() => this.cache.delete(key));
    if (this.cache.size > 160) {
      const [[oldest, old]] = this.cache;
      this.cache.delete(oldest);
      void old.then(({ url }) => URL.revokeObjectURL(url));
    }
    return picture;
  };
  private async make(item: Sitter, view: View, site?: string): Promise<Drawn> {
    if (!isReady(item.model)) await ensure([item.model]);
    const photographer = (this.photographer ??= new Photographer(this.renderer, makeWorkshopReflections(this.renderer), this.library));
    // Paint leaves the shape and its shadow as they are, so the finished picture lends them.
    const still = site || item.turned ? undefined : stillOf(item, view),
      url = await still?.url();
    if (still && url) {
      const image = new Image();
      image.src = url;
      await image.decode();
      return { url: await blob(photographer.paint(item, view, image, still.frame)), frame: still.frame };
    }
    const { canvas, frame } = photographer.shoot(item, view, 24, site);
    return { url: await blob(canvas), frame };
  }
}
const blob = (canvas: HTMLCanvasElement) =>
  new Promise<string>((resolve, reject) =>
    canvas.toBlob((data) => (data ? resolve(URL.createObjectURL(data)) : reject(Error('No picture'))), 'image/webp', 0.86),
  );
