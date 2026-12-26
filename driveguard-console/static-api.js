/* Keep the fleet, alerts and model pinned to the same verified export. */
(() => {
  "use strict";
  const {ready, json} = window.driveguardFeed;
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
      const {manifest, sha} = await ready;
      const delayed = Date.now() - Date.parse(manifest.generated_at) > 48*3600000;
      data = {
        as_of: manifest.as_of, generated_at: manifest.generated_at, primary: "snapshot",
        note: !sha ? "The update feed is unavailable. Showing the bundled historical snapshot."
          : delayed ? "Daily export delayed. Showing the last verified historical replay."
          : "Showing the latest verified historical replay."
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
