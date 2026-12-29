/* A small, textured swimming rig. The back, head, muzzle, ears and jaw share
   one surface so they can turn without opening seams through the fur. */
window.swimmer = function (portrait, front) {
  "use strict";
  const size = 621;
  function layer() {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    return c;
  }
  const bank = layer(), body = layer(), fur = layer();
  const bg = bank.getContext("2d",{willReadFrequently:true}), paint = fur.getContext("2d",{willReadFrequently:true});
  const gl = body.getContext("webgl", {antialias:false, alpha:true, depth:false});
  const clamp = a => Math.max(0,Math.min(1,a));
  const smooth = a => { a = clamp(a); return a*a*(3-2*a); };
  const {sin,cos,sqrt} = Math;

  // Keep the amber guard hairs and thin whiskers, including their partial
  // coverage. All three textures are made once, from the same local artwork.
  function textures() {
    const silhouette = new Path2D(
      "M-30 422 Q74 392 111 320 Q155 241 187 214 Q150 186 180 151 " +
      "Q205 119 234 170 L327 177 Q338 128 350 177 Q457 201 475 242 " +
      "Q496 333 439 365 L387 392 L432 492 L-30 492Z");
    const fringe = new Path2D(
      "M-10 381 Q58 354 83 254 L123 217 L118 175 L145 174 L149 126 " +
      "L201 115 L299 144 L331 124 L363 139 L380 158 L449 176 L495 220 " +
      "L497 243 L563 290 L558 397 L478 432 L425 421 L457 491 L-10 492Z");
    bg.fillStyle = "#fff";
    bg.fill(silhouette);
    const opaque = bg.getImageData(0,0,size,size).data;
    bg.clearRect(0,0,size,size);
    bg.fill(fringe);
    const fuzzy = bg.getImageData(0,0,size,size).data;
    paint.drawImage(portrait,0,0);
    const map = paint.getImageData(0,0,size,size), rgba = map.data;
    for (let i=0;i<rgba.length;i+=4) {
      if (opaque[i+3]===255) continue;
      if (!fuzzy[i+3]) { rgba[i+3]=0; continue; }
      // Exclude the stationary halo of the firefly in front of the nose.
      const glow = Math.max(0,64-Math.hypot((i/4)%size-512,Math.floor(i/4/size)-222));
      const warmth = rgba[i] - rgba[i+2] - glow;
      const hair = Math.max(smooth((warmth-6)/48),smooth((rgba[i]-glow-50)/120));
      rgba[i+3] = Math.max(opaque[i+3], fuzzy[i+3]*hair);
    }
    paint.putImageData(map,0,0);

    // Build a still backdrop by extending nearby forest and river colours
    // into the occluded region, coarse to fine. Ignore gold spill at edges.
    const forest = layer(), plate = forest.getContext("2d");
    plate.drawImage(portrait,0,0);
    const pixels = plate.getImageData(0,0,size,size);
    for (let i=0;i<rgba.length;i+=4) {
      if (rgba[i+3] || (fuzzy[i+3] && rgba[i]>rgba[i+2])) pixels.data[i+3]=0;
    }
    plate.putImageData(pixels,0,0);
    // Feather the transition into the distant bokeh around the silhouette.
    plate.globalCompositeOperation = "destination-out";
    plate.filter = "blur(10px)";
    plate.drawImage(fur,0,0);
    plate.drawImage(fur,0,0);
    const levels = [forest];
    for (let n=311; n>3; n=Math.ceil(n/2)) {
      const smaller = document.createElement("canvas");
      smaller.width = smaller.height = n;
      const c = smaller.getContext("2d");
      c.drawImage(levels[0],0,0,n,n);
      levels.unshift(smaller);
    }
    bg.fillStyle = "#031517";
    bg.fillRect(0,0,size,size);
    for (const level of levels) bg.drawImage(level,0,0,size,size);
    // Smooth any residual outline left by the rim light.
    plate.globalCompositeOperation = "source-over";
    plate.filter = "blur(5px)";
    plate.drawImage(bank,0,0);
    plate.globalCompositeOperation = "destination-in";
    plate.filter = "blur(11px)";
    plate.fillStyle = "#fff";
    plate.fill(fringe);
    bg.drawImage(forest,0,0);
  }
  textures();

  // Each vertex stores rest coordinates, depth on a set of intersecting
  // ellipsoids, and joint weights. The muzzle sits closer than the far ear.
  function vertex(x,y) {
    const shell = (cx,cy,rx,ry) => sqrt(Math.max(0,1-((x-cx)/rx)**2-((y-cy)/ry)**2));
    const ear = smooth((224-y)/52)*smooth((251-x)/39);
    const far = smooth((201-y)/56)*smooth((x-295)/33);
    const head = smooth((352 + .42*(x-173)-y)/102);
    const muzzle = smooth((x-336)/100)*smooth((401-y)/70);
    const jaw = smooth((x-347)/65)*smooth((y-352+.2*(x-380))/13);
    const depth = Math.max(115*shell(292,299,215,193),126*shell(404,289,139,142),
                           115*shell(207,487,253,189));
    return {x,y,ear,far,head,muzzle,jaw,z:depth+47*muzzle+33*ear-45*far};
  }

  let position, zoom, yaw, tilt, near, far;
  function pose(p) {
    position = p;
    zoom = 1+p.breath*.016;
    yaw = [cos(p.turn),sin(p.turn)];
    tilt = [cos(p.nod),sin(p.nod)];
    near = [cos(p.flick),sin(p.flick)];
    far = [cos(-p.flick*.65),sin(-p.flick*.65)];
  }

  function project(v, out, i) {
    const {x,y,head,ear,muzzle,jaw,z} = v, p = position;
    // Shoulder roll during each stroke. Keep the left edge behind the frame.
    const roll = (482-y)*p.roll;
    const bx = (x-220)*(zoom-1) + p.x + roll;
    const by = p.y - p.breath*3 + (x-235)*p.roll;
    const ax = x - (ear ? 213 : 337), ay = y - (ear ? 197 : 173);
    const swivel = ear ? near : far;
    const w = ear + v.far;
    const dx = x-266 + w*((swivel[0]-1)*ax-swivel[1]*ay);
    const dy = y-298 + w*(swivel[1]*ax+(swivel[0]-1)*ay)
             + jaw*p.gape - muzzle*p.sniff;
    const rotated = dx*yaw[0] + (z-32)*yaw[1];
    const scale = 1600 / (1600 + dx*yaw[1] + (z-32)*(1-yaw[0]));
    const hx = 266 + (rotated*tilt[0] - dy*tilt[1])*scale + p.x + p.lean;
    const hy = 298 + (rotated*tilt[1] + dy*tilt[0])*scale + p.y - p.lift;
    out[i]   = x + clamp(x/68)*((1-head)*bx + head*(hx-x));
    const sink = smooth((y-382)/105);
    // Hide the end of the texture just below the moving waterline.
    out[i+1] = y + ((1-head)*by + head*(hy-y))*(1-.82*sink) + 24*sink;
  }
  function point(x,y) {
    const a = [];
    project(vertex(x,y),a,0);
    return a;
  }

  // Attach the eyelid to three points on the moving face.
  function align(ctx,x,y,span) {
    const a = point(x,y), b = point(x+span,y), d = point(x,y+span);
    ctx.translate(...a);
    ctx.transform((b[0]-a[0])/span,(b[1]-a[1])/span,
                  (d[0]-a[0])/span,(d[1]-a[1])/span,0,0);
    ctx.translate(-x,-y);
  }
  function rig() {
    const mesh = [], indices = [];
    const columns=104, rows=80;
    for (let r=0; r<=rows; r++) for (let c=0; c<=columns; c++) {
      const i = mesh.length;
      mesh.push(vertex(c*6,96+r*6));
      if (r && c) indices.push(i-columns-2,i-columns-1,i, i-columns-2,i,i-1);
    }
    const xy = new Float32Array(mesh.length*2);
    const program = gl.createProgram();
    function shader(kind,source) {
      const resource = gl.createShader(kind);
      gl.shaderSource(resource,source);
      gl.compileShader(resource);
      gl.attachShader(program,resource);
      gl.deleteShader(resource);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec2 pos, rest;
      varying vec2 uv;
      void main() {
        uv = rest / 621.0;
        gl_Position = vec4(pos * vec2(2.0,-2.0) / 621.0 + vec2(-1.0,1.0),0.,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying vec2 uv;
      uniform sampler2D coat;
      void main() {
        gl_FragColor = texture2D(coat,uv);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fur);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    for (const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    for (const name of ["rest","pos"]) {
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      const location = gl.getAttribLocation(program,name);
      gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0);
      gl.enableVertexAttribArray(location);
      if (name==="rest") gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.flatMap(v=>[v.x,v.y])),gl.STATIC_DRAW);
    }
    return () => {
      for (let i=0;i<mesh.length;i++) project(mesh[i],xy,i*2);
      gl.bufferData(gl.ARRAY_BUFFER,xy,gl.DYNAMIC_DRAW);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    };
  }
  // Without WebGL, project the same joints on a coarser triangular mesh.
  // Overlap edges by a fraction of a pixel to avoid anti-aliasing seams.
  function triangle(ctx,a,b,c) {
    const u = b.x-a.x, v = c.y-a.y;
    const dx = (b.s-a.s)/u, dy = (b.t-a.t)/u;
    const ex = (c.s-a.s)/v, ey = (c.t-a.t)/v;
    ctx.save();
    ctx.transform(dx,dy,ex,ey,a.s-dx*a.x-ex*a.y,a.t-dy*a.x-ey*a.y);
    const x = a.x-Math.sign(u), y = a.y-Math.sign(v);
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(b.x+Math.sign(u)*3,y);
    ctx.lineTo(x,c.y+Math.sign(v)*3);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(fur,0,0);
    ctx.restore();
  }
  const net = [];
  for (let y=96;y<=512;y+=32) for (let x=0;x<=576;x+=32) net.push(vertex(x,y));
  function canvasDraw(ctx) {
    const pos = [];
    net.forEach((a,i)=>{
      project(a,pos,0);
      a.s=pos[0]; a.t=pos[1];
      if (i<19 || i%19===0) return;
      triangle(ctx,a,net[i-1],net[i-19]);
      triangle(ctx,net[i-20],net[i-19],net[i-1]);
    });
  }
  let render = gl && rig();
  // Keep the full-size texture, but render fewer pixels in the chat avatar.
  function fit() {
    const pixels = front.clientWidth < 120 ? 144 : size;
    if (body.width===pixels) return;
    body.width=body.height=pixels;
    if (gl) gl.viewport(0,0,pixels,pixels);
    front.width=front.height=pixels;
    front.getContext("2d").scale(pixels/size,pixels/size);
  }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(front);
  body.addEventListener("webglcontextlost", e=>{ e.preventDefault(); render=null; });
  body.addEventListener("webglcontextrestored", ()=>{ render=rig(); });
  bank.hidden = body.hidden = true;
  front.before(bank,body);
  return {
    hide() { bank.hidden = body.hidden = true; },
    draw(ctx,p) {
      pose(p);
      bank.hidden = false;
      body.hidden = !render;
      if (render) render();
      else canvasDraw(ctx);
    },
    eye(ctx) { align(ctx,250,200,50); },
    point
  };
};
