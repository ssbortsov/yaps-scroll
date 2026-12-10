// «Оптовикам» hero: the 6-pack box from the home page slowly turns; six cans drop in from above one by one,
// the flaps close (sides → back → front), hold, open again, the cans lift out — and the loop starts over.
import * as THREE from 'three';
const lerp = (a, b, t) => a + (b - a)*t, clamp01 = t => Math.max(0, Math.min(1, t));
const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
//@@CAN@@
//@@BOX@@
//@@FLAPS@@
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
