# Design Document

## Overview

Haunted Promises is a browser-only single-page application (SPA) built with plain HTML, CSS, and vanilla JavaScript ES modules. There is no build step, no framework, and no server. All state lives in `localStorage`. The app is deployed as static files on GitHub Pages and must work correctly when served from a subdirectory URL.

The UI follows the **Moonlit Mist** style guide: a dark night-sky background, moon-phase cards for active pacts, a Constellation trophy row, a Mist ghost row for broken pacts, and a Ledger for penalty tracking. Navigation is hash-based so the whole app is a single `index.html` file, keeping GitHub Pages deployment trivial.

Two hardcoded demo users (Ada Okafor, Chidinma Eze) replace a login system. An App Clock stored as a day-offset integer lets demo judges advance time one day at a time.

`js/judgement.js` defines `judgement()` as a global function (`window.judgement`) with no DOM or localStorage access, so `tests/tests.html` can load it with a plain `<script>` tag and test it without a server. `js/app.js` loads after it and calls `window.judgement()` directly.

---

## Architecture

### Technology choices

| Concern | Decision | Rationale |
|---|---|---|
| Routing | Hash-based SPA (`#sky`, `#pact/:id`, `#make`, `#ledger`, `#certificate/:id`) | Single `index.html`; works on any static host without 404 config |
| Modules | Plain `<script>` tags + global variables | Works when opened directly from `file://`; no ES module CORS restriction; compatible with GitHub Pages |
| Styling | Single `styles.css` with CSS custom properties | Keeps the colour palette in one place; easy override for print |
| Animation | CSS keyframe animations + JS class toggling | No JS animation library; `prefers-reduced-motion` handled via media query |
| Moon phases | SVG arcs generated in JS | No image files; precise phase at any fractional progress |
| Testing | Vanilla JS in `tests/judgement.test.js`; browser runner in `tests/tests.html` | No npm, no test runner binary; runs by opening the HTML file |
| Fonts | Google Fonts CDN links in `<head>` | Degrades to system serif/sans-serif if offline |

### High-level module dependency graph

```mermaid
graph TD
    index.html --loads first--> judgement.js[js/judgement.js]
    index.html --loads second--> app.js[js/app.js]
    app.js --calls--> window.judgement
    tests/tests.html --loads 1--> judgement.js
    tests/tests.html --loads 2--> judgement.test.js[tests/judgement.test.js]
    judgement.test.js --calls--> window.judgement
```

---

## Components and Interfaces

### File and module structure

```
index.html              — shell: <head>, Google Fonts, top bar, #app mount point
                          loads scripts in this exact order:
                            1. <script src="js/judgement.js"></script>
                            2. <script src="js/app.js"></script>
css/
  styles.css            — all CSS custom properties, layout, components, animations, print
js/
  judgement.js          — defines judgement() as a global: window.judgement = function(pact, evaluationDate) { ... }
                          also attaches window._parseISODate and window._isoDateString as underscore-prefixed globals
                          (internal helpers; no export, no DOM, no localStorage)
  app.js                — calls window.judgement() directly; no import
                          all internal functions are top-level declarations in a single script scope
                          contains: store (localStorage), hash router, top bar renderer,
                          moon phase + SVG renderer, ghost renderer, demo data initialiser,
                          and all five page renderers (renderSky, renderMakePact, renderPactDetail,
                          renderLedger, renderCertificate)
tests/
  judgement.test.js     — assumes window.judgement is already defined by a prior <script> tag
                          populates window.testResults = [] (no export)
  tests.html            — plain-script browser test runner; loads scripts in this order:
                            1. <script src="../js/judgement.js"></script>
                            2. <script src="./judgement.test.js"></script>
                            3. inline <script> reads window.testResults and renders PASS/FAIL table
                          no server or npm required — open the file directly in a browser
```

### Top Bar (`topbar.js`)

Rendered once on `DOMContentLoaded` into a fixed `<header id="topbar">`. Re-renders on every hash change.

