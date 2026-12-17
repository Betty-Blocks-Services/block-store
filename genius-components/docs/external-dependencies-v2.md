# External component dependencies — v2 configuration format

A proposal for how component authors declare their external npm dependencies in a
component blueprint, replacing the current (v1) format. The goal of this document
is to give the architect a single place to evaluate the proposed schema against
real-world libraries before we lock it in.

## Context

We already let component authors declare external dependencies in v1, but that
format predates the move to per-component ESM resolution and has limits we can no
longer paper over (see "Why v2" below). v1 also depends on the UMD bundle
produced by `bundle-generator`, which we want to stop generating.

v2 is intentionally shaped differently from v1 so the backend (`meta_api`) and
the code generator (`pages-compiler`) can route by shape. v1 components keep
working through the existing pipeline until they're migrated.

## Why v2 (what v1 doesn't handle)

v1 declares each dependency as `{ package, label, imports: string[] }` where
`imports` is always treated as named exports, with two heuristics:

- one entry → default export
- `*` → namespace import
- many entries → named imports

Customers will routinely need things that this shape can't express:

- Mixed default + named from the same package (`import Foo, { Bar } from 'pkg'`)
- Multiple bindings from one package at different subpaths
  (`import { x } from 'pkg/a'` _and_ `import { y } from 'pkg/b'`)
- Stylesheets that ship with the package (`import 'pkg/style.css'`)
- Side-effect-only loads (polyfills, plugin registration)
- Disambiguating "default export" from "one named export"

## Proposed schema

```jsonc
{
  "package":     "name@version",           // required
  "imports":     [                         // optional; bindings exposed to the component
    {
      "as":      "string",                 // required within an entry
      "subpath": "rel/path/in/package",    // optional
      "import":  "default" | "*"           // optional; omit = side-effect import
                  | ["A", "B"]             //   array          → named
                  | { "default": "X",      //   object         → default + named together
                      "named": ["A"] }
    }
  ],
  "stylesheets": ["path/in/package.css"]   // optional; relative to package root
}
```

- A component's `dependencies` is an array of these entries.
- Each entry is one npm package, with its version declared once.
- Each binding within `imports` lands on the runtime `dependencies` prop keyed
  by `as`.
- `as` keys are global across the component — every `as` value in one
  component must be unique. Different components don't share the namespace.

## Walk-through: FullCalendar v4

The npm docs for FullCalendar's React integration tell a customer to run:

```
npm install @fullcalendar/react @fullcalendar/daygrid @fullcalendar/list @fullcalendar/core
```

…and write a component that looks like this:

```jsx
import React from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import listWeek from '@fullcalendar/list';
import '@fullcalendar/core/main.css';
import '@fullcalendar/daygrid/main.css';
import '@fullcalendar/list/main.css';

export default class DemoApp extends React.Component {
  constructor() {
    super();
    this.state = {
      calendarEvents: [{ title: 'Event Now', start: new Date() }],
    };
  }
  render() {
    return (
      <div>
        <FullCalendar
          events={this.state.calendarEvents}
          defaultView="dayGridMonth"
          plugins={[dayGridPlugin]}
          header={{ left: 'prev,next today', center: 'title', right: 'listWeek' }}
        />
        <FullCalendar
          defaultView="listWeek"
          plugins={[listWeek]}
          events={this.state.calendarEvents}
        />
      </div>
    );
  }
}
```

### As a v2 dependency block

```json
"dependencies": [
  { "package": "@fullcalendar/react@4.4.2",
    "imports": [{ "as": "FullCalendar", "import": "default" }] },

  { "package":     "@fullcalendar/daygrid@4.4.2",
    "imports":     [{ "as": "dayGridPlugin", "import": "default" }],
    "stylesheets": ["main.css"] },

  { "package":     "@fullcalendar/list@4.4.2",
    "imports":     [{ "as": "listWeek", "import": "default" }],
    "stylesheets": ["main.css"] },

  { "package":     "@fullcalendar/core@4.4.2",
    "stylesheets": ["main.css"] }
]
```

The `@fullcalendar/core` row has no `imports` — it exists only to load
`main.css`. `@fullcalendar/core`'s JS is pulled in transitively by
`@fullcalendar/react` via esm.sh's peer-dep resolution, so we don't need to
import it explicitly.

### Component code, adapted to the v2 runtime contract

