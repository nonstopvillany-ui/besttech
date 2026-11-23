# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Besttech Kft.'s internal construction scheduler ("Építési ütemező") for house-building projects: scheduling work phases per project, assigning workers, detecting double-booking conflicts, previewing the nightly e-mail to team leads, payroll, and subcontractor payments. All UI text, identifiers in data, and the README are in **Hungarian** — keep new UI strings in Hungarian.

Plain static HTML/CSS/vanilla JS. No build step, no package manager, no tests, no linter. Run locally by opening `index.html` in a browser. Deployed as a Render.com static site (`render.yaml`, publish dir `.`); every push to the repo redeploys.

## Source layout — important

- `index.html` is the **deployed, self-contained** app: CSS inlined in `<style>` and JS inlined in `<script>`.
- `forras/style.css` and `forras/app.js` are the **same code split out** for development. They must stay byte-identical to the inline blocks in `index.html`. After editing one side, sync the other. Quick check:
  ```bash
  awk '/^<script>$/{f=1;next}/^<\/script>/{f=0}f' index.html | diff - forras/app.js
  awk '/^<style>$/{f=1;next}/^<\/style>/{f=0}f' index.html | diff - forras/style.css
  ```
- `js/app.js` and `css/style.css` are **stale copies of an older version (v23)** and are not referenced by `index.html`. Don't edit them as if they were live.

## Versioning

The version (currently `v25`) is hardcoded in several places; bump all together: `VERSION`, `APP_VERSION` in the JS (both `index.html` and `forras/app.js`), the `<title>` and the footer (`.appfoot`) in `index.html`, and the `**Verzió:**` line in `README.md`.

## Architecture (app.js)

Code is written in a dense, minified-like style (long one-line functions, short names). Key pieces:

- **State:** a single global `S` persisted to `localStorage` under key `KEY` (`'besttech_v11b'`). `render()` calls `save()` on every render. There is no backend; data moves between machines only via the JSON export/import buttons. The storage key was deliberately not bumped across versions — instead, **migrations run at load time** right after `S` is parsed (`S.x ??= ...`, the `if(!S.v14){...}` block, task renames). New fields must be added the same way so existing users' data keeps working; also handle them in the import handler (`$('import').onchange`).
- **Data model:** `S.houses[]` (projects, seeded from `PROJECTS`) each with `tasks[]` (seeded from `SEED` via `newTasks()`); `S.roster[]` workers with `role` ∈ `ROLES` (`lead`/`helper`/`sub`), `email`, `wage`; plus `S.custom` (custom task templates), `S.payItems`, `S.subPays`, `S.hours` (per `worker|date` work hours), `S.cats` (custom categories merged into `CATS`), `S.ignored` (acknowledged conflicts, keyed `worker|date`).
- **Task scheduling:** a task has `start`, `days`, optional `extra[]` segments (each with own `start`/`days`), `workers`, optional per-day `dayWorkers[date]`, `done[]` per-day checkmarks, `placed`/`order` (position in the tower), and `past` (completed before scheduling — no dates/workers). Workdays skip **Sundays only** (`workdays`, `nextWorkday`). Dates are ISO `YYYY-MM-DD` strings, parsed at noon via `D()` to avoid TZ issues.
- **Conflict detection:** `index()` builds `{date: {worker: [{hi, t}]}}` across all houses; `conflicts(t, m)` finds a worker booked on another task the same day; `active()` drops ones in `S.ignored`. Most renderers compute `index()` once and pass it down.
- **Views:** `view` selects a `<section id="v-...">`; `render()` dispatches to `renderTower`, `renderPlan`, `renderCal`, `renderPeople`, `renderPay`, `renderSubs`, `renderMail`, `renderWorkers`. Renderers rebuild `innerHTML` from template strings and then attach event handlers by querying `data-*` attributes. Always pass user-provided text through `esc()` when interpolating into HTML.
- **Tower view** (`renderTower`) is the main screen: unplaced tasks in a side list are dragged (HTML5 drag-and-drop) onto days; sub-modes via `tmode` (`'10'`, `'30'`, full tower, `'m:YYYY-MM'` month, per-worker).
- **Payroll** counts only days that have passed or are marked done; hours default from `defHours` (07:00–17:00, 18:00 in DST/summer).