```
renderTopBar()
  ├── left:  app name ("Haunted Promises") + App Clock date (formatted)
  └── right: active user name
             + "Switch user" button  → store.switchUser(), re-render, navigate to #sky
             + "Skip ahead 1 day" button (moon icon, label "Demo")
                                    → store.advanceClock(), re-render sky
             + "Reset demo" button (small) → store.resetDemo(), reload
```

### Router (`router.js`)

Listens to `window.addEventListener('hashchange')` and fires on `DOMContentLoaded`.

| Hash pattern | Page module |
|---|---|
| `#sky` (default / empty) | `pages/sky.js` |
| `#make` | `pages/make-pact.js` |
| `#pact/:id` | `pages/pact-detail.js` |
| `#ledger` | `pages/ledger.js` |
| `#certificate/:id` | `pages/certificate.js` |

Each page module exports a single `render(container, params)` function that writes HTML into `<div id="app">`.

### Store (`store.js`)

All localStorage access is centralised here. Every function is wrapped in try/catch; if `localStorage` throws, the store calls `showStorageError()` which replaces `#app` with an error message (Requirement 13.4).

**Public API:**

```js
// Session
store.getActiveUser()          → 'ada' | 'chidinma'
store.setActiveUser(id)
store.switchUser()

// Clock
store.getClockOffset()         → number (days)
store.advanceClock()           → void (increment offset by 1)
store.getAppDate()             → Date (today + offset, midnight UTC)

// Pacts
store.getPacts()               → Pact[]
store.getPact(id)              → Pact | null
store.savePact(pact)           → void (upsert by id)

// Ledger
store.getLedgerEntries()       → LedgerEntry[]
store.saveLedgerEntry(entry)   → void (upsert by id)

// Demo
store.isFirstLoad()            → boolean
store.resetDemo()              → void (clears namespace, reloads)
```

### Judgement (`judgement.js`)

Exported as a pure function; no side effects; no DOM access; no localStorage access. This is the **only** export from `js/judgement.js`. The file also contains private pure helpers (`parseISODate`, `isoDateString`, day-iteration logic) used by `judgement()` internally.

```js
// js/judgement.js
window.judgement = function judgement(pact, evaluationDate)
// Returns: 'active' | 'kept' | 'broken'
```

See pseudocode in Data Models section.

### Moon renderer (`moon.js`)

```js
export function moonPhase(startDate, deadlineDate, appDate)
// Returns: number in [0, 1]
// 0 = new moon (deadline passed), 1 = full moon (start day)

export function renderMoonSVG(phase, hasMistOverlay, isFlickering)
// Returns: SVGElement
// phase 1.0 → full circle fill
// phase ~0.1 → thin crescent (SVG arc of lit portion)
// hasMistOverlay: adds semi-transparent mist layer over the SVG
// isFlickering: adds CSS class 'moon--flicker' for dimming animation
```

Moon SVG technique: a circle of radius R with a filled arc representing the lit portion. The shadow side is a second arc. As `phase` decreases from 1 to 0, the lit arc narrows from a full circle to a thin sliver on the right edge.

### Ghost renderer (`ghost.js`)

```js
export function renderGhost()
// Returns: HTMLElement — a <div class="ghost"> containing an inline SVG wisp + two eye circles

export function animateGhostPaid(ghostEl, onComplete)
// Adds class 'ghost--paid' (triggers fade-upward CSS animation)
// Calls onComplete after animation ends (or immediately if prefers-reduced-motion)
```

### Pages

Each page module follows the same pattern:

```js
export function render(container, params = {}) {
  // 1. Read state from store
  // 2. Apply judgement to all relevant pacts
  // 3. Build DOM nodes
  // 4. Attach event listeners
  // 5. container.innerHTML = '' then append nodes (avoids full re-render flash)
}
```

