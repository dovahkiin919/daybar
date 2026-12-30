import { Component, DOCUMENT, ElementRef, inject, signal, viewChild } from '@angular/core';
import { DayStore } from '../core/day.store';
import { localDateKey } from '../core/rollover';
import { syncDialog, UiService } from '../core/ui.service';

@Component({
  selector: 'app-menu-sheet',
  template: `
    <dialog #dialog aria-labelledby="menu-title" (close)="closed()">
      <div class="stack">
        @switch (confirming()) {
          @case ('reset') {
            <h2 id="menu-title">Reset today?</h2>
            <p>Clears every block, including spent. Overflow stays.</p>
            <button type="button" class="primary" (click)="reset()">Reset today</button>
            <button type="button" (click)="confirming.set(null)">Cancel</button>
          }
          @case ('erase') {
            <h2 id="menu-title">Erase all?</h2>
            <p>Deletes your tasks and hours on this device. Export first to keep a copy.</p>
            <button type="button" (click)="exportJson()">Export JSON</button>
            <button type="button" class="primary" (click)="erase()">Erase all</button>
            <button type="button" (click)="confirming.set(null)">Cancel</button>
          }
          @default {
            <h2 id="menu-title">Menu</h2>
            <button type="button" (click)="exportJson()">Export JSON</button>
            <button type="button" (click)="confirming.set('reset')">Reset today</button>
            <button type="button" (click)="confirming.set('erase')">Erase all</button>
            <button type="button" class="primary" (click)="close()">Close</button>
          }
        }
      </div>
    </dialog>
  `,
})
export class MenuSheet {
  private readonly store = inject(DayStore);
  private readonly ui = inject(UiService);
  private readonly document = inject(DOCUMENT);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly confirming = signal<'reset' | 'erase' | null>(null);

  constructor() {
    syncDialog(this.dialog, () => this.ui.menuOpen());
  }

  protected exportJson(): void {
    const blob = new Blob([this.store.exportJson()], { type: 'application/json' });
    const link = this.document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `daybar-${localDateKey(new Date())}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  protected reset(): void {
    this.store.resetToday();
    this.close();
  }

  protected erase(): void {
    this.store.eraseAll();
    this.ui.clearDraft();
    this.close();
  }

  protected close(): void {
    this.confirming.set(null);
    this.ui.menuOpen.set(false);
  }

  protected closed(): void {
    if (!this.dialog()?.nativeElement.open) {
      this.close();
    }
  }
}
