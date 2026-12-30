import { bumpableTasks, cleanTitle, fittingEfforts, formatMinutes, remainingMinutes, shortfall } from './capacity';
import { DayState, Effort, emptyState, Task } from './day.model';

const task = (id: string, effort: Effort, done = false): Task => ({
  id,
  title: id,
  effort,
  done,
  carriedOver: false,
});

const state: DayState = {
  ...emptyState('2026-01-01'),
  budget: 240,
  today: [task('spent', 60, true), task('open', 120)],
};

describe('capacity', () => {
  it('counts done tasks as used', () => {
    expect(remainingMinutes(state)).toBe(60);
  });

  it('reports how much a new task is over', () => {
    expect(shortfall(state, { kind: 'add', task: task('new', 180) })).toBe(120);
    expect(shortfall(state, { kind: 'add', task: task('new', 60) })).toBe(0);
  });

  it('counts only the extra time when resizing', () => {
    expect(shortfall(state, { kind: 'resize', task: state.today[1], effort: 180 })).toBe(0);
  });

  it('reports how much to trim for a lower budget', () => {
    expect(shortfall(state, { kind: 'trim', budget: 120 })).toBe(60);
  });

  it('never offers done tasks for bumping', () => {
    expect(bumpableTasks(state, { kind: 'trim', budget: 120 }).map((t) => t.id)).toEqual(['open']);
  });

  it('offers only smaller efforts that fit', () => {
    expect(fittingEfforts(state, { kind: 'add', task: task('new', 180) })).toEqual([15, 30, 60]);
  });

  it('formats minutes and limits titles', () => {
    expect(formatMinutes(135)).toBe('2h 15m');
    expect(cleanTitle(`  ${'x'.repeat(100)}`).length).toBe(80);
  });
});
