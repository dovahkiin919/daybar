import { Component, inject, input } from '@angular/core';
import { formatMinutes } from '../core/capacity';
import { Task } from '../core/day.model';
import { DayStore } from '../core/day.store';
import { UiService } from '../core/ui.service';

@Component({
  selector: 'app-task-block',
  host: { '[class.done]': 'task().done' },
  template: `
    <button
      type="button"
      class="check"
      [attr.aria-pressed]="task().done"
      [attr.aria-label]="(task().done ? 'Undo done: ' : 'Mark done: ') + task().title"
      (click)="toggle()"
    >
      {{ task().done ? '●' : '○' }}
    </button>
    <button
      type="button"
      class="body"
      [attr.aria-label]="'Edit ' + task().title + ', ' + format(task().effort)"
      (click)="ui.editingId.set(task().id)"
    >
      <span class="title">{{ task().title }}</span>
      <small>{{ format(task().effort) }}{{ task().done ? ' spent' : '' }}</small>
    </button>
    @if (!task().done) {
      <button
        type="button"
        class="move"
        [attr.aria-label]="'Move to Overflow: ' + task().title"
        (click)="move()"
      >
        →
      </button>
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: stretch;
      min-height: 48px;
      overflow: hidden;
      border-left: 6px solid var(--accent);
      border-radius: 8px;
      background: var(--block);
    }
    :host(.done) {
      border-left-color: var(--muted);
      background: repeating-linear-gradient(
        135deg,
        var(--spent) 0 7px,
        var(--surface) 7px 10px
      );
      color: var(--muted);
    }
    button,
    button[aria-pressed] {
      border: 0;
      background: none;
    }
    .check {
      flex: none;
      font-size: 1.4rem;
    }
    .body {
      display: flex;
      flex: 1;
      align-items: center;
      gap: 8px;
      min-width: 0;
      padding: 0 4px;
      text-align: left;
    }
    .title {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      font-weight: 600;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    :host(.done) .title {
      font-weight: 400;
      text-decoration: line-through;
    }
    small {
      flex: none;
      color: var(--muted);
    }
  `,
})
export class TaskBlock {
  readonly task = input.required<Task>();

  private readonly store = inject(DayStore);
  protected readonly ui = inject(UiService);
  protected readonly format = formatMinutes;

  protected toggle(): void {
    const wasDone = this.task().done;
    this.store.toggleDone(this.task().id);
    this.ui.say(wasDone ? 'Marked not done.' : 'Spent. The time stays used.');
  }

  protected move(): void {
    this.store.toOverflow(this.task().id);
    this.ui.say('Moved to Overflow.');
  }
}
