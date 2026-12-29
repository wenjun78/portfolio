/* The night river behind the Ask page.

   Two canvases: the back one is painted once per size (sky, moon, the far bank, the water, the tree), the
   front one every frame (shimmer, Capy, ripples, fireflies). Capy is drawn into a sprite so the same pose
   can be reflected in the water and partly hidden below its surface.

   The fireflies say what the engine is doing. Each one is an oscillator with its own pace; a flash is the
   top of its cycle. They are coupled the way Kuramoto's model couples oscillators: every firefly is pulled
   toward the phase of the crowd, by an amount set by the page's mood.
     asleep    the engine is waking: dim, slow, uncoupled, and Capy's eyes are shut
     idle      uncoupled: everyone blinks at their own pace
     thinking  strongly coupled: within a second or two the whole tree flashes together
     speaking  loosely coupled and slower, while the answer arrives
   Synchronous fireflies are a real sight on Malaysia's mangrove rivers; the tree here is drawn after the
   berembang trees they gather in. */
(function () {
  "use strict";

  var host = document.getElementById("scene");
  var back = document.getElementById("scene-back");
  var front = document.getElementById("scene-front");
  if (!host || !back || !front || !back.getContext) return;
  var B = back.getContext("2d");
  var F = front.getContext("2d");
  if (!B || !F) return;

  var TAU = Math.PI * 2;
  var SPLIT_FROM = 980; // the same breakpoint as ask.css
  var SYNC_PACE = TAU / 1.05; // radians per second when the tree flashes together
  var WATERLINE = 97; // where the water meets Capy's chin, in the drawing's own 120-unit box
  var MOODS = {
    asleep: { sync: 0, gain: 0.42, tempo: 0.55 },
    idle: { sync: 0, gain: 1, tempo: 1 },
    thinking: { sync: 1, gain: 1.3, tempo: 1 },
    speaking: { sync: 0.42, gain: 1.12, tempo: 1 },
  };

  var reduced = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var W = 0;
  var H = 0;
  var dpr = 1;
  var wide = true;
  var u = 1; // one design pixel at the reference height
  var horizon = 0;
  var moon = { x: 0, y: 0, r: 0 };
  var capy = { x: 0, y: 0, s: 0 };
  var tree = null;
  var ridges = [];
  var stars = [];
  var mists = [];
  var flies = [];
  var dashes = [];
  var shore = 0;
  var waterFill = null;

  var mood = "idle";
  var sync = 0;
  var gain = 1;
  var tempo = 1;
  var clock = 0; // seconds of animation, paused with the tab
  var last = 0;
  var raf = 0;
  var blinkAt = 1.8;
  var turn = 0;
  var replyAt = -1;
  var blinkFor = 0;
  var twitch = { left: -1, right: -1, nextLeft: 7, nextRight: 4 };

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // A small seeded generator, so the tree and the bank are the same on every visit.
  function seeded(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var glow = (function () {
    var size = 64;
    var sprite = document.createElement("canvas");
    sprite.width = sprite.height = size;
    var c = sprite.getContext("2d");
    var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(252,255,226,1)");
    g.addColorStop(0.1, "rgba(226,248,140,0.95)");
    g.addColorStop(0.32, "rgba(200,238,115,0.34)");
    g.addColorStop(0.62, "rgba(200,238,115,0.09)");
    g.addColorStop(1, "rgba(200,238,115,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
    return sprite;
  })();

  /* Geometry ------------------------------------------------------------------------------------------- */

  function measure() {
    var rect = host.getBoundingClientRect();
    var w = Math.round(rect.width);
    var h = Math.round(rect.height);
    if (w < 2 || h < 2 || (w === W && h === H)) return false;
    W = w;
    H = h;
    wide = W >= SPLIT_FROM;
    dpr = Math.min(window.devicePixelRatio || 1, W * H > 1400000 ? 1.5 : 2);
    [back, front].forEach(function (canvas) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    });
    if (wide) {
      u = clamp(H / 900, 0.55, 1.5);
      horizon = Math.round(H * 0.6);
      moon = { x: W * 0.432, y: H * 0.335, r: 15 * u };
      capy = { x: W * 0.262, y: H * 0.765, s: clamp(H * 0.3, 130, Math.min(330, W * 0.22)) };
    } else {
      u = clamp(H / 300, 0.36, 1.15);
      horizon = Math.round(H * 0.57);
      moon = { x: W * 0.82, y: H * 0.37, r: Math.max(4.5, 11 * u) };
      capy = { x: W * 0.56, y: H * 0.83, s: clamp(H * 0.43, 46, 150) };
    }
    build();
    paintBack();
    return true;
  }

  function growTree(rand, x, y, angle, length, width, depth, out) {
    var bend = (rand() - 0.5) * 0.55;
    var mx = x + Math.cos(angle + bend) * length * 0.55;
    var my = y + Math.sin(angle + bend) * length * 0.55;
    var ex = x + Math.cos(angle) * length;
    var ey = y + Math.sin(angle) * length;
    // Two halves of the same curve, the second thinner, so a limb narrows toward its branches.
    var ax = (x + mx) / 2;
    var ay = (y + my) / 2;
    var bx = (mx + ex) / 2;
    var by = (my + ey) / 2;
    var cx = (ax + bx) / 2;
    var cy = (ay + by) / 2;
    out.limbs.push([x, y, ax, ay, cx, cy, width]);
    out.limbs.push([cx, cy, bx, by, ex, ey, Math.max(0.7, width * 0.8)]);
    if (depth <= 0) {
      tuft(rand, ex, ey, out, 1);
      return;
    }
    if (depth <= 2) tuft(rand, cx, cy, out, 0.55);
    var kids = depth >= 4 ? 2 : rand() < 0.4 ? 3 : 2;
    for (var i = 0; i < kids; i++) {
      var a = angle + (i - (kids - 1) / 2) * (0.52 + rand() * 0.34) + (rand() - 0.5) * 0.3;
      if (depth <= 3) {
        // The thin outer branches sag toward the water.
        var down = Math.atan2(Math.sin(Math.PI / 2 - a), Math.cos(Math.PI / 2 - a));
        a += down * (0.1 + rand() * 0.16);
      }
      growTree(rand, ex, ey, a, length * (0.66 + rand() * 0.17), Math.max(0.7, width * 0.63), depth - 1, out);
    }
  }

  function leaf(rand, out, x, y, scale) {
    out.leaves.push([x, y, (3.4 + rand() * 4.2) * u * scale, (1.5 + rand() * 1.5) * u * scale, (rand() - 0.5) * 1.6 + 0.5, rand() < 0.2]);
  }

  // A spray of leaves at the end of a twig, wider than it is tall, with the odd strand hanging below it.
  function tuft(rand, x, y, out, fullness) {
    var scale = wide ? 1 : 1.25;
    var count = Math.round((15 + rand() * 12) * fullness);
    var i;
    for (i = 0; i < count; i++) {
      var distance = Math.sqrt(rand()) * 21 * u * scale;
      var around = rand() * TAU;
      leaf(rand, out, x + Math.cos(around) * distance * 1.25, y + Math.sin(around) * distance * 0.7 + distance * 0.3, scale);
    }
    if (rand() < 0.45 * fullness) {
      var strand = 3 + Math.floor(rand() * 5);
      var sx = x + (rand() - 0.5) * 16 * u;
      for (i = 0; i < strand; i++) {
        leaf(rand, out, sx + (rand() - 0.5) * 5 * u, y + (12 + i * 8.5) * u * scale, scale * 0.9);
      }
      out.perches.push([sx, y + (14 + strand * 8.5) * u * scale]);
    }
    out.perches.push([x, y + 6 * u]);
  }

  function makeRidge(rand, y0, scale) {
    var crowns = [];
    var x = -30 * u;
    while (x < W + 30 * u) {
      var r = (8 + rand() * 17) * u * scale;
      var tall = rand() < 0.1 ? 1.8 : 1;
      crowns.push([x, y0 - r * (0.2 + rand() * 0.7) * tall, r * (0.95 + rand() * 0.5), r * (0.7 + rand() * 0.4) * tall]);
      x += r * (0.7 + rand() * 0.8);
    }
    return crowns;
  }

  function build() {
    var rand = seeded(wide ? 20261224 : 7811);
    var i;

    stars = [];
    var starCount = wide ? Math.round(clamp((W * horizon) / 9000, 40, 110)) : Math.round(clamp(W / 16, 12, 36));
    for (i = 0; i < starCount; i++) {
      stars.push([rand() * W, rand() * (horizon - 46 * u), 0.5 + rand() * 0.8, 0.12 + rand() * rand() * 0.6]);
    }

    mists = [];
    for (i = 0; i < (wide ? 5 : 2); i++) {
      mists.push([rand() * W, horizon + (4 + rand() * 30) * u, 7 + rand() * 6, (16 + rand() * 16) * u, 0.05 + rand() * 0.05]);
    }

    ridges = [
      { crowns: makeRidge(rand, horizon - 3 * u, wide ? 1.3 : 0.9), base: 9 * u, color: "#123a35" },
      { crowns: makeRidge(rand, horizon + 1, wide ? 0.82 : 0.58), base: 5 * u, color: "#071a17" },
    ];

    tree = { limbs: [], leaves: [], perches: [] };
    var trunk = wide ? H * 0.25 : H * 0.36;
    growTree(
      rand,
      wide ? W * 0.04 : W * 0.07,
      horizon + (wide ? H * 0.045 : H * 0.05),
      -Math.PI / 2 + (wide ? 0.3 : 0.42),
      trunk,
      (wide ? 27 : 17) * u,
      wide ? 6 : 5,
      tree
    );

    // Fireflies: most of them at home in the tree, some low over the far bank, a few wandering.
    flies = [];
    var roost = tree.perches.filter(function (p) {
      return p[0] > 8 && p[0] < (wide ? W * 0.5 : W * 0.96) && p[1] > (wide ? 74 : 50 * u) && p[1] < horizon - 8 * u;
    });
    var inTree = wide ? 58 : 18;
    var onBank = wide ? 18 : 7;
    var roaming = wide ? 14 : 5;
    for (i = 0; i < inTree && roost.length; i++) {
      var perch = roost.splice(Math.floor(rand() * roost.length), 1)[0];
      flies.push(firefly(rand, perch[0], perch[1], (5 + rand() * 9) * u, (4 + rand() * 7) * u, 1));
    }
    for (i = 0; i < onBank; i++) {
      flies.push(
        firefly(rand, W * (wide ? 0.1 + rand() * 0.82 : 0.2 + rand() * 0.78), horizon - (4 + rand() * 26) * u, (8 + rand() * 16) * u, (3 + rand() * 6) * u, 0.62)
      );
    }
    for (i = 0; i < roaming; i++) {
      flies.push(
        firefly(
          rand,
          W * (wide ? 0.12 + rand() * 0.8 : 0.1 + rand() * 0.8),
          horizon - (30 + rand() * (wide ? 300 : 90)) * u * (wide ? 1 : 0.8),
          (50 + rand() * 90) * u,
          (22 + rand() * 40) * u,
          0.85
        )
      );
    }
    flies.forEach(function (fly) { fly.y0 = clamp(fly.y0, 12, H - 6); });

    dashes = [];
    shore = W * (wide ? 0.16 : 0.28); // the near bank: no light plays on the water left of it
    var dashCount = wide ? Math.round(clamp(W / 11, 70, 170)) : Math.round(clamp(W / 12, 20, 70));
    for (i = 0; i < dashCount; i++) {
      var depth = Math.pow(rand(), 1.7);
      dashes.push({
        x: shore + rand() * (W - shore),
        y: horizon + 4 * u + depth * (H - horizon - 8 * u),
        length: (8 + rand() * 34) * u * (0.45 + depth * 1.3),
        near: depth,
        calm: clamp((0.74 - depth) / 0.24, 0, 1), // the nearest water lies still, under the page's words
        phase: rand() * TAU,
        pace: 0.5 + rand() * 1.1,
        drift: (rand() - 0.5) * 5 * u,
      });
    }
  }

  function firefly(rand, x, y, rangeX, rangeY, strength) {
    return {
      x0: x,
      y0: y,
      rangeX: rangeX,
      rangeY: rangeY,
      paceX: 0.09 + rand() * 0.22,
      paceY: 0.11 + rand() * 0.26,
      offsetX: rand() * TAU,
      offsetY: rand() * TAU,
      own: TAU / (2.3 + rand() * 2.2), // its own pace: a flash every 2.3 to 4.5 seconds
      lean: (rand() - 0.5) * 0.05,
      phase: rand() * TAU,
      size: (8.5 + rand() * 7) * (wide ? clamp(u, 0.8, 1.25) : clamp(u, 0.62, 1)),
      strength: strength,
      x: x,
      y: y,
    };
  }

  /* The back canvas: everything that does not move ----------------------------------------------------- */

  function paintBack() {
    var c = B;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);

    var sky = c.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#030d0c");
    sky.addColorStop(0.48, "#0a2423");
    sky.addColorStop(1, "#1f5750");
    c.fillStyle = sky;
    c.fillRect(0, 0, W, horizon + 1);

    stars.forEach(function (star) {
      c.globalAlpha = star[3];
      c.fillStyle = "#e3f0e2";
      c.beginPath();
      c.arc(star[0], star[1], star[2], 0, TAU);
      c.fill();
    });
    c.globalAlpha = 1;

    var halo = c.createRadialGradient(moon.x, moon.y, moon.r * 0.6, moon.x, moon.y, moon.r * 16);
    halo.addColorStop(0, "rgba(226,240,200,0.3)");
    halo.addColorStop(0.2, "rgba(170,220,190,0.12)");
    halo.addColorStop(1, "rgba(150,210,190,0)");
    c.fillStyle = halo;
    c.fillRect(moon.x - moon.r * 16, moon.y - moon.r * 16, moon.r * 32, moon.r * 32);
    var disc = c.createRadialGradient(moon.x - moon.r * 0.3, moon.y - moon.r * 0.3, moon.r * 0.1, moon.x, moon.y, moon.r);
    disc.addColorStop(0, "#f7fae6");
    disc.addColorStop(1, "#dfe9c4");
    c.fillStyle = disc;
    c.beginPath();
    c.arc(moon.x, moon.y, moon.r, 0, TAU);
    c.fill();

    // Mist where the far bank meets the sky.
    var mist = c.createLinearGradient(0, horizon - 60 * u, 0, horizon);
    mist.addColorStop(0, "rgba(160,215,195,0)");
    mist.addColorStop(1, "rgba(160,215,195,0.13)");
    c.fillStyle = mist;
    c.fillRect(0, horizon - 60 * u, W, 60 * u);

    ridges.forEach(function (ridge) {
      c.fillStyle = ridge.color;
      c.beginPath();
      ridge.crowns.forEach(function (crown) {
        c.moveTo(crown[0] + crown[2], crown[1]);
        c.ellipse(crown[0], crown[1], crown[2], crown[3], 0, 0, TAU);
      });
      c.rect(0, horizon - ridge.base, W, ridge.base + 1);
      c.fill();
    });

    waterFill = c.createLinearGradient(0, horizon, 0, H);
    waterFill.addColorStop(0, "#1c4f49");
    waterFill.addColorStop(0.28, "#0e2d2a");
    waterFill.addColorStop(1, wide ? "#040d0b" : "#07110d");
    c.fillStyle = waterFill;
    c.fillRect(0, horizon, W, H - horizon);

    // The far bank, upside down in the water.
    c.save();
    c.beginPath();
    c.rect(0, horizon, W, H - horizon);
    c.clip();
    c.globalAlpha = 0.55;
    c.fillStyle = "#06150f";
    c.beginPath();
    ridges[0].crowns.forEach(function (crown) {
      var y = horizon + (horizon - crown[1]) * 0.62;
      c.moveTo(crown[0] + crown[2], y);
      c.ellipse(crown[0], y, crown[2], crown[3] * 0.62, 0, 0, TAU);
    });
    c.rect(0, horizon, W, 10 * u);
    c.fill();
    c.restore();

    // Moonlight on the water: a soft glow near the far bank. The front canvas adds the moving glints.
    c.save();
    c.translate(moon.x, horizon);
    c.scale(1, 3.2);
    var sheen = c.createRadialGradient(0, 0, 0, 0, 0, 58 * u);
    sheen.addColorStop(0, "rgba(222,238,200,0.16)");
    sheen.addColorStop(1, "rgba(222,238,200,0)");
    c.fillStyle = sheen;
    c.fillRect(-58 * u, 0, 116 * u, 58 * u);
    c.restore();

    // Mist lying on the water.
    mists.forEach(function (band) {
      c.save();
      c.translate(band[0], band[1]);
      c.scale(band[2], 1);
      var fog = c.createRadialGradient(0, 0, 0, 0, 0, band[3]);
      fog.addColorStop(0, "rgba(168,214,186," + band[4] + ")");
      fog.addColorStop(1, "rgba(168,214,186,0)");
      c.fillStyle = fog;
      c.fillRect(-band[3], -band[3], band[3] * 2, band[3] * 2);
      c.restore();
    });

    // The near bank and the tree that leans out from it.
    c.fillStyle = "#040a07";
    c.beginPath();
    if (wide) {
      c.moveTo(0, horizon - 6 * u);
      c.quadraticCurveTo(W * 0.07, horizon + 2 * u, W * 0.105, horizon + H * 0.06);
      c.quadraticCurveTo(W * 0.14, horizon + H * 0.2, W * 0.1, H);
      c.lineTo(0, H);
    } else {
      c.moveTo(0, horizon - 3 * u);
      c.quadraticCurveTo(W * 0.12, horizon + 2 * u, W * 0.2, horizon + H * 0.12);
      c.quadraticCurveTo(W * 0.26, horizon + H * 0.3, W * 0.2, H);
      c.lineTo(0, H);
    }
    c.fill();

    c.strokeStyle = "#040a07";
    c.lineCap = "round";
    tree.limbs.forEach(function (limb) {
      c.lineWidth = limb[6];
      c.beginPath();
      c.moveTo(limb[0], limb[1]);
      c.quadraticCurveTo(limb[2], limb[3], limb[4], limb[5]);
      c.stroke();
    });
    [false, true].forEach(function (lit) {
      c.fillStyle = lit ? "#0d241b" : "#050d09";
      c.beginPath();
      tree.leaves.forEach(function (leaf) {
        if (leaf[5] !== lit) return;
        c.moveTo(leaf[0] + leaf[2], leaf[1]);
        c.ellipse(leaf[0], leaf[1], leaf[2], leaf[3], leaf[4], 0, TAU);
      });
      c.fill();
    });
  }

  /* Capy. Paint in the sprite's 120-unit coordinates so the river reflects the
     same expression, frames and highlights as the visible part of the head. */
  function oval(c, x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  }

  function arc(c, x1, y1, cx, cy, x2, y2, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x1, y1);
    c.quadraticCurveTo(cx, cy, x2, y2);
    c.stroke();
  }

  var coat = new Path2D("M14 76 Q13 56 18 42 Q24 22 48 20 L44 16 Q52 15 58 18 L56 13 Q64 14 69 20 Q94 21 102 40 Q107 52 106 76 Q105 109 80 110 H40 Q15 109 14 76Z");
  var muzzle = new Path2D("M28 95 Q28 68 43 60 Q51 56 60 56 Q76 56 84 67 Q93 81 92 98 Q87 113 60 113 Q31 112 28 95Z");
  var nose = new Path2D("M39 73 Q38 65 44 64 Q60 61 76 64 Q82 65 81 73 Q80 79 72 80 Q60 82 48 80 Q40 79 39 73Z");
  var lens = new Path2D("M-19 -8 Q-19 -11 -15 -11 Q0 -13 15 -10 Q19 -9 18 -5 L16 4 Q15 12 5 12 H-7 Q-16 12 -17 4Z");

  function ear(c, x, turn) {
    c.save();
    c.translate(x, 35);
    c.rotate(turn);
    oval(c, 0, -10, 8.2, 10, "#d3a365");
    oval(c, 0, -9, 8, 9.7, "#8f572e");
    oval(c, 0, -8, 5.1, 6.6, "#4b3024");
    arc(c, -4, -9, -2, -12, 1, -11, "#6f452b", 1.8);
    c.restore();
  }

  function spectacles(c, side, pose) {
    c.save();
    c.translate(60 + 23 * side, 49);
    c.scale(-side, 1);
    // The upper rim shades the eyes. The lower half picks up light from the water.
    var tint = c.createLinearGradient(0, -11, 0, 12);
    tint.addColorStop(0, "#66523d");
    tint.addColorStop(0.4, "#b08854");
    tint.addColorStop(1, "#c9bd86");
    c.fillStyle = tint;
    c.fill(lens);
    var x = -side * (pose.look.x + pose.glance);
    var y = pose.look.y;
    if (pose.asleep || pose.lid > 0.8) {
      arc(c, -5, 1, 0, 3.8, 5, 1, "#261d15", 2.3);
    } else {
      oval(c, x, y + 1, 3.9, 3.7 * (1 - pose.lid), "#1e1913");
      arc(c, x - 5, y - 1 + pose.lid * 3, x, y - 2 + pose.lid * 3, x + 4, y - 1 + pose.lid * 3, "#261d15", 1.7);
    }

    c.save();
    c.clip(lens);
    arc(c, -20, 6, -10, 9, 20, 6, "rgba(255,232,164,.22)", 1.3);
    c.globalAlpha = pose.glint;
    c.drawImage(glow, -17 + pose.light, -10, 11, 11);
    c.drawImage(glow, -11 + pose.light, -6, 5, 5);
    c.restore();
    c.strokeStyle = "#192926";
    c.lineWidth = 3.5;
    c.stroke(lens);
    arc(c, -20, -10, -6, -13, 15, -10, "#192926", 4.4);
    arc(c, -14, -13, -3, -14, 11, -12, "#c9ac71", 0.9);
    oval(c, -17, -8, 1, 1, "#eed799");
    c.restore();
  }

  function drawCapy(c, pose) {
    c.save();
    c.lineCap = "round";
    c.lineJoin = "round";
    c.translate(60, 85);
    c.rotate(pose.turn);
    c.translate(-60, -85);
    ear(c, 27, -0.32 + pose.ears.left);
    ear(c, 93, 0.32 + pose.ears.right);
    var fur = c.createRadialGradient(78, 20, 2, 62, 55, 61);
    fur.addColorStop(0, "#e6b779");
    fur.addColorStop(0.48, "#c38a4f");
    fur.addColorStop(1, "#884d2a");
    c.fillStyle = fur;
    c.fill(coat);
    arc(c, 70, 20.6, 90, 21, 99, 36, "#f1cc8a", 1.4);
    arc(c, 26, 32, 32, 29 - pose.raise, 39, 30 - pose.raise, "#704324", 2);
    arc(c, 80, 30, 88, 29, 94, 32, "#704324", 2);

    c.save();
    c.translate((pose.look.x + pose.glance) * 0.4, pose.look.y * 0.6);
    var snout = c.createLinearGradient(60, 57, 60, 104);
    snout.addColorStop(0, "#966038");
    snout.addColorStop(0.58, "#ac7344");
    snout.addColorStop(1, "#794829");
    c.fillStyle = snout;
    c.fill(muzzle);
    c.fillStyle = "#41291f";
    c.fill(nose);
    arc(c, 45, 65.5, 59, 63, 75, 65.5, "#82563b", 1.3);
    oval(c, 49, 72, 3.3, 2.5, "#211913");
    oval(c, 71, 72, 3.3, 2.5, "#211913");
    if (pose.talk > 0.05) oval(c, 61, 89, 7, 3.8 * pose.talk, "#301f17");
    arc(c, 51, 88, 62, 91 - pose.talk * 6, 71, 86, "#301f17", 2.4);
    c.restore();

    arc(c, 53, 43, 60, 39, 67, 43, "#192926", 3.8);
    spectacles(c, -1, pose);
    spectacles(c, 1, pose);
    c.restore();
  }


  var capySprite = document.createElement("canvas");
  var capyContext = capySprite.getContext("2d");

  function pose(t) {
    var asleep = mood === "asleep";
    var lid = 0;
    if (!reduced.matches && !asleep) {
      if (t >= blinkAt) {
        blinkFor = 0.24;
        blinkAt = t + 3.6 + ((t * 7.3) % 3.2);
      }
      if (blinkFor > 0) lid = Math.sin((1 - blinkFor / 0.24) * Math.PI);
    }
    function flick(since) {
      var age = t - since;
      if (since < 0 || age > 0.75) return 0;
      return Math.sin(age * 17) * 0.24 * (1 - age / 0.75);
    }
    if (!reduced.matches && !asleep) {
      if (t >= twitch.nextLeft) { twitch.left = t; twitch.nextLeft = t + 11 + ((t * 3.1) % 6); }
      if (t >= twitch.nextRight) { twitch.right = t; twitch.nextRight = t + 8 + ((t * 5.7) % 5); }
    }
    var speaking = mood === "speaking" && !reduced.matches;
    var talk = speaking ? Math.pow(Math.sin(t * 8), 2) : 0;
    var thinking = mood === "thinking";
    return {
      asleep: asleep,
      lid: lid,
      look: thinking ? { x: -1, y: -1.7 } : { x: 0, y: 0 }, // up at the tree
      talk: talk,
      turn: turn,
      // The eyes glance towards the question, then return to the visitor.
      glance: reduced.matches || thinking || asleep ? 0 : 1.9 * Math.pow(Math.max(0, Math.sin(t * 0.85)), 4),
      raise: thinking ? 4 : 0,
      light: reduced.matches ? 0 : Math.sin(t * 1.3) * 1.8,
      glint: reduced.matches ? 0.85 : 0.6 + 0.38 * Math.sin(t * (thinking ? SYNC_PACE : 2.8)),
      ears: { left: flick(twitch.left), right: -flick(twitch.right) },
    };
  }

  /* The front canvas ----------------------------------------------------------------------------------- */

  function step(dt) {
    var target = MOODS[mood] || MOODS.idle;
    var ease = reduced.matches ? 1 : 1 - Math.exp(-dt / 0.6);
    sync += (target.sync - sync) * ease;
    gain += (target.gain - gain) * ease;
    tempo += (target.tempo - tempo) * ease;
    if (blinkFor > 0) blinkFor = Math.max(0, blinkFor - dt);
    // Ease into a curious tilt while thinking, and nod gently when speaking.
    var tilt = mood === "thinking" ? -0.115 : 0;
    if (!reduced.matches) {
      tilt += Math.sin(clock * 1.1) * 0.023;
      if (mood === "speaking") tilt += Math.sin(clock * 4.5) * 0.028;
    }
    turn += (tilt - turn) * (reduced.matches ? 1 : 1 - Math.exp(-dt * 6));

    var count = flies.length;
    if (!count) return;
    var sumX = 0;
    var sumY = 0;
    var i;
    for (i = 0; i < count; i++) {
      sumX += Math.cos(flies[i].phase);
      sumY += Math.sin(flies[i].phase);
    }
    // How far the crowd already agrees (0..1), and the phase it agrees on.
    var order = Math.sqrt(sumX * sumX + sumY * sumY) / count;
    var crowd = Math.atan2(sumY, sumX);
    var pull = 6.5 * sync * Math.max(order, 0.32);
    for (i = 0; i < count; i++) {
      var fly = flies[i];
      var pace = lerp(fly.own * tempo, SYNC_PACE * (1 + fly.lean), sync);
      fly.phase = (fly.phase + dt * (pace + pull * Math.sin(crowd - fly.phase))) % TAU;
      fly.x = fly.x0 + Math.sin(clock * fly.paceX + fly.offsetX) * fly.rangeX + Math.sin(clock * fly.paceX * 2.7 + fly.offsetY) * fly.rangeX * 0.3;
      fly.y = fly.y0 + Math.sin(clock * fly.paceY + fly.offsetY) * fly.rangeY + Math.cos(clock * fly.paceY * 2.3 + fly.offsetX) * fly.rangeY * 0.3;
    }
  }

  function brightness(fly) {
    if (reduced.matches) return sync > 0.3 ? 0.9 : 0.2 + 0.8 * Math.pow(Math.max(0, Math.cos(fly.phase)), 2);
    // Alone, a firefly gives a short flash and is dark for the rest of its cycle. In step, the light swells
    // and fades over the whole cycle, so the tree breathes about once a second instead of blinking.
    var wave = Math.cos(fly.phase);
    var flash = Math.pow(Math.max(0, wave), 5);
    var swell = Math.pow(0.5 + 0.5 * wave, 1.7);
    return lerp(flash, swell, Math.min(1, sync * 1.6));
  }

  function paintFront() {
    var c = F;
    var t = clock;
    var i;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";

    // Glints on the water.
    c.lineCap = "round";
    c.strokeStyle = "#bfe8d6";
    for (i = 0; i < dashes.length; i++) {
      var dash = dashes[i];
      var beat = Math.sin(t * dash.pace + dash.phase);
      if (beat <= 0) continue;
      c.lineWidth = Math.max(1, (0.9 + dash.near * 1.3) * u);
      c.globalAlpha = (0.05 + beat * beat * (0.14 + dash.near * 0.12)) * dash.calm;
      var dx = dash.x + Math.sin(t * 0.35 + dash.phase) * dash.drift;
      c.beginPath();
      c.moveTo(dx - dash.length / 2, dash.y);
      c.lineTo(dx + dash.length / 2, dash.y);
      c.stroke();
    }
    // The moon's path on the water.
    c.strokeStyle = "#eef5d8";
    var reach = (H - horizon) * 0.78;
    var rows = wide ? 22 : 10;
    for (i = 0; i < rows; i++) {
      var k = (i + 0.5) / rows;
      var halfWidth = (5 + k * 34) * u * (0.55 + 0.45 * Math.sin(t * 1.25 + i * 1.9));
      c.globalAlpha = 0.3 * (1 - k) * (0.6 + 0.4 * Math.sin(t * 0.8 + i));
      c.lineWidth = Math.max(1, (1 + k * 1.4) * u);
      var mx = moon.x + Math.sin(t * 0.7 + i * 2.3) * (2 + k * 7) * u;
      c.beginPath();
      c.moveTo(mx - halfWidth, horizon + 3 * u + k * reach);
      c.lineTo(mx + halfWidth, horizon + 3 * u + k * reach);
      c.stroke();
    }
    c.globalAlpha = 1;

    // Fireflies' light on the water, under each one.
    c.globalCompositeOperation = "lighter";
    var lights = [];
    for (i = 0; i < flies.length; i++) {
      var fly = flies[i];
      var b = brightness(fly);
      lights.push(b);
      if (fly.y >= horizon || fly.x < shore) continue;
      var ry = horizon + (horizon - fly.y) * 0.55 + 3 * u;
      if (ry > H) continue;
      var alpha = Math.min(1, (0.05 + b * 0.95) * gain * fly.strength) * 0.3;
      if (alpha < 0.012) continue;
      var size = fly.size * (0.8 + b * 0.5);
      c.globalAlpha = alpha;
      c.drawImage(glow, fly.x - size * 0.8 + Math.sin(t * 1.7 + i) * 1.5 * u, ry - size * 1.9, size * 1.6, size * 3.8);
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;

    // Keep the fireflies behind Capy so they never obscure the eyes.
    c.globalCompositeOperation = "lighter";
    for (i = 0; i < flies.length; i++) {
      var one = flies[i];
      var light = lights[i];
      var ember = lerp(0.1, 0.24, sync); // in step, they stay faintly lit between breaths
      var a = Math.min(1, (ember + light * (1 - ember)) * gain * one.strength);
      if (a < 0.015) continue;
      var r = one.size * (0.62 + light * 0.75);
      c.globalAlpha = a;
      c.drawImage(glow, one.x - r, one.y - r, r * 2, r * 2);
      if (light > 0.25) {
        // The air around a bright one catches some of its light.
        c.globalAlpha = a * 0.22 * light;
        c.drawImage(glow, one.x - r * 3.4, one.y - r * 3.4, r * 6.8, r * 6.8);
      }
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    paintCapy(c, t);
  }

  function paintCapy(c, t) {
    var s = capy.s;
    var k = s / 120;
    var asleep = mood === "asleep";
    var bob = 0;
    if (!reduced.matches) {
      bob = Math.sin(t * (asleep ? 1.1 : 1.75)) * s * 0.019;
      // A small nod acknowledges even a reply that arrives all at once.
      var age = (t - replyAt) / 0.65;
      if (age < 1) bob += Math.sin(age * Math.PI) * s * 0.016;
    }
    var px = Math.ceil(s * dpr);
    if (capySprite.width !== px) capySprite.width = capySprite.height = px;
    capyContext.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
    capyContext.clearRect(0, 0, 120, 120);
    drawCapy(capyContext, pose(t));

    var left = capy.x - s / 2;
    var top = capy.y - WATERLINE * k + bob;
    var water = capy.y;
    var cut = water - top; // how much of the drawing is above the water

    // Rings spreading from where Capy sits. Drawn first, so the head hides their far side.
    c.strokeStyle = "#d5ecd0";
    c.lineCap = "round";
    c.lineWidth = Math.max(0.8, 1.1 * u);
    for (var ring = 0; ring < 3; ring++) {
      var age = reduced.matches ? (ring + 0.6) / 3 : (t * (asleep ? 0.09 : 0.15) + ring / 3) % 1;
      var rx = s * (0.47 + age * 0.62);
      c.globalAlpha = 0.26 * (1 - age) * Math.min(1, age * 6);
      c.beginPath();
      c.ellipse(capy.x, water + s * 0.012, rx, rx * 0.17, 0, 0, TAU);
      c.stroke();
    }

    // Capy upside down in the water: thin strips, each pushed sideways by the ripple.
    var depth = s * 0.44;
    var strip = Math.ceil(Math.max(1.5, 2 * u) * dpr) / dpr;
    var taken = (strip / 0.58) * dpr;
    for (var y = 0; y < depth; y += strip) {
      var from = (cut - y / 0.58) * dpr - taken; // the rows of the drawing that this strip mirrors
      if (from < 0) break;
      var fade = 1 - y / depth;
      c.globalAlpha = 0.3 * fade * fade;
      var push = reduced.matches ? 0 : Math.sin((y * 0.33) / u + t * 1.9) * (0.8 + y * 0.05) * u;
      c.drawImage(capySprite, 0, from, px, taken, left + push, Math.round(water * dpr) / dpr + y, s, strip);
    }

    // Above the water as drawn; below it, seen through the water.
    c.globalAlpha = 1;
    c.drawImage(capySprite, 0, 0, px, cut * dpr, left, top, s, cut);
    c.globalAlpha = 0.3;
    c.drawImage(capySprite, 0, cut * dpr, px, px - cut * dpr, left, water, s, s - cut);

    // Where the water meets the fur.
    c.globalAlpha = 0.36;
    c.lineWidth = Math.max(1, 1.3 * u);
    c.beginPath();
    var half = s * 0.385;
    for (var x = -half; x <= half; x += 3) {
      var wave = reduced.matches ? 0 : Math.sin((x * 0.11) / u + t * 2.1) * 0.9 * u;
      if (x === -half) c.moveTo(capy.x + x, water + wave);
      else c.lineTo(capy.x + x, water + wave);
    }
    c.stroke();
    c.globalAlpha = 1;
  }

  /* The loop ------------------------------------------------------------------------------------------- */

  function frame(now) {
    raf = 0;
    if (document.hidden) return;
    var dt = Math.min(0.1, (now - last) / 1000 || 0);
    if (dt >= 0.03) {
      last = now;
      measure();
      if (host.getBoundingClientRect().bottom > 0) {
        clock += dt;
        step(dt);
        paintFront();
      }
    }
    raf = window.requestAnimationFrame(frame);
  }

  function still() {
    // Reduced motion: one picture per mood, no loop.
    measure();
    step(1);
    paintFront();
  }

  function start() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    if (reduced.matches) {
      still();
      return;
    }
    last = window.performance.now();
    raf = window.requestAnimationFrame(frame);
  }

  function resized() {
    if (measure() && (reduced.matches || !raf)) still();
  }

  if (window.ResizeObserver) new window.ResizeObserver(resized).observe(host);
  window.addEventListener("resize", resized);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
  if (reduced.addEventListener) reduced.addEventListener("change", start);

  window.AskScene = {
    mood: function (name) {
      if (!MOODS[name] || name === mood) return;
      if (name === "speaking" && !reduced.matches) replyAt = clock;
      mood = name;
      if (reduced.matches) still();
    },
    // For checks: the mood, and how far the fireflies agree (0 = each on its own, 1 = one flash).
    state: function () {
      var x = 0;
      var y = 0;
      flies.forEach(function (fly) {
        x += Math.cos(fly.phase);
        y += Math.sin(fly.phase);
      });
      return { mood: mood, together: flies.length ? Math.sqrt(x * x + y * y) / flies.length : 0, fireflies: flies.length };
    },
  };

  measure();
  start();
})();
