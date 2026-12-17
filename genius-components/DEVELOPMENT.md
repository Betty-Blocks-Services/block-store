# Developing the editor

This is for whoever builds or changes components in this folder. To use the components in an application, see [README.md](README.md).

A standalone editor for authoring Betty Blocks components: a component library, a tabbed editor (metadata, code, options, data, prefabs, examples), and a live playground that compiles and renders drafts as you type. Components are previewed against the same runtime contract that `pretty-betty` and generated apps use: what you see here is what customers get. The UI follows the Betty Blocks design language, with tokens derived from `@betty-blocks/core-components`.

## Quickstart

The key in `.env` is only for the editor's Generate page, which drafts a component with an AI model. The rest of the editor works without it.

```sh
bun install
cp .env.example .env   # ANTHROPIC_API_KEY for the /api/generate endpoint
bun run dev            # bun API server (:3003) + Vite dev server
```

## Scripts

| Script | What it does |
|---|---|
| `bun run dev` | API server + Vite, concurrently |
| `bun run test` | bun:test over `src` (colocated tests) |
| `bun run test:coverage` | same, with coverage table |
| `bun run lint` / `lint:src` / `lint:store` | eslint (app code and generated store separately) |
| `bun run format` | prettier **check**, never writes |
| `bun run format:write` | prettier write (mutation is always explicit) |
| `bun run generate` | rebuild `public/` store artifacts from `store/` |

Format semantics are safe-by-default: bare names check, `:write` variants mutate. The same applies per scope (`format:src` / `format:src:write` and so on).

## Architecture

```
src/
  app/        bootstrap only: App, router, useAppInit, theme/tailwind css
  pages/      route surfaces, one folder per route
    componentEditor/   /component-editor[/:componentName[/:tab]]  (eager: the app)
    generate/          /generate            (lazy)
    pagePreview/       /preview/:page       (lazy)
    autocompleteDemo/  /autocomplete[...]   (lazy)
    popoutPlayground/  /popout-playground   (lazy)
  features/   workbench surfaces composed by componentEditor
    editor/  library/  palette/  playground/  previewPane/
  ui/         design-system primitives (see UI primitives)
  lib/        pure domain logic, one folder per domain
              api  autocomplete  changes  dependencies  download  formatter
              json  monaco  options  popout  render  routing  validation  widgets
  stores/     zustand stores (granular-selector consumption only)
  shared/     cross-cutting domain types (Widget, PageVariable and others)
  store/      GENERATED component data, never edit by hand
```

### Dependency direction (lint-enforced)

`shared` / `lib` / `ui` may be imported by `features`, and `features` by `pages` / `app`. Never the other way round:

- `ui`, `lib`, `shared` import nothing from `features`, `pages`, or `app`.
- Features import each other **only via their barrels** (`@/features/<name>`); deep imports are lint errors.
- Pages import feature barrels; pages never import other pages.
- `ui` is consumed **only** through the `@/ui` root barrel.
- The router's lazy `import()` seams are the sole sanctioned deep imports (code-splitting, not API consumption).

### Routing

```
/                                    redirects to /component-editor
/component-editor                    the editor, nothing selected
/component-editor/:componentName     opens that component (async-load-safe)
/component-editor/:componentName/:tab
    tab is one of code-jss | code-jsx | code-packages | options | data | prefabs | example
    no segment: metadata (default); an invalid slug normalizes away; prefabs is 'prefab' internally
/#ComponentName  (legacy)            redirects to /component-editor/:componentName
```

The URL is the single source of truth for selection and tab. Tab-only changes use
`replace` and never trigger the unsaved-changes prompt; switching components (or
leaving the editor) with a dirty draft prompts exactly once, through the router
blocker. There is no second guard mechanism.

## Conventions

### Code style

