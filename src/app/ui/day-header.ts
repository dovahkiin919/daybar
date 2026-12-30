import { Toolbar, ToolbarWidget } from '@angular/aria/toolbar';
import { Component, inject } from '@angular/core';
import { formatMinutes } from '../core/capacity';
import { BUDGET_PRESETS, Minutes } from '../core/day.model';
import { DayStore } from '../core/day.store';
import { UiService } from '../core/ui.service';

@Component({
  selector: 'app-day-header',
  imports: [Toolbar, ToolbarWidget],
  template: `
    <header>
      <div class="top">
        <h1>
          @if (store.budget() === null) {
            <strong>Day Bar</strong>
            <span>Pick today's hours</span>
          } @else {
            <strong>{{ store.isFull() ? 'Day is full' : format(store.remaining()) + ' free' }}</strong>
            <span>
              {{ format(store.used()) }} of {{ format(store.budget() ?? 0) }} ·
              {{ format(store.spent()) }} spent
            </span>
          }
        </h1>
        <button type="button" class="plain overflow" (click)="ui.overflowOpen.set(true)">
          Overflow <i>{{ store.overflow().length }}</i>
        </button>
        <button type="button" class="plain" aria-label="Menu" (click)="ui.menuOpen.set(true)">
          •••
        </button>
      </div>

      @if (store.notice(); as notice) {
        <p class="banner" role="alert">
          {{ notice }}
          <button type="button" (click)="store.dismissNotice()">OK</button>
        </p>
      }
      @if (store.needsHoursConfirm()) {
        <p class="banner" role="status">
          New day. How many real hours today?
          <button type="button" (click)="choose(store.budget() ?? 0)">
            Keep {{ format(store.budget() ?? 0) }}
          </button>
        </p>
      }

      <div ngToolbar class="effort-row" aria-label="Today's available hours">
        @for (preset of presets; track preset) {
          <button
            ngToolbarWidget
            type="button"
            [disabled]="preset < store.spent()"
            [attr.aria-pressed]="store.budget() === preset"
            [attr.title]="preset < store.spent() ? format(store.spent()) + ' already spent' : null"
            (click)="choose(preset)"
            (keydown.enter)="$event.preventDefault(); choose(preset)"
          >
            {{ format(preset) }}
          </button>
        }
      </div>
    </header>
  `,
  styles: `
    header {
      display: grid;
      gap: 8px;
      padding: 12px 16px 8px;
    }
    .top {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    h1 {
      flex: 1;
      min-width: 0;
      font-size: 1rem;
    }
    h1 strong {
      display: block;
      font-size: 1.6rem;
      line-height: 1.1;
      white-space: nowrap;
    }
    h1 span {
      color: var(--muted);
      font-size: 0.8rem;
      font-weight: 400;
    }
    .plain {
      flex: none;
      padding: 0 10px;
      border: 0;
      background: transparent;
      font-weight: 600;
      white-space: nowrap;
    }
    i {
      display: inline-block;
      min-width: 22px;
      margin-left: 4px;
      padding: 2px 6px;
      border-radius: 99px;
      background: var(--block);
      font-size: 0.8rem;
      font-style: normal;
    }
    .banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border: 1px solid var(--accent);
      border-radius: var(--radius);
      background: var(--surface);
    }
    @media (min-width: 820px) {
      .overflow {
        display: none;
      }
    }
  `,
})
export class DayHeader {
  protected readonly store = inject(DayStore);
  protected readonly ui = inject(UiService);
  protected readonly presets = BUDGET_PRESETS;
  protected readonly format = formatMinutes;

  protected choose(minutes: Minutes): void {
    const result = this.store.setBudget(minutes);
    if (!result.ok && result.reason === 'below-spent') {
      this.ui.say(`${formatMinutes(this.store.spent())} is already spent.`);
    }
  }
}
