// 08 Состав: red bubble net behind the first two screens, a spinning 3D can that moves from the hero
// to the centre of the second screen, grows, and lets two more cans out from behind it; fruit flies out of the can.
import * as THREE from 'three';
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce) root.classList.add('rm');
const MOB = () => innerWidth < 760;
const scrA = document.getElementById('scrA'), scrB = document.getElementById('scrB'), pinB = document.getElementById('pinB'), zone = document.querySelector('.zone');
const holder = document.getElementById('stage');
const VH = () => holder.clientHeight || innerHeight;
function sizes(){
  const w = innerWidth, h = VH(), m = MOB();
  root.style.setProperty('--dA', m ? Math.min(w/375, h/812) : Math.min(w/1440, h/1120));
  root.style.setProperty('--dB', m ? Math.min(w/375, h/812) : Math.min(w/1440, h/1290));
  root.style.setProperty('--dw', Math.min(1, w/1440));
}
sizes(); addEventListener('resize', sizes);
let zoneOn = true;
new IntersectionObserver(es => { zoneOn = es[0].isIntersecting; }).observe(zone);
const clamp01 = t => Math.max(0, Math.min(1, t));
const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
const backOut = x => { const c = 1.9; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };
// 0 while the hero fills the screen, 1 when the second screen does
const zp = () => { const a = scrA.getBoundingClientRect().top, b = scrB.getBoundingClientRect().top; return clamp01(-a/(b - a)); };

// inertial wheel scroll: the page eases toward the wheel target instead of jumping (mouse / trackpad only; touch keeps native momentum)
if (!reduce && matchMedia('(pointer: fine)').matches){
  let target = scrollY, cur = scrollY, running = false, tPrev = 0;
  const maxY = () => document.documentElement.scrollHeight - innerHeight;
  const clampY = y => Math.max(0, Math.min(maxY(), y));
  const step = now => {
    const dt = Math.min((now - (tPrev || now))/1000, .05) || 1/60; tPrev = now;
    cur += (target - cur)*(1 - Math.exp(-dt*7.5));
    if (Math.abs(target - cur) < .5){ cur = target; running = false; tPrev = 0; }
    scrollTo(0, cur);
    if (running) requestAnimationFrame(step);
  };
  const go = () => { if (!running){ cur = scrollY; running = true; requestAnimationFrame(step); } };
  addEventListener('wheel', e => {
    if (e.ctrlKey || document.body.classList.contains('menu-open')) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY*40 : e.deltaMode === 2 ? e.deltaY*innerHeight : e.deltaY;
    target = clampY((running ? target : scrollY) + d); go();
  }, { passive: false });
  // keys, scrollbar and anchor jumps stay native: drop the eased target when the page moves on its own
  addEventListener('scroll', () => { if (!running) target = cur = scrollY; }, { passive: true });
  window.__smoothTo = y => { target = clampY(y); go(); };
}

// settle between the two red screens: when scrolling stops half-way, finish the move to the nearer screen
// in the direction the page was going, like the paging on the home page
{ let tm = 0, lastY = scrollY, dir = 1;
  addEventListener('scroll', () => { if (scrollY !== lastY) dir = scrollY > lastY ? 1 : -1; lastY = scrollY;
    clearTimeout(tm); tm = setTimeout(() => {
    const p = zp(); if (p <= .02 || p >= .98) return;
    const to = (dir > 0 ? scrB : scrA).getBoundingClientRect().top + scrollY;
    if (window.__smoothTo) window.__smoothTo(to); else scrollTo({ top: to, behavior: reduce ? 'auto' : 'smooth' }); }, 200); }, { passive: true }); }

