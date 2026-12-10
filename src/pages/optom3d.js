// «Оптовикам» hero: the 6-pack box from the home page slowly turns; six cans drop in from above one by one,
// the flaps close (sides → back → front), hold, open again, the cans lift out — and the loop starts over.
import * as THREE from 'three';
const lerp = (a, b, t) => a + (b - a)*t, clamp01 = t => Math.max(0, Math.min(1, t));
const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;

const WRAP='assets/3d/can-label.webp';
const LOGO_U=0.643, COMP_U=0.209;            // label u of logo centre and composition panel centre
const TAU=Math.PI*2;
const faceU=u=>TAU*(LOGO_U-u);                // can spin that brings label point u to the front

const stage=document.getElementById('box3d');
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
// 6-pack box: FEFCO 0201 from the packaging mockup, white print (units = mm, inner 118 × 178 × 154)
const BOXTEX='assets/3d/box-dieline.jpg';
const BV={OX:195,OY:221,TW:2084,TH:908,FT:225,FB:1125,top:423,bot:928,
  P:{front:{L:715,R:1302,flap:[715,1302]},left:{L:331,R:715,flap:[331,714]},glue:{L:200,R:331},right:{L:1302,R:1693,flap:[1302,1692]},back:{L:1693,R:2275,flap:[1693,2275]}}};
const boxTex=loader.load(BOXTEX);boxTex.colorSpace=THREE.SRGBColorSpace;boxTex.anisotropy=renderer.capabilities.getMaxAnisotropy();
const matOut=new THREE.MeshStandardMaterial({map:boxTex,roughness:.85,metalness:0,side:THREE.FrontSide,envMapIntensity:.6});
const matIn=new THREE.MeshStandardMaterial({color:0xd9d9d3,roughness:.95,side:THREE.BackSide,envMapIntensity:.6});
const BH=154,FL=60,IN=2,BW={front:179,left:117,glue:40,right:119,back:177},DIR={front:1,left:-1,glue:-1,right:1,back:1};
function uvArr(key,region){const c=BV.P[key];let r;
  if(region==='body')r=[c.L+IN,BV.bot-1,c.R-IN,BV.top+1];
  else if(region==='top')r=[c.flap[0]+IN,BV.top-1,c.flap[1]-IN,BV.FT+IN];
  else r=[c.flap[0]+IN,BV.FB-IN,c.flap[1]-IN,BV.bot+1];
  const u0=(r[0]-BV.OX)/BV.TW,u1=(r[2]-BV.OX)/BV.TW,v0=1-(r[1]-BV.OY)/BV.TH,v1=1-(r[3]-BV.OY)/BV.TH;
  return[u0,v0,u1,v0,u1,v1,u0,v1];}
function quad(x0,y0,x1,y1,key,region){const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([x0,y0,0,x1,y0,0,x1,y1,0,x0,y1,0],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvArr(key,region),2));
  g.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));g.setIndex([0,1,2,0,2,3]);
  const m=new THREE.Group();m.add(new THREE.Mesh(g,matOut),new THREE.Mesh(g,matIn));return m;}
function panel(parent,x,key){const c=BV.P[key],w=BW[key],dir=DIR[key];
  const g=new THREE.Group();g.position.x=x;parent.add(g);const sx=(c.R-c.L)/w;
  const lx=px=>dir>0?(px-c.L)/sx:(px-c.L)/sx-w;
  g.add(quad(lx(c.L),0,lx(c.R),BH,key,'body'));
  if(c.flap){const t=new THREE.Group();t.position.y=BH;g.add(t);t.add(quad(lx(c.flap[0]),0,lx(c.flap[1]),FL,key,'top'));
    const b=new THREE.Group();g.add(b);b.add(quad(lx(c.flap[0]),-FL,lx(c.flap[1]),0,key,'bot'));g.userData={top:t,bot:b};}
  return g;}
