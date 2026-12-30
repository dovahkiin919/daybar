import { computed, DestroyRef, effect, inject, Injectable, signal } from '@angular/core';
import {
  bumpableTasks,
  cleanTitle,
  fittingEfforts,
  remainingMinutes,
  shortfall,
  spentMinutes,
  usedMinutes,
} from './capacity';
import {
  DayState,
  Effort,
  emptyState,
  ListId,
  Minutes,
  Pending,
  Result,
  Task,
} from './day.model';
import { PersistenceService } from './persistence.service';
import { localDateKey, needsRollover, rollOver } from './rollover';

const OK: Result = { ok: true };

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

@Injectable({ providedIn: 'root' })
export class DayStore {
  private readonly persistence = inject(PersistenceService);

  private readonly stateSignal = signal<DayState>(emptyState(localDateKey(new Date())));
  private readonly pendingSignal = signal<Pending | null>(null);
  private readonly noticeSignal = signal<string | null>(null);
  private readonly storageSignal = signal(true);

  readonly state = this.stateSignal.asReadonly();
  readonly pending = this.pendingSignal.asReadonly();
  readonly notice = this.noticeSignal.asReadonly();
  readonly storageAvailable = this.storageSignal.asReadonly();

  readonly budget = computed(() => this.state().budget);
  readonly today = computed(() => this.state().today);
  readonly overflow = computed(() => this.state().overflow);
  readonly needsHoursConfirm = computed(() => this.state().needsHoursConfirm);
  readonly used = computed(() => usedMinutes(this.state()));
  readonly spent = computed(() => spentMinutes(this.state()));
  readonly remaining = computed(() => remainingMinutes(this.state()));
  readonly isFull = computed(() => this.budget() !== null && this.remaining() === 0);

  readonly shortBy = computed(() => {
    const pending = this.pending();
    return pending ? shortfall(this.state(), pending) : 0;
  });
  readonly bumpable = computed(() => {
    const pending = this.pending();
    return pending ? bumpableTasks(this.state(), pending) : [];
  });
  readonly fittingEfforts = computed(() => {
    const pending = this.pending();
    return pending ? fittingEfforts(this.state(), pending) : [];
  });

  constructor() {
    const loaded = this.persistence.load();
    if (loaded.state) {
      this.stateSignal.set(loaded.state);
    }
    this.storageSignal.set(loaded.available);
    this.noticeSignal.set(loaded.notice);
    this.rollover(new Date());

    effect(() => {
      const state = this.state();
      if (this.storageSignal() && !this.persistence.save(state)) {
        this.storageSignal.set(false);
        this.noticeSignal.set('Storage is unavailable. Nothing will be saved.');
      }
    });

    const stopListening = this.persistence.onExternalChange((state) => {
      this.pendingSignal.set(null);
      this.stateSignal.set(state);
    });
    inject(DestroyRef).onDestroy(stopListening);
  }

  add(title: string, effort: Effort): Result {
    const clean = cleanTitle(title);
    if (!clean) {
      return { ok: false, reason: 'empty-title' };
    }
    if (this.budget() === null) {
      return { ok: false, reason: 'no-budget' };
    }
    const task: Task = { id: newId(), title: clean, effort, done: false, carriedOver: false };
    return this.attempt({ kind: 'add', task });
  }

  rename(id: string, title: string): Result {
    const task = this.find(id);
    if (!task) {
      return { ok: false, reason: 'not-found' };
    }
    if (task.done) {
      return { ok: false, reason: 'locked' };
    }
    const clean = cleanTitle(title);
    if (!clean) {
      return { ok: false, reason: 'empty-title' };
    }
    this.updateTask(id, { title: clean });
    return OK;
  }

  resize(id: string, effort: Effort): Result {
    const task = this.find(id);
    if (!task) {
      return { ok: false, reason: 'not-found' };
    }
    if (task.done) {
      return { ok: false, reason: 'locked' };
    }
    if (this.today().some((item) => item.id === id)) {
      return this.attempt({ kind: 'resize', task, effort });
    }
    this.updateTask(id, { effort });
    return OK;
  }

  remove(list: ListId, id: string): Result {
    const task = this.state()[list].find((item) => item.id === id);
    if (!task) {
      return { ok: false, reason: 'not-found' };
    }
    if (task.done) {
      return { ok: false, reason: 'locked' };
    }
    this.stateSignal.update((state) => ({
      ...state,
      [list]: state[list].filter((item) => item.id !== id),
    }));
    return OK;
  }

  toggleDone(id: string): void {
    this.stateSignal.update((state) => ({
      ...state,
      today: state.today.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    }));
  }

