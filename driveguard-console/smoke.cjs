const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const targets = ["https://wenjun78.github.io/portfolio/driveguard-console/"];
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
    for(let i=0;i<12;i++){
      response=await page.goto(base,{waitUntil:"domcontentloaded",timeout:30000});
      if(response&&response.ok())break;
      await new Promise(r=>setTimeout(r,5000));
    }
    assert(response&&response.ok(),base+" failed to load");
    assert.equal(new URL(response.url()).origin,new URL(base).origin,"Console redirected to another host");
    await page.waitForFunction(()=>document.querySelector("#ov-kpis")?.children.length>=5,{},{timeout:90000});
    assert((await page.locator("#status-text").textContent()).includes("snapshot"));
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
    assert.equal(errors.length,0,errors.join("\n"));
    console.log(base,"overview, alerts, drive history, monitoring, model, pipeline and on-device what-if all passed.");
  }finally{await page.close();}
}

(async()=>{
  const executablePath=process.env.DRIVEGUARD_CHROME;
  const browser=await chromium.launch({headless:true,executablePath});
  try{
    for(const base of targets)await checkConsole(browser,base);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
