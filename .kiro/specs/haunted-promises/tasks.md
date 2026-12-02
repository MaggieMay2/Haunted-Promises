# Implementation Plan: Haunted Promises

## Overview

Build a browser-only single-page accountability app — plain HTML, CSS, and vanilla JavaScript (no ES modules, no build step), all state in `localStorage`. Every file opens directly from the filesystem by double-clicking; no local server is required. The implementation follows the Moonlit Mist style guide and deploys as static files. Tasks are ordered so each step produces something directly verifiable in a browser.

## Tasks

- [ ] 1. Create `index.html` shell
  - Create `index.html` with a correct `<head>`: viewport meta tag, Google Fonts links for Cormorant Garamond and Inter, `<link rel="stylesheet" href="css/styles.css">`, and two plain `<script>` tags in this order: `<script src="js/judgement.js"></script>` then `<script src="js/app.js"></script>`.
  - Add `<header id="topbar"></header>` and `<main id="app"></main>` as the two mount points.
  - _Requirements: 13.1_
  - _Browser check: page loads at `index.html` with no console errors; two empty elements are present in the DOM._

- [x] 2. Create `css/styles.css` with design tokens and base typography
  - [x] 2.1 Define all CSS custom properties: colour tokens (`--color-sky`, `--color-card`, `--color-moonlight`, `--color-silver`, `--color-muted`, `--color-mist`, `--color-gold`, `--color-ghost`, `--color-danger`), font stacks, spacing scale, and timing variables (`--transition-fast: 300ms`, `--drift-duration: 4s`, `--twinkle-duration: 3s`, `--flicker-duration: 2s`).
    - _Requirements: 12.1, 12.2, 12.4_
  - [x] 2.2 Apply the night-sky background gradient (`#0B1026` to `#1B2550`) to `body`, set `font-family` for headings (Cormorant Garamond, semibold) and body/buttons (Inter, 16px base), and add base layout styles (box-sizing, min-width 380px, button min-height 44px).
    - _Requirements: 12.1, 12.2, 12.6, 12.7_
  - _Browser check: page shows the dark gradient background with correct fonts._

- [x] 3. Add ambient star-field and bottom fog layer
  - In `css/styles.css`, add `@keyframes starTwinkle`, `@keyframes mistDrift`, and all other looping keyframes (`ghostDrift`, `moonFlicker`) inside a `@media (prefers-reduced-motion: no-preference)` block.
  - In `js/app.js` (create the file now as an empty stub with a comment "// Haunted Promises - app.js"), generate 30–50 small `<span class="star">` elements and append them to `<body>` on `DOMContentLoaded`; add a `<div class="fog-layer">` at the bottom.
  - Style `.star` as tiny white dots with random `top`/`left` positions; style `.fog-layer` as a wide translucent band.
  - _Requirements: 12.4, 12.5_
  - _Browser check: stars twinkle and fog drifts; enabling "prefers-reduced-motion" in browser DevTools stops all looping animation._

- [x] 4. Implement `js/judgement.js` — pure judgement function
  - Create `js/judgement.js` as a plain script (no `export`).
  - Define `window.judgement = function(pact, evaluationDate) { ... }` with private helpers `_parseISODate` and `_isoDateString` as local variables (not exported, not global).
  - Implement the pseudocode exactly: return `'active'` when `evaluationDate <= deadlineDate`; otherwise count days in `[startDate, deadline]` with no approved check-in; return `'kept'` if `missedDays <= graceDays`, else `'broken'`.
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  - _Browser check: open `index.html`, open DevTools console, type `typeof window.judgement` — it logs `"function"`._

