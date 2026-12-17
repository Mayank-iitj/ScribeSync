# WCAG 2.2 AA & Screen Reader Verification Checklist

## Automated Checks (`src/__tests__/accessibility.test.tsx`)
- [x] `axe-core` audit on Sign-up / Landing view (0 violations)
- [x] `axe-core` audit on Demo Student view (0 violations)
- [x] `axe-core` audit on Demo Volunteer view (0 violations)
- [x] `axe-core` audit on Demo Coordinator view (0 violations)
- [x] `axe-core` audit on Impact & Privacy views (0 violations)
- [x] Landmarks (`banner`, `navigation`, `main`, `contentinfo`), skip link, and `aria-live="polite"` verified

## Manual Browser & Screen-Reader Checks (NVDA / TalkBack)
- [ ] **Keyboard-only navigation**: Tab through all controls from Skip Link to Footer; verify visible 3px focus ring on every interactive element and no keyboard traps.
- [ ] **NVDA (Windows) / TalkBack (Android)**: Verify form labels, error `role="alert"` announcements, `aria-live` announcements on BackupChain simulation, and Read-Back summary.
- [ ] **200% Zoom & 360px Mobile**: Verify zero horizontal scrolling and >= 44px touch targets on all buttons and inputs.