// ── live bubble net, red cells with white seams (same shader as the home page) ──
(() => {
  const canvas = document.getElementById('bg');
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return;
  const MAX = 40;
  const vs = `attribute vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
  const fs = `
  precision highp float;
  uniform vec2 uRes;
  uniform vec3 uSeeds[${MAX}];
  uniform int uCount;
  uniform float uK, uT, uColorT, uTime;
  uniform vec3 uCols[9];
  uniform float uScreens, uMerge;
  uniform vec3 uPaper;
  uniform vec3 uCa, uCb, uPa, uPb; uniform vec2 uOrigin; uniform float uFront, uBand;
  void main(){
    vec2 p = (gl_FragCoord.xy - 0.5*uRes) / uRes.y;
    p.y = -p.y;
    // 1) nearest seed in a power (weighted) Voronoi diagram: straight cell edges
    float best = 1e9; vec2 c = vec2(0.); float wc = 0.; float id = 0.;
    for (int i=0;i<${MAX};i++){ if(i>=uCount) break;
      vec2 q = p - uSeeds[i].xy; float pd = dot(q,q) - uSeeds[i].z;
      if (pd < best){ best = pd; c = uSeeds[i].xy; wc = uSeeds[i].z; id = float(i); } }
    // 2) exact distance to every edge of that cell, smooth-min'ed so corners round off
    float pc = dot(p-c,p-c) - wc;
    float s = 0.;
    for (int i=0;i<${MAX};i++){ if(i>=uCount) break;
      vec2 o = uSeeds[i].xy - c; float L = length(o);
      if (L < 1e-5) continue;
      vec2 q = p - uSeeds[i].xy;
      float e = ((dot(q,q) - uSeeds[i].z) - pc) / (2.0*L);   // distance to the bisector
      s += exp(-uK*e); }
    float edge = -log(s) / uK;          // distance to cell border, rounded at junctions
    // the net is always open: white seams, no merging
    float px = 1.0 / uRes.y;
    float paper = 1.0 - smoothstep(uT - px, uT + px, edge);
    // colour wave: the front grows from the can; a cell flips once the front reaches its centre
    float r = fract(sin(id*12.9898 + 4.1)*43758.5453);
    float dist = length(c - uOrigin) + (r - 0.5)*0.14;
    // wide band: each cell crossfades for ~0.3 s instead of flipping
    float k = smoothstep(dist - uBand, dist + uBand, uFront);
    k = k*k*k*(k*(k*6.0 - 15.0) + 10.0);
    vec3 col = pow(mix(pow(uCa, vec3(2.2)), pow(uCb, vec3(2.2)), k), vec3(1.0/2.2));   // blend in linear light, no muddy midtones
    // seam colour follows the same wave, per pixel, so the net changes colour together with the cells
    float dp = length(p - uOrigin);
    vec3 netCol = mix(uPa, uPb, smoothstep(dp - uBand, dp + uBand, uFront));
    gl_FragColor = vec4(mix(col, netCol, paper), 1.0);
  }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const RED = [249/255, 39/255, 39/255], WHITE = [1, 1, 1];
  gl.uniform3fv(U('uCa'), RED); gl.uniform3fv(U('uCb'), RED); gl.uniform3fv(U('uPa'), WHITE); gl.uniform3fv(U('uPb'), WHITE);
  gl.uniform2f(U('uOrigin'), 0, 0); gl.uniform1f(U('uFront'), -1); gl.uniform1f(U('uBand'), .32);
  gl.uniform1f(U('uK'), 52); gl.uniform1f(U('uT'), .0013);
  const uRes = U('uRes'), uSeeds = U('uSeeds'), uCount = U('uCount');
  let seeds = [], data = new Float32Array(MAX*3);
  function build(){
    const dpr = Math.min(devicePixelRatio || 1, 1.75), w = innerWidth, h = VH();
    canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    const asp = w/h, n = Math.round(16*Math.min(1, Math.max(.6, asp))), R = Math.random, m = .12;
    const W = asp + 2*m, H = 1 + 2*m, r0 = Math.sqrt(W*H/(n*Math.PI));
    seeds = [];
    for (let t = 0; seeds.length < n && t < 6000; t++){
      const rr = r0*(.65 + 1.1*R()*R()), x = (R()-.5)*W, y = (R()-.5)*H;
      if (seeds.some(o => Math.hypot(x-o.bx, y-o.by) < (rr + o.r)*.78)) continue;
      seeds.push({ bx:x, by:y, r:rr, w:rr*rr*.55, ax:rr*(.1+.12*R()), ay:rr*(.1+.12*R()), fx:.25+.35*R(), fy:.25+.35*R(), ph:R()*6.28, pw:R()*6.28, fw:.35+.4*R(), hover:0 });
    }
    gl.uniform1i(uCount, seeds.length);
  }
  build(); addEventListener('resize', build);
  let mx = 9, my = 9;
  addEventListener('pointermove', e => { const h = VH(); mx = (e.clientX - innerWidth/2)/h; my = (e.clientY - h/2)/h; });
  let last = performance.now(), time = 0, lastY = scrollY, energy = 0;
  (function frame(now){
    const dt = Math.min((now - last)/1000, .05); last = now;
    energy += (Math.min(1, Math.abs(scrollY - lastY)/40) - energy)*(1 - Math.exp(-dt*3)); lastY = scrollY;
    time += dt*(reduce ? .1 : .55 + energy*1.2);
    if (zoneOn){
      for (let i = 0; i < seeds.length; i++){ const s = seeds[i];
        const x = s.bx + s.ax*Math.sin(time*s.fx + s.ph), y = s.by + s.ay*Math.cos(time*s.fy + s.ph*1.3);
        s.hover += (Math.exp(-((x-mx)**2 + (y-my)**2)/.03) - s.hover)*(1 - Math.exp(-dt*5));
        data[i*3] = x; data[i*3+1] = y; data[i*3+2] = s.w*(1 + .18*Math.sin(time*s.fw + s.pw)) + .022*s.hover; }
      gl.uniform3fv(uSeeds, data); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
  })(last);
})();

// ── the can (same model and label as the home page) ──

const WRAP='assets/3d/can-label.webp';
const LOGO_U=0.643, COMP_U=0.209;            // label u of logo centre and composition panel centre
const TAU=Math.PI*2;
const faceU=u=>TAU*(LOGO_U-u);                // can spin that brings label point u to the front

const stage=document.getElementById('stage');
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<760?3:1.75));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.outputColorSpace=THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(30,1,.1,100);camera.position.set(0,0,17);

