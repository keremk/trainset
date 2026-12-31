// Measure and photograph the models of the catalog. tools/catalog.mjs drives this page.
// It is outside the production build.
import * as T from 'three';
import type { ModelInfo } from '../../src/box/wire.ts';
import { ensure } from '../../src/catalog/bodies.ts';
import { filesOf } from '../../src/catalog/texts.ts';
import { pack, stillName } from '../../src/catalog/stills.ts';
import { build } from '../../src/made/box.ts';
import type { PiecePlan } from '../../src/project/format.ts';
import { isVehicle } from '../../src/railway/catalog.ts';
import { catalogChoices } from '../../src/railway/choices.ts';
import { projects } from '../../src/railway/projects.ts';
import { time } from '../../src/motion/air.ts';
import { makeWorkshopReflections } from '../../src/render/light.ts';
import { Photographer, type View } from '../../src/render/photographer.ts';
import { ModelLibrary } from '../../src/vehicles/library.ts';
import { buildings } from '../../src/world/buildings.ts';
import { platformProps } from '../../src/world/platform.ts';
import { Settlement } from '../../src/world/settlement.ts';

async function facts(set: string) {
  const { 'landscape.js': _, ...files } = await filesOf(set);
  const outcome = await build({ plan: projects.kyoto.track as PiecePlan, places: [], files, unchecked: true });
  if ('error' in outcome) throw Error(set + ': ' + (outcome.file ?? '') + ' ' + outcome.error);
  return {
    models: Object.fromEntries(Object.entries(outcome.pack.models).map(([name, { info }]): [string, ModelInfo] => [name, info])),
    notes: outcome.pack.report.notes,
  };
}

const canvas = document.querySelector('canvas')!;
let photographer: Photographer | undefined;
function studio() {
  if (!photographer) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const models = new T.Scene();
    const library = new ModelLibrary([], undefined, () => new Settlement([...buildings(models), ...platformProps(models)]));
    photographer = new Photographer(renderer, makeWorkshopReflections(renderer), library);
  }
  return photographer;
}
const names = () =>
  catalogChoices().flatMap((choice) =>
    (isVehicle(choice.model) ? (['stand', 'train'] as const) : (['stand'] as const)).map((view) => ({ id: choice.id, view, name: stillName(choice, view) })),
  );
// At zero, everything that happens now and then happens at once: every rifle would fire.
time.value = 2.65;
async function picture(id: string, view: View) {
  const choice = catalogChoices().find((c) => c.id === id)!;
  await ensure([choice.model]);
  const { canvas, frame } = studio().shoot(choice, view);
  return { url: canvas.toDataURL('image/webp', 0.84), frame: pack(frame) };
}
Object.assign(window, { workbench: { facts, names, picture } });
