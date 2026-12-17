# Tested invariants

The candidate builder is exercised before apply, with the original graph and UID restored in a finally clause. The compiler builds a topological execution order, enforces one link per destination socket and rejects a back edge even in a disconnected component.

Eight seeded sequences of 100 socket edits ran through the production candidate builder. The harness independently checked graph identity and byte-equivalent JSON after each candidate operation, every candidate plan's edge order and the equivalence of master reachability under reversed arrays. Each accepted candidate became the next state. There were 380 accepted candidates, 420 rejected and 332 accepted inlet replacements. All 380 reverse-order checks passed. Candidate-level tests do not attest UI history length, sound continuity or array order at the level of simultaneous event dispatch.

## Counterexample

The interface validator verifies socket names, member ownership, duplicate binding targets and publication of cross-boundary links. It allows a persisted nonnumeric port serial, which the allocator later uses in Math.max. See the invalid and repaired project fixtures and EVIDENCE/verification.json. The malformed fixture kept its existing five sockets and failed to publish. Removing only the allocator field allowed a sixth.

## Reproducible value probes

At 3,000 RPM and four cylinders × four harmonic, Firing produced 400 Hz. Octave fold produced 200 Hz with a 196 Hz pivot, while Unfolded remained 400 Hz. A downstream +1,200 cent Transpose receiving Unfolded produced 800 Hz. For Map Bypass, the stage produced no numeric output. A legacy oscillator fell back to its 220 Hz local pitch. See the audio investigation for receiver-specific behavior. A muted 440 Hz constant still supplied 440 Hz. The audio mute pathway acts on rack outputs, so this control flag alone is insufficient to establish a mute UX defect.

Untested generated operations include arbitrary group edits, undo/redo interleavings, resource loading races, save round-trips of generated graphs and long-running event histories.

## Browser history and numerical follow-up

In a saved two-register project, an invalid Pitch-to-master edit preserved the previously connected audio route and history length. A different valid Pitch replacement added history, undo restored byte-identical graph JSON, and redo restored the edit. Frozen routing and Layout Lock preserved the signal fingerprint and the locked graph refused cable edits. The script activates actual editor sockets via keyboard. See EVIDENCE/history.json.

All 80 deterministic numerical vectors matched their independent expected values. Four malformed fixtures were rejected, covering identical map endpoints, NaN, an out-of-range exponent and fractional cylinder count. Vector coverage is in EVIDENCE/math.json. Zero-length or inactive audio output is recorded separately from a computed control value.
