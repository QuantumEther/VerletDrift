"use strict";
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = process.env.AUDIT_URL || "http://127.0.0.1:3972/research/apex-composition-lab/stage-07-modularity-audit/";
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  const checks = [];
  try {
    for (const width of [1280, 1440, 960]) {
      const page = await browser.newPage({ viewport: { width, height: 860 }, acceptDownloads: true });
      const errors = [];
      const missing = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => { if (response.status() >= 400 && !response.url().endsWith("/favicon.ico")) missing.push(response.url()); });
      const check = (label, value) => { assert.ok(value, label); checks.push({ width, label, pass: true }); };
      const navigate = async name => {
        await page.goto(base + "#" + name);
        await page.waitForFunction(() => document.querySelector("main h1"));
      };
      await navigate("overview");
      check("loaded all four core datasets", await page.evaluate(() => auditControls.length >= 1019 && auditBehaviors.length > 50 &&
        auditNodes.length >= 50 && auditCapabilities.length >= 20));
      await navigate("controls");
      await page.locator("#query").fill("rbResonance");
      await page.locator("#picks [data-id='param-rbResonance']").click();
      check("control discovery and original source link", await page.locator("#item a", {hasText:"Original source"}).count() === 1);
      await navigate("dependencies/typed-derivative");
      check("loads a selected dependency chain", await page.locator(".trace-node").count() === 5);
      await page.locator(".trace-node").nth(1).click();
      check("trace highlights downstream", await page.locator("svg path[stroke='#71e6d5']").count() > 0);
      await page.click("#isolate");
      check("isolation omits hypothetical changes", await page.locator(".trace-node").count() === 3);
      await page.click("#more");
      check("graph zoom resizes viewport", Number(await page.locator("#graph svg").getAttribute("width")) > 765);
      await navigate("matrix");
      const start = await page.locator("#matStats").textContent();
      await page.click("#allCaps");
      check("coverage changes only after requirements", start.startsWith("0 /") && !(await page.locator("#matStats").textContent()).startsWith("0 /"));
      await page.click("#noCaps");
      await page.locator("[data-cap='gesture']").check();
      check("single proposal does not imply prerequisite coverage", (await page.locator("#matStats").textContent()).startsWith("0 /"));
      await navigate("decisions/param-rbResonance");
      await page.selectOption("#choice","Keep on Main");
      const note = '=guarded, with "quotes"\nand a second line';
      await page.fill("#note",note);
      await page.click("#saveChoice");
      await page.reload();
      check("browser storage survives reload", await page.locator("#note").inputValue() === note);
      for (const [button,name] of [["toCsv","import.csv"],["toJson","import.json"]]) {
        const [download] = await Promise.all([page.waitForEvent("download"),page.click("#"+button)]);
        const path = await download.path();
        const data = fs.readFileSync(path);
        await page.fill("#note","");
        await page.selectOption("#choice","Undecided");
        await page.click("#saveChoice");
        await page.setInputFiles("#dFile",{name,mimeType:name.endsWith("csv")?"text/csv":"application/json",buffer:data});
        await page.waitForFunction(n=>document.getElementById("note")?.value===n,note);
        check("portable round trip " + name, await page.locator("#choice").inputValue() === "Keep on Main");
      }
      await navigate("nodes");
      await page.fill("#nQuery","quantization");
      check("proposed node specification", /MIDI|pitch/i.test(await page.locator("#nDetail").innerText()));
      await page.fill("#nQuery","");
      await page.selectOption("#nRuntime",{index:1});
      check("production runtime inventory", Number(await page.locator("#nCount").textContent())>0);
      for(const name of ["overview","controls","dependencies","matrix","lab","decisions","nodes"]){
        await navigate(name);
        check(name+" has no page overflow", await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
      check("no runtime exceptions or missing assets", !errors.length && !missing.length);
      await page.close();
    }
    fs.writeFileSync("audit-check-results.json", JSON.stringify({ browser:browser.version(), checks },null,2)+"\n");
    console.log(checks.length+" audit assertions passed.");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
