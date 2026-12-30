export type Minutes = number;

export const EFFORTS = [15, 30, 60, 120, 180] as const;
export type Effort = (typeof EFFORTS)[number];

export const BUDGET_PRESETS: readonly Minutes[] = [120, 240, 360, 480, 600];
export const TITLE_MAX_LENGTH = 80;
export const SCHEMA_VERSION = 1;

export type ListId = 'today' | 'overflow';

export interface Task {
  id: string;
  title: string;
  effort: Effort;
  done: boolean;
  carriedOver: boolean;
}

export interface DayState {
  schemaVersion: typeof SCHEMA_VERSION;
  date: string;
  budget: Minutes | null;
  needsHoursConfirm: boolean;
  today: Task[];
  overflow: Task[];
}

export type Pending =
  | { kind: 'add'; task: Task }
  | { kind: 'pull'; task: Task }
  | { kind: 'resize'; task: Task; effort: Effort }
  | { kind: 'trim'; budget: Minutes };

export type Result =
  | { ok: true }
  | { ok: false; reason: 'empty-title' | 'no-budget' | 'below-spent' | 'locked' | 'not-found' }
  | { ok: false; reason: 'over'; pending: Pending; shortBy: Minutes };

export function emptyState(date: string): DayState {
  return {
    schemaVersion: SCHEMA_VERSION,
    date,
    budget: null,
    needsHoursConfirm: false,
    today: [],
    overflow: [],
  };
}
