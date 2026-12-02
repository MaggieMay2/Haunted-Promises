# Requirements Document

## Introduction

Haunted Promises is a browser-only accountability web app built for the Kiroween hackathon. Two users make time-bound pacts with each other, check in daily, and face a small financial penalty if they break a pact. The visual theme is a calm, moonlit night with soft drifting mist — haunting, never scary. All data lives in localStorage; there is no server, no login system, and no real payment processing. The app must run as static files on GitHub Pages.

## Glossary

- **App**: The Haunted Promises single-page web application.
- **User**: One of the two demo personas — Ada Okafor or Chidinma Eze.
- **Pact**: A time-bound commitment made by one User, witnessed by the other User (the Partner).
- **Partner**: The User who witnesses and approves check-ins for a given Pact.
- **Check-in**: A daily action by the Pact creator confirming progress, optionally with a short note.
- **Grace Days**: The number of days within the pact period (start date to deadline inclusive) that the creator is permitted to miss without breaking the pact.
- **Judgement**: The pure function that evaluates a completed Pact and determines whether it is Kept or Broken.
- **Kept Pact**: A Pact where Judgement determines the creator fulfilled the commitment.
- **Broken Pact**: A Pact where Judgement determines the creator did not fulfill the commitment.
- **Penalty**: The naira amount the Pact creator owes the Penalty Receiver if the Pact is Broken.
- **Penalty Receiver**: Either the Partner or "Candlelight Fund" charity; chosen when creating the Pact.
- **Ledger**: The page listing all outstanding and paid Penalty entries.
- **Ghost**: The visual representation of a Broken Pact — a soft, translucent wisp with two dark eyes.
- **Constellation**: The trophy row on the Sky dashboard showing stars for each Kept Pact.
- **App Clock**: The in-app date used for all time calculations, initialised to the real date and advanced by the Demo button.
- **Moon Phase**: The visual state of a Pact's moon icon, ranging from full moon (far from deadline) to thin crescent (near deadline).
- **Pact Certificate**: A printable summary page for a single Pact.
- **Sky Dashboard**: The main dashboard page showing all active Pacts, the Constellation, and the Mist row.
- **Ledger Page**: The page listing all Penalty entries with running totals and "Mark as paid" actions.

## Requirements

### Requirement 1: Dual-User Session Management

**User Story:** As a demo judge, I want to switch between Ada Okafor and Chidinma Eze without logging in, so that I can experience the app from both perspectives.

#### Acceptance Criteria

1. THE App SHALL initialise with Ada Okafor as the active User when no prior session exists in localStorage.
2. WHEN the active User is Ada Okafor and the "Switch user" button is activated, THE App SHALL set Chidinma Eze as the active User.
3. WHEN the active User is Chidinma Eze and the "Switch user" button is activated, THE App SHALL set Ada Okafor as the active User.
4. THE App SHALL persist the active User identity in localStorage so that a page reload restores the same active User.
5. THE Top_Bar SHALL display the active User's full name and the "Switch user" button on every page.

---

### Requirement 2: App Clock and Demo Time Control

**User Story:** As a demo judge, I want to advance the in-app date one day at a time, so that I can observe time-sensitive behaviour such as moon waning, missed check-ins, and Judgement without waiting.

#### Acceptance Criteria

1. THE App_Clock SHALL initialise to the real calendar date when no stored offset exists in localStorage.
2. THE App SHALL store the App Clock as a day offset from the real date in localStorage, so that a page reload restores the same App Clock value.
3. WHEN the "Skip ahead 1 day" Demo button is activated, THE App_Clock SHALL advance by exactly one calendar day.
4. THE Top_Bar SHALL display the current App Clock date on every page, updated immediately after each advance.
5. THE App SHALL use the App Clock date, not the real date, for all Judgement, Moon Phase, and check-in eligibility calculations.

---

### Requirement 3: Create a Pact

**User Story:** As a User, I want to create a new Pact with a goal, deadline, grace days, penalty, and Partner, so that I can commit to a goal with accountability.

#### Acceptance Criteria