- **No comments**, not even "why" comments. Code and naming carry the intent; docs carry the rest.
- TypeScript strict; no `any`, no `@ts-ignore`; non-null assertions only where control flow provably guarantees them.
- **`src/` is TypeScript-only**: write all source (including build/runtime generators) as `.ts`/`.tsx`; `.js`/`.jsx` under `src/` are lint errors (a `no-restricted-syntax` eslint zone, checked by `lint:src`). The sole exception is the `src/lib/dependencies/__tests__/fixtures/*.mjs` files, which stand in for external ESM packages.
- Named exports only: no default exports, no `React.FC`. Explicit return types on exported functions.
- Guard clauses over nesting; object-map dispatch over if/else chains.
- User-facing copy says **component**. The code domain keeps the `Widget` name (types, stores, `/api/widgets`), except where "Widget" denotes the actual Component-vs-Widget type dichotomy, which is a domain value, not copy.

### State

- Zustand stores are consumed via granular selectors only, never whole-store.
- No import-time side effects: DOM writes and cross-store subscriptions happen in `useAppInit` (idempotent, pre-paint).
- `editorStore` tracks dirtiness per field with reference equality, valid **only while every `Widget` field is a primitive string**. Adding an object/array field, or any zustand middleware, requires revisiting the tracker.

### Styling: token-first

- `src/app/theme.css` is the single source of truth: `--color-*`, `--shadow-*`, `--space-*`, `--text-*`, `--radius-*` under `:root[data-theme='light'|'dark']`. Light values come from `@betty-blocks/core-components`; dark values are derived (upstream has no dark mode).
- Tailwind v4 utilities read the tokens through `@theme` (`src/app/tailwind.css`). All legacy per-component CSS is gone (last 3 residuals retired via `ValidationErrors`' `flush` prop and `InlineEditable`'s `pencilClassName` prop). **Preflight stays off regardless**, by deliberate decision: `src/lib/render` renders user-authored components directly into the same document (no iframe/shadow DOM), inside `.we-preview`, with zero reset CSS of its own. A global preflight would change how every previewed component's native `h1`/`ul`/`a`/`img`/etc. render, which is real product behavior (preview fidelity), not app styling. `theme.css` instead carries a small `@layer base` rule (scoped out of `.we-preview` via `:not(.we-preview *)`) that resets just the one class of UA default that's bitten this codebase repeatedly: native `button`/`input`/`select`/`textarea` inheriting a browser border/background/font instead of the app's own. The layer order (`base` below `theme`/`utilities`) is declared explicitly at the top of `tailwind.css` so a primitive's own utility classes always win.
- No hardcoded colors, shadows, spacing, font sizes, or radii: tokens or nothing. Documented outliers only: viewport units, fixed panel/breakpoint dimensions, `rounded-[2px]` (below the `radius-sm`/`md`/`full` scale), and a broader set of hand-picked px/rem/em values (gaps, letter-spacing, line-heights, icon sizes) that fall between `--space-*`/`--text-*` scale steps and need exact-pixel arbitrary values for visual parity with the pre-migration design.
- Breakpoints: 420 / 600 / 800 / 1100 px.
- No MUI and no emotion in app code. Both remain as dependencies **only** for the widget-render pipeline's lazy icon chunk (user components render real MUI `SvgIcon`s). App icons are inline SVGs in `ui/icons`.

### UI primitives (`src/ui`)

Organized by purpose, consumed only via `@/ui`:

```
actions/  Button IconButton          navigation/  Tabs SegmentedControl
inputs/   TextInput SearchInput      overlays/    Dialog Tooltip Portal
          Field InlineEditable       feedback/    Spinner StatusDot
          IconPicker                              InfoBanner ValidationErrors
surfaces/ Card Collapsible           icons/       Icons (inline SVGs)
```

Features compose primitives; feature CSS is layout glue only. The third occurrence of any repeated UI pattern gets promoted to a primitive.

### Hooks

No global `hooks/` folder. A hook lives with what it orchestrates: feature hooks in their feature, domain hooks in `lib/<domain>`, app bootstrap in `app/`, UI-behavior hooks beside their primitive.

### Testing

