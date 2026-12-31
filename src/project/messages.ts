// What the app and the connector say to each other over the draft's socket.
import type { Draft, Suggestion } from './draft.ts';
import type { Vec } from './format.ts';
import type { Settled, Thing } from './bench.ts';

export type Look = {
  // One of the layout's views, or "table", "plan", "model"
  view?: string;
  from?: Vec;
  look?: Vec;
  angle?: number;
  model?: string;
  evening?: boolean;
  // Id of a place where the train stands in this picture, or "here" for the track nearest to
  // what the camera looks at
  train?: string;
  // This many pictures, a few seconds apart, to see what moves
  moments?: number;
  seconds?: number;
  width?: number;
  height?: number;
};
export type Ask = ({ kind: 'look' } & Look) | { kind: 'check' };
export type Answer =
  // A JPEG picture as base64, and what it shows
  | { picture: string; text: string }
  | { ok: boolean; notes: string[] }
  | { error: 'closed' | 'timeout' | string };

export type FromApp =
  | { type: 'hello'; key: string; visible: boolean; have?: Record<string, number> }
  | { type: 'seen'; visible: boolean }
  | { type: 'answer'; id: string; answer: Answer }
  // From the paint bench: how the models look now, and what the owner did with the changes so far
  | { type: 'bench'; things: Thing[]; settled?: { revision: number; as: Settled } };
export type ToApp =
  | {
      type: 'draft';
      draft: Omit<Draft, 'files' | 'sounds'>;
      // Files that changed or that this page does not have, and the names of all
      files: Draft['files'];
      names: [string, number][];
      // Separate index so older pages never try to run recordings as scenery files.
      sounds?: [string, number][];
    }
  | { type: 'ask'; id: string; ask: Ask };
export type { Suggestion };
