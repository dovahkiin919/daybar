import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { formatMinutes } from '../core/capacity';
import { Task } from '../core/day.model';
import { DayStore } from '../core/day.store';
import { TaskBlock } from './task-block';

@Component({
  selector: 'app-day-bar',
  imports: [TaskBlock],
  template: `
    <section
      class="bar"
      aria-label="Day Bar"
      [class.full]="store.isFull()"
      [class.rejected]="store.pending()"
    >
      @for (task of store.today(); track task.id) {
        <app-task-block [task]="task" [style.height.px]="blockHeight(task)" />
      }
      @if (store.budget() === null) {
        <div class="free">
          <p><strong>How many real hours do you have today?</strong><br />Tap one above.</p>
        </div>
      } @else if (store.remaining() > 0) {
        <div class="free ruled" [style.background-size]="'100% ' + hourHeight() + 'px'">
          <span>{{ format(store.remaining()) }} free</span>
        </div>
      } @else {
        <p class="stamp">Full. Finish or swap.</p>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
      min-height: 0;
      overflow-y: auto;
      padding: 4px 16px 8px;
    }
    .bar {
      display: flex;
      flex-direction: column;
      min-height: 100%;
      padding: 4px;
      border: 2px solid var(--ink);
      border-radius: 6px 6px 20px 20px;
      background: var(--surface);
    }
    .bar.full {
      border: 3px solid var(--accent);
    }
    .bar.rejected {
      border-color: var(--danger);
      animation: shake 0.4s;
    }
    @keyframes shake {
      20%,
      60% {
        transform: translateX(-9px);
      }
      40%,
      80% {
        transform: translateX(9px);
      }
    }
    app-task-block {
      flex: none;
      margin-bottom: 3px;
    }
    .free {
      display: flex;
      flex: 1 0 auto;
      align-items: center;
      justify-content: center;
      min-height: 48px;
      padding: 8px;
      border: 2px dashed var(--line);
      border-radius: 8px 8px 14px 14px;
      color: var(--muted);
      text-align: center;
    }
    .ruled {
      background-image: linear-gradient(var(--line) 1px, transparent 1px);
    }
    .free span {
      padding: 2px 10px;
      border-radius: 8px;
      background: var(--surface);
    }
    .stamp {
      margin-top: auto;
      padding: 6px;
      color: var(--accent);
      font-weight: 700;
      text-align: center;
    }
  `,
})
export class DayBar {
  protected readonly store = inject(DayStore);
  protected readonly format = formatMinutes;
  private readonly available = signal(400);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const measure = (): void => this.available.set(Math.max(260, host.clientHeight - 20));
      const observer = new ResizeObserver(measure);
      observer.observe(host);
      measure();
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected blockHeight(task: Task): number {
    const budget = this.store.budget() ?? task.effort;
    return Math.max(48, Math.round((task.effort / budget) * this.available()) - 3);
  }

  protected hourHeight(): number {
    return Math.max(8, (60 / (this.store.budget() ?? 60)) * this.available());
  }
}