1. THE Pact_Form SHALL collect: goal text, deadline date, grace days (non-negative integer), Partner (the other demo User), penalty amount in naira, and Penalty Receiver (Partner or Candlelight Fund).
2. WHEN the "Seal the pact" button is activated with all required fields valid, THE App SHALL save the new Pact to localStorage and navigate to the Sky Dashboard.
3. IF a required field is empty when "Seal the pact" is activated, THEN THE Pact_Form SHALL display an inline validation message for each empty field and SHALL NOT save the Pact.
4. IF the deadline date is earlier than or equal to the App Clock date when "Seal the pact" is activated, THEN THE Pact_Form SHALL display a validation message stating the deadline must be in the future and SHALL NOT save the Pact.
5. IF the penalty amount is not a positive whole number of naira (i.e. it is zero, negative, non-integer, or non-numeric) when "Seal the pact" is activated, THEN THE Pact_Form SHALL display a validation message stating the penalty must be a positive whole number and SHALL NOT save the Pact.
6. THE Pact_Form SHALL display the penalty amount using the ₦ symbol (e.g. ₦5,000).
7. THE App SHALL record the active User as the Pact creator and the selected User as the Partner at the moment of sealing.

---

### Requirement 4: Daily Check-in

**User Story:** As a Pact creator, I want to record a daily check-in with an optional note on my Pact, so that I can demonstrate ongoing progress to my Partner.

#### Acceptance Criteria

1. THE Pact_Detail_Page SHALL display a "Check in" button and an optional note text field when the active User is the Pact creator and the Pact is active.
2. WHEN the "Check in" button is activated, THE App SHALL record the check-in with the App Clock date and the note text (if any) and SHALL display the toast "The moon remembers."
3. IF the active User has already checked in on the current App Clock date for a given Pact, THEN THE Pact_Detail_Page SHALL disable the "Check in" button for that Pact for the remainder of that App Clock day.
4. THE Pact_Detail_Page SHALL display all previous check-ins for the Pact in reverse chronological order, showing date and note.
5. WHILE a Pact is active, THE App SHALL mark any App Clock date with no check-in recorded as a missed day once that date has passed.

---

### Requirement 5: Partner Approval of Check-ins

**User Story:** As a Partner, I want to approve my partner's check-ins, so that I can confirm their progress is genuine.

#### Acceptance Criteria

1. THE Pact_Detail_Page SHALL display an "Approve" button beside each unapproved check-in when the active User is the Partner for that Pact.
2. WHEN the "Approve" button for a check-in is activated, THE App SHALL mark that check-in as approved and SHALL remove the "Approve" button for that check-in.
3. THE Pact_Detail_Page SHALL visually distinguish approved check-ins from unapproved check-ins.

---

### Requirement 6: Judgement

**User Story:** As a User, I want the app to automatically determine whether a Pact is Kept or Broken after the deadline, allowing for grace days, so that outcomes are fair and consistent.

#### Acceptance Criteria

1. THE Judgement_Function SHALL be a pure function that accepts a Pact record and an evaluation date, and returns one of three values: "active", "kept", or "broken".
2. WHEN the evaluation date is on or before the Pact deadline, THE Judgement_Function SHALL return "active".
3. WHEN the evaluation date is after the Pact deadline, THE Judgement_Function SHALL count the number of days from the Pact start date to the deadline (inclusive) that have no approved check-in. This count is the Missed Days.
4. IF Missed Days is less than or equal to Grace Days, THEN THE Judgement_Function SHALL return "kept".
5. IF Missed Days is greater than Grace Days, THEN THE Judgement_Function SHALL return "broken".
6. THE App SHALL apply the Judgement_Function to every Pact on each App Clock advance and on each page load, and SHALL update each Pact's stored status accordingly.
7. THE Judgement_Function SHALL have a dedicated unit test file (tests/judgement.test.js) covering: "active" when evaluation date is on the deadline; "active" when evaluation date equals the start date; "kept" when missed days equal grace days exactly; "kept" when missed days are less than grace days; "broken" when missed days exceed grace days; a pact with 0 grace days that has no missed days (returns "kept"); a pact with 0 grace days that has 1 missed day (returns "broken").
8. THE App SHALL also include tests/tests.html — a self-contained browser test runner that executes all judgement tests and displays each test name, result (PASS/FAIL), and an overall summary on screen, with no terminal or npm required to run.

