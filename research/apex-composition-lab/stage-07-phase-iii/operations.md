# Shared mathematical and logical operations

Stage 07 provides **48 Foundation choices** in a single shared registry. This includes 33 numerical operations and conversions, nine comparisons, four Boolean operators, Select and one typed Constant choice. Each choice is backed by the same implementation in WIRE19 and Studio. The Foundation node uses a compact operation selector. Choosing an operation declares the input sockets, their units, editable defaults and the output contract. Saved configurations carry a version. The operation library does not rewrite a historical node, alter the audio clock or change the ownership rules of a target.

| Category | Choices |
| --- | --- |
| Arithmetic and bounds | Add, Subtract, Multiply, Divide, Negate, Absolute, Minimum, Maximum, Clamp, Power, Square root, Modulo |
| Representation and interpolation | Floor, Ceiling, Round, Fraction, Linear interpolation, Map Range, Sign, Wrap, Ping-pong |
| Exponential and angular | Exponential, natural/base-2/base-10 logarithms, Sine, Cosine, Tangent, inverse Sine/Cosine/Tangent |
| Explicit conversions | Cents to frequency ratio, Decibels to amplitude gain |
| Comparisons | Greater, greater/equal, less, less/equal, equal, not equal, approximately equal, within, outside |
| Boolean | AND, OR, NOT, XOR |
| Value selection and literals | Select, Typed Constant, including Boolean literals |

Comparisons require compatible quantities and compare after converting to the declared representation of A. Exact equality uses binary64 equality. Approximately equal uses an absolute tolerance in the units of A, converted from its own declared compatible representation. Within includes the endpoints. Outside excludes them. Boolean operators accept only Boolean signals and Boolean defaults. Select uses a Boolean condition and compatible branches. It returns the selected branch's value in the declared output representation. The enclosing graph still evaluates its normal upstream dependencies. The selected result can remain valid if the other upstream result is unavailable. Audio switching, event fan-out and conditional execution of effectful branches require separate contracts.

## Dimensions and semantic roles

The existing quantity registry remains authoritative for units, conversions and diagnostics. Foundation distinguishes rotational speed from frequency even though both have dimension T⁻¹. Ratios can explicitly represent a proportion, gain, throttle, or a named semantic role. A matching unit and a matching physical dimension still require compatible semantics. Map Range deliberately relates two configured quantities. A typed constant author can declare 440 Hz, 1,000 RPM, 250 ms, 0.5 ratio, −6 dB, 120 cents, 1 metre, 90 degrees, or a Boolean.

Add, subtract, min, max, lerp, modulo and comparisons do their pairwise arithmetic in A's representation. Thus 1 s + 250 ms is 1.25 s, and 1800 RPM + 200 RPM is 2000 RPM. For multiply and divide, dimensional powers add or subtract. A plain multiplier preserves the other operand's quantity. Examples include distance / duration → speed, speed / duration → acceleration, throttle / duration → throttle rate, frequency × ratio → frequency, frequency / same semantic frequency → proportion, and gain × gain → linear amplitude gain. Where no named result exists, the output reports a derived dimension in coherent SI. An arbitrary derived semantic quantity has no automatically configurable input in the current catalog. Use a known quantity boundary or explicit experimental operator work before expecting such a result to connect.

Power, root and arbitrary log/exponential operations operate on permitted dimensionless representations. Trigonometric inputs use angle units and inverse trig emits radians by default. Exponents do not silently change dimensions on a graph that could choose a different exponent each evaluation. More general units would need exponent and result-type rules that can be proved at connection time. Cents uses 2^(cents/1200) and emits a frequency multiplier. The explicit amplitude-decibel operation uses 10^(dB/20). Decibels are not treated as a multiplicative ratio or a plain addend. Numerically similar knobs such as filter threshold and amplitude gain cannot be equated through an implicit conversion.

## Runtime domain rules

| Case | Foundation behaviour |
| --- | --- |
| Disconnected input | Editable typed default |
| Connected and unavailable selected input | No finite output and diagnostic |
| Division by zero | Invalid |
| Negative square root, invalid inverse trig, log of a nonpositive value | Invalid |
| Nonfinite input, converted value or result | Invalid |
| Representable subnormal or underflow to zero | Finite IEEE 754 result |
| Zero-width Map Range input or reversed clamp bounds | Invalid |
| Reversed Map Range input or output interval | Supported |
| Equal Map Range output endpoints | Supported as a constant |
| Map interpolation outside range | Clamped by default, independently editable |
| Wrap and Ping-pong | Require a positive period |
| Modulo | Positive periods, lowest nonnegative residue |
| Round | Ties toward positive infinity |
| Fraction | Input minus its floor in the configured representation |

The evaluator compiles the operation and representation conversions once per graph edit. Foundation returns an unavailable value on a domain error and carries a short explanatory message separately from the numeric or Boolean stream. Legacy raw cable transfers retain existing behaviour. Foundation links require explicit versioned bindings and validation. Numeric targets continue to use the destination runtime's existing clamp, override and scheduling policy.

## Verification

Run `node operations.test.cjs`, `node quantities.test.cjs` and `node adapters.test.cjs` in the Stage 07 directory. The operation suite exercises all 48 choices, valid defaults and stable JSON configuration round trips, known derived dimensions, semantic rejection, conversion, invalid domains, stepped selection and Boolean cable validation. Browser integration tests exercise editor creation, saved graph loading, binding, rendering and live value reads. The registry tests verify control computations. They do not measure hardware audio.
