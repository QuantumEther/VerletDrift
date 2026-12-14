"use strict";
(() => {
  const view = document.getElementById("view");
  const controls = window.auditControls || [];
  const behaviours = window.auditBehaviors || [];
  const nodes = window.auditNodes || [];
  const caps = window.auditCapabilities || [];
  const capMap = new Map(caps.map(cap => [cap.id, cap]));
  const conflicts = window.auditConflicts || [];
  const experiments = window.auditExperimentLinks || [];
  const registry = new Map([...controls, ...behaviours].map(item => [item.id, item]));
  const nativeCount = behaviours.filter(b=>["A","B"].includes(b.class)).length;
  const verifiedTrials = 4;
  const groups = {
    A: "Fully reproducible", B: "Reproducible through a complex graph",
    C: "Partial", D: "General-purpose nodes missing", E: "Specialized processor",
    F: "Infrastructure", G: "Potential overlap or obsolescence", U: "Unverified"
  };
  const states = ["Undecided", "Keep on Main", "Keep as an optional exposed parameter", "Convert to node group",
    "Convert to factory preset", "Hide", "Remove after verification"];
  const decisionKey = "apex.stage07.modularity.decisions.v1";
  let personal = Object.create(null);
  let storageError = false;
  try { personal = decodeDecisions(JSON.parse(localStorage.getItem(decisionKey) || "{}"), false); }
  catch { storageError = true; }
  const controlState = { query: "", category: "", sort: "name", id: "" };
  const dependencyState = { query: "", category: "", selected: "", zoom: 1, isolated: false };
  const decisionState = { query: "", status: "", kind: "controls", id: "" };
  const matrixState = { enabled: new Set(), query: "", filter: "" };
  const nodeState = { runtime: "proposed", query: "", id: "" };

  function escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function search(query, item) {
    const target = Object.values(item).map(list).join(" ").toLowerCase();
    return query.trim().toLowerCase().split(/\s+/).every(word => target.includes(word));
  }
  function list(value) {
    if (Array.isArray(value)) return value.map(list).join(" · ");
    if (value && typeof value === "object") {
      return Object.entries(value).map(([key, val])=>key+" = "+list(val)).join("; ");
    }
    return String(value ?? "Unverified");
  }
  function detail(fields) {
    return "<dl>" + Object.entries(fields).map(([name, value]) => "<dt>" + escape(name) + "</dt><dd>" +
      escape(list(value) || "—") + "</dd>").join("") + "</dl>";
  }
  function options(values, selected, all) {
    return (all ? '<option value="">' + escape(all) + "</option>" : "") + values.map(value =>
      '<option' + (value === selected ? " selected" : "") + ">" + escape(value) + "</option>").join("");
  }
  function categories(rows) {
    return [...new Set(rows.map(item => item.category).filter(Boolean))].sort();
  }
  function file(name, label) { return '<a href="' + escape(name) + '">' + escape(label || name) + "</a>"; }
  function saveFile(name, content, mime) {
    const href = URL.createObjectURL(new Blob([content], { type: mime }));
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  function wireSearch(id, state, update, key = "query") {
    const input = document.getElementById(id);
    input.value = state[key];
    input.addEventListener("input", () => { state[key] = input.value; update(); });
  }
  function wireSelect(id, state, update, key) {
    document.getElementById(id).addEventListener("change", event => { state[key] = event.target.value; update(); });
  }
  function heading(title, intro) {
    return "<h1>" + escape(title) + "</h1><p class=dim>" + escape(intro) + "</p>";
  }
  function rowButton(item, selected, note) {
    return '<button data-id="' + escape(item.id) + '" aria-current="' + (item.id === selected) + '">' +
      escape(item.name || item.id) + "<small>" + escape(note) + "</small></button>";
  }
  function pick(elt, rows, id, note, onPick) {
    elt.innerHTML = rows.map(item => rowButton(item, id, note(item))).join("") || "<p>No matches.</p>";
    elt.onclick = event => {
      const button = event.target.closest("[data-id]");
      if (button) onPick(button.dataset.id);
    };
  }
  function showSelected(elt, id) {
    for (const button of elt.querySelectorAll("[data-id]")) {
      button.setAttribute("aria-current", button.dataset.id === id);
    }
  }
  function sourceLink(reference) {
    const raw = String(reference ?? "");
    const anchor = raw.match(/^(stage-0[67]\/[^:#\s]+)(?:(?:#L|:)(\d+))?/);
    return anchor ? "https://github.com/QuantumEther/VerletDrift/blob/1006137db33cfe8f8b694c0972a69c9e77cccd0a/" +
      "research/apex-composition-lab/" + anchor[1] + (anchor[2] ? "#L" + anchor[2] : "") : "";
  }
  function overview() {
    const counts = Object.entries(groups).map(([key,label]) =>
      "<tr><td><a href=\"#matrix/" + key + "\">" + key + "</a></td><td>" + label + "</td><td class=numeral>" +
      behaviours.filter(b => b.class === key).length + "</td></tr>").join("");
    const retired = behaviours.filter(b => b.class === "G").length;
    view.innerHTML = heading("Modular architecture and legacy feature audit",
      "Stage 07 source, reconstruction evidence and proposals for reusable operations") +
      '<div class=ledger>' + [
        [controls.length, "Control and parameter records"], [behaviours.length, "Behaviour records"],
        [nativeCount, "A/B behaviour classifications"],
        [behaviours.filter(b => b.class === "C").length, "Partial behaviours"],
        [caps.length, "Candidate capability families"], [retired, "Overlap candidates"],
        [behaviours.filter(b=>b.class==="U").length, "Unverified behaviours"], [verifiedTrials, "Native graph trials"]
      ].map(([n,label]) => "<div><output>" + n + "</output>" + label + "</div>").join("") + "</div>" +
      '<div class=cols><section class=panel><h2>Reconstruction inventory</h2><table><thead><tr><th>Class</th><th>Meaning</th><th>Count</th></tr></thead><tbody>' +
      counts + '</tbody></table><p class=dim>Counts refer to audited behaviour rows. A and B can have source evidence, numerical evidence or controlled PCM evidence. Open a row for its exact verification level.</p></section>' +
      '<section class=panel><h2>What the trials establish</h2><p>Native control graphs cover selected continuous mappings. Recorded playback, musical voice allocation and vehicle integration still depend on host services. The Maqam study exercises a separate experimental composition.</p>' +
      '<p>The report lists bypassed legacy calculations, measured reconstruction scope and unresolved paths. Full recorded acoustic equivalence requires matched assets and playback paths.</p>' +
      '<p><a href="#lab">Open the reconstruction laboratory</a> · <a href="report.html#summary">Read the executive summary</a></p><hr><h2>Interface reduction</h2><p>Zero controls qualify for retirement based on these trials alone. The control explorer separates interface placement from implementation. The coverage model counts behaviours with complete prerequisite sets, with its denominator shown in Coverage.</p>' +
      '<p><a href="#decisions">Record your placement decisions</a> · <a href="#nodes">Inspect node specifications</a></p></section></div>';
  }
  function controlExplorer(id) {
    if (id) controlState.id = id;
    view.innerHTML = heading("Control explorer", "Search the reference inventory. Each record carries its original location, evidence and proposed disposition.") +
      '<div class=row><input id=query type=search placeholder="Find RPM, rbResonance, Maqam…" aria-label="Search controls">' +
      '<select id=cat aria-label=Category>' + options(categories(controls), controlState.category, "All categories") + "</select>" +
      '<label>Sort <select id=sort>' + options(["name","id","category","owner"], controlState.sort) + '</select></label><output id=count></output></div>' +
      '<div class=cols><div id=picks class="panel pick" aria-label="Matching controls"></div><article id=item class="panel inspect"></article></div>';
    const picks = document.getElementById("picks");
    const item = document.getElementById("item");
    function select(key) {
      controlState.id = key;
      const c = registry.get(key);
      showSelected(picks,key);
      if (!c) { item.textContent = "Select a control to inspect."; return; }
      const source = sourceLink(c.source);
      const visual = ({ Drive:"cockpit", Vehicle:"cockpit", Session:"library", Engine:"cockpit", Studio:"studio", "Studio nodes":"studio", WIRE19:"studio", Space:"listener", Analysis:"diagnostics", Mix:"mix" })[c.category];
      const implicated = conflicts.filter(row=>list(row.controlIds).split(/[^A-Za-z0-9_-]+/).includes(c.key));
      item.innerHTML = '<div class=row><code>' + escape(c.id) + '</code>' +
        (source ? file(source,"Original source ↗") : "") +
        (visual ? " " + file("reference/"+visual+".jpg","Stage 07 reference image") : "") +
        ' <a href="#decisions/' + encodeURIComponent(c.id) + '">My decision</a>' +
        (c.behavior && registry.has(c.behavior) ? ' <a href="#dependencies/' + encodeURIComponent(c.behavior) + '">Trace behaviour</a>' : "") +
        "</div><h2>" + escape(c.name) + "</h2>" +
        detail({ Location:c.location, Source:c.source, Parameter:c.key, Owner:c.owner, Units:c.unit, Range:c.range,
          Resolution:c.step, Default:c.default, Inputs:c.inputs, Outputs:c.outputs, Operation:c.operation, Consequence:c.consequence,
          Execution:c.execution, Persistence:c.persistence, Shortcut:c.shortcut, "Current equivalent":c.equivalent, Conflict:c.conflict,
          "Analysed behaviour":c.behavior, "Proposed reconstruction":registry.get(c.behavior)?.path,
          "Missing capability":registry.get(c.behavior)?.missing?.map?.(key=>capMap.get(key)?.name || key),
          "Interface recommendation":c.interfaceRecommendation, "Implementation recommendation":c.implementationRecommendation,
          Verification:c.verification, Confidence:c.confidence, Limits:c.limitations, "Ownership cases":implicated.map(row=>row.scope).join(", ") || "No direct conflict link",
          "Observed value":c.observed, "Availability":c.availability, "Downstream references":c.downstreamSource });
      item.scrollTop = 0;
    }
    function render() {
      const rows = controls.filter(c => (!controlState.category || c.category === controlState.category) && search(controlState.query,c))
        .sort((a,b) => list(a[controlState.sort]).localeCompare(list(b[controlState.sort])) || a.id.localeCompare(b.id));
      document.getElementById("count").value = rows.length + " / " + controls.length;
      pick(picks, rows, controlState.id, c => c.category + " · " + c.id, select);
      select(rows.some(c=>c.id===controlState.id) ? controlState.id : rows[0]?.id || "");
    }
    wireSearch("query",controlState,render);
    wireSelect("cat",controlState,render,"category");
    wireSelect("sort",controlState,render,"sort");
    render();
  }
  function dependencyExplorer(id) {
    if (id) dependencyState.selected = id;
    view.innerHTML = heading("Dependency explorer",
      "Follow input, legacy calculation and output stages. The diagram shows audited chains and proposed dependencies.") +
      '<div class=row><input id=depQuery type=search placeholder="Find throttle, tuning, room…" aria-label="Search dependencies">' +
      '<select id=depCat aria-label=Category>' + options(categories(behaviours), dependencyState.category, "All categories") +
      '</select><button id=less aria-label="Zoom out">−</button><button id=more aria-label="Zoom in">+</button><button id=isolate>Isolate stages</button></div>' +
      '<div class=split><div class="panel pick" id=depPicks></div><section class=panel><h2 id=depTitle></h2><div class=graph-frame id=graph></div>' +
      '<p id=graphHint class=dim style="margin-top:10px">Select a stage to highlight its upstream and downstream relations.</p><div id=depDetail></div></section></div>';
    const panel = document.getElementById("depPicks");
    const section = document.createElement("details");
    section.innerHTML = "<summary>Parameter ownership cases · "+conflicts.length+"</summary>" +
      conflicts.map(row=>"<details><summary>"+escape(row.scope||row.id)+"</summary>"+
        detail({ Source:row.source,Controls:row.controlIds,Writers:row.writers,Readers:row.readers,
          Rule:row.rule,Cadence:row.cadence,Restore:row.restore,Evidence:row.evidence })+"</details>").join("");
    view.append(section);

    function select(id) {
      dependencyState.selected = id;
      showSelected(panel,id);
      const b = registry.get(id);
      const track = document.getElementById("graph");
      document.getElementById("depTitle").textContent = b?.name || "Select a behaviour";
      document.getElementById("depDetail").innerHTML = b ? detail({
        "Source references":b.source, "Legacy execution path":b.path, "Actual equivalent":b.equivalent,
        "Reconstruction class":groups[b.class], "Existing limits":b.limits, "Verification evidence":b.evidence, "Authorability":b.authorability, "Interface recommendation":b.interface, "Implementation recommendation":b.implementation,
        "Linked controls":controls.filter(c=>c.behavior===b.id).slice(0,12).map(c=>c.name).join(", ") || "No validated direct links"
      }) : "";
      track.replaceChildren();
      if (!b) return;
      const stageNames = ["Inputs", "Legacy implementation", "Outputs"];
      const main = [list(b.inputs), list(b.path), list(b.outputs)];
      if (!dependencyState.isolated) {
        stageNames.push("Current nodes", "Required improvements");
        main.push(list(b.equivalent), (b.missing || []).map(key=>capMap.get(key)?.name ?? key).join(", "));
      }
      const namespace = "http://www.w3.org/2000/svg";
      function svg(k, attrs, parent) {
        const el = document.createElementNS(namespace,k);
        for (const [name,value] of Object.entries(attrs)) el.setAttribute(name,value);
        parent.append(el);
        return el;
      }
      const diagram = svg("svg", {
        width: 765 * dependencyState.zoom, height: 394 * dependencyState.zoom, viewBox: "0 0 765 394",
        "aria-label":"Dependency stages"
      }, track);
      const positions = [[18,25],[265,25],[512,25],[142,218],[389,218]];
      const paths = [[0,1,"M233 93H265"],[1,2,"M480 93H512"]];
      if (!dependencyState.isolated) paths.push([1,3,"M350 159V188H250V218"],[1,4,"M399 159V188H497V218"]);
      const links = paths.map(([, ,d])=>svg("path",{d,fill:"none",stroke:"#4d6f81","stroke-width":3},diagram));
      const boxes = [];
      function highlight(index) {
        const upstream = new Set();
        const downstream = new Set();
        function trace(at, dir, found) {
          for (const [from,to] of paths) {
            const target = dir === "up" && to===at ? from : dir==="down" && from===at ? to : null;
            if (target !== null && !found.has(target)) { found.add(target); trace(target,dir,found); }
          }
        }
        trace(index,"up",upstream);
        trace(index,"down",downstream);
        for (const [i,box] of boxes.entries()) {
          box.setAttribute("stroke",i===index ? "#ffd08a" : upstream.has(i) ? "#90b8ff" : downstream.has(i) ? "#71e6d5" : "#2b3d4b");
        }
        paths.forEach(([from,to],i)=>links[i].setAttribute("stroke",upstream.has(from)&&(to===index||upstream.has(to))?
          "#90b8ff":downstream.has(to)&&(from===index||downstream.has(from))?"#71e6d5":"#4d6f81"));
        document.getElementById("graphHint").textContent = stageNames[index] + " · " + (main[index] || "No dependency recorded");
      }
      stageNames.forEach((title,i) => {
        const [x,y] = positions[i];
        const g = svg("g",{class:"trace-node",tabindex:0,role:"button","aria-label":title},diagram);
        boxes.push(svg("rect",{x,y,width:215,height:134,fill:"#121c25",stroke:"#2b3d4b",rx:4,"stroke-width":2},g));
        svg("text",{x:x+10,y:y+21,fill:"#71e6d5","font-size":13},g).textContent=title;
        const words = (main[i] || "—").split(/\s+/);
        const lines = [""];
        for (const word of words) {
          if ((lines.at(-1) + word).length > 30) lines.push("");
          lines[lines.length-1] += word + " ";
        }
        lines.slice(0,6).forEach((line,j)=> {
          svg("text",{x:x+10,y:y+42+13*j,fill:"#d6e5ee","font-size":11},g).textContent=line.slice(0,32);
        });
        if (lines.length>6) svg("text",{x:x+10,y:y+124,fill:"#a3b5c3","font-size":10},g).textContent="Select to read the full record";
        g.onclick=()=>highlight(i);
        g.onkeydown=event=>{if([" ","Enter"].includes(event.key)){event.preventDefault();highlight(i);}};
      });
    }
    function render() {
      const rows = behaviours.filter(b=>(!dependencyState.category||b.category===dependencyState.category)&&search(dependencyState.query,b));
      pick(panel,rows,dependencyState.selected,b=>b.class + " · " + b.category,select);
      select(rows.some(b=>b.id===dependencyState.selected)?dependencyState.selected:rows[0]?.id||"");
    }
    wireSearch("depQuery",dependencyState,render);
    wireSelect("depCat",dependencyState,render,"category");
    document.getElementById("more").onclick=()=>{dependencyState.zoom=Math.min(2.5,dependencyState.zoom+.2);select(dependencyState.selected);};
    document.getElementById("less").onclick=()=>{dependencyState.zoom=Math.max(.6,dependencyState.zoom-.2);select(dependencyState.selected);};
    document.getElementById("isolate").onclick=event=>{
      dependencyState.isolated=!dependencyState.isolated;
      event.target.setAttribute("aria-pressed",dependencyState.isolated);
      select(dependencyState.selected);
    };
    render();
  }
  function satisfied(enabled, id, visited = new Set()) {
    if (visited.has(id) || !enabled.has(id) || !capMap.has(id)) return false;
    const trail = new Set([...visited,id]);
    return capMap.get(id).requires.every(dep=>satisfied(enabled,dep,trail));
  }
  function required(id, found) {
    if (found.has(id)) return;
    found.add(id);
    for(const dep of capMap.get(id)?.requires || []) required(dep,found);
  }
  function covered(behaviour, enabled) {
    const missing = behaviour.missing || [];
    return ["C","D","E"].includes(behaviour.class) && behaviour.projectable === true &&
      missing.length > 0 && missing.every(id=>satisfied(enabled,id));
  }
  function coverage(selected) {
    if (groups[selected]) matrixState.filter=selected;
    const eligible = behaviours.filter(b=>covered(b,new Set(caps.map(cap=>cap.id))));
    view.innerHTML = heading("Capability coverage", "Select candidate families to model which audited behaviours could be reconstructed. All listed prerequisites must be selected.") +
      '<p class=note>Projected coverage excludes A/B, infrastructure, unresolved rows and explicitly out-of-scope behaviours. It assumes all selected capabilities are implemented and verified.</p>' +
      '<div class=split><section class=panel><div class=row><button id=allCaps>All</button><button id=noCaps>Clear</button></div><div class=cap-controls id=checks></div></section>' +
      '<section class=panel><div class=row><input type=search id=matQuery placeholder="Filter behaviours" aria-label="Filter behaviours"><select id=matClass aria-label="Class">' +
      options(Object.keys(groups),matrixState.filter,"All classes") + '</select><output id=matStats></output></div><div class=table-scroll>' +
      '<table><thead><tr><th>Behaviour</th><th>Class</th><th>Current equivalent</th><th>Dependencies</th><th>Projection</th></tr></thead><tbody id=matRows></tbody></table></div>' +
      '<details><summary>Marginal gain with this selection</summary><p class=dim>Ranked by newly covered behaviours if the named capability and its transitive prerequisites are added together.</p><div id=marginal></div></details></section></div>';
    const checks = document.getElementById("checks");
    function renderChecks() {
      checks.innerHTML = caps.map(cap=>'<label><input type=checkbox data-cap="' + cap.id + '"' +
        (matrixState.enabled.has(cap.id) ? " checked" : "") + "> " + escape(cap.name) + "</label>").join("");
    }
    function render() {
      const current = behaviours.filter(b=>covered(b,matrixState.enabled)).length;
      document.getElementById("matStats").value = current + " / " + eligible.length + " eligible · " +
        (eligible.length ? (100*current/eligible.length).toFixed(1) : "0") + "% · " + behaviours.length + " audited";
      document.getElementById("matRows").innerHTML = behaviours.filter(b=>
        (!matrixState.filter || b.class===matrixState.filter) && search(matrixState.query,b)).map(b=>
        "<tr><td><a href=\"#dependencies/" + encodeURIComponent(b.id) + "\">" + escape(b.name) + "</a></td><td>" +
        escape(b.class) + "</td><td>" + escape(list(b.equivalent)) + "</td><td>" +
        escape((b.missing||[]).map(id=>capMap.get(id)?.name || id).join(", ") || "—") + "</td><td>" +
        (covered(b,matrixState.enabled) ? "Projected" : ["A","B"].includes(b.class) ? "Baseline class" : eligible.includes(b) ? "Incomplete" : "Outside projection") +
        "</td></tr>").join("");
      const gains = caps.map(cap=>{
        const add = new Set(matrixState.enabled);
        required(cap.id,add);
        const gain = eligible.filter(b=>covered(b,add)&&!covered(b,matrixState.enabled));
        const direct = new Set([...matrixState.enabled,cap.id]);
        return {cap,gain,direct:gain.filter(b=>covered(b,direct)).length};
      }).sort((a,b)=>b.gain.length-a.gain.length||a.cap.name.localeCompare(b.cap.name));
      document.getElementById("marginal").innerHTML="<table><thead><tr><th>Capability bundle</th><th>With prerequisites</th><th>Family alone</th><th>Behaviours</th></tr></thead><tbody>"+
        gains.map(({cap,gain,direct})=>"<tr><td>"+escape(cap.name)+"</td><td class=numeral>"+gain.length+"</td><td class=numeral>"+direct+"</td><td>"+
          escape(gain.map(b=>b.name).join(", "))+"</td></tr>").join("")+"</tbody></table>";
    }
    checks.onchange = event=>{
      const checkbox=event.target;
      if (checkbox.checked) matrixState.enabled.add(checkbox.dataset.cap);
      else matrixState.enabled.delete(checkbox.dataset.cap);
      render();
    };
    document.getElementById("allCaps").onclick=()=>{matrixState.enabled=new Set(caps.map(cap=>cap.id));renderChecks();render();};
    document.getElementById("noCaps").onclick=()=>{matrixState.enabled.clear();renderChecks();render();};
    wireSearch("matQuery",matrixState,render);
    wireSelect("matClass",matrixState,render,"filter");
    renderChecks();
    render();
  }
  function laboratory() {
    view.innerHTML = heading("Reconstruction laboratory", "Explore the original paths, reconstructed versions and measurement limits.") +
      experiments.map(entry=>'<section class=panel style="margin:10px 0"><h2>'+escape(entry.title)+'</h2><p>'+escape(entry.text)+'</p><div class=row>'+
        file(entry.page,"Open lab →")+" · "+file(entry.report,"Methods and findings") +" · "+file(entry.result,"Measurements")+"</div></section>").join("") +
      '<p class=note>The recorded samples needed for a representative production listening test are outside the package. Read the trial labels to identify controlled audio, source traces and theoretical comparisons.</p>';
  }
  function decodeDecisions(data, verified = true) {
    const input = data?.decisions ?? data;
    if (!input || Array.isArray(input) || typeof input !== "object") throw new Error("Expected decision data.");
    const result = Object.create(null);
    for (const [id,row] of Object.entries(input)) {
      if (!registry.has(id) || !row || !states.includes(row.status) || typeof row.note !== "string") {
        if (verified) throw new Error("Unknown record or decision: " + id);
        continue;
      }
      result[id]={status:row.status,note:row.note.slice(0,4000)};
    }
    return result;
  }
  function csvQuote(value) { return '"' + String(value).replaceAll('"','""') + '"'; }
  function readCsv(input) {
    const rows=[];
    let row=[], field="", quoted=false;
    for (let index=0; index<input.length; index++) {
      const char=input[index];
      if (quoted) {
        if (char==='"'&&input[index+1]==='"') {field+='"';index++;}
        else if(char==='"') quoted=false;
        else field+=char;
      } else if (char==='"'&&field==="") quoted=true;
      else if (char===",") {row.push(field);field="";}
      else if (char==="\n" || char==="\r") {
        if(char==="\r"&&input[index+1]==="\n")index++;
        rows.push([...row,field]);row=[];field="";
      } else field+=char;
    }
    if (quoted) throw new Error("Unclosed CSV field.");
    if (field||row.length) rows.push([...row,field]);
    if (rows.shift()?.join(",")!=="id,status,note") throw new Error("Expected CSV columns id, status, note.");
    const result=Object.create(null);
    for(const record of rows){
      if(record.length!==3)throw new Error("Expected three fields per CSV row.");
      const [id,status,note]=record;
      // Remove the reversible prefix used to protect spreadsheet cells.
      result[id]={status,note:note.replace(/^'(?=['=+\-@\t\r\n])/,"")};
    }
    return result;
  }
  function persistPersonal() {
    try { localStorage.setItem(decisionKey,JSON.stringify(personal));storageError=false; }
    catch { storageError=true; }
  }
  function decisions(id) {
    if (id && registry.has(id)) {
      decisionState.id=id;
      decisionState.kind=controls.some(c=>c.id===id)?"controls":"behaviours";
      decisionState.query="";
      decisionState.status="";
    }
    view.innerHTML=heading("Personal decisions","Your choices and notes are stored in this browser when storage is available. Import merges by record ID. Export them to keep a portable copy.") +
      '<div class=row><select id=dKind aria-label="Record type">'+options(["controls","behaviours"],decisionState.kind)+'</select>'+
      '<input id=dQuery type=search aria-label="Find a decision record" placeholder="Search record"><select id=dStatus aria-label="Filter decisions">'+options(states,decisionState.status,"All decisions")+
      '</select><button id=toJson>Export JSON</button><button id=toCsv>Export CSV</button><button id=fromFile>Import JSON / CSV</button><input type=file id=dFile accept=".json,.csv" hidden>'+
      '<output id=dProgress aria-live=polite></output></div><p id=dMessage class=dim role=status></p><div class=cols><div class="panel pick" id=dPicks></div><article class="panel inspect" id=dDetail></article></div>';
    const picks=document.getElementById("dPicks");
    const inspector=document.getElementById("dDetail");
    const message=document.getElementById("dMessage");
    function select(key) {
      decisionState.id=key;
      const item=registry.get(key);
      showSelected(picks,key);
      if (!item) {inspector.textContent="Select a record.";return;}
      const status=personal[key]?.status || states[0];
      inspector.innerHTML='<code>'+escape(key)+'</code><h2>'+escape(item.name)+'</h2>'+
        '<p class=dim>Audit recommendation · '+escape(item.interfaceRecommendation||item.interface||"See research evidence")+'</p><label>My decision <select id=choice>'+
        options(states,status)+'</select></label><p style="margin-top:14px"><label for=note>Notes</label></p><textarea id=note rows=5 maxlength=4000></textarea><div class=row style="margin-top:10px"><button id=saveChoice>Save decision</button></div>';
      document.getElementById("note").value=personal[key]?.note || "";
      document.getElementById("saveChoice").onclick=()=>{
        const note=document.getElementById("note").value;
        const status=document.getElementById("choice").value;
        if (note || status!==states[0]) personal[key]={status,note};
        else delete personal[key];
        persistPersonal();
        render();
        message.textContent=storageError?"Saved in memory. Export before closing this page.":"Decision saved.";
      };
    }
    function render() {
      const rows=decisionState.kind==="controls"?controls:behaviours;
      const filled=rows.filter(c=>personal[c.id]?.status&&personal[c.id].status!==states[0]).length;
      document.getElementById("dProgress").value=filled+" / "+rows.length+" decided";
      const filtered=rows.filter(c=>search(decisionState.query,c)&&(!decisionState.status||(personal[c.id]?.status||states[0])===decisionState.status));
      pick(picks,filtered,decisionState.id,c=>personal[c.id]?.status||states[0],select);
      select(filtered.some(row=>row.id===decisionState.id)?decisionState.id:filtered[0]?.id||"");
    }
    document.getElementById("toJson").onclick=()=>saveFile("apex-audit-decisions.json",JSON.stringify({version:1,decisions:personal},null,2),"application/json");
    document.getElementById("toCsv").onclick=()=>{
      const rows=Object.entries(personal).map(([id,value])=>[id,value.status,/^['=+\-@\t\r\n]/.test(value.note)?"'"+value.note:value.note].map(csvQuote).join(","));
      saveFile("apex-audit-decisions.csv",["id,status,note",...rows].join("\r\n"),"text/csv");
    };
    document.getElementById("fromFile").onclick=()=>document.getElementById("dFile").click();
    document.getElementById("dFile").onchange=async event=>{
      const file=event.target.files[0];
      if(!file)return;
      try {
        if(file.size>10_000_000)throw new Error("Import is larger than 10 MB.");
        const input=await file.text();
        const entries=decodeDecisions(file.name.toLowerCase().endsWith(".csv")?readCsv(input):JSON.parse(input));
        Object.assign(personal,entries);
        persistPersonal();
        render();
        message.textContent=Object.keys(entries).length+" decisions imported"+(storageError?" into memory.":".");
      } catch(error) {message.textContent=error.message;}
      event.target.value="";
    };
    if(storageError)message.textContent="Browser storage is unavailable. Export decisions before closing this page.";
    wireSearch("dQuery",decisionState,render);
    wireSelect("dKind",decisionState,render,"kind");
    wireSelect("dStatus",decisionState,render,"status");
    render();
  }
  function nodeLibrary() {
    const runtimes=["proposed",...new Set(nodes.map(n=>n.runtime).filter(Boolean))];
    view.innerHTML=heading("Node library","Inspect production operators and compare proposed reusable foundations.") +
      '<div class=row><select id=nRuntime aria-label="Runtime">'+options(runtimes,nodeState.runtime)+'</select><input id=nQuery type=search placeholder="Find Rate of Change, quantize, gain…" aria-label="Search nodes">'+
      '<output id=nCount></output></div><div class=cols><div class="panel pick" id=nPicks></div><article class="panel inspect" id=nDetail></article></div>';
    const picks=document.getElementById("nPicks");
    const inspector=document.getElementById("nDetail");
    function select(node,id) {
      nodeState.id=id;
      showSelected(picks,id);
      if(!node){inspector.textContent="Select a node specification.";return;}
      const fields=nodeState.runtime==="proposed"?{
        Purpose:node.name,"Inputs, outputs and types":node.ports,"Definition":node.definition,Example:node.example,
        Prerequisites:node.requires.map(key=>capMap.get(key)?.name||key),
        "Behaviours listing this requirement":behaviours.filter(b=>(b.missing||[]).includes(node.id)).map(b=>b.name),
        Complexity:node.complexity,"Runtime considerations":node.cost,
        Priority:["typed-math","ownership","events","collections"].includes(node.id)?"Foundation":"Sequence after prerequisites"
      }:Object.fromEntries(Object.entries(node).filter(([k])=>!["id","name","key"].includes(k)));
      inspector.innerHTML="<code>"+escape(node.id)+"</code><h2>"+escape(node.name)+"</h2>"+detail(fields);
    }
    function render(){
      const rows=(nodeState.runtime==="proposed"?caps:nodes.filter(n=>n.runtime===nodeState.runtime)).filter(n=>search(nodeState.query,n));
      const key=rows.some(n=>n.id===nodeState.id)?nodeState.id:rows[0]?.id;
      document.getElementById("nCount").value=rows.length;
      pick(picks,rows,key,n=>n.group||n.complexity||n.runtime,id=>select(rows.find(n=>n.id===id),id));
      select(rows.find(n=>n.id===key),key);
    }
    wireSearch("nQuery",nodeState,render);
    wireSelect("nRuntime",nodeState,render,"runtime");
    render();
  }
  const routes={overview,controls:controlExplorer,dependencies:dependencyExplorer,matrix:coverage,lab:laboratory,decisions,nodes:nodeLibrary};
  function renderRoute() {
    const [key,id]=location.hash.slice(1).split("/");
    let selection="";
    try {selection=decodeURIComponent(id||"");}catch{}
    const route=Object.hasOwn(routes,key)?key:"overview";
    for(const a of document.querySelectorAll("nav a"))a.setAttribute("aria-current",a.hash==="#"+route?"page":"false");
    routes[route](selection);
    document.title=(view.querySelector("h1")?.textContent||"Architecture audit")+" · APEX";
  }
  window.addEventListener("hashchange",renderRoute);
  renderRoute();
})();
