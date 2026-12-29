/* Night Shift. The original artwork stays visible even without a canvas. */
(function () {
  "use strict";
  const canvas = document.getElementById("scene-front");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lamps = [
    [465, 142], [550, 189], [512, 222],
    [132, 113], [92, 187], [219, 80], [352, 72], [415, 107],
    [563, 297], [507, 372], [534, 84], [64, 319], [58, 228],
    [117, 250], [287, 102], [556, 397], [387, 126], [488, 54]
  ];
  let mood = "idle", inView = true, frame = 0, then = -Infinity;
  // Render the soft light once. Only position and intensity change each frame.
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 96;
  const brush = sprite.getContext("2d");
  const halo = brush.createRadialGradient(48,48,0,48,48,48);
  halo.addColorStop(0, "#ffffd7");
  halo.addColorStop(.075, "#fff4b0");
  halo.addColorStop(.15, "#ffcd5ed9");
  halo.addColorStop(.35, "#ffac2882");
  halo.addColorStop(1, "#ffa32600");
  brush.fillStyle = halo;
  brush.fillRect(0,0,96,96);
  function light(x,y,r,a) {
    ctx.globalAlpha = a;
    ctx.drawImage(sprite, x-r, y-r, 2*r, 2*r);
  }
  function shimmer(x,y,r,a) {
    ctx.globalAlpha = a;
    ctx.drawImage(sprite, x-r, y-2.6, 2*r, 5.2);
  }
  function blink(t) {
    const phase = t % 7.8;
    const f = Math.max(0, 1 - Math.abs(phase - 3.14) / .175, 1 - Math.abs(phase - 7.26) / .135);
    if (!f) {
      light(278 + Math.sin(t)*.45, 210, 4, .4 + .28*Math.sin(2*t));
      return;
    }
    // Trace the upper eyelid, leaving the lower lid in place.
    const edge = 202 + 21 * Math.sin(f * Math.PI/2);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(254,213);
    ctx.bezierCurveTo(263,195,294,198,310,219);
    ctx.quadraticCurveTo(266,231,254,213);
    ctx.clip();
    const lid = ctx.createLinearGradient(0,198,0,225);
    lid.addColorStop(0,"#342315"); lid.addColorStop(.65,"#684324"); lid.addColorStop(1,"#271b11");
    ctx.fillStyle = lid;
    ctx.beginPath(); ctx.moveTo(253,195); ctx.lineTo(312,195); ctx.lineTo(310,218);
    ctx.quadraticCurveTo(280,2*edge-215,253,213); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function water(t) {
    for (let i=0; i<48; i++) {
      const x = (i*179+11)%607;
      const y = 497 + (i*67)%92 - (x>455 ? 29 : 0);
      const f = .5 + .5*Math.cos(t*(1.1+i%6*.19)+i);
      shimmer(x+6*Math.sin(t*.84+i), y+Math.sin(t*1.1+i), 13+(i%6)*5, .12+.66*f*f);
    }
    // A bead of water collects under a whisker, then falls and sends out two rings.
    const age = (t + 2.4) % 5.3;
    if (age < 3.1) {
      const fall = Math.max(0, (age-2.72)/.38);
      light(491,405 + 81*fall*fall, 4 + 5*Math.min(1,age/2.6), Math.min(.95, age));
    }
    for (const delay of [0,.23]) {
      const k = (age - 3.1 - delay)/1.5;
      if (k<0 || k>1) continue;
      ctx.globalAlpha = .73 * (1-k);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "#ffdc88";
      ctx.beginPath(); ctx.ellipse(491,486,3+81*k,1+10*k,0,.1,Math.PI*.91); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(491,486,3+81*k,1+10*k,0,3.6,6.12); ctx.stroke();
    }
  }
  function draw(t) {
    ctx.clearRect(0,0,621,621);
    ctx.globalCompositeOperation = "lighter";
    lamps.forEach(([x,y],i) => {
      const fixed = i < 3;
      const phase = mood === "thinking" ? 4.6*t + i*.09 :
                    mood === "speaking" ? 2.4*t + i*.58 : (1.36 + .21*(i%4))*t + i*2.4;
      const power = (.5 + .5*Math.sin(phase))**2;
      const u = fixed ? x : x + 17*Math.cos(.54*t + 7*i);
      const v = fixed ? y : y + 12*Math.sin(.66*t + 3*i);
      const strength = (mood === "asleep" ? .33 : 1) * (.065 + .88*power);
      light(u, v, fixed ? 29 : 8 + i%4*2.8, strength);
      if (u>443 || u<136) shimmer(u,500 + (i*17)%60,11+i%4*3,strength*.68);
    });
    water(t);
    ctx.globalCompositeOperation = "source-over";
    blink(t);
    ctx.globalAlpha = 1;
  }
  function tick(now) {
    if (now-then >= 1000/30 - 1) { draw(now/1000); then=now; }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    if (document.hidden || !inView) return;
    if (reduced.matches) ctx.clearRect(0,0,621,621);
    else frame = requestAnimationFrame(tick);
  }
  window.AskScene = {
    mood: function (value) { mood = value; },
    state: function () { return { mood: mood, fireflies: lamps.length, reduced: reduced.matches }; },
  };
  document.addEventListener("visibilitychange",resume);
  reduced.addEventListener("change",resume);
  new IntersectionObserver(entries => { inView=entries[0].isIntersecting; resume(); }).observe(canvas);
  resume();
})();
