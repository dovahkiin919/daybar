import { DayState } from './day.model';

export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** True only when the local date has moved forward. */
export function needsRollover(state: DayState, now: Date): boolean {
  return localDateKey(now) > state.date;
}

export function rollOver(state: DayState, now: Date): DayState {
  if (!needsRollover(state, now)) {
    return state;
  }
  const date = localDateKey(now);
  if (state.budget === null) {
    return { ...state, date };
  }
  const carried = state.today
    .filter((task) => !task.done)
    .map((task) => ({ ...task, carriedOver: true }));
  return {
    ...state,
    date,
    needsHoursConfirm: true,
    today: [],
    overflow: [...carried, ...state.overflow],
  };
}
