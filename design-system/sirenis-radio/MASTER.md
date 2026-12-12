# Sirenis Radio — Design System Master

> **Source of truth.** Any new screen/component must follow this file.
> If a page needs an exception, document it in `design-system/sirenis-radio/pages/<page>.md` with justification.

---

## 1. Identity

- **Product:** Sirenis Radio
- **Category:** Mobile Push-to-Talk Radio / Workforce Communication
- **Organization:** Grand Sirenis San Andrés Islas
- **Platform:** Android-first (Ionic 9 / Angular 22 / Capacitor 9), responsive to desktop web
- **Visual intent:** professional, trustworthy, technological, safe, fast, simple
- **Not:** ERP/dashboard-admin aesthetic, decorative gradients, playful consumer chat UI

The official logo is the identity source. Do not alter shapes, proportions, typography, mermaid isotipo, stars, or original colors.

## 2. Color Tokens

### Brand (primary reference: logo blue `#002877`)

| Token | Value | Usage |
|---|---|---|
| `--sr-brand` | `#002877` | Primary actions, active nav, key headings accents, links, focus |
| `--sr-brand-rgb` | `0, 40, 119` | RGBA compositions |
| `--sr-brand-hover` | `#00388A` | Hover/raised state for primary controls |
| `--sr-brand-pressed` | `#001A4D` | Pressed/active state |
| `--sr-brand-soft` | `#EAF0FA` | Soft brand tint for selected backgrounds/chips |
| `--sr-brand-contrast` | `#FFFFFF` | Text/icon on brand surfaces |

### Neutrals

| Token | Value | Usage |
|---|---|---|
| `--sr-background` | `#F5F7FB` | App background |
| `--sr-surface` | `#FFFFFF` | Cards, toolbars, inputs, sheets |
| `--sr-surface-muted` | `#EEF2F7` | Muted blocks, disabled surfaces |
| `--sr-text` | `#14213D` | Primary text |
| `--sr-text-muted` | `#64748B` | Secondary text, placeholders |
| `--sr-border` | `#DCE4EF` | Borders/dividers |

### Semantic status (never primary brand CTA)

| Token | Value | Usage |
|---|---|---|
| `--sr-status-online` | `#16803D` | Online/available |
| `--sr-status-transmitting` | `#C62828` | Live transmission / destructive action |
| `--sr-status-warning` | `#A15C00` | Warning/attention |
| `--sr-status-offline` | `#64748B` | Offline/inactive |

### Color rules
- `#002877` is the only primary brand reference. No cyan substitution. No emerald CTA.
- No decorative gradients. No simultaneous multi-color accents.
- Status colors communicate state only; do not use as brand decoration.
- Light theme is default. No OS dark auto-theme. Future dark mode requires its own validated token set.
- Contrast: WCAG AA minimum (4.5:1 normal text, 3:1 large text/UI components).

## 3. Typography

Self-hosted via `@fontsource` (no Google Fonts CDN). Declared in `src/global.scss`.

| Token | Value |
|---|---|
| `--sr-font-heading` | `'Oswald', 'Arial Narrow', Impact, sans-serif` |
| `--sr-font-body` | `'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` |

### Usage
- **Oswald (400/500/600/700):** main titles, screen headers, section names, key indicators. Short labels only.
- **Poppins (400/500/600/700):** body, descriptions, buttons, forms, labels, navigation, messages, participant info.

### Rules
- No Oswald for long paragraphs.
- No all-caps for everything; use case intentionally (labels may be uppercase only when short and needed).
- Base body size 16px; keep readable line-height (~1.6 for body).
- Type scale: 12/14/16/18/20/24/30/36 (`--sr-text-xs`..`--sr-text-3xl`).

## 4. Iconography — Remix Icon

