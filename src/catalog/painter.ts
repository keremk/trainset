// Draws the models that have no finished picture on a page without a layout: those that the owner's
// AI app made. The graphics card is asked only when there is one.
import * as T from 'three';
import { Portraits } from '../render/portraits.ts';
import { ModelLibrary } from '../vehicles/library.ts';
import { buildings } from '../world/buildings.ts';
import { platformProps } from '../world/platform.ts';
import { Settlement } from '../world/settlement.ts';

export function painter() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true }),
    town = new T.Scene();
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  // The app's own houses and people are taken from the town they stand in.
  const library = new ModelLibrary([], undefined, () => new Settlement([...buildings(town), ...platformProps(town)]));
  return new Portraits(renderer, library).draw;
}
