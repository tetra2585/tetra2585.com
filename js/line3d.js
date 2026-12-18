// tetra2585.com のトップ。星空の中を列車が駅へ走る立体の場面 (three.js)。
// 画面の部品は index.html の #x3d にあり、id は x- で始まる。読み込みに失敗したら、index.html 側が文字の表示に戻す。
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// u は、駅の位置。最初の線路 (01・02 まで) の長さを 1 とした割合。駅を足すときは、線路の点も先へ足す
const STOPS = [
  { no: '01', name: '採用コンテンツ制作', desc: '募集職種に合わせて、企業専用の採用ページと、応募者が仕事内容を体験できるWebコンテンツを制作します。', go: 'サービス内容・料金のご案内', href: '/recruitment/', also: { text: '小さな業務ソフト（派遣年報ノート）', href: '/saas/' }, color: '#FFD98A', u: .30 },   // also = 同じ駅の 2 つめのサービス
  { no: '02', name: 'iPhone アプリ', desc: '毎日を、ちょっとやさしくする iPhone アプリの一覧です。', go: 'アプリ一覧を見る', href: '/apps/', color: '#4FB3FF', u: .62 },
  { no: '03', name: 'テトラニコ', desc: 'tetra2585 の公式ナビゲーター。自己紹介、ダンス、AR。', go: 'テトラニコに会う', href: '/niko/', color: '#C9A6FF', u: .94 },
  { no: '+', name: 'この先、建設中', desc: '新しい駅を、つくっています。', go: '', href: '', color: '#A9BAD8', u: 1.26 }
];
// ことば。?lang= → 前に選んだもの (apps-lang。/apps/ や /niko/ と共通) → 端末の言語、の順で決める。英語の文は、ここと index.html の data-en
const EN = (() => { const fixed = (window.__tl3d || {}).lang; if (fixed) return fixed === 'en';   // 日本語だけのページは、__tl3d.lang = 'ja' で固定する
  const q = (new URLSearchParams(location.search).get('lang') || '').toLowerCase(); if (q === 'ja' || q === 'en') return q === 'en';
  try { const v = localStorage.getItem('apps-lang'); if (v === 'ja' || v === 'en') return v === 'en'; } catch (e) {}
  return (navigator.language || 'en').toLowerCase().indexOf('ja') !== 0; })();
if (EN) [
  { name: 'Recruitment Content', desc: 'Custom recruiting pages and web content that lets applicants try the job, built for each role.', go: 'Services and pricing (Japanese)', also: { text: 'Small business software (Japanese)', href: '/saas/' } },
  { name: 'iPhone Apps', desc: 'Small iPhone apps for kinder days.', go: 'See the apps' },
  { name: 'Tetra Niko', desc: 'The official navigator of tetra2585. Intro, dance and AR.', go: 'Meet Tetra Niko' },
  { name: 'Under construction', desc: 'A new station is being built.' }
].forEach((t, i) => Object.assign(STOPS[i], t));
const T = EN
  ? { arrived: (s) => 'Arrived at ' + s.no + ' ' + s.name, next: (s) => 'Next: ' + s.no + ' ' + s.name, to: (s) => 'To ' + s.no + ' ' + s.name, soon: (s) => 'Arriving at ' + s.no + ' ' + s.name, goTo: (s) => 'Go to ' + (s.href ? s.no + ' ' : '') + s.name,
      ahead: 'Under construction ahead', depart: 'Departing', made: 'Your constellation is complete', toot: 'Choo choo!', on: '♪ Sound ON', off: '♪ Sound OFF', light: ' · light' }
  : { arrived: (s) => s.no + ' ' + s.name + ' に到着', next: (s) => '次は ' + s.no + ' ' + s.name, to: (s) => s.no + ' ' + s.name + ' へ', soon: (s) => 'まもなく、' + s.no + ' ' + s.name, goTo: (s) => (s.href ? s.no + ' ' : '') + s.name + ' へ',
      ahead: 'この先は、建設中です', depart: '発車します', made: 'あなたの星座が、できました', toot: 'ポーーッ', on: '♪ 音 ON', off: '♪ 音 OFF', light: ' · 軽量' };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById('x-' + id) || document.createElement('div'), PI = Math.PI;   // 無い部品は、空の箱で受ける
const canvas = $('gl');
// 使い方: 何も指定しなければトップ (画面いっぱい、スクロールで進む)。window.__tl3d = { mode: 'hero', stop: 0 } なら、枠の中で、その番号の駅に着く場面だけを見せる (stop: 0 が 01 の駅)
const TL = window.__tl3d || {}, HERO = TL.mode === 'hero', VW = () => (HERO ? canvas.clientWidth : innerWidth) || 1, VH = () => (HERO ? canvas.clientHeight : innerHeight) || 1;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { throw e; }
let DPR = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(DPR);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050914);
scene.fog = new THREE.FogExp2(0x050914, .0105);
const camera = new THREE.PerspectiveCamera(55, 1, .1, 900);

/* ---------- 光: 月あかり (青) と、空の照り返し ---------- */
scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x16224a, 2.6));
const moon = new THREE.DirectionalLight(0xb4d0ff, 4.2); moon.position.set(-30, 50, 40); scene.add(moon);

/* ---------- 材質 ---------- */
const BODY = new THREE.MeshStandardMaterial({ color: 0x243a78, metalness: .35, roughness: .5 });
const BODY2 = new THREE.MeshStandardMaterial({ color: 0x16234f, metalness: .45, roughness: .42 });
const STEEL = new THREE.MeshStandardMaterial({ color: 0x2a3c72, metalness: .5, roughness: .5 });
const ROOF = new THREE.MeshStandardMaterial({ color: 0x1a2a5c, metalness: .4, roughness: .55, side: THREE.DoubleSide });
const TRIM = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffc860, emissiveIntensity: .55, metalness: .7, roughness: .3 });
const RIM = new THREE.MeshStandardMaterial({ color: 0x9fd4ff, emissive: 0x4fa8ff, emissiveIntensity: .42, metalness: .6, roughness: .3 });
const WIN = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
const RED = new THREE.MeshBasicMaterial({ color: 0xff5a4a });
const COAL = new THREE.MeshStandardMaterial({ color: 0x05070f, metalness: .2, roughness: .9, flatShading: true });
const EDGE = new THREE.LineBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: .8 });