```jsx
(() => {
  const { FullCalendar, dayGridPlugin, listWeek } = dependencies;

  class DemoApp extends React.Component {
    constructor() {
      super();
      this.state = {
        calendarEvents: [{ title: 'Event Now', start: new Date() }],
      };
    }
    render() {
      return (
        <div>
          <FullCalendar
            events={this.state.calendarEvents}
            defaultView="dayGridMonth"
            plugins={[dayGridPlugin]}
            header={{ left: 'prev,next today', center: 'title', right: 'listWeek' }}
          />
          <FullCalendar
            defaultView="listWeek"
            plugins={[listWeek]}
            events={this.state.calendarEvents}
          />
        </div>
      );
    }
  }

  return <DemoApp />;
})()
```

The only structural changes from the npm version:

- The three JS `import` lines collapse into one destructure from
  `dependencies`.
- The three CSS `import` lines disappear — the resolver injects `<link>` tags
  for them based on the `stylesheets` declarations.
- The class is declared inside the IIFE because the runtime `Function` wrapper
  has no module scope.

## Extended use cases

### 1. Multiple bindings from the same package, with subpaths

```jsx
import { Client } from '@microsoft/microsoft-graph-client';
import * as MsalAuthProvider
  from '@microsoft/microsoft-graph-client/authProviders/authCodeMsalBrowser';
import { AuthenticationHandler, RetryHandler }
  from '@microsoft/microsoft-graph-client/lib/src/middleware';
```

```json
{
  "package": "@microsoft/microsoft-graph-client@3.0.0",
  "imports": [
    { "as": "GraphClient",      "import": ["Client"] },
    { "as": "MsalAuthProvider", "subpath": "authProviders/authCodeMsalBrowser",
                                "import": "*" },
    { "as": "GraphTypes",       "subpath": "lib/src/middleware",
                                "import": ["AuthenticationHandler", "RetryHandler"] }
  ]
}
```

Three bindings, three subpaths, one version declared once. The resolver fetches
each `package+subpath` combination independently (each is its own ESM module).

### 2. Default + named together

```jsx
import FullCalendar, { CalendarApi } from '@fullcalendar/react';
```

```json
{
  "package": "@fullcalendar/react@4.4.2",
  "imports": [
    { "as": "fc", "import": { "default": "FullCalendar", "named": ["CalendarApi"] } }
  ]
}
```

Component code:

```js
const { default: FullCalendar, CalendarApi } = dependencies.fc;
```

### 3. Namespace import

```jsx
import * as d3 from 'd3';
```

```json
{
  "package": "d3@7.9.0",
  "imports": [{ "as": "d3", "import": "*" }]
}
```

### 4. Renamed named imports

```jsx
import { Calendar as Cal } from '@fullcalendar/core';
```

```json
{
  "package": "@fullcalendar/core@4.4.2",
  "imports": [{ "as": "fcCore", "import": { "named": { "Calendar": "Cal" } } }]
}
```

Component code: `const { Cal } = dependencies.fcCore;`

### 5. Side-effect-only (polyfill / plugin registration)

```jsx
import 'some-polyfill';
```

```json
{ "package": "some-polyfill@1.0.0" }
```

No `imports`, no `stylesheets` — the resolver still loads the module so its
side effects run, but nothing is bound on `dependencies`.

### 6. CSS-only from a sibling package

Already shown in the FullCalendar example — `@fullcalendar/core@4.4.2` with
only a `stylesheets` array. This is the natural way to express "I need this
package's CSS but not its JS bindings."

## `[]` vs `{}` — when each shape applies

The schema mixes JSON arrays and objects deliberately. The rule is:

- **`[ ... ]` (array)** wherever you have a **list of peers**: multiple
  bindings, multiple stylesheets, multiple named exports to grab without
  renaming.
- **`{ ... }` (object)** wherever you have a **structured value with named
  fields**: a single binding (which has `as`/`subpath`/`import`), or an
  `import` that combines a default plus named exports, or a rename map.

The `import` field in particular uses the *simplest shape that fits*:

