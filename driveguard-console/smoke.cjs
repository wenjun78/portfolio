const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const base="https://wenjun78.github.io/portfolio/driveguard-console/";
    let response;
    for(let i=0;i<12;i++){
      response=await page.goto(base,{waitUntil:"domcontentloaded",timeout:30000});
      if(response&&response.ok())break;
      await new Promise(r=>setTimeout(r,5000));
    }
    assert(response&&response.ok(),"static Pages console failed to load");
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
    console.log("Published page: overview, alerts, drive history, monitoring, model, pipeline and on-device what-if all passed.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
