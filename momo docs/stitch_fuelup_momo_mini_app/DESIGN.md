---
name: Fuel Voucher Mini App
colors:
  surface: '#f9f9f9'
  surface-dim: '#dadada'
  surface-bright: '#f9f9f9'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3f3'
  surface-container: '#eeeeee'
  surface-container-high: '#e8e8e8'
  surface-container-highest: '#e2e2e2'
  on-surface: '#1a1c1c'
  on-surface-variant: '#4e4632'
  inverse-surface: '#2f3131'
  inverse-on-surface: '#f1f1f1'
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
  background: '#f9f9f9'
  on-background: '#1a1c1c'
  surface-variant: '#e2e2e2'
typography:
  display-money:
    fontFamily: inter
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.03em
  display-money-mobile:
    fontFamily: inter
    fontSize: 34px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: inter
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 22px
    letterSpacing: 0em
  body-lg:
    fontFamily: inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-md:
    fontFamily: inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-lg:
    fontFamily: inter
    fontSize: 15px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.02em
  label-caps:
    fontFamily: inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.08em
  numeric-voucher:
    fontFamily: inter
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: 0.06em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  space-2xs: 0.25rem
  space-xs: 0.5rem
  space-sm: 0.75rem
  space-md: 1rem
  space-lg: 1.25rem
  space-xl: 1.5rem
  space-2xl: 2rem
  space-3xl: 2.5rem
  touch-min: 3rem
  margin-screen: 1rem
  gutter-stack: 0.75rem
---

## Brand & Style

This design system drives a transactional fintech utility embedded directly within the MTN MoMo ecosystem. It solves a hyper-specific utility: disbursing locked, fuel-only capital with immediate legibility, zero room for transaction ambiguity, and high utility under challenging physical conditions.

### Character & Ethos
- **Definitive & Utility-First**: Eliminates decorative clutter in favor of rapid legibility at petrol station forecourts under intense midday sunlight.
- **Fintech Rigor**: Communicates bank-grade finality, structural stability, and uncompromising security.
- **Frictionless Handoff**: Built for one-handed thumb navigation while standing outside a vehicle or interacting across the pump partition.

### Visual Movement
The interface employs **Tactile Modernism combined with High-Contrast Utility**. It avoids whimsical decorative treatments, leaning instead on rich near-black foundations (`#141414`), crisp elevated card surfaces, and punchy, brand-anchored MTN yellow accents (`#FFCC00`). Visual weight is mathematically weighted toward financial values, ensuring transactional awareness is instantaneous.

## Colors

The palette is engineered around high-contrast thresholds, optical clarity in high-glare environments, and strict compliance with accessibility standards.

### Core Roles & Assignment
- **Primary (`#FFCC00`)**: Reserved strictly for high-priority interactive calls to action, brand anchor moments, and primary button fills. Paired exclusively with `#141414` ink. Never used for body text, fine lines, or text resting against white backgrounds.
- **Ink / Surface-Dark (`#141414`)**: Serves as the primary typographic ink, deep container fill, modal backdrop, and high-impact sheet header surface. Provides maximum luminance contrast.
- **Surface-Pure (`#FFFFFF`)**: Used for card wrappers, detached modal sheets, segmented control backgrounds, and data entry surfaces.
- **Neutral / Canvas (`#F4F4F4`)**: The ambient canvas color. Separates floating card tiers without requiring heavy container strokes. Also acts as the inactive state fill for tabs, chips, and disabled controls.
- **Success / Lock Accent (`#0F766E`)**: Deep teal reserved for confirmation states, successfully redeemed fuel vouchers, and mandatory "FUEL ONLY" restriction badges. Provides unambiguous positive validation distinct from the yellow brand anchor.
- **Danger (`#DC2626`)**: A restrained, sharp crimson restricted strictly to validation failures, payment abort states, card declines, and destructive actions.

### Contrast Directives
1. **The Signature Pair**: Any `#FFCC00` surface must host `#141414` glyphs and typography.
2. **Text Inversion**: White `#FFFFFF` text is permitted exclusively on `#141414` or `#0F766E` surfaces.
3. **Subtle Separation**: Subtle borders use `#E5E5E5` (derived from neutral tone steps) strictly at 1px width to frame card boundaries against `#F4F4F4`.

## Typography

The type system is governed by a singular rule: **Money is the loudest element on every screen**. Financial values demand immediate focal capture. All transactional amounts must display the South African Rand currency symbol ("R") with two decimal places (e.g., `R500.00`, `R1,250.00`, `R0.15`).

### Hierarchy Calibration
- **Display Money (`display-money` / `display-money-mobile`)**: Anchors transactional sheets and receipt cards. The Rand indicator is set at the same weight and size as the numeric values to maintain optical mass.
- **Voucher Code Format (`numeric-voucher`)**: Employs tabular numeric alignment and expanded letter spacing (`0.06em`) for alphanumeric voucher codes, preventing visual crowding on verification displays.
- **Section Headers & Titles**: Intentionally reduced to `22px` maximum. Titles establish orientation but defer dominance entirely to numerical input values and core action targets.
- **Label Caps (`label-caps`)**: Used exclusively for system metadata tags, status banners, and restriction badges (e.g., `FUEL ONLY`, `EXPIRES IN 48H`), set in all-caps with expanded tracking for immediate peripheral recognition.

## Layout & Spacing

Designed specifically for the target viewport of **390x844px**, the layout prioritizes single-handed thumb operation.

