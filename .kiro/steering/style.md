---
inclusion: always
---

# Style guide: Moonlit Mist

## Mood
Calm, quiet and a little eerie: a still night under a silver moon, with soft fog drifting low. Haunting, never scary or gory. No graveyards, tombstones, skulls, blood or pumpkins.

## Core images
- Each pact is a moon that wanes as its deadline gets closer (full moon at the start, thin crescent near the end).
- A missed check-in makes mist drift across the moon and the moon flickers dimly.
- A kept pact becomes a bright star in the "Constellation" (trophy area).
- A broken pact becomes a mist ghost: a soft, translucent wisp with two dark eyes that drifts slowly. When paid, it fades upward and "rests."

## Colours
- Night sky background: #0B1026 (subtle gradient to #1B2550 at the top)
- Card / panel: #141C3A with 1px border rgba(200, 214, 255, 0.12)
- Moonlight (primary accent, buttons): #E6ECFF
- Silver text: #C8D3F0; muted text: #8C98BD
- Mist: rgba(220, 228, 255, 0.15)
- Starlight gold (kept / success): #F5D98B
- Ghost violet (broken / warning): #A99BE8
- Danger (errors only): #E88B9B
- All text must meet WCAG AA contrast.

## Typography
- Headings: "Cormorant Garamond" (Google Fonts), semibold
- Body and buttons: "Inter" (Google Fonts), 16px base
- Naira always written like ₦5,000

## Motion
- Slow and soft: 2–6 second loops for mist and ghost drift; 300ms for transitions.
- A few faint twinkling stars and a slow fog layer at the bottom of the screen.
- Respect prefers-reduced-motion: turn off drifting and twinkling.

## Layout and pages
- Top bar (every page): app name and current app date on the left; on the right: current user's name, "Switch user" button, then "Skip ahead 1 day" button (small moon icon, labelled "Demo").
- Sky (dashboard): grid of pact moons showing goal, partner, days left, moon phase. Below: "Constellation" row of stars (kept) and "Mist" row of ghosts (broken). "Make a pact" button top right of the content area.
- Make a pact: single-column form, "Seal the pact" button at the bottom.
- Pact detail: moon at top; check-in button and note box below; check-in history; partner's "Approve" buttons beside pending check-ins; "Pact Certificate" button at the bottom.
- Ledger: list of entries like "Chidinma Eze owes Ada Okafor ₦5,000", each with "Mark as paid", and a running total at the top. Paid items show the ghost fading away.
- Pact Certificate (print page): white background, dark text, small moon-and-mist header, no animations, fits on A4.
- Mobile first: works on a 380px-wide screen. Buttons at least 44px tall.

## Words and tone
Gentle and poetic, short sentences:
- Check-in done: "The moon remembers."
- Missed day: "Mist is gathering…"
- Kept: "A new star joins your sky."
- Broken: "Your promise drifts into the mist."
- Paid: "The ghost is at rest."
Buttons stay plain and clear ("Check in", "Approve", "Mark as paid").