- [x] 5. Create `tests/judgement.test.js` with all 10 test cases
  - Assumes `window.judgement` is already defined by a prior `<script>` tag. No `import`, no `export`.
  - Populates `window.testResults = []` (an array of `{ name, passed, error? }` objects).
  - Write all 10 required test cases (7 from Requirement 6.7 plus 3 edge cases from the design):
    1. Evaluation date equals the deadline → `'active'`
    2. Evaluation date equals the start date → `'active'`
    3. Missed days equal grace days exactly (post-deadline) → `'kept'`
    4. Missed days less than grace days (post-deadline) → `'kept'`
    5. Missed days exceed grace days (post-deadline) → `'broken'`
    6. 0 grace days, 0 missed days (all check-ins approved) → `'kept'`
    7. 0 grace days, 1 missed day → `'broken'`
    8. Single-day pact (start == deadline), no check-in, evaluated the day after → `'broken'`
    9. Unapproved check-ins only, 0 grace days → `'broken'`
    10. Evaluation date far in the future; all check-ins approved → `'kept'`
  - _Requirements: 6.7_

- [x] 6. Create `tests/tests.html` browser test runner
  - Create `tests/tests.html` as a self-contained HTML file that loads scripts with two plain `<script>` tags:
    1. `<script src="../js/judgement.js"></script>`
    2. `<script src="./judgement.test.js"></script>`
  - Then an inline `<script>` reads `window.testResults` and renders the table.
  - Render a table: test name | PASS/FAIL badge (green/red); render an overall summary line "X / Y tests passed".
  - No npm, no server, no terminal required — file opens directly from the filesystem.
  - _Requirements: 6.8_
  - _Browser check: open `tests/tests.html` by double-clicking it; all 10 tests show PASS and summary reads "10 / 10 tests passed"._

- [x] 7. Add the store and minimal hash router to `js/app.js`
  - [x] 7.1 Implement the store: all `localStorage` read/write under the `hp:` namespace, wrapped in try/catch. Public API: `getActiveUser`, `setActiveUser`, `switchUser`, `getClockOffset`, `advanceClock`, `getAppDate`, `getPacts`, `getPact`, `savePact`, `getLedgerEntries`, `saveLedgerEntry`, `isFirstLoad`, `resetDemo`. On localStorage failure, call `showStorageError()` which replaces `#app` with a plain error message.
    - _Requirements: 1.4, 2.2, 13.2, 13.4_
  - [x] 7.2 Implement the hash router: listen to `hashchange` and `DOMContentLoaded`; implement a `navigate()` function that reads `location.hash` and calls the appropriate page renderer function (`renderSky`, `renderMakePact`, `renderPactDetail`, `renderLedger`, `renderCertificate`) defined later in `app.js`. Add a 300ms opacity fade on `#app` during route transitions. Render "Page not found." for unrecognised hashes.
    - _Requirements: 13.5_
  - _Browser check: navigating to `index.html#sky`, `#ledger`, `#make`, and an unknown hash each shows the correct placeholder text with a soft fade._

- [x] 8. Add the top bar renderer
  - In `js/app.js`, implement `renderTopBar()` and call it on `DOMContentLoaded` and after every hash change.
  - Render into `<header id="topbar">`: left side — app name "Haunted Promises" and App Clock date (formatted as a readable date string); right side — active user's full name, "Switch user" button, "Skip ahead 1 day" button (moon icon, labelled "Demo"), and "Reset demo" button (small).
  - Wire "Switch user" → `store.switchUser()`, re-render top bar, navigate to `#sky`.
  - Wire "Skip ahead 1 day" → `store.advanceClock()`, re-render top bar.
  - Wire "Reset demo" → `store.resetDemo()`.
  - _Requirements: 1.2, 1.3, 1.5, 2.3, 2.4, 11.6_
  - _Browser check: top bar appears on every route; Switch user toggles between "Ada Okafor" and "Chidinma Eze"; Skip ahead increments the date shown; Reset demo reloads the page._