**Sky Dashboard** (`pages/sky.js`):
- Runs `judgement()` on all pacts for the current app date and calls `store.savePact()` if status changed.
- Renders moon grid: only pacts where active user is creator or partner.
- Renders Constellation row (kept pacts → star SVG icons, gold).
- Renders Mist row (broken pacts → Ghost components, violet).
- "Make a pact" button → `location.hash = '#make'`.

**Make a Pact** (`pages/make-pact.js`):
- Single-column form; all validation on submit.
- On success: assigns a UUID (via `crypto.randomUUID()`), saves pact, navigates to `#sky`.

**Pact Detail** (`pages/pact-detail.js`):
- If active user is creator and pact is active: shows Check-in button (disabled if already checked in today) + note textarea.
- If active user is partner: shows Approve buttons beside each unapproved check-in.
- Check-in history list (reverse chronological).
- "Pact Certificate" button at bottom → `location.hash = '#certificate/' + pact.id`.

**Ledger** (`pages/ledger.js`):
- Running total of unpaid penalties at top.
- Filters entries to those where active user is debtor or creditor.
- Ghost card per broken-pact entry; "Mark as paid" button on unpaid entries.
- On "Mark as paid": updates store, calls `animateGhostPaid()`, shows "The ghost is at rest."

**Pact Certificate** (`pages/certificate.js`):
- Renders static certificate content; no animations.
- "Print" button calls `window.print()`.
- CSS `@media print` hides the top bar, navigation, and "Print" button; forces white background and dark text.

---

## Data Models

### localStorage key namespace

All keys are prefixed `hp:` to avoid collisions.

| Key | Type | Description |
|---|---|---|
| `hp:activeUser` | `'ada' \| 'chidinma'` | Currently active demo user |
| `hp:clockOffset` | `number` | Integer days added to real date |
| `hp:pacts` | `Pact[]` (JSON) | All pact records |
| `hp:ledger` | `LedgerEntry[]` (JSON) | All ledger entries |
| `hp:initialised` | `'true'` | Set after first-load demo data write |

### Pact record

```ts
interface Pact {
  id: string;                      // crypto.randomUUID()
  creatorId: 'ada' | 'chidinma';
  partnerId: 'ada' | 'chidinma';
  goal: string;
  startDate: string;               // ISO date string 'YYYY-MM-DD' (date pact was sealed)
  deadline: string;                // ISO date string 'YYYY-MM-DD'
  graceDays: number;               // non-negative integer
  penaltyAmount: number;           // positive integer naira
  penaltyReceiver: 'partner' | 'candlelight';
  status: 'active' | 'kept' | 'broken';
  checkIns: CheckIn[];
}
```

### CheckIn record (embedded in Pact)

```ts
interface CheckIn {
  date: string;        // ISO date 'YYYY-MM-DD' (App Clock date at time of check-in)
  note: string;        // may be empty string
  approved: boolean;
}
```

### LedgerEntry record

```ts
interface LedgerEntry {
  id: string;             // same as the pact id
  debtorId: 'ada' | 'chidinma';
  creditorId: 'ada' | 'chidinma' | 'candlelight';
  amount: number;
  paid: boolean;
  pactGoal: string;       // denormalised for display
}
```

### User registry (hardcoded, not stored)

```js
const USERS = {
  ada:      { id: 'ada',      name: 'Ada Okafor' },
  chidinma: { id: 'chidinma', name: 'Chidinma Eze' },
};
```

### Judgement function — pseudocode

```
function judgement(pact, evaluationDate):
  // evaluationDate and pact dates are compared at day granularity (no time component)

  deadlineDate = parseISODate(pact.deadline)       // midnight UTC
  startDate    = parseISODate(pact.startDate)

  IF evaluationDate <= deadlineDate:
    RETURN 'active'

  // Build the set of approved-check-in dates within [startDate, deadlineDate]
  approvedDates = SET of pact.checkIns
                    WHERE checkIn.approved == true
                    AND   checkIn.date >= pact.startDate
                    AND   checkIn.date <= pact.deadline

  // Count every calendar day in [startDate, deadlineDate] with no approved check-in
  missedDays = 0
  FOR d = startDate TO deadlineDate (inclusive, step 1 day):
    IF isoDateString(d) NOT IN approvedDates:
      missedDays += 1

  IF missedDays <= pact.graceDays:
    RETURN 'kept'
  ELSE:
    RETURN 'broken'
```

