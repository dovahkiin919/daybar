import { DOCUMENT, inject, Injectable } from '@angular/core';
import { usedMinutes } from './capacity';
import { DayState, EFFORTS, SCHEMA_VERSION, Task, TITLE_MAX_LENGTH } from './day.model';

export const STORAGE_KEY = 'daybar:state';
export const BACKUP_PREFIX = 'daybar:backup:';

export interface LoadResult {
  state: DayState | null;
  available: boolean;
  notice: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTask(value: unknown): value is Task {
  if (!isRecord(value)) {
    return false;
  }
  const { id, title, effort, done, carriedOver } = value;
  return (
    typeof id === 'string' &&
    typeof title === 'string' &&
    title.length > 0 &&
    title.length <= TITLE_MAX_LENGTH &&
    EFFORTS.some((allowed) => allowed === effort) &&
    typeof done === 'boolean' &&
    typeof carriedOver === 'boolean'
  );
}

function isDayState(value: unknown): value is DayState {
  if (!isRecord(value)) {
    return false;
  }
  const { schemaVersion, date, budget, needsHoursConfirm, today, overflow } = value;
  const shapeOk =
    schemaVersion === SCHEMA_VERSION &&
    typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    (budget === null || (typeof budget === 'number' && budget > 0)) &&
    typeof needsHoursConfirm === 'boolean' &&
    Array.isArray(today) &&
    today.every(isTask) &&
    Array.isArray(overflow) &&
    overflow.every((task) => isTask(task) && !task.done);
  if (!shapeOk) {
    return false;
  }
  const state = value as unknown as DayState;
  return state.budget === null ? state.today.length === 0 : usedMinutes(state) <= state.budget;
}

/** Returns null for unreadable data and for schema versions this app does not know. */
export function parseState(raw: string): DayState | null {
  try {
    const value: unknown = JSON.parse(raw);
    return isDayState(value) ? value : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class PersistenceService {
  private readonly window = inject(DOCUMENT).defaultView;

  load(): LoadResult {
    try {
      const storage = this.storage();
      const raw = storage.getItem(STORAGE_KEY);
      if (raw === null) {
        return { state: null, available: true, notice: null };
      }
      const state = parseState(raw);
      if (state !== null) {
        return { state, available: true, notice: null };
      }
      storage.setItem(`${BACKUP_PREFIX}${Date.now()}`, raw);
      return {
        state: null,
        available: true,
        notice: 'Saved data could not be read. A backup was kept and you are starting fresh.',
      };
    } catch {
      return {
        state: null,
        available: false,
        notice: 'Storage is unavailable. Nothing will be saved.',
      };
    }
  }

  save(state: DayState): boolean {
    try {
      this.storage().setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  /** Calls back when another tab saves. Returns a cleanup function. */
  onExternalChange(callback: (state: DayState) => void): () => void {
    const listener = (event: StorageEvent): void => {
      if (event.key !== STORAGE_KEY || event.newValue === null) {
        return;
      }
      const state = parseState(event.newValue);
      if (state !== null) {
        callback(state);
      }
    };
    this.window?.addEventListener('storage', listener);
    return () => this.window?.removeEventListener('storage', listener);
  }

  private storage(): Storage {
    const storage = this.window?.localStorage;
    if (!storage) {
      throw new Error('localStorage is not available');
    }
    return storage;
  }
}
