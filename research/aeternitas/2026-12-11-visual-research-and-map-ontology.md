# APEX — AETERNITAS: visual research and behavioral-field design record

**Date:** Friday, December 11, 2026, 15:56 (Asia/Jerusalem, UTC+02:00)  
**Status:** Research record; V0.1 standalone rendering prototype reported running by the user. Expanded field system is proposed, not implemented.  
**Scope:** ElectroBayan / APEX visual instrumentation, GPU fire, 2.5D relighting, generalized map-driven audiovisual effects.  
**Provenance:** Curated from the December 11 design conversation. This is a technical and artistic synthesis, not a verbatim transcript or a literature review.

## 1. Origin and design intent

The experiment began with semantic image morphing (dog/cat, then pig/ram), followed by frontal, symmetrical animal-head emblems. The eventual purpose emerged later: an animated tachometer for APEX/ElectroBayan, whose luminous circumference would become an evolving fire field.

The preferred visual language is reverence, veneration, sacredness, authority, permanence, legendary presence, and awe in the older sense of the word. The desired subject appears self-sufficient and dignified rather than hostile, frightened, aggressive, or approval-seeking. The user explicitly distinguished perceived power from moral intention. A human skull does not evoke the same qualities for the user; the nonhuman boar–ram morphology is important.

Working descriptive terms coined during the discussion: **numinous monumentalism**, **aesthetic autarky**, and **AETERNITAS**. These are project vocabulary, not claims about established art movements or universal psychological responses. The conversation explored Jungian imagery, mandalas, the numinous, hieratic art, and Renaissance anatomical/geometric studies as possible interpretive parallels, not as demonstrated causal explanations.

### Visual requirements established through iteration

- One anatomically integrated boar–ram skull, bilaterally symmetrical and directly facing the observer; not a left/right split between species.
- Retain substantial curled ram horns and porcine tusks, broad nonhuman skeletal proportions, and a clearly exposed nasal cavity. Avoid the original error of a living pig nasal disc rendered as bone. A bare skull should not retain the fleshy external nostril shape or ears.
- Pale ivory or desaturated bone, contrasting with black eagle-inspired wings and a vivid crimson/scarlet-to-amber/gold flame gradient.
- Wing geometry inspired by the heraldic double-headed eagle on Albania's flag: ordered, downward-facing primary feathers and a commanding silhouette, rather than angelic or heart-shaped wings. Explore scale, overlap and vertical position of skull relative to wings. Extra eagle heads are optional exploratory variants, not a requirement.
- The reference selected for asset development incorporates bronze/gold ornamentation, a central ruby, chains, red fabric pendants, and fine circular geometric linework. Two selected references were to be combined into a single master identity.
- Full flame circumference and subject must remain within the frame; provide black/dark margins. Avoid clipped fire and feather tips.
- Fire must plausibly illuminate nearby bone, horns, feathers, ornaments and cavities. Avoid uniformly baked orange lighting.
- Keep the central entity solemn and stable while its surrounding energy evolves. The proposed guiding principle: **The fire is dynamic. The entity is eternal.** Optional experimental deformations should not undermine this default.

## 2. V0.1 prototype: evidence and current limits

A standalone HTML laboratory was created in the conversation, with a separate ZIP prototype pack and a shader-rendered preview. Original artifact names:

- `APEX_AETERNITAS_Radiance_Lab.html`
- `APEX_AETERNITAS_Prototype_Pack.zip`
- `APEX_AETERNITAS_Redline_Preview.png`

These names are provenance identifiers, not links to files in this repository. This documentation commit does not import the binary assets, HTML implementation or screenshots.

Reported implementation: WebGL2 GLSL procedural turbulent flame fields, fractal noise/domain warping, circumferential RPM coverage, 16 evaluated virtual fire emitters, approximate normal/depth relighting, material differentiation (bone, horn, tusk, feather, metal, fabric and ruby), smoke, embers, bloom/tone mapping, foreground/background compositing, adjustable ignition, engine load and RPM, diagnostic movable white light, map inspection and quality controls.

Reported validation by the assistant: JavaScript syntax and four shader programs passed; OpenGL ES software rendering tested at 0, 7411 and 10000 RPM. Browser WebGL2 was unavailable in that testing environment. The user subsequently ran the prototype and supplied screenshots, including a live 4139 RPM view, reporting that the first attempt substantially surpassed expectations. No hardware FPS benchmark or full browser regression suite is established in this record.

