# Typed collections, bounded iteration and editable Maqam

[Open the lab](collections.html) · [Native browser results](collection-results.json) · [Operation comparison CSV](maqam-operation-comparison.csv)

Studio provides three node kinds in **Collections**. **Editable Table** creates a typed column. **Collection Transform** emits a collection and **Collection Value** extracts or reduces it to a scalar. Collection cables have versioned element bindings. The compiler rejects missing or forged bindings and mixed units, even when their quantities match. Use a Map body with an explicit output representation to convert units. Old presets keep their existing schemas. Presets with a collection node export schema 7.

## Author a table and connect it

1. Add **Editable Table**, select an element unit and semantic quantity, then edit the rows. Apply commits through Studio history. The arrow, Copy and Remove actions operate on the row draft. The text field supports comma-separated or whitespace-separated copy and paste. Native preset and group export preserve the column.
2. Add a **Collection Value** node. Choose **At · index** or **Nearest value**, configure its element type to match the table, and apply. Connect the table output to Collection through the usual sockets. Use zero-based integer indices. **Optional period** is zero for a finite list. A positive period searches adjacent wraps.
3. Add **Collection Transform** for iteration. In **Loop body**, select an ordinary Phase III typed operation. The current element comes from the Collection port and the other body inputs have scalar sockets and defaults. Apply operation stages the body, then Apply collection commits the edited node. Use **Bounded Repeat** for a zero-based index without a collection, or use **Range** and **Map** for an arbitrary start and step.
4. Add **Reduce** with a binary body when a native min, max, sum, average or argmin would not express the reduction. The accumulator moves through the body in index order. The initial accumulator is a typed input and becomes the result on an empty list.

Tables preserve numeric or Boolean values and their declared semantics. The unit selector changes the draft type and numeric label. Physical conversion belongs in an explicit operation. Collection transforms preserve each instance’s storage and reuse it at the next synchronous control read. Work per operation is limited to 128 elements, or up to 384 bounded comparisons for the three-octave nearest. Inspector readouts show element and loop counts. The present body executes one prevalidated stateless scalar operation per element. Nested bodies, escaping closures, per-element state, audio-rate iteration, mixed records and FlatMap remain outside the production contract. This also keeps lifetime and resource use clear.

| Operator | Bounds and semantics |
|---|---|
| Length, Slice and Reverse | Empty is valid. Slice uses nonnegative integer half-open bounds clamped to current length. |
| At | A negative, fractional or unavailable index has no output and reports an error. |
| Range, Repeat and Concatenate | Output length cannot exceed 128. Repeat emits the body result at index 0 through count minus one. |
| Nearest and Argmin or Argmax | First occurrence wins ties in scan order. Periodic nearest visits previous, current, then next period, with values in table order. Periodic entries must be in [0, period). |
| Lookup | Parallel key and value tables must have equal lengths. Exact match returns the first key’s value. A missing key has no output. |
| Interpolate Table | Key and result columns must have equal lengths and ascending unique keys. Linear interpolation clamps to end values. |
| Map and Filter | One pure typed body. Filter retains the original element if the body produces true. |
| Sum, Average and Reduce | Native aggregates require a nonempty numeric list. Reduce uses the supplied initial state, even on an empty list. |

## Factory graphs

The three importable Maqam compositions use the same visible graph and different editable tables. Enter **Editable Maqam tuning** to inspect the degree list, tonic selection, relative cents, periodic nearest, register, and two maps. The first map converts the table’s degrees to frequency ratios. The second multiplies those ratios by the tonic. A checked index chooses the degree for audition. The generated Workshop Bronze A4 voice uses the resulting pitch ratio and its gain is exposed on Main. The manual trigger starts the native Studio sample voice. Pitch is latched at strike. To hear edited pitches, strike again.

[Custom · 0, 117, 471, 690](examples/maqam-custom.json) · [Rast](examples/maqam-rast.json) · [Hijaz](examples/maqam-hijaz.json)

Use **Load group** in Studio to instantiate the [independent Maqam group](examples/maqam-reusable-group.json), then connect **Audition audio** to a patch output. For immediate audition use a full composition above.

The graph reproduces the V7 fixed and speed-tracked tonic equations and first-tie periodic quantization with fixed two-cylinder settings. It shares the authoritative production RPM input and sends pitch to the existing native sample voice. The Studio sample pitch limit still applies to the audition voice, independently of the Hz output. The full V7 and V8 implementation also owns phrase progression, per-voice variation, normalization, room routing and timbre. Those paths stay separate. The generated sample is audible output for graph verification. It does not establish parity with acoustic Maqam recordings.

The native browser test ran fixed, tracked and quantized tonic against the original `eb7RootTarget` and `eb7Ratio` on three tables, three registers and eight RPM samples. Across 1,296 pitch targets, maximum error was **2.84 × 10⁻¹⁴ Hz**. An offline render through the native Studio DSP produced 44,100 PCM samples from the generated Workshop Bronze A4 at 44.1 kHz, with peak 0.0331 and RMS 0.00398. The live native voice’s actual buffer playback rate matched the requested degree. Editing the table’s second row from 117 to 173.64 cents updated the target to 243.2102 Hz, and the next strike scheduled the corresponding playback rate. The test also exercises native table editing, undo/redo, serialization and rejecting an invalid binding. It does not rerun the complete 32,148-case Maqam fixture through the new patch, since that fixture covers paths beyond the implemented tone model.

Two additional editable examples demonstrate iteration on other data. [Harmonics and reduction](examples/harmonics.json) constructs an eight-element frequency series and weights via Range, bounded Map, Power and Divide, then reduces the weights. [Nearest rod and attenuation](examples/nearest-rods.json) uses editable rod positions on one dimension and maps signed distance, absolute distance and a linear gain curve, then finds the nearest index. Three-dimensional vectors, coupled rod audio, and per-rod state remain separate work.

## Operation reconciliation

The comparison script recounted the operation occurrences directly from the pinned v6 and v7 experimental JSON graphs and cross-checked them against the Phase III matrix. Excluding the organizational Group identifier, V7 contained 38 computational identifiers. The Phase III distribution was 21 native scalar, five partial scalar, nine isolated and three unsupported. In Phase IV, nine identifiers now have scoped native collection equivalents, including bounded numeric Sum. Four remain partial scalar, FlatMap is isolated, and the three unsupported integer hash operations remain distinct. This is capability coverage per identifier, with each scope recorded in the machine-readable ledger. Boolean XOR does not substitute for integer XOR, and sequential sample allocation is outside the scalar and collection catalogue.

## Reproduce

From `stage-07`, run `node collections.test.cjs` and `node collections-browser.test.cjs`. The browser test uses Playwright and Chromium. Set `CHROMIUM_PATH` for another installed browser. Run `node examples/build-collection-examples.cjs` and `node examples/reconcile-maqam.cjs` from this research directory to regenerate native patches and comparative data. The comparison script uses the pinned prior graphs from the full repository.
