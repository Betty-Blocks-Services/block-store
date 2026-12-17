# CLAUDE.md — widgets-playground

Standalone Betty Blocks component editor. Bun + Vite 6 + React 19 + TS strict + Zustand + Tailwind v4 + bun:test. Full conventions live in DEVELOPMENT.md: read its Conventions section before writing code. This file is the operational digest.

## Quality pipeline (run after changes, all must pass)

```sh
bunx tsc --noEmit        # 0 errors
bun run test             # colocated bun:test suite
bun run lint:src         # 0 errors (2 known react-refresh warnings are pre-existing)
bun run format           # CHECK-only — use format:write (or scoped prettier --write) to fix
bunx vite build          # when touching imports/routing/lazy seams: chunk layout must not regress
```

## Hard rules

- **No code comments.** None — not even "why" comments.
- **Never touch `store/`** (generated component + interaction data) or hand-edit `public/` artifacts.
- **Tokens or nothing** for styling: `theme.css` custom properties via Tailwind utilities. No hex/px/rem literals for color, shadow, spacing, font-size, radius.
- **No MUI/emotion in app code** — those deps exist only for `lib/render`'s lazy icon chunk.
- **Import boundaries are lint-enforced** — don't fight them: `@/ui` barrel only, `@/features/<name>` barrels only, `ui/lib/shared` never import upward, pages never import pages.
- **No business logic in components.** Deterministic logic — transforms, predicates, parsing, sorting/grouping, id/name generation, config/marker building — lives in a sibling pure module (`*Logic.ts` / `build*.ts` / `*Model.ts`), plain-in/plain-out, unit-tested to 100%. Components keep only the React wiring: hooks, JSX, event binding, editor/instance calls, and the *orchestration* of effects (deps arrays, subscription/cleanup, `setState`, imperative side-effects). **This explicitly includes effect/memo/callback bodies — a `useEffect` / `useMemo` / `useCallback` in a `.tsx` must not contain kernel logic.** The pure decision computed *inside* an effect (e.g. `focusRequest → sub-tab`) extracts to the sibling module and is unit-tested for every branch; only the glue (deps, cleanup, the `setState`/imperative call) stays in the component. In the extracted kernel prefer data-driven dispatch (a typed lookup `Record`) over if/else chains. Holds for every component; non-negotiable for shells wrapping runtime happy-dom can't render (Monaco editors, the `lib/render` preview pipeline) — logic left inline there is impossible to cover at all.
- **Prefer dependency injection over `mock.module`.** `mock.module` is process-wide and order-dependent, and `mock.restore()` cannot undo it — under the single shared bun:test module cache a mock registered in one file leaks into every file that loads the same specifier later. Because file execution order differs between machines, this is the classic "passes locally, red on CI" non-determinism (the same commit's failure count even wobbles run-to-run). Inject the collaborator instead: pass it as a prop / param / factory arg, or via a React context whose default is the real thing, and have tests supply a fake — e.g. `MonacoLeafProvider` (stub Monaco leaf), `createWidgetStore(api)` / `createDependencyStatusStore(subscribe)`, `useDependencies(specs, ver, resolve)`, and `navigate` / `PreviewComponent` / `isVisible` props. Reserve `mock.module` for third-party module boundaries (`@dnd-kit`, `@babel/parser`, `@mui/icons-material`) and the genuinely-unreachable-otherwise case (e.g. the `isReadonly:false` branch), always behind an eslint-disable with a reason **and** an `afterAll` snapshot re-mock.
- **Static imports in tests** — lint bans `import()` in `*.test.*`; the two sanctioned escape hatches (`mock.module` ordering, cache-busted singleton imports) need an eslint-disable with a reason.
- Named exports, no default exports, no `React.FC`, explicit return types, no `any`.
- **`src/` is TypeScript-only** — no `.js`/`.jsx` under `src/`; lint-enforced by a `no-restricted-syntax` eslint zone (`bun run lint:src`). Runtime/build generators live in `src/*.ts` too. The only exception is the `src/lib/dependencies/__tests__/fixtures/*.mjs` files, which emulate external ESM packages.
- User-visible copy says "component", the code domain says `Widget` — don't rename either direction.

## Gotchas (learned the hard way — don't relearn)

- **ESLint flat config replaces, not merges, same-key rules** when multiple config objects match a file. Boundary rules are built as disjoint zones with per-zone pattern lists; add new restrictions by extending each zone's list, never by adding an overlapping config block.
- **`git commit -- <paths>` commits working-tree state, not the index.** Stage precisely with `git add <files>` and commit bare.
- **`git mv` stages immediately** — check `git diff --cached` before committing anything else.
- **The test suite is one process, one module cache.** Store singletons leak between test files; `mock.module` leaks at suite scale and order-dependently (this is the root of "passes locally, red on CI") — prefer dependency injection (see Hard rules); when you must mock, restore anything you replace and use cache-busted imports for pristine store instances.
- **Bun's module resolver collides sibling files that differ only by leading-letter case** — `monacoLeafContext.ts` beside `MonacoLeafContext.tsx` in one directory resolved to each other's exports (`SyntaxError: Export named '…' not found`), regardless of the OS filesystem's case sensitivity. Give siblings distinct, non-case-only names — this is why the context object/hook live in `monacoLeafSlots.ts`, not `monacoLeafContext.ts`, next to `MonacoLeafContext.tsx`.
- **Removing `allowJs` broke `bun:test` type resolution** — `types: ["bun"]` in tsconfig carries it; don't remove.
- **Tailwind preflight stays off permanently** — not a temporary legacy-CSS accommodation. `lib/render` renders user components into the same document with no reset of its own; a global preflight would visibly change previewed components. `theme.css`'s own scoped `@layer base` button/input reset (excluded via `:not(.we-preview *)`) covers the one UA-leak class that actually bit this codebase, without the preview-fidelity risk.
- **`fireEvent.focus` doesn't move `document.activeElement`** in happy-dom — call `el.focus()` first.
- **`editorStore`'s per-field dirty tracking** assumes all `Widget` fields are primitive strings and lives in the store closure — revisit before adding object fields or zustand middleware.
- `import.meta.env.DEV` is unset under `bun test`, so `isReadonly` resolves readonly in tests.
- `prefabs.json` regenerates with random ids — compare structurally, never by checksum.
- The dev pair is API `:3003` + Vite (port varies); a wedged Vite process may squat old ports.
- **`@theme`'s `--spacing-N` remap** (`tailwind.css`) makes `gap-5`/`px-8`/etc. read the app's own 1–8 `--space-*` scale, not Tailwind's default spacing scale — don't assume default Tailwind numbers when eyeballing a class.
- **Tailwind v4 is JIT-scanned literally** — no runtime-concatenated class strings (`` `text-${size}` ``); build the full class name in source, or map through a `Record`.
- **Same-property utility classes stacked in one `className` are cascade-order-unstable, not string-order-stable** — never conditionally include both `rounded-md`/`rounded-none` (or similar) in the same array; use an exclusive ternary/`Record` lookup emitting exactly one.
- **Unlayered plain CSS always beats `layer(utilities)`/`layer(base)` regardless of specificity** — cascade layer order outranks specificity. Custom `@layer` rules (like the button/input reset above) need their layer's priority declared explicitly (`@layer base, theme, utilities;`) or they silently win/lose against utilities in the wrong direction.
- **`mock.module` is process-wide** — it leaks across test files sharing the one `bun:test` module cache; always restore what you replace.
- **dnd-kit keyboard reorder can't commit in happy-dom** — zero real layout geometry means the collision/movement math never resolves; keyboard-driven DnD assertions only prove the aria wiring, not the actual reorder outcome.
- **Disabled native buttons suppress synthetic clicks at the React fiber level** — `fireEvent.click` on a `disabled` button never reaches the handler; don't chase this as an app bug in tests.
- **Revert-while-diff-open emits one upstream `Uncaught (in promise) Canceled`** from monaco's own diff-computation promise (`autorunWithStore` discards it, and it never reaches `window`'s `unhandledrejection` event) — accepted noise, don't chase it, don't try to filter it.

## Layout (detail in DEVELOPMENT.md)

`app/` bootstrap · `pages/` route surfaces (componentEditor eager, rest lazy) · `features/` workbench (editor, library, palette, playground, previewPane) · `ui/` primitives behind `@/ui` (actions/inputs/navigation/overlays/feedback/surfaces/icons) · `lib/` pure domains · `stores/` zustand (granular selectors only, no import-time side effects) · `shared/` domain types.

Routing: `/component-editor/:componentName/:tab` — URL is the source of truth for selection and tab; tab slugs `code-jss|code-jsx|code-packages|options|data|prefabs|example`; tab changes `replace` and never prompt; component switches with a dirty draft prompt once via the router blocker.

`lib/render` is the widget-render pipeline for user-authored components — its react-jss and MUI-icons usage is product surface; exempt from styling consolidation.
