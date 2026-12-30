# Finite-Capacity Day Bar: PRD (Phase 1)

**Promise:** You can't plan more hours than you have.
**Platform:** Mobile-first web app. No account, data stays in the browser.

## 0. Core model

- **Budget:** today's available time. Presets: 2h, 4h, 6h, 8h, 10h.
- **Used:** all Today tasks, open **and** done.
- **Remaining:** Budget − Used. It is never negative.
- **Overflow:** one unlimited holding list, shown as "Overflow / Tomorrow".
- **Effort chips:** 15m, 30m, 1h, 2h, 3h.

## 1. Core user flows

### 1.1 First open

1. One question: "How many real hours do you have today?"
2. Tap a preset. An empty Day Bar appears.
3. Quick-add is ready in the thumb zone. No tutorial.

### 1.2 Add a task

1. Type a title.
2. Tap an effort chip. That tap adds the task.
3. If it fits, the block seats in the bar and Remaining updates.

### 1.3 Hit the cap (Swap Sheet)

The bar shakes and the sheet shows how much time is short. Nothing changes until you confirm.

- **Bump:** select one or more open tasks to send to Overflow. Confirm unlocks once enough time is freed.
- **Shorten:** pick a smaller chip. Only chips that fit are enabled.
- **Overflow:** send the new task there.
- **Cancel:** return to quick-add with the title kept.

### 1.4 Mark done

- The block stays in place, muted and labeled "Spent".
- Remaining does **not** change.
- Tap again to undo a mistake.

### 1.5 Move between lists

- One tap moves an open task Today → Overflow.
- One tap moves it Overflow → Today. If it doesn't fit, the Swap Sheet opens.

### 1.6 New day

Triggered when the local date advances (on load, on returning to the tab, or at midnight while open).

1. Done tasks are cleared.
2. Unfinished tasks move to the top of Overflow, tagged "Carried over".
3. You confirm today's hours, with yesterday's preselected.
4. Nothing returns to Today automatically.

## 2. Non-goals

- No accounts, backend, or cross-device sync
- No time-of-day calendar grid
- No nested subtasks
- No recurring tasks, reminders, or notifications
- No tags, priorities, or projects
- No history or analytics
- No JSON import in the MVP
- No installable or offline PWA in the MVP

## 3. Capacity and edge-case rules

### Lowering today's hours

- **New budget ≥ Used:** applies immediately.
- **Spent ≤ new budget < Used:** a Trim Sheet asks you to move open tasks to Overflow until it fits. Cancel keeps the old budget.
- **New budget < Spent:** that preset is disabled ("3h already spent").

Raising the budget is always allowed. Nothing moves in from Overflow by itself.

### Editing a task

- Shortening is always allowed.
- Lengthening past Remaining opens the Swap Sheet (bump others, pick a fitting chip, or move this task to Overflow).
- Done tasks can't be resized, moved, or deleted. Undo "done" first.
- Deleting an open task frees its time.

### Other rules

- A task longer than the whole budget can only be shortened or sent to Overflow.
- Titles are required, up to 80 characters.
- A clock or time zone change to an earlier date does not trigger rollover.

### Bar sizing

Strict proportion and a 48px minimum conflict: on an 8h day, a true-to-scale 15m block would be only a few pixels tall.

- Every block is at least 48px.
- Longer blocks are visibly taller, in proportion where space allows.
- If many small tasks don't fit on screen, the bar scrolls.
- The Remaining readout stays visible and is the exact figure.

### Export and reset

- **Export:** downloads dated JSON with schema version, budget, Today, and Overflow.
- **Reset today:** clears Today, including Spent. Overflow stays. Requires confirmation.
- **Erase all:** returns to first open. Requires a second confirmation and offers export first.

### Storage safety

- Unreadable saved data is backed up, not silently overwritten.
- If storage is unavailable, the app still works and warns that nothing will be saved.
- Two open tabs stay in sync.

## 4. MVP acceptance criteria

1. First open to first task takes one preset tap, typing, and one chip tap.
2. No add, move, edit, or budget change can make Used exceed Budget.
3. Marking done or undone never changes Remaining.
4. Every rejected action shows the shake and a sheet with a valid way out.
5. Cancelling any sheet leaves data unchanged.
6. All interactive targets are at least 48×48px.
7. Every action works by tap and keyboard, with no drag required.
8. Screen readers announce Remaining changes and rejections. Color is never the only signal.
9. Reduced-motion users get a static highlight instead of a shake.
10. A reload restores the same state.
11. Rollover runs exactly once per new day.
12. Usable at 360px width in light and dark mode.
13. Vitest covers capacity math, cap enforcement, and rollover.