**Key invariants:**
- A pact with 0 grace days and 0 missed days returns `'kept'`.
- A pact with 0 grace days and ≥1 missed day returns `'broken'`.
- Evaluation date equal to deadline returns `'active'` (the pact period has not yet ended).

### Moon phase calculation — pseudocode

```
function moonPhase(startDate, deadlineDate, appDate):
  totalDays = daysBetween(startDate, deadlineDate)   // total pact duration
  IF totalDays == 0: RETURN 1.0                      // edge case: single-day pact

  elapsed = daysBetween(startDate, appDate)
  progress = clamp(elapsed / totalDays, 0, 1)        // 0 on start day, 1 on deadline day

  phase = 1.0 - progress                             // 1.0 = full moon, 0.0 = new moon
  RETURN phase
```

The SVG renderer maps `phase` to the lit-arc half-width using a cosine projection:
- At `phase 1.0`: full circle (complete disc).
- At `phase 0.5`: half disc (first quarter).
- At `phase ~0.1`: thin crescent.
- At `phase 0.0`: dark circle (deadline reached; not normally shown for active pacts but rendered for edge cases).

The lit portion is drawn as a composite of two SVG arcs: a right-facing semicircle and an elliptical arc whose x-radius scales with `cos(phase × π)`. When `phase > 0.5` the ellipse is on the same side as the right semicircle (waxing illusion for a waning moon display).

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Judgement is a total function over all valid inputs

*For any* valid pact record and any calendar date, `judgement()` SHALL return exactly one of `'active'`, `'kept'`, or `'broken'` and SHALL NOT throw or return `undefined`.

**Validates: Requirements 6.1**

---

### Property 2: Active while on or before deadline

*For any* pact and any evaluation date that is on or before the pact deadline, `judgement()` SHALL return `'active'`.

**Validates: Requirements 6.1, 6.2**

---

### Property 3: Kept when missed days do not exceed grace days

*For any* pact and any evaluation date strictly after the pact deadline, if the number of days in `[startDate, deadline]` with no approved check-in is less than or equal to `graceDays`, then `judgement()` SHALL return `'kept'`.

**Validates: Requirements 6.3, 6.4**

---

### Property 4: Broken when missed days exceed grace days

*For any* pact and any evaluation date strictly after the pact deadline, if the number of days in `[startDate, deadline]` with no approved check-in is strictly greater than `graceDays`, then `judgement()` SHALL return `'broken'`.

**Validates: Requirements 6.3, 6.5**

---

### Property 5: Missed-days count is monotone with respect to removed check-ins

*For any* pact P and evaluation date after the deadline, removing any approved check-in from P to produce P′ SHALL result in `missedDays(P′) >= missedDays(P)` — the missed count never decreases when check-ins are removed.

**Validates: Requirements 6.3**

---

### Property 6: Moon phase is monotonically non-increasing over time

*For any* pact and any two app dates d1 < d2 both within `[startDate, deadline]`, `moonPhase(start, deadline, d1) >= moonPhase(start, deadline, d2)` — the moon only wanes, never waxes.

**Validates: Requirements 7.2**

---

### Property 7: Moon phase is bounded

*For any* pact and any app date, `moonPhase()` SHALL return a value in the closed interval `[0, 1]`.

**Validates: Requirements 7.2**

---

### Property 8: Ledger running total equals sum of unpaid amounts

*For any* list of ledger entries, the computed running total SHALL equal the arithmetic sum of the `amount` fields of all entries where `paid` is `false`.