**Known defect:** a rectangular discontinuity visible in the central skull/horn region of a grayscale map inspection screenshot; several maps reportedly affected while others are not. Its cause is not established. Earlier suggestions included regional compositing, generated-map artifacts and preprocessing/export; these are hypotheses. A diagnostic screenshot is not proof that the saved raw map contains the defect. Audit original and embedded textures, packed channels, shader inspection paths and alignment before attributing cause. Fix and compare against the baseline. Preserve the current working prototype.

Other limitations: generated maps were approximately registered, not ground-truth 3D material passes. Residual baked illumination, segmentation errors, inaccurate depths and normals, and imperfect occlusion are possible. Fire is procedural, not a full fluid solver; exact self-shadowing and indirect transport are not implemented.

## 3. Rendering architecture

The fixed frontal viewpoint allows a 2.5D representation to preserve artistic detail without reconstructing the invisible back of the skull.

Proposed pipeline:

```text
Engine telemetry / acoustic analysis / user controls
                 |
            Field operators
                 |
       +---------+----------+
       |                    |
 GPU flame field       Behavioral fields
       |                    |
 emission sampling     material / UV / temporal modulation
       |                    |
       +---- 2.5D emblem relighting ----+
                         |
         depth-aware composition, smoke, embers,
              distortion, bloom, tone mapping
                         |
                 tachometer / UI
```

The flame field should supply the actual time-varying color and intensity used by the light emitters, not merely run beside unrelated light animation. Use linear-space illumination, distance attenuation, normal-dependent diffuse/specular response and approximate visibility. Material masks distinguish rough bone, grooved keratin horns, smoother tusks, directional dark feather reflectance, metallic ornaments, fabric and gemstone.

Possible later enhancements: relief mesh and proxy geometry for horns/tusks; fixed-camera directional light-transport basis baked from consistent 3D geometry; more accurate shadow visibility; HDR composition; real fluid advection if justified. The fixed camera makes precomputed light responses especially attractive. Do not independently generate each lighting-basis image and assume correspondence.

### Asset generation and registration

One master image defines the coordinate system. Neutralize/remove baked flames, isolate the solid emblem and preserve its morphology. Align all supporting maps to that master. Generated grayscale and normal-looking images are only candidate data; inspect numerical channels and geometric correspondence. Derive dependent maps from shared data where possible; preserve source assets and document transformations.

Suggested core pack: reference, neutral master, albedo, normal, depth (16-bit), height (16-bit), AO, roughness, metallic, specular, subsurface proxy, anisotropy direction/strength, opacity, emission, material ID, bent-normal proxy and anatomical masks. Mask groups: skull, left/right horns, tusks, left/right wings, primary/secondary feather groups, metal bands, chains, cloth, ruby, cavities, halo, background geometry and flames. All object maps must have common dimensions/coordinates. Color textures and numerical data textures need distinct color-space handling. Map views and a movable white-light test should be retained.

## 4. Generalized map ontology

The user's central extension is to treat maps as **behavioral fields** rather than only surface descriptors: a map can encode what a region does, how energy travels through it, what it remembers and how it transforms.

The following is a research backlog, not a list of already implemented features. Multiple concepts can share channels, be computed procedurally, or be derived on demand rather than requiring a separate PNG for every idea.