/* ---------- 部品をまとめて 1 つの形にする道具 (描く回数を減らす) ---------- */
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler(), VP = new THREE.Vector3(), VS = new THREE.Vector3();
const Z0 = [0, 0, 0], ONE = [1, 1, 1];
class Kit {
  constructor() { this.m = new Map(); this.e = []; }
  add(geo, mat, p = Z0, r = Z0, s = ONE, edge = false) {
    M4.compose(VP.set(p[0], p[1], p[2]), Q4.setFromEuler(E3.set(r[0], r[1], r[2])), VS.set(s[0], s[1], s[2]));
    const g = geo.clone().applyMatrix4(M4);
    if (!this.m.has(mat)) this.m.set(mat, []);
    this.m.get(mat).push(g);
    if (edge) this.e.push(new THREE.EdgesGeometry(g, 28));
    return this;
  }
  build(edgeMat) {
    const grp = new THREE.Group();
    this.m.forEach((list, mat) => grp.add(new THREE.Mesh(mergeGeometries(list), mat)));
    if (this.e.length) grp.add(new THREE.LineSegments(mergeGeometries(this.e), edgeMat || EDGE));
    return grp;
  }
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
const cylY = (r1, r2, h, seg = 18) => new THREE.CylinderGeometry(r1, r2, h, seg);
const cylZ = (rFront, rBack, len, seg = 20) => new THREE.CylinderGeometry(rFront, rBack, len, seg).rotateX(PI / 2);
const cylX = (r, len, seg = 14) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(PI / 2);
const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const dome = (r) => new THREE.SphereGeometry(r, 16, 8, 0, PI * 2, 0, PI / 2);
const ringZ = (r, t) => new THREE.TorusGeometry(r, t, 6, 32);
function arch(halfW, R, len) { const a = Math.asin(halfW / R); return { geo: new THREE.CylinderGeometry(R, R, len, 12, 1, true, PI - a, a * 2).rotateX(PI / 2), edgeY: R * Math.cos(a), topY: R }; }

/* ---------- 線路 ---------- */
const curve = new THREE.CatmullRomCurve3([
  [0, 0, 26], [0, 0, 0], [7, .6, -36], [-9, 1.6, -78], [6, 2.6, -120], [-5, 3.4, -162], [4, 4.4, -204], [0, 5.4, -250], [-6, 6.4, -292], [5, 7.4, -334], [-3, 8.4, -376], [0, 9.2, -420]
].map((p) => new THREE.Vector3(...p)), false, 'catmullrom', .5);
curve.arcLengthDivisions = 400;
const LEN = curve.getLength(), L0 = 286.373;   // L0 = 駅が 2 つだったころの線路の長さ (u の基準)
const UP = new THREE.Vector3(0, 1, 0);
const tmpT = new THREE.Vector3();
function frame(dist, outP, outSide) {
  const u = Math.min(1, Math.max(0, dist / LEN));
  curve.getPointAt(u, outP); curve.getTangentAt(u, tmpT);
  if (outSide) outSide.crossVectors(tmpT, UP).normalize();
  return tmpT;
}
const RAIL_END = (STOPS[STOPS.length - 1].u * L0 + 13) / LEN;   // 建設中の柵の少し先で、線路が終わる
function rail(off, y, r, mat) {
  const pts = [], p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i <= 380; i++) { frame(LEN * RAIL_END * i / 380, p, s); pts.push(p.clone().addScaledVector(s, off).setY(p.y + y)); }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 520, r, 5, false), mat);
}
const RAILM = new THREE.MeshBasicMaterial({ color: 0x5fb8ff });
scene.add(rail(-.72, 0, .038, RAILM), rail(.72, 0, .038, RAILM));
{ // まくら木
  const n = Math.floor(LEN * RAIL_END / 1.1), m = new THREE.InstancedMesh(box(2.2, .09, .28), new THREE.MeshStandardMaterial({ color: 0x1c2f5e, metalness: .3, roughness: .7 }), n);
  const o = new THREE.Object3D(), p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n; i++) { frame(i * 1.1, p); frame(i * 1.1 + .5, q); o.position.copy(p).y -= .1; o.lookAt(q.x, q.y - .1, q.z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  scene.add(m);
}

/* ---------- 星空 ---------- */
function soft(stops) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach((s) => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const dotTex = soft([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]);
const fogTex = soft([[0, 'rgba(255,255,255,.55)'], [.5, 'rgba(255,255,255,.16)'], [1, 'rgba(255,255,255,0)']]);
const glowTex = soft([[0, 'rgba(255,255,255,1)'], [.2, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]);
const starMat = new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uTex: { value: dotTex }, uPx: { value: DPR } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute float aS; attribute float aP; attribute vec3 aC; uniform float uT; uniform float uPx; varying vec3 vC; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv; float tw = .62 + .38 * sin(uT * (1. + aP * 1.5) + aP * 40.); vA = tw * smoothstep(460., 60., -mv.z); vC = aC; gl_PointSize = aS * uPx * 130. / max(1., -mv.z); }',
  fragmentShader: 'uniform sampler2D uTex; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vC, 1.) * t * vA; }'
});
function stars(N, fn) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N), ph = new Float32Array(N), c = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) { const o = fn(v, i); pos.set([v.x, v.y, v.z], i * 3); c.set(o.c); col.set([c.r, c.g, c.b], i * 3); sz[i] = o.s; ph[i] = Math.random(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aP', new THREE.BufferAttribute(ph, 1));
  const pts = new THREE.Points(g, starMat); pts.frustumCulled = false; scene.add(pts); return pts;
}
const tint = () => (Math.random() < .12 ? 0xffd98a : Math.random() < .3 ? 0xbfe6ff : 0xffffff);
stars(2400, (v) => { const z = 60 - Math.random() * 400, r = 10 + Math.pow(Math.random(), .7) * 160, a = Math.random() * PI * 2; v.set(Math.cos(a) * r, Math.sin(a) * r * .75 + 6, z); return { c: tint(), s: .5 + Math.pow(Math.random(), 3) * 2.6 }; });
// 天の川: 斜めにかかる、星の濃い帯
stars(1700, (v) => { const t = Math.random() * 2 - 1, w = (Math.random() + Math.random() + Math.random() - 1.5) * 26; v.set(t * 260 + w * .3, 70 + t * 46 + w, -300 - Math.abs(t) * 30 + w * .6); return { c: Math.random() < .25 ? 0xd8c8ff : tint(), s: .9 + Math.pow(Math.random(), 2) * 3.4 }; });
for (let i = 0; i < 7; i++) { const t = i / 6 * 2 - 1, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, color: i % 2 ? 0x5a48b8 : 0x2f5ec0, transparent: true, opacity: .13, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(t * 250, 70 + t * 46, -320); s.scale.set(150, 80, 1); scene.add(s); }
// 星の砂: 線路の下を流れる、細かい光
stars(1500, (v) => { const p = new THREE.Vector3(), s = new THREE.Vector3(); frame(Math.random() * LEN, p, s); v.copy(p).addScaledVector(s, (Math.random() - .5) * 9); v.y += -.5 - Math.pow(Math.random(), 2) * 5; return { c: Math.random() < .5 ? 0xbfe6ff : 0x8fd0ff, s: .25 + Math.random() * .6 }; });
[[0x2a4fb0, -70, 30, -150, 190], [0x6a3fb0, 80, -8, -230, 220], [0x1f7fa8, -40, -30, -60, 130], [0xb07a3f, 60, 44, -330, 200], [0x7a4fc0, -75, 20, -400, 210]].forEach((n) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, color: n[0], transparent: true, opacity: .15, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.position.set(n[1], n[2], n[3]); s.scale.setScalar(n[4]); scene.add(s);
});
const planet = new THREE.Group();
{ // 輪のある星と、小さな月
  const body = new THREE.Mesh(new THREE.SphereGeometry(16, 48, 32), new THREE.MeshStandardMaterial({ color: 0x1a2c64, roughness: 1, metalness: 0, fog: false }));
  const rim = new THREE.Mesh(new THREE.SphereGeometry(16.6, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 vN; void main(){ float f = pow(1. - abs(vN.z), 2.2); gl_FragColor = vec4(.35,.62,1.,1.) * f * .6; }' }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(21, 31, 96), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: .09, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(33, 34.5, 96), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  ring.rotation.x = ring2.rotation.x = 1.25;
  const m1 = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), new THREE.MeshStandardMaterial({ color: 0x8aa2d8, roughness: 1, fog: false })); m1.position.set(30, 8, 10);
  planet.add(body, rim, ring, ring2, m1); planet.position.set(-78, 50, -340); planet.rotation.z = .35; scene.add(planet);
}
// 流れ星
const shootTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.85, 'rgba(200,230,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 5, 256, 6); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const shoot = new THREE.Sprite(new THREE.SpriteMaterial({ map: shootTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); shoot.scale.set(26, 1.2, 1); shoot.visible = false; scene.add(shoot);
let shootT = 4, shootLife = 0; const shootV = new THREE.Vector3();

/* ---------- 車輪 (左右 1 組) ---------- */
const wheels = [];
const wheelGeo = {};
function wheelset(r, gauge, spokes, driver) {
  const key = r + '/' + gauge + '/' + spokes + '/' + driver;
  if (!wheelGeo[key]) {
    const k = new Kit(), rim = new Kit();
    [-1, 1].forEach((sd) => {
      const x = sd * gauge;
      rim.add(new THREE.TorusGeometry(r - .045, .045, 8, 30), RIM, [x, 0, 0], [0, PI / 2, 0]);
      k.add(cylX(r - .1, .03, 24), BODY2, [x - sd * .02, 0, 0]);
      for (let i = 0; i < spokes; i++) k.add(box(.05, (r - .07) * 2, .045), STEEL, [x + sd * .012, 0, 0], [i * PI / spokes, 0, 0]);
      k.add(cylX(r * .2, .16, 12), TRIM, [x + sd * .03, 0, 0]);
      if (driver) k.add(new THREE.CylinderGeometry(r - .1, r - .1, .07, 10, 1, false, 0, 1.25).rotateZ(PI / 2), STEEL, [x + sd * .03, 0, 0], [sd > 0 ? PI + .9 : PI / 2 + .9, 0, 0]);
    });
    k.add(cylX(.055, gauge * 2, 8), STEEL);
    const a = k.build(), b = rim.build();
    wheelGeo[key] = [a.children.map((m) => [m.geometry, m.material]), b.children.map((m) => [m.geometry, m.material])];
  }
  const g = new THREE.Group();
  wheelGeo[key].forEach((set) => set.forEach((gm) => g.add(new THREE.Mesh(gm[0], gm[1]))));
  g.position.y = r; g.userData.r = r; wheels.push(g); return g;
}
function label(text, w, h, px, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d');
  x.fillStyle = color || '#FFD98A'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 ' + px + 'px Outfit, sans-serif'; x.fillText(text, 256, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(plane(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
}

