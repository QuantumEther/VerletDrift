# A · Unified workstation

One stationary rail carries the vehicle controls and two critical gains. A single spectral surface remains mounted under the task area in every workspace except Session. The current preset, active patch, preview and synthetic audio state persist in two narrow rows. Choose a task across the top. The rail stays in the same place, so the eye can return to the same gear, needle, and pedal positions during editing.

## Walkthrough

| Scenario | Action sequence | What to watch |
| --- | --- | --- |
| Resume | Session → Load demo folder → Replace engine → VW 1.0 L → Track → Start & drive. Click Sound on for synthetic monitoring. | Missing gear mechanics is optional. Track changes the listener and keyboard level independently of the active patch. Session hides the waterfall. Starting the engine does not grant browser audio permission by itself. |
| Drive | Hold W in neutral. Hold A, tap 2, press S, then release the pedals. Drag Throttle horizontally to vary input. Use N to return to neutral. | Gear, pedal percentages and waterfall stay visible. A, W and S remain available in the nonmodal workspaces. Select menus take keyboard focus until changed or dismissed. |
| Balance | Cockpit → Mixer. Change Primary Bayan, compare the right-hand reeds, drag the amber listener or use the X and Y sliders. | The listening position and four faders share the page with the waterfall. The mirrored rail faders update immediately. The stereo field is schematic and the source labels indicate approximate directions. |
| Transient | Blip W, choose Bayan, Freeze, Inspect, change history or frequency range, Back to drive, Resume. | Frozen and live states are distinct. Source changes can be compared on the pinned history. Collapse switches the Cockpit to long faders and hides plotting. Capture continues. Restore waterfall reverses this. |
| Instrument | Gallery → Colossus → Audition → Inspect patch → Activate → Cockpit. | Selection changes the candidate only. Audition starts synthetic sound. End preview restores monitoring of the active instrument. Activation applies the selected instrument. |
| Signal | Patch Studio → Map Range → RPM cable. Try a neutral rev and compare the two RPM values and the mapped target with the waterfall. | One selectable upstream cable demonstrates a plausible exact WIRE19 binding. The projected destination is illustrative. The separate Patch output slider acts on the shared patch bus. |
| Recover | After changing a gain, drag the listener then choose Undo. In Session, stop the engine, choose Replace engine → Damaged WAV. | Undo restores the previous listener coordinates without undoing the gain. The failed WAV keeps the previous engine available. Escape closes the chooser. |

## Constraints to test with the operator

The stable instrument rail makes keyboard driving easy to resume but spends width even during authoring. Collapsing the waterfall recovers graph height. Activation and audition have distinct scopes, while changing monitor source can still leave the operator viewing a bus different from the one of interest. Selecting another candidate during preview intentionally leaves the existing preview audible until the operator changes it. Verify this with a real comparison task.

The prototype uses a generated harmonic display, simulated assets and simple oscillators. Presets cover a subset of controls. The four named instruments vary tonal parameters and illustrate different destinations. The read-only graph is an inspection exercise. It neither edits a production routing graph nor modulates a live gain. The Session chooser accepts fixtures only. The modal is only available while the engine is stopped. Undo covers faders, pose changes, activation and the vehicle preset. Reload resets the session.

A future build could bind the rail to existing owners and reuse one capture buffer across workspaces. Suspend hidden editor work and graph overlays. Keep the rail paint independent of simulation and PCM. This model leaves more UI active while working in the graph, so compare foreground cost on real hardware before adoption.