| You want…                                       | `import` value                            |
| ----------------------------------------------- | ----------------------------------------- |
| Just the default export                         | `"default"` (string)                      |
| The whole module as a namespace (`import * as`) | `"*"` (string)                            |
| A list of named exports, no renames             | `["Foo", "Bar"]` (array)                  |
| Named exports with **renames**                  | `{ "named": { "Foo": "F" } }` (object)    |
| Default **and** named together                  | `{ "default": "Foo", "named": [...] }`    |
| Nothing — just load it for side effects         | omit the `import` field entirely          |

Inside the object form, `named` itself can be either an **array** (no
renames: `["Foo", "Bar"]`) or an **object map** (renames: `{ "Foo": "F" }`).
Same array-vs-object rule again: a flat list is an array, a structured
mapping is an object.

> **Yes, aliasing named imports is supported.** Use the object form of
> `named` — `{ "originalExportName": "localName" }`. Example 4 below shows
> this, and the comprehensive example pulls it together with everything else.

## Comprehensive example

A single (made-up) widget that exercises every option the schema offers:
default, namespace, named, named-with-renames, default + named together,
multiple subpaths within one package, side-effect-only, stylesheets, and
a CSS-only sibling row.

```json
"dependencies": [
  /* 1. Default import + a stylesheet that ships with the package. */
  { "package":     "@fullcalendar/react@4.4.2",
    "imports":     [{ "as": "FullCalendar", "import": "default" }],
    "stylesheets": ["main.css"] },

  /* 2. Plain named imports — no renames, so `import` is an array. */
  { "package": "recharts@2.13.0",
    "imports": [
      { "as": "charts", "import": ["BarChart", "LineChart", "XAxis", "YAxis"] }
    ] },

  /* 3. Namespace import (`import * as dayjs from 'dayjs'`). */
  { "package": "dayjs@1.11.10",
    "imports": [{ "as": "dayjs", "import": "*" }] },

  /* 4. Default + named together from one package. `import` is an object
        because we're combining two concerns; `named` here is an array
        because none of the named exports are renamed. */
  { "package": "@fullcalendar/core@4.4.2",
    "imports": [
      { "as": "fcCore",
        "import": { "default": "Calendar", "named": ["EventApi"] } }
    ] },

  /* 5. Renamed named imports. `named` switches from array to object:
        keys are the export names in the package, values are the local
        names the widget will use.
          ≈  import { debounce as deb, throttle as thr } from 'lodash-es' */
  { "package": "lodash-es@4.17.21",
    "imports": [
      { "as": "lodash",
        "import": { "named": { "debounce": "deb", "throttle": "thr" } } }
    ] },

  /* 6. Multiple bindings from one package, each at a different subpath.
        Three rows under `imports`, one package row, one version. */
  { "package": "@microsoft/microsoft-graph-client@3.0.0",
    "imports": [
      { "as": "GraphClient",      "import": ["Client"] },
      { "as": "MsalAuthProvider", "subpath": "authProviders/authCodeMsalBrowser",
                                  "import": "*" },
      { "as": "GraphMiddleware",  "subpath": "lib/src/middleware",
                                  "import": ["AuthenticationHandler", "RetryHandler"] }
    ] },

  /* 7. Side-effect-only load (polyfill, plugin registration). No
        `imports`, no `stylesheets` — the resolver still imports the
        module so its side effects run, but nothing lands on
        `dependencies`. */
  { "package": "core-js@3.34.0" },

  /* 8. CSS-only sibling — pulls in a stylesheet but binds no JS.
        Same idea as @fullcalendar/core in the FullCalendar walk-through. */
  { "package":     "@fullcalendar/daygrid@4.4.2",
    "stylesheets": ["main.css"] }
]
```

### What the widget sees

```js
(() => {
  const {
    FullCalendar,                                              // 1
    charts: { BarChart, LineChart, XAxis, YAxis },             // 2
    dayjs,                                                     // 3
    fcCore: { default: Calendar, EventApi },                   // 4
    lodash: { deb, thr },                                      // 5
    GraphClient: { Client },                                   // 6a
    MsalAuthProvider,                                          // 6b
    GraphMiddleware: { AuthenticationHandler, RetryHandler },  // 6c
  } = dependencies;
  // core-js (7) ran on load; nothing to destructure.
  // @fullcalendar/daygrid's CSS (8) was injected as a <link> tag.

  return <FullCalendar /* ... */ />;
})()
```

A few things to notice:

- Every top-level key on `dependencies` is the `as` of an `imports` entry.
  `as` must be unique within a component.