/* ---------- 機関車 ---------- */
const AXY = .56, CR = .26, MAINL = 1.35, DRV = [-.35, .85, 2.05];
let chimney, beam, rods = [], cylPos = [];
function loco() {
  const k = new Kit(), g0 = new THREE.Group();
  k.add(box(1.3, .22, 6.1), STEEL, [0, .98, .35]);                                            // 台枠
  k.add(box(1.92, .06, 4.0), STEEL, [0, 1.12, 1.15], Z0, ONE, true);                          // 歩み板
  k.add(cylZ(.72, .72, 3.3, 24), BODY2, [0, 1.78, .95], Z0, ONE, true);                       // ボイラー
  k.add(cylZ(.77, .77, .72, 24), BODY, [0, 1.78, 2.9], Z0, ONE, true);                        // 煙室
  k.add(new THREE.CircleGeometry(.62, 28), BODY2, [0, 1.78, 3.265]);                          // 煙室の扉
  k.add(ringZ(.62, .03), TRIM, [0, 1.78, 3.27]); k.add(ringZ(.2, .02), TRIM, [0, 1.78, 3.28]);
  k.add(box(.05, .5, .03), TRIM, [0, 1.78, 3.285], [0, 0, .6]);
  [.05, .95, 1.85, 2.52].forEach((z) => k.add(ringZ(.735, .022), TRIM, [0, 1.78, z]));         // ボイラーの帯
  [-1, 1].forEach((sd) => {
    k.add(cylZ(.022, .022, 3.3, 6), TRIM, [sd * .8, 2.08, .95]);                              // 手すり
    [-.4, .95, 2.3].forEach((z) => k.add(box(.03, .03, .12), TRIM, [sd * .76, 2.08, z], [0, PI / 2, 0]));
    k.add(cylZ(.25, .25, .78, 16), BODY, [sd * .9, .64, 2.88], Z0, ONE, true);                // シリンダー
    k.add(ringZ(.25, .02), TRIM, [sd * .9, .64, 3.27]); k.add(ringZ(.25, .02), TRIM, [sd * .9, .64, 2.49]);
    k.add(cylZ(.03, .03, .8, 6), TRIM, [sd * .9, .64, 2.15]);                                 // ピストンの棒
    k.add(box(.06, .05, 1.1), STEEL, [sd * .9, .78, 2.0]);                                    // すべり棒
    k.add(ball(.07), WIN, [sd * .62, 1.02, 3.42]);                                            // 標識灯
    cylPos.push([sd * 1.05, .5, 3.1]);
  });
  // 煙突・ドーム・鐘・汽笛
  k.add(cylY(.26, .3, .22, 16), BODY, [0, 2.6, 2.9]); k.add(cylY(.19, .19, .62, 16), BODY2, [0, 3.0, 2.9], Z0, ONE, true); k.add(cylY(.34, .2, .26, 16), BODY, [0, 3.42, 2.9], Z0, ONE, true); k.add(new THREE.TorusGeometry(.34, .025, 6, 24), TRIM, [0, 3.55, 2.9], [PI / 2, 0, 0]);
  k.add(cylY(.27, .27, .26, 16), BODY, [0, 2.6, 1.55]); k.add(dome(.27), TRIM, [0, 2.73, 1.55]);
  k.add(cylY(.2, .22, .2, 14), BODY, [0, 2.58, .5]); k.add(dome(.2), BODY, [0, 2.68, .5], Z0, ONE, true);
  k.add(box(.04, .36, .04), TRIM, [-.16, 2.68, 2.2]); k.add(box(.04, .36, .04), TRIM, [.16, 2.68, 2.2]); k.add(box(.4, .04, .04), TRIM, [0, 2.86, 2.2]); k.add(dome(.12), TRIM, [0, 2.66, 2.2]);
  k.add(cylY(.035, .035, .3, 8), TRIM, [.2, 2.66, -.3]); k.add(cylY(.06, .06, .1, 8), TRIM, [.2, 2.84, -.3]);
  // 前照灯
  k.add(box(.36, .36, .34), BODY, [0, 2.78, 3.12], Z0, ONE, true); k.add(new THREE.CircleGeometry(.14, 20), WIN, [0, 2.78, 3.295]); k.add(ringZ(.15, .02), TRIM, [0, 2.78, 3.296]);
  // 運転室
  k.add(box(1.72, 1.8, 1.6), BODY, [0, 2.0, -1.5], Z0, ONE, true);
  const ar = arch(1.0, 1.6, 2.1); k.add(ar.geo, ROOF, [0, 2.9 - ar.edgeY, -1.55], Z0, ONE, true);
  [-1, 1].forEach((sd) => {
    k.add(plane(.78, .6), WIN, [sd * .865, 2.32, -1.5], [0, sd * PI / 2, 0]);
    k.add(box(.03, .66, .05), BODY2, [sd * .87, 2.32, -1.5]); k.add(box(.03, .05, .84), TRIM, [sd * .87, 2.0, -1.5]); k.add(box(.03, .04, .84), TRIM, [sd * .87, 2.64, -1.5]);
    k.add(plane(.3, .38), WIN, [sd * .56, 2.42, -.695]);
    k.add(box(.03, .9, .05), TRIM, [sd * .87, 1.5, -2.2]);                                    // 乗り口の手すり
    k.add(box(.5, .05, .3), STEEL, [sd * .78, .7, -2.0]); k.add(box(.5, .05, .3), STEEL, [sd * .78, .42, -2.0]);
  });
  k.add(plane(1.2, .8), new THREE.MeshBasicMaterial({ color: 0xff9a4a }), [0, 1.6, -2.29], [0, PI, 0]);  // 火室のあかり
  // 前: 排障器・緩衝梁・連結器
  k.add(box(1.8, .26, .14), BODY, [0, .82, 3.38], Z0, ONE, true); k.add(box(1.8, .04, .15), TRIM, [0, .96, 3.38]);
  for (let i = -4; i <= 4; i++) k.add(box(.05, .05, .9), STEEL, [i * .19, .42, 3.78], [.62, i * -.09, 0]);
  k.add(box(1.7, .06, .06), TRIM, [0, .16, 4.12]); k.add(box(.2, .16, .3), STEEL, [0, .78, 3.55]);
  const g = k.build(); g0.add(g);
  chimney = new THREE.Object3D(); chimney.position.set(0, 3.6, 2.9); g0.add(chimney);
  // 動輪 3 軸・先輪・従輪
  DRV.forEach((z) => { const w = wheelset(AXY, .72, 8, true); w.position.z = z; w.userData.drv = 1; g0.add(w); });
  const lead = wheelset(.3, .72, 6, false); lead.position.z = 3.05; g0.add(lead);
  const trail = wheelset(.36, .72, 6, false); trail.position.z = -1.6; g0.add(trail);
  // 連結棒と主連棒 (動輪と一緒に動く)
  [-1, 1].forEach((sd) => {
    const sk = new Kit(); sk.add(box(.05, .1, 2.6), STEEL); DRV.forEach((z) => sk.add(cylX(.07, .1, 10), TRIM, [0, 0, z - .85]));
    const side = sk.build(); side.position.x = sd * .93; g0.add(side);
    const mg = box(.045, .09, MAINL); mg.translate(0, 0, MAINL / 2); const main = new THREE.Mesh(mg, STEEL); main.position.x = sd * 1.0; g0.add(main);
    const ch = new THREE.Mesh(box(.1, .16, .2), TRIM); ch.position.set(sd * .95, .64, 2.2); g0.add(ch);
    rods.push({ sd, side, main, ch });
  });
  // 前照灯の光
  const cone = new THREE.ConeGeometry(1.7, 18, 24, 6, true); cone.translate(0, -9, 0); cone.rotateX(-PI / 2);
  beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({ uniforms: { uA: { value: .16 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vZ; void main(){ vZ = position.z / 18.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float uA; varying float vZ; void main(){ float f = pow(1. - clamp(vZ, 0., 1.), 2.4); gl_FragColor = vec4(1., .85, .54, 1.) * f * uA; }' }));
  beam.position.set(0, 2.78, 3.3); g0.add(beam);
  const spot = new THREE.SpotLight(0xffd9a0, 260, 60, .36, .7, 2); spot.position.set(0, 2.78, 3.3); spot.target.position.set(0, 0, 24); g0.add(spot, spot.target);
  const fire = new THREE.PointLight(0xff9a4a, 7, 9, 2); fire.position.set(0, 2.0, -2.9); g0.add(fire); g0.userData.fire = fire;
  [-1, 1].forEach((sd) => { const p = label('2585', .62, .22, 150); p.position.set(sd * .868, 1.55, -1.5); p.rotation.y = sd * PI / 2; g0.add(p); });
  const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe2a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); hl.position.set(0, 2.78, 3.35); hl.scale.setScalar(1.1); g0.add(hl);
  return g0;
}
function tender() {
  const k = new Kit();
  k.add(box(1.4, .2, 3.3), STEEL, [0, .86, 0]);
  k.add(box(1.66, 1.1, 3.1), BODY, [0, 1.5, 0], Z0, ONE, true);
  k.add(box(1.7, .05, 3.14), TRIM, [0, 2.06, 0]); k.add(box(1.7, .04, 3.14), TRIM, [0, 1.1, 0]);
  for (let i = 0; i < 9; i++) k.add(ball(.3 + (i % 3) * .07, 6, 4), COAL, [(i % 3 - 1) * .42, 2.08 + (i % 2) * .08, -1.0 + Math.floor(i / 3) * .9 + (i % 2) * .2], [i, i * 2, 0], [1, .6, 1]);
  k.add(box(1.5, .5, .5), BODY2, [0, 2.2, -1.25], Z0, ONE, true); k.add(cylY(.12, .12, .1, 10), TRIM, [0, 2.48, -1.25]);
  [-1, 1].forEach((sd) => { k.add(box(.03, .9, .04), TRIM, [sd * .84, 1.5, 1.5]); k.add(box(.2, .16, .26), STEEL, [0, .8, sd * 1.72]); });
  k.add(box(1.36, .12, 2.6), STEEL, [0, .46, 0]);
  const g = k.build();
  [-.95, 0, .95].forEach((z) => { const w = wheelset(.34, .72, 6, false); w.position.z = z; g.add(w); });
  return g;
}
function coach(last) {
  const k = new Kit(), L = 5.0;
  k.add(box(1.5, .16, 5.3), STEEL, [0, .92, 0]);
  k.add(box(1.62, 1.36, L), BODY, [0, 1.68, 0], Z0, ONE, true);
  const ar = arch(.86, 1.3, L + .34), ry = 2.36 - ar.edgeY;
  k.add(ar.geo, ROOF, [0, ry, 0], Z0, ONE, true);
  k.add(box(.62, .18, L - .6), BODY, [0, ry + ar.topY + .05, 0], Z0, ONE, true);              // 明かり取りの屋根
  [.9, -.9, 2.0, -2.0].forEach((z) => k.add(cylY(.07, .09, .12, 8), STEEL, [.5, ry + ar.topY - .08, z]));
  [-1, 1].forEach((sd) => {
    k.add(box(.03, .06, L - .1), TRIM, [sd * .815, 1.34, 0]); k.add(box(.03, .035, L - .1), TRIM, [sd * .815, 2.2, 0]);
    k.add(box(.02, .08, L - .8), WIN, [sd * .315, ry + ar.topY + .05, 0]);
    for (let i = 0; i < 6; i++) { const z = -1.75 + i * .7; k.add(plane(.5, .56), WIN, [sd * .815, 1.8, z], [0, sd * PI / 2, 0]); k.add(box(.03, .6, .05), BODY2, [sd * .818, 1.8, z + .35]); k.add(box(.035, .04, .56), BODY2, [sd * .818, 1.93, z]); }
    k.add(box(.03, .6, .05), BODY2, [sd * .818, 1.8, -2.1]);
    k.add(box(.3, .05, .5), STEEL, [sd * .68, .62, 2.3]); k.add(box(.3, .05, .5), STEEL, [sd * .68, .62, -2.3]);
  });
  [-1, 1].forEach((e) => {
    const z = e * (L / 2), ry2 = e > 0 ? 0 : PI;
    k.add(plane(.46, 1.02), BODY2, [0, 1.56, z + e * .004], [0, ry2, 0]); k.add(plane(.26, .32), WIN, [0, 1.86, z + e * .008], [0, ry2, 0]);
    k.add(box(1.5, .06, .34), STEEL, [0, 1.0, z + e * .16]); k.add(box(1.46, .035, .035), TRIM, [0, 1.56, z + e * .31]);
    [-.71, -.3, .3, .71].forEach((x) => k.add(box(.035, .56, .035), STEEL, [x, 1.29, z + e * .31]));
    k.add(box(.2, .16, .3), STEEL, [0, .82, z + e * .42]);
  });
  k.add(box(.9, .3, 1.3), STEEL, [0, .66, 0], Z0, ONE, true); k.add(cylX(.14, 1.0, 10), STEEL, [0, .62, .95]);
  [-1.55, 1.55].forEach((z) => { k.add(box(1.5, .1, 1.3), STEEL, [0, .4, z]); [-1, 1].forEach((sd) => k.add(box(.06, .16, 1.2), BODY2, [sd * .84, .36, z])); });
  if (last) { [-.52, .52].forEach((x) => k.add(ball(.09), RED, [x, 1.2, -(L / 2 + .04)])); }
  const g = k.build();
  [-1.55, 1.55].forEach((z) => [-.42, .42].forEach((dz) => { const w = wheelset(.32, .72, 6, false); w.position.z = z + dz; g.add(w); }));
  [-1, 1].forEach((sd) => { const p = label('T E T R A   L I N E', 2.6, .16, 72); p.position.set(sd * .822, 2.33, 0); p.rotation.y = sd * PI / 2; g.add(p); });
  if (last) [-.52, .52].forEach((x) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff5a4a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, 1.2, -(L / 2 + .1)); s.scale.setScalar(.8); g.add(s); });
  return g;
}
const cars = [{ g: loco(), off: 0 }, { g: tender(), off: -4.75 }, { g: coach(), off: -9.6 }, { g: coach(), off: -15.3 }, { g: coach(true), off: -21.0 }];
const train = new THREE.Group(); cars.forEach((c) => train.add(c.g)); scene.add(train);
const TRAINLEN = 24;

/* ---------- 煙と蒸気 ---------- */
const smokeTex = soft([[0, 'rgba(120,150,205,.7)'], [.45, 'rgba(105,135,195,.26)'], [1, 'rgba(100,130,190,0)']]);
const puffs = Array.from({ length: 56 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; s.userData = { life: 0, v: new THREE.Vector3() }; scene.add(s); return s; });
let puffI = 0, puffT = 0;
const wp = new THREE.Vector3();
function puffAt(pos, vx, vy, vz, size, life) {
  const s = puffs[puffI = (puffI + 1) % puffs.length];
  s.position.copy(pos); s.userData.life = 1; s.userData.max = life; s.userData.sc = size; s.userData.v.set(vx, vy, vz); s.visible = true;
}
function puff(power) { chimney.getWorldPosition(wp); const p = power || 0; puffAt(wp, (Math.random() - .5) * .6, 1.6 + Math.random() * .8 + p, (Math.random() - .5) * .6, .7 + Math.random() * .5 + p, 2.2 + Math.random()); }
const sideV = new THREE.Vector3();
function steam() { cylPos.forEach((c) => { wp.set(c[0], c[1], c[2]); cars[0].g.localToWorld(wp); sideV.set(Math.sign(c[0]), 0, 0).transformDirection(cars[0].g.matrixWorld); puffAt(wp, sideV.x * 2.2, .5, sideV.z * 2.2, .5, 1.1); }); }

/* ---------- 駅 ---------- */
function signTex(st) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 420; const x = c.getContext('2d');
  x.fillStyle = '#0a1230'; x.fillRect(0, 0, 1024, 420); x.strokeStyle = st.color; x.lineWidth = 10; x.strokeRect(8, 8, 1008, 404);
  x.fillStyle = st.color; x.fillRect(8, 330, 1008, 16);
  x.textBaseline = 'middle'; x.font = '800 150px Outfit, sans-serif'; x.fillText(st.no, 60, 130);
  x.font = '800 34px Outfit, sans-serif'; x.fillText('S T A T I O N', 300, 80);
  x.fillStyle = '#F2F8FF'; let px = 78; do { x.font = '900 ' + px + 'px "Zen Maru Gothic", sans-serif'; } while (x.measureText(st.name).width > 680 && (px -= 4) > 40); x.fillText(st.name, 296, 170);   // 長い駅名は、看板に収まるまで小さくする
  x.fillStyle = '#A9BAD8'; x.font = '700 30px Outfit, sans-serif'; x.fillText('TETRA LINE', 60, 378);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const ROCK = new THREE.MeshStandardMaterial({ color: 0x101a3c, roughness: 1, metalness: 0, flatShading: true });
const FLOOR = new THREE.MeshStandardMaterial({ color: 0x1b2b56, roughness: .75, metalness: .2 });
const signs = [], clocks = [], blinkers = [];
function glow(color, size, op) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 1 : op, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; }

/* ---------- 星ごとの景色 (駅のホームの奥と先に置く)。world の番号 = 駅の並び順。景色を足すときは、ここに 1 つ足す ---------- */
const SKY0 = new THREE.Color(0x050914), SKY = [0x0b1c50, 0x0f3f6e, 0x230a46].map((c) => new THREE.Color(c)), skyC = new THREE.Color();   // 星ごとの空の色 (駅の並び順)
let animT = 0; const anim = [];                                                                                   // 毎フレーム動かすもの: (dt, t) => {}
const lit = (c, e = .45) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e, metalness: .25, roughness: .55 });
const beamMat = (c, o = .15) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
function gearGeo(r, teeth, th) {
  const parts = [new THREE.TorusGeometry(r, r * .17, 6, 44), new THREE.CylinderGeometry(r * .24, r * .24, th * 1.4, 14).rotateX(PI / 2)];
  for (let i = 0; i < teeth; i++) parts.push(new THREE.BoxGeometry(r * .24, r * .3, th).translate(0, r * 1.2, 0).rotateZ(i / teeth * PI * 2));
  for (let i = 0; i < 3; i++) parts.push(new THREE.BoxGeometry(r * .13, r * 2, th * .6).rotateZ(i * PI / 3));
  return mergeGeometries(parts);
}
function gridTex() {                                                                               // 設計図の紙
  const c = document.createElement('canvas'); c.width = 256; c.height = 176; const x = c.getContext('2d');
  x.fillStyle = '#1d3c8f'; x.fillRect(0, 0, 256, 176); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1;
  for (let i = 0; i <= 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 176); x.stroke(); } for (let i = 0; i <= 176; i += 16) { x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
  x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(92, 22, 72, 132); x.strokeRect(104, 40, 48, 30); x.beginPath(); x.moveTo(104, 84); x.lineTo(152, 84); x.moveTo(104, 98); x.lineTo(140, 98); x.stroke();
  x.strokeStyle = '#f4b740'; x.lineWidth = 3; x.beginPath(); x.moveTo(30, 40); x.lineTo(30, 70); x.moveTo(22, 40); x.lineTo(80, 40); x.moveTo(22, 70); x.lineTo(80, 70); x.moveTo(184, 120); x.lineTo(236, 120); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function lobe(k, x, z, r) {                                                                         // 景色を載せる、もう 1 つの浮き島
  k.add(new THREE.ConeGeometry(r, r * 1.15, 7, 2), ROCK, [x, -r * .58 - .15, z], [PI, .9, 0], [1, 1, 1.15]);
  k.add(cylY(r * .94, r, .5, 9), FLOOR, [x, .1, z], [0, .2, 0], [1, 1, 1.15], true);
}
const WORLDS = [
  // 01 工房の星: 工房の建物、かみ合って回る歯車、宙に浮く設計図
  (k, g) => {
    lobe(k, -11, 11.5, 6.4);
    const brass = lit(0xf4b740, .2), iron = new THREE.MeshStandardMaterial({ color: 0x3a2f4a, metalness: .6, roughness: .45 });
    k.add(box(5, 4.2, 6.4), iron, [-12, 2.4, 12.5], Z0, ONE, true);
    [-2.1, 0, 2.1].forEach((dz) => k.add(new THREE.CylinderGeometry(1.25, 1.25, 5, 3).rotateZ(PI / 2), ROOF, [-12, 4.9, 12.5 + dz], [-PI / 2, 0, 0], [1, 1, .62], true));
    [-1.8, 0, 1.8].forEach((dz) => { k.add(plane(1.0, 1.5), WIN, [-9.48, 2.6, 12.5 + dz], [0, PI / 2, 0]); k.add(box(.04, 1.5, .06), iron, [-9.46, 2.6, 12.5 + dz]); });
    k.add(cylY(.42, .55, 5.2, 10), iron, [-13.4, 6.6, 14.6], Z0, ONE, true); k.add(cylY(.58, .58, .3, 10), brass, [-13.4, 9.2, 14.6]);
    const smoke = glow(0xffc070, 2.6, .55); smoke.position.set(-13.4, 10.4, 14.6); g.add(smoke); anim.push((dt, t) => { smoke.position.y = 10.4 + (t * .5 % 1) * 2.2; smoke.material.opacity = .55 * (1 - (t * .5 % 1)); smoke.scale.setScalar(2 + (t * .5 % 1) * 2.4); });
    [[3.0, 12, -15.2, 9.4, 14.6, .22], [1.9, 9, -15.2, 6.25, 10.6, -.2933], [1.2, 7, -15.2, 8.85, 8.6, .3771]].forEach((d) => {
      const m = new THREE.Mesh(gearGeo(d[0], d[1], .5), brass); m.position.set(d[2], d[3], d[4]); m.rotation.y = PI / 2; g.add(m); anim.push((dt) => { m.rotation.x += dt * d[5]; });
    });
    k.add(box(.5, 9.4, .5), iron, [-15.6, 4.7, 14.6], Z0, ONE, true); k.add(box(.4, 6.2, .4), iron, [-15.6, 3.1, 10.6], Z0, ONE, true); k.add(box(.3, 8.8, .3), iron, [-15.6, 4.4, 8.6]);
    const tex = gridTex();
    [[-6.6, 7.4, 16.5, .3], [-9.5, 10.2, 19, -.2], [-5.2, 4.6, 19.5, .5]].forEach((d, n) => {
      const m = new THREE.Mesh(plane(3.4, 2.34), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: .92, side: THREE.DoubleSide, fog: false })); m.position.set(d[0], d[1], d[2]); m.rotation.set(0, PI / 2 + d[3], .08 * (n - 1)); g.add(m);
      anim.push((dt, t) => { m.position.y = d[1] + Math.sin(t * .7 + n * 2) * .35; m.rotation.y = PI / 2 + d[3] + Math.sin(t * .4 + n) * .12; });
    });
    const pl = new THREE.PointLight(0xffb44a, 60, 34, 2); pl.position.set(-8, 6, 12); g.add(pl);
    const aura = glow(0xffa030, 40, .09); aura.position.set(-17, 7, 12); g.add(aura);
  },
  // 02 おもちゃ箱の星: 色とりどりの家、積み木、風車、風船
  (k, g) => {
    lobe(k, -11, 11.5, 6.6);
    const cols = [0xb79bff, 0x8fe3d0, 0xff9a4e, 0xffd94a], roofs = [0xff5a4e, 0x4f8bff, 0x37c871, 0xff5fa2];
    [[-8.6, 8.4, 2.0, 2.2], [-12.4, 10.6, 2.6, 3.2], [-8.9, 12.4, 2.2, 2.6], [-12.2, 14.6, 2.0, 2.0]].forEach((d, n) => {
      const w = d[2], h = d[3];
      k.add(box(w, h, w), lit(cols[n], .34), [d[0], .35 + h / 2, d[1]], [0, .15 * (n - 1.5), 0], ONE, true);
      k.add(new THREE.ConeGeometry(w * .86, w * .8, 4), lit(roofs[n], .4), [d[0], .35 + h + w * .4, d[1]], [0, PI / 4 + .15 * (n - 1.5), 0], ONE, true);
      k.add(plane(w * .3, h * .42), WIN, [d[0] + w / 2 + .02, .35 + h * .24, d[1]], [0, PI / 2, 0]); k.add(plane(w * .26, w * .26), WIN, [d[0] + w / 2 + .02, .35 + h * .72, d[1] + w * .22], [0, PI / 2, 0]);
    });
    [[0xff5a4e, 1.5, 0], [0x4f8bff, 1.2, .4], [0xffd94a, .9, -.3]].reduce((y, d) => { k.add(box(d[1], d[1], d[1]), lit(d[0], .4), [-8.2, y + d[1] / 2, 16.4], [0, d[2], 0], ONE, true); return y + d[1]; }, .35);
    k.add(cylY(.07, .07, 6.4, 6), STEEL, [-7.4, 3.5, 6.2]);
    const wheel = new THREE.Group(); [0xff5a4e, 0xffd94a, 0x37c871, 0x4f8bff, 0xff5fa2, 0xb79bff].forEach((c, n) => { const b = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.9, 3).translate(0, 1.0, 0), lit(c, .55)); b.rotation.z = n * PI / 3; wheel.add(b); });
    wheel.position.set(-7.3, 6.7, 6.2); wheel.rotation.y = PI / 2; g.add(wheel); anim.push((dt) => { wheel.rotation.x += dt * 1.4; });
    [[0xff5fa2, -10.5, 8.6, 9.5], [0xffd94a, -9.2, 10.2, 13.2], [0x4f8bff, -12, 11.4, 12], [0x8fe3d0, -7.6, 9.4, 15.8], [0xff9a4e, -11.2, 12.6, 16]].forEach((d, n) => {
      const grp = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(.78, 16, 12), lit(d[0], .6)); b.scale.y = 1.2; grp.add(b);
      const str = new THREE.Mesh(cylY(.015, .015, 3.4, 4), new THREE.MeshBasicMaterial({ color: 0xdfe8ff })); str.position.y = -2.6; grp.add(str);
      grp.position.set(d[1], d[2], d[3]); g.add(grp); anim.push((dt, t) => { grp.position.y = d[2] + Math.sin(t * .9 + n * 1.7) * .45; grp.rotation.z = Math.sin(t * .6 + n) * .08; });
    });
    const pl = new THREE.PointLight(0xffe7a0, 80, 36, 2); pl.position.set(-7, 7, 11.5); g.add(pl);
    const aura = glow(0x5fd0ff, 48, .17); aura.position.set(-14, 7, 11); g.add(aura);
  },
  // 03 ステージの星: 丸い舞台、電球のアーチ、スピーカー、ゆれるスポットライト、舞台に立つニコ
  (k, g) => {
    lobe(k, -11, 11.5, 6.6);
    const pink = lit(0xff5fa2, .7), lamp = new THREE.MeshBasicMaterial({ color: 0xfff1b8 });
    k.add(cylY(4.5, 4.8, .9, 28), BODY2, [-11, .8, 11.5], Z0, ONE, true); k.add(new THREE.TorusGeometry(4.55, .07, 6, 64), pink, [-11, 1.27, 11.5], [PI / 2, 0, 0]);
    k.add(new THREE.TorusGeometry(5.0, .14, 8, 40, PI), STEEL, [-12.6, 1.2, 11.5], [0, PI / 2, 0]); k.add(new THREE.TorusGeometry(5.5, .1, 8, 40, PI), STEEL, [-12.6, 1.2, 11.5], [0, PI / 2, 0]);
    for (let n = 0; n <= 14; n++) { const a = n / 14 * PI; k.add(ball(.17, 8, 6), lamp, [-12.45, 1.2 + Math.sin(a) * 5.25, 11.5 + Math.cos(a) * 5.25]); const gl = glow(0xffd86b, .9, .7); gl.position.set(-12.4, 1.2 + Math.sin(a) * 5.25, 11.5 + Math.cos(a) * 5.25); g.add(gl); }
    [6.9, 16.1].forEach((z) => { [0, 1, 2].forEach((n) => { k.add(box(1.3, 1.25, 1.3), BODY2, [-9.4, 1.9 + n * 1.3, z], Z0, ONE, true); k.add(new THREE.CircleGeometry(.42, 20), STEEL, [-8.74, 1.9 + n * 1.3, z], [0, PI / 2, 0]); k.add(new THREE.TorusGeometry(.42, .04, 6, 24), pink, [-8.73, 1.9 + n * 1.3, z], [0, PI / 2, 0]); }); });
    [[0xfff1b8, 8.6, .9], [0x5cc8ff, 11.5, 1.3], [0xff5fa2, 14.4, 1.1]].forEach((d, n) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(2.3, 13, 24, 1, true).translate(0, -6.5, 0), beamMat(d[0], .17)); c.position.set(-11.6, 13.4, d[1]); g.add(c);
      anim.push((dt, t) => { c.rotation.x = Math.sin(t * d[2] + n * 2) * .34; c.rotation.z = Math.cos(t * d[2] * .7 + n) * .12 - .1; });
    });
    const tex = new THREE.TextureLoader().load('/apps/assets/niko/hero.webp'); tex.colorSpace = THREE.SRGBColorSpace;
    const niko = new THREE.Mesh(plane(5.4, 5.98), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .05, fog: false })); niko.position.set(-11, 4.2, 11.5); niko.rotation.y = PI / 2; g.add(niko);
    anim.push((dt, t) => { niko.position.y = 4.2 + Math.sin(t * 1.6) * .08; });
    const pl = new THREE.PointLight(0xff5fa2, 90, 36, 2); pl.position.set(-8, 6, 11.5); g.add(pl); const pl2 = new THREE.PointLight(0x5cc8ff, 60, 30, 2); pl2.position.set(-8, 3, 16); g.add(pl2);
    const aura = glow(0xa040ff, 50, .2); aura.position.set(-15, 7, 11.5); g.add(aura);
  }
];
// 駅のうしろに浮かぶ、その星の本体 (駅は、星のふちに建っている)。色と飾りは星ごと
const STAR = [
  { c: 0x1d3c8f, e: 0x0b1c50, rim: 0x6fa0ff, deco: 'grid' },     // 01 工房: 設計図の線が走る
  { c: 0x1f9a5c, e: 0x0a3f2a, rim: 0x8fe6ff, deco: 'dots' },     // 02 おもちゃ箱: 色とりどりの粒
  { c: 0x6a2bb0, e: 0x2a0a56, rim: 0xff7ad0, deco: 'ring' }      // 03 ステージ: 光の輪
];
function starBody(g, o) {
  const R = 40, grp = new THREE.Group(); grp.position.set(-64, -36, 2);
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 4), new THREE.MeshStandardMaterial({ color: o.c, emissive: o.e, emissiveIntensity: .3, roughness: .85, metalness: .05, flatShading: true }));
  const rim = new THREE.Mesh(new THREE.SphereGeometry(R * 1.045, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { uC: { value: new THREE.Color(o.rim) } },
    vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uC; varying vec3 vN; void main(){ float f = pow(1. - abs(vN.z), 2.4); gl_FragColor = vec4(uC * f * .55, 1.); }' }));
  grp.add(body, rim);
  if (o.deco === 'grid') {
    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.SphereGeometry(R * 1.004, 24, 16)), new THREE.LineBasicMaterial({ color: 0xbfd6ff, transparent: true, opacity: .2 })); grp.add(wire);
    anim.push((dt) => { wire.rotation.y += dt * .02; });
  } else if (o.deco === 'dots') {
    const cols = [0xff5a4e, 0xffd94a, 0x4f8bff, 0xff5fa2, 0xb79bff, 0xffffff], dots = new THREE.Group();
    for (let n = 0; n < 70; n++) { const a = Math.random() * PI * 2, b = Math.acos(1 - Math.random() * .9), m = new THREE.Mesh(n % 3 ? new THREE.SphereGeometry(.5 + Math.random() * .7, 8, 6) : new THREE.ConeGeometry(.7, 1.8, 5), new THREE.MeshStandardMaterial({ color: cols[n % 6], emissive: cols[n % 6], emissiveIntensity: .45, flatShading: true })); m.position.setFromSphericalCoords(R + .5, b, a); m.lookAt(0, 0, 0); m.rotateX(-PI / 2); dots.add(m); }
    grp.add(dots); anim.push((dt) => { dots.rotation.y += dt * .015; });
  } else {
    [[1.28, 1.42, 0xff7ad0, .22], [1.5, 1.54, 0xfff1b8, .3]].forEach((r) => { const m = new THREE.Mesh(new THREE.RingGeometry(R * r[0], R * r[1], 96), new THREE.MeshBasicMaterial({ color: r[2], transparent: true, opacity: r[3], side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.set(1.25, .25, 0); grp.add(m); anim.push((dt) => { m.rotation.z += dt * .05; }); });
  }
  g.add(grp);
}
STOPS.forEach((st, i) => {
  st.d = st.u * L0;
  const g = new THREE.Group(), p = new THREE.Vector3(), q = new THREE.Vector3(), col = new THREE.Color(st.color);
  const cMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .38, metalness: .5, roughness: .4 }), eMat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .75 });
  frame(st.d - 9, p); frame(st.d - 8, q); g.position.copy(p); g.lookAt(q); scene.add(g);
  const k = new Kit();
  if (st.href) {
    // 浮き島 (下は岩、ところどころに光る結晶)
    k.add(new THREE.ConeGeometry(9, 9, 7, 2), ROCK, [-2.2, -4.95, 0], [PI, .4, 0], [.62, 1, 1.75]);
    k.add(new THREE.ConeGeometry(3.2, 5, 5, 1), ROCK, [-5.2, -3.4, 8], [PI, 1, 0], ONE); k.add(new THREE.ConeGeometry(2.6, 4, 5, 1), ROCK, [1.6, -3.0, -9], [PI, 2, 0], ONE);
    [[-4.5, -2.6, 3], [0.5, -3.4, -4], [-3, -5.5, -7], [-1.2, -4.4, 9]].forEach((c, j) => k.add(new THREE.ConeGeometry(.22, 1.1 + j * .2, 5, 1), cMat, c, [PI, j, 0]));
    // ホーム
    k.add(box(3.3, .9, 26), FLOOR, [-3.2, .36, 0], Z0, ONE, true);
    k.add(box(.14, .03, 26), cMat, [-1.68, .82, 0]);
    for (let z = -12.4; z <= 12.4; z += .8) k.add(box(.28, .02, .5), TRIM, [-2.15, .82, z]);              // 黄色い点字ブロック
    // 屋根と柱
    k.add(box(3.7, .1, 15), BODY, [-3.4, 4.42, 0], [0, 0, -.08], ONE, true); k.add(box(.05, .1, 15), cMat, [-1.57, 4.52, 0]);
    [-6.5, -2.2, 2.2, 6.5].forEach((z) => { k.add(cylY(.07, .09, 3.6, 8), STEEL, [-4.3, 2.6, z]); k.add(box(1.9, .06, .06), STEEL, [-3.4, 4.1, z], [0, 0, -.5]); k.add(cylY(.012, .012, .5, 5), STEEL, [-2.6, 4.1, z]); k.add(dome(.16), BODY2, [-2.6, 3.86, z]); k.add(ball(.09), WIN, [-2.6, 3.82, z]); });
    // 駅舎
    k.add(box(1.9, 2.6, 4.2), BODY, [-4.1, 2.1, -9.6], Z0, ONE, true);
    k.add(new THREE.CylinderGeometry(1.5, 1.5, 4.5, 3).rotateX(PI / 2), ROOF, [-4.1, 3.75, -9.6], [0, 0, PI / 6 + PI], [1, .45, 1], true);
    [-10.8, -8.4].forEach((z) => { k.add(plane(.7, .8), WIN, [-3.14, 2.3, z], [0, PI / 2, 0]); k.add(box(.03, .84, .04), BODY2, [-3.13, 2.3, z]); k.add(box(.03, .04, .74), BODY2, [-3.13, 2.3, z]); });
    k.add(plane(.7, 1.5), BODY2, [-3.14, 1.56, -9.6], [0, PI / 2, 0]); k.add(plane(.4, .3), WIN, [-3.13, 2.0, -9.6], [0, PI / 2, 0]);
    // ベンチ・柵・階段
    [3.5, -3.5].forEach((z) => { k.add(box(.5, .07, 1.6), cMat, [-4.2, 1.26, z]); k.add(box(.06, .5, 1.6), STEEL, [-4.45, 1.5, z]); [-.7, .7].forEach((d) => k.add(box(.4, .44, .06), STEEL, [-4.2, 1.04, z + d])); });
    for (let z = -12.6; z <= 12.6; z += 1.4) k.add(box(.05, .8, .05), STEEL, [-4.78, 1.2, z]);
    k.add(box(.04, .04, 25.4), cMat, [-4.78, 1.6, 0]); k.add(box(.04, .04, 25.4), STEEL, [-4.78, 1.25, 0]);
    [0, 1, 2].forEach((n) => k.add(box(1.6, .28, .5), FLOOR, [-3.2, .14 + n * .28 - .28 + .28 * 0, 13.3 + (2 - n) * .5 - .5], Z0, [1, 1, 1]));
    // 駅名標
    [2.4, 7.6].forEach((z) => k.add(cylY(.05, .05, 1.5, 6), cMat, [-2.4, 5.2, z]));
    const board = new THREE.Mesh(plane(6.4, 2.62), new THREE.MeshBasicMaterial({ map: signTex(st), color: 0xc8c8c8, fog: false })); board.position.set(-2.4, 6.6, 5); board.rotation.y = PI / 2; g.add(board);
    const back = new THREE.Mesh(plane(6.4, 2.62), BODY2); back.position.set(-2.43, 6.6, 5); back.rotation.y = -PI / 2; g.add(back);
    signs.push({ m: board, st });
    // 時計 (いまの時刻)
    k.add(cylY(.04, .04, 1.0, 6), STEEL, [-1.9, 3.95, 8.5]); k.add(cylX(.46, .1, 28), BODY2, [-1.9, 3.3, 8.5]); k.add(new THREE.TorusGeometry(.46, .03, 6, 32), cMat, [-1.84, 3.3, 8.5], [0, PI / 2, 0]);
    const face = new THREE.Mesh(new THREE.CircleGeometry(.42, 28), new THREE.MeshBasicMaterial({ color: 0x9fb2d8 })); face.position.set(-1.845, 3.3, 8.5); face.rotation.y = PI / 2; g.add(face);
    const hand = (len, w) => { const hg = box(.02, len, w); hg.translate(0, len / 2, 0); const h = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: 0x0b1432 })); h.position.set(-1.83, 3.3, 8.5); g.add(h); return h; };
    clocks.push({ h: hand(.22, .05), m: hand(.34, .035) });
    // あかり
    [-6.5, -2.2, 2.2, 6.5].forEach((z, n) => { const l = glow(col, 1.25, .85); l.position.set(-2.6, 3.8, z); g.add(l); const spill = new THREE.Mesh(plane(3, 3), new THREE.MeshBasicMaterial({ map: glowTex, color: col, transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending })); spill.rotation.x = -PI / 2; spill.position.set(-2.7, .83, z); g.add(spill); });
    [-4.4, 4.4].forEach((z) => { const pl = new THREE.PointLight(col, 46, 26, 2); pl.position.set(-1.6, 3.7, z); g.add(pl); });
    const wl = glow(0xffe2a0, 2.2, .5); wl.position.set(-3.0, 2.3, -9.6); g.add(wl);
    if (WORLDS[i]) { const wk = new Kit(), wg = new THREE.Group(); WORLDS[i](wk, wg); wg.add(wk.build(eMat)); wg.scale.setScalar(1.45); wg.position.set(4.95, .5, -5.2); g.add(wg); starBody(g, STAR[i]); }
  } else {
    // 建設中: 柵・点滅する灯・まだつながっていない線路
    k.add(box(3.6, .5, .2), BODY, [0, 1.25, 14], Z0, ONE, true);
    for (let x = -1.5; x <= 1.5; x += .6) k.add(box(.3, .5, .22), TRIM, [x, 1.25, 14], [0, 0, .5], [1, .6, 1]);
    [-1.5, 1.5].forEach((x) => { k.add(box(.16, 1.5, .16), STEEL, [x, .75, 14]); const l = glow(0xff7a5a, 1.7); l.position.set(x, 1.8, 14); g.add(l); blinkers.push(l); });
    for (let n = 0; n < 7; n++) k.add(box(2.2, .09, .28), FLOOR, [Math.sin(n * 2.1) * .5, -.1 + n * .12, 18 + n * 1.6], [n * .08, n * .13, n * .06]);
    k.add(box(.1, .1, 4.5), new THREE.MeshBasicMaterial({ color: 0x8fd0ff }), [-.72, .4, 22], [.1, .2, .2]); k.add(box(.1, .1, 3.5), new THREE.MeshBasicMaterial({ color: 0x8fd0ff }), [.9, .9, 25], [-.15, -.2, .1]);
    k.add(cylY(.05, .05, 2.2, 6), STEEL, [-2.4, 1.1, 12]);
    const pl = label(STOPS[STOPS.length - 1].name, 2.6, .6, EN ? 50 : 70, '#F2F8FF'); pl.material.depthWrite = true; pl.position.set(-2.4, 2.3, 12.02); g.add(pl);
    const bk = new THREE.Mesh(plane(2.8, .8), BODY2); bk.position.set(-2.4, 2.3, 12); g.add(bk);
  }
  g.add(k.build(eMat));
  // 駅の門 (星の輪)
  const gz = st.href ? 15 : 31, gr = st.href ? 7.5 : 5;
  const gate = new THREE.Mesh(new THREE.TorusGeometry(gr, .06, 8, 96), new THREE.MeshBasicMaterial({ color: col })); gate.position.set(0, 2.4, gz); g.add(gate);
  const gate2 = new THREE.Mesh(new THREE.TorusGeometry(gr + 1.4, .025, 6, 96), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .5 })); gate2.position.copy(gate.position); g.add(gate2);
  const orb = glow(col, 1.6); gate2.add(orb); orb.position.set(gr + 1.4, 0, 0);
  const orb2 = glow(0xffffff, .9); gate2.add(orb2); orb2.position.set(-(gr + 1.4), 0, 0);
  st.gate = gate2; st.grp = g;
});
document.fonts && document.fonts.ready.then(() => signs.forEach((s) => { s.m.material.map.dispose(); s.m.material.map = signTex(s.st); }));

