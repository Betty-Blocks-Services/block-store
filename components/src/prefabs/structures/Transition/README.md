# Transition

A container that animates its children in and out, with the enter and exit
animations configured independently.

## Options

### Visibility

- **Initial visibility** — whether the component starts shown or hidden.
  Ignored in the Studio canvas, where content always renders so it stays
  selectable/editable.

### Show transition

- **Show transition** — animation played when the component becomes
  visible: `None`, `Fade`, `Grow`, `Slide`, `Zoom`, `Collapse`.
- **Show direction** — only shown when Show transition is `Slide`.
- **Show collapsed size** — only shown when Show transition is `Collapse`.
- **Show duration (ms)**

If **Initial visibility** is on and a real Show transition type is set (not
`None`), the enter animation always plays once on render — there's no
separate "animate on load" toggle, the type itself is the toggle.

### Hide transition

- **Hide transition**, **Hide direction**, **Hide collapsed size**,
  **Hide duration (ms)** — same shape as the Show options, but for when the
  component becomes hidden. Show and hide can use different types, e.g.
  fade in / slide out.
- **Hidden behavior** — what happens to the element once hidden:
  - `Reserve space` — stays mounted, keeps its layout box (just invisible).
  - `Collapse space` — stays mounted (state/DOM node survive) but is
    removed from layout (`display: none`) once the hide animation
    finishes. Not offered by `unmountOnExit` alone.
  - `Remove from DOM` (default) — fully unmounted once hidden.
- **Reserve space before first show** — only shown for `Reserve space`,
  since the other two behaviors already take no space before the first
  show. Off avoids reserving space *before* the very first show while still
  reserving it on every hide *after* that.

## Interactions

- **Show** / **Hide** / **Show/Hide** — no parameters. Type and duration
  come entirely from the options above; there is no way to override them
  per interaction call (the page builder's interaction picker only exposes
  primitive parameters bound to another component's value, not a typeable
  literal or an enum/object, so a `duration`/`type` argument was not usable
  in practice — see git history for the abandoned attempts).

## Events

- **OnRender**, **OnEntered**, **OnExited**

## Implementation notes

- `phase` tracks whichever of the show/hide configs is currently in effect
  (type, duration, direction, collapsedSize). Switching phase (e.g. Show
  after Hide with a different type) settles for one tick before flipping
  visibility, otherwise the newly-mounted transition component would start
  already at its end state and no animation would play.
- There is no `displayLogic` option. It used to gate visibility as
  `open = visible && logic`, which meant Show/Hide could never make the
  content visible while the logic evaluated false — that defeated the
  point of interaction-driven show/hide, so it was removed.
