---
name: FuelUp MoMo Mini-App
colors:
  surface: '#fbf8ff'
  surface-dim: '#dad9e3'
  surface-bright: '#fbf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f4f2fd'
  surface-container: '#eeedf7'
  surface-container-high: '#e8e7f1'
  surface-container-highest: '#e3e1ec'
  on-surface: '#1a1b22'
  on-surface-variant: '#4e4632'
  inverse-surface: '#2f3038'
  inverse-on-surface: '#f1effa'
  outline: '#80765f'
  outline-variant: '#d2c5ab'
  surface-tint: '#745b00'
  primary: '#745b00'
  on-primary: '#ffffff'
  primary-container: '#ffcc00'
  on-primary-container: '#6f5700'
  inverse-primary: '#f1c100'
  secondary: '#5f5e5e'
  on-secondary: '#ffffff'
  secondary-container: '#e2dfde'
  on-secondary-container: '#636262'
  tertiary: '#006a63'
  on-tertiary: '#ffffff'
  tertiary-container: '#8be1d7'
  on-tertiary-container: '#00655e'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffe08b'
  primary-fixed-dim: '#f1c100'
  on-primary-fixed: '#241a00'
  on-primary-fixed-variant: '#584400'
  secondary-fixed: '#e5e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1c1b1b'
  on-secondary-fixed-variant: '#474646'
  tertiary-fixed: '#9cf2e8'
  tertiary-fixed-dim: '#80d5cb'
  on-tertiary-fixed: '#00201d'
  on-tertiary-fixed-variant: '#00504a'
  background: '#fbf8ff'
  on-background: '#1a1b22'
  surface-variant: '#e3e1ec'
typography:
  display-currency:
    fontFamily: inter
    fontSize: 40px
    fontWeight: '800'
    lineHeight: 48px
    letterSpacing: -0.03em
  display-currency-mobile:
    fontFamily: inter
    fontSize: 32px
    fontWeight: '800'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: inter
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: inter
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: inter
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.04em
  label-sm:
    fontFamily: inter
    fontSize: 10px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.06em
  fuel-code:
    fontFamily: inter
    fontSize: 24px
    fontWeight: '800'
    lineHeight: 32px
    letterSpacing: 0.15em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  touch-min: 48px
  touch-lg: 56px
  space-xxs: 4px
  space-xs: 8px
  space-sm: 12px
  space-md: 16px
  space-lg: 20px
  space-xl: 24px
  space-2xl: 32px
  space-3xl: 40px
  margin-screen: 16px
  gutter: 12px
---

## Brand & Style

The design system powers an ultra-reliable, high-utility mini-app nested within the mobile money ecosystem, crafted specifically for direct forecourt fuel purchases across South Africa. 

### Brand Personality & Philosophy
- **Forecourt Pragmatism:** Designed for high-glare forecourt sunlight, one-handed mobile grip while seated in a vehicle or standing beside a pump, and high-stakes financial immediacy.
- **Uncompromised Utility:** Zero decorative noise. The interface prioritizes instant biometric validation, clear balance delineation between primary mobile money balances and ring-fenced fuel vouchers, and immediate pump-attendant payment scans.
- **Trust & Closeness:** Reassuring, institutional reliability anchored by high-visibility yellow and deep ink tones.

### Design Movement
**Modern Utility & Sunlight-Optimized High-Contrast:** Blends the streamlined modularity of native fintech super-apps with industrial clarity. Large optical touch targets, crisp structural contours, and high-chroma signals ensure immediate readability under harsh ambient daylight.

## Colors

The palette is tuned for legibility, tactile utility, and instant forecourt recognition. It pairs high-luminance brand yellow with near-black ink to maintain maximum contrast ratios under outdoor conditions.

### Palette Strategy
- **Primary (`#FFCC00`):** The signature brand yellow. Reserved for high-value transactional surfaces: hero balance card headers, primary confirmation triggers, active navigation markers, and dynamic QR scanner reticles. High-contrast ink text (`#141414`) is strictly enforced over this color.
- **Ink / On-Primary (`#141414`):** Deep near-black. Used for primary typographic anchors, hero financial figures, dark-mode action sheets, and forecourt night-mode accents.
- **Surface (`#FFFFFF`):** Pure white for core elevated layers, payment cards, station selector drawers, and transaction receipts.
- **Muted Background (`#F4F4F4`):** Soft neutral base layer that prevents glare fatigue and clearly frames white card modules and structural dividers.
- **Tertiary / Success Accent (`#0F766E`):** Saturated deep teal. Identifies positive status flows, successful pump authorizations, forecourt fuel-only restrictions, and verified station partner seals.
- **Danger (`#DC2626` base, `#EF4444` surface):** Controlled crimson reserved strictly for insufficient funds, pump disconnects, or invalid QR scans.

### Application Rules
- Never use white text over primary yellow. All glyphs, copy, and icons rendered on primary yellow must use Ink (`#141414`).
- Maintain a minimum contrast ratio of 7:1 for all financial numeric readouts against card backdrops.

## Typography

Typography centers entirely on Inter to ensure total geometric balance, wide cross-platform performance within the host container, and open counters for rapid legibility.

### Financial Readout Formatting
- South African Rand amounts must always display as `R300.15` (no space between currency symbol and value; two decimal places anchored with a dot).
- The currency symbol (`R`) is scaled down optically to 75% height of the numeric value, vertically aligned to the baseline of the balance numerals.
- Large currency figures utilize tabular numbers (`tnum`) to eliminate layout jitter when real-time fuel metering or balance polling occurs.