---

### Requirement 7: Sky Dashboard

**User Story:** As a User, I want a visual dashboard of all my Pacts shown as moons, so that I can see at a glance the state of each commitment.

#### Acceptance Criteria

1. THE Sky_Dashboard SHALL display each Pact as a moon card in a grid layout, showing: goal text, Partner name, days remaining (or days overdue), and Moon Phase icon.
2. THE Moon_Phase_Icon SHALL render as a full moon when the Pact start date equals the App Clock date, and SHALL wane to a thin crescent as the App Clock date approaches the deadline.
3. WHEN the most recent App Clock day has no check-in recorded for a Pact, THE Moon_Phase_Icon SHALL render with a mist overlay and a dimly flickering effect.
4. THE Sky_Dashboard SHALL display a "Constellation" row below the moon grid containing one star icon per Kept Pact, labelled with the Pact goal.
5. THE Sky_Dashboard SHALL display a "Mist" row below the Constellation row containing one Ghost per Broken Pact, labelled with the Pact goal.
6. THE Sky_Dashboard SHALL display a "Make a pact" button in the top-right of the content area.
7. THE Sky_Dashboard SHALL show only Pacts where the active User is either the creator or the Partner.

---

### Requirement 8: Ghost and Mist Visuals for Broken Pacts

**User Story:** As a User, I want broken pacts to appear as softly drifting ghosts, so that the emotional weight of a broken promise is conveyed gently.

#### Acceptance Criteria

