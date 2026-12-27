// Local model review. This page is outside the production entry point.
// Use the actual catalog geometry and lighting. Keep all three at one scale.
import * as T from 'three';
import { icon } from '../src/interface/icons.ts';
import { catalogChoices } from '../src/railway/choices.ts';
import { figureFor } from '../src/railway/figures.ts';
import { peopleModels } from '../src/railway/catalog.ts';
import { person } from '../src/world/figures.ts';
import { makeWorkshopReflections } from '../src/render/light.ts';
import { studioLight } from '../src/render/portraits.ts';

const sets = [
  { id: 'waiting', models: ['visitor', 'commuter', 'traveler'] },
  { id: 'luggage', models: ['passenger', 'traveler', 'porter'] },
  { id: 'staff', models: ['porter', 'master', 'attendant'] },
];
const canvas = document.querySelector('canvas')!;
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene();
const key = studioLight(scene, makeWorkshopReflections(renderer));
key.position.set(3.2, 5.5, -4);
key.target.position.set(0, 0.84, 0);
scene.add(key.target);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, {
  left: -3.3,
  right: 3.3,
  bottom: -2.75,
  top: 2.75,
  near: 0.1,
  far: 16,
});
key.shadow.camera.updateProjectionMatrix();
key.shadow.bias = -0.0002;
key.shadow.normalBias = 0.004;
const floor = new T.Mesh(new T.PlaneGeometry(20, 20), new T.ShadowMaterial({ opacity: 0.12 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 16);
camera.position.set(0, 1.56, 6);
camera.lookAt(0, 0.894, 0);
const entries = catalogChoices(peopleModels).map((entry) => {
  const model = entry.model;
  if (model !== 'passenger' && model !== 'porter' && model !== 'master')
    throw Error('Expecting a figure');
  const group = person(scene, 0, 0, 0, 0, figureFor(model, entry.style));
  group.visible = false;
  return { entry, group };
});
const setsBar = [...document.querySelectorAll<HTMLButtonElement>('#sets button')];
const views = [...document.querySelectorAll<HTMLButtonElement>('#views button')];
const spin = document.querySelector<HTMLButtonElement>('#spin')!;
const labels = document.getElementById('captions')!;
document.getElementById('brand')!.insertAdjacentHTML('afterbegin', icon('steam'));

// Link a review to a particular set and angle without changing the saved layout.
const review = new URLSearchParams(location.search);
const angle = Number(review.get('angle') || -18);
let yaw = Number.isFinite(angle) ? angle % 360 : -18;
let showing: typeof entries = [];
let handle = 0;
let dragging: { x: number; angle: number; id: number } | undefined;
function draw() {
  // A corner of the porter's case swings farther out than his elbow.
  // Reserve that full radius even in portrait orientation on a phone.
  const space = Math.min((camera.right * 2) / 3, camera.right - 0.58);
  showing.forEach(({ group }, i) => {
    group.position.x = (i - 1) * space;
    group.rotation.y = (yaw * Math.PI) / 180;
  });
  for (const button of views)
    button.setAttribute(
      'aria-pressed',
      String(Math.abs((yaw - Number(button.dataset.turn)) % 360) < 0.01),
    );
  renderer.render(scene, camera);
}
function resize() {
  const { clientWidth: w, clientHeight: h } = canvas;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.setSize(w, h, false);
  const height = Math.max(2.025, (3.04 * h) / w);
  camera.top = height / 2;
  camera.bottom = -camera.top;
  camera.right = (camera.top * w) / h;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  draw();
}
function choose(index: number) {
  setsBar.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i)));
  for (const { group } of showing) group.visible = false;
  showing = sets[index].models.map((id) => entries.find(({ entry }) => entry.id === id)!);
  labels.replaceChildren();
  for (const { group, entry } of showing) {
    group.visible = true;
    const label = document.createElement('article');
    const title = document.createElement('strong');
    title.textContent = entry.name;
    label.append(title);
    for (const [text, command] of [
      ['Edit', 'model'],
      ['Place', 'place'],
    ]) {
      const link = document.createElement('a');
      link.textContent = text;
      link.href = '/?' + command + '=' + entry.id;
      link.setAttribute('aria-label', text + ' ' + entry.name);
      label.append(link);
    }
    labels.append(label);
  }
  resize();
}
function rotate(on: boolean) {
  cancelAnimationFrame(handle);
  spin.setAttribute('aria-pressed', String(on));
  spin.innerHTML = on ? icon('pause') + 'Pause' : icon('turn') + 'Rotate';
  handle = 0;
  if (!on) return;
  let previous = performance.now();
  function frame(now: number) {
    yaw = (yaw + Math.min(50, now - previous) * 0.026) % 360;
    previous = now;
    draw();
    handle = requestAnimationFrame(frame);
  }
  handle = requestAnimationFrame(frame);
}
function turn(degrees: number) {
  if (handle) rotate(false);
  yaw = degrees % 360;
  draw();
}
setsBar.forEach((b, i) => (b.onclick = () => choose(i)));
views.forEach((b) => (b.onclick = () => turn(Number(b.dataset.turn))));
spin.onclick = () => rotate(!handle);
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  rotate(false);
  canvas.setPointerCapture(e.pointerId);
  dragging = { x: e.clientX, angle: yaw, id: e.pointerId };
};
canvas.onpointermove = (e) => {
  if (dragging?.id === e.pointerId)
    turn(dragging.angle + ((e.clientX - dragging.x) * 270) / canvas.clientHeight);
};
canvas.onlostpointercapture = () => (dragging = undefined);
canvas.onkeydown = (e) => {
  if (e.key === 'Home') turn(0);
  else if (e.key === 'ArrowRight') turn(yaw + 10);
  else if (e.key === 'ArrowLeft') turn(yaw - 10);
  else return;
  e.preventDefault();
};
new ResizeObserver(resize).observe(canvas);
rotate(false);
choose(
  Math.max(
    0,
    sets.findIndex((set) => set.id === review.get('set')),
  ),
);
