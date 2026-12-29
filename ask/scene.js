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
    const f = Math.max(0, 1 - Math.abs(phase - 3.14) / .13, 1 - Math.abs(phase - 7.26) / .105);
    if (!f) {
      light(278 + Math.sin(t)*.45, 210, 4, .4 + .28*Math.sin(2*t));
      return;
    }
    // Trace the upper eyelid, leaving the lower lid in place.
    const edge = 201 + 22 * Math.sin(f * Math.PI/2);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(254,213);
    ctx.bezierCurveTo(263,195,294,198,310,219);
    ctx.quadraticCurveTo(266,231,254,213);
    ctx.clip();
    ctx.beginPath(); ctx.moveTo(253,195); ctx.lineTo(312,195); ctx.lineTo(310,218);
    ctx.quadraticCurveTo(280,2*edge-215,253,213); ctx.closePath(); ctx.clip();
    ctx.drawImage(portrait,252,180,60,20,252,198,60,27);
    const lid = ctx.createLinearGradient(0,edge-13,0,edge+1);
    lid.addColorStop(0,"#28150b20"); lid.addColorStop(.72,"#351e1288"); lid.addColorStop(1,"#140f0af5");
    ctx.fillStyle = lid;
    ctx.fillRect(250,194,66,34);
    ctx.lineWidth=2.3; ctx.strokeStyle="#1b120e"; ctx.stroke();
    ctx.restore();
  }
  const portrait = document.getElementById("portrait");
  const {sin,cos,exp} = Math;
  let swimmer, time = 0, spokenAt = -10, reactedAt = -10, answeredAt = -10;
  let thinking = 0, talking = 0, resting = 0;
  let dropX, dropY, previousAge = 0;
  const bump = x => exp(-x*x);
  // Buoyancy lags each underwater stroke. A longer dip leads into a sniff
  // toward the nearest firefly. Ease through changes of state mid-stroke.
  function paddle(t,dt) {
    const change = 1-exp(-dt*5);
    thinking += ((mood==="thinking" ? 1 : 0) - thinking)*change;
    talking += ((mood==="speaking" ? 1 : 0) - talking)*change;
    resting += ((mood==="asleep" ? 1 : 0) - resting)*change;
    const cycle = t%11.7;
    const dive = bump((cycle-5.6)/.94);
    const rise = bump((cycle-7.15)/1.06);
    const look = bump((t-reactedAt-.62)/.39);
    const stroke = t*1.88 + .27*sin(t*1.27);
    const breath = sin(stroke-.86);
    const answer = bump((t-answeredAt-.34)/.28);
    const twitch = Math.max(bump((cycle-1.7)/.37),bump((cycle-7.6)/.45),look,answer);
    const speech = bump((t-spokenAt-.075)/.085);
    const swing = .65*sin(20*t + .94*cos(5*t)) + .35*sin(31*t);
    return {
      x: 12*sin(1.09*t) + 5*sin(stroke+.5),
      y: -11*breath + 31*dive - 6*rise + resting*5 + 5*look,
      roll: .039*sin(stroke+.7), breath,
      lean: 5*sin(t*1.6) + 8*thinking + 10*look,
      lift: 5*sin(stroke-1.4) + 5*thinking + 4*talking + 6*answer,
      nod: -.046*sin(1.56*t) + .112*dive - .083*rise + .038*resting
            - .069*look - .052*thinking - .045*answer + talking*(.031*sin(6*t)+.014*speech),
      turn: .094*sin(1.06*t-.4) - .11*thinking - .076*look - .12*dive,
      flick: .28*twitch*sin(17*t) + .038*cos(3*t),
      sniff: (1.6+1.6*sin(18*t))*twitch,
      gape: talking*(4.3+4*swing) + 4*speech
    };
  }

  // The water stays level while the shoulders move through it. Draw the
  // reflection in narrow bands, drifting with the wake rather than the head.
  function surface(t,p) {
    ctx.save();
    ctx.beginPath(); ctx.moveTo(0,501);
    for (let x=0;x<=630;x+=6) {
      const edge = 501-10*Math.min(1,x/430)+2.4*sin(x*.016+t*2)+1.1*sin(x*.06-3*t);
      ctx.lineTo(x,edge);
    }
    ctx.lineTo(630,621); ctx.lineTo(0,621); ctx.closePath(); ctx.clip();
    for (let y=484;y<621;y+=2) {
      const k = (y-484)/137;
      const dx = 1.4*sin(y*.51+3*t) + 3*sin(y*.21-t*2) + p.x*(.85-k*.6);
      const sy = Math.min(619,Math.max(498,y + k*2*sin(y*.17-t*2)));
      ctx.drawImage(portrait,0,sy,621,2,-22+dx,y,665,2);
    }
    ctx.restore();
    const x = swimmer.point(431,485)[0];
    for (let i=0;i<3;i++) {
      const phase = (t*.59+i/3)%1;
      const r = 18 + phase*164;
      ctx.globalAlpha = .65*(1-phase);
      ctx.lineWidth = 1.55 - phase*.85;
      ctx.strokeStyle = "#ffe095";
      ctx.beginPath(); ctx.ellipse(x-7*phase,493,r,2+phase*13,0,-1.1,1.5); ctx.stroke();
      shimmer(x+26+phase*55,495+phase*10,r*.6,.46*(1-phase));
    }
    ctx.globalAlpha = 1;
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
    if (age<2.72 || age<previousAge || !dropX) {
      [dropX,dropY] = swimmer.point(491,405);
    }
    previousAge = age;
    if (age < 3.1) {
      const fall = Math.max(0, (age-2.72)/.38);
      light(dropX,dropY + (486-dropY)*fall*fall, 4 + 5*Math.min(1,age/2.6), Math.min(.95, age));
    }
    for (const delay of [0,.23]) {
      const k = (age - 3.1 - delay)/1.5;
      if (k<0 || k>1) continue;
      ctx.globalAlpha = .73 * (1-k);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "#ffdc88";
      ctx.beginPath(); ctx.ellipse(dropX,486,3+81*k,1+10*k,0,.1,Math.PI*.91); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(dropX,486,3+81*k,1+10*k,0,3.6,6.12); ctx.stroke();
    }
  }
  function draw(t,dt) {
    ctx.clearRect(0,0,621,621);
    const p = paddle(t,dt);
    swimmer.draw(ctx,p);
    surface(t,p);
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
    ctx.save(); swimmer.eye(ctx); blink(t); ctx.restore();
    ctx.globalAlpha = 1;
  }
  function tick(now) {
    if (now-then >= 1000/(canvas.width<200 ? 18 : 30) - 1) {
      const dt = Math.min(.1,(now-then)*.001);
      time += dt;
      draw(time,dt);
      then = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    if (reduced.matches) {
      if (swimmer) swimmer.hide();
      ctx.clearRect(0,0,621,621);
      return;
    }
    if (document.hidden || !inView || !portrait.naturalWidth) return;
    // A missing canvas feature must never interfere with asking questions.
    if (!swimmer) {
      try { swimmer = window.swimmer(portrait,canvas); }
      catch { return; }
    }
    then = -Infinity;
    frame = requestAnimationFrame(tick);
  }
  window.AskScene = {
    mood: function (value) {
      if (value!==mood && value==="thinking") reactedAt=time;
      if (value!==mood && value==="speaking") answeredAt=time;
      mood=value;
    },
    syllable: function () { spokenAt=time; },
    state: function () { return { mood: mood, fireflies: lamps.length, reduced: reduced.matches }; },
  };
  portrait.addEventListener("load",resume);
  document.addEventListener("visibilitychange",resume);
  reduced.addEventListener("change",resume);
  new IntersectionObserver(entries => { inView=entries[0].isIntersecting; resume(); }).observe(canvas);
  resume();
})();
