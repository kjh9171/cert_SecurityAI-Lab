# CERT SecurityAI Lab — Design System

Enterprise security SaaS. The interface should feel calm, auditable, and
operational: white surfaces, fine borders, one green accent, and semantic
colour reserved for risk.

## Principles

1. **One accent.** Emerald (`#10B981`, hover `#059669`) marks the brand,
   primary action, active navigation, and focus. Everything else is neutral.
2. **Semantics stay semantic.** Red = critical/danger, amber = warning or
   partial, sky = informational, slate = neutral/not assessed.
3. **Structure over decoration.** Cards, tables, and section rules do the work.
   No neon gradients, glow stacks, or ornamental icon grids.
4. **Evidence first.** Numbers include units and scope. Empty and error states
   explain the next action.

## Tokens

| Token | Value |
|---|---|
| Page background | `#F8FAFC` |
| Surface | `#FFFFFF` |
| Subtle surface | `#F1F5F9` |
| Border | `#E2E8F0` |
| Primary text | `#0F172A` / `#1A1A1A` |
| Secondary text | `#475569` |
| Muted text | `#94A3B8` |
| Brand / primary | `#10B981` |
| Brand hover | `#059669` |
| Danger | `#DC2626` |
| Warning | `#D97706` |
| Info | `#2563EB` |

Tokens are defined in `tailwind.config.ts` and `src/app/globals.css`.

## Shape & depth

- Maximum radius: `rounded-lg` (8px). Controls use `rounded-md` (6px).
- Shadows are soft and low-contrast: `shadow-soft`, `shadow-card`,
  `shadow-popover`.
- Borders are 1px `#E2E8F0`; dividers use `#F1F5F9`.

## Typography

- Sans: Inter with the Korean system stack (`Pretendard`, `Apple SD Gothic Neo`,
  `Malgun Gothic`, `Noto Sans KR`).
- Mono: JetBrains Mono for codes (`U-01`), IDs, hashes, and metadata.
- Headings are tight (`tracking-[-0.02em]` to `-0.04em`); body copy uses
  `break-keep` for Korean.

## Components

| Layer | Location |
|---|---|
| App shell | `src/components/layout/*` |
| Admin shell | `src/components/admin/*` |
| Shared primitives | `src/components/ui/*` |
| Security workspace | `src/components/security/*` |
| Charts | `src/components/charts/*` |

Security workspace panels use `Panel`, `SectionHeader`, `KpiCard`,
`ScoreBar`, `SeverityPill`, `VulnerabilityPill`, `IsmsPill`, `Modal`,
`Drawer`, and `ConfirmDialog` from `src/components/security/ui.tsx`.

## Status language

| Context | Values |
|---|---|
| Vulnerability | `VULNERABLE`(취약) · `SAFE`(양호) · `MANUAL`(수동 점검) |
| ISMS-P | `Y`(이행) · `P`(부분이행) · `N`(미이행) · `NA`(해당없음) |
| Scan file | `VULNERABLE` / `SAFE` / `MANUAL` |
| Approval | `PENDING`(대기) · `APPROVED`(승인) · `REJECTED`(반려) |

## Accessibility

- Every interactive control is keyboard reachable; row actions use
  `role="button"` and Enter/Space handlers.
- Focus rings use the emerald accent.
- Colour is never the only signal: status chips include text.
- Print views hide navigation with `.no-print` and print only the report area.