- [x] 9. Render the moon card grid on the Sky Dashboard
  - Implement the Sky Dashboard page renderer in `js/app.js` (replace the `#sky` placeholder).
  - Run `judgement()` on all pacts for the current app date; call `store.savePact()` if status changed.
  - Filter to pacts where the active user is creator or partner; render each as a card showing: goal text, partner name, days remaining (or "X days overdue"), and a placeholder grey circle (the SVG moon comes in task 10).
  - Add a card click handler that navigates to `#pact/:id`.
  - _Requirements: 7.1, 7.7_
  - _Browser check: three demo pact cards are visible on first load; each shows the correct goal and partner name._

- [x] 10. Implement the moon phase SVG renderer
  - [x] 10.0 Implement `moonPhase` and `renderMoonSVG` functions
    - Implement `moonPhase(startDate, deadlineDate, appDate)` returning a value in `[0, 1]`.
    - Implement `renderMoonSVG(phase, hasMistOverlay, isFlickering)` returning an `SVGElement`: full disc at phase 1.0, waning crescent at lower values, using a composite of two SVG arcs (right-facing semicircle + elliptical arc whose x-radius scales with `cos(phase × π)`).
    - Replace the placeholder grey circle in moon cards with the SVG.
    - _Requirements: 7.2_
    - _Browser check: in-progress demo pact shows a partially waned moon; clicking Skip ahead several times causes the moon to visibly narrow._

  - [ ]* 10.1 Write property test for moon phase (Property 6: monotonically non-increasing)
    - **Property 6: Moon phase is monotonically non-increasing over time**
    - Use fast-check via CDN; create `tests/properties.html` browser runner.
    - For any pact and two app dates d1 < d2 within `[startDate, deadline]`, assert `moonPhase(start, deadline, d1) >= moonPhase(start, deadline, d2)`.
    - **Validates: Requirements 7.2**

  - [ ]* 10.2 Write property test for moon phase (Property 7: bounded in [0, 1])
    - **Property 7: Moon phase is bounded**
    - For any pact and any app date, assert `moonPhase()` returns a value in `[0, 1]`.
    - **Validates: Requirements 7.2**

- [x] 11. Add mist overlay and flicker to moon cards with missed check-ins
  - In the sky renderer, detect if the most recent App Clock day has no check-in for each active pact.
  - Pass `hasMistOverlay: true` and `isFlickering: true` to `renderMoonSVG` for those cards.
  - In `css/styles.css`, style `.moon-mist` as a semi-transparent overlay inside the moon card and ensure `.moon--flicker` applies the `moonFlicker` keyframe animation.
  - _Requirements: 7.3_
  - _Browser check: the broken demo pact's moon shows a mist overlay and flickers; the kept demo pact's moon does not._

- [x] 12. Add Constellation row and Mist row to the Sky Dashboard
  - Below the moon grid, render a "Constellation" section: one gold star SVG icon per kept pact, labelled with the pact goal. Colour: `#F5D98B`.
  - Below that, render a "Mist" section: one Ghost component per broken pact, labelled with the pact goal.
  - Implement `renderGhost()` returning a `<div class="ghost">` containing an inline SVG wisp and two dark eye circles, coloured `#A99BE8`, with the `ghostDrift` CSS animation applied.
  - _Requirements: 7.4, 7.5, 8.1, 8.2, 8.3, 12.8_
  - _Browser check: kept demo pact appears as a gold star; broken demo pact appears as a drifting violet ghost; reduced-motion setting stops the drift._

- [x] 13. Add "Make a pact" button to the Sky Dashboard
  - Render a "Make a pact" button in the top-right of the Sky Dashboard content area.
  - Clicking it sets `location.hash = '#make'`.
  - _Requirements: 7.6_
  - _Browser check: button is visible top-right; clicking navigates to the Make a Pact form._

