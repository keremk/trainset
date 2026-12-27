// One model, live and from all sides, on whatever is behind it. It draws only while something moves.
import * as T from 'three';
import type { Item } from '../railway/layout.ts';
import { makeWorkshopReflections } from '../render/light.ts';
import { Studio } from '../render/studio.ts';
import { ModelLibrary } from '../vehicles/library.ts';
import { buildings } from '../world/buildings.ts';
import { platformProps } from '../world/platform.ts';
import { Settlement } from '../world/settlement.ts';
import { ensure } from './bodies.ts';

export class Viewer {
  private renderer: T.WebGLRenderer;
  private studio: Studio;
  private surface: HTMLElement;
  private asked = 0;
  private settled = 0;
  private before = 0;
  private gone = false;
  private watch: ResizeObserver;

  constructor(host: HTMLElement) {
    const canvas = document.createElement('canvas'),
      surface = (this.surface = document.createElement('div'));
    surface.className = 'surface';
    surface.tabIndex = 0;
    surface.setAttribute('role', 'img');
    surface.setAttribute('aria-label', 'The model. Drag it or use the arrow keys to turn it.');
    host.append(canvas, surface);
    const renderer = (this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setClearColor(0, 0);
    // The app's own houses and people are taken from the town they stand in.
    const town = new T.Scene();
    const library = new ModelLibrary([], undefined, () => new Settlement([...buildings(town), ...platformProps(town)]));
    this.studio = new Studio(surface, library, makeWorkshopReflections(renderer));
    this.studio.controls.addEventListener('change', this.wake);
    surface.onkeydown = (e) => {
      const by = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key];
      if (by) this.turn(by);
      else if (e.key === '+' || e.key === '=') this.zoom(0.8);
      else if (e.key === '-') this.zoom(1.25);
      else if (e.key === 'Home') this.reset();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    this.watch = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h || this.gone) return;
      renderer.setSize(w, h, false);
      this.studio.resize(w, h);
      this.wake();
    });
    this.watch.observe(host);
  }
  // True once the model stands there. False if another one was asked for in the meantime.
  async show(item: Item, beside?: Item) {
    const turn = ++this.asked;
    await ensure([item.model, ...(beside ? [beside.model] : [])]);
    if (turn !== this.asked || this.gone) return false;
    this.studio.open(item, undefined, beside);
    this.wake();
    return true;
  }
  zoom(factor: number) {
    this.studio.zoom(factor);
    this.wake();
  }
  turn(by: number) {
    const { camera, controls } = this.studio,
      { target } = controls;
    camera.position.sub(target).applyAxisAngle(camera.up, by).add(target);
    controls.update();
    this.wake();
  }
  reset() {
    this.studio.reset();
    this.wake();
  }
  // Give the graphics card back what this view used.
  dispose() {
    this.gone = true;
    this.watch.disconnect();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.surface.remove();
  }
  private wake = () => {
    if (this.gone) return;
    const sleeping = performance.now() > this.settled;
    this.settled = performance.now() + 500;
    if (sleeping) requestAnimationFrame(this.draw);
  };
  private draw = (now: number) => {
    if (this.gone) return;
    this.studio.update(Math.min(0.05, (now - this.before) / 1000));
    this.before = now;
    this.renderer.render(this.studio.scene, this.studio.camera);
    if (performance.now() < this.settled) requestAnimationFrame(this.draw);
  };
}
