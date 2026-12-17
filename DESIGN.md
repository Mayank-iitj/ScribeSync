# ScribeSync — Design System (`Operate` Mode)

## Aesthetic & Mode
- **Mode**: `Operate` — high-clarity civic accessibility workspace where students, volunteers, and coordinators complete time-sensitive tasks without friction.
- **Color Strategy**: `Restrained` — crisp ivory/slate canvas (`#F8FAFC`), pure white primary surfaces (`#FFFFFF`), deep cobalt (`#1E3A8A`) for primary actions and active focus, and semantic status tokens (`#065F46` emerald for matched/verified, `#92400E` amber for standby/at-risk, `#9F1239` rose for cancelled/error).
- **Typography**: System UI sans-serif stack (`Inter, system-ui, -apple-system, sans-serif`) with fixed `rem` scale, `tabular-nums` for countdowns, scores, and impact metrics, and `65–75ch` measure for prose.
- **Elevation & Borders**: Single-declaration `1px` crisp borders (`#CBD5E1`) with `12px` card radius (`rounded-xl`); no nested card shadows or decorative left-border stripes.
- **Accessibility Floor**: 3px cobalt `focus-visible` ring, `44px` minimum touch target on all interactive controls, non-colour status indicators (icon + text), `aria-live="polite"` announcements, `prefers-reduced-motion` respected, and responsive from `360px` to `200%` zoom.