**Validates: Requirements 9.1**

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` unavailable | `store.js` catches the exception; `showStorageError()` replaces `#app` with a plain-text error message; no further writes are attempted |
| Unrecognised hash fragment | Router renders a minimal "Page not found" message in `#app` |
| Pact ID in URL not found in store | Page module renders "Pact not found" in `#app` |
| Form submitted with invalid fields | Inline validation messages shown beside each invalid field; pact not saved |
| `crypto.randomUUID()` unavailable (very old browser) | Falls back to a timestamp-based id: `Date.now().toString(36) + Math.random().toString(36).slice(2)` |
| Google Fonts CDN unavailable | CSS `font-family` stacks fall back to system serif (headings) and system sans-serif (body) |
| Deadline date in the past on form submit | Pact form shows validation message; pact not saved |
| Penalty amount zero, negative, non-integer, or non-numeric | Pact form shows validation message; pact not saved |

---

## Testing Strategy

### Judgement unit tests (`tests/judgement.test.js`)

The file imports `judgement` as an ES module from `../js/judgement.js` and runs a fixed set of example-based tests covering every branch. It exports a `results` array so `tests/tests.html` can consume it without re-running logic.

**Test cases required by Requirement 6.7:**

| # | Description | Expected |
|---|---|---|
| 1 | Evaluation date equals the deadline | `'active'` |
| 2 | Evaluation date equals the start date | `'active'` |
| 3 | Missed days equal grace days exactly (post-deadline) | `'kept'` |
| 4 | Missed days less than grace days (post-deadline) | `'kept'` |
| 5 | Missed days exceed grace days (post-deadline) | `'broken'` |
| 6 | 0 grace days, 0 missed days (all check-ins approved) | `'kept'` |
| 7 | 0 grace days, 1 missed day | `'broken'` |

**Additional edge-case tests (not in Requirement 6.7 but needed for property coverage):**

| # | Description | Expected |
|---|---|---|
| 8 | Single-day pact (start == deadline), no check-in, evaluated the day after | `'broken'` |
| 9 | Pact with unapproved check-ins (all present but none approved) with 0 grace days | `'broken'` |
| 10 | Evaluation date far in the future; all check-ins approved | `'kept'` |

**File skeleton:**

```js
// tests/judgement.test.js
// Assumes window.judgement is already loaded by a prior <script> tag.

window.testResults = [];

function test(name, fn) {
  try {
    fn();
    window.testResults.push({ name, passed: true });
  } catch (e) {
    window.testResults.push({ name, passed: false, error: e.message });
  }
}

function assertEqual(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error(msg || 'Expected ' + expected + ', got ' + actual);
  }
}

function makeDate(isoString) {
  return new Date(isoString + 'T00:00:00Z');
}

function makePact(opts) {
  return { startDate: opts.startDate, deadline: opts.deadline,
           graceDays: opts.graceDays, checkIns: opts.checkIns || [] };
}

// Test 1: evaluation date equals deadline → active
test('active when evaluation date equals deadline', function() {
  var pact = makePact({ startDate: '2024-10-01', deadline: '2024-10-07', graceDays: 0 });
  assertEqual(window.judgement(pact, makeDate('2024-10-07')), 'active');
});

// ... remaining 9 tests follow the same pattern
```

### Browser test runner (`tests/tests.html`)

A self-contained HTML file that:
1. Loads `../js/judgement.js` via a plain `<script>` tag.
2. Loads `./judgement.test.js` via a plain `<script>` tag (which populates `window.testResults`).
3. An inline `<script>` reads `window.testResults` and renders the PASS/FAIL table.
4. Renders an overall summary line ("X / Y tests passed").
5. No npm, no terminal, no server needed — open the file directly in a browser.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Haunted Promises — Tests</title>
  <style>
    body { font-family: sans-serif; padding: 2rem; }
    .pass { color: green; font-weight: bold; }
    .fail { color: red; font-weight: bold; }
  </style>