- Tests live in a per-directory `__tests__/` folder (`__tests__/<name>.test.ts(x)`), discovered by `bun test src`.
- **Static imports only in tests** (lint-enforced). Sanctioned exceptions, always behind an explicit eslint-disable with a reason: `mock.module` ordering, and cache-busted imports (`import('./x?id=...')`) to escape single-process module-cache pollution when testing singleton stores.
- The suite runs in **one process with one module cache**: never mutate a store singleton (`setState` with replacement actions) without restoring it, and prefer a cache-busted instance when a suite needs a pristine module.
- DOM (happy-dom) registers once via the `bunfig.toml` preload, never per test file. Component tests use `@testing-library/react`; note `fireEvent.focus` does not move `document.activeElement`; call `el.focus()` for real focus assertions.
- Tests that document a bug pin current behavior; the bug is fixed separately with the expectation flipped in the same change, never silently.
- **Business logic lives outside components.** Deterministic logic (transforms, predicates, parsing, sorting/grouping, id/name generation, config/marker building) belongs in a sibling pure module (`*Logic.ts` / `build*.ts` / `*Model.ts`), plain-in/plain-out and unit-tested to 100%; components keep only the React wiring: hooks, JSX, event binding, editor/instance calls, and effect *orchestration* (deps, subscription/cleanup, `setState`, imperative calls). **`useEffect` / `useMemo` / `useCallback` bodies in a `.tsx` are not an exception: they must not hold kernel logic.** The pure decision an effect computes (e.g. from `focusRequest` to a sub-tab) extracts to the sibling module and is branch-tested there; only its glue stays inline, and the extracted kernel prefers a typed lookup `Record` over an if/else chain. This applies to every component. Monaco-backed editors *are* unit-tested: inject a stub leaf through `MonacoLeafProvider` (real component, fake editor instance) and drive `onMount`/`onChange`/blur/etc.; `DiffEditor`, `InlineCodeEditor`, `OptionAdvancedEditor`, `PackageJsonEditor` all reach ~100% this way. The extraction rule still holds so the *decisions* are also branch-tested in isolation. The one genuinely un-unit-testable residue is the **compiled user-widget render** inside `lib/render/Preview` (react-jss/MUI into the real DOM), exercised by browser passes and absorbed by the aggregate coverage gate below; the rest of `lib/render` (theme flattening, widget selection, `ThemeVariables`, Preview's own branches/error boundary) is unit-tested.
- **The coverage gate is on the aggregate, not per-file.** `bun run test:coverage` runs `scripts/checkCoverage.ts`, which forwards the full report (so CI's `All files` regex still matches) and fails only if the *All files* total (funcs or lines) drops below 98%. Bun's built-in `coverageThreshold` is enforced per-file, which the un-renderable `Preview` render shell can't satisfy; the aggregate check keeps whole-suite rigor (98%+) without blocking on that one shell. Everything that *can* be unit-tested still is.

### The widget-render pipeline exemption

`src/lib/render` compiles and renders **user-authored** components. It legitimately uses `react-jss` (user components carry jss) and lazy-loads the full `@mui/icons-material` set (user components reference icons by name). These are product surface, not app styling: do not "consolidate" them.

## Protected paths

- `store/`: generated component + interaction data. Browser save round-trips reserialize it; never hand-edit, never format it with app tooling (it has its own lint/format scripts).
- `public/`: build artifacts from `bun run generate`. `prefabs.json` ids are random per run by design; regenerating produces structural, not byte, equality.

## Git & CI

- Conventional commits: `feat` / `fix` / `chore` only. Branches: `(fix|feat)/name-TICKET-123`. Protected branches: `main`, `master`, `edge`, `acceptance`.
- CI quality jobs (lint, format check, `test:coverage`) are path-gated; the globs include the config files (`package.json`, `bun.lock`, `tsconfig.json`, `bunfig.toml`, eslint/prettier config, `.gitlab-ci.yml` itself) so a dependency bump can never skip verification.
