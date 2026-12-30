import { DayState, Effort, EFFORTS, Minutes, Pending, Task, TITLE_MAX_LENGTH } from './day.model';

export function totalMinutes(tasks: readonly Task[]): Minutes {
  return tasks.reduce((total, task) => total + task.effort, 0);
}

export function usedMinutes(state: DayState): Minutes {
  return totalMinutes(state.today);
}

export function spentMinutes(state: DayState): Minutes {
  return totalMinutes(state.today.filter((task) => task.done));
}

export function remainingMinutes(state: DayState): Minutes {
  return state.budget === null ? 0 : Math.max(0, state.budget - usedMinutes(state));
}

/** Minutes that must be freed before the pending change fits. */
export function shortfall(state: DayState, pending: Pending): Minutes {
  switch (pending.kind) {
    case 'add':
    case 'pull':
      return Math.max(0, pending.task.effort - remainingMinutes(state));
    case 'resize':
      return Math.max(0, pending.effort - pending.task.effort - remainingMinutes(state));
    case 'trim':
      return Math.max(0, usedMinutes(state) - pending.budget);
  }
}

/** Open Today tasks that can be moved to Overflow to make room. */
export function bumpableTasks(state: DayState, pending: Pending): Task[] {
  const keepId = pending.kind === 'trim' ? null : pending.task.id;
  return state.today.filter((task) => !task.done && task.id !== keepId);
}

/** Smaller estimates that would make the pending task fit. */
export function fittingEfforts(state: DayState, pending: Pending): Effort[] {
  if (pending.kind === 'trim') {
    return [];
  }
  const requested = pending.kind === 'resize' ? pending.effort : pending.task.effort;
  const room =
    remainingMinutes(state) + (pending.kind === 'resize' ? pending.task.effort : 0);
  return EFFORTS.filter((effort) => effort < requested && effort <= room);
}

export function cleanTitle(title: string): string {
  return title.trim().slice(0, TITLE_MAX_LENGTH);
}

export function formatMinutes(minutes: Minutes): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest}m`;
  }
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}
