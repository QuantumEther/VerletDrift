<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>APEX 09 • Instrument workbench</title><style>/*STYLE*/</style></head>
<body>
<header>
  <strong class="logo"><svg width="33" height="26" viewBox="0 0 40 32"><path fill="currentColor" d="M0 29 17 2h7L7 29zm11 0L26 5l14 24H22l4-6h3l-3-6-8 12z"/></svg> APEX <em>09</em></strong>
  <button id="presets" title="Choose an instrument"><i data-i="grid"></i><span class="small instrumentlabel">Instruments</span><span id="patchname"></span><i data-i="down"></i></button>
  <button id="new" class="blue" title="Build a new instrument"><i data-i="plus"></i>Build</button>
  <div class="flex"></div>
  <button id="undo" title="Undo (Ctrl / Cmd Z)" aria-label="Undo"><i data-i="undo"></i></button><button id="redo" title="Redo" aria-label="Redo"><i data-i="redo"></i></button><b class="sep"></b>
  <button id="library" title="Sound Library"><i data-i="bank"></i>Library</button><button id="open" title="Open patch JSON" aria-label="Open patch"><i data-i="folder"></i>Open</button><button id="save"><i data-i="save"></i>Save</button><button id="help" title="Help" aria-label="Help"><i data-i="help"></i></button>
</header>
<main>
<section id="play">
<div id="display"><canvas id="scope"></canvas><div id="displayInfo"><div class="tag" id="tag"></div><h1 id="title"></h1><div class="desc" id="desc"></div></div><div class="small" id="plotlabel"></div><div id="readout"></div></div>
<div id="keys"></div><div id="controls"></div>
<div id="transport">
<button class="mint" id="go"></button><button id="sweep" hidden>Drive phrase</button><button id="sequence"><i data-i="list"></i>Play scale</button><button id="loop" aria-label="Loop scale" title="Loop scale"><i data-i="loop"></i></button><button id="stop" title="Stop all sound (Esc)"><i data-i="stop"></i>Stop</button>
<div class="flex"></div><div id="hint"></div></div>
</section>
<section id="patch"><div id="tools"><strong>Signal path</strong><span id="counter" class="small"></span>
<button id="add"><i data-i="plus"></i>Add node</button><div class="flex"></div><span class="key cc">Control</span><span class="key ec">Event</span><span class="key ac">Audio</span>
<button id="layout" title="Arrange nodes"><i data-i="arrange"></i>Arrange</button><button id="fit" title="Fit graph" aria-label="Fit graph"><i data-i="fit"></i></button><button id="expand" title="Expand editor" aria-label="Expand editor"><i data-i="expand"></i></button></div>
<div id="viewport"><div id="world"><svg id="lines" width="1" height="1"></svg><div id="nodes"></div></div><div id="empty"></div></div>
<div id="guidance"></div>
</section>
<aside><div class="split caption"><strong>Inspector</strong><button id="audit"><i data-i="activity"></i>Trace</button></div><div id="inside"></div></aside>
</main>
<footer><div id="led"></div><div id="status" aria-live="polite"></div><div class="flex"></div><button id="unsolo" hidden>Return to mix</button><span class="small">MASTER</span><input id="vol" type="range" min="0" max="100" value="55" aria-label="Master volume"><output id="volval">55%</output><canvas width="138" height="14" id="meter"></canvas><span id="db">−∞ dBFS</span></footer>
<dialog id="modal"><div class="split caption"><strong id="heading"></strong><button id="close" aria-label="Close">✕</button></div><div id="dialogbody"></div></dialog>
<input id="engineFile" type="file" accept=".wav,audio/wav" hidden><input id="file" hidden type="file" accept=".json,application/json"><input id="samplefile" hidden type="file" accept="audio/*,.wav,.mp3,.flac">
<input id="masterFolder" type="file" webkitdirectory multiple hidden>
<input id="bankFolder" type="file" webkitdirectory multiple hidden>
<input id="bankFiles" type="file" accept="audio/*,.wav,.mp3,.flac,.json" multiple hidden>
<input id="libraryEngine" type="file" accept=".wav,audio/wav" hidden>
<input id="libraryClip" type="file" accept="audio/*,.wav,.mp3,.flac" hidden>
<script>/*NATIVE*/</script><script>
'use strict';
const assets=/*DATA*/;
</script><script>/*CODE*/</script></body></html>
