import { Toolbar, ToolbarWidget } from '@angular/aria/toolbar';
import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { form, FormField, maxLength } from '@angular/forms/signals';
import { formatMinutes } from '../core/capacity';
import { Effort, EFFORTS, TITLE_MAX_LENGTH } from '../core/day.model';
import { DayStore } from '../core/day.store';
import { UiService } from '../core/ui.service';

@Component({
  selector: 'app-quick-add',
  imports: [FormField, Toolbar, ToolbarWidget],
  template: `
    <div class="dock">
      <input
        #titleInput
        type="text"
        placeholder="What needs doing?"
        aria-label="Task title"
        autocomplete="off"
        enterkeyhint="done"
        [formField]="draftForm.title"
        (keydown.enter)="hint.set('Now tap a time to add it.')"
      />
      <div ngToolbar class="effort-row" aria-label="Add with this effort">
        @for (effort of efforts; track effort) {
          <button
            ngToolbarWidget
            type="button"
            [attr.aria-label]="'Add ' + format(effort) + ' task'"
            (click)="add(effort)"
            (keydown.enter)="$event.preventDefault(); add(effort)"
          >
            {{ format(effort) }}
          </button>
        }
      </div>
      <p class="hint" aria-live="polite">{{ hint() }}</p>
    </div>
  `,
  styles: `
    .dock {
      display: grid;
      gap: 8px;
      padding: 8px 16px calc(10px + env(safe-area-inset-bottom));
      border-top: 1px solid var(--line);
      background: var(--surface);
    }
    button {
      font-weight: 700;
    }
    .hint {
      color: var(--muted);
      font-size: 0.8rem;
    }
  `,
})
export class QuickAdd {
  private readonly store = inject(DayStore);
  private readonly ui = inject(UiService);
  private readonly titleInput = viewChild.required<ElementRef<HTMLInputElement>>('titleInput');

  protected readonly efforts = EFFORTS;
  protected readonly format = formatMinutes;
  protected readonly hint = signal('Type a task, then tap its time to add it.');
  protected readonly draftForm = form(this.ui.draft, (path) => {
    maxLength(path.title, TITLE_MAX_LENGTH);
  });

  protected add(effort: Effort): void {
    const result = this.store.add(this.ui.draft().title, effort);
    if (result.ok) {
      this.ui.clearDraft();
      this.hint.set(`Added ${formatMinutes(effort)}.`);
    } else if (result.reason === 'empty-title') {
      this.hint.set('Name the task first, then tap its time.');
      this.titleInput().nativeElement.focus();
    } else if (result.reason === 'no-budget') {
      this.ui.say("Pick today's hours first.");
    } else {
      this.titleInput().nativeElement.blur();
    }
  }
}
