# Fix nested interactive controls in Conversations

## Confirmed issue

The source has one `<summary>` implementation, in `src/routes/_authenticated/conversations.tsx`. It is repeated for each conversation day and contains a **Save to Files** button. This nests one interactive control inside another and matches the reported accessibility problem. The five reported elements may be five rendered days; the exact scan instances have not been independently verified.

The app already provides Radix-based Collapsible controls in `src/components/ui/collapsible.tsx`.

## Targeted change

1. Replace each conversation day's `<details>`/`<summary>` with the existing Collapsible controls.
2. Keep the date and line count in a heading containing a dedicated expand/collapse button. Put **Save to Files** beside it as a separate button, never inside the toggle.
3. Preserve the current card appearance, date order, transcript contents, search, loading more days, and initial expanded state (first two days, or matching days when searching). Keep Save available whether the day is expanded or collapsed.
4. Give each toggle a visible keyboard focus indicator and expose its expanded state through the existing accessible primitive. Keep both actions usable on narrow screens, with distinct accessible names identifying the day.
5. Leave saving behavior, remote-content notices, authorization, grants, data, schema, and dependencies unchanged.

## Verification

- Check representative multiple-day conversations in the running preview at desktop and phone widths.
- Use Tab, Enter, and Space to expand/collapse a day and reach its separate Save action. Verify activating Save does not toggle the day, using a stubbed save request where needed to avoid creating test files.
- Inspect the rendered controls for nested interactive descendants and confirm the original summary problem is removed across every day.
- Run the existing test suite and review the fresh typecheck result. Re-run the accessibility check against Conversations with populated data; if owner access is unavailable, report that limitation instead of claiming an authenticated check passed.

## Scope and completion

This is a presentation-only accessibility fix. No broader audit, maintenance updates, database changes, or publishing is included. Approval authorizes implementing this plan, not the earlier maintenance plan.
