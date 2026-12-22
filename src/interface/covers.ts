import falkenried from './covers/falkenried.jpg?inline';
import bernina from './covers/bernina.jpg?inline';
import type { ProjectId } from '../railway/projects.ts';

// Loaded only on opening Layouts. Inline URLs keep the file:// edition portable.
export const covers: Record<ProjectId, string> = { falkenried, bernina };