- Whether a key holds the binding directly (`FullCalendar`, `dayjs`) or an
  object you destructure from (`charts`, `lodash`, `GraphClient`) depends on
  the shape of `import` for that entry — single default/namespace lands
  directly; arrays and objects land as namespaces you destructure.
- Stylesheets and side-effect-only rows never appear on `dependencies` —
  they're handled by the resolver around the component, not exposed to it.

## Design time vs runtime

The schema feeds two execution environments, and they look intentionally
different to the customer authoring a component. Customers only ever write
the design-time form; the runtime form is generated for them.

### Design time — widgets-playground and pretty-betty

The configuration UIs resolve dependencies dynamically in the browser (no
build step), via esm.sh or the local runtime-modules manifest, and pass the
loaded bindings to the component through a `dependencies` prop. Every JSX
block in this document up to this point has been showing this form:

```jsx
(() => {
  const { FullCalendar } = dependencies;       // design-time injection
  return <FullCalendar /* ... */ />;
})()
```

Why a `dependencies` prop: at design time the widget JSX is evaluated through
`new Function(...)` inside the browser. There's no module scope and no
bundler, so a real `import` statement has nowhere to bind. We need a channel
from the resolver into the component's scope, and `dependencies` is that
channel.

### Runtime — apps generated by pages-compiler

For the deployed app, pages-compiler lowers the same schema into ordinary ES
imports and a regular `package.json`. The widget becomes normal source code:
no `dependencies` prop, no in-browser resolver, nothing to indicate it ever
came from a configuration UI.

```jsx
// Generated source — what ships in the customer's app
import FullCalendar from '@fullcalendar/react';
import '@fullcalendar/react/main.css';

export const Widget = () => <FullCalendar /* ... */ />;
```

The lowering is mechanical: one `import` statement per `imports[]` entry,
one `import 'pkg/path.css'` per stylesheet, one `package.json` row per
package, side-effect rows become bare `import 'pkg'`. Renames and
default-plus-named combinations from the schema map directly onto the
matching JS `import` syntax.

### Why the two forms diverge

The goal is for component code to read the same across both environments —
a developer reading a generated `Widget.jsx` and the same widget's
design-time JSX should recognize them as the same component. The
`dependencies` prop is the visible seam that breaks that symmetry, and
it's an unavoidable one: the browser can evaluate dynamic JSX *or* it can
use `import` statements, not both.

So we accept the asymmetry deliberately and keep it minimal:

- The **schema** customers write is identical in both environments.
- The **component JSX** at design time references `dependencies`.
- The **generated code** uses ordinary `import` statements, because the
  bundler does at build time what the resolver does in-browser.

Developers writing pages-compiler output would never reach for a
`dependencies` prop — they'd write imports. That's the runtime we ship,
and it should look like code a developer wrote by hand.

## Design-time contract

What the component code sees in the playground / pretty-betty:

```js
dependencies = {
  FullCalendar:    <default export of @fullcalendar/react>,
  dayGridPlugin:   <default export of @fullcalendar/daygrid>,
  listWeek:        <default export of @fullcalendar/list>,
  // ...one entry per `as` across all packages
};
```

What happens around it:

- Each `package+subpath` is fetched once per component runtime. The resolver
  de-dupes by URL across widgets so the same dependency isn't loaded twice.
- Each `stylesheet` URL is injected as a `<link rel="stylesheet">` once per
  page, even if multiple components declare it.
- Side-effect-only rows trigger an `import()` call but bind nothing.

## React-version mismatches at design time

The configuration UIs resolve dependencies against a selectable React version,
defaulting to the design-time host's React (17). A dependency can be
incompatible with that version — its `peerDependencies.react` excludes it, or
its bundle calls a React API that version doesn't have (e.g. recharts uses
`useId`, added in React 18). That's *not* a real failure: the compiled app runs
a newer React (19) where the same dependency works. So in **design time** we
don't block on it.

Instead, the preview still renders the component, with the incompatible
binding simply absent from `dependencies`, and:

- If the component returns early on `isDev` (`const isDev = env === 'dev'`;
  `if (isDev) return <p>…</p>;`), that output is shown. This is the author's
  hook to render a purpose-built design-time placeholder.