### Hierarchy & Legibility
- Critical forecourt scan digits and pump authorization tokens use `fuel-code` typography with expanded letter-spacing (`0.15em`) for effortless manual entry by forecourt attendants when scanning fails.

## Layout & Spacing

The layout is built around mobile-first utility, designed for compact webview runtimes inside native super-apps.

### Structural Flow
- **Base Grid:** An 8pt base grid governing padding, heights, and module margins, supplemented with 4pt micro-increments for compact badges and indicators.
- **Screen Margins:** Fixed 16px lateral padding on mobile screens up to 480px width, expanding to 24px on tablet viewports. Max readable container width is constrained to 540px centered for larger devices.
- **Vertical Stack Rhythm:** Action-driven screens enforce a bottom-docked interactive zone (sticky thumb area) housing primary validation buttons, leaving the top viewport zone for glanceable wallet balances and pump status indicators.
- **Forecourt Touch Ergonomics:** Minimum interactive hit targets measure 48px × 48px, with major payment confirmation CTAs set to a prominent 56px height.

## Elevation & Depth

Visual hierarchy uses crisp tonal layers and soft ambient shadows to create distinct physical sheets optimized for bright forecourt lighting.

### Depth Hierarchy
- **Level 0 (Canvas Base):** Flat `#F4F4F4`. Neutral viewport background.
- **Level 1 (Card & Module Layer):** Pure `#FFFFFF` resting on `#F4F4F4`. Elevated using a subtle ambient shadow: `0px 2px 8px rgba(20, 20, 20, 0.04)`, combined with a 1px soft border in `rgba(20, 20, 20, 0.06)`. This low-contrast rim ensures definition even when the screen is viewed in direct sunlight.
- **Level 2 (Active Interactive Cards & Hero Balance):** Elevated panels and brand hero banners. Layered with `0px 8px 24px rgba(20, 20, 20, 0.08)`.
- **Level 3 (Bottom Sheets & Forecourt QR Presentation):** Slides up from the bottom boundary. Uses `0px -8px 32px rgba(20, 20, 20, 0.16)` to clearly segment transactional authorization modals from background context.
- **Backdrop Scrim:** Modal dismiss overlays use `#141414` at 60% opacity with a hardware-accelerated 4px backdrop blur.

## Shapes

The design system maintains a modern, rounded architectural structure (Scale 2), balancing high-density transaction clarity with a friendly, welcoming consumer feel.

### Corner Radii Guidelines
- **Small Controls & Chips (`rounded-sm` / 8px):** Category indicators, fuel type selector pills, and status tags.
- **Standard Cards & Interactive Buttons (`rounded-md` / 12px to 16px):** Primary transactional cards, input fields, payment method toggles, and main action triggers.
- **Surfaces & Drawers (`rounded-lg` / 20px to 24px):** Hero balance modules and top corners of bottom payment drawers.
- **Pills & Floating Indicators (`rounded-full` / 9999px):** Vouchers, pump countdowns, and verification badges.

## Components

### Buttons
- **Primary CTA:** Background `#FFCC00`, text `#141414`, font weight 700. Min-height 56px, corner radius 16px. Under press states, transitions to `#E6B800` without shift.
- **Secondary CTA:** Background `#141414`, text `#FFFFFF`, font weight 600. Min-height 48px, corner radius 14px.
- **Ghost / Forecourt Cancel:** Transparent background, 1.5px border `#141414`, text `#141414`. Min-height 48px.

### Cards & Hero Modules
- **Hero Balance Banner:** Solid `#FFCC00` background, 20px radius, inner padding 24px. Displays the dedicated fuel budget using `display-currency` (`R300.15`) in `#141414`. Features a discreet secondary sub-indicator showing the linked primary wallet balance.
- **Station & Partner Cards:** `#FFFFFF` background, 16px radius, 1px border `rgba(20, 20, 20, 0.08)`, 16px internal padding. Includes forecourt station logo lockup, distance, and real-time status.

### Fuel Tags & Restriction Chips
- **"FUEL ONLY" Pill:** Background `#0F766E`, text `#FFFFFF`, 10px uppercase bold typography (`label-sm`), 9999px pill radius, padding 4px 10px. Confirms ring-fenced spending limits to forecourt attendants.
- **Fuel Type Filters:** 9999px pill containers with `#FFFFFF` background, 1px border `#E4E4E7`, active state shifts to `#141414` background with `#FFFFFF` text.

### Inputs & Financial Keypads
- **Amount Input Field:** 56px height, 12px radius. Background `#FFFFFF`, 1.5px border `rgba(20, 20, 20, 0.12)`. When focused: border changes to `#141414` with a 2px offset ring. Includes a built-in quick-select tray (`+R100`, `+R200`, `+R500`, `Full Tank`).
- **Attendant PIN / Code Field:** Monospaced 4-to-6 digit split cells, 52px wide × 64px high per digit, centered `fuel-code` typography.

### Bottom Sheets & QR Presentation
- **Payment Verification Drawer:** Modal bottom sheet sliding with 24px top radius, containing the live high-density QR code for pump attendant scanning. The QR code container is framed with a 4px solid primary yellow accent corner reticle. A 60-second self-refresh progress bar displays in teal (`#0F766E`) along the card edge.

### Transaction Lists
- Compact 64px height rows. Leading icon shows fuel dispenser pictogram in `#141414` within a 40px `#F4F4F4` circle. Body contains station name and timestamp; trailing block displays amount formatted as `-R450.00` in bold ink typography.