# Day Bar: Architecture and Batch Plan (Phase 3)

## 1. Stack

Versions checked on npm, December 27, 2026.

- `@angular/*` **~22.3** (core is 22.3.4)
- `@angular/aria` and `@angular/cdk` **22.3.5**, pinned (Aria requires the matching CDK)
- TypeScript **~6.0** (required by the Angular build; do not use 7)
- Vitest through `@angular/build:unit-test`, with jsdom
- Node **^22.22.3 or ^24.15.0**, set in `package.json` `engines`

**CSS: plain custom properties, not Tailwind.** The prototype already works this way, the bar needs computed heights, there is no extra build step, and there are fewer files to paste.

**Drag and drop: left out.** The approved prototype uses one-tap moves. Reordering can be added later.

## 2. File tree

```text
daybar/
  package.json  angular.json  .gitignore  README.md
  tsconfig.json  tsconfig.app.json  tsconfig.spec.json
  src/
    index.html  styles.css  main.ts
    app/
      app.ts  app.config.ts
      core/
        day.model.ts      capacity.ts     rollover.ts
        persistence.service.ts            day.store.ts
        capacity.spec.ts  day.store.spec.ts  rollover.spec.ts
      ui/
        day-bar.ts        task-block.ts   day-header.ts
        quick-add.ts      swap-sheet.ts   edit-sheet.ts
        overflow-drawer.ts                menu-sheet.ts
```

Components keep their templates and styles inline. Build output: `dist/daybar/browser`.

## 3. Data models

```ts
type Minutes = number;
type Effort = 15 | 30 | 60 | 120 | 180;
type ListId = 'today' | 'overflow';

interface Task {
  id: string;
  title: string;        // 1–80 characters
  effort: Effort;
  done: boolean;        // only true in Today
  carriedOver: boolean;
}

interface DayState {
  schemaVersion: 1;
  date: string;         // local YYYY-MM-DD
  budget: Minutes | null;  // null = first open
  needsHoursConfirm: boolean;
  today: Task[];
  overflow: Task[];
}

type Pending =
  | { kind: 'add'; task: Task }
  | { kind: 'pull'; task: Task }
  | { kind: 'resize'; task: Task; effort: Effort }
  | { kind: 'trim'; budget: Minutes };

type Result = { ok: true } | { ok: false; pending: Pending; shortBy: Minutes };
```

## 4. Storage

- Key: `daybar:state`, holding `DayState` with `schemaVersion`.
- Load: parse, validate, then migrate by version.
- Bad or newer data: copy to `daybar:backup:<timestamp>`, start fresh, show a notice.
- Storage blocked: run in memory and warn.
- Other tabs: sync on the `storage` event.
- Export: the same shape plus `exportedAt`.

## 5. Signal store API (`DayStore`)

**Read (`signal` / `computed`)**

- `state`, `budget`, `today`, `overflow`
- `used`, `spent`, `remaining`, `isFull`
- `pending`, `shortBy`, `bumpable`, `fittingEfforts`
- `notice`, `storageAvailable`

**Commands**

- Add and edit: `add(title, effort)`, `rename(id, title)`, `resize(id, effort)`, `remove(list, id)`
- Move: `toggleDone(id)`, `toOverflow(id)`, `toToday(id)`
- Hours: `setBudget(minutes)`, `confirmHours(minutes)`
- Swap Sheet: `bump(ids)`, `shorten(effort)`, `sendPendingToOverflow()`, `cancelPending()`
- Data: `rollover(now)`, `resetToday()`, `eraseAll()`, `exportJson()`

Capacity rules live in pure functions in `capacity.ts`. One `effect` saves state.

## 6. UI notes

- **Moss** is the palette, light and dark, following the system setting.
- Signal Forms drive the task title fields.
- Angular Aria toolbar handles keyboard movement across hour and effort buttons.
- Sheets use native `<dialog>` for focus trapping and Escape.
- The Overflow drawer becomes a side column on wide screens.

## 7. Batch plan

**Batch 1: workspace (6 files)**

`package.json`, `angular.json`, `tsconfig.json`, `tsconfig.app.json`, `src/index.html`, `src/styles.css`

**Batch 2: core logic (5 files)**

`day.model.ts`, `capacity.ts`, `rollover.ts`, `persistence.service.ts`, `day.store.ts`

**Batch 3: shell and bar (5 files)**

`main.ts`, `app.config.ts`, `app.ts`, `day-bar.ts`, `task-block.ts`

**Batch 4: controls (6 files)**

`quick-add.ts`, `swap-sheet.ts`, `overflow-drawer.ts`, `day-header.ts`, `edit-sheet.ts`, `menu-sheet.ts`

**Batch 5: tests and docs (6 files)**

`capacity.spec.ts`, `day.store.spec.ts`, `rollover.spec.ts`, `tsconfig.spec.json`, `.gitignore`, `README.md`

**Changes from your outline**

- `tsconfig.spec.json` moves to Batch 5, keeping Batch 1 within 6 files.
- Edit and menu sheets are added to Batch 4.
- The app first builds after **Batch 4**, because `app.ts` imports those components.
