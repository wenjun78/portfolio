/* The demo only reads the verified browser export shipped alongside this script. */
(() => {
  "use strict";
  const root = new URL("initial/", document.currentScript.src);
  const cache = new Map();
  function json(path) {
    if (!cache.has(path)) {
      const pending = fetch(new URL(path, root).href, {
        cache: "no-cache", signal: AbortSignal.timeout(15000)
      }).then(response => {
        if (!response.ok) throw new Error("Snapshot file unavailable (" + response.status + ")");
        return response.json();
      }).catch(error => {
        cache.delete(path);
        throw error;
      });
      cache.set(path, pending);
    }
    return cache.get(path);
  }

  const hex = s => Array.from(new TextEncoder().encode(s), x => x.toString(16).padStart(2, "0")).join("");
  async function drive(serial) {
    const manifest = await json("manifest.json");
    if (!manifest.serials.includes(serial)) throw new Error("Drive not found in published snapshot");
    return json("drives/" + hex(serial) + ".json");
  }
  async function model() {
    const [manifest, booster] = await Promise.all([json("manifest.json"), json("browser-model.json")]);
    if (String(booster.version) !== String(manifest.champion_version))
      throw new Error("The model and snapshot versions do not match");
    return booster;
  }

  async function api(path, opts) {
    const u = new URL(path, location.origin), route = u.pathname.slice(5);
    let data;
    if (route === "status") {
      const manifest = await json("manifest.json");
      data = {
        as_of: manifest.as_of, generated_at: manifest.generated_at, primary: "snapshot",
        note: "Daily updates are paused. You’re viewing the bundled historical snapshot."
      };
    } else if (route === "alerts") {
      const manifest = await json("manifest.json");
      const dates = manifest.dates;
      const day = u.searchParams.get("date") || dates.at(-1);
      if (!dates.includes(day)) throw new Error("Snapshot date not found");
      const rows = await json("alerts/" + day + ".json");
      const horizon=manifest.horizon_days||30;
      data={date:day,rows,dates,matured:Date.parse(day)+horizon*86400000<=Date.parse(manifest.as_of)};
    }else if(route.startsWith("drive/")){
      data=await drive(decodeURIComponent(route.slice(6)));
    }else if(route==="predict"){
      const body=JSON.parse(opts.body), m=await model();
      let features;
      if(body.serial){
        features=(await drive(body.serial.trim())).latest_features;
        if(!features)throw new Error("No features for this drive in the published snapshot");
      }else features=DriveGuardModel.healthy(m.spec,body.features||{},body.model);
      // Yield so the loading indicator appears before the browser computes TreeSHAP.
      await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
      const result=DriveGuardModel.score(m,features);
      data={p_fail_within_horizon:result.probability,reason_codes:result.reasons,
        served_by:"XGBoost champion v"+m.version+" · on-device browser inference",serial:body.serial||null,
        inputs:body.serial?null:{model:body.model||"UNKNOWN",...body.features}};
    }else if(["overview","monitoring","model","pipeline"].includes(route)){
      data=await json(route+".json");
    }else throw new Error("Unavailable in the read-only console");
    return {data,source:"snapshot",live_ok:false,cache_age_s:0};
  }
  window.driveguardStaticApi=api;
})();
