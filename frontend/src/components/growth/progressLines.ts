export type ProgressLine = {
  key: 'diligence' | 'steps' | 'tasks';
  label: string;
  /** The place of its colour in DESIGN.md's chart colours. */
  slot: number;
  shape: 'circle' | 'square' | 'triangle';
  dash?: string;
};

/** V102 (FR-102-19): the lines of the Progress chart, each with its own colour, mark and dash. */
export const PROGRESS_LINES: ProgressLine[] = [
  { key: 'diligence', label: 'Task diligence %', slot: 0, shape: 'circle' },
  { key: 'steps', label: 'Steps done %', slot: 1, shape: 'square', dash: '8 4' },
  // V68 GM-FR-09: planned tasks done each week.
  { key: 'tasks', label: 'Tasks done %', slot: 2, shape: 'triangle', dash: '3 3' },
];
