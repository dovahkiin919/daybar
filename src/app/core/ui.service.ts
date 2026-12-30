import { effect, ElementRef, Injectable, Signal, signal } from '@angular/core';

/** Keeps a native modal dialog in step with a signal. Call from a constructor. */
export function syncDialog(
  dialog: Signal<ElementRef<HTMLDialogElement> | undefined>,
  open: () => boolean,
): void {
  effect(() => {
    const element = dialog()?.nativeElement;
    const shouldOpen = open();
    if (!element) {
      return;
    }
    if (shouldOpen && !element.open) {
      element.showModal();
    } else if (!shouldOpen && element.open) {
      element.close();
    }
  });
}

/** Screen state that is never saved. */
@Injectable({ providedIn: 'root' })
export class UiService {
  readonly draft = signal({ title: '' });
  readonly editingId = signal<string | null>(null);
  readonly menuOpen = signal(false);
  readonly overflowOpen = signal(false);
  readonly toast = signal('');

  private timer: ReturnType<typeof setTimeout> | undefined;

  say(message: string): void {
    clearTimeout(this.timer);
    this.toast.set(message);
    this.timer = setTimeout(() => this.toast.set(''), 2600);
  }

  clearDraft(): void {
    this.draft.set({ title: '' });
  }

  closeAll(): void {
    this.editingId.set(null);
    this.menuOpen.set(false);
    this.overflowOpen.set(false);
  }
}