</head>
<body>
  <h1>Judgement Tests</h1>
  <div id="output"></div>
  <script src="../js/judgement.js"></script>
  <script src="./judgement.test.js"></script>
  <script>
    var results = window.testResults;
    var out = document.getElementById('output');
    var rows = results.map(function(r) {
      return '<tr><td>' + r.name + '</td>'
           + '<td class="' + (r.passed ? 'pass' : 'fail') + '">' + (r.passed ? 'PASS' : 'FAIL') + '</td>'
           + '<td>' + (r.error || '') + '</td></tr>';
    }).join('');
    var passed = results.filter(function(r) { return r.passed; }).length;
    out.innerHTML = '<p>' + passed + ' / ' + results.length + ' tests passed</p>'
      + '<table border="1" cellpadding="6"><thead><tr><th>Test</th><th>Result</th><th>Error</th></tr></thead>'
      + '<tbody>' + rows + '</tbody></table>';
  </script>
</body>
</html>
```

### Property-based tests

The 8 Correctness Properties (§ Correctness Properties) are well-suited to property-based testing. The recommended library is **[fast-check](https://github.com/dubzzz/fast-check)**, available as a UMD bundle via CDN and loaded with a plain `<script>` tag — no npm required:

```html
<script src="https://cdn.jsdelivr.net/npm/fast-check/lib/bundle/fast-check.min.js"></script>
```

After that tag, `fc` is available as a global. Property tests call `window.judgement` directly.

Each property is implemented as a single `fc.assert(fc.property(...))` call, tagged with a comment in the format:

```
// Feature: haunted-promises, Property N: <property text>
```

Minimum 100 iterations per property (fast-check default is 100; keep it at default or increase).

A `tests/properties.html` browser runner loads fast-check from CDN and runs all 8 properties, reporting pass/fail results the same way as `tests/tests.html`.

**Arbitraries needed:**
- `arbitraryPact()` — generates a pact with random start date, deadline (1–90 days after start), grace days (0–10), and 0–N check-ins distributed over the pact period with random approval states.
- `arbitraryDateOnOrBefore(deadline)` — generates a date in `[startDate, deadline]`.
- `arbitraryDateAfter(deadline)` — generates a date strictly after the deadline.
- `arbitraryLedgerEntries()` — generates a list of ledger entries with random amounts and paid states.

**Property test for Property 2 (example):**

```js
// Feature: haunted-promises, Property 2: active while on or before deadline
fc.assert(
  fc.property(
    arbitraryPact(),
    (pact) => {
      const evalDate = arbitraryDateOnOrBefore(pact.deadline);
      return window.judgement(pact, evalDate) === 'active';
    }
  ),
  { numRuns: 100 }
);
```

**Property test for Property 8 (example):**

```js
// Feature: haunted-promises, Property 8: ledger running total equals sum of unpaid amounts
fc.assert(
  fc.property(
    fc.array(fc.record({
      amount: fc.integer({ min: 1, max: 100000 }),
      paid: fc.boolean(),
    })),
    (entries) => {
      const expected = entries.filter(e => !e.paid).reduce((sum, e) => sum + e.amount, 0);
      return computeRunningTotal(entries) === expected;
    }
  ),
  { numRuns: 100 }
);
```

### CSS / visual testing

No automated visual tests. The style guide constraints (colour tokens, font sizes, touch target heights, 380px minimum width) are verified by manual inspection during development.

### Animation and accessibility

- `prefers-reduced-motion` behaviour is verified manually with the browser's accessibility emulation setting.
- Ghost drift and star twinkle animations are defined in `@keyframes` rules inside `@media (prefers-reduced-motion: no-preference)` blocks, so they are absent by default for reduced-motion users.

### Print / certificate

- Pact Certificate print layout is verified manually using the browser's Print Preview at A4 size.

---

## Animation Architecture

### CSS custom properties for timing

```css
:root {
  --transition-fast: 300ms ease;
  --drift-duration: 4s;        /* used for ghost + mist drift */
  --twinkle-duration: 3s;
  --flicker-duration: 2s;
}
```

### Keyframe definitions

All looping animations live inside a `@media (prefers-reduced-motion: no-preference)` block.

```css
@media (prefers-reduced-motion: no-preference) {
  @keyframes ghostDrift {
    0%, 100% { transform: translateY(0) translateX(0); }
    33%       { transform: translateY(-6px) translateX(3px); }
    66%       { transform: translateY(4px) translateX(-4px); }
  }

  @keyframes mistDrift {
    0%, 100% { transform: translateX(0); opacity: 0.15; }
    50%       { transform: translateX(12px); opacity: 0.22; }
  }

  @keyframes starTwinkle {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.5; }
  }

  @keyframes moonFlicker {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.6; }
  }

  .ghost            { animation: ghostDrift var(--drift-duration) ease-in-out infinite; }
  .mist-layer       { animation: mistDrift 6s ease-in-out infinite; }
  .star--twinkle    { animation: starTwinkle var(--twinkle-duration) ease-in-out infinite; }
  .moon--flicker    { animation: moonFlicker var(--flicker-duration) ease-in-out infinite; }
}
```

### JS-triggered one-shot animations

**Ghost paid (fade upward):**

```js
// ghost.js
export function animateGhostPaid(ghostEl, onComplete) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    onComplete();
    return;
  }
  ghostEl.classList.add('ghost--paid');           // triggers CSS transition
  ghostEl.addEventListener('transitionend', () => {
    onComplete();
  }, { once: true });
}
```

```css
.ghost--paid {
  transition: transform 600ms ease, opacity 600ms ease;
  transform: translateY(-40px);
  opacity: 0;
}
```

**Moon mist overlay:** Applied as a `<div class="moon-mist">` sibling inside the moon card, toggled by JS when the previous day has no check-in.

**300ms page transitions:** `#app` has `transition: opacity var(--transition-fast)`. The router sets `opacity: 0` before swapping content and `opacity: 1` immediately after the new render, achieving a soft cross-fade.

