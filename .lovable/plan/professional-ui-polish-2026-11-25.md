# Professional UI polish

## Goal
Make EduTrack feel cohesive, polished, and comfortable on desktop and phones while preserving its existing workflows, data, and role permissions.

## Work
1. Refine the shared color, type, surface, focus, and spacing tokens into a richer but restrained academic visual system that retains the existing emerald, violet, orange, and gold identity.
2. Polish the app shell: sidebar, mobile menu, page canvas, and repeated navigation controls.
3. Apply consistent hierarchy, spacing, and responsive sizing to the dashboard, batch selection/directory cards, and attendance views; improve other pages through shared styles and controls without changing their behavior.
4. Check the login experience and shared form controls for clear hierarchy, mobile fit, readable contrast, and accessible focus states.
5. Validate the preview at desktop and phone widths, inspect build/runtime diagnostics, and correct issues introduced by the polish.

## Boundaries
- No database changes, record deletion, permission changes, or new feature flows.
- Keep existing page content and interactions; focus on presentation and usability.
- Use project semantic tokens and established design components.

## Technical notes
- Keep the current React/Vite structure and centralize visual changes in the existing global stylesheet and shared layout/components.
- Preserve 16px minimum mobile form text and the current student view-only behavior.