// soft studio reflections: broad vertical light/dark bands (satin aluminium)
function studio(){const W=2048,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  g.fillStyle='#8e9298';g.fillRect(0,0,W,H);g.filter='blur(38px)';
  const band=(cx,w,col)=>{g.fillStyle=col;g.fillRect(cx-w/2,-100,w,H+200);};
  band(1536,700,'#a9adb3');band(1330,150,'#f4f5f7');band(1720,110,'#e9ebee');
  band(1450,90,'#6e7278');band(1640,70,'#7b7f85');band(1060,220,'#5e6268');band(2020,240,'#5e6268');band(512,700,'#cfd2d6');
  g.filter='none';const top=g.createLinearGradient(0,0,0,H);top.addColorStop(0,'rgba(255,255,255,.55)');top.addColorStop(.35,'rgba(255,255,255,0)');top.addColorStop(.75,'rgba(0,0,0,0)');top.addColorStop(1,'rgba(0,0,0,.35)');
  g.fillStyle=top;g.fillRect(0,0,W,H);
  const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;return t;}
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(studio()).texture;
const key=new THREE.DirectionalLight(0xffffff,1.8);key.position.set(3,6,8);scene.add(key);
scene.add(new THREE.HemisphereLight(0xffffff,0x8a8f95,.5));

function brushed(base,spread){const c=document.createElement('canvas');c.width=8;c.height=2048;const g=c.getContext('2d');
  for(let y=0;y<2048;y++){const v=base+(Math.random()-.5)*spread+(Math.random()<.015?(Math.random()-.5)*spread*1.5:0)|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y,8,1);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,8);return t;}
const alu=new THREE.MeshPhysicalMaterial({color:0xeef0f3,metalness:1,roughness:.34,roughnessMap:brushed(150,28),bumpMap:brushed(128,60),bumpScale:.25,clearcoat:.15,clearcoatRoughness:.3});
const lidMat=new THREE.MeshPhysicalMaterial({color:0xf1f3f6,metalness:1,roughness:.17,clearcoat:.3,clearcoatRoughness:.1});
const tabMat=new THREE.MeshPhysicalMaterial({color:0xf4f6f8,metalness:1,roughness:.14,clearcoat:.5,clearcoatRoughness:.08});
const lineMat=new THREE.MeshPhysicalMaterial({color:0x9aa0a7,metalness:1,roughness:.35});

// shared can geometry
const lathe=pts=>new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),128);
const G={};
G.body=lathe([[0,-2.4],[.45,-2.44],[.74,-2.52],[.84,-2.56],[.92,-2.54],[.975,-2.48],[1,-2.4],[1,2.08],[.995,2.15],[.98,2.22],[.955,2.29],[.925,2.35],[.905,2.39],[.9,2.415],[.912,2.43],[.926,2.45],[.934,2.48],[.934,2.52],[.928,2.55],[.912,2.568],[.893,2.568],[.879,2.55],[.874,2.53]]);
G.lid=lathe([[.874,2.53],[.866,2.47],[.858,2.42],[.85,2.395],[.836,2.388],[.822,2.4],[.812,2.43],[.795,2.452],[.76,2.458],[.62,2.463],[.4,2.466],[.2,2.47],[0,2.472]]);
const LY=2.47;
const ring=(pts,r)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x,z])=>new THREE.Vector3(x,LY+.002,z)),true,'centripetal'),120,r,6,true);
G.score=ring([[0,.1],[.2,.16],[.33,.32],[.33,.5],[.2,.62],[0,.66],[-.2,.62],[-.33,.5],[-.33,.32],[-.2,.16]],.006);
G.panel=ring([[0,-.6],[.18,-.45],[.34,-.11],[.45,.22],[.45,.45],[.32,.61],[0,.67],[-.32,.61],[-.45,.45],[-.45,.22],[-.34,-.11],[-.18,-.45]],.011);
function roundedPoly(v,r){const s=new THREE.Shape(),n=v.length;
  const pt=(i,k)=>{const a=v[i],b=v[(i+k+n)%n],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),q=Math.min(r[i],L/2)/L;return[a[0]+dx*q,a[1]+dy*q];};
  for(let i=0;i<n;i++){const p0=pt(i,-1),p1=pt(i,1);i?s.lineTo(...p0):s.moveTo(...p0);s.quadraticCurveTo(v[i][0],v[i][1],...p1);}return s;}
const tabShape=roundedPoly([[-.12,.52],[.12,.52],[.19,.08],[.17,-.12],[.07,-.24],[-.07,-.24],[-.17,-.12],[-.19,.08]],[.11,.11,.08,.06,.05,.05,.06,.08]);
const fh=new THREE.Path();fh.absellipse(0,.31,.098,.07,0,TAU,true);tabShape.holes.push(fh);
G.tab=new THREE.ExtrudeGeometry(tabShape,{depth:.014,bevelEnabled:true,bevelSize:.022,bevelThickness:.016,bevelSegments:3,curveSegments:32});
G.rivet=new THREE.CylinderGeometry(.06,.06,.03,24);
const ASPECT=2102/1500,LH=TAU/ASPECT;
G.label=new THREE.CylinderGeometry(1.004,1.004,LH,160,1,true);
const loader=new THREE.TextureLoader();
const labelTex=loader.load(WRAP);labelTex.colorSpace=THREE.SRGBColorSpace;labelTex.anisotropy=renderer.capabilities.getMaxAnisotropy();
const labelMat=new THREE.MeshPhysicalMaterial({map:labelTex,transparent:true,alphaTest:.02,metalness:.55,roughness:.3,clearcoat:.9,clearcoatRoughness:.1,polygonOffset:true,polygonOffsetFactor:-2});

function makeCan(){const g=new THREE.Group();
  g.add(new THREE.Mesh(G.body,alu),new THREE.Mesh(G.lid,lidMat),new THREE.Mesh(G.score,lineMat),new THREE.Mesh(G.panel,lidMat));
  const t=new THREE.Mesh(G.tab,tabMat);t.rotation.x=-Math.PI/2;t.position.y=LY+.016;g.add(t);
  const r=new THREE.Mesh(G.rivet,tabMat);r.position.y=LY+.03;g.add(r);
  const l=new THREE.Mesh(G.label,labelMat);l.rotation.y=-LOGO_U*TAU;l.position.y=-.16;g.add(l);
  return g;}
const rigs = [0,1,2].map(() => { const r = new THREE.Group(); r.rotation.order = 'ZXY'; const c = makeCan(); r.add(c); r.userData.can = c; scene.add(r); return r; });
window.__sostav = { rigs };   // test / export hook
let CANH = 5.1; { const b = new THREE.Box3().setFromObject(rigs[0]); CANH = b.max.y - b.min.y; }
const anc = id => document.getElementById(id);
const DIST = 17, ZB = 1.4;                                   // side cans sit 1.4 units behind the centre one
function layout(){ const w = innerWidth, h = VH(); renderer.setSize(w, h); camera.aspect = w/h; camera.updateProjectionMatrix(); }
layout(); addEventListener('resize', layout);
// screen position of an anchor when its screen is aligned with the viewport → world pose
function pose(el, scr){
  const r = el.getBoundingClientRect(), s = scr.getBoundingClientRect(), h = VH(), k = 2*DIST*Math.tan(15*Math.PI/180)/h;
  const cx = r.left + r.width/2, cy = r.top + r.height/2 - s.top;
  return { x:(cx - innerWidth/2)*k, y:-(cy - h/2)*k, s:r.height*k/CANH, rz:(+el.dataset.rz || 0)*Math.PI/180 };
}
const lerp = (a, b, t) => a + (b - a)*t;
const mix = (a, b, t) => ({ x:lerp(a.x,b.x,t), y:lerp(a.y,b.y,t), s:lerp(a.s,b.s,t), rz:lerp(a.rz,b.rz,t) });
const put = (rig, p, z) => { const f = (DIST + z)/DIST; rig.position.set(p.x*f, p.y*f, -z); rig.scale.setScalar(p.s*f); rig.rotation.z = p.rz; rig.rotation.x = .16; };

// second screen arrival: the side cans slide out, then the fruit shoots out from behind the centre can (12 fps steps)
const fruits = [...document.querySelectorAll('.fr .piece')];
let on = false, eT = 0, playT = -1;
const STEP = 1000/12, T_FRUIT = 520, D_FRUIT = 560;
let from = null, lastStep = -1;
function fruitsHide(){ fruits.forEach(p => { p.style.opacity = 0; p.style.translate = '0px 0px'; p.style.scale = '.25'; }); }
function fruitsShow(){ fruits.forEach(p => { p.style.opacity = 1; p.style.translate = '0px 0px'; p.style.scale = '1'; p.style.rotate = '0deg'; }); }
if (reduce) fruitsShow(); else fruitsHide();
function fruitStep(now){
  if (playT < 0) return;
  const t = Math.floor((now - playT)/STEP)*STEP; if (t === lastStep) return; lastStep = t;
  const q = (t - T_FRUIT)/D_FRUIT;
  if (q < 0) return;
  if (!from){ const c = window.__canXY || [innerWidth/2, innerHeight/2];
    from = fruits.map(p => { p.style.translate = '0px 0px'; p.style.scale = '1'; const r = p.getBoundingClientRect(); return [c[0] - (r.left + r.width/2), c[1] - (r.top + r.height/2)]; }); }
  fruits.forEach((p, i) => { const e = backOut(Math.min(1, q)), d = from[i];
    p.style.opacity = 1; p.style.translate = `${(d[0]*(1-e)).toFixed(1)}px ${(d[1]*(1-e)).toFixed(1)}px`;
    p.style.scale = (.25 + .75*e).toFixed(3); p.style.rotate = `${((1 - Math.min(1, q))*-40).toFixed(1)}deg`; });
  if (q >= 1){ playT = -1; fruitsShow(); }
}

let t0 = performance.now(), spin = 0;
function frame(now){
  const dt = Math.min((now - t0)/1000, .05); t0 = now;
  if (zoneOn){
    const p = zp(), A = pose(anc('anA'), scrA), B = pose(anc('anB'), pinB);
    const want = on ? p > .2 : p > .5;               // fires once the second screen is reached (the page snaps to it), then plays on its own clock
    if (want !== on){ on = want; if (on && !reduce){ playT = now; from = null; lastStep = -1; } else if (!on){ playT = -1; if (!reduce) fruitsHide(); } }
    eT = clamp01(eT + dt*(on ? 1/.75 : -1/.35));
    const e = reduce ? (on ? 1 : 0) : on ? backOut(eT) : ease(eT);
    spin += dt*(reduce ? 0 : .85);
    const c = mix(A, B, ease(p));
    put(rigs[0], c, 0); rigs[0].userData.can.rotation.y = spin + ease(p)*Math.PI*2;
    // side cans keep their place relative to the centre can, so they come out even while the page is still moving
    const behind = { ...c, s:c.s*.82 }, kS = c.s/B.s;
    [['anL', 1, -.55], ['anR', 2, .55]].forEach(([id, i, ph]) => {           // side cans stand still, logo turned a little outward
      const a = pose(anc(id), pinB), t = { x:c.x + (a.x - B.x)*kS, y:c.y + (a.y - B.y)*kS, s:a.s*kS, rz:c.rz + (a.rz - B.rz) }, q = mix(behind, t, e);
      rigs[i].visible = eT > .01; put(rigs[i], q, ZB); rigs[i].userData.can.rotation.y = ph;
    });
    { const v = new THREE.Vector3(); rigs[0].getWorldPosition(v); v.project(camera);
      const hr = holder.getBoundingClientRect(); window.__canXY = [(v.x + 1)/2*innerWidth, hr.top + (1 - v.y)/2*hr.height]; }
    fruitStep(now);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// stop-motion "boil" on the fruit once it has landed: small jitter and a fresh jagged cut ~10 times a second
if (!reduce){
  const R = Math.random;
  const recut = cut => { const pts = [], side = (ax, ay, bx, by, nx, ny) => { const n = 4 + (R()*3|0);
      for (let i = 0; i < n; i++){ const t = i/n + (R()-.5)*.08, d = R()*cut; pts.push(`${(ax + (bx-ax)*t + nx*d).toFixed(2)}% ${(ay + (by-ay)*t + ny*d).toFixed(2)}%`); } };
    side(0,0,100,0, 0,1); side(100,0,100,100, -1,0); side(100,100,0,100, 0,-1); side(0,100,0,0, 1,0); return `polygon(${pts.join(',')})`; };
  setInterval(() => { if (!zoneOn || !on) return;
    for (const p of fruits){ p.style.transform = `translate(${((R()-.5)*1.4).toFixed(2)}%,${((R()-.5)*1.6).toFixed(2)}%) rotate(${((R()-.5)*2.4).toFixed(2)}deg) scale(${(1 + (R()-.5)*.03).toFixed(3)})`; p.style.clipPath = recut(3.2); } }, 100);
}

// photos around «Для тех, кто следит за питанием» fly out from the middle of the block when it comes into view
{ const box = document.querySelector('.zoj'), pics = [...document.querySelectorAll('.zoj .pic')];
  if (box && pics.length && !reduce){
    const hide = () => pics.forEach(p => { p.style.opacity = 0; p.style.translate = '0px 0px'; p.style.scale = '.3'; });
    hide();
    let played = false;
    const play = () => {
      const b = box.getBoundingClientRect(), cx = b.left + b.width/2, cy = b.top + b.height*.42;
      const from = pics.map(p => { const r = p.getBoundingClientRect(); return [cx - (r.left + r.width/2), cy - (r.top + r.height/2)]; });
      const t0 = performance.now(), STEP = 1000/12, D = 620, GAP = 70; let last = -1;
      (function f(now){
        const t = Math.floor((now - t0)/STEP)*STEP;
        if (t !== last){ last = t;
          pics.forEach((p, i) => { const q = (t - i*GAP)/D;
            if (q < 0){ p.style.opacity = 0; return; }
            const e = backOut(Math.min(1, q)), d = from[i];
            p.style.opacity = 1; p.style.translate = `${(d[0]*(1-e)).toFixed(1)}px ${(d[1]*(1-e)).toFixed(1)}px`; p.style.scale = (.3 + .7*e).toFixed(3); }); }
        if (now - t0 < D + GAP*pics.length + STEP) requestAnimationFrame(f);
        else pics.forEach(p => { p.style.opacity = 1; p.style.translate = '0px 0px'; p.style.scale = '1'; });
      })(t0);
    };
    new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !played){ played = true; play(); }
      else if (!e.isIntersecting && played && e.boundingClientRect.top > 0){ played = false; hide(); }   // replays when you come back from above
    }), { threshold: .3 }).observe(box);
  } }

// photos sway a little under the cursor: a damped spring tilts each one toward the pointer, so it swings and settles
if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches){
  const pics = [...document.querySelectorAll('.zoj .pic')];
  const st = pics.map(() => ({ a:0, va:0, x:0, vx:0, y:0, vy:0, ta:0, tx:0, ty:0, hot:false }));
  let live = false, tPrev = 0;
  const tick = now => {
    const dt = Math.min((now - (tPrev || now))/1000, .033) || 1/60; tPrev = now; let moving = false;
    pics.forEach((p, i) => { const s = st[i];
      for (const [k, v, t] of [['a','va','ta'], ['x','vx','tx'], ['y','vy','ty']]){
        s[v] += ((s[t] - s[k])*140 - s[v]*9)*dt; s[k] += s[v]*dt;       // stiff, lightly damped: a couple of swings
        if (Math.abs(s[v]) > .01 || Math.abs(s[t] - s[k]) > .01) moving = true; }
      p.style.transform = `translate(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px) rotate(${s.a.toFixed(2)}deg)`; });
    if (moving || st.some(s => s.hot)) requestAnimationFrame(tick); else { live = false; tPrev = 0; }
  };
  const wake = () => { if (!live){ live = true; requestAnimationFrame(tick); } };
  pics.forEach((p, i) => {
    const s = st[i];
    p.addEventListener('pointerenter', e => { s.hot = true; s.va += (e.movementX || 0)*1.2; wake(); });
    p.addEventListener('pointermove', e => {
      const r = p.getBoundingClientRect(), nx = (e.clientX - (r.left + r.width/2))/(r.width/2), ny = (e.clientY - (r.top + r.height/2))/(r.height/2);
      s.ta = nx*3.5; s.tx = nx*8; s.ty = ny*6; s.va += (e.movementX || 0)*.35; wake(); });
    p.addEventListener('pointerleave', e => { s.hot = false; s.ta = s.tx = s.ty = 0; s.va += (e.movementX || 0)*1.2; wake(); });
  });
}

