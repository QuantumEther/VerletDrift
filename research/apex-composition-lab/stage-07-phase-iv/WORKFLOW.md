# Local workflow and questionnaire

Open the native [Workflow panel](../stage-07/index.html?phase4=workflow). Tracking starts only after **Start local tracking**. It is scoped to this page and pauses when you ask. The listener stores IDs, counts and durations locally. It avoids recording value contents, query text, filenames and audio. The panel can exclude a control and remove its prior usage and pair counts. Reset clears usage while keeping placement decisions. Export produces a local JSON file.

The questionnaire reads current entries from the application parameter registry. You can search the name, ID and category, then select a display location or leave it undecided. The chosen presentation is separate from graph and preset state. Opening this panel does not move any controls or assign a new writer. This pass does not merge earlier audit decisions into production preferences automatically.

Suggestions rank commonly changed controls and recurring pairs. Workspace visits are sampled at one-second intervals. Finder counts visits and locate delays when available. Undo measures the native button click. Knob handlers that synthesize input updates, keyboard Undo, detailed pin activity, graph navigation gestures and visits shorter than one sampling interval can be under-represented. Use the output to guide a design review. It is not an exhaustive replay of your session.

[Browser workflow and local persistence smoke](performance-results.json)
