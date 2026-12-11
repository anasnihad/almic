/* عالم المايك — مشاهد ثلاثية الأبعاد متحركة لكل محطة | تصميم أنس أبو سنينة
   هوية الألوان: أحمر، أخضر، أزرق، أبيض */
import * as THREE from './three.module.min.js';

const C = { red: 0xe63946, red2: 0xb5202d, green: 0x2bb673, green2: 0x1d8a55, blue: 0x1e6fd9, blue2: 0x154fa0, sky: 0x8ec5ff, white: 0xf8fafc, grey: 0x94a3b8, dark: 0x1f2937, ink: 0x0f172a, sand: 0xe9c99a, rose: 0xd98a6a, wood: 0xc49a6c, gold: 0xffc83d, glass: 0xbfe3ff };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .05, ...o });
const glow = (c, i = 1.2) => mat(c, { emissive: c, emissiveIntensity: i });

function kit(g) {
  const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  return {
    add,
    box: (w, h, d, c, x, y, z) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'object' ? c : mat(c)), x, y + h / 2, z),
    rbox: (w, h, d, c, x, y, z) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 2, 2, 2), typeof c === 'object' ? c : mat(c)), x, y + h / 2, z),
    cyl: (rt, rb, h, c, x, y, z, seg = 28) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'object' ? c : mat(c)), x, y + h / 2, z),
    sph: (r, c, x, y, z) => add(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), typeof c === 'object' ? c : mat(c)), x, y, z),
    cone: (r, h, c, x, y, z, seg = 24) => add(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), typeof c === 'object' ? c : mat(c)), x, y + h / 2, z),
    tor: (R, r, c, x, y, z) => add(new THREE.Mesh(new THREE.TorusGeometry(R, r, 14, 48), typeof c === 'object' ? c : mat(c)), x, y, z),
    grp: (x = 0, y = 0, z = 0) => { const n = new THREE.Group(); n.position.set(x, y, z); g.add(n); return n; }
  };
}
function label(text, { color = '#ffffff', bg = '#e63946', size = 64, w = 512, h = 128 } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
  if (bg) { x.fillStyle = bg; const r = 28; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, h, r) : x.rect(0, 0, w, h); x.fill(); }
  x.fillStyle = color; x.font = `800 ${size}px Changa, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function sprite(text, opts, scale = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(text, opts), transparent: true })); const w = (opts?.w || 512) / 128; s.scale.set(w * .5 * scale, .5 * scale, 1); return s; }

/* ---------- عناصر جاهزة ---------- */
function tree(k, x, z, s = 1, c = C.green) { k.cyl(.12 * s, .16 * s, .8 * s, C.wood, x, 0, z, 10); k.sph(.55 * s, c, x, 1.15 * s, z); k.sph(.4 * s, C.green2, x + .3 * s, .95 * s, z + .1); }
function pine(k, x, z, s = 1) { k.cyl(.1 * s, .12 * s, .4 * s, C.wood, x, 0, z, 8); k.cone(.6 * s, 1 * s, C.green2, x, .3 * s, z, 8); k.cone(.45 * s, .8 * s, C.green, x, .8 * s, z, 8); }
function desk(k, x, z, w = 3, c = C.white) { k.rbox(w, .14, 1.2, c, x, .9, z); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k.box(.1, .9, .1, C.grey, x + a * (w / 2 - .15), 0, z + b * .45)); }
function laptop(k, x, y, z, glowC = C.blue) { k.box(.9, .05, .6, C.dark, x, y, z); const scr = k.box(.9, .6, .04, C.dark, x, y, z - .3); scr.rotation.x = -.2; const s = k.box(.8, .5, .01, glow(glowC, .9), x, y + .05, z - .27); s.rotation.x = -.2; return s; }
function mic(k, x, y, z, s = 1) { k.cyl(.04 * s, .04 * s, .9 * s, C.dark, x, y, z, 10); k.cyl(.3 * s, .3 * s, .04 * s, C.dark, x, y, z, 20); const head = k.sph(.16 * s, mat(C.grey, { metalness: .6, roughness: .3 }), x, y + 1 * s, z); head.scale.y = 1.25; return head; }
function flag(k, x, z, h = 2.4) { k.cyl(.03, .03, h, C.white, x, 0, z, 8); const f = k.grp(x, h - .5, z); const cols = [C.dark, C.white, C.green]; cols.forEach((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.9, .14, .02), mat(c)); m.position.set(.47, .3 - i * .14, 0); f.add(m); }); const t = new THREE.Mesh(new THREE.ConeGeometry(.21, .3, 3), mat(C.red)); t.rotation.z = -Math.PI / 2; t.scale.z = .1; t.position.set(.12, .16, 0); f.add(t); return f; }
function building(k, x, z, w, h, d, wall = C.white, roof = C.red, win = C.sky) { k.rbox(w, h, d, wall, x, 0, z); const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * .72, h * .45, 4), mat(roof)); r.rotation.y = Math.PI / 4; r.scale.z = d / w; k.add(r, x, h + h * .22, z); for (let i = 0; i < 3; i++) k.box(w * .18, h * .25, .02, glow(win, .25), x - w * .3 + i * w * .3, h * .45, z + d / 2 + .01); }
function screen(k, x, y, z, w, h, c = C.blue) { k.rbox(w + .15, h + .15, .12, C.dark, x, y, z); return k.box(w, h, .02, glow(c, .7), x, y + .075, z + .07); }

/* ---------- المشاهد ---------- */
const SCENES = {
  village(k, a) {
    const m = k.grp(0, 0, 0);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.75, 1.1, 8, 24), mat(C.red, { metalness: .3, roughness: .25 })); body.position.y = 2.6; body.castShadow = true; m.add(body);
    const grill = new THREE.Mesh(new THREE.CapsuleGeometry(.78, 1.12, 8, 24), new THREE.MeshStandardMaterial({ color: C.white, wireframe: true, transparent: true, opacity: .35 })); grill.position.y = 2.6; m.add(grill);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.82, .08, 12, 48), mat(C.white, { metalness: .5 })); ring.rotation.x = Math.PI / 2; ring.position.y = 2.3; m.add(ring);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 1.2, 16), mat(C.dark)); stem.position.y = 1.1; m.add(stem);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.1, .3, 32), mat(C.blue)); base.position.y = .15; m.add(base);
    const orbit = k.grp(0, 2.4, 0); const items = [[C.blue, 'box'], [C.green, 'sph'], [C.red, 'cone'], [C.white, 'tor'], [C.blue, 'sph'], [C.green, 'box']];
    items.forEach(([c, t], i) => { const geo = t === 'box' ? new THREE.BoxGeometry(.4, .4, .4) : t === 'sph' ? new THREE.SphereGeometry(.25, 20, 14) : t === 'cone' ? new THREE.ConeGeometry(.25, .45, 20) : new THREE.TorusGeometry(.22, .08, 10, 24); const o = new THREE.Mesh(geo, mat(c, { metalness: .2 })); const ang = i / items.length * Math.PI * 2; o.position.set(Math.cos(ang) * 2.6, Math.sin(i) * .4, Math.sin(ang) * 2.6); orbit.add(o); });
    a.push(t => { m.rotation.y = t * .6; m.position.y = Math.sin(t * 1.5) * .12; orbit.rotation.y = -t * .4; orbit.children.forEach((o, i) => { o.rotation.x = t + i; o.rotation.y = t * 1.3; }); });
    tree(k, -3.4, -1.6, 1); pine(k, 3.5, -1.2, 1.1); tree(k, 3, 2.4, .8); pine(k, -3, 2.6, .9);
  },
  newsroom(k, a) {
    const s = screen(k, 0, 1.4, -2.6, 4.2, 2.2, C.blue); const bar = k.box(4.2, .35, .03, glow(C.red, .9), 0, 1.6, -2.5);
    k.add(sprite('الأخبار', { bg: '#e63946' }, 1.1), -1.2, 2.2, -2.45);
    desk(k, 0, -.3, 3.4, mat(C.white)); k.box(3.4, .7, .05, mat(C.red), 0, .2, .3);
    const m1 = mic(k, -.6, 1.04, -.4, .7); const m2 = mic(k, .6, 1.04, -.4, .7); laptop(k, 0, 1.04, -.2);
    const cam = k.grp(-3, 0, 2); [[-.3, .2], [.3, .2], [0, -.35]].forEach(([dx, dz]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.6), mat(C.dark)); l.position.set(dx * .5, .75, dz * .5); l.rotation.z = dx * .4; l.rotation.x = -dz * .4; cam.add(l); }); const body = new THREE.Mesh(new THREE.BoxGeometry(.7, .45, .4), mat(C.dark)); body.position.y = 1.7; cam.add(body); const lens = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, .35, 20), mat(C.grey, { metalness: .7 })); lens.rotation.z = Math.PI / 2; lens.position.set(.5, 1.7, 0); cam.add(lens); const rec = new THREE.Mesh(new THREE.SphereGeometry(.05), glow(C.red, 2)); rec.position.set(-.2, 1.95, .2); cam.add(rec);
    cam.rotation.y = -.6;
    a.push(t => { s.material.emissiveIntensity = .5 + Math.sin(t * 2) * .25; bar.material.emissiveIntensity = .6 + Math.sin(t * 6) * .4; cam.rotation.y = -.6 + Math.sin(t * .7) * .25; rec.visible = Math.sin(t * 5) > 0; m1.rotation.z = Math.sin(t * 2) * .05; m2.rotation.z = -Math.sin(t * 2) * .05; });
  },
  school(k, a) {
    building(k, 0, -1, 4, 2, 2, C.white, C.red); k.box(.6, 1, .05, mat(C.blue), 0, 0, 0.01);
    const f = flag(k, 2.8, .6, 3); tree(k, -3, .8, .9); pine(k, 3.4, -2, 1);
    const bus = k.grp(-1.8, 0, 2); const bb = new THREE.Mesh(new THREE.BoxGeometry(2, .8, .8, 2, 2, 2), mat(C.blue)); bb.position.y = .6; bus.add(bb); for (let i = 0; i < 4; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(.3, .25, .02), glow(C.sky, .3)); w.position.set(-.7 + i * .45, .75, .41); bus.add(w); } [[-.6, .4], [.6, .4], [-.6, -.4], [.6, -.4]].forEach(([x, z]) => { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .1, 16), mat(C.dark)); wh.rotation.x = Math.PI / 2; wh.position.set(x, .18, z); bus.add(wh); });
    const clock = k.cyl(.35, .35, .05, C.white, 0, 2.2, -.02); clock.rotation.x = Math.PI / 2; clock.position.z = -.0; clock.position.set(0, 2.55, 0.01); const hand = k.box(.04, .28, .02, C.red, 0, 2.55, 0.06);
    a.push(t => { f.rotation.y = Math.sin(t * 3) * .25; bus.position.x = -1.8 + Math.sin(t * .6) * .8; hand.rotation.z = -t; });
  },
  lab(k, a) {
    desk(k, 0, 0, 4, mat(C.white)); const cols = [C.green, C.red, C.blue];
    const bubbles = []; cols.forEach((c, i) => { const x = -1.2 + i * 1.1; k.cyl(.22, .22, .7, mat(C.glass, { transparent: true, opacity: .45, roughness: .1 }), x, 1.04, 0); k.cyl(.2, .2, .4, glow(c, .35), x, 1.06, 0); for (let j = 0; j < 3; j++) { const b = k.sph(.05, glow(c, .8), x, 1.4, 0); b.userData = { x, o: j * .33 + i * .1 }; bubbles.push(b); } });
    const at = k.grp(1.9, 2.4, -.5); [0, 1, 2].forEach(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(.6, .03, 10, 48), mat(C.blue, { metalness: .4 })); r.rotation.set(i * 1.05, i * .6, 0); at.add(r); }); const n = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 14), glow(C.red, .6)); at.add(n);
    laptop(k, 1.4, 1.04, .1, C.green); k.add(sprite('H₂O', { bg: '#1e6fd9' }, .7), -1.9, 2.6, -1);
    a.push(t => { at.rotation.y = t; at.rotation.x = t * .5; bubbles.forEach(b => { const p = (t * .5 + b.userData.o) % 1; b.position.y = 1.5 + p * 1; b.material.opacity = 1 - p; b.material.transparent = true; }); });
  },
  police(k, a) {
    building(k, -.5, -1.2, 3.6, 2.2, 2, C.blue, C.blue2); const sh = k.grp(-.5, 3.6, -.15); const shield = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .1, 6), mat(C.white, { metalness: .4 })); shield.rotation.x = Math.PI / 2; sh.add(shield); const st = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 10), glow(C.red, .6)); st.position.z = .08; sh.add(st);
    const car = k.grp(1.8, 0, 1.8); const cb = new THREE.Mesh(new THREE.BoxGeometry(1.8, .5, .9, 2, 2, 2), mat(C.white)); cb.position.y = .45; car.add(cb); const cab = new THREE.Mesh(new THREE.BoxGeometry(1, .4, .85), mat(C.dark)); cab.position.y = .88; car.add(cab); const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.82, .12, .92), mat(C.blue)); stripe.position.y = .45; car.add(stripe);
    const l1 = new THREE.Mesh(new THREE.BoxGeometry(.25, .12, .2), glow(C.red, 2)); l1.position.set(-.15, 1.15, 0); car.add(l1); const l2 = new THREE.Mesh(new THREE.BoxGeometry(.25, .12, .2), glow(C.blue, 2)); l2.position.set(.15, 1.15, 0); car.add(l2); car.rotation.y = -.4;
    k.cyl(.05, .05, 2.6, C.grey, -3, 0, 1.5, 8); const lamp = k.sph(.18, glow(0xfff1b8, 1.5), -3, 2.7, 1.5);
    const cctv = k.grp(1.3, 2.4, -.2); const cc = new THREE.Mesh(new THREE.BoxGeometry(.45, .2, .2), mat(C.white)); cctv.add(cc); const ld = new THREE.Mesh(new THREE.SphereGeometry(.04), glow(C.red, 2)); ld.position.set(.23, 0, 0); cctv.add(ld);
    a.push(t => { const on = Math.sin(t * 8) > 0; l1.material.emissiveIntensity = on ? 2.5 : .1; l2.material.emissiveIntensity = on ? .1 : 2.5; cctv.rotation.y = Math.sin(t * .8) * .8; sh.rotation.y = Math.sin(t) * .3; });
  },
  fort(k, a) {
    const s = mat(C.sand); k.rbox(4.4, 1.5, .5, s, 0, 0, -1.2); for (let i = 0; i < 6; i++) k.box(.4, .35, .5, s, -2 + i * .8, 1.5, -1.2);
    [-2.3, 2.3].forEach(x => { k.cyl(.6, .65, 2.4, s, x, 0, -1.2, 10); k.cone(.75, .6, C.red, x, 2.4, -1.2, 10); }); k.box(.8, 1, .05, mat(C.dark), 0, 0, -.94);
    const f1 = flag(k, -2.3, -1.2, 3.6); const f2 = flag(k, 2.3, -1.2, 3.6);
    const rd = k.grp(2.5, 0, 1.6); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.4), mat(C.grey)); pole.position.y = .7; rd.add(pole); const dish = new THREE.Mesh(new THREE.SphereGeometry(.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), mat(C.white, { side: THREE.DoubleSide })); dish.rotation.x = Math.PI / 1.6; dish.position.y = 1.5; rd.add(dish);
    [[-2.4, 1.8], [-1.2, 2.3]].forEach(([x, z]) => { const tn = k.cone(.7, .9, C.green2, x, 0, z, 4); tn.rotation.y = Math.PI / 4; });
    a.push(t => { rd.rotation.y = t * 1.2; f1.rotation.y = Math.sin(t * 3) * .2; f2.rotation.y = Math.sin(t * 3 + 1) * .2; });
  },
  parliament(k, a) {
    k.rbox(4.6, .3, 2.6, C.white, 0, 0, -.6); k.rbox(4, .2, 2.2, C.grey, 0, .3, -.6);
    for (let i = 0; i < 7; i++) k.cyl(.12, .12, 1.4, C.white, -1.65 + i * .55, .5, .3, 16);
    k.rbox(3.8, 1.5, 1.6, C.white, 0, .5, -.9); k.box(4, .25, 2, C.white, 0, 1.9, -.7); k.cyl(1, 1.05, .4, C.white, 0, 2.15, -.9);
    const d = k.sph(1, mat(C.green, { metalness: .3, roughness: .3 }), 0, 2.55, -.9); d.scale.y = .8; k.cyl(.03, .03, .7, C.white, 0, 3.3, -.9);
    const f1 = flag(k, -2.8, 1, 2.6); const f2 = flag(k, 2.8, 1, 2.6); tree(k, -3.4, -1.5, .8); tree(k, 3.4, -1.5, .8);
    for (let i = 0; i < 4; i++) k.box(2.4 - i * .1, .1, .3, C.white, 0, i * .1, 1.2 + i * -.25);
    a.push(t => { f1.rotation.y = Math.sin(t * 3) * .25; f2.rotation.y = Math.sin(t * 3 + 1) * .25; d.material.emissive.setHex(C.green); d.material.emissiveIntensity = .05 + Math.sin(t * 2) * .05; });
  },
  eco(k, a) {
    const river = new THREE.Mesh(new THREE.BoxGeometry(9, .05, 1), glow(C.blue, .15)); k.add(river, 0, .03, 1.8);
    const blades = []; [[-1, -1.6, 3.2], [.6, -2.2, 3.6], [2.2, -1.4, 3]].forEach(([x, z, h]) => { k.cyl(.06, .1, h, C.white, x, 0, z, 10); const hub = k.grp(x, h, z + .1); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.12, 1.3, .04), mat(C.white)); b.position.y = .65; const arm = new THREE.Group(); arm.rotation.z = i * Math.PI * 2 / 3; arm.add(b); hub.add(arm); } blades.push(hub); });
    [[-3, .3], [-2, .6], [-3, 1.1]].forEach(([x, z]) => { k.cyl(.04, .04, .5, C.grey, x, 0, z, 8); const p = k.box(.9, .05, .6, mat(C.blue, { metalness: .5, roughness: .2 }), x, .5, z); p.rotation.x = -.5; });
    tree(k, 3.2, .4, .9); pine(k, -3.6, -1.5, 1); tree(k, 1.6, .8, .7);
    const sun = k.sph(.5, glow(C.gold, 1.4), -2.8, 3.6, -2.5);
    const rc = k.grp(.2, 0, .6); const bin = new THREE.Mesh(new THREE.CylinderGeometry(.25, .2, .6, 16), mat(C.green)); bin.position.y = .3; rc.add(bin);
    a.push(t => { blades.forEach((b, i) => b.rotation.z = t * (1.5 + i * .3)); sun.scale.setScalar(1 + Math.sin(t * 2) * .06); rc.rotation.y = t; river.material.emissiveIntensity = .15 + Math.sin(t * 3) * .08; });
  },
  tourism(k, a) {
    const r = mat(C.rose); k.rbox(4.4, 3.4, .8, mat(0xc4714f), 0, 0, -1.8); k.rbox(2.6, 3, .3, r, 0, 0, -1.3);
    for (let i = 0; i < 4; i++) k.cyl(.12, .12, 1.4, 0xf0b08a, -.9 + i * .6, 0, -1.05, 12); k.box(2.6, .2, .4, r, 0, 1.4, -1.1); const ped = k.cone(1.5, .5, r, 0, 1.6, -1.15, 3); ped.rotation.z = Math.PI; ped.rotation.y = Math.PI / 2; ped.position.y = 1.85; ped.scale.z = .2;
    k.cyl(.35, .35, 1, 0xf0b08a, 0, 2.05, -1.1, 14); k.box(.5, .9, .05, mat(C.dark), 0, 0, -1.03);
    const camel = (x, z) => { const g = k.grp(x, 0, z); const b = new THREE.Mesh(new THREE.SphereGeometry(.4, 16, 12), mat(C.sand)); b.scale.set(1.3, .7, .7); b.position.y = .9; g.add(b); const hump = new THREE.Mesh(new THREE.SphereGeometry(.25, 14, 10), mat(C.sand)); hump.position.y = 1.2; g.add(hump); const nk = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, .6), mat(C.sand)); nk.position.set(.5, 1.2, 0); nk.rotation.z = -.5; g.add(nk); const hd = new THREE.Mesh(new THREE.BoxGeometry(.3, .15, .15), mat(C.sand)); hd.position.set(.7, 1.5, 0); g.add(hd); [[-.3, .15], [.3, .15], [-.3, -.15], [.3, -.15]].forEach(([lx, lz]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .7), mat(C.sand)); l.position.set(lx, .35, lz); g.add(l); }); return g; };
    const c1 = camel(1.8, 1.4); camel(2.8, .4).rotation.y = .6;
    const pl = k.grp(0, 3.6, 0); const fus = new THREE.Mesh(new THREE.CapsuleGeometry(.15, 1, 6, 12), mat(C.white)); fus.rotation.z = Math.PI / 2; pl.add(fus); const wing = new THREE.Mesh(new THREE.BoxGeometry(.3, .04, 1.4), mat(C.blue)); pl.add(wing); const tail = new THREE.Mesh(new THREE.BoxGeometry(.2, .35, .04), mat(C.red)); tail.position.set(-.55, .2, 0); pl.add(tail);
    const palm = (x, z) => { k.cyl(.08, .12, 2, C.wood, x, 0, z, 8); for (let i = 0; i < 5; i++) { const lf = new THREE.Mesh(new THREE.BoxGeometry(1, .04, .25), mat(C.green)); lf.position.set(x, 2, z); lf.rotation.y = i * 1.25; lf.rotation.z = -.35; k.add(lf, x, 2, z); } }; palm(-3, 1.2);
    k.rbox(.5, .45, .25, C.red, -1.5, 0, 1.8);
    a.push(t => { pl.position.x = Math.cos(t * .5) * 3.2; pl.position.z = Math.sin(t * .5) * 2.2 - .4; pl.rotation.y = -t * .5 - Math.PI / 2; c1.position.x = 1.8 + Math.sin(t * .5) * .3; });
  },
  library(k, a) {
    const cols = [C.red, C.blue, C.green, C.white, C.red2, C.blue2];
    [-2.6, 2.6].forEach(x => { k.rbox(1.6, 3, .6, C.wood, x, 0, -1.6); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) k.box(.18, .55, .4, cols[(i + r) % 6], x - .6 + i * .24, .2 + r * .72, -1.5); });
    desk(k, 0, 0, 2.6, mat(C.white));
    const bk = k.grp(0, 1.6, 0); const p1 = new THREE.Mesh(new THREE.BoxGeometry(.8, .04, 1), mat(C.white)); p1.position.x = -.42; p1.rotation.z = .2; bk.add(p1); const p2 = p1.clone(); p2.position.x = .42; p2.rotation.z = -.2; bk.add(p2); const cv = new THREE.Mesh(new THREE.BoxGeometry(1.75, .05, 1.05), mat(C.red)); cv.position.y = -.05; bk.add(cv); const pg = new THREE.Mesh(new THREE.BoxGeometry(.8, .02, .95), mat(0xf1f5f9)); pg.position.set(.4, .06, 0); const pgw = new THREE.Group(); pgw.add(pg); bk.add(pgw);
    a.push(t => { bk.position.y = 1.6 + Math.sin(t * 1.5) * .12; bk.rotation.y = Math.sin(t * .5) * .4; pgw.rotation.z = Math.PI * ((Math.sin(t * 1.2) + 1) / 2) * .95; });
  },
  counting(k, a) {
    k.rbox(3.2, 1.8, .15, mat(C.green2), -.6, 1.4, -2); k.box(3.4, .1, .3, C.white, -.6, 1.3, -1.9);
    const ab = k.grp(1.9, 0, .2); const fr = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, .1), mat(C.white, { wireframe: false, transparent: true, opacity: .15 })); fr.position.y = 1; ab.add(fr); const beads = []; [C.red, C.blue, C.green, C.white].forEach((c, r) => { const rod = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.5), mat(C.grey)); rod.rotation.z = Math.PI / 2; rod.position.y = .6 + r * .25; ab.add(rod); for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), mat(c)); b.position.set(-.6 + i * .2, .6 + r * .25, 0); b.userData = { r, i }; ab.add(b); beads.push(b); } });
    const clock = k.grp(-2.6, 3, -1.9); const face = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .08, 32), mat(C.white)); face.rotation.x = Math.PI / 2; clock.add(face); const hh = new THREE.Mesh(new THREE.BoxGeometry(.05, .35, .02), mat(C.red)); hh.geometry.translate(0, .17, .05); clock.add(hh);
    const nums = ['١', '٢', '٣', '١٠', '١٠٠'].map((n, i) => { const s = sprite(n, { bg: ['#e63946', '#1e6fd9', '#2bb673', '#1e6fd9', '#e63946'][i], w: 256 }, 1); k.add(s, -2.4 + i * 1.1, 2.6, .5); return s; });
    a.push(t => { hh.rotation.z = -t * 1.5; beads.forEach(b => { const off = Math.max(0, Math.sin(t * 1.2 + b.userData.r)) * .5; b.position.x = -.6 + b.userData.i * .2 + (b.userData.i > 2 ? off : 0); }); nums.forEach((s, i) => s.position.y = 2.6 + Math.sin(t * 2 + i) * .18); });
  },
  scribe(k, a) {
    desk(k, 0, 0, 3.6, mat(C.wood));
    const sc = k.grp(-.7, 1.08, 0); const pap = new THREE.Mesh(new THREE.BoxGeometry(1.4, .02, .9), mat(0xfff6dc)); sc.add(pap); [-.72, .72].forEach(x => { const r = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1, 12), mat(C.red)); r.rotation.x = Math.PI / 2; r.position.x = x; sc.add(r); });
    k.cyl(.15, .18, .25, C.dark, .9, 1.04, -.1, 16);
    const q = k.grp(.9, 1.4, -.1); const fe = new THREE.Mesh(new THREE.ConeGeometry(.12, 1.1, 4), mat(C.white)); fe.scale.z = .2; fe.position.y = .5; q.add(fe); q.rotation.z = -.35;
    const flames = [[-1.5, .4], [1.6, .3]].map(([x, z]) => { k.cyl(.08, .08, .45, 0xfff5e0, x, 1.04, z, 12); return k.sph(.07, glow(0xffb347, 2.2), x, 1.58, z); });
    const light = new THREE.PointLight(0xffb347, 2, 5); light.position.set(0, 2, .5); k.add(light);
    a.push(t => { q.rotation.z = -.35 + Math.sin(t * 3) * .12; q.position.x = .9 + Math.sin(t * 1.5) * .15; flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * 12 + i) * .25, 1)); light.intensity = 1.8 + Math.sin(t * 10) * .3; });
  },
  dictionary(k, a) {
    k.cyl(.12, .2, 1.4, C.wood, 0, 0, 0, 12); const bk = k.grp(0, 1.6, 0); bk.rotation.x = -.35; const p1 = new THREE.Mesh(new THREE.BoxGeometry(1, .08, 1.3), mat(C.white)); p1.position.x = -.52; p1.rotation.z = .12; bk.add(p1); const p2 = p1.clone(); p2.position.x = .52; p2.rotation.z = -.12; bk.add(p2); const cvr = new THREE.Mesh(new THREE.BoxGeometry(2.2, .06, 1.38), mat(C.blue)); cvr.position.y = -.07; bk.add(cvr);
    const letters = ['أ', 'ب', 'ت', 'ث', 'ج', 'ح'].map((l, i) => { const s = sprite(l, { bg: ['#e63946', '#1e6fd9', '#2bb673'][i % 3], w: 128, size: 80 }, 1.2); k.add(s, 0, 2, 0); return s; });
    [-3, 3].forEach(x => { k.rbox(1.4, 2.6, .5, C.white, x, 0, -1.5); for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) k.box(.18, .45, .35, [C.red, C.blue, C.green][(i + r) % 3], x - .45 + i * .23, .15 + r * .62, -1.4); });
    a.push(t => { letters.forEach((s, i) => { const an = t * .8 + i / letters.length * Math.PI * 2; s.position.set(Math.cos(an) * 1.6, 2.4 + Math.sin(t * 2 + i) * .3, Math.sin(an) * 1.2); }); bk.rotation.y = Math.sin(t * .5) * .2; });
  },
  desk(k, a) {
    desk(k, 0, 0, 3.6, mat(C.white)); const sc = laptop(k, -.4, 1.04, 0, C.blue);
    const nb = k.rbox(.8, .06, .6, C.red, .9, 1.04, .1); nb.rotation.y = .3;
    k.cyl(.14, .12, .3, C.white, 1.5, 1.04, -.2, 16); const steam = [0, 1, 2].map(i => k.sph(.06, mat(C.white, { transparent: true, opacity: .6 }), 1.5, 1.5, -.2));
    k.cyl(.2, .16, .35, C.blue, -1.6, 1.04, -.3, 14); k.sph(.3, C.green, -1.6, 1.6, -.3);
    const ph = k.rbox(.3, .02, .55, C.dark, .5, 1.04, -.4); const phs = k.box(.26, .01, .5, glow(C.green, .5), .5, 1.06, -.4);
    a.push(t => { sc.material.emissiveIntensity = .7 + Math.sin(t * 3) * .2; steam.forEach((s, i) => { const p = (t * .4 + i / 3) % 1; s.position.y = 1.4 + p * .8; s.material.opacity = .6 * (1 - p); }); phs.material.emissiveIntensity = Math.sin(t * 4) > .6 ? 1.2 : .1; });
  },
  corkboard(k, a) {
    k.rbox(4.6, 2.8, .12, mat(0xcaa06a), 0, .9, -1.6); k.box(4.8, 3, .08, mat(C.dark), 0, .8, -1.7);
    const pins = [[-1.6, 3.1], [-.2, 3.3], [1.4, 3.0], [-1.2, 1.7], [.3, 2.2], [1.6, 1.6], [-.3, 1.3]].map(([x, y], i) => { const n = new THREE.Mesh(new THREE.BoxGeometry(.7, .6, .02), mat([C.white, 0xfff3a8, C.white, 0xffd6d6, C.white, 0xd6ecff, C.white][i])); n.rotation.z = (i % 3 - 1) * .08; k.add(n, x, y - .25, -1.52); k.sph(.06, C.red, x, y, -1.5); return new THREE.Vector3(x, y, -1.48); });
    const lines = [[0, 4], [1, 4], [2, 4], [3, 4], [5, 4], [6, 4], [1, 3]].map(([p, q]) => { const g = new THREE.BufferGeometry().setFromPoints([pins[p], pins[q]]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: C.red })); k.add(l); return l; });
    desk(k, 0, .6, 3.4, mat(C.dark));
    const lamp = k.grp(-2.6, 3.6, 0); const cord = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, 1), mat(C.dark)); cord.position.y = .5; lamp.add(cord); const shade = new THREE.Mesh(new THREE.ConeGeometry(.35, .35, 20, 1, true), mat(C.red, { side: THREE.DoubleSide })); lamp.add(shade); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.1), glow(0xfff1b8, 2)); bulb.position.y = -.12; lamp.add(bulb); const pl = new THREE.PointLight(0xfff1b8, 3, 6); pl.position.y = -.3; lamp.add(pl);
    a.push(t => { lamp.rotation.z = Math.sin(t * 1.2) * .25; lines.forEach((l, i) => l.material.color.setHex(Math.sin(t * 3 + i) > 0 ? C.red : C.red2)); });
  },
  press(k, a) {
    k.rbox(2.6, 1.8, 1.4, C.grey, -1, 0, -.5); const rollers = [-.3, .3].map(y => { const r = k.cyl(.35, .35, 1.5, mat(C.white, { metalness: .6, roughness: .3 }), .45, .4 + y * 2, -.5, 24); r.rotation.x = Math.PI / 2; r.position.y = .9 + y * 1.1; return r; });
    const sheets = [0, 1, 2].map(i => k.box(1, .01, .7, mat(C.white), 1, 1.2, -.5));
    for (let i = 0; i < 6; i++) k.box(1, .08, .7, i % 2 ? C.white : 0xe2e8f0, 2.4, i * .08, 1);
    k.add(sprite('عاجل', { bg: '#e63946' }, .9), 2.4, 1.2, 1);
    a.push(t => { rollers.forEach((r, i) => r.rotation.y = (i ? -1 : 1) * t * 3); sheets.forEach((s, i) => { const p = (t * .4 + i / 3) % 1; s.position.set(1 + p * 1.6, 1.2 - p * .6, -.5 + p * 1.5); s.rotation.y = p; }); });
  },
  studio(k, a) {
    const s = screen(k, 0, 1, -2.4, 4.6, 2.4, C.dark); s.material = glow(C.blue2, .4);
    const banner = k.box(4.6, .45, .03, glow(C.red, 1), 0, 1.2, -2.3); k.add(sprite('عاجل', { bg: '#ffffff', color: '#e63946' }, 1), -1.5, 1.42, -2.22);
    const towers = [-3.1, 3.1].map(x => { for (let i = 0; i < 4; i++) k.cyl(.3 - i * .07, .34 - i * .07, .8, C.red, x, i * .8, -.5, 4); const tip = k.sph(.12, glow(C.red, 2), x, 3.3, -.5); const rings = [0, 1, 2].map(j => { const r = new THREE.Mesh(new THREE.TorusGeometry(.4, .03, 8, 32), glow(C.white, .6)); r.rotation.x = Math.PI / 2; r.material.transparent = true; k.add(r, x, 3.3, -.5); return r; }); return { tip, rings }; });
    mic(k, 0, 0, .8, 1.3);
    a.push(t => { banner.material.emissiveIntensity = .7 + Math.sin(t * 8) * .5; towers.forEach(({ tip, rings }) => { tip.visible = Math.sin(t * 6) > 0; rings.forEach((r, j) => { const p = (t * .6 + j / 3) % 1; r.scale.setScalar(.3 + p * 3); r.material.opacity = 1 - p; }); }); });
  },
  office(k, a) {
    desk(k, 0, 0, 4, mat(C.white));
    const tw = k.grp(-.6, 1.04, 0); const tb = new THREE.Mesh(new THREE.BoxGeometry(1.3, .35, .9, 2, 2, 2), mat(C.dark)); tb.position.y = .17; tw.add(tb); const keys = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const kk = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .05, 10), mat(C.white)); kk.position.set(-.45 + i * .15, .37, .2 - r * .15); tw.add(kk); keys.push(kk); } const pp = new THREE.Mesh(new THREE.BoxGeometry(.8, .7, .02), mat(C.white)); pp.position.set(0, .7, -.3); pp.rotation.x = -.2; tw.add(pp);
    const flying = [0, 1, 2, 3].map(i => k.box(.5, .01, .65, mat(C.white, { transparent: true }), -.6, 1.6, -.3));
    k.cyl(.14, .12, .3, C.red, 1.4, 1.04, .1, 16); const nb = k.rbox(.9, .06, .65, C.blue, 1.1, 1.04, -.4); nb.rotation.y = -.2;
    k.rbox(2, 1.3, .08, mat(0xcaa06a), 0, 2.2, -1.8); for (let i = 0; i < 4; i++) k.box(.35, .35, .02, mat([C.white, 0xfff3a8, 0xd6ecff, 0xffd6d6][i]), -.6 + i * .4, 2.6 + (i % 2) * .4, -1.74);
    a.push(t => { keys.forEach((kk, i) => kk.position.y = .37 - (Math.sin(t * 14 + i * 2.3) > .7 ? .04 : 0)); flying.forEach((f, i) => { const p = (t * .25 + i / 4) % 1; f.position.set(-.6 + p * 2.6, 1.6 + p * 2, -.3 + Math.sin(p * 6 + i) * .4); f.rotation.set(p * 2, p * 3, p); f.material.opacity = 1 - p; }); });
  }
};
export const TOPIC_SCENE = { intro: 'newsroom', edu: 'school', sci: 'lab', sec: 'police', war: 'fort', parl: 'parliament', env: 'eco', tour: 'tourism', grammar: 'library', numbers: 'counting', spelling: 'scribe', usage: 'dictionary', basics: 'desk', errors: 'corkboard', lead: 'press', breaking: 'studio', practice: 'office' };
const PLATFORM = { village: C.green, newsroom: C.blue2, school: C.green, lab: 0xe2e8f0, police: C.blue2, fort: C.sand, parliament: C.green, eco: C.green, tourism: 0xe8b88a, library: C.wood, counting: 0xe2e8f0, scribe: 0x8a5a3c, dictionary: 0xe2e8f0, desk: 0xe2e8f0, corkboard: C.dark, press: C.grey, studio: C.red2, office: 0xdbe4ee };
const NIGHT = ['police', 'studio', 'corkboard', 'scribe'];

function build(name) {
  const scene = new THREE.Scene(); const g = new THREE.Group(); scene.add(g); const k = kit(g); const anim = [];
  const dark = NIGHT.includes(name);
  scene.add(new THREE.HemisphereLight(0xffffff, dark ? 0x1b2340 : 0xbfd4ff, dark ? .8 : 1.5));
  const sunL = new THREE.DirectionalLight(0xffffff, dark ? 1.2 : 2.2); sunL.position.set(4, 8, 6); sunL.castShadow = true; sunL.shadow.mapSize.set(1024, 1024); Object.assign(sunL.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); scene.add(sunL);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.3, .6, 64), mat(PLATFORM[name] || C.green)); plat.position.y = -.3; plat.receiveShadow = true; g.add(plat);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.05, .08, 10, 80), glow(name === 'studio' ? C.white : C.red, .3)); rim.rotation.x = Math.PI / 2; g.add(rim);
  (SCENES[name] || SCENES.village)(k, anim);
  return { scene, g, anim };
}
function camFor(w, h) { const c = new THREE.PerspectiveCamera(38, w / h, .1, 100); c.position.set(0, 4.3, 9.4); c.lookAt(0, 1.3, 0); return c; }

let live = null;
export function mount(el, name, opts = {}) {
  unmount(); if (!el) return;
  let r; try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { el.innerHTML = '<div class="no3d">🎬</div>'; return; }
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(r.domElement); r.domElement.className = 'gl';
  const { scene, g, anim } = build(name); let cam;
  const size = () => { const w = el.clientWidth || 600, h = el.clientHeight || 340; r.setSize(w, h, false); cam = camFor(w, h); if (w / h < 1.1) { cam.position.set(0, 6, 14.5); cam.lookAt(0, 1.4, 0); } };
  size(); const ro = new ResizeObserver(size); ro.observe(el);
  const clock = new THREE.Clock(); let raf;
  let drag = 0, last = null; el.onpointerdown = (e) => { last = e.clientX; }; el.onpointermove = (e) => { if (last != null) { drag += (e.clientX - last) * .01; last = e.clientX; } }; el.onpointerup = el.onpointerleave = () => last = null;
  const loop = () => { const t = clock.getElapsedTime(); anim.forEach(f => f(t)); g.rotation.y = Math.sin(t * .25) * (opts.sway ?? .35) + drag; r.render(scene, cam); raf = requestAnimationFrame(loop); };
  loop();
  live = { dispose() { cancelAnimationFrame(raf); ro.disconnect(); r.dispose(); r.forceContextLoss?.(); r.domElement.remove(); } };
}
export function unmount() { if (live) { live.dispose(); live = null; } }

let thumbR = null; const thumbs = {};
export function thumb(name) {
  if (thumbs[name]) return thumbs[name];
  try {
    if (!thumbR) { thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.setSize(480, 300, false); thumbR.outputColorSpace = THREE.SRGBColorSpace; thumbR.shadowMap.enabled = true; }
    const { scene, g, anim } = build(name); anim.forEach(f => f(1.3)); g.rotation.y = -.25; thumbR.render(scene, camFor(480, 300));
    thumbs[name] = thumbR.domElement.toDataURL('image/png');
  } catch (e) { thumbs[name] = ''; }
  return thumbs[name];
}