/* ---------- 置いた星 ---------- */
const myStars = [];
function placeStar(pos) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe9b8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.copy(pos); s.scale.setScalar(.1); s.userData.t = 0; scene.add(s); myStars.push(s);
  if (myStars.length > 1) scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([myStars[myStars.length - 2].position, pos]), new THREE.LineBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: .45 })));
  if (myStars.length === 5) { say(T.made); bell(); }
}

/* ---------- 音 (押したときだけ鳴る) ---------- */
let AC = null, master = null, sndOn = false, nbuf = null;
function audio() {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .5; master.connect(AC.destination);
    nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (AC.state === 'suspended') AC.resume();
}
function noise(t, dur, freq, q, vol) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = nbuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + .02); }
function whistle() { if (!sndOn) return; const t = AC.currentTime; [587, 740, 880].forEach((f) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * .96, t); o.frequency.linearRampToValueAtTime(f, t + .14); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.11, t + .07); g.gain.setValueAtTime(.11, t + .75); g.gain.exponentialRampToValueAtTime(.001, t + 1.4); o.connect(g).connect(master); o.start(t); o.stop(t + 1.45); }); noise(t, 1.2, 2600, .8, .05); }
function chuff() { if (!sndOn) return; noise(AC.currentTime, .16, 520, .9, .22); }
function bell() { if (!sndOn) return; const t = AC.currentTime; [1320, 1980, 2640].forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.12 / (i + 1), t); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); o.connect(g).connect(master); o.start(t); o.stop(t + 1.55); }); }
$('snd').addEventListener('click', () => { sndOn = !sndOn; if (sndOn) { audio(); bell(); } $('snd').textContent = sndOn ? T.on : T.off; $('snd').setAttribute('aria-pressed', sndOn); });