- [x] 14. Render the Make a Pact form
  - Implement the Make a Pact page renderer in `js/app.js` (replace the `#make` placeholder).
  - Render a single-column form with fields: goal (text), deadline (date), grace days (number, non-negative integer), partner (select: the other demo user), penalty amount (number, naira), penalty receiver (radio: Partner / Candlelight Fund).
  - Display penalty amount with ₦ symbol in the input label.
  - Add a "Seal the pact" button at the bottom of the form.
  - _Requirements: 3.1, 3.6_
  - _Browser check: form renders with all six fields and the Seal the pact button; labels include ₦ symbol._

- [x] 15. Add Make a Pact form validation and submission
  - On "Seal the pact" submit: validate all required fields are non-empty; deadline is strictly after the App Clock date; penalty is a positive whole number.
  - Show an inline validation message beside each failing field; do not save the pact.
  - On valid submission: assign a UUID (`crypto.randomUUID()` with fallback), record the active user as creator, save the pact to the store, navigate to `#sky`.
  - _Requirements: 3.2, 3.3, 3.4, 3.5, 3.7_
  - _Browser check: submitting an empty form shows error messages; submitting a valid form navigates to `#sky` and the new moon card appears in the grid._

- [x] 16. Render the Pact Detail page
  - Implement the Pact Detail page renderer in `js/app.js` (replace the `#pact/:id` placeholder).
  - If pact ID is not found in the store, render "Pact not found."
  - Otherwise render: large moon SVG at top, pact metadata (goal, creator, partner, start date, deadline, grace days, penalty amount formatted as ₦X,XXX, penalty receiver), and a check-in history list in reverse chronological order (date + note per entry, visually distinguishing approved from unapproved).
  - _Requirements: 4.4, 5.3, 10.1_
  - _Browser check: clicking any moon card on the sky dashboard opens the detail page with correct pact data._

- [x] 17. Add the Check-in button and note textarea to Pact Detail
  - Show the "Check in" button and note `<textarea>` only when the active user is the pact creator and the pact is active.
  - Disable the "Check in" button if the active user has already checked in on the current App Clock date.
  - On click: record the check-in with the App Clock date and note text; re-render the check-in history; show a toast "The moon remembers."
  - _Requirements: 4.1, 4.2, 4.3_
  - _Browser check: checking in shows the toast and immediately disables the button; Skip ahead 1 day re-enables it._

- [x] 18. Add Partner Approve buttons to Pact Detail
  - Show an "Approve" button beside each unapproved check-in only when the active user is the partner for that pact.
  - On click: mark the check-in as approved in the store; remove the Approve button for that check-in and re-render it as approved.
  - _Requirements: 5.1, 5.2_
  - _Browser check: switching to the partner user shows Approve buttons beside unapproved check-ins; clicking one removes the button and updates the visual state._

- [x] 19. Add "Pact Certificate" button to Pact Detail
  - Add a "Pact Certificate" button at the bottom of the pact detail page.
  - Clicking it sets `location.hash = '#certificate/' + pact.id`.
  - _Requirements: 10.7_
  - _Browser check: button is visible at the bottom; clicking navigates to the certificate page for that pact._

- [ ] 20. Render the Ledger page
  - [x] 20.0 Render ledger entries and running total
    - Implement the Ledger page renderer in `js/app.js` (replace the `#ledger` placeholder).
    - Display the running total of all unpaid penalties at the top, formatted as ₦X,XXX (must equal the arithmetic sum of `amount` for all entries where `paid === false`).
    - For each ledger entry where the active user is debtor or creditor, render a Ghost card with the entry text: "[Debtor full name] owes [Creditor full name] ₦X,XXX" for partner-receiver pacts, or "₦X,XXX pledged to Candlelight Fund" for charity-receiver pacts.
    - Show "Mark as paid" button on unpaid entries; show "The ghost is at rest." label on paid entries.
    - _Requirements: 9.1, 9.2, 9.3, 9.5, 9.6_
    - _Browser check: broken demo pact entry is visible under the active user; running total matches the unpaid penalty amount._

  - [ ]* 20.1 Write property test for ledger running total (Property 8)
    - **Property 8: Ledger running total equals sum of unpaid amounts**
    - For any array of ledger entries, assert `computeRunningTotal(entries) === entries.filter(e => !e.paid).reduce((sum, e) => sum + e.amount, 0)`.
    - **Validates: Requirements 9.1**

