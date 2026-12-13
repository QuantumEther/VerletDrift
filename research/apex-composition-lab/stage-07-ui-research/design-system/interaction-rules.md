# Interaction rules for a future implementation

## Input ownership

1. A blocking dialog owns Tab, Shift+Tab, Escape and activation. Clear host keys before opening, suppress global drive events during the modal lifetime, release on blur, and restore focus to the opener. A native dialog provides focus containment but cannot by itself suppress a global event listener.
2. Native fields and menus own text entry, shortcuts and arrows while editing. Respect native text undo. Escape first cancels a drag, pending wire or local edit. A second Escape may close the tool. A visible return-to-drive action releases focus.
3. Otherwise preserve W/D/Up for chosen throttle, A clutch, S/Down brake, digits 1–6, N neutral, Q/E relative shift, 7 reverse, R start when stopped. Keep key level visible and reserve letters for driving while live. Always handle keyup even after a focus change. A camera pan or graph gesture cannot also perform a gear change. Space conflicts with native controls, so reserve it for a focused action in the prototypes. No dedicated handbrake was established.
4. Pointer pedals take capture and release on cancellation. Provide both direct spatial manipulation and a keyboard equivalent. Scroll locally in long tables and graph catalogs. Do not bind plain wheel to a value without focus. Use a stable restore command after expanding, hiding or maximizing a tool. Never place a modal atop the only safety-relevant readout during active input.

## Edits and navigation

- Changing tools carries the active patch, preview status, listener, transport, selection and monitor context forward. A click on a browse row only changes selection. Solo, audition and activation have separate commands. An inspector opening cannot change the engine, routing or voice.
- Dragging updates live. One complete gesture is one undo item, including coupled parameters. Keep file handles, moving telemetry, monitor zoom, selection and playback time outside parameter undo. Escape during a gesture restores the starting value. Name the affected parameter alongside Undo and Redo.
- A driven field identifies manual fallback and actual target. Unit adapters display both sides. Validation happens before replacement. Show rejected source, required quantity, and compatible remedies. A disabled control exposes its blocker beside it. Preserve unsupported historical routes until the operator explicitly changes them.
- Use native progress semantics while decoding. The loader tracks each generation independently. Show “previous active” only if confirmed by the consumer. A destructive replacement requires explicit intent. Do not claim instant rollback for a discarded recording.
- View collapse is a rendering decision. A held trace pins history. If production can only pause acquisition, label the resulting gap. Record-arm and retrospective buffer status survive navigation. Surface an unambiguous exit from isolated monitoring.

These are design rules. The prototypes implement representative gestures and simplified edit history. They do not model hardware keys, every shortcut, complete routing, file persistence, voice handoff, or actual DSP.