/* ---------- 画面の文字 ---------- */
function say(t) { $('say').textContent = t; }
const card = $('card'); let shown = -1;
function showCard(i) {
  if (i === shown) return; shown = i;
  if (i < 0) { card.classList.remove('on'); return; }
  const st = STOPS[i]; document.documentElement.style.setProperty('--sc', st.color);
  $('c-no').textContent = st.no; $('c-name').textContent = st.name; $('c-desc').textContent = st.desc;
  const go = $('c-go'); go.hidden = !st.href; go.textContent = st.go + ' ▶'; go.href = st.href || '#';
  const also = $('c-also'); if (also) { also.hidden = !st.also; if (st.also) { also.textContent = st.also.text; also.href = st.also.href; } }
  card.classList.add('on'); $('hint').classList.add('off'); $('title').classList.add('off');
}
const dotBtns = STOPS.map((st, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', st.color); b.setAttribute('aria-label', T.goTo(st)); b.innerHTML = '<i></i>'; b.addEventListener('click', () => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * i / (STOPS.length - 1), behavior: REDUCED ? 'auto' : 'smooth' })); $('dots').appendChild(b); return b; });

/* ---------- 進み方 ---------- */
const HS = STOPS[Math.max(0, Math.min(STOPS.length - 2, +(window.__tl3d || {}).stop || 0))];     // 枠の中で見せる駅
let dist = 5, vel = 0, target = STOPS[0].d, arrivedAt = -1, wasArrived = false, look = 0, phi = 0, lastQ = 0, intro = 1;
let px = 0, py = 0, tx = 0, ty = 0;
function scrollTarget() {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), f = Math.min(1, Math.max(0, scrollY / max)) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(f)), k = f - i;
  return STOPS[i].d + (STOPS[i + 1].d - STOPS[i].d) * k;
}
let idleT;
addEventListener('scroll', () => {
  if (HERO) return;
  target = scrollTarget(); clearTimeout(idleT); if (scrollY > 8) $('title').classList.add('off');
  idleT = setTimeout(() => { let best = 0; STOPS.forEach((s, i) => { if (Math.abs(s.d - target) < Math.abs(STOPS[best].d - target)) best = i; }); target = STOPS[best].d; }, 260);
}, { passive: true });
addEventListener('keydown', (e) => { const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (!d || HERO) return; let cur = 0; STOPS.forEach((s, i) => { if (Math.abs(s.d - target) < Math.abs(STOPS[cur].d - target)) cur = i; }); const n = Math.max(0, Math.min(STOPS.length - 1, cur + d)); dotBtns[n].click(); e.preventDefault(); });
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
function onTilt(e) { if (e.gamma == null) return; tx = Math.max(-1, Math.min(1, e.gamma / 26)); ty = Math.max(-1, Math.min(1, (e.beta - 50) / 26)); }
if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
  $('tilt').hidden = false;
  $('tilt').addEventListener('click', () => DeviceOrientationEvent.requestPermission().then((r) => { if (r === 'granted') { addEventListener('deviceorientation', onTilt, { passive: true }); $('tilt').hidden = true; } }).catch(() => {}));
} else addEventListener('deviceorientation', onTilt, { passive: true });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let downXY = null;
canvas.addEventListener('pointerdown', (e) => { downXY = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (!downXY || Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) > 10) return;
  const rc = canvas.getBoundingClientRect(); ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1); ray.setFromCamera(ndc, camera);
  if (ray.intersectObject(train, true).length) { for (let i = 0; i < 10; i++) setTimeout(() => puff(1.5), i * 45); whistle(); say(T.toot); return; }
  placeStar(ray.ray.origin.clone().addScaledVector(ray.ray.direction, 26 + Math.random() * 10));
});

