# Transition

A container that animates its children in and out, with the enter and exit
animations configured independently.

## Options

- **Initial visibility** — whether it starts shown or hidden. Ignored in
  the Studio canvas, where content always renders so it stays
  selectable/editable.
- **Show transition** / **Hide transition** — `None`, `Fade`, `Grow`,
  `Slide`, `Zoom`, `Collapse`, each with its own duration (and direction /
  collapsed size where relevant). Show and hide can use different types,
  e.g. fade in / slide out. If a real type is set, that animation always
  plays once on render — there's no separate "animate on load" toggle.
- **Hidden behavior** — what happens once hidden: `Reserve space` (stays
  mounted, keeps its box), `Collapse space` (stays mounted but
  `display: none` once hidden — no other option gives this), or
  `Remove from DOM` (default, fully unmounted).
- **Reserve space before first show** — only shown for `Reserve space`;
  the other two behaviors already take no space before the first show.

## Interactions

- **Show** / **Hide** / **Show/Hide** — no parameters. Type and duration
  come entirely from the options above; the page builder's interaction
  picker can't bind a typeable literal or an enum to a custom function
  parameter, so a per-call `duration`/`type` override wasn't usable.

## Events

- **OnRender**, **OnEntered**, **OnExited**

## Implementation notes

- `phase` tracks whichever of the show/hide configs is currently active.
  Switching phase settles for one tick before flipping visibility,
  otherwise the newly-mounted transition component starts already at its
  end state and no animation plays.