### Spatial Grid & Density
- **Base Grid**: Strict 4px/8px modular base increment.
- **Horizontal Screen Padding**: Uniform `16px` (`margin-screen`) gutter along viewport edges. Content cards stretch full width within these margins.
- **Vertical Stack Cadence**: Elements inside cards stack with `12px` (`gutter-stack`) or `16px` (`space-md`) spacing. Macro-sections separate by `24px` (`space-xl`).
- **Touch Targets**: All interactive elements (buttons, selectors, input touch areas, bottom-sheet dismiss triggers) conform to a strict minimum height of `48px` (`touch-min`). Secondary links and micro-actions leverage an expanded transparent touch wrapper to fulfill this requirement.

### Dynamic Viewport Behavior
- **Pinned Action Bar**: Bottom surfaces hold persistent action bars floating `16px` above the home indicator, containing the primary CTA.
- **Keyboard Elevation**: Number pads shift the primary container upward while keeping the display-money readout pinned directly above the numeric inputs.

## Elevation & Depth

Visual depth is achieved through **Tonal Separation and Ambient Micro-Shadows**. The system rejects heavy blur artifacts, keeping edge definition crisp under high ambient illumination.

### Elevation Hierarchy
1. **Level 0 (Canvas Base)**: `#F4F4F4` flat canvas. Holds the core page flow and non-interactive status headers.
2. **Level 1 (Content Cards & Units)**: Pure white `#FFFFFF` cards resting on `#F4F4F4`. Defined by a 1px border of `rgba(20, 20, 20, 0.06)` combined with an ambient shadow: `box-shadow: 0 2px 8px -2px rgba(20, 20, 20, 0.05), 0 1px 3px 0 rgba(20, 20, 20, 0.03)`.
3. **Level 2 (Interactive Floating Elements & Trays)**: Active input modules, sticky payment bars, and dropdown triggers: `box-shadow: 0 8px 24px -4px rgba(20, 20, 20, 0.08), 0 2px 6px -1px rgba(20, 20, 20, 0.04)`.
4. **Level 3 (Modal Bottom Sheets & Overlays)**: Full foreground takeovers: `box-shadow: 0 -8px 32px -4px rgba(20, 20, 20, 0.16)`. Background scrim uses `#141414` applied at `60%` opacity with no backdrop blur, keeping computational load minimal.

## Shapes

The design system uses a deliberate **Rounded (Level 2)** shape vocabulary, aligning with mobile touch ergonomics while maintaining structured fintech authority.

### Radius Assignments
- **Primary Content Cards**: Standardized at `16px` (`rounded-xl` equivalent). This creates comfortable visual pockets for data containment on a 390px canvas.
- **Interactive Buttons & Input Fields**: `12px` to `14px` radius, providing clean tactile edges that don't crowd inside standard cards.
- **Restriction Tags & Badges**: Fully rounded (`9999px` pill) to immediately distinguish categorical meta-tags from tappable cards and buttons.
- **Modal Sheets**: `24px` top corners (`rounded-t-[24px]`) for incoming swipeable bottom containers.

## Components

### Buttons
- **Primary CTA**: Fixed height of `52px`. Fill: `#FFCC00`, text and icons: `#141414` (`label-lg`). Border radius: `14px`. Hover/pressed state: 8% `#141414` overlay.
- **Secondary Action**: Fill: `#141414`, text: `#FFFFFF`. Used for critical terminal actions like "Confirm Voucher Purchase".
- **Ghost / Neutral Button**: Fill: `#F4F4F4`, text: `#141414`, 0px border. Active state shifts to 10% black mix.
- **Destructive Action**: Fill: Transparent, text: `#DC2626`, hover background: `rgba(220, 38, 38, 0.08)`.

### Fuel-Only Restriction Pill
- Structural pill badge dedicated to locking capital utility. Fill: `rgba(15, 118, 110, 0.10)`, border: `1px solid #0F766E`, text: `#0F766E` using `label-caps`. Accompanied by a leading lock or fuel-dispenser SVG icon sized at `12x12px`.

### Cards & Voucher Units
- **Standard Ledger Card**: White `#FFFFFF` surface, `16px` radius, padded with `16px`. Holds itemized breakdown (Subtotal, MoMo Network Fee, Total).
- **Voucher Display Tile**: Features a subtle horizontal perforated edge mask or divider line (`border-dashed border-t-2 border-[#E5E5E5]`) separating the QR code/alphanumeric code from the monetary balance.

### Numeric & Form Inputs
- **Amount Entry Block**: Height of `64px` with `#FFFFFF` fill, 1px `#E5E5E5` perimeter border. When focused, transitions to a 2px `#141414` stroke (never yellow, ensuring crisp accessibility). Large dynamic currency readout aligned left.
- **Recipient MoMo Number Input**: Includes embedded contact book quick-picker button on the right edge, maintaining a minimum 48x48px hit area.

### Chips & Quick-Amount Selectors
- Horizontal scroll tray of preset Rand denominations (e.g., `+R100`, `+R250`, `+R500`). Inactive: `#F4F4F4` surface with `#141414` text, `44px` height, `12px` radius. Active: `#141414` fill with `#FFCC00` text.

### Verification QR Block
- Centered container inside bottom sheets: `200x200px` white field with `8px` inner quiet zone border, elevated with Level 2 shadow. Paired directly beneath with the `numeric-voucher` alphanumeric fallback string for manual forecourt terminal entry.