| Family | Proposed map / field | Intended behavior |
|---|---|---|
| Thermal | Flame susceptibility, ignition, ember birth | Local flame attachment, ordered ignition, particle sources |
| Thermal | Heat response, heat stress, thermal persistence | Region-specific heating and cooling, delayed radiance |
| Thermal | Crack activation / infernal vascular map | Selective fissure emission |
| Thermal | Soot accumulation | History-dependent darkening |
| Thermal | Heat mirage strength and distortion vectors | Local refractive screen-space warping near flames |
| Vector | Flow map | Directional movement of flame, smoke, sparks, energy; circumferential or feather-aligned flow |
| Vector | Motion fields / warp maps | Local UV displacement and texture advection |
| Vector | Vector blur map | Spatially varying blur direction and magnitude, possibly curved sampling |
| Vector | Feather anisotropy | Direction of highlights or texture drift |
| Vector | Turbulence anchors, aura turbulence | Vortex placement and spatial variation in noise/flow |
| Kinematic | Acceleration / braking / lateral and yaw response | Region-specific inertial reactions to vehicle telemetry |
| Kinematic | Jerk response, clutch shock, inertial lag | Abrupt-event response beyond conventional pixel motion blur; flare, flex, spring/damper after-motion |
| Kinematic | Chain swing, feather whip | Optional localized secondary motion |
| Audio | Audio pressure / bass response | Local pressure-like displacement or glow driven by sound energy |
| Audio | Harmonic density, transient response, spectral roughness | Differentiated responses to acoustic features |
| Audio | Spectral monitor imaging | Live spectrogram as image/field source for flame patterns, feathers, color or ornaments |
| Audio | Cathedral-field excitation and harmonic correspondence | Mapping resonances or frequency bands to spatial regions |
| Audio | Reverberation glow / resonance persistence | Energy accumulation and release rather than instant amplitude modulation |
| Signal | Digital glitch susceptibility, vector, granularity, persistence | Controlled block shifts, channel separation, tearing and quantization-like effects |
| Signal | Electromagnetic interference / corona | Analog-style oscillatory fields, ripple, banding, interference and shimmer; stylized unless a physical EM model is supplied |
| Signal | CRT display maps | Scanlines, phosphor persistence, shadow mask, curvature, convergence, retrace instability and bloom |
| Perceptual | Psychedelic drift | Local phase-varying movement of texture microstructure, especially feather barbs; preserve the macroscopic outline |
| Perceptual | Fractalization / psychedelia map | Spatially varying branching, recursive noise, color modulation and fine-detail complexity |
| Perceptual | Edge breathing / shimmer | Subtle changes in local texture stability |
| Morphology | Skeletonization / unskeletonized reveal | Registered skeletal and living states with event-controlled spatial reveal |
| Morphology | Anatomical phase, transition priority | Region-specific transition order, potentially intermediate states |
| Symbolic | Sacred geometry / ornament emergence | Controlled reveal of fine geometric linework and motifs |
| Symbolic | Gravitas / hieratic stillness | Resistance to disturbance; preserve dignity of central skull |
| Symbolic | Ritual activation / aura density | Spatial thresholds and relative aura strength |
| Temporal | Phase map, halo phase, temporal offset | Region-specific timing and oscillation phase |
| Temporal | Persistence, hysteresis, attack/decay | Local state memory and differing response times |
| Temporal | Chronodepth / frame memory | Spatially varying sample time, potentially derived from depth |
| Derived | Gradient, Laplacian, curvature, variance, edge energy | Structure-sensitive modulation; distinguish true geometry from image edges |
| Derived | Divergence and curl | Expansion and rotation of vector fields |
| Derived | Temporal derivative, integral | Rate-sensitive response and accumulated history |

### Operational distinction

- **Static maps:** geometry, material and region masks, susceptibility, per-region coefficients, anisotropy direction, reveal order.
- **Procedural fields:** turbulence, heat haze, glitch, EMI, fractal and psychedelic displacement.
- **Live fields:** spectrogram/FFT, velocity/acceleration/jerk responses, flame energy, accumulated thermal and temporal memory.
- **Operators:** gradient, temporal derivative, remap/curve, mix, mask, transform, feedback, delay and integration.

Audio pressure in this context is a proposed visual control; measured pressure in pascals would require calibrated input. Likewise, psychedelic drift is an artistic simulation of apparent texture motion, not a claim to reproduce a particular neurological state.

## 5. Chronodepth: depth-driven temporal displacement

User-originated concept: take a video and its depth map, with white closest and black farthest. Instead of using depth for spatial displacement or lens blur, use it to determine how far into the past each output pixel samples. Example: white selects the present frame; black selects ten frames before it; intermediate shades select intermediate times.

For normalized depth z(x,y,t) in [0,1] and maximum delay N frames:

```
delay(x,y,t) = N * (1 - z(x,y,t))
output(x,y,t) = input(x,y,t - delay(x,y,t))
```

Use a frame-history ring buffer and interpolate floor/ceil samples for fractional delays. Optional nonlinear curves, inversion, mask modulation, per-layer delays, historical blending and optical-flow-assisted correspondence. This is distinct from motion blur: the output can combine different actual moments, not just average an exposure interval.

Potential effects: time parallax, spatially stratified memory, temporal tearing, moving texture with retained historical structure. Risks: occlusion/disocclusion, ghosting, depth flicker, camera motion, temporal discontinuity and frame-history memory. Treat artifacts as possible creative parameters rather than always suppressing them. A motion-compensated mode is a different artistic choice from fixed-screen sampling. Use timestamps for stable time units under variable frame rates.