/* ---------- 描画 ---------- */
const composer = new EffectComposer(renderer), bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .6, .5, .5);
composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
let useBloom = true, portrait = false, baseFov = 52;
function resize() {
  const w = VW(), h = VH(); portrait = w / h < .9;
  renderer.setPixelRatio(DPR); renderer.setSize(w, h, false); composer.setPixelRatio(DPR); composer.setSize(w, h);
  camera.aspect = w / h; baseFov = portrait ? 74 : 52; camera.fov = baseFov; camera.updateProjectionMatrix(); starMat.uniforms.uPx.value = DPR * (portrait ? .8 : 1);
}
addEventListener('resize', resize); resize();

const P = new THREE.Vector3(), S = new THREE.Vector3(), A = new THREE.Vector3(), camP = new THREE.Vector3(), camL = new THREE.Vector3(), curL = new THREE.Vector3(), iP = new THREE.Vector3(), iL = new THREE.Vector3();
function place(dt) {
  cars.forEach((c) => { frame(dist + c.off - 1.2, P); frame(dist + c.off + 1.2, A); c.g.position.copy(P).lerp(A, .5); c.g.lookAt(A); });
  wheels.forEach((w) => { w.rotation.x += vel * dt / w.userData.r; });
  phi += vel * dt / AXY;
  rods.forEach((r) => {
    const a = phi + (r.sd > 0 ? 0 : PI / 2), y = AXY + CR * Math.cos(a), z = CR * Math.sin(a);
    r.side.position.y = y; r.side.position.z = .85 + z;
    const dy = .64 - y, dz = Math.sqrt(MAINL * MAINL - dy * dy);
    r.main.position.y = y; r.main.position.z = .85 + z; r.main.rotation.x = -Math.asin(dy / MAINL); r.ch.position.z = .85 + z + dz;
  });
}
function cam(dt, first) {
  { const dd = HERO ? HS.d : dist; let bw = 0, bi = -1; for (let i = 0; i < SKY.length; i++) { const w = 1 - Math.min(1, Math.abs(dd - STOPS[i].d) / 46); if (w > bw) { bw = w; bi = i; } } skyC.copy(SKY0); if (bi >= 0) skyC.lerp(SKY[bi], bw * bw * (3 - 2 * bw)); scene.background.copy(skyC); scene.fog.color.copy(skyC); }
  const T = frame(HERO ? HS.d : dist, P, S), k = HERO ? 1 : look;                                       // カメラは進行方向の左。右にホームが見える
  const back = portrait ? 16 : 11, side = portrait ? 5.2 : 8.5, high = portrait ? 5.4 : 3.5, ahead = portrait ? 1.5 : 4;
  camP.copy(P).addScaledVector(T, -back * (1 - k) - (HERO ? 4.5 : 2) * k).addScaledVector(S, -(side + (portrait ? 17 : HERO ? (TL.far || 3.5) : 10) * k)).addScaledVector(UP, high + .4 * k);
  camL.copy(P).addScaledVector(T, ahead * (1 - k) - (HERO ? 4.2 : 2.2) * k).addScaledVector(UP, 1.7 + 1.4 * k - (portrait ? 3.4 + 2.6 * k : 2.6 * k) + (HERO ? TL.up || 0 : 0)).addScaledVector(S, 1.5 * k);
  if (intro > 0) {                                                             // はじまり: 前照灯を正面から見て、後ろへ回り込む
    const e = intro * intro * (3 - 2 * intro);
    iP.copy(P).addScaledVector(T, 13).addScaledVector(S, -2.6).addScaledVector(UP, 1.3); iL.copy(P).addScaledVector(T, 2).addScaledVector(UP, 2.0 - (portrait ? 1.5 : 0));
    camP.lerp(iP, e); camL.lerp(iL, e);
  }
  const sway = REDUCED ? 0 : 1;
  camP.addScaledVector(S, px * 1.6 + Math.sin(time * .5) * .25 * sway).addScaledVector(UP, -py * 1.0 + Math.sin(time * .37) * .15 * sway);
  const a = first ? 1 : 1 - Math.exp(-dt * 3.0);
  camera.position.lerp(camP, a); curL.lerp(camL, a); camera.lookAt(curL);
  const f = baseFov + Math.min(9, Math.abs(vel) * .32); if (Math.abs(f - camera.fov) > .05) { camera.fov += (f - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
}
let last = performance.now(), time = 0, fpsN = 0, fpsT = 0, lowHits = 0;
let vis = true;                                                                // 枠が画面の外にあるあいだは、描かない
if (HERO) { new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(canvas); new ResizeObserver(() => resize()).observe(canvas); }
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; if (vis) { advance(dt); draw(dt); }
  requestAnimationFrame(tick);
}
let left = 0, leaving = 0;
// 駅の案内を押したら、列車が発車し、駅名の幕が出てからページを移る
$('c-go').addEventListener('click', (e) => {
  const st = STOPS[shown]; if (!st || !st.href || !window.__tlVeil || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault(); if (leaving) return; leaving = 1;
  say(T.to(st)); target = dist + 45;
  setTimeout(() => window.__tlVeil.depart(st, () => { location.href = st.href; }), 520);
});
// 戻るボタンで帰ってきたら、幕を外して駅に戻す
addEventListener('pageshow', (e) => { if (!e.persisted || !leaving) return; leaving = 0; window.__tlVeil.clear(); target = scrollTarget(); let best = 0; STOPS.forEach((s, i) => { if (Math.abs(s.d - target) < Math.abs(STOPS[best].d - target)) best = i; }); dist = target = STOPS[best].d; vel = 0; });
function advance(dt) {
  time += dt;
  if (intro > 0) intro = Math.max(0, intro - dt / 4.2);
  // 列車: 目的の位置へ、加速と減速をつけて進む
  const hold = intro > .55 ? 0 : 1, gap = (target - dist) * hold, want = Math.max(-26, Math.min(26, gap * 1.4)); vel += (want - vel) * Math.min(1, dt * 2.2); dist += vel * dt;
  const near = STOPS.findIndex((s) => Math.abs(s.d - dist) < .5), arrived = near >= 0 && Math.abs(vel) < .7 && Math.abs(target - STOPS[near].d) < .5;
  if (arrived && !wasArrived) { arrivedAt = near; say(STOPS[near].href ? T.arrived(STOPS[near]) : T.ahead); showCard(near); bell(); for (let i = 0; i < 6; i++) setTimeout(() => puff(.8), i * 70); for (let i = 0; i < 5; i++) setTimeout(steam, i * 90); dotBtns.forEach((b, j) => b.classList.toggle('on', j === near)); }
  if (!arrived && wasArrived) { showCard(-1); const nx = STOPS.find((s) => (target > dist ? s.d > dist + 1 : s.d < dist - 1)); if (!leaving) say(nx && nx.href ? T.next(nx) : T.depart); whistle(); for (let i = 0; i < 7; i++) setTimeout(steam, i * 80); dotBtns.forEach((b) => b.classList.remove('on')); }
  if (intro > 0 && intro < .55 && !left) { left = 1; say(T.next(STOPS[0])); for (let i = 0; i < 7; i++) setTimeout(steam, i * 80); }
  wasArrived = arrived;
  look += ((arrived ? 1 : 0) - look) * Math.min(1, dt * 1.5);
  px += (tx - px) * Math.min(1, dt * 3); py += (ty - py) * Math.min(1, dt * 3);
  place(dt); cam(dt);
  // 煙: 走っているときは動輪の回転に合わせて吐く
  const q = Math.floor(phi / (PI / 2));
  if (q !== lastQ && Math.abs(vel) > .8) { lastQ = q; puff(Math.min(.6, Math.abs(vel) * .03)); chuff(); }
  puffT -= dt; if (puffT <= 0) { if (Math.abs(vel) <= .8) puff(); puffT = .55; }
  puffs.forEach((s) => { if (!s.visible) return; const u = s.userData; u.life -= dt / u.max; if (u.life <= 0) { s.visible = false; return; } s.position.addScaledVector(u.v, dt); u.v.multiplyScalar(1 - dt * .5); const k = 1 - u.life; s.scale.setScalar(u.sc * (.6 + k * 3.4)); s.material.opacity = .34 * u.life * Math.min(1, k * 8); });
  myStars.forEach((s) => { s.userData.t = Math.min(1, s.userData.t + dt * 3); s.scale.setScalar(1.5 * s.userData.t * (1 + .15 * Math.sin(time * 3 + s.position.x))); });
  STOPS.forEach((s) => { s.gate.rotation.z += dt * .25; }); animT += dt; for (let i = 0; i < anim.length; i++) anim[i](dt, animT);
  blinkers.forEach((b, i) => { b.material.opacity = (Math.sin(time * 4 + i * PI) > 0) ? 1 : .15; });
  const d = new Date(), mm = d.getMinutes() + d.getSeconds() / 60, hh = (d.getHours() % 12) + mm / 60; clocks.forEach((c) => { c.m.rotation.x = -mm / 60 * PI * 2; c.h.rotation.x = -hh / 12 * PI * 2; });
  cars[0].g.userData.fire.intensity = 6 + Math.sin(time * 11) * 1.2 + Math.sin(time * 23) * .8;
  beam.material.uniforms.uA.value = .075 + .015 * Math.sin(time * 9);
  planet.rotation.y += dt * .01;
  // 流れ星
  shootT -= dt;
  if (shootT <= 0 && !REDUCED) { shootT = 5 + Math.random() * 7; shootLife = 1; camera.getWorldDirection(A); shoot.position.copy(camera.position).addScaledVector(A, 150).addScaledVector(UP, 40 + Math.random() * 40); shoot.position.x += (Math.random() - .5) * 160; shootV.set(-60 - Math.random() * 40, -34, 0); shoot.material.rotation = Math.atan2(shootV.y, shootV.x) + PI; shoot.visible = true; }
  if (shootLife > 0) { shootLife -= dt / .9; shoot.position.addScaledVector(shootV, dt); shoot.material.opacity = Math.max(0, Math.sin(shootLife * PI)) * .9; if (shootLife <= 0) shoot.visible = false; }
  starMat.uniforms.uT.value = REDUCED ? 0 : time;
}
function draw(dt) {
  if (useBloom) composer.render(dt); else renderer.render(scene, camera);
  // 滑らかさを測る。足りなければ、にじみを切り、解像度を下げる
  fpsN++; fpsT += dt;
  if (fpsT >= 1) { const f = Math.round(fpsN / fpsT); $('fps').textContent = f + 'fps' + (useBloom ? '' : T.light); if (f < 38 && time > 3) { if (++lowHits >= 2) { if (useBloom) useBloom = false; else if (DPR > 1) { DPR = Math.max(1, DPR - .5); resize(); } lowHits = 0; } } else lowHits = 0; fpsN = 0; fpsT = 0; window.__fps = f; }
}
const AT = new URLSearchParams(location.search).get('at');
if (AT != null && STOPS[+AT]) { dist = target = STOPS[+AT].d; look = 1; intro = 0; $('title').classList.add('off'); }
if (new URLSearchParams(location.search).get('intro') === '0' || REDUCED) intro = 0;
if (HERO) { intro = 0; left = 1; target = HS.d; dist = AT != null ? target : target - 42; say(T.soon(HS)); }
place(0); cam(0, true); curL.copy(camL);
requestAnimationFrame((t) => { last = t; tick(t); });
window.__lab = { get dist() { return dist; }, get arrived() { return arrivedAt; }, get calls() { return renderer.info.render.calls; }, STOPS,
  run(sec) { for (let i = 0; i < sec * 60; i++) advance(1 / 60); renderer.info.autoReset = false; renderer.info.reset(); draw(1 / 60); const c = renderer.info.render.calls; renderer.info.autoReset = true; return c; } };
