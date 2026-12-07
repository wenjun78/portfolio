/* Read-only static adapter for the same dashboard API shapes. No server calls, credentials or keep-alives. */
(() => {
  "use strict";
  const ROOT="https://raw.githubusercontent.com/wenjun78/driveguard/";
  const REPO="https://api.github.com/repos/wenjun78/driveguard/";
  const fallback=ROOT+"snapshot/app_snapshot/";
  const local="./initial/";
  const cache=new Map();
  async function json(url){
    if(!cache.has(url))cache.set(url,fetch(url,{cache:"no-cache",signal:AbortSignal.timeout(15000)}).then(r=>{if(!r.ok)throw new Error("Snapshot file unavailable ("+r.status+")");return r.json();}).catch(e=>{cache.delete(url);throw e;}));
    return cache.get(url);
  }
  async function resolve(){
    // The published asset branch is immutable for this browser session via its commit SHA.
    try {
      const ref=await json(REPO+"git/ref/heads/browser-snapshot");
      const base=ROOT+ref.object.sha+"/";
      const manifest=await json(base+"manifest.json");
      return {base,manifest,split:true};
    }catch(_){
      // A fresh raw snapshot remains useful even if GitHub's public API is rate-limited.
      try {
        const ref=await json(REPO+"git/ref/heads/snapshot");
        const base=ROOT+ref.object.sha+"/app_snapshot/";
        const [meta,overview]=await Promise.all([json(base+"meta.json"),json(base+"overview.json")]);
        return {base,manifest:{...meta,as_of:overview.as_of},split:false};
      }catch(_){
        try {
          const [meta,overview]=await Promise.all([json(fallback+"meta.json"),json(fallback+"overview.json")]);
          return {base:fallback,manifest:{...meta,as_of:overview.as_of},split:false};
        }catch(_){
          const [meta,overview]=await Promise.all([json(local+"meta.json"),json(local+"overview.json")]);
          return {base:local,manifest:{...meta,as_of:overview.as_of},split:false,local:true};
        }
      }
    }
  }
  const state=resolve();
  const hex=s=>Array.from(new TextEncoder().encode(s),x=>x.toString(16).padStart(2,"0")).join("");
  async function drive(s,serial){
    const data=s.split?await json(s.base+"drives/"+hex(serial)+".json"): (await json(s.base+"drives.json"))[serial];
    if(!data)throw new Error("Drive not found in published snapshot");
    return data;
  }
  async function model(s){
    if(s.split)return json(s.base+"browser-model.json");
    // If the branch-ref API is rate-limited, only use the current browser model
    // if the matching snapshot and champion have been published.
    const b=ROOT+"browser-snapshot/";
    const m=await json(b+"manifest.json");
    if(String(m.champion_version)!==String(s.manifest.champion_version))throw new Error("Verified browser model is awaiting publication");
    const result=await json(b+"browser-model.json");
    if(String(result.version)!==String(s.manifest.champion_version))throw new Error("Verified browser model is awaiting publication");
    return result;
  }
  async function api(path,opts){
    const s=await state, u=new URL(path,location.origin), route=u.pathname.slice(5);
    let data;
    if(route==="status"){
      const age=Math.max(0,Math.floor((Date.now()-Date.parse(s.manifest.generated_at))/86400000));
      data={as_of:s.manifest.as_of,generated_at:s.manifest.generated_at,primary:"snapshot",
        note:"Published Databricks replay snapshot · "+(s.local?"bundled fallback · ":"")+"no running web server. "+(age>1?"Data is "+age+" days old; check the pipeline workflow for refresh status.":"Refreshed after successful pipeline execution.")};
    }else if(route==="alerts"){
      const all=s.split?null:await json(s.base+"alerts.json");
      const dates=s.split?s.manifest.dates:Object.keys(all).sort();
      const day=u.searchParams.get("date")||dates.at(-1);
      if(!dates.includes(day))throw new Error("Snapshot date not found");
      const rows=s.split?await json(s.base+"alerts/"+day+".json"):all[day];
      const horizon=s.manifest.horizon_days||30;
      data={date:day,rows,dates,matured:Date.parse(day)+horizon*86400000<=Date.parse(s.manifest.as_of)};
    }else if(route.startsWith("drive/")){
      data=await drive(s,decodeURIComponent(route.slice(6)));
    }else if(route==="predict"){
      const body=JSON.parse(opts.body), m=await model(s);
      let features;
      if(body.serial){
        features=(await drive(s,body.serial.trim())).latest_features;
        if(!features)throw new Error("No features for this drive in the published snapshot");
      }else features=DriveGuardModel.healthy(m.spec,body.features||{},body.model);
      // Yield so the loading indicator appears before the browser computes TreeSHAP.
      await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
      const result=DriveGuardModel.score(m,features);
      data={p_fail_within_horizon:result.probability,reason_codes:result.reasons,
        served_by:"XGBoost champion v"+m.version+" · on-device browser inference",serial:body.serial||null,
        inputs:body.serial?null:{model:body.model||"UNKNOWN",...body.features}};
    }else if(["overview","monitoring","model","pipeline"].includes(route)){
      data=await json(s.base+route+".json");
    }else throw new Error("Unavailable in the read-only console");
    return {data,source:"snapshot",live_ok:false,cache_age_s:0};
  }
  window.driveguardStaticApi=api;
})();
