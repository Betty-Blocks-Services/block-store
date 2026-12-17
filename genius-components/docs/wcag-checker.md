# WCAG checker

Two surfaces, one feature (`src/features/wcag`), both running axe-core against
the `wcag2a` / `wcag2aa` / `wcag21aa` tag set — WCAG 2.1 level A and AA.

## Per-component check

`WcagPanel` is the third tab of the right-hand pane (`Playground | Changes |
WCAG`), reachable from the command palette as "Go to WCAG". It renders its own
copy of the selected component using the playground's env mode, test options and
page-variable values, then scopes the axe run to the `.we-example` node that
`lib/render` emits. Scoping matters: running against the whole preview box would
also grade the preview's own dependency bar, whose colours are light-theme
literals and would produce phantom contrast violations in dark mode.

The check is manual, not live — a component whose markup changes after a run
keeps showing the previous result until the next run. Switching components
clears it.

## Full sweep report

`/wcag-report` (linked from the editor header) checks every component that has an
example. Each one is rendered into an offscreen host, polled until `.we-example`
appears (5s ceiling), checked, then unmounted. Components without an example are
marked "No example" rather than silently dropped. Rows expand to the rule list,
and the page carries `print:` variants so "Print / Export PDF" produces a report
with every row expanded and the interactive chrome hidden.

## Known gap: fieldset without a legend

axe-core ships no rule for it, but a `fieldset` whose first child is not a
non-empty `legend` fails WCAG 1.3.1 (level A). The retired `axeConfig.js` carried
a commented-out `axe.configure` scaffold for a custom `fieldset-has-legend` rule;
it was never enabled. If it is wanted, it belongs in `runWcagCheck.ts` alongside
the dynamic axe import, and needs a matching check registered through
`axe.configure({ rules, checks })`.

## Bundle note

`runWcagCheck.ts` imports axe-core dynamically. A static import pulls ~600 kB
into the eager main chunk, because `PreviewPane` — and therefore `WcagPanel` —
is on the component editor's eager path.