- Otherwise, if the component crashes reaching for the missing binding, a
  neutral default placeholder is shown ("Preview unavailable on React N — will
  render once compiled"), not a hard error.

This only applies to **React-version** incompatibility in **design time**.
Genuine resolution failures (missing package, network error, a version that
doesn't exist) still surface as hard errors in every mode, and the explicit
prod/runtime mode shows the real error too — there's no newer React waiting to
rescue it there.

## v1 → v2 at a glance

| Concern                | v1                                       | v2                                              |
| ---------------------- | ---------------------------------------- | ----------------------------------------------- |
| Identity per row       | one package, one label                   | one package, many bindings                      |
| Binding shape          | always named, with heuristics            | explicit (`"default"`, `"*"`, array, object)    |
| Stylesheets            | —                                        | `stylesheets: [...]`                            |
| Side-effect-only       | —                                        | empty `imports` and `stylesheets`               |
| Subpaths               | —                                        | per-binding `subpath`                           |
| Version per package    | repeated per row if reused               | declared once                                   |
| Runtime delivery       | UMD bundle via `bundle-generator`        | ESM via esm.sh (or local manifest)              |

Backend dispatch: v1 rows carry `label`, v2 rows carry `imports`. That presence
check is sufficient to route on, but see open question 4 below.

## Open questions for review

### 1. `import` field — union or split?

```jsonc
// Union (one polymorphic field)
{ "as": "X", "import": "default" }
{ "as": "X", "import": ["A","B"] }
{ "as": "X", "import": { "default": "X", "named": ["A"] } }

// Split (one explicit field per concern)
{ "as": "X", "default": true }
{ "as": "X", "named": ["A","B"] }
{ "as": "X", "default": true, "named": ["A"] }
```

Union reads more like a real `import` statement; split is easier to validate
and document. Audience question: which is the better tradeoff for the
customers who'll write this by hand?

### 2. Semantics of a bare package row

```json
{ "package": "polyfill@1.0.0" }
```

- A — valid, side-effect load (current proposal)
- B — valid, install in `package.json` but don't load at runtime
- C — reject; require either `imports` or `stylesheets`

If we don't pick deliberately, we'll get all three behaviors across components.

### 3. Where can `subpath` live?

Currently per-binding only. If a package always imports from the same subpath,
customers would repeat it. We could allow a package-level default, but that
adds a sharper edge to the schema. Worth confirming the per-binding form is
sufficient for known customer cases.

### 4. Versioning at the storage layer

How does `meta_api` decide whether a stored row is v1 or v2?

- Discriminator field per row (`"schema": 2`)
- Discriminator at the component level (`dependencies_schema: 2`)
- Shape detection only (no extra field)

Per-component discriminator forces a deliberate migration boundary and avoids
mixing v1 and v2 rows in one component — probably the cleanest.

### 5. Stylesheet de-duplication

Widget A and Widget B both reference `@fullcalendar/core@4.4.2`'s `main.css`.
Should the playground/pretty-betty runtime de-dup by URL (proposed: yes) or
allow duplicate `<link>` tags (current behavior: would duplicate)? Generated
apps don't have this problem because the bundler de-dups for us.

### 6. Naming: `imports` vs `bindings`

The outer array is currently `imports`; each entry has its own `import` field.
Slightly recursive. Renaming the outer array to `bindings` removes the
ambiguity. Either works.

### 7. Customer-doc surface area

The "CSS-only from a sibling package" pattern only exists because of how some
libraries split their CSS. Document it as a first-class pattern, or expect
customers to figure it out from the schema?

## Downstream impact (summary, for context)

- **`meta_api`** — new embedded schema. `BlueprintDependencyV2` has fields
  `package`, `imports` (embedded `has_many`), and `stylesheets`. Each `Import`
  entry has `as`, `subpath`, and `import` (variant of string / array / map).
  v1 schema stays in place for unmigrated components.
- **`pages-compiler`** — extends `toDependencyImport`. One generated `import`
  statement per `imports[]` entry, one per stylesheet, one `package.json` entry
  per package row. No more `bundle-generator` dependency.
- **`pretty-betty` / `widgets-playground`** — extends `resolveDependencies` to
  honor the explicit binding shape (drops the `normalizeModule` heuristics) and
  to inject `<link>` tags for stylesheets. The component-facing
  `dependencies` prop contract is unchanged in name; only its construction
  changes.
- **`bundle-generator`** — not used by v2 components. Stays for v1 components
  during the transition window.
