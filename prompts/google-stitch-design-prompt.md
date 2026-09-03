# Google Stitch prompt — FuelUp Mini App design

Stitch generates screen designs, not wired apps. Paste the **Design system** block first, then generate the six screens using the numbered prompts (one at a time usually gives tighter results). Re-paste the design system at the top of any screen prompt if Stitch drifts.

Sample content matches the live API's real values, so porting into React is a data swap rather than a redesign.

Six screens total. Every other state is an inline state, a sheet, or an overlay — not a new screen.

---

## Design system (paste this first)

Design a mobile app called **FuelUp** — a Mini App that runs **inside the MTN MoMo wallet**. It lets someone send money that can only be spent on fuel. It must look and feel like a native screen of the MoMo app itself, not a separate product.

**Canvas:** 390 × 844 mobile screens.

**Follow the MoMo app's layout language:**
- A large **MTN-yellow `#FFCC00` hero area at the top** of the main screen, with near-black text on it, carrying the balance. This yellow hero is the signature MoMo look — lead with it.
- **The balance is the loudest element on the screen**, in large near-black type, always formatted `R300.15`.
- A row of **circular quick-action buttons** beneath the hero — filled circular icon with a short label underneath, MoMo-style.
- A **transaction-style list** below on a light background: each row is a left circular icon, a title, a muted subtitle, and a right-aligned amount.
- A fixed **bottom navigation bar** with 3 items, active item in yellow.

**Palette**
- Primary: MTN yellow `#FFCC00` — hero area, primary buttons, active nav
- Ink: near-black `#141414` — text, dark backdrops, and all text sitting on yellow
- Surface: white `#FFFFFF` — cards, sheets, rows
- Muted: warm grey `#F4F4F4` — page background, dividers
- Success: teal `#0F766E` — confirmations, redeemed badges
- Danger: a restrained red, failures only

**Rules**
- Near-black text on yellow. Never white text on yellow, never yellow text on white.
- Clean geometric sans (Inter or similar). Amounts always `R` with two decimals.
- Rounded cards 12–16px, soft shadows, generous padding.
- Touch targets minimum 48px — used one-handed at a petrol pump, readable in direct sunlight.
- Clean and trustworthy, not playful. This is a payments product.

---

## Screen 1 — Login (one screen, every role uses it)

There is only one login screen for all users — customers and petrol-station attendants alike. No role picker, no tabs, no "I am a merchant" option.

Near-black `#141414` full-bleed screen. Centred **FuelUp** wordmark in white with a small fuel-drop glyph in MTN yellow. Directly beneath, in small muted letter-spaced uppercase: **BUILD AT MAXIMUM VELOCITY** — subtle and secondary, a hackathon lockup, not a headline.

Lower third: a white rounded sheet rising from the bottom with a single large phone-number input labelled "Your MoMo number", placeholder `082 123 4567`, and a full-width MTN-yellow button reading **Continue**. Small muted helper text: "No password needed for the demo."

---

## Screen 2 — Home (the customer's only main screen)

The MoMo-style home. Warm grey `#F4F4F4` page background.

**Top:** a large MTN-yellow `#FFCC00` hero panel with rounded bottom corners. Inside, in near-black: a small label "Fuel balance", and beneath it `R300.15` in very large bold type — the loudest element on the screen. A small teal **FUEL ONLY** pill sits in the corner of the hero.

**Beneath the hero, overlapping it slightly:** a row of two circular quick-action buttons on white circles with near-black icons — **Send fuel** and **My QR** — each with a short label underneath.

**Below, on warm grey, two sections in one scroll:**

Section header "My fuel". Two white transaction-style rows:
- Circular yellow icon · **Nomsa Dlamini** · muted subtitle "For your trip home" · right-aligned `R300.00`
- Circular yellow icon · **Nomsa Dlamini** · muted subtitle "For your trip home" · right-aligned `R0.15`