// boxWorld: position / pitch / yaw in scene units; boxMM: millimetres, centred on the box
const boxWorld=new THREE.Group();scene.add(boxWorld);
const boxModel=new THREE.Group();boxModel.scale.setScalar(1/29);boxWorld.add(boxModel);   // 1 can unit = 29 mm (Ø58)
const boxMM=new THREE.Group();boxMM.position.set(-92,-BH/2,22);boxModel.add(boxMM);
const pFront=panel(boxMM,0,'front'),pLeft=panel(pFront,0,'left'),pGlue=panel(pLeft,-117,'glue'),pRight=panel(pFront,179,'right'),pBack=panel(pRight,119,'back');
const D=Math.PI/180;
pGlue.rotation.y=-90*D;pLeft.rotation.y=-90*D;pRight.rotation.y=90*D;pBack.rotation.y=90*D;
for(const p of[pLeft,pRight])p.userData.bot.rotation.x=90*D;
for(const p of[pFront,pBack])p.userData.bot.rotation.x=90*D;
pFront.userData.bot.position.y=-.6;pBack.userData.bot.position.y=-1.1;
// box states. open: flaps splayed outward; closing order as in the assembly mockup: sides → back → front
const OPEN={sides:28*D,back:22*D,front:30*D},SHUT=-90*D;
function setFlaps(f){                                           // f: 0 open … 1 closed
  const a=(o,t)=>lerp(o,SHUT,t);
  const sd=ease(clamp01((f-.0)/.35)),bk=ease(clamp01((f-.3)/.3)),fr=ease(clamp01((f-.55)/.35));
  pLeft.userData.top.rotation.x=pRight.userData.top.rotation.x=a(OPEN.sides,sd);
  pBack.userData.top.rotation.x=a(OPEN.back,bk);pBack.userData.top.position.y=BH+.6*bk;
  pFront.userData.top.rotation.x=a(OPEN.front,fr);pFront.userData.top.position.y=BH+1.1*fr;}
const holder = document.getElementById('box3d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// contact shadow under the box
{ const c = document.createElement('canvas'); c.width = 512; c.height = 400; const g = c.getContext('2d'), O = 2000;
  g.shadowOffsetX = O; g.fillStyle = '#000'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 40;
  g.fillRect(256 - 89*1.6 - O, 200 - 58*1.6, 178*1.6, 116*1.6);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(320, 250), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI/2; m.position.set(89.5, -.6, -58.5); boxMM.add(m); }
// six cans in a 3 × 2 grid; each has a resting spot inside the box
const CAN_Y = 2.56*29, cans = [];
for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
  const c = makeCan(); c.scale.setScalar(29);
  c.userData = { x: 89.5 + (i - 1)*58.2, z: -59 + (j - .5)*58.2, ry: ((i*3 + j*5)%5 - 2)*.3, order: [1, 4, 0, 3, 2, 5][j*3 + i] };
  boxMM.add(c); cans.push(c); }
// box pose: centred low in the canvas, pitched toward the viewer, turning
boxWorld.position.set(0, -1.6, 0); boxWorld.scale.setScalar(.92); boxWorld.rotation.x = .38;
camera.position.set(0, 0, 17);
boxMM.position.z = 58.5;                                  // turn around the box's own centre
function size(){ const w = holder.clientWidth, h = holder.clientHeight; renderer.setSize(w, h); camera.aspect = w/h; camera.updateProjectionMatrix();
  const vh = 2*17*Math.tan(15*Math.PI/180), fit = Math.min(1, camera.aspect/1.05); boxWorld.scale.setScalar(.7*fit); boxWorld.position.y = -vh*.1; }
size(); addEventListener('resize', size);
// timeline, seconds
const T = { drop0: .5, gap: .32, fall: .62, close0: 3.15, close: 1.1, open0: 5.6, open: .6, lift0: 6.0, lift: .55, loop: 6.8 };
const DROP_H = 330;                                       // mm above the resting height
const bounce = t => { if (t < .72){ const q = t/.72; return 1 - q*q; } const k = (t - .72)/.28; return .06*Math.sin(k*Math.PI); };  // falls, small hop
let t0 = performance.now(), on = true;
new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe(holder);
function frame(now){
  requestAnimationFrame(frame);
  if (!on) return;
  const t = reduce ? 4.5 : ((now - t0)/1000) % T.loop;
  boxWorld.rotation.y = reduce ? -.5 : -.5 + (now - t0)/1000*.42;   // slow full turn, ~15 s per revolution
  // cans: fall in order, sit, lift out together at the end
  for (const c of cans){ const u = c.userData, td = T.drop0 + u.order*T.gap;
    let h;
    if (t < td) h = null;                                   // not dropped yet: hidden above
    else if (t < td + T.fall) h = bounce((t - td)/T.fall);
    else if (t < T.lift0) h = 0;
    else { const k = clamp01((t - T.lift0 - u.order*.03)/T.lift); h = k*k*1.4; if (k >= 1) h = null; }
    c.visible = h !== null;
    if (h !== null){ c.position.set(u.x, CAN_Y + 1 + h*DROP_H, u.z); c.rotation.set(0, u.ry + (h > 0 ? h*1.2 : 0), h > 0 ? h*.25 : 0); }
  }
  // flaps: open → close after the last can, open again before the cans lift out
  let f = 0;
  if (t >= T.close0 && t < T.open0) f = clamp01((t - T.close0)/T.close);
  else if (t >= T.open0) f = 1 - ease(clamp01((t - T.open0)/T.open));
  setFlaps(f);
  renderer.render(scene, camera);
  if (!holder.dataset.live){ holder.dataset.live = 1; holder.querySelector('img')?.remove(); }   // static picture stays until the scene draws
}
requestAnimationFrame(frame);