- [x] 20. Add "Mark as paid" action with ghost fade animation
  - Implement `animateGhostPaid(ghostEl, onComplete)`: add class `ghost--paid` (triggers CSS `translateY(-40px)` + opacity fade over 600ms), call `onComplete` on `transitionend`; if `prefers-reduced-motion`, call `onComplete` immediately.
  - On "Mark as paid" click: update the entry in the store, trigger the animation, then show "The ghost is at rest." in place of the ghost card.
  - In `css/styles.css`, add `.ghost--paid` transition styles.
  - _Requirements: 8.4, 8.5, 8.6, 9.4_
  - _Browser check: clicking Mark as paid plays the upward fade and shows "The ghost is at rest."; with reduced-motion the text appears immediately._

- [x] 22. Render the Pact Certificate page
  - Implement the Pact Certificate page renderer in `js/app.js` (replace the `#certificate/:id` placeholder).
  - If pact ID not found, render "Pact not found."
  - Otherwise render: both parties' full names and roles (creator / partner), goal text, start date, deadline, duration in days, check-in frequency commitment ("daily"), grace days, penalty amount and penalty receiver.
  - Include: an emergency clause ("The Partner may pause or extend the pact for illness, bereavement, or hospital admission."), signature lines for each party (name + date), and footer text "A personal accountability agreement, not a legally binding contract."
  - Add a small moon-and-mist header graphic (inline SVG). No animations on this page.
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_
  - _Browser check: certificate page shows all required fields; no animations are running._

- [x] 23. Add print styles and Print button to the Pact Certificate page
  - In `css/styles.css`, add a `@media print` block: `display: none` for `#topbar` and `.no-print`; `background: white`; `color: #111`; `max-width: 210mm` on `#app`; `box-shadow: none` on `.certificate`; font sizes in `pt`.
  - Add a "Print / Save as PDF" button (class `no-print`) that calls `window.print()`.
  - _Requirements: 10.5, 10.6_
  - _Browser check: opening browser Print Preview at A4 shows a clean certificate with white background, no top bar, and no Print button._

- [x] 24. Implement relative-date demo data
  - In `js/app.js`, update the demo data initialiser to compute all pact dates relative to `store.getAppDate()` at the time of first load:
    - **Kept pact**: Ada creator, Chidinma partner; starts 10 days before today, ended 2 days ago; every day has an approved check-in; `judgement()` returns `'kept'`.
    - **Broken pact**: Chidinma creator, Ada partner; starts 8 days before today, ended 1 day ago; enough days missing that `judgement()` returns `'broken'`; unpaid ledger entry created.
    - **In-progress pact**: Ada creator, Chidinma partner; starts 3 days before today, ends 5 days after; check-ins recorded for all days before today.
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_
  - _Browser check: a fresh load today and after several Skip ahead clicks still shows the correct pact statuses with meaningful dates._

- [x] 25. Verify judgement is applied on clock advance and validate full demo flow
  - Confirm `judgement()` is called on every `store.advanceClock()` call and on `DOMContentLoaded` for all pacts; `store.savePact()` is called if status changed.
  - Confirm broken pact auto-generates a ledger entry in the demo data initialiser.
  - Run through the full demo flow: kept pact shows a gold star in Constellation; broken pact shows a ghost in Mist and an entry in the Ledger; in-progress pact shows an active moon card; Reset demo button clears state and reloads correctly.
  - _Requirements: 6.6, 11.3, 11.4, 11.5, 11.6_
  - _Browser check: skip ahead past the in-progress pact's deadline and confirm it transitions from an active moon to either a star (Constellation) or ghost (Mist) depending on check-in coverage._

