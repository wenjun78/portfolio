// Exercise the real loader with intercepted local JSON only. Never publish simulated dates.
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const asset = file => fs.readFileSync(path.join(__dirname,file),'utf8');
const baseline = JSON.parse(asset("initial/manifest.json"));
const addr="https://raw.githubusercontent.com/wenjun78/portfolio/";
const sha="4".repeat(40), future="a".repeat(40);
async function check(host,mode) {
  const root=new URL("initial/",host).href;
  const dataRoot=addr+sha+"/";
  const requests=[],handlers={};
  const exported="2026-12-11T09:00:00Z";
  let newer=false, elapsed=0, reload=false;
  const pointer = {generated_at:exported, as_of:baseline.as_of, champion_version:baseline.champion_version, sha};
  class Clock extends Date { static now(){return Date.parse("2026-12-11T10:00:00Z")+elapsed;} }
  const mock={URL,TextEncoder,Date:Clock,AbortSignal,setTimeout,
    location:{origin:new URL(host).origin,hash:"",reload:()=>{reload=true;}},
    document:{currentScript:{src:host+"feed.js?v=1"},addEventListener:(n,cb)=>{handlers[n]=cb;}},
    addEventListener:(n,cb)=>{handlers[n]=cb;},setInterval:cb=>{handlers.interval=cb;},
    requestAnimationFrame:setImmediate,
    fetch:async (url,opts)=>{
      requests.push(url);
      assert.equal(opts.credentials,"omit");
      if(url===addr+"driveguard-data/latest.json"){
        if(mode==="unreachable")throw Error("offline");
        let p={...pointer};
        if(newer){p.sha=future;p.generated_at="2026-12-11T09:45:00Z";}
        if(mode==="invalid")p.sha="../main";
        if(mode==="stale")p.generated_at="2026-12-09T00:00:00Z";
        return {ok:true,json:()=>p};
      }
      const remote=url.startsWith(dataRoot);
      assert(remote||url.startsWith(root),url);
      const file=url.slice((remote?dataRoot:root).length);
      if(remote&&mode==="incomplete"&&file==="overview.json")return {ok:false,status:404};
      const result=JSON.parse(asset("initial/"+file));
      if(remote&&file==="manifest.json")result.generated_at=exported;
      if(remote&&mode==="mismatch"&&file==="model.json")result.champion.version="99";
      return {ok:true,json:()=>result};
    }};
  mock.window=mock;
  vm.createContext(mock);
  for(const src of ["browser-model.js","feed.js","static-api.js"])vm.runInContext(asset(src),mock);
  const chosen=await mock.driveguardFeed.ready;
  const online=mode==="online";
  assert.equal(chosen.sha,online?sha:null);
  const request=async (route,body)=>(await mock.driveguardStaticApi("/api/"+route,{body:JSON.stringify(body)})).data;
  const status=await request("status");
  assert.equal(status.generated_at,online?exported:baseline.generated_at);
  if(!online)assert.match(status.note,/bundled historical snapshot/);
  const alerts=await request("alerts");
  const serial=alerts.rows[0].serial;
  assert.equal((await request("drive/"+serial)).serial,serial);
  const pred=await request("predict",{serial});
  assert(Number.isFinite(pred.p_fail_within_horizon));
  assert(requests.at(-1).startsWith(online?dataRoot:root));
  if(online) {
    newer=true;elapsed+=31*60000;
    mock.location.hash="#predict";await handlers.interval();assert(!reload);
    mock.location.hash="#overview";await handlers.hashchange();assert(reload);
  }
}
(async()=>{
 for(const host of ["https://wenjun78.github.io/portfolio/driveguard-console/","https://driveguard-nine.vercel.app/"])
  for(const mode of ["online","unreachable","invalid","stale","incomplete","mismatch"])await check(host,mode);
 console.log("12 tests passed: new export, network outage, invalid pointer, rollback, missing data and version mismatch on both hosts.");
})().catch(err=>{console.error(err);process.exitCode=1;});
