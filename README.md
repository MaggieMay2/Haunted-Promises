# Haunted Promises 🌙

A soft, moody accountability app where promises become moons — and broken ones drift into the mist.

**[✨ Live demo →](https://maggiemay2.github.io/Haunted-Promises/)**

---

## How to try it

1. **Reset demo** — if the app feels stale, open the browser console and call `localStorage.clear()`, then refresh. Fresh demo data loads automatically.
2. **Switch user** — tap the "Switch user" button in the top bar to see the app from a different person's perspective (great for watching the approval and ledger flows).
3. **Demo button** — the small moon icon labelled "Demo" in the top bar skips the app date ahead by one day, so you can watch moons wane, mist gather on missed check-ins, and debts appear in the Ledger without waiting.

---

## Features

- **Pact moons** — each promise is a moon that wanes as its deadline approaches; a full moon at the start, a thin crescent near the end.
- **Check-ins** — log a check-in with an optional note; your partner approves it.
- **Mist and ghosts** — a missed day drifts mist across the moon; a broken pact becomes a soft ghost that fades away once the debt is paid.
- **Constellation** — kept pacts become stars in a trophy row.
- **Ledger** — tracks who owes what, with one-tap "Mark as paid" and a running total.
- **Pact Certificate** — a printable, A4-ready certificate for every kept promise.
- **No server needed** — everything runs in the browser with `localStorage`.

---

## Built with Kiro

This project was built spec-first using [Kiro IDE](https://kiro.dev).

- **Spec-driven development** — features were written as structured specs (requirements → design → tasks) before any code was touched. Kiro's agent worked through the task list in order, checking requirements off as it went.
- **Steering files** — `style.md` kept every generated file on-theme (colours, typography, motion, copy) and `environment.md` told the agent the constraints of this machine (no terminal, file tools only, test by opening HTML in the browser).
- **Agent hook** — a hook fired after each file save to remind the agent to stay inside the spec scope and not add unrequested features.
- **Browser test runner** — tests live in `tests/tests.html` and run entirely in the browser, no Node required.

---

## Run locally

1. Clone or download the repo.
2. Double-click `index.html` — it opens straight in your browser, no build step needed.
3. To run the tests, double-click `tests/tests.html`.

That's it.

---

## What's next

- **Real accounts** — sign-in so pacts survive across devices and partners can actually be different people.
- **Payments** — integrate a payment link so settling a debt in the Ledger triggers a real transfer.
- **Reminders** — opt-in notifications that nudge you to check in before the moon gets too thin.
