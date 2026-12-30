import { DayState, emptyState, Task } from './day.model';
import { localDateKey, rollOver } from './rollover';

const task = (id: string, done: boolean): Task => ({
  id,
  title: id,
  effort: 30,
  done,
  carriedOver: false,
});

const state: DayState = {
  ...emptyState('2026-03-10'),
  budget: 360,
  today: [task('done', true), task('open', false)],
  overflow: [task('old', false)],
};

describe('rollover', () => {
  it('uses the local date', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('clears spent tasks and carries open ones to the top of Overflow', () => {
    const next = rollOver(state, new Date(2026, 2, 11, 0, 1));
    expect(next.today).toEqual([]);
    expect(next.overflow.map((t) => t.id)).toEqual(['open', 'old']);
    expect(next.overflow[0].carriedOver).toBe(true);
    expect(next.needsHoursConfirm).toBe(true);
    expect(next.budget).toBe(360);
  });

  it('runs once per day', () => {
    const next = rollOver(state, new Date(2026, 2, 11));
    expect(rollOver(next, new Date(2026, 2, 11, 18))).toBe(next);
  });

  it('ignores a clock that moved backwards', () => {
    expect(rollOver(state, new Date(2026, 2, 9))).toBe(state);
  });
});