// hero numbers count up as on the home page (0% from 100, the rest from 0), drawn with TT Bluescreens digit outlines
{ const G = {"0":{"a":37,"w":48,"d":"M13.86 129.96C4.62 129.96 0 125.1 0 115.38C0 112.74 0.24 110.22 0.72 107.82L16.02 20.34C17.22 13.14 19.2 7.97999 21.96 4.86C24.84 1.62 28.68 -5.72205e-06 33.48 -5.72205e-06C42.72 -5.72205e-06 47.34 4.85999 47.34 14.58C47.34 17.1 47.1 19.56 46.62 21.96L31.5 109.44C30.3 116.76 28.26 122.04 25.38 125.28C22.5 128.4 18.66 129.96 13.86 129.96ZM14.76 117.36C15.6 117.36 16.26 117 16.74 116.28C17.22 115.44 17.64 114 18 111.96L34.38 18.18C34.62 16.5 34.74 15.48 34.74 15.12C34.74 13.44 34.08 12.6 32.76 12.6C31.92 12.6 31.26 13.02 30.78 13.86C30.3 14.58 29.88 15.96 29.52 18L13.14 111.78L12.78 114.66C12.78 116.46 13.44 117.36 14.76 117.36Z","x":0,"y":0},"1":{"a":26,"w":36,"d":"M12.96 126H0L19.8 14.4L11.34 17.28L13.5 5.22001L24.84 0H35.28L12.96 126Z","x":4.5,"y":1.98},"2":{"a":36,"w":52,"d":"M3.6 107.82C4.68 101.46 5.76 96.66 6.84 93.42C7.8 90.06 9.36 86.34 11.52 82.26C13.68 78.18 17.46 71.76 22.86 63C27.9 54.72 31.32 47.94 33.12 42.66C35.04 37.38 36.96 29.22 38.88 18.18C39 17.58 39.06 16.8 39.06 15.84C39.06 13.68 38.28 12.6 36.72 12.6C35.76 12.6 34.98 13.02 34.38 13.86C33.78 14.7 33.3 16.14 32.94 18.18L29.34 37.8H16.38L19.26 21.24C20.58 13.8 22.68 8.4 25.56 5.04C28.56 1.68 32.52 0 37.44 0C47.04 0 51.84 4.98 51.84 14.94C51.84 16.98 51.66 19.08 51.3 21.24C49.38 31.68 47.28 39.9 45 45.9C42.84 51.78 39 59.46 33.48 68.94C28.56 77.1 25.14 82.92 23.22 86.4C21.42 89.88 20.1 92.88 19.26 95.4C18.54 97.8 17.76 101.4 16.92 106.2L15.3 114.84H22.68L26.28 94.68H38.52L32.58 127.98H0L3.6 107.82Z","x":0,"y":0},"3":{"a":35,"w":51,"d":"M13.5 127.98C4.5 127.98 0 122.88 0 112.68C0 110.64 0.18 108.36 0.54 105.84L4.14 85.68H17.28L12.96 109.8C12.84 110.4 12.78 111.18 12.78 112.14C12.78 114.3 13.56 115.38 15.12 115.38C16.8 115.38 18 113.52 18.72 109.8L25.56 71.46C25.8 69.78 25.92 68.64 25.92 68.04C25.92 66.24 25.5 64.98 24.66 64.26C23.82 63.42 22.5 63 20.7 63H14.4L16.56 50.76L36.72 12.24H17.64L19.8 0H50.94L48.6 12.24L28.26 50.94C31.5 51.06 34.14 52.44 36.18 55.08C38.22 57.72 39.24 61.26 39.24 65.7C39.24 67.38 39.06 69.12 38.7 70.92L32.22 107.46C30.9 114.66 28.74 119.88 25.74 123.12C22.74 126.36 18.66 127.98 13.5 127.98Z","x":0,"y":1.98},"4":{"a":38,"w":49,"d":"M26.1 126H13.68L18.54 98.64H0L2.16 86.22L30.24 0H48.42L33.12 86.22H38.16L36 98.64H30.96L26.1 126ZM33.84 17.46L14.04 86.22H20.7L34.2 17.46H33.84Z","x":0,"y":1.98},"5":{"a":37,"w":52,"d":"M13.68 127.98C9 127.98 5.58 126.66 3.42 124.02C1.14 121.26 0 117.48 0 112.68C0 110.64 0.18 108.36 0.54 105.84L4.32 85.68H17.28L12.96 109.8C12.84 110.4 12.78 111.18 12.78 112.14C12.78 114.3 13.56 115.38 15.12 115.38C15.96 115.38 16.62 114.96 17.1 114.12C17.7 113.28 18.24 111.84 18.72 109.8L27.72 58.86C28.08 57.42 28.26 56.22 28.26 55.26C28.26 53.82 27.78 53.1 26.82 53.1C25.86 53.1 25.02 53.76 24.3 55.08C23.58 56.28 22.86 58.5 22.14 61.74H9.9L20.88 0H51.3L48.96 12.24H30.78L24.84 46.62C27.72 42.78 30.9 40.86 34.38 40.86C39.42 40.86 41.94 43.92 41.94 50.04C41.94 51.48 41.76 53.22 41.4 55.26L32.22 107.46C30.9 114.66 28.74 119.88 25.74 123.12C22.86 126.36 18.84 127.98 13.68 127.98Z","x":0,"y":1.98},"6":{"a":38,"w":49,"d":"M13.68 129.96C9 129.96 5.52 128.64 3.24 126C1.08 123.36 0 119.7 0 115.02C0 112.5 0.24 110.1 0.72 107.82L16.2 19.98C17.4 13.02 19.44 7.98 22.32 4.86C25.32 1.62 29.28 0 34.2 0C38.88 0 42.36 1.32 44.64 3.96C46.92 6.48 48.06 9.96 48.06 14.4C48.06 16.08 47.88 17.94 47.52 19.98L44.64 36.18H31.68L34.74 18.36L35.1 15.48C35.1 13.56 34.44 12.6 33.12 12.6C31.32 12.6 30.06 14.52 29.34 18.36L23.58 51.84C26.82 48.12 30 46.26 33.12 46.26C38.52 46.26 41.22 49.44 41.22 55.8C41.22 57.24 41.04 58.98 40.68 61.02L32.04 109.44C30.84 116.64 28.74 121.86 25.74 125.1C22.86 128.34 18.84 129.96 13.68 129.96ZM14.94 117.36C16.74 117.36 18 115.5 18.72 111.78L27 64.62C27.36 62.94 27.54 61.68 27.54 60.84C27.54 59.16 27 58.32 25.92 58.32C25.2 58.32 24.42 58.8 23.58 59.76C22.74 60.6 22.08 61.8 21.6 63.36L12.96 111.78C12.72 113.22 12.6 114.06 12.6 114.3C12.6 116.34 13.38 117.36 14.94 117.36Z","x":0,"y":0},"7":{"a":31,"w":48,"d":"M12.42 126H0L32.94 11.52H17.46L19.62 0H47.52L45.54 11.16L12.42 126Z","x":0,"y":1.98},"8":{"a":38,"w":49,"d":"M13.14 129.96C8.58 129.96 5.22 128.64 3.06 126C1.02 123.24 0 119.46 0 114.66C0 112.62 0.18 110.34 0.54 107.82L5.76 79.56C6.36 75.48 7.26 72.18 8.46 69.66C9.78 67.14 11.52 65.16 13.68 63.72C11.64 61.08 10.62 57.9 10.62 54.18C10.62 52.74 10.8 51.12 11.16 49.32L16.2 21.24C17.52 13.56 19.56 8.1 22.32 4.86C25.2 1.62 29.22 0 34.38 0C39.18 0 42.66 1.32 44.82 3.96C47.1 6.48 48.24 10.02 48.24 14.58C48.24 15.9 48 18.12 47.52 21.24L42.48 49.32C41.28 56.4 38.82 61.2 35.1 63.72C37.14 66.36 38.16 69.48 38.16 73.08C38.16 75.12 37.92 77.28 37.44 79.56L32.04 109.44C30.72 116.64 28.56 121.86 25.56 125.1C22.68 128.34 18.54 129.96 13.14 129.96ZM25.56 57.24C27.48 57.24 28.68 55.26 29.16 51.3L34.92 18.18L35.28 15.3C35.28 13.5 34.62 12.6 33.3 12.6C32.46 12.6 31.74 13.02 31.14 13.86C30.54 14.58 30.06 16.02 29.7 18.18L23.94 51.3L23.58 54.18C23.58 56.22 24.24 57.24 25.56 57.24ZM14.94 117.36C16.74 117.36 18 115.5 18.72 111.78L24.84 76.68C25.08 75.84 25.2 74.7 25.2 73.26C25.2 71.1 24.54 70.02 23.22 70.02C22.14 70.02 21.3 70.56 20.7 71.64C20.1 72.72 19.62 74.4 19.26 76.68L12.96 111.78C12.72 113.22 12.6 114.06 12.6 114.3C12.6 116.34 13.38 117.36 14.94 117.36Z","x":0,"y":0},"9":{"a":38,"w":49,"d":"M14.04 129.96C9.24 129.96 5.7 128.64 3.42 126C1.14 123.36 0 119.88 0 115.56C0 113.76 0.18 111.9 0.54 109.98L3.42 93.78H16.38L13.32 111.6L12.96 114.48C12.96 116.4 13.62 117.36 14.94 117.36C15.9 117.36 16.62 116.94 17.1 116.1C17.7 115.26 18.24 113.76 18.72 111.6L24.66 77.94C21.54 81.78 18.36 83.7 15.12 83.7C9.72 83.7 7.02 80.58 7.02 74.34C7.02 72.66 7.2 70.86 7.56 68.94L16.02 20.52C17.22 13.32 19.26 8.1 22.14 4.86C25.14 1.62 29.22 0 34.38 0C39.06 0 42.48 1.38 44.64 4.14C46.92 6.78 48.06 10.44 48.06 15.12C48.06 17.28 47.88 19.56 47.52 21.96L31.86 109.98C30.66 116.82 28.62 121.86 25.74 125.1C22.86 128.34 18.96 129.96 14.04 129.96ZM22.32 71.46C23.04 71.46 23.76 71.04 24.48 70.2C25.32 69.36 25.98 68.16 26.46 66.6L35.28 18.18C35.4 17.58 35.46 16.86 35.46 16.02C35.46 13.74 34.68 12.6 33.12 12.6C32.28 12.6 31.56 13.02 30.96 13.86C30.36 14.58 29.88 16.02 29.52 18.18L21.06 65.34C20.7 66.9 20.52 68.16 20.52 69.12C20.52 70.68 21.12 71.46 22.32 71.46Z","x":0,"y":0},"%":{"a":72,"w":64,"d":"M11.52 70.56C8.04 70.56 5.22 69.54 3.06 67.5C1.02 65.46 0 62.58 0 58.86C0 58.26 0.12 57.12 0.36 55.44L7.56 15.12C8.52 9.72 10.14 5.88 12.42 3.6C14.7 1.2 18 0 22.32 0C25.8 0 28.56 1.02 30.6 3.06C32.64 5.1 33.66 7.92 33.66 11.52C33.66 12.24 33.54 13.44 33.3 15.12L26.1 55.44C25.14 60.84 23.52 64.74 21.24 67.14C18.96 69.42 15.72 70.56 11.52 70.56ZM12.42 127.8H2.34L50.76 1.8H60.84L12.42 127.8ZM12.24 61.74C13.32 61.74 14.1 61.32 14.58 60.48C15.18 59.64 15.66 58.2 16.02 56.16L23.4 14.4C23.52 13.8 23.58 13.02 23.58 12.06C23.58 9.9 22.86 8.82 21.42 8.82C20.34 8.82 19.5 9.3 18.9 10.26C18.42 11.1 18.06 12.48 17.82 14.4L10.44 56.16C10.2 57.6 10.08 58.5 10.08 58.86C10.08 60.78 10.8 61.74 12.24 61.74ZM41.58 129.42C38.1 129.42 35.28 128.4 33.12 126.36C31.08 124.32 30.06 121.44 30.06 117.72C30.06 117.12 30.18 115.98 30.42 114.3L37.62 73.98C38.58 68.58 40.2 64.74 42.48 62.46C44.76 60.06 48.06 58.86 52.38 58.86C55.86 58.86 58.62 59.88 60.66 61.92C62.7 63.96 63.72 66.78 63.72 70.38C63.72 71.1 63.6 72.3 63.36 73.98L56.16 114.3C55.2 119.7 53.58 123.6 51.3 126C49.02 128.28 45.78 129.42 41.58 129.42ZM42.3 120.6C43.38 120.6 44.16 120.18 44.64 119.34C45.24 118.5 45.72 117.06 46.08 115.02L53.46 73.26C53.58 72.66 53.64 71.88 53.64 70.92C53.64 68.76 52.92 67.68 51.48 67.68C50.4 67.68 49.56 68.16 48.96 69.12C48.48 69.96 48.12 71.34 47.88 73.26L40.5 115.02C40.26 116.46 40.14 117.36 40.14 117.72C40.14 119.64 40.86 120.6 42.3 120.6Z","x":8.74,"y":0.18}};
  const draw = (el, str) => { let pen = 0, minX = 1e9, maxX = -1e9, paths = '';
    for (const ch of str){ const g = G[ch]; if (!g) continue; const x = pen + g.x; minX = Math.min(minX, x); maxX = Math.max(maxX, x + g.w);
      paths += `<path transform="translate(${x} ${g.y})" d="${g.d}"/>`; pen += g.a; }
    const w = maxX - minX;
    el.innerHTML = `<svg aria-hidden="true" focusable="false" viewBox="${minX} 0 ${w} 130" style="width:${(w/180).toFixed(3)}em;height:${(130/180).toFixed(3)}em" fill="currentColor">${paths}</svg>`; };
  const nums = [...document.querySelectorAll('.num')];
  nums.forEach(el => draw(el, el.dataset.to + (el.dataset.suffix || '')));
  if (!reduce){
    const easeOut = x => 1 - Math.pow(1 - x, 3);
    const run = (el, delay) => { const a = +el.dataset.from, b = +el.dataset.to, suf = el.dataset.suffix || '', D = 1300 + Math.min(900, Math.abs(b - a)*6);
      let t0 = null, last = null; draw(el, a + suf);
      const f = now => { if (t0 === null) t0 = now + delay; const k = Math.min(1, Math.max(0, (now - t0)/D)), v = Math.round(a + (b - a)*easeOut(k));
        if (v !== last){ last = v; draw(el, v + suf); } if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f); };
    // plays when the hero comes into view: on load and every time you come back up to it
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) nums.forEach((el, i) => run(el, 350 + i*180)); }), { threshold: .6 }).observe(scrA);
  } }