1. THE Ghost SHALL render as a soft, translucent wisp shape with two dark eyes, using the ghost violet colour (#A99BE8).
2. THE Ghost SHALL drift slowly in a 2–6 second looping animation.
3. WHERE the user's device has prefers-reduced-motion enabled, THE App SHALL disable the drifting animation and display the Ghost as a static image.
4. THE Ledger_Page SHALL display each Broken Pact penalty entry as a Ghost card until it is marked as paid.
5. WHEN a penalty entry is marked as paid, THE Ghost_Card SHALL play a fade-upward animation and display the text "The ghost is at rest."
6. WHERE the user's device has prefers-reduced-motion enabled, THE App SHALL skip the fade-upward animation and immediately display "The ghost is at rest."

---

### Requirement 9: Ledger

**User Story:** As a User, I want a Ledger page listing all penalty obligations from Broken Pacts, so that I can track what is owed and to whom.

#### Acceptance Criteria

1. THE Ledger_Page SHALL display a running total of all unpaid penalties at the top of the page, formatted as ₦X,XXX.
2. THE Ledger_Page SHALL display one entry per Broken Pact in the format "[Debtor full name] owes [Creditor full name] ₦X,XXX" for Partner-receiver pacts, or "₦X,XXX pledged to Candlelight Fund" for charity-receiver pacts.
3. THE Ledger_Page SHALL display a "Mark as paid" button on each unpaid entry.
4. WHEN "Mark as paid" is activated for an entry, THE App SHALL record the entry as paid in localStorage and SHALL trigger the Ghost fade-upward animation with the text "The ghost is at rest."
5. THE Ledger_Page SHALL display paid entries with the "The ghost is at rest." label and without the "Mark as paid" button.
6. THE Ledger_Page SHALL show only entries relevant to the active User (entries where the active User is either the debtor or the creditor).

---

### Requirement 10: Pact Certificate

**User Story:** As a User, I want a printable certificate for a Pact, so that I can share or archive a formal record of my commitment.

#### Acceptance Criteria

1. THE Pact_Certificate_Page SHALL display: both parties' full names and roles (creator / partner), goal text, start date, deadline, duration in days, check-in frequency commitment, grace days, penalty amount and Penalty Receiver.
2. THE Pact_Certificate_Page SHALL include an emergency clause stating the Partner may pause or extend the Pact for illness, bereavement, or hospital admission.
3. THE Pact_Certificate_Page SHALL include signature lines for each party with space for name and date.
4. THE Pact_Certificate_Page SHALL display the footer text: "A personal accountability agreement, not a legally binding contract."
5. THE Pact_Certificate_Page SHALL use a white background, dark text, and a moon-and-mist header graphic, with no animations.
6. THE Pact_Certificate_Page SHALL fit on a single A4 page when printed via the browser's native Print function (Save as PDF).
7. THE Pact_Detail_Page SHALL display a "Pact Certificate" button at the bottom of the page that navigates to the Pact Certificate Page for that Pact.

---

### Requirement 11: Preloaded Demo Data

**User Story:** As a demo judge, I want the app to open with representative data already populated, so that I can explore all features immediately without manual setup.

#### Acceptance Criteria

1. THE App SHALL initialise localStorage with demo data on first load when no existing "haunted-promises" data key is found.
2. THE Demo_Data SHALL compute all Pact dates relative to the App Clock date at the time of initialisation (the real date on first load), so that the demo remains meaningful when opened weeks later. For example: the in-progress pact starts 3 days before the App Clock date and ends 5 days after; the kept pact starts 10 days before the App Clock date and ended 2 days before; the broken pact starts 8 days before the App Clock date and ended 1 day before.
3. THE Demo_Data SHALL include one Kept Pact: Ada Okafor is creator, Chidinma Eze is Partner; all check-ins within the pact period are present and approved; Judgement returns "kept".
4. THE Demo_Data SHALL include one Broken Pact: Chidinma Eze is creator, Ada Okafor is Partner; enough check-ins are missing that Judgement returns "broken"; an unpaid penalty entry exists in the Ledger.
5. THE Demo_Data SHALL include one in-progress active Pact: Ada Okafor is creator, Chidinma Eze is Partner; some check-ins are recorded (for days before the App Clock date) and some days still remain.
6. THE App SHALL display a "Reset demo" button (small, clearly labelled) in the top bar or footer on every page. WHEN the "Reset demo" button is activated, THE App SHALL clear all data from localStorage and reload the page, which will re-initialise the demo data fresh.

---

### Requirement 12: Visual Design and Accessibility

**User Story:** As a user, I want the app to look and feel like the Moonlit Mist theme with accessible contrast, so that it is both beautiful and usable.

#### Acceptance Criteria

1. THE App SHALL use the night-sky background gradient (#0B1026 to #1B2550) on every page.
2. THE App SHALL use Cormorant Garamond (from Google Fonts) for all headings and Inter (from Google Fonts) for all body text and buttons, at a 16px base size.
3. THE App SHALL meet WCAG AA contrast ratio requirements for all text and interactive element labels against their backgrounds.
4. THE App SHALL use transition durations of 300ms for page and state transitions and 2–6 second loops for mist and Ghost drift animations.
5. WHERE the user's device has prefers-reduced-motion enabled, THE App SHALL disable all looping drift and twinkling animations while keeping 300ms state transitions.
6. THE App SHALL be functional and visually correct at a minimum viewport width of 380px (mobile-first layout).
7. THE App SHALL render all interactive buttons and touch targets at a minimum height of 44px.
8. THE App SHALL display star icons in the "Constellation" row using the starlight gold colour (#F5D98B). THE App SHALL display Ghost cards in the "Mist" row using the ghost violet colour (#A99BE8).

---

### Requirement 13: Static Deployment and Data Persistence

**User Story:** As a hackathon organiser, I want the app to run as static files on GitHub Pages with no server, so that it is easy to judge and share.

#### Acceptance Criteria

1. THE App SHALL consist solely of HTML, CSS, and JavaScript files with no build step required to run.
2. THE App SHALL store all state — active User, App Clock offset, Pacts, check-ins, and Ledger entries — exclusively in the browser's localStorage under a consistent key namespace.
3. THE App SHALL function fully offline after initial page load (excluding Google Fonts, which may degrade gracefully to system fonts).
4. IF localStorage is unavailable, THEN THE App SHALL display an error message and SHALL NOT attempt to write to localStorage.
5. THE App SHALL load correctly when served from a subdirectory URL path, as is standard for GitHub Pages project sites.
