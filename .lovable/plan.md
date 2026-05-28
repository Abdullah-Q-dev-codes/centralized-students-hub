## Redesign Student Directory as Batch Grid

Replace the flat student list on the dashboard with a beautiful 2×2 grid of batch cells (A, B on top row; C, D below). Each cell is a self-contained "batch panel" showing that batch's students plus its metadata.

### Layout

```text
┌─────────────────────────┬─────────────────────────┐
│  BATCH A   • Year 2024  │  BATCH B   • Year 2024  │
│  24 students            │  22 students            │
│  ─────────────────────  │  ─────────────────────  │
│  • Student avatars +    │  • Student avatars +    │
│    names + roll nos     │    names + roll nos     │
│  (scroll inside cell)   │  (scroll inside cell)   │
└─────────────────────────┴─────────────────────────┘
┌─────────────────────────┬─────────────────────────┐
│  BATCH C   • Year 2023  │  BATCH D   • Year 2023  │
│  ...                    │  ...                    │
└─────────────────────────┴─────────────────────────┘
```

- Desktop/tablet: 2 columns × 2 rows.
- Mobile (current 612px viewport counts as tablet-ish, but small phones): collapses to 1 column stacked.
- Each batch cell is a `glass-card` panel with its own accent color (A=primary, B=accent, C=info, D=warning) — header strip, batch letter badge, year pill, student count chip.
- Students inside each cell render as compact rows (avatar + name + roll number), with internal max-height + scroll so cells stay equal-sized.
- Search bar filters students across all batches (matching students highlight inside their batch cell; empty batches show a friendly empty state).
- Smooth framer-motion stagger on cell mount and on student rows.

### Data

- Fetch `batches` (already available via existing query pattern) and `students` together.
- Group students client-side by `batch_id`.
- Sort batches by name (A, B, C, D…). Cells beyond 4 wrap into additional rows naturally.
- Students with no batch are grouped under an "Unassigned" cell only if any exist.

### Files to change

- `src/components/dashboard/StudentsGrid.tsx` — rewrite to render the batch-grid layout instead of a flat student grid. Accepts students + batches, groups, renders `BatchCell` per batch.
- `src/components/dashboard/BatchCell.tsx` — new component: header (batch letter avatar, name, year, count), divider, scrollable student list using `StaticStudentCard` (compact variant).
- `src/components/dashboard/StaticStudentCard.tsx` — minor tweak: tighter padding variant for use inside batch cells (prop `compact`).
- `src/pages/Index.tsx` — fetch batches alongside students, pass both into `StudentsGrid`. Update section heading copy ("Batch Directory" instead of "Recent Students").

### Visual polish

- Each batch cell: gradient top border in its accent color, soft glow on hover, batch letter rendered large in a rounded square badge (e.g. "A" in primary gradient).
- Year shown as a small outline pill; student count as a filled chip.
- Empty batch state: muted icon + "No students in this batch yet".
- Consistent semantic tokens only — no hardcoded colors.

### Out of scope

No DB changes, no auth changes, no other modules touched.