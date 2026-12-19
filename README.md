# SheetPilot

A browser-based CSV cleaning, validation and reconciliation tool.
Everything runs locally: no backend, no uploads, no accounts.

React 18 · Vite 5 · JavaScript · PapaParse · plain CSS · Vitest · Fontsource (Inter, JetBrains Mono)

---

## Run it

Windows (PowerShell blocks `npm.ps1`, so go through `cmd`):

```
cd "C:\Users\HP\Documents\Sheet Pilot"
cmd /c "npm install"
cmd /c "npm run dev"
```

Then open the address Vite prints (usually http://localhost:5173) and press **Load sample data**.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm test` | Runs the 44 unit tests once |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the production build |

`"type": "module"` in `package.json` removes the Vite CJS deprecation warning.

---

## Folder structure

```
Sheet Pilot/
├── index.html                 Entry HTML, fonts, theme set before first paint
├── package.json
├── vite.config.js             Vite + Vitest config
├── styles.css                 The whole design system (tokens, components, motion)
├── public/
│   ├── favicon.svg
│   └── samples/               Two versions of a customer list for demos
├── src/
│   ├── main.jsx               Mounts <App />
│   ├── App.jsx                App state, file reading, navigation
│   ├── components/
│   │   ├── Sidebar.jsx        Workflow steps with a sliding indicator, file list
│   │   ├── FilePicker.jsx     Drag and drop + browse
│   │   ├── DataTable.jsx      Sticky-header table, highlights, row focus
│   │   ├── DiffBar.jsx        Animated added/removed/modified/unchanged bar
│   │   ├── ReportCard.jsx     Expandable before → after card for a modified record
│   │   ├── ThemeToggle.jsx    Sun-to-moon toggle
│   │   ├── Toast.jsx          Notifications
│   │   ├── Icons.jsx          The few icons used
│   │   └── ui.jsx             PageHeader, Stat, Switch, Segmented, ChipGroup…
│   ├── pages/
│   │   ├── ImportPage.jsx     Stage 1
│   │   ├── CleanPage.jsx      Stage 2
│   │   ├── ValidatePage.jsx   Stage 3
│   │   ├── ComparePage.jsx    Stage 4
│   │   └── ExportPage.jsx     Stage 5
│   ├── hooks/
│   │   ├── useTheme.js        Light/dark with a circular reveal
│   │   └── useCountUp.js      Animated numbers
│   └── utils/                 Pure logic, no React. This is what the tests cover.
│       ├── csvUtils.js        File checks, parsing, cleaning
│       ├── validators.js      Missing values, email format
│       ├── comparator.js      Reconciliation
│       ├── exporter.js        CSV and Markdown output
│       └── format.js          Small helpers + browser download
└── tests/
    ├── csvUtils.test.js
    ├── validators.test.js
    ├── comparator.test.js
    └── exporter.test.js
```

Components use `.jsx` (not `.js` as in the first scaffold) because Vite only parses JSX in `.jsx` files by default.

---

## Features by stage

**Stage 1 · Import.** Multiple files, drag and drop or browse. Rejects non-CSV, empty, header-only and unreadable files; warns about rows with the wrong number of fields and broken quotes. Preview shows the columns and first 10 rows, with extra spaces shown as dots.

**Stage 2 · Clean.** Trim and collapse whitespace, lowercase emails, remove duplicates by a chosen key (or the entire row), keeping the first occurrence. The preview recomputes live as options change; changed cells are highlighted and removed rows can be inspected. Applying it makes later stages use the cleaned rows. The original is never mutated.

**Stage 3 · Validate.** Choose required columns and email columns. Shows a pass rate, counts, a filterable issue list, and the flagged rows. Clicking an issue scrolls to and pulses its row.

**Stage 4 · Reconcile.** Pick original and updated files and a key that exists in both. Reports added, removed, modified and unchanged records, which columns changed and how often, with search, filters and before → after cards. Warns about missing and repeated keys.

**Stage 5 · Export.** Cleaned CSV, reconciliation CSV (status, key, changed columns, old_/new_ pairs) and a Markdown report with preview and copy. Optional unchanged records.

**Stage 6 · Polish.** Light and dark themes, responsive layout down to phone width, empty/loading/error states, keyboard access (Alt + 1–5 jumps between steps, skip link, focus rings), and `prefers-reduced-motion` support.

---

## Design

Editorial minimalism with a premium finish: warm ivory and charcoal, a citrus-to-amber gradient accent, Apple's San Francisco type on iPhone, iPad and Mac (SF Pro Display, SF Pro Text, SF Mono), with Inter and JetBrains Mono bundled locally as the closest match on Android and Windows.

The premium layer (end of `styles.css`) adds a slowly drifting aurora backdrop with film grain, frosted-glass sidebar, cards and menus, gradient headline keywords with a drawn swash, an outlined step numeral behind each title, glossy gradient buttons with a light sheen on hover, gradient data colours, a cursor spotlight on cards, and gradient hairlines on open panels. Light and dark themes each have their own aurora.

Motion is there to explain state, not decorate. Ten micro-interactions, each placed where it means something:

| Interaction | Where | Component |
| --- | --- | --- |
| Toggle squash | Every switch: the thumb stretches toward its destination, then snaps | `ui.jsx` Switch |
| Hold to confirm | Removing a file: hold until the red fill completes; letting go drains it | `HoldButton.jsx` |
| Magnetic button | "Continue" and "Choose files" lean toward the cursor (mouse only) | `MagneticButton.jsx` |
| Tap pill glide | Step navigation and all segmented tabs: the pill stretches, then settles | `Sidebar.jsx`, `Segmented` |
| Skeleton handoff | Reading files and running a comparison: content sharpens in as the skeleton dissolves | `Skeleton.jsx` |
| Button to progress | Apply cleaning, Compare, every Download: the button collapses into a progress bar, then confirms | `ProgressButton.jsx` |
| Origin-aware menu | File "⋯" menu and the phone file switcher grow out of their trigger and flip up near the edge | `Menu.jsx` |
| Search expand | Search records and issues: an icon that opens into a field. Press `/` anywhere | `SearchExpand.jsx` |
| Velocity tilt | "Rows to preview" slider: the value bubble swings with drag speed | `VelocitySlider.jsx` |
| Direction-aware pages | Steps slide in from the right going forward, from the left going back | `App.jsx` |

Plus count-up numbers, the marching drop-zone border, cleaned-cell flashes, the growing diff bar, accordion report cards and a circular theme reveal. Android phones get light haptic ticks. Everything respects `prefers-reduced-motion`.

## Desktop and phone

- **Desktop (over 900px):** persistent sidebar, controls beside results, hover and magnetic effects.
- **Phone (900px and under):** top bar with the active-file switcher and theme button, a floating bottom tab bar, options folded into a disclosure, stats two per row, tables scroll sideways with edge shadows, report cards stack before → after, full-width actions, 44px touch targets, safe-area padding for notched phones.
- Hover effects only run on devices that can hover, so nothing sticks after a tap.

---

## Explaining it in an interview

- **Separation of concerns.** All data logic lives in `src/utils` as pure functions. React components only display and collect choices, so the logic is tested without a browser.
- **Duplicate detection** uses a `Set` of seen keys: one pass, O(n). First occurrence wins because a key is added the first time it is seen.
- **Reconciliation** indexes both files in a `Map` by key, then walks each map once: O(n + m) instead of comparing every row to every row. Columns present in only one file count as changes.
- **Immutability.** Cleaning builds new row objects and records `sourceIndex` and `changedColumns` for each kept row, which is what makes the highlighting possible without touching the original.
- **Defensive parsing.** Every row is normalised to a string for every header, so downstream code never handles `undefined`.

---

## Suggested commits

```
feat: add CSV file import and preview
feat: add data cleaning with live preview
feat: add data validation
feat: add dataset reconciliation
feat: add CSV and Markdown export
style: editorial design system, motion and dark theme
test: cover parsing, cleaning, validation, comparison and export
docs: add README
```
