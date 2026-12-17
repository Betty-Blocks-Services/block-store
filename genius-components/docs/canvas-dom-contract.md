# Canvas DOM contract — data attributes between the IDE and widgets

Widgets and the IDE (pretty-betty) live in separate repositories and share no
code: a widget's JSX is stored as a blueprint, compiled, and rendered by the
IDE straight into the canvas DOM (there is no iframe). That shared document is
the only channel the two sides have, and they coordinate through a small set
of `data-*` attributes on it. Nothing type-checks this contract — if either
side renames or repurposes an attribute, the other side breaks silently. This
document is the single place where the contract is written down.

Every attribute below has a direction: one side writes it, the other queries
or observes it.

| Attribute | Written by | Read by | Purpose |
| --- | --- | --- | --- |
| `data-uuid` | IDE | IDE and widgets | Maps a DOM element to its component id |
| `data-root-component` | IDE | Widgets | Marks the currently selected component |
| `data-drop-anchor` | Widgets | IDE | Measurement anchor for the drop indicator when the widget root has no box |

## `data-uuid`

The IDE stamps the root element of every canvas component with
`data-uuid="<component id>"`. All IDE features that need to go from a DOM
element back to a component record (control bar positioning, breadcrumb, drop
targeting) resolve through this attribute.

Widgets may also read it — upwards only. The Tab widget, for example, finds
its own component element with `headerRef.current.closest('[data-uuid]')` so
it can observe selection changes on itself. Widgets must never write or
modify `data-uuid`.

## `data-root-component`

The IDE sets `data-root-component` on the element of the component that is
currently selected, and removes it when the selection moves. Widgets can
observe it (with a `MutationObserver` on `attributeFilter:
['data-root-component']`) to react to designtime selection.

The Tab widget uses this to activate its own tab when the builder selects the
Tab or anything inside it, because the builder strips runtime `onClick`
handlers at designtime — without it, selecting a background tab could not
switch the visible panel.

## `data-drop-anchor`

Written by the widget, read by the IDE. Marks the element whose bounding box
represents the component whenever the widget's own root element has no box of
its own.

The drop indicator (the insertion line shown while dragging) is positioned
against `getBoundingClientRect()` of the component element. A widget whose
root is `display: contents` — like Tab, whose header and panel are flattened
into the parent Tabs flex container — measures 0×0, which leaves the
indicator with nothing to align against. When the IDE encounters a 0×0
component element it looks for a descendant carrying `data-drop-anchor` and
uses that element's rect instead (`app-component/dropIndicatorHelpers.ts`,
`getDimensions`).

Put the attribute on the single element that best represents where the
component visually lives — the Tab puts it on its header, so dragging a new
Tab next to an existing one aligns the indicator with the header strip.

## Not part of this contract: prefab JSX attributes

Prefab and genius JSX use another family of attributes — `data-label`,
`data-dropzone`, `data-widget`, `data-linked-options`,
`data-page-collection`. Those are consumed when a prefab is parsed or a
genius page is compiled, and never reach the live canvas DOM. Renaming one of
those is a build-time concern, not a canvas concern.