---

## Navigation and Routing

Hash-based routing in `app.js`:

```js
// All page renderers are defined earlier in app.js as named functions:
// renderSky(container), renderMakePact(container), renderPactDetail(container, id),
// renderLedger(container), renderCertificate(container, id)

function navigate() {
  const hash = location.hash;
  const app = document.getElementById('app');
  app.style.opacity = '0';

  let renderer;
  if (!hash || hash === '#' || hash === '#sky') {
    renderer = () => renderSky(app);
  } else if (hash === '#make') {
    renderer = () => renderMakePact(app);
  } else if (hash.startsWith('#pact/')) {
    const id = hash.slice(6);
    renderer = () => renderPactDetail(app, id);
  } else if (hash === '#ledger') {
    renderer = () => renderLedger(app);
  } else if (hash.startsWith('#certificate/')) {
    const id = hash.slice(13);
    renderer = () => renderCertificate(app, id);
  } else {
    renderer = () => { app.innerHTML = '<p class="error">Page not found.</p>'; };
  }

  renderer();
  requestAnimationFrame(() => { app.style.opacity = '1'; });
}

window.addEventListener('hashchange', navigate);
document.addEventListener('DOMContentLoaded', navigate);
```

---

## Print and Certificate Approach

The Pact Certificate view (`pages/certificate.js`) renders into `#app` like any other page, but its CSS adds:

```css
@media print {
  #topbar, .no-print { display: none !important; }
  body { background: white; color: #111; }
  #app { max-width: 210mm; margin: 0 auto; }
  .certificate { box-shadow: none; border: none; }
}
```

The certificate content is sized to fit A4 (210 × 297 mm) using `max-width: 210mm` and conservative padding. Font sizes are set in `pt` units within the print media query. The `window.print()` call is triggered by a "Print / Save as PDF" button that is itself hidden in print mode via `.no-print`.

No separate page load or iframe is needed.