- **Library:** Remix Icon (`remixicon`, class-based `ri-*`). Imported globally in `src/global.scss`.
- **Only UI icon library.** No Ionicons in new components. No Lucide/Font Awesome/Material Symbols/emojis as icons.
- **Style:** line icons by default; `fill` for active/selected state when it improves clarity.
- **Component:** `src/app/shared/ui/app-icon/` (`AppIconComponent`, selector `app-icon`).
  - Inputs: `name` (required, no `ri-` prefix), `variant` (`line`|`fill`, default `line`), `size` (px, default 24), `extraClass`, `label`, `decorative` (default `true`).
  - Decorative icons: `aria-hidden="true"`.
  - Meaningful/icon-only controls: set `decorative="false"` and provide `label`; the button/control must also have an accessible name.
- **Ionicons:** not used by current UI; keep package only if a dependency requires it (verify before removal).

## 5. Spacing & Layout

Spacing scale (4px base): `4 / 8 / 12 / 16 / 24 / 32 / 40 / 48 / 64` (`--sr-space-1..16`).

| Radius token | Value | Use |
|---|---:|---|
| `--sr-radius-sm` | 8px | chips, small inputs |
| `--sr-radius-md` | 12px | buttons, inputs |
| `--sr-radius-lg` | 16px | cards, panels |
| `--sr-radius-xl` | 20px | featured containers |
| `--sr-radius-pill` | 999px | pills/badges only when needed |

Shadows (discrete, no neumorphism/glassmorphism excess): `--sr-shadow-sm/md/lg`.

Layout rules:
- Mobile-first. Max content width `--sr-content-max: 1120px` for large screens.
- Respect safe areas (`viewport-fit=cover` kept). No accidental horizontal scroll.
- Touch targets >= 48x48dp; PTT (future) must be substantially larger.

## 6. Components & States

### Buttons (Ionic `ion-button`, global tokens)
- Primary (solid): brand fill, white text. Hover `--sr-brand-hover`, pressed `--sr-brand-pressed`.
- Secondary (outline): brand border/text, transparent fill.
- Tertiary (clear): brand text, no border.
- Disabled: reduced opacity, no pointer ambiguity.
- Focus: visible 2px brand outline + soft ring.
- Min height 48px, radius 12px, no uppercase transform, Poppins 600.

### Inputs (`ion-input/textarea/select/item`)
- Surface white, border `--sr-border`, text `--sr-text`, placeholder muted.
- Focus highlight brand; clear focus ring.
- Min touch height 48px.

### Cards
- White surface, 1px border, radius 16px, small shadow. No heavy elevation.

### Status indicators
- Use semantic status tokens + label text/icon; never color-only meaning.
- Transmitting state is critical: red semantic + explicit label.

## 7. Motion & Interaction

- Durations: 150–200ms (`--sr-duration-fast/base`), easing `--sr-ease`.
- Use motion only for feedback/state change (button press, focus, state transitions).
- Respect `prefers-reduced-motion: reduce` (disable non-essential animation/transition).
- No decorative parallax/bouncy effects.

## 8. Accessibility

- WCAG AA contrast minimum.
- Visible keyboard focus (`:focus-visible`).
- Icon-only controls require accessible name.
- Decorative icons hidden from assistive tech.
- Labels/hints/errors must be clear; do not rely on color alone.
- Touch targets >= 48dp.
- Support dynamic text/layout without horizontal overflow.

## 9. Responsive

Validate at: 360, 375, 390, 430, 768, 1024, 1440 px.
- 360–430: single-column mobile layout, bottom-safe spacing.
- 768+: increase gutters, keep content readable.
- 1024+: constrain content width; avoid stretched forms.

## 10. Implementation (Ionic/Angular)

- Tokens: `apps/mobile/src/theme/variables.scss` (`:root` + Ionic `--ion-*` mapping).
- Global styles/fonts/icons: `apps/mobile/src/global.scss`.
- App metadata/theme color: `apps/mobile/src/index.html`.
- Assets: `apps/mobile/src/assets/branding/` (copied from `assets/branding/`, originals untouched).
- Icon component: `apps/mobile/src/app/shared/ui/app-icon/`.

Do not reintroduce `dark.system.css`. Do not add icon libraries. Do not use CDN fonts.
