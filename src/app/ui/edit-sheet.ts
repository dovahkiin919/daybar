import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { form, FormField, maxLength } from '@angular/forms/signals';
import { formatMinutes } from '../core/capacity';
import { Effort, EFFORTS, ListId, Task, TITLE_MAX_LENGTH } from '../core/day.model';
import { DayStore } from '../core/day.store';
import { syncDialog, UiService } from '../core/ui.service';

@Component({
  selector: 'app-edit-sheet',
  imports: [FormField],
  template: `
    <dialog #dialog aria-labelledby="edit-title" (close)="closed()">
      @if (task(); as task) {
        <div class="stack">
          <h2 id="edit-title">Edit task</h2>
          @if (task.done) {
            <p>{{ task.title }}</p>
            <p>Spent tasks are locked. Undo "done" to change it.</p>
          } @else {
            <input type="text" aria-label="Task title" [formField]="editForm.title" />
            <div class="effort-row" role="group" aria-label="Effort">
              @for (option of efforts; track option) {
                <button
                  type="button"
                  [attr.aria-pressed]="effort() === option"
                  (click)="effort.set(option)"
                >
                  {{ format(option) }}
                </button>
              }
            </div>
            <p class="warning" aria-live="polite">{{ error() }}</p>
            <button type="button" class="primary" (click)="save(task)">Save changes</button>
            <button type="button" (click)="move(task)">
              {{ list() === 'today' ? 'Move to Overflow' : 'Move to today' }}
            </button>
            <button type="button" (click)="remove(task)">Delete task</button>
          }
          <button type="button" (click)="close()">Close</button>
        </div>
      }
    </dialog>
  `,
})
export class EditSheet {
  private readonly store = inject(DayStore);
  private readonly ui = inject(UiService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly efforts = EFFORTS;
  protected readonly format = formatMinutes;
  protected readonly effort = signal<Effort>(15);
  protected readonly error = signal('');
  private readonly model = signal({ title: '' });
  protected readonly editForm = form(this.model, (path) => {
    maxLength(path.title, TITLE_MAX_LENGTH);
  });

  protected readonly task = computed(() =>
    [...this.store.today(), ...this.store.overflow()].find(
      (item) => item.id === this.ui.editingId(),
    ),
  );
  protected readonly list = computed<ListId>(() =>
    this.store.today().some((item) => item.id === this.ui.editingId()) ? 'today' : 'overflow',
  );

  constructor() {
    syncDialog(this.dialog, () => this.task() !== undefined);
    effect(() => {
      this.ui.editingId();
      untracked(() => {
        const task = this.task();
        this.model.set({ title: task?.title ?? '' });
        this.effort.set(task?.effort ?? 15);
        this.error.set('');
      });
    });
  }

  protected save(task: Task): void {
    const renamed = this.store.rename(task.id, this.model().title);
    if (!renamed.ok) {
      this.error.set('Give the task a title.');
      return;
    }
    if (this.effort() !== task.effort) {
      // An "over" result opens the Swap Sheet on its own.
      this.store.resize(task.id, this.effort());
    }
    this.close();
  }

  protected move(task: Task): void {
    const fromToday = this.list() === 'today';
    this.close();
    const result = fromToday ? this.store.toOverflow(task.id) : this.store.toToday(task.id);
    if (result.ok) {
      this.ui.say(fromToday ? 'Moved to Overflow.' : 'Moved to today.');
    } else if (result.reason === 'no-budget') {
      this.ui.say("Pick today's hours first.");
    }
  }

  protected remove(task: Task): void {
    this.store.remove(this.list(), task.id);
    this.close();
  }

  protected close(): void {
    this.ui.editingId.set(null);
  }

  protected closed(): void {
    if (!this.dialog()?.nativeElement.open) {
      this.close();
    }
  }
}