- [ ] 26. Property-based tests for `judgement()` — Properties 1–5
  - [ ]* 26.1 Write property test for Property 1 (total function over all valid inputs)
    - **Property 1: `judgement()` returns exactly `'active'`, `'kept'`, or `'broken'` and never throws**
    - Use `arbitraryPact()` and an arbitrary evaluation date.
    - **Validates: Requirements 6.1**

  - [ ]* 26.2 Write property test for Property 2 (active while on or before deadline)
    - **Property 2: active while on or before deadline**
    - For any pact and any evaluation date `<= deadline`, assert result is `'active'`.
    - **Validates: Requirements 6.1, 6.2**

  - [ ]* 26.3 Write property test for Property 3 (kept when missed days ≤ grace days)
    - **Property 3: kept when missed days do not exceed grace days**
    - For any pact and evaluation date after deadline, build a scenario where `missedDays <= graceDays` and assert `'kept'`.
    - **Validates: Requirements 6.3, 6.4**

  - [ ]* 26.4 Write property test for Property 4 (broken when missed days > grace days)
    - **Property 4: broken when missed days exceed grace days**
    - For any pact and evaluation date after deadline, build a scenario where `missedDays > graceDays` and assert `'broken'`.
    - **Validates: Requirements 6.3, 6.5**

  - [ ]* 26.5 Write property test for Property 5 (missed-days count monotone on check-in removal)
    - **Property 5: missed-days count is monotone with respect to removed check-ins**
    - For any pact P and evaluation date after deadline, removing any approved check-in to produce P′ shall result in `missedDays(P′) >= missedDays(P)`.
    - **Validates: Requirements 6.3**

  - Add all property tests to `tests/properties.html` runner.
  - _Browser check: open `tests/properties.html`; all 7 properties (Properties 1–5 here, 6–7 from task 10, 8 from task 20) show PASS._

- [x] 27. Add Ledger link in top bar with unpaid count badge
  - In `renderTopBar()`, render a "Ledger" anchor link (href `#ledger`) in the right side of the top bar, before the "Switch user" button.
  - When there are unpaid ledger entries, append a small badge showing the count, styled with `--color-ghost` background.
  - Re-render the top bar after any "Mark as paid" action so the badge updates.
  - _Browser check: Ledger link appears in the top bar; badge shows the unpaid count; clicking navigates to `#ledger`; paying an entry decrements the badge._

- [x] 28. Make Constellation stars and Mist ghosts clickable
  - In `renderSky()`, attach a `click` handler and a `keydown` (Enter/Space) handler to each `.star-kept` and `.ghost` element in the Constellation and Mist rows respectively.
  - Clicking navigates to `#pact/:id` for that pact.
  - Add hover styles (subtle lift) and `focus-visible` outlines for keyboard accessibility.
  - _Browser check: clicking a gold star or ghost on the Sky dashboard opens that pact's detail page._


- [x] BUG-1. Fix empty check-in history on pact detail page
  - **Root cause A:** `rebuildCheckinList()` was called before `app.appendChild(detail)`, so `document.getElementById('checkin-list-<id>')` returned `null` and the rendered list was silently discarded. Fix: move `rebuildCheckinList()` to after `app.appendChild(detail)` in `renderPactDetail`.
  - **Root cause B:** `buildCheckInsUpTo` seeded all demo check-ins with `approved: true`, leaving nothing for the partner to approve. Fix: mark the last entry in the array as `approved: false` so the partner sees an Approve button immediately after Reset demo.
  - _Files changed: `js/app.js`_

- [x] BUG-2. Moon hidden behind sticky top bar on pact detail page
  - **Root cause:** `.pact-detail` had no top padding, and `#app`'s 32 px top padding was less than the sticky topbar's height (~56 px), causing the moon SVG to slide under the bar.
  - Fix: add `padding-top: var(--space-6)` to `.pact-detail` in `css/styles.css` so the moon always starts below the header.
  - _Files changed: `css/styles.css`_

