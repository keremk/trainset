import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeWorkshopReflections } from '../render/light.ts';
import { studioLight } from '../render/portraits.ts';
import { Train } from '../vehicles/train.ts';
import { ModelLibrary } from '../vehicles/library.ts';
import type { Formation, Vehicle } from '../railway/layout.ts';
import type { OpenProject } from '../railway/projects.ts';
import { loopTrains } from '../vehicles/others.ts';
import { mm, type Drive } from './drive.ts';
import { baseY, placed, trackHeight, unit, halfEngine } from './running.ts';
import { along, type Run } from './network.ts';
import { Turning } from './turntable.ts';
import { buildTable } from './table.ts';

export type View = 'table' | 'side' | 'plan' | 'follow';

// A label along a line. The last one has no limit.
export function labelAt(run: Run, labels: Run['line']['name'], s: number) {
  if (!labels || typeof labels === 'string') return labels;
  return labels.find(([until]) => until === null || s < along(run, until))?.[1];
}

function consist(scene: T.Scene, drive: Drive, items: Vehicle[]) {
  const group = new T.Scene(),
    { x, z } = drive.track.center,
    world = placed(drive.track);
  group.position.set(x, -trackHeight(drive) * mm, z);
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

// Trains on the other loops go as far as the main one does.
function company(scene: T.Scene, project: OpenProject | undefined, trains: readonly Formation[]) {
  if (!project) return () => {};
  const { center } = project.line,
    group = new T.Scene();
  group.position.set(center.x, -baseY * mm, center.z);
  group.scale.setScalar(mm);
  const others = loopTrains(group, new ModelLibrary([]), project, trains),
    starts = others.map((o) => o.front);
  if (others.length) scene.add(group);
  return (moved: number) =>
    others.forEach((o, i) => {
      const s = starts[i] + ((moved * unit * o.speed) / project.speed);
      o.train.update(((s % o.length) + o.length) % o.length, 0, 0);
    });
}

export function preview(canvas: HTMLCanvasElement, drive: Drive, items: Vehicle[], project?: OpenProject, trains: readonly Formation[] = []) {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.87;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const { track } = drive,
    { box } = track;
  const center = new T.Vector3(track.center.x, 48, track.center.z);
  const key = studioLight(scene, makeWorkshopReflections(renderer));
  // The shadow covers a table the size of Bernina's, and grows with a larger one.
  const size = Math.max(1, Math.hypot(box.right - box.left, box.front - box.back) / 2750);
  key.position.copy(center).add(new T.Vector3(-1240, 2310, 1030).multiplyScalar(size));
  key.target.position.copy(center);
  scene.add(key.target);
  key.castShadow = true;
  key.shadow.mapSize.set(3072, 3072);
  Object.assign(key.shadow.camera, {
    left: -1490 * size,
    right: 1490 * size,
    top: 1410 * size,
    bottom: -1410 * size,
    near: 900,
    far: 4800 * size,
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
  const { trace, pick, mark, bridges } = buildTable(scene, track);
  // The track page shows bridges where they rest.
  if (bridges.length) {
    scene.add(...bridges.map((b) => b.root));
    new Turning(bridges);
  }
  const train = consist(scene, drive, items),
    escort = company(scene, project, trains);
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
    // Leave a margin around the table. The angled view shows its depth foreshortened.
    const width = box.right - box.left,
      depth = box.front - box.back;
    const [frameW, frameH] = drive.single
      ? { side: [2010, 410], plan: [1950, 1135], table: [2120, 1050], follow: [780, 340] }[view]
      : {
          side: [width + 240, 615 + (depth - 1610) * 0.15],
          plan: [width + 120, depth + 85],
          table: [width + 350 + Math.max(0, width - 2200) * 0.16, 1380 + (depth - 1610) * 0.61],
          follow: [780, 340],
        }[view];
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
    const name = labelAt(run, run.line.name, s) ?? track.title;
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
      return [
        dir.x,
        dir.y,
        dir.z,
        (p.x - track.center.x) * unit,
        (p.z - track.center.z) * unit,
        camera.zoom,
      ];
    },
    draw(showRoute: boolean, update: boolean) {
      if (!dirty && !update) return;
      const engine = train();
      escort(drive.distance);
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