Section header "Sent". Two white rows:
- Circular grey icon · **082 987 6543** · muted subtitle "Fully redeemed" · right-aligned `R500.00`, with one row expanded to reveal a small nested timeline beneath it: teal dot · `Engen Soweto` · `14:32` · `R300.00`, and teal dot · `Engen Soweto` · `14:05` · `R200.00`
- Circular grey icon · **082 987 6543** · muted subtitle "Not yet redeemed" · right-aligned `R0.15`

**Fixed bottom navigation** with three items: **Home** (active, yellow), **My QR**, **Activity**.

---

## Screen 3 — Send fuel (bottom sheet over Home)

A white rounded bottom sheet covering roughly three-quarters of the screen, with Home dimmed behind it and a small drag handle at the top.

Title "Send fuel". Contents:
- Phone number input, placeholder `082 987 6543`
- A very large centred amount display reading `R500.00` — the biggest element in the sheet
- A row of four quick-pick chips: `R50`, `R100`, `R200`, `R500`, with `R500` selected (yellow fill, near-black text) and the rest muted grey
- A short message input containing "For your trip home", with muted helper text "Letters and numbers only"
- Full-width MTN-yellow button **Send fuel credit**
- Beneath it, a tiny teal lock icon with the caption "Locked to fuel — can't be spent on anything else"

Also show **the same sheet in its waiting state** as a second variant: the form content replaced by a centred yellow circular progress ring around a phone icon, the headline **Confirm on your phone**, muted body text "We've sent a MoMo PIN request to 082 987 6543", the amount `R500.00` in large near-black type, and a small countdown chip reading "Waiting… 42s".

---

## Screen 4 — My QR (full screen)

The most important screen — it gets held up to an attendant at a pump, in daylight.

Near-black `#141414` full-bleed background with a close chevron top-left. A large white rounded card fills most of the screen, containing a big high-contrast black-on-white QR code with generous white quiet-space margin. The QR is the dominant object.

Inside the card beneath the QR: a small muted label "Available to redeem" and the amount `R300.00` in very large near-black type.

Under the card, on the dark background: muted grey text "Show this to the attendant", a small monospace chip reading `…16acf`, and a teal **FUEL ONLY** pill.

If the customer holds several vouchers, small dot indicators at the bottom suggest horizontal swiping between them. No bottom navigation — this is a focused full-screen view.

---

## Screen 5 — Scanner (the attendant's only main screen)

The petrol-station attendant sees this immediately after logging in with the same login screen. No bottom navigation anywhere in the attendant experience.

Near-black background. A slim header with a small yellow store glyph, the merchant name **Engen Soweto** in white, and a muted "Attendant" label beneath it.

The body is a live camera viewfinder filling most of the screen, with a square scanning reticle outlined in MTN yellow with rounded corner brackets, the area outside the reticle dimmed. Centred beneath the reticle in white: "Scan the customer's FuelUp code".

At the bottom, a low-emphasis ghost button: **Enter code manually**.

---

## Screen 6 — Charge (bottom sheet over the Scanner)

A white rounded bottom sheet over the dimmed scanner, with a drag handle.

At the top, a small teal chip reading "Code scanned". Then a muted label "Amount to charge" and a large near-black amount display reading `R200.00` — the biggest element in the sheet. Beneath it, a large numeric keypad (0–9, decimal point, backspace) with generous spacing and clear pressed states. Fixed at the bottom, a full-width MTN-yellow button: **Charge R200.00**.

Show **three additional variants of this same sheet**, so all outcomes resolve here without leaving the scanner:

**A — Success, balance remains.** Keypad replaced by a large teal `#0F766E` checkmark, the headline **Payment received**, `R200.00` in the largest type, a white sub-card showing `Engen Soweto` · `14:05`, and a highlighted row "Remaining on voucher — `R300.00`" with the remaining amount in teal. Yellow button **Scan next**.

**B — Success, voucher fully spent.** Same as A, but the remaining row is replaced by a teal pill reading **VOUCHER FULLY REDEEMED**, showing `R300.00` as the amount charged.

**C — Amount too high.** A restrained red alert badge, headline **Not enough balance**, body "This voucher only has R300.00 available", with the keypad still visible so the amount can be corrected. Yellow button **Change amount**, ghost button **Scan next**.