- [x] T1. Navigation — app name link and Sky nav link with active highlight
  - In `renderTopBar()`, wrap the "Haunted Promises" title text in an `<a href="#sky">` anchor instead of a plain `<span>`.
  - Add a "Sky" anchor link (href `#sky`) in the right side of the top bar, immediately before the existing "Ledger" link.
  - After every render, compare `location.hash` (treating `''` and `'#sky'` as the same) to the href of each nav link and add class `topbar-nav--active` to the matching link.
  - In `css/styles.css`, style `.topbar-nav--active` with a bottom border or similar highlight using `--color-moonlight`.
  - _Browser check: "Haunted Promises" is clickable and navigates to #sky; the Sky link appears in the top bar; whichever page is active, that link is highlighted._

- [x] T2. Optional "Title" field on Make a Pact form; show on moon cards, pact detail, and certificate
  - Add an optional "Title" input (max 40 characters) as the first field on the Make a Pact form, above the Goal field, labelled "Title (optional)".
  - On submission, include `title` in the saved pact object (empty string if blank).
  - In `buildMoonCard()`, if `pact.title` is non-empty, show it above the goal text in a `.moon-card__title` element styled slightly larger/bolder.
  - In `renderPactDetail()`, if `pact.title` is non-empty, show it as a subtitle beneath the main goal heading.
  - In `renderCertificate()`, if `pact.title` is non-empty, add it to the details table.
  - In `initDemoData()`, give each demo pact a short title (e.g. "Morning Pages", "Daily Run", "Evening Read").
  - Old pacts without a title field simply show nothing extra (empty string is falsy).
  - _Browser check: moon cards for demo pacts show a title above the goal; pact detail and certificate show the title; a manually created pact with no title still renders correctly._

- [x] T3. Missed check-in banner on Sky page
  - At the top of `renderSky()`, before the header row, check whether the active user has any active pact (as creator) where today (the app date) has no check-in entry.
  - If so, find the first such pact and render a soft banner `<div class="sky-banner">` with the text "Mist is gathering… you haven't checked in today." and an `<a>` link to `#pact/<id>` with text "Check in now".
  - In `css/styles.css`, style `.sky-banner` using `--color-mist` background, `--color-ghost` text colour, rounded corners, and gentle padding. No animation.
  - Only show the banner when the pact has already started (appDate >= pact.startDate).
  - _Browser check: on first load as Ada (who has an active in-progress pact), the banner is visible; after checking in for today, the banner disappears on next Sky render._

- [x] T4. Consecutive approved check-in streak on Pact Detail
  - After the metadata grid in `renderPactDetail()`, compute the current streak: count the longest consecutive tail of days (ending on the most recent approved check-in date that is <= appDate) where every day has an approved check-in.
  - Display the streak as a small `<div class="streak-banner">` reading "X day kept in a row" (singular) or "X days kept in a row" (plural). If streak is 0, show nothing.
  - In `css/styles.css`, style `.streak-banner` with `--color-gold` text and a subtle left border.
  - _Browser check: the kept demo pact shows a streak matching its run of consecutive check-ins; a pact with no approved check-ins shows no streak banner._

- [x] T5. Total pledged to Candlelight Fund on Ledger page
  - In `renderLedger()`, compute the sum of `amount` for all ledger entries (paid or unpaid) where `penaltyReceiver === 'charity'`.
  - If that total is greater than zero, render a line below the unpaid total reading "X pledged to Candlelight Fund" (formatted with ₦), styled with `--color-gold` text.
  - _Browser check: the Ledger page shows the Candlelight Fund total if any charity-receiver pact is broken; it is absent when no such entries exist._

