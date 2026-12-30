import { Component, computed, ElementRef, inject, linkedSignal, viewChild } from '@angular/core';
import { formatMinutes, totalMinutes } from '../core/capacity';
import { Effort } from '../core/day.model';
import { DayStore } from '../core/day.store';
import { syncDialog, UiService } from '../core/ui.service';

@Component({
  selector: 'app-swap-sheet',
  template: `
    <dialog #dialog aria-labelledby="swap-title" (close)="closed()">
      @if (store.pending(); as pending) {
        <div class="stack">
          <h2 id="swap-title">{{ heading() }}</h2>

          @if (canFree()) {
            <h3>Bump tasks to Overflow</h3>
            @for (task of store.bumpable(); track task.id) {
              <button
                type="button"
                class="pick"
                [attr.aria-pressed]="selected().has(task.id)"
                (click)="toggle(task.id)"
              >
                <span>{{ task.title }}</span>
                <strong>{{ format(task.effort) }}</strong>
              </button>
            }
            <p class="warning" aria-live="polite">
              {{ missing() > 0 ? 'Free ' + format(missing()) + ' more.' : 'That makes room.' }}
            </p>
            <button type="button" class="primary" [disabled]="missing() > 0" (click)="bump()">
              Bump and confirm
            </button>
          } @else {
            <p>Bumping open tasks cannot free enough time.</p>
          }

          @if (pending.kind !== 'trim') {
            <h3>Or shorten it</h3>
            <div class="effort-row">
              @for (effort of store.fittingEfforts(); track effort) {
                <button type="button" (click)="shorten(effort)">{{ format(effort) }}</button>
              }
            </div>
            @if (store.fittingEfforts().length === 0) {
              <p>No shorter time fits.</p>
            }
            @if (pending.kind !== 'pull') {
              <button type="button" (click)="overflow()">
                Send "{{ pending.task.title }}" to Overflow
              </button>
            }
          }
          <button type="button" (click)="store.cancelPending()">
            {{
              pending.kind === 'trim'
                ? 'Keep ' + format(store.budget() ?? 0)
                : pending.kind === 'pull'
                  ? 'Keep it in Overflow'
                  : 'Cancel'
            }}
          </button>
        </div>
      }
    </dialog>
  `,
  styles: `
    h2 {
      font-size: 1.15rem;
      overflow-wrap: anywhere;
    }
    h3 {
      margin-top: 6px;
      font-size: 0.95rem;
    }
    .pick {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      width: 100%;
      padding: 8px 14px;
      text-align: left;
      overflow-wrap: anywhere;
    }
  `,
})
export class SwapSheet {
  protected readonly store = inject(DayStore);
  private readonly ui = inject(UiService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly format = formatMinutes;

  /** Clears itself whenever a different change is pending. */
  protected readonly selected = linkedSignal({
    source: this.store.pending,
    computation: (): ReadonlySet<string> => new Set<string>(),
  });

  protected readonly canFree = computed(
    () => totalMinutes(this.store.bumpable()) >= this.store.shortBy(),
  );

  protected readonly missing = computed(() => {
    const chosen = this.store.bumpable().filter((task) => this.selected().has(task.id));
    return Math.max(0, this.store.shortBy() - totalMinutes(chosen));
  });

  protected readonly heading = computed(() => {
    const pending = this.store.pending();
    if (!pending) {
      return '';
    }
    const short = formatMinutes(this.store.shortBy());
    if (pending.kind === 'trim') {
      return `Trim ${short} to fit ${formatMinutes(pending.budget)}`;
    }
    const effort = pending.kind === 'resize' ? pending.effort : pending.task.effort;
    return `${short} over: "${pending.task.title}" needs ${formatMinutes(effort)}`;
  });

  constructor() {
    syncDialog(this.dialog, () => this.store.pending() !== null);
  }

  protected toggle(id: string): void {
    this.selected.update((current) => {
      const next = new Set(current);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }

  protected bump(): void {
    const kind = this.store.pending()?.kind;
    if (this.store.bump(this.selected())) {
      this.finish(kind, 'Done. Bumped tasks are in Overflow.');
    }
  }

  protected shorten(effort: Effort): void {
    const kind = this.store.pending()?.kind;
    if (this.store.shorten(effort)) {
      this.finish(kind, 'Shortened to fit.');
    }
  }

  protected overflow(): void {
    const kind = this.store.pending()?.kind;
    this.store.sendPendingToOverflow();
    this.finish(kind, 'Saved in Overflow.');
  }

  protected closed(): void {
    if (!this.dialog()?.nativeElement.open) {
      this.store.cancelPending();
    }
  }

  private finish(kind: string | undefined, message: string): void {
    if (kind === 'add') {
      this.ui.clearDraft();
    }
    this.ui.say(message);
  }
}
