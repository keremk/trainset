// The model files of a set, as text. Those of a layout that the owner made come from this browser's storage.
import { ownerFiles, type Files } from './sets.ts';

const texts = import.meta.glob<{ files: Files }>('../*/files.ts');
export async function filesOf(set: string): Promise<Files> {
  const load = texts[`../${set}/files.ts`];
  if (load) return (await load()).files;
  return (await ownerFiles.get(set)?.()) ?? {};
}
