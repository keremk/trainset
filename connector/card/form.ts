// The questions an AI app asks before it draws a track, and their answers in words.
export interface Option {
  label: string;
  note?: string;
}
export interface Question {
  id: string;
  question: string;
  options: Option[];
  // Labels chosen from the start
  suggested: string[];
  several?: boolean;
}
// Millimetres
export interface Table {
  width: number;
  depth: number;
}
export interface Form {
  number: number;
  title: string;
  understood: string;
  table: Table;
  questions: Question[];
}
export interface Answers {
  // Left out when any size will do
  table?: Table;
  choices: Record<string, string[]>;
}
export const metres = ({ width, depth }: Table) =>
  [width, depth].map((side) => (side / 1000).toFixed(2)).join(' × ') + ' m';
export const answered = ({ questions }: Form, { table, choices }: Answers) => [
  'Table: ' + (table ? metres(table) : 'whatever fits the track'),
  ...questions.map(({ id, question }) => `${question} ${choices[id]?.join(', ') || 'You decide.'}`),
];
