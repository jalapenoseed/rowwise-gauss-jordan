# Rowwise

An interactive Gauss–Jordan elimination tutor. Learn with seven short guided lessons, then practice row operations by predicting the resulting row.

## Included

- Exact rational arithmetic using JavaScript BigInt; integers, decimals, and fractions are accepted.
- Swap, scale, and row-replacement operations, with validation and undo.
- Step-by-step explanations and progressively revealed practice hints.
- Generated 2 × 2 and 3 × 3 systems, fraction practice, row swaps, and special cases.
- Custom 2 × 2 and 3 × 3 augmented matrices.
- Recognition and interpretation of unique, inconsistent, and underdetermined systems.
- Mobile and keyboard-friendly controls, plus concise reference notes.
- Optional, feature-detected WebMCP tools to read an exercise or start a lesson.

## Run

Requires Node.js 20 or later. No dependencies or install step.

```sh
npm start
```

Open http://localhost:3000. Or serve the `dist` directory with any static web server. JavaScript modules require an HTTP server; do not open the HTML as a `file://` URL.

```sh
npm test
```

Tests cover exact arithmetic, operation validation, pivoting, all lesson results, random system reduction, and preservation of solutions under legal row operations.

## Structure

- `dist/math.mjs`: exact arithmetic, row operations, RREF, solutions, and problem generation.
- `dist/app.mjs`: learning/practice interface and interaction state.
- `dist/style.css`: responsive styling.
- `dist/index.html`: entry page.
- `server.mjs`: local static server bound to localhost.

Learning progress is held in memory for the current page session. Reloading starts fresh. All exercise calculations happen in the browser. Google Fonts is optional; system fallbacks work without it.
