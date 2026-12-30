import { TestBed } from '@angular/core/testing';
import { DayStore } from './day.store';
import { BACKUP_PREFIX, STORAGE_KEY } from './persistence.service';

describe('DayStore hard cap', () => {
  let store: DayStore;

  beforeEach(() => {
    localStorage.clear();
    store = TestBed.inject(DayStore);
    store.setBudget(120);
    store.add('first', 60);
  });

  it('rejects a task that does not fit and changes nothing', () => {
    const result = store.add('big', 120);
    expect(result.ok).toBe(false);
    expect(store.shortBy()).toBe(60);
    expect(store.today().length).toBe(1);
    store.cancelPending();
    expect(store.used()).toBe(60);
  });

  it('adds after bumping enough time', () => {
    store.add('big', 120);
    expect(store.bump(new Set([store.today()[0].id]))).toBe(true);
    expect(store.today().map((t) => t.title)).toEqual(['big']);
    expect(store.overflow().map((t) => t.title)).toEqual(['first']);
  });

  it('adds after shortening', () => {
    store.add('big', 120);
    expect(store.shorten(120)).toBe(false);
    expect(store.shorten(60)).toBe(true);
    expect(store.used()).toBe(120);
  });

  it('keeps spent time used and locks done tasks', () => {
    const id = store.today()[0].id;
    store.toggleDone(id);
    expect(store.remaining()).toBe(60);
    expect(store.remove('today', id).ok).toBe(false);
    expect(store.toOverflow(id).ok).toBe(false);
    expect(store.setBudget(30).ok).toBe(false);
    expect(store.budget()).toBe(120);
  });

  it('asks before lowering the budget below what is planned', () => {
    store.add('second', 60);
    expect(store.setBudget(60).ok).toBe(false);
    expect(store.budget()).toBe(120);
    expect(store.bump(new Set([store.today()[1].id]))).toBe(true);
    expect(store.budget()).toBe(60);
  });

  it('guards resizing and pulling from Overflow', () => {
    const id = store.today()[0].id;
    expect(store.resize(id, 180).ok).toBe(false);
    store.sendPendingToOverflow();
    expect(store.today()).toEqual([]);
    expect(store.toToday(id).ok).toBe(false);
    expect(store.used()).toBe(0);
  });

  it('saves state', () => {
    TestBed.tick();
    expect(localStorage.getItem(STORAGE_KEY)).toContain('first');
  });
});

describe('DayStore loading', () => {
  it('backs up unreadable data', () => {
    localStorage.clear();
    localStorage.setItem(STORAGE_KEY, '{broken');
    const store = TestBed.inject(DayStore);
    expect(store.notice()).toContain('backup');
    const backup = Object.keys(localStorage).find((key) => key.startsWith(BACKUP_PREFIX));
    expect(localStorage.getItem(backup ?? '')).toBe('{broken');
  });

  it('rolls over a saved earlier day on load', () => {
    localStorage.clear();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        date: '2000-01-01',
        budget: 120,
        needsHoursConfirm: false,
        today: [{ id: 'a', title: 'a', effort: 60, done: false, carriedOver: false }],
        overflow: [],
      }),
    );
    const store = TestBed.inject(DayStore);
    expect(store.today()).toEqual([]);
    expect(store.overflow()[0].carriedOver).toBe(true);
  });
});