- [x] T6. Realistic demo check-in notes; most recent in-progress check-in left Pending
  - In `buildCheckInsUpTo()` / demo data, give each check-in a short realistic note such as "Wrote before work ☕", "Quick session before dinner 📖", or "Laced up and went 🏃".
  - The most recent check-in for the in-progress pact (and for the kept pact) must already be `approved: false` (pending) so the partner immediately sees an Approve button after Reset demo (this was partially done in BUG-1; ensure the notes are now also added).
  - Assign notes to all check-ins in the kept pact's `buildCheckIns()` call as well (use a small rotating array of notes so each day has a distinct realistic string).
  - _Browser check: opening the in-progress pact detail as Ada shows check-ins with real notes; switching to Chidinma shows an Approve button on the most recent pending check-in._

- [x] T7. Welcome / user-select screen on first visit and after Reset demo
  - In the bootstrap (DOMContentLoaded), after `initDemoData()` but before `renderTopBar()` / `router()`, call `maybeShowWelcome()`.
  - `maybeShowWelcome()`: if `store.read('activeUser')` is null (i.e. no user has been chosen yet this session — including after a Reset demo), replace `#app` with the welcome screen and return `true`; otherwise return `false`.
  - The welcome screen renders two user cards (one per demo user), each with the user's name in `--font-heading`, a small ghost or moon icon, and a subtle card border. Clicking a card calls `store.setActiveUser(id)`, then `renderTopBar()`, then `navigate('#sky')`.
  - Heading: "Who's checking in tonight?" in Cormorant Garamond. No password field.
  - In `css/styles.css`, add `.welcome-screen`, `.user-card`, and `.user-card:hover` styles consistent with the Moonlit Mist palette.
  - In `store.resetDemo()`, do NOT call `setActiveUser` — clearing all `hp:` keys is sufficient; the reload will trigger the welcome screen.
  - _Browser check: on first load (or after Reset demo) the welcome screen appears before the top bar; choosing Ada sets the active user and goes to Sky; the top bar now shows "Ada Okafor"._

- Tasks marked with `*` are optional and can be skipped for a faster MVP.
- Each task references specific requirements for traceability.
- Browser-check lines describe exactly what to look for after completing each task.
- Property tests use fast-check loaded via UMD CDN bundle (`<script src="https://cdn.jsdelivr.net/npm/fast-check/lib/bundle/fast-check.min.js"></script>`) — no npm required. After loading, `fc` is available as a global.
- All looping CSS animations live inside `@media (prefers-reduced-motion: no-preference)` so reduced-motion users see no drift or twinkle by default.
- Penalty amounts are always formatted with the ₦ symbol (e.g. ₦5,000).
- All files work when opened directly from the filesystem (`file://`) and when served from GitHub Pages. No local server, no build step, no npm required.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["3", "4"] },
    { "id": 3, "tasks": ["5"] },
    { "id": 4, "tasks": ["6"] },
    { "id": 5, "tasks": ["7.1"] },
    { "id": 6, "tasks": ["7.2"] },
    { "id": 7, "tasks": ["8"] },
    { "id": 8, "tasks": ["9"] },
    { "id": 9, "tasks": ["10.0"] },
    { "id": 10, "tasks": ["10.1", "10.2"] },
    { "id": 11, "tasks": ["11"] },
    { "id": 11, "tasks": ["12", "13"] },
    { "id": 12, "tasks": ["14"] },
    { "id": 13, "tasks": ["15"] },
    { "id": 14, "tasks": ["16"] },
    { "id": 15, "tasks": ["17", "18"] },
    { "id": 16, "tasks": ["19"] },
    { "id": 17, "tasks": ["20.0"] },
    { "id": 18, "tasks": ["20.1", "21"] },
    { "id": 19, "tasks": ["22"] },
    { "id": 20, "tasks": ["23"] },
    { "id": 21, "tasks": ["24"] },
    { "id": 22, "tasks": ["25"] },
    { "id": 23, "tasks": ["26.1", "26.2", "26.3", "26.4", "26.5"] }
  ]
}
```
