# CERT SecurityAI Lab — Design System

Editorial monochrome. The interface should read like a technical specification
from a design studio, not a SaaS template. Evidence over ornament.

## Principles

1. **One voice.** Monochrome by default. Colour only carries meaning
   (danger, warning, success) and is always low-saturation.
2. **Structure is the decoration.** Hairlines, indexes, rules and whitespace do
   the work that gradients and glows used to do.
3. **Asymmetry with intent.** Sections may be 4:6, 7:5 or offset. Avoid the
   centered-heading + card-row reflex.
4. **Square edges.** Maximum 2px radius. Pills only for status dots, spinners
   and avatars.
5. **Quiet motion.** 300–600ms, `cubic-bezier(0.16, 1, 0.3, 1)`. No bounce,
   spring, lift or scale on hover. Colour and opacity only.

## Tokens

| Token | Value |
| --- | --- |
| Background | `#09090B` |
| Surface | `#111114` |
| Elevated surface | `#17171A` |
| Hairline | `rgba(255,255,255,0.08)` |
| Strong hairline | `rgba(255,255,255,0.18)` |
| Text primary | `#EDEDEF` |
| Text secondary | `#A1A1AA` |
| Text muted | `#7B7B7D` |
| Paper (inverted) | `#ECECE8` |
| Ink on paper | `#0A0A0B` |
| Danger | `#E5484D` |
| Success | `#10B981` |
| Warning | `#F59E0B` |

The Tailwind theme maps `slate`, `cyan` and `blue` to this neutral scale and
sets `rounded-lg/xl/2xl/3xl` to `2px`.

## Type

- Family: Inter for Latin, native Korean grotesque for Hangul.
- Display: `clamp(2.75rem, 6vw, 5.5rem)` / 1.05 / `-0.035em`.
- Section title: `clamp(2rem, 4vw, 3.25rem)` / 1.15 / `-0.025em`.
- Body: `17px` / 1.7, secondary colour.
- Metadata: mono, `10–11px`, uppercase, `0.14em` tracking.
- Korean containers always `break-keep` (`word-break: keep-all`).

## Components

- **Button** (`src/components/ui/Button.tsx`): square, 1px border. Primary is
  off-white with ink text and inverts on hover. Outline fills on hover. Ghost is
  text-only.
- **Card**: flat surface, hairline, no shadow.
- **Badge**: square, mono, uppercase, low-saturation status tint.
- **ProgressBar**: 2–8px square track, no glow.
- **PageHeader**: mono overline, tight title, muted description, right actions.
- **StatCard / QuickActionCard / EmptyState / Skeleton**: flat, hairline,
  bare 16–20px icons (never in a rounded colour box).

## Layout

- Shell: fixed sidebar + sticky top bar, both hairline-separated.
- Content max width 1500px, page padding `16 → 32 → 40px`.
- Tables: hairline row rules, mono uppercase headers at 35% white, hover
  `bg-white/[0.02]`, no zebra.
- Forms: transparent fields with a 1px rule; focus turns the rule white.

## Motion

```css
transition: color .3s cubic-bezier(.16,1,.3,1),
            background-color .3s cubic-bezier(.16,1,.3,1),
            border-color .3s cubic-bezier(.16,1,.3,1),
            opacity .5s cubic-bezier(.16,1,.3,1);
```

Respect `prefers-reduced-motion`.

## Accessibility

- Text contrast ≥ 4.5:1 on small copy.
- Visible `:focus-visible` ring, 1px white, 2px offset.
- Every icon-only control has an `aria-label`.
- Dialogs and drawers trap focus, close on Escape and restore focus.
- Semantic red/green never the only carrier of meaning.

## Anti-patterns

- Mesh/multi-colour gradients, neon glows, glassmorphism.
- Lucide icons inside rounded colour boxes.
- `rounded-2xl` cards and floating pill badges.
- Every section centered with a card grid underneath.
- Decorative emoji in production UI.
- Inventing legal or corporate details; use em dashes until real values exist.

## File map

- Landing system: `src/app/globals.css` (`.lp` scope), `src/data/siteContent.ts`.
- App shell: `src/components/layout/*`.
- Shared kit: `src/components/ui/*`.
- Admin shell: `src/components/admin/*`.