  toOverflow(id: string): Result {
    const task = this.today().find((item) => item.id === id);
    if (!task) {
      return { ok: false, reason: 'not-found' };
    }
    if (task.done) {
      return { ok: false, reason: 'locked' };
    }
    this.moveToOverflow(new Set([id]));
    return OK;
  }

  toToday(id: string): Result {
    const task = this.overflow().find((item) => item.id === id);
    if (!task) {
      return { ok: false, reason: 'not-found' };
    }
    if (this.budget() === null) {
      return { ok: false, reason: 'no-budget' };
    }
    return this.attempt({ kind: 'pull', task });
  }

  setBudget(minutes: Minutes): Result {
    if (minutes < this.spent()) {
      return { ok: false, reason: 'below-spent' };
    }
    return this.attempt({ kind: 'trim', budget: minutes });
  }

  confirmHours(minutes: Minutes): Result {
    return this.setBudget(minutes);
  }

  /** Moves the chosen tasks to Overflow, then completes the pending change. */
  bump(ids: ReadonlySet<string>): boolean {
    const pending = this.pending();
    if (!pending) {
      return false;
    }
    const chosen = this.bumpable().filter((task) => ids.has(task.id));
    const freed = chosen.reduce((total, task) => total + task.effort, 0);
    if (freed < this.shortBy()) {
      return false;
    }
    this.moveToOverflow(new Set(chosen.map((task) => task.id)));
    this.apply(pending);
    return true;
  }

  shorten(effort: Effort): boolean {
    const pending = this.pending();
    if (!pending || pending.kind === 'trim' || !this.fittingEfforts().includes(effort)) {
      return false;
    }
    this.apply(
      pending.kind === 'resize'
        ? { ...pending, effort }
        : { ...pending, task: { ...pending.task, effort } },
    );
    return true;
  }

  sendPendingToOverflow(): void {
    const pending = this.pending();
    if (pending?.kind === 'add') {
      this.stateSignal.update((state) => ({
        ...state,
        overflow: [pending.task, ...state.overflow],
      }));
    } else if (pending?.kind === 'resize') {
      this.updateTask(pending.task.id, { effort: pending.effort });
      this.moveToOverflow(new Set([pending.task.id]));
    }
    this.cancelPending();
  }

  cancelPending(): void {
    this.pendingSignal.set(null);
  }

  dismissNotice(): void {
    this.noticeSignal.set(null);
  }

  rollover(now: Date): boolean {
    if (!needsRollover(this.state(), now)) {
      return false;
    }
    this.pendingSignal.set(null);
    this.stateSignal.update((state) => rollOver(state, now));
    return true;
  }

  resetToday(): void {
    this.pendingSignal.set(null);
    this.stateSignal.update((state) => ({ ...state, today: [] }));
  }

  eraseAll(): void {
    this.pendingSignal.set(null);
    this.stateSignal.set(emptyState(localDateKey(new Date())));
  }

  exportJson(now: Date = new Date()): string {
    return JSON.stringify({ ...this.state(), exportedAt: now.toISOString() }, null, 2);
  }

  private attempt(pending: Pending): Result {
    const shortBy = shortfall(this.state(), pending);
    if (shortBy > 0) {
      this.pendingSignal.set(pending);
      return { ok: false, reason: 'over', pending, shortBy };
    }
    this.apply(pending);
    return OK;
  }

  private apply(pending: Pending): void {
    switch (pending.kind) {
      case 'add':
        this.stateSignal.update((state) => ({ ...state, today: [...state.today, pending.task] }));
        break;
      case 'pull':
        this.stateSignal.update((state) => ({
          ...state,
          today: [...state.today, { ...pending.task, done: false, carriedOver: false }],
          overflow: state.overflow.filter((task) => task.id !== pending.task.id),
        }));
        break;
      case 'resize':
        this.updateTask(pending.task.id, { effort: pending.effort });
        break;
      case 'trim':
        this.stateSignal.update((state) => ({
          ...state,
          budget: pending.budget,
          needsHoursConfirm: false,
        }));
        break;
    }
    this.cancelPending();
  }

  private find(id: string): Task | undefined {
    return [...this.today(), ...this.overflow()].find((task) => task.id === id);
  }

  private updateTask(id: string, changes: Partial<Task>): void {
    const change = (task: Task): Task => (task.id === id ? { ...task, ...changes } : task);
    this.stateSignal.update((state) => ({
      ...state,
      today: state.today.map(change),
      overflow: state.overflow.map(change),
    }));
  }

  private moveToOverflow(ids: ReadonlySet<string>): void {
    this.stateSignal.update((state) => ({
      ...state,
      today: state.today.filter((task) => !ids.has(task.id)),
      overflow: [...state.today.filter((task) => ids.has(task.id)), ...state.overflow],
    }));
  }
}