This could be tested first on ordinary video independently of the emblem, then applied to procedural fire or smoke and audio-driven fields. No chronodepth implementation is established yet.

## 6. Telemetry and acoustic integration

Proposed baseline mapping (all optional and tunable):

| Source | Destination |
|---|---|
| RPM | angular extent of flame activation |
| Throttle / engine load | flame energy and reach |
| Torque | thickness / density |
| Signed RPM derivative | turbulence / decay behavior |
| Gear shift, clutch or jerk | transient propagation and secondary motion |
| Vehicle acceleration vector | directional inertial effects, not merely scalar intensity |
| Bass energy | restrained illumination or pressure modulation |
| Spectral band energy | spatial complexity, color or activation |
| Cathedral Field resonance | secondary halo and persistent glow |
| Ignition | ordered appearance/extinction |
| Engine temperature | slow color/thermal modulation (only if a meaningful source exists) |

A map is best treated as a spatial coupling coefficient or direction, not as a substitute for the actual live signal. Acceleration is the derivative of velocity; jerk is the derivative of acceleration. Use correct signed units and stable timing, and filter noisy derivatives where necessary.

The existing APEX node/patch direction makes it natural to expose these as optional destinations and typed sources/operators. Do not assume that a particular bridge, typed quantity model or event detector has already been implemented in this branch. Keep audiovisual experimentation separate from the audio engine and its real-time constraints.

## 7. Suggested research sequence and acceptance criteria

This sequence is a proposed next-step organization, not user approval to implement or change any production systems.

1. **Preserve and audit V0.1.** Archive the working HTML/assets, identify the rectangular artifact precisely, verify raw vs embedded vs shader-displayed maps, repair affected maps with coordinate registration intact. Compare off/idle/redline and movable-light views.
2. **Map laboratory.** Add independent inspection, per-field enable/gain/curve, channel semantics, and test patterns. Keep an explicit neutral default. Validate material IDs, normal direction, depth convention and color space.
3. **Vector and thermal experiments.** Flow, heat mirage, directional blur, thermal memory, feather anisotropy. Test individual effects before combining them. Avoid clipping and loss of the original silhouette.
4. **Live kinematic and acoustic fields.** Start with synthetic inputs; later bridge signed acceleration/jerk and spectral signals. Distinguish pressure proxy, amplitude, band energy and real physical quantities.
5. **Perceptual and signal experiments.** Digital glitch, EMI, CRT, fractalization, psychedelic feather drift; isolated optional modes, conservative intensity and an off switch. Avoid unnecessary flashing and high-contrast rapid strobing.
6. **Temporal and morphological research.** Chronodepth buffer with a moving test scene; then aligned living/skeletal states and event-controlled reveal. Do not rely on unrelated generated images to morph cleanly.
7. **Integration and performance.** Only after independent validation, connect to APEX through explicit patch destinations. Compare GPU cost at different render sizes and quality levels; no FPS claims until measured. Ensure graphics work cannot compromise audio continuity.

### Suggested field manifest contract

Each field should declare its name, family, source, coordinate domain (object UV / screen / polar / frequency-time), scalar/vector/channel layout, encoding and range, units, color-space convention, resolution, update policy, dependencies, consumers, default neutral value and preview mode. For stateful fields declare history length, reset behavior and attack/decay. For derivative fields declare input quantity and timebase. Prefer typed, composable operators over dozens of hard-coded effect couplings.

## 8. Decisions and unresolved questions

- The emblem's aesthetic identity is primary; visual novelty alone is not success.
- The flames and illumination should feel organic and causally linked while the default skull remains composed.
- Is the best production solution normal-mapped 2.5D, proxy geometry, or a precomputed directional lighting basis? Decide through comparative tests.
- How much perceptual drift can the feathers tolerate before losing the desired authority?
- Which field operators belong in the generalized node system rather than the visual subsystem?
- How should the living-state artwork be generated and registered?
- Which V0.1 maps actually contain the rectangular artifact, and at what pipeline stage was it introduced?
- Which effects are worth persistent GPU history, and which can be purely procedural?

The main outcome of the conversation is a working visual proof of concept and a broader research direction: **a texture/field system that expresses geometry, material, motion, signal, perception and time through spatially varying, composable behavior.**
