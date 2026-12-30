import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { formatMinutes } from '../core/capacity';
import { Task } from '../core/day.model';
import { DayStore } from '../core/day.store';
import { syncDialog, UiService } from '../core/ui.service';

@Component({
  selector: 'app-overflow-drawer',
  imports: [NgTemplateOutlet],
  template: `
    <ng-template #list>
      <ul>
        @for (task of store.overflow(); track task.id) {
          <li>
            <button type="button" class="body" (click)="ui.editingId.set(task.id)">
              {{ task.title }}
              <small>{{ format(task.effort) }}{{ task.carriedOver ? ', carried over' : '' }}</small>
            </button>
            <button type="button" class="primary" (click)="pull(task)">← Today</button>
          </li>
        } @empty {
          <li>Nothing waiting.</li>
        }
      </ul>
    </ng-template>

    <aside aria-label="Overflow">
      <h2>Overflow / Tomorrow</h2>
      <ng-container *ngTemplateOutlet="list" />
    </aside>

    <dialog #dialog aria-labelledby="overflow-title" (close)="closed()">
      <div class="stack">
        <h2 id="overflow-title">Overflow / Tomorrow</h2>
        @if (ui.overflowOpen()) {
          <ng-container *ngTemplateOutlet="list" />
        }
        <button type="button" (click)="ui.overflowOpen.set(false)">Close</button>
      </div>
    </dialog>
  `,
  styles: `
    aside {
      display: none;
      padding: 12px 16px;
    }
    h2 {
      margin-bottom: 8px;
      font-size: 1.15rem;
    }
    ul {
      display: grid;
      gap: 8px;
      list-style: none;
    }
    li {
      display: flex;
      gap: 6px;
      min-width: 0;
    }
    .body {
      flex: 1;
      min-width: 0;
      padding: 6px 12px;
      text-align: left;
      overflow-wrap: anywhere;
    }
    small {
      display: block;
      color: var(--muted);
    }
    @media (min-width: 820px) {
      aside {
        display: block;
      }
    }
  `,
})
export class OverflowDrawer {
  protected readonly store = inject(DayStore);
  protected readonly ui = inject(UiService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly format = formatMinutes;

  constructor() {
    syncDialog(this.dialog, () => this.ui.overflowOpen());
  }

  protected pull(task: Task): void {
    const result = this.store.toToday(task.id);
    if (result.ok) {
      this.ui.say('Moved to today.');
    } else if (result.reason === 'no-budget') {
      this.ui.say("Pick today's hours first.");
    }
  }

  protected closed(): void {
    if (!this.dialog()?.nativeElement.open) {
      this.ui.overflowOpen.set(false);
    }
  }
}
