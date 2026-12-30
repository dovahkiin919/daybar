import { Component, computed, DestroyRef, DOCUMENT, inject } from '@angular/core';
import { formatMinutes } from './core/capacity';
import { DayStore } from './core/day.store';
import { UiService } from './core/ui.service';
import { DayBar } from './ui/day-bar';
import { DayHeader } from './ui/day-header';
import { EditSheet } from './ui/edit-sheet';
import { MenuSheet } from './ui/menu-sheet';
import { OverflowDrawer } from './ui/overflow-drawer';
import { QuickAdd } from './ui/quick-add';
import { SwapSheet } from './ui/swap-sheet';

@Component({
  selector: 'app-root',
  imports: [DayBar, DayHeader, EditSheet, MenuSheet, OverflowDrawer, QuickAdd, SwapSheet],
  template: `
    <div class="shell">
      <app-day-header />
      <app-day-bar />
      <app-quick-add />
      <app-overflow-drawer />
    </div>
    <app-swap-sheet />
    <app-edit-sheet />
    <app-menu-sheet />
    <p class="visually-hidden" aria-live="polite">{{ announcement() }}</p>
    <p class="toast" role="status" [class.on]="ui.toast()">{{ ui.toast() }}</p>
  `,
  styles: `
    .shell {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr) auto;
      height: 100%;
      max-width: 980px;
      margin: 0 auto;
    }
    .toast {
      position: fixed;
      top: 8px;
      left: 16px;
      right: 16px;
      max-width: 480px;
      margin: auto;
      padding: 10px 14px;
      border-radius: var(--radius);
      background: var(--ink);
      color: var(--bg);
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.2s;
    }
    .toast.on {
      opacity: 1;
    }
    @media (min-width: 820px) {
      .shell {
        grid-template-columns: minmax(0, 1fr) 340px;
        column-gap: 8px;
      }
      app-day-header,
      app-day-bar,
      app-quick-add {
        grid-column: 1;
      }
      app-overflow-drawer {
        grid-column: 2;
        grid-row: 1 / 4;
        overflow-y: auto;
      }
    }
  `,
})
export class App {
  private readonly store = inject(DayStore);
  protected readonly ui = inject(UiService);

  protected readonly announcement = computed(() =>
    this.store.budget() === null ? '' : `${formatMinutes(this.store.remaining())} free`,
  );

  constructor() {
    const document = inject(DOCUMENT);
    const check = (): void => {
      if (!document.hidden && this.store.rollover(new Date())) {
        this.ui.closeAll();
      }
    };
    const timer = setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    });
  }
}
