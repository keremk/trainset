import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeWorkshopReflections } from '../render/light.ts';
import { studioLight } from '../render/portraits.ts';
import { Train } from '../vehicles/train.ts';
import { ModelLibrary } from '../vehicles/library.ts';
import type { Vehicle } from '../railway/layout.ts';
import { mm, type Drive } from './drive.ts';
import { centerX, centerZ, trackHeight, unit, halfEngine, world } from './running.ts';
import { table } from './plan.ts';
import { buildTable } from './table.ts';

export type View = 'table' | 'side' | 'plan' | 'follow';

function consist(scene: T.Scene, drive: Drive, items: Vehicle[]) {
  const group = new T.Scene();
  group.position.set(centerX, -trackHeight(drive) * mm, centerZ);
  group.scale.setScalar(mm);
  scene.add(group);
  const model = new Train(group, new ModelLibrary([]), items);
  if (!drive.single) model.path = (s) => world(drive.route.at(s * mm));
  const engine = new T.Vector3();
  return () => {
    model.update(drive.front * unit - halfEngine(items), 0, 0);
    return engine.copy(model.cars[0].position).multiplyScalar(mm).add(group.position);
  };
}

export function preview(canvas: HTMLCanvasElement, drive: Drive, items: Vehicle[]) {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.87;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const center = new T.Vector3((table.left + table.right) / 2, 48, (table.front + table.back) / 2);
  const key = studioLight(scene, makeWorkshopReflections(renderer));
  key.position.copy(center).add(new T.Vector3(-1240, 2310, 1030));
  key.target.position.copy(center);
  scene.add(key.target);
  key.castShadow = true;
  key.shadow.mapSize.set(3072, 3072);
  Object.assign(key.shadow.camera, {
    left: -1490,
    right: 1490,
    top: 1410,
    bottom: -1410,
    near: 900,
    far: 4800,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.6;
  key.shadow.bias = -0.00012;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 5, 12000);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.65;
  controls.maxZoom = 15;
  controls.minPolarAngle = 0.001;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.zoomSpeed = 1.02;
  controls.screenSpacePanning = true;
  const { trace, pick, mark } = buildTable(scene, drive.single);
  const train = consist(scene, drive, items);
  let view: View = 'table',
    dirty = true;
  const offset = new T.Vector3();
  const vectors = {
    table: [-0.18, 0.76, 1],
    plan: [0, 1, 0.001],
    side: [0, 0.173, 1],
    follow: [-0.6, 0.47, 1],
  };
  function fit() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const compact = w <= 770;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    const top = compact ? 121 : view === 'plan' ? 100 : Math.max(70, 0.106 * h);
    const bottom = compact ? 57 : 23;
    const [frameW, frameH] =
      drive.single && view !== 'follow'
        ? view === 'side'
          ? [2010, 410]
          : view === 'plan'
            ? [1950, 1135]
            : [2120, 1050]
        : view === 'side'
          ? [2440, 615]
          : view === 'plan'
            ? [2320, 1695]
            : view === 'follow'
              ? [780, 340]
              : [2550, 1380];
    const px = Math.min(w / frameW, Math.max(h * 0.44, h - top - bottom) / frameH);
    camera.left = -w / (2 * px);
    camera.right = -camera.left;
    camera.top = (h + top - bottom) / (2 * px);
    camera.bottom = camera.top - h / px;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  function change(next: View) {
    view = next;
    canvas.parentElement!.classList.toggle('near', view === 'follow');
    controls.target.copy(next === 'follow' ? train() : center);
    controls.enablePan = next !== 'follow';
    camera.position.copy(controls.target).add(new T.Vector3(...vectors[view]).setLength(4100));
    camera.zoom = 1;
    fit();
    controls.update();
  }
  controls.addEventListener('change', () => {
    dirty = true;
  });
  let start: T.Vector2 | undefined;
  let hits: ReturnType<typeof pick> = [];
  let layer = 0;
  const selection = document.getElementById('selection')!;
  const other = document.getElementById('other')!;
  function select(index: number) {
    dirty = true;
    layer = index;
    const hit = hits[index];
    mark(hit);
    selection.hidden = !hit;
    canvas.parentElement!.classList.toggle('picked', !!hit);
    if (!hit) return;
    const { run, part, s, y } = hit;
    const name =
      run.id === 'pass'
        ? s < 1555
          ? 'Viaduct approach'
          : s < 4460
            ? 'Lower line'
            : 'Ridge'
        : run.id === 'high'
          ? 'High siding'
          : run.id === 'short'
            ? 'Short siding'
            : run.id === 'transfer'
              ? 'Crossover'
              : run.id === 'outer' || run.id === 'bypass' || run.id === 'outerBend'
                ? 'Passing loop'
                : 'Station line';
    document.getElementById('picked')!.textContent = drive.single
      ? 'Single Loop · ' + (Math.round(s) / 1000).toFixed(2) + ' m'
      : name + ' · ' + part.sku + ' · ' + Math.round(y) + ' mm';
    other.hidden = hits.length < 2;
  }
  other.onclick = () => select((layer + 1) % hits.length);
  document.getElementById('unpick')!.onclick = () => select(-1);
  canvas.addEventListener('pointerdown', (ev) => {
    start = ev.isPrimary && ev.button === 0 ? new T.Vector2(ev.clientX, ev.clientY) : undefined;
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (start && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 5) {
      start = undefined;
      canvas.parentElement!.classList.add('near');
    }
  });
  canvas.addEventListener('wheel', () => canvas.parentElement!.classList.add('near'), { passive: true });
  canvas.addEventListener('pointerup', (ev) => {
    if (!start) return;
    start = undefined;
    const rect = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    hits = pick(
      camera,
      new T.Vector2(
        (2 * (ev.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (ev.clientY - rect.top)) / rect.height,
      ),
    );
    select(0);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !document.querySelector('dialog[open]')) select(-1);
  });
  new ResizeObserver(fit).observe(canvas);
  change(view);
  return {
    change,
    get framing() {
      if (view === 'follow') return;
      // Preserve the viewing side, table centre and zoom when dressing the board.
      const dir = camera.position.clone().sub(controls.target).normalize();
      const p = controls.target;
      return [dir.x, dir.y, dir.z, (p.x - centerX) * unit, (p.z - centerZ) * unit, camera.zoom];
    },
    draw(showRoute: boolean, update: boolean) {
      if (!dirty && !update) return;
      const engine = train();
      if (view === 'follow') {
        offset.subVectors(engine, controls.target);
        camera.position.add(offset);
        controls.target.copy(engine);
        controls.update();
      }
      trace(drive.route.path, showRoute);
      renderer.render(scene, camera);
      dirty = false;
    },
  };
}
