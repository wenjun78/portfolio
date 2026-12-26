const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const home = "https://wenjun78.github.io/portfolio/";
const consoleUrl = home + "driveguard/";
const targets = [consoleUrl];
// Both deployments use the same HTML and assets. Only the asset paths differ.
const read = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const pages = read("driveguard-console/index.html").replaceAll('="./', '="../driveguard-console/');
if (process.argv.includes("--sync")) {
  fs.writeFileSync(path.join(__dirname, "../driveguard/index.html"), pages);
  process.exit(0);
}
assert.equal(read("driveguard/index.html"), pages, "Run node driveguard-console/smoke.cjs --sync");
const { chromium } = require("playwright");
const vercel = process.env.DRIVEGUARD_VERCEL_URL;
if (vercel) {
  assert.match(vercel, /^https:\/\/[a-z0-9-]+\.vercel\.app\/?$/i,
    "DRIVEGUARD_VERCEL_URL must be the HTTPS root of a Vercel project");
  targets.push(new URL(vercel).href);
}

async function checkConsole(browser, base) {
  const page=await browser.newPage();
  try{
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    let response;
    // A push can reach this workflow before Pages publishes the new folder.
    for(let i=0;i<36;i++){
      response=await page.goto(base,{waitUntil:"domcontentloaded",timeout:30000});
      if(response&&response.ok())break;
      await new Promise(r=>setTimeout(r,5000));
    }
    assert(response&&response.ok(),base+" failed to load");
    assert.equal(new URL(response.url()).origin,new URL(base).origin,"Console redirected to another host");
    await page.waitForFunction(()=>document.querySelector("#ov-kpis")?.children.length>=5,{},{timeout:90000});
    assert((await page.locator("#status-text").textContent()).includes("snapshot"));
    const state = await page.evaluate(async () => {
      if (!window.driveguardFeed) return null;
      const {sha, manifest} = await window.driveguardFeed.ready;
      return {sha, date: manifest.as_of, exported: manifest.generated_at};
    });
    assert(state && /^[0-9a-f]{40}$/.test(state.sha), "Public versioned feed unavailable");
    assert((await page.locator("#banner").textContent()).includes(state.exported.slice(0,10)));
    console.log(base, "data revision", state.sha, "replay", state.date, "export", state.exported);
    if (checkConsole.revision) assert.equal(checkConsole.revision, state.sha, "Demos are using different exports");
    checkConsole.revision = state.sha;
    await page.locator('a[data-view="alerts"]').click();
    await page.waitForFunction(()=>document.querySelector("#al-table tbody tr.clickable"),{},{timeout:60000});
    await page.waitForFunction(()=>document.querySelector("#dr-meta")?.children.length>=4,{},{timeout:60000});
    for(const [view,target] of [["monitoring","#mon-table tbody tr"],["model","#md-metrics tbody tr"],["pipeline","#pl-stages .stage"]]){
      await page.locator('a[data-view="'+view+'"]').click();
      await page.waitForSelector(target,{timeout:60000});
    }
    await page.locator('a[data-view="predict"]').click();
    await page.locator("#pf-preset").click();
    await page.locator("#pf-manual button[type=submit]").click();
    await page.waitForSelector("#pf-result .result-p",{timeout:60000});
    assert((await page.locator("#pf-result").textContent()).includes("on-device browser inference"));
    assert.equal(page.url(),base+"#predict","Tab navigation must keep the console URL");
    assert.equal(errors.length,0,errors.join("\n"));
    console.log(base,"overview, alerts, drive history, monitoring, model, pipeline and on-device what-if all passed.");
  }finally{await page.close();}
}

async function checkPages(browser) {
  for (const file of ["index.html", "driveguard.html"]) {
    const html = read(file);
    assert(html.includes('href="driveguard/"'));
    assert(!html.includes("driveguard-nine.vercel.app"));
  }
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(!url.href.startsWith(home)) return route.abort();
    let file=url.pathname.slice(new URL(home).pathname.length);
    if(file==="driveguard")file="driveguard.html";
    if(file.endsWith("/"))file+="index.html";
    return route.fulfill({path:path.join(__dirname,"..",file)});
  });
  try {
    // The complete snapshot, including inference, must work without the source repository.
    for(const alias of ["driveguard","driveguard-console/"]){
      await page.goto(home+alias+"?src=old#overview",{waitUntil:"commit"});
      await page.waitForURL(consoleUrl+"?src=old#overview");
      await page.waitForSelector("#ov-kpis .kpi");
      assert.match(await page.locator("#banner").innerText(),/bundled historical snapshot/);
      await page.locator('a[data-view="monitoring"]').click();
      await page.waitForSelector("#mon-table tbody tr");
      assert.equal(page.url(),consoleUrl+"?src=old#monitoring");
      await page.locator('a[data-view="alerts"]').click();
      await page.waitForSelector("#al-table tbody tr.clickable");
      await page.waitForFunction(()=>document.querySelector("#dr-meta")?.children.length>=4);
      await page.locator('a[data-view="predict"]').click();
      await page.locator("#pf-preset").click();
      await page.locator("#pf-manual button[type=submit]").click();
      await page.waitForSelector("#pf-result .result-p");
    }
    await page.goto(home+"driveguard.html");
    assert.equal(page.url(),home+"driveguard.html");
    assert.equal(await page.locator('a[href="driveguard/"]').count(),2);
    assert.deepEqual(errors,[]);
    console.log("Links, mobile navigation, both redirects and bundled data passed.");
  } finally { await page.close(); }
}

(async()=>{
  const executablePath=process.env.DRIVEGUARD_CHROME;
  const browser=await chromium.launch({headless:true,executablePath});
  try{
    await checkPages(browser);
    if(!process.argv.includes("--offline"))for(const base of targets)await checkConsole(browser,base);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
