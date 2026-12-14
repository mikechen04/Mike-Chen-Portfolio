// The 3D drive. `d` is distance along the road in metres (world z = -d), x is sideways.
import * as THREE from 'three';
import { Reflector } from '../vendor/Reflector.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { cafeSign, cafeWindow, canvasTexture } from './cafe.js';

const { sin, cos, abs, min, max, PI, floor } = Math;
const lerp = (a, b, k) => a + (b - a) * k;
const S = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ── The shape of the land ── */
const roadX = d => 9 * sin((d - 50) * .017) * S(50, 110, d) * (1 - S(440, 500, d));
const roadY = d => 2.4 * sin((d - 50) * .024) * S(50, 110, d) * (1 - S(425, 485, d));
const bump = (x, d) => .5 + .25 * sin(x * .055 + d * .021) + .25 * sin(d * .047 - x * .03 + 2);
const groundY = (off, d) => roadY(d)
  + S(lerp(34, 18, S(40, 90, d)), 95, abs(off)) * (6 + 20 * bump(off, d)) * (1 - S(470, 525, d))
  - S(534, 548, d) * 9;

/* ── Colours through the night: sunset, dusk, night, sunrise ── */
const C = h => new THREE.Color(h);
const SKY = {
  top:   ['#3f5587', '#262d5e', '#090e2c', '#5585ba'].map(C),
  mid:   ['#8c80a8', '#5d4a82', '#161d48', '#b3bdd2'].map(C),
  hor:   ['#f79a78', '#dc6f78', '#39407a', '#ffc79c'].map(C),
  lit:   ['#ffd45e', '#f58d7c', '#3c467e', '#fff0cc'].map(C),
  shade: ['#c4687f', '#59427a', '#1b2250', '#d7939f'].map(C),
  fog:   ['#a97a94', '#69507f', '#1d2450', '#d9b3ae'].map(C),
  key:   ['#ffc49a', '#e08a9c', '#7f8fe0', '#ffd9b0'].map(C),
  hemi:  ['#a9b2e6', '#7a76c2', '#4c5ab0', '#d8dcf2'].map(C),
  low:   ['#6b4a66', '#42315c', '#1c2148', '#96707a'].map(C),
};
const POWER = [1.9, 1.5, .75, 2.2];
const NIGHT = [.25, .75, 1, .1];

/* ── Billboards ── */
// In road order. Each shows previews/<name>.webp, a 2:1 screenshot of the project. They spread evenly over 315 m.
const boards = ['circle', 'island', 'deranker', 'anime', 'compat', 'bba', 'gacha', 'mikebot', 'video'].map((name, i, all) => ({ name, d: 92 + i * 315 / (all.length - 1), side: i % 2 ? -1 : 1 }));

/* ── Where the car and camera are at each stop ──
   car: [d, off]   cam and look: [d, x, height]   t: time of night, 0 to 3
   tall: where to look instead on portrait screens, where the panel sits below the view */
const STOPS = {
  hero:    { car: [13, -1.2], cam: [-15, -3, 2.1], look: [20, 4.5, 5.6], tall: [24, 10.5, 8], t: 0 },
  about:   { car: [17, -1.2], cam: [-1, 1, 2.6], look: [26, 8.5, 3.6], tall: [26, 15, -2.5], t: .15 },
  menu:    { car: [30, 1.8], cam: [9, 4, 2.4], look: [24, 22, 3.2], tall: [24, 16, -1], t: .5 },
  stars:   { car: [446, 1.8], cam: [434, -.5, 1.8], look: [480, 0, 17], tall: [480, 0, 17], t: 2 },
  contact: { car: [519, 5], cam: [503, -2, 4.2], look: [600, 11, 8], tall: [600, 36, -11], t: 3 },
};
boards.forEach((b, i) => {
  STOPS[b.name] = { car: [b.d - 16, 1.8], cam: [b.d - 27, b.side > 0 ? -1 : 5.5, 2.9], look: [b.d, b.side * 4.2, 4.1], tall: [b.d, b.side * 11, -2.6], t: lerp(.7, 2, min(1, i / 5)) };
});

const NOISE = `
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }`;

export function createWorld(canvas, { reduced }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let quality = 1; // lowered on slower machines
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, .1, 4000);
  scene.fog = new THREE.Fog('#fff', 45, 260);
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 2), key = new THREE.DirectionalLight('#fff', 2);
  scene.add(hemi, key, key.target);

  /* ── Small builders ── */
  const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...o });
  const add = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const box = (p, w, h, d, mat, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const group = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); return g; };
  const mesh3 = (pos, uv, idx, col) => {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(pos, 3)); if (uv) g.setAttribute('uv', f(uv, 2)); if (col) g.setAttribute('color', f(col, 3));
    if (idx) { g.setIndex(idx); g.computeVertexNormals(); } return g;
  };
  const glowTex = canvasTexture(128, 128, g => {
    const k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    k.addColorStop(0, '#ffff'); k.addColorStop(.18, '#fffb'); k.addColorStop(.5, '#fff2'); k.addColorStop(1, '#fff0');
    g.fillStyle = k; g.fillRect(0, 0, 128, 128);
  });
  const glows = [];
  const glow = (p, color, size, x, y, z, power = 1, depthTest = true) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, depthTest, transparent: true, fog: false }));
    s.position.set(x, y, z); s.scale.setScalar(size); s.userData.power = power; p.add(s); glows.push(s);
  };

  // Join a group's plain-coloured parts into one mesh, so it costs one draw call instead of dozens
  const joined = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  function flatten(root, ...skip) {
    root.updateMatrixWorld(true);
    const back = root.matrixWorld.clone().invert(), parts = [], gone = [];
    const walk = o => {
      if (skip.includes(o)) return;
      if (o.isMesh && o.material.isMeshLambertMaterial && !o.material.map && !o.material.vertexColors) {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), n = g.attributes.position.count, c = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) o.material.color.toArray(c, i * 3);
        g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(g.applyMatrix4(o.matrixWorld).applyMatrix4(back)); gone.push(o);
      }
      o.children.forEach(walk);
    };
    walk(root); gone.forEach(o => { o.removeFromParent(); o.geometry.dispose(); });
    if (parts.length) add(root, mergeGeometries(parts), joined);
  }

  /* ── Sky: painted clouds, ridges with town lights, stars, a shooting star ──
     The layered noise behind the clouds is slow, so it is drawn once into a texture and only looked up after that. */
  const AZ = 1.95; // how far round the sky the texture reaches, in radians each way
  const bakeNoise = (w, h, body) => {
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: `varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: `varying vec2 u; ${NOISE}
        float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
        float cloud(vec2 p){ vec2 w=vec2(fbm(p*1.1+2.),fbm(p*1.1+9.)); return fbm(p*vec2(1.,1.5)+w*1.5); }
        void main(){ float az=(u.x*2.-1.)*${AZ.toFixed(2)}, e=u.y; ${body} }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
    const s = new THREE.Scene(); s.add(quad); renderer.setRenderTarget(rt); renderer.render(s, camera); renderer.setRenderTarget(null); mat.dispose(); quad.geometry.dispose();
    return { value: rt.texture };
  };
  const clouds = bakeNoise(2048, 640, `vec2 p=vec2(az*1.7,e*3.4); gl_FragColor=vec4(cloud(p),cloud(p+vec2(-.07,.16)),fbm(vec2(az*2.+e*3.,e*3.-az)),n(vec2(az*9.+e*16.,e*70.-az*22.)));`);
  const ridges = bakeNoise(1024, 1, `gl_FragColor=vec4(fbm(vec2(az*3.,1.)),fbm(vec2(az*5.+4.,7.)),0.,1.);`);
  const sky = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: Object.fromEntries([['clouds', clouds], ['ridges', ridges], ...['top', 'mid', 'hor', 'lit', 'shade'].map(n => [n, { value: C('#000') }]), ...['night', 'dawn', 'coast', 'time', 'tall'].map(n => [n, { value: 0 }])]),
    vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww; gl_Position.z*=.999999; }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 top,mid,hor,lit,shade; uniform float night,dawn,coast,time,tall; uniform sampler2D clouds,ridges; ${NOISE}
      void main(){
        vec3 d=normalize(vDir); float e=d.y, az=atan(d.x,-d.z);
        vec4 bake=texture2D(clouds,vec2((az+.15*sin(time*.015))/${AZ.toFixed(2)}*.5+.5,e)); // the sway is the clouds drifting
        vec4 hills=texture2D(ridges,vec2(az/${AZ.toFixed(2)}*.5+.5,.5));
        vec3 c=mix(hor,mid,smoothstep(.0,.24,e)); c=mix(c,top,smoothstep(.16,.62,e));
        // sunrise
        float sun=max(dot(d,normalize(vec3(.02,.075,-1.))),0.);
        c+=dawn*vec3(1.,.55,.25)*(.32*pow(sun,60.)+.16*pow(sun,9.)); c=mix(c,vec3(1.,.93,.72),dawn*smoothstep(.9978,.9982,sun));
        // stars
        float ns=smoothstep(.6,1.,night);
        vec2 sp=vec2(az*60.,e*70.), id=floor(sp); float r=h(id); vec2 o=vec2(h(id+7.),h(id+3.))*.6+.2;
        float st=step(.86,r)*smoothstep(.05+(r-.86)*.7,.0,length(fract(sp)-o))*(.6+.4*sin(time*2.+r*90.));
        float milky=smoothstep(.45,.75,bake.b)*.10;
        c+=ns*smoothstep(.03,.25,e)*(st*(r-.8)*6.+milky*vec3(.6,.6,1.));
        float ph=fract(time/7.), k=floor(time/7.); vec2 u=normalize(vec2(.55,-.2));
        vec2 q=vec2(az,e)-vec2(h(vec2(k,1.))*.9-.6,.42+h(vec2(k,2.))*.2)-u*ph*3.5; float al=dot(q,u);
        c+=ns*step(ph,.12)*smoothstep(.0025,.0,abs(dot(q,vec2(-u.y,u.x))))*smoothstep(-.2,.0,al)*step(al,0.)*1.4;
        // clouds, in flat brush tones
        vec2 heap=vec2(az-.5,e-.25)/vec2(.4,.14);
        float cover=mix(.45,.61,night)+abs(e-.2)*.8+.14*smoothstep(.12,-.2,az)*(1.-night)-.36*(1.-night)*(1.-dawn)*exp(-dot(heap,heap))+tall*.5*smoothstep(.17,.28,e); // portrait: keep clouds below the text
        float v=bake.r, v2=bake.g, m=smoothstep(cover,cover+.035,v);
        float l=clamp((v-v2)*4.2+.22+e*1.5,0.,1.)+(bake.a-.5)*.24; l=floor(l*5.+.5)/5.;
        c=mix(c,mix(shade,lit,clamp(l,0.,1.)),m*smoothstep(.0,.09,e)*.95);
        // ridges
        float land=1.-coast, far=(.055+.05*hills.r)*land, near=(.02+.07*hills.g)*land;
        if(e<far){ c=mix(shade*.62,hor,.28); vec2 tp=vec2(az*170.,e*300.), ti=floor(tp);
          c+=step(.93,h(ti))*smoothstep(.45,.1,length(fract(tp)-.5))*vec3(1.,.75,.42)*(.35+night*.8)*smoothstep(.55,.1,abs(az+.12)); }
        if(e<near) c=mix(shade*.36,top,.3);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const dome = add(scene, new THREE.SphereGeometry(1500, 32, 20), sky); dome.renderOrder = 10; dome.frustumCulled = false;

  /* ── Ground and road ── */
  // Soft horizontal brush strokes, multiplied over the ground colours
  const strokes = canvasTexture(512, 512, g => {
    g.fillStyle = '#dcdce6'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) { const v = 175 + rnd() * 80 | 0; g.fillStyle = `rgba(${v},${v - 4},${v + 6},.4)`; g.fillRect(rnd() * 512 - 60, rnd() * 512, 30 + rnd() * 180, 1 + rnd() * 5); }
  });
  strokes.wrapS = strokes.wrapT = THREE.RepeatWrapping;
  const ROWS = 220, COLS = 70, rowD = i => -70 + 630 * i / ROWS;
  {
    const pos = [], col = [], uv = [], idx = [], rp = [], ru = [], ri = [];
    const lot = C('#747b9e'), grass = C('#5f6a72'), dry = C('#8a7468'), sand = C('#e0b58f'), c = C('#fff');
    for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= COLS; j++) {
      const d = rowD(i), q = j / COLS * 2 - 1, off = q * lerp(20, 190, abs(q));
      pos.push(roadX(d) + off, groundY(off, d), -d); uv.push(off / 22, d / 22);
      c.copy(grass).lerp(dry, bump(off * 3, d * 2) * .7).lerp(lot, (1 - S(44, 58, d)) * (1 - S(30, 38, abs(off)))).lerp(sand, S(480, 515, d));
      col.push(c.r, c.g, c.b);
      if (i < ROWS && j < COLS) { const a = i * (COLS + 1) + j, b = a + COLS + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    add(scene, mesh3(pos, uv, idx, col), new THREE.MeshLambertMaterial({ vertexColors: true, map: strokes }));

    for (let i = 0; rowD(i) < 530; i++) {
      const d = rowD(i); for (const s of [-1, 1]) { rp.push(roadX(d) + s * 3.8, roadY(d) + .04, -d); ru.push((s + 1) / 2, d / 9); }
      if (i) { const a = i * 2 - 2; ri.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    }
    const tex = canvasTexture(256, 512, g => {
      g.fillStyle = '#5b5f82'; g.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '130,130,170' : '50,50,85'},.22)`; g.fillRect(rnd() * 256, rnd() * 512, 2 + rnd() * 7, 20 + rnd() * 120); }
      g.fillStyle = '#ffd27a'; g.fillRect(124, 60, 7, 240); g.fillStyle = '#f3e7e4'; g.fillRect(9, 0, 5, 512); g.fillRect(242, 0, 5, 512);
    });
    tex.wrapT = THREE.RepeatWrapping;
    add(scene, mesh3(rp, ru, ri), new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }

  /* ── Puddle that mirrors the café ── */
  const puddle = new Reflector(new THREE.PlaneGeometry(44, 30), {
    textureWidth: 768, textureHeight: 480, clipBias: .003, multisample: 0,
    shader: {
      name: 'Puddle',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 w; void main(){ vUv=textureMatrix*vec4(position,1.); w=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform float time; varying vec4 vUv; varying vec2 w; ${NOISE}
        void main(){
          vec2 p=w*vec2(.16,.26), q=w/vec2(21.,14.5);
          float a=smoothstep(.27,.31,n(p+3.)*.6+n(p*2.3)*.27+n(p*6.)*.13-dot(q,q)*.34); if(a<.01) discard;
          vec2 uv=vUv.xy/vUv.w; uv+=(vec2(n(vec2(w.x*.6,w.y*7.+time*.7)),n(vec2(w.x*2.,w.y*5.-time*.5)))-.5)*vec2(.014,.02);
          gl_FragColor=vec4(texture2D(tDiffuse,uv).rgb*.86,a*.94);
          #include <colorspace_fragment>
        }`,
    },
  });
  Object.assign(puddle.material, { transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); puddle.rotation.x = -PI / 2; puddle.position.set(9, .07, -3); scene.add(puddle);
  // The mirror means drawing the scene twice, so while the camera rests it refreshes every third frame
  const mirror = puddle.onBeforeRender, lastView = new THREE.Matrix4(); let frameNo = 0;
  puddle.onBeforeRender = (...a) => { if (frameNo++ % 3 && lastView.equals(camera.matrixWorld)) return; lastView.copy(camera.matrixWorld); mirror(...a); };

  /* ── Pines ── */
  const forest = [];
  {
    const cones = [[2.1, 3.4, 2.3], [1.75, 3, 4], [1.3, 2.7, 5.6], [.8, 2.3, 7.1]].map(([r, h, y], i) => new THREE.ConeGeometry(r, h, 7).toNonIndexed().rotateY(i * .5).translate(0, y, 0));
    const geo = mergeGeometries([...cones, new THREE.CylinderGeometry(.18, .26, 1.4, 5).toNonIndexed().translate(0, .6, 0)]), spots = [];
    while (spots.length < 1150) {
      const d = rnd() * 575 - 60, off = (rnd() < .5 ? -1 : 1) * (21 + rnd() ** 1.5 * 100);
      if (d > 488 || (d < 62 && off > -34 && off < 42) || (d < -5 && abs(off) < 60)) continue;
      spots.push([d, off]);
    }
    for (let i = 0; i < 46; i++) spots.push([46 + rnd() * 16, 9 + rnd() * 40], [40 + rnd() * 24, -14 - rnd() * 34]); // behind the café
    // One batch per stretch of road, so stretches behind the camera or lost in the haze are skipped
    const mat = lam('#fff'), o = new THREE.Object3D(), c = C('#fff'), runs = new Map();
    for (const s of spots) { const k = floor(s[0] / 60); if (!runs.has(k)) runs.set(k, []); runs.get(k).push(s); }
    for (const [k, run] of runs) { const pines = new THREE.InstancedMesh(geo, mat, run.length); pines.userData.d = k * 60 + 30; forest.push(pines); scene.add(pines);
    run.forEach(([d, off], i) => {
      const s = .65 + rnd() * .95;
      o.position.set(roadX(d) + off, groundY(off, d) - .3, -d); o.rotation.y = rnd() * 6; o.scale.set(s, s * (.9 + rnd() * .4), s); o.updateMatrix();
      pines.setMatrixAt(i, o.matrix); pines.setColorAt(i, c.set(['#2c3a52', '#34405c', '#2b3148', '#3c4a5c'][i % 4]));
    });
    pines.computeBoundingSphere(); }
  }

  /* ── Power line ── */
  {
    const wood = lam('#3a3048'), pts = [], poles = [], line = group(0, 0, 0);
    for (let d = 34; d < 490; d += 32) {
      const g = new THREE.Group(); g.position.set(roadX(d) - 19, groundY(-19, d), -d); line.add(g);
      add(g, new THREE.CylinderGeometry(.13, .18, 10, 6), wood, 0, 5, 0); box(g, 2.6, .16, .16, wood, 0, 9.2, 0);
      poles.push([g.position.x, g.position.y + 9.35, -d]);
    }
    flatten(line);
    for (let i = 1; i < poles.length; i++) for (const s of [-1.1, 1.1]) for (let k = 0; k < 10; k++) for (const q of [k / 10, (k + 1) / 10]) {
      const a = poles[i - 1], b = poles[i]; pts.push(lerp(a[0], b[0], q) + s, lerp(a[1], b[1], q) - 5 * q * (1 - q), lerp(a[2], b[2], q));
    }
    scene.add(new THREE.LineSegments(mesh3(pts), new THREE.LineBasicMaterial({ color: '#2c2742' })));
  }

  /* ── Café ── */
  const cafe = group(15.5, 0, -27), tail = new THREE.Group(); cafe.rotation.y = -.3;
  {
    const wall = lam('#a9acc6'), dark = lam('#4b4a6b'), trim = lam('#f0b7a3'), wood = lam('#7a4a44'), ink = lam('#25213f');
    box(cafe, 19, 3.6, 8, wall, 0, 1.8, 0); box(cafe, 19.6, .55, 8.6, trim, 0, 3.75, 0); box(cafe, 19.1, .5, 8.1, dark, 0, .25, 0);
    box(cafe, 12, 3, 7, lam('#8d90b2'), 14.5, 1.5, -1); box(cafe, 12.2, .3, 7.2, dark, 14.5, 3.1, -1);
    const win = new THREE.MeshBasicMaterial({ map: canvasTexture(1024, 256, cafeWindow), fog: false });
    add(cafe, new THREE.PlaneGeometry(9.6, 2.4), win, -3.6, 1.95, 4.1); add(cafe, new THREE.PlaneGeometry(2.6, 1.7), win, 6.6, 2.1, 4.1);
    add(cafe, new THREE.PlaneGeometry(6, 2.2), win, -9.6, 1.95, 0).rotation.y = -PI / 2;
    // door
    box(cafe, 1.9, 2.8, .12, dark, 3.2, 1.45, 4.06); add(cafe, new THREE.PlaneGeometry(1.3, 2.2), new THREE.MeshBasicMaterial({ color: '#ffd08a' }), 3.2, 1.6, 4.14); box(cafe, .08, .5, .1, wood, 2.7, 1.45, 4.2);
    // striped awning
    for (let i = 0; i < 12; i++) box(cafe, .8, .07, 1.7, lam(i % 2 ? '#fff0e2' : '#d4492f'), -8 + i * .8, 3.2, 4.8).rotation.x = .38;
    // roof sign
    for (const x of [-7, -4, -1, 2]) box(cafe, .16, 1.6, .16, dark, x, 4.6, 1.6);
    const face = new THREE.MeshBasicMaterial({ map: canvasTexture(1024, 224, cafeSign), fog: false });
    add(cafe, new THREE.BoxGeometry(11.4, 2.5, .4), [ink, ink, ink, ink, face, ink], -2.5, 6.3, 1.6);
    glow(cafe, '#ffb778', 17, -2.5, 6.3, 1.2, .28, false); glow(cafe, '#ff9d52', 13, -3.6, 1.6, 5, .4, false);
    // tables
    for (const x of [-7, -3.4]) {
      add(cafe, new THREE.CylinderGeometry(.62, .62, .07, 12), trim, x, .95, 7.2); add(cafe, new THREE.CylinderGeometry(.05, .05, .95, 6), dark, x, .47, 7.2);
      for (const s of [-1, 1]) add(cafe, new THREE.CylinderGeometry(.27, .22, .55, 8), wood, x + s * 1.05, .28, 7.3);
      add(cafe, new THREE.CylinderGeometry(.1, .07, .15, 8), lam('#fff'), x + .15, 1.05, 7.25);
    }
    // string lights
    for (let i = 0; i <= 14; i++) { const q = i / 14; glow(cafe, '#ffd58a', .85, -9.4 + q * 13, 4 - 3.2 * q * (1 - q), 8.6, 1.1); }
    for (const x of [-9.4, 3.6]) box(cafe, .1, 4.1, .1, dark, x, 2.05, 8.6);
    // the cat that lives on the roof
    const fur = lam('#2a2440'), cat = new THREE.Group(); cat.position.set(5.6, 4.02, 3.4); cafe.add(cat);
    add(cat, new THREE.SphereGeometry(.36, 8, 7), fur, 0, .4, 0).scale.set(.85, 1.2, .8); add(cat, new THREE.SphereGeometry(.25, 8, 7), fur, 0, 1, .06);
    for (const s of [-1, 1]) { add(cat, new THREE.ConeGeometry(.09, .2, 4), fur, s * .14, 1.25, .06); add(cat, new THREE.SphereGeometry(.035, 5, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' }), s * .09, 1.03, .29); }
    tail.position.set(.25, .12, 0); cat.add(tail); add(tail, new THREE.CapsuleGeometry(.06, .7, 3, 6), fur, .38, -.02, .05).rotation.z = PI / 2;
    const lamp = new THREE.PointLight('#ff9d52', 90, 26, 1.8); lamp.position.set(-3, 3, 8); scene.add(lamp); cafe.updateMatrixWorld(); lamp.applyMatrix4(cafe.matrixWorld); flatten(cafe, tail);
  }
  // lamps in the lot
  for (const [x, d] of [[-10, 52]]) { const g = group(x, 0, -d), m = lam('#3d3a58'); box(g, .14, 7, .14, m, 0, 3.5, 0); box(g, 1.6, .14, .3, m, .7, 7, 0); glow(g, '#ffd9a0', 4.5, 1.3, 6.85, 0); }

  /* ── Billboards ── */
  const picks = [], faces = [], previews = [], loader = new THREE.TextureLoader();
  for (const b of boards) {
    const g = group(roadX(b.d) + b.side * 11.5, groundY(11.5, b.d), -b.d), steel = lam('#48456a'); g.rotation.y = -b.side * .34;
    for (const x of [-3.6, 3.6]) box(g, .3, 5.4, .3, steel, x, 2.6, -.4);
    box(g, 11.6, 6.1, .35, lam('#2b2745'), 0, 5.5, -.2); box(g, 11.4, .12, 1.1, steel, 0, 2.3, .5);
    const m = new THREE.MeshBasicMaterial({ color: '#40395f', fog: false });
    previews.push(loader.loadAsync(new URL(`../previews/${b.name}.webp`, import.meta.url).href).then(t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; m.needsUpdate = true; faces.push(m);
    }).catch(() => {}));
    const f = add(g, new THREE.PlaneGeometry(11, 5.5), m, 0, 5.5, .02); f.userData.stop = b.name; picks.push(f);
    for (const x of [-3.6, 0, 3.6]) { box(g, .5, .16, .3, steel, x, 2.5, 1); glow(g, '#fff0c8', 1.5, x, 2.65, 1.05, .9); }
    glow(g, '#ffe6bd', 19, 0, 5.4, -4.5, .4); flatten(g);
  }

  /* ── Car, with a surfboard for Santa Cruz ── */
  const car = group(0, 0, 0), shell = new THREE.Group(), wheels = []; car.add(shell);
  let beam;
  {
    const paint = lam('#2f8f97'), glass = lam('#27264a'), white = lam('#fff0dc'), rubber = lam('#201d35');
    const slab = (pts, w, mat) => {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: w, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 });
      add(shell, g.translate(0, 0, -w / 2).rotateY(PI / 2), mat);
    };
    slab([[-1.9, .35], [1.95, .35], [2, .85], [1.15, 1], [-1.85, 1.02]], 1.6, paint);
    slab([[-1.75, 1.02], [1.05, 1], [.5, 1.6], [-1.6, 1.62]], 1.38, glass); slab([[-1.68, 1.6], [.55, 1.58], [.45, 1.68], [-1.62, 1.7]], 1.42, white);
    box(shell, 1.76, .14, 3.9, white, 0, .5, 0);
    add(shell, new THREE.SphereGeometry(1, 12, 6), lam('#ffcf56'), 0, 1.86, .4).scale.set(.32, .05, 1.6); for (const z of [-.2, 1.1]) box(shell, 1.3, .06, .07, rubber, 0, 1.77, z);
    for (const x of [-.82, .82]) for (const z of [-1.2, 1.2]) {
      const w = new THREE.Group(); w.position.set(x, .36, z); car.add(w); wheels.push(w);
      add(w, new THREE.CylinderGeometry(.36, .36, .24, 14), rubber).rotation.z = PI / 2; add(w, new THREE.CylinderGeometry(.17, .17, .26, 6), white).rotation.z = PI / 2;
    }
    for (const x of [-.6, .6]) {
      box(shell, .34, .18, .06, new THREE.MeshBasicMaterial({ color: '#ff4a38' }), x, .8, 1.95); glow(shell, '#ff3a28', 1.5, x, .8, 2.04, .8);
      box(shell, .32, .2, .06, new THREE.MeshBasicMaterial({ color: '#fff2c4' }), x, .74, -2.05);
    }
    box(shell, .5, .2, .05, white, 0, .62, 1.97);
    const tex = canvasTexture(128, 256, g => {
      const k = g.createRadialGradient(64, 250, 0, 64, 250, 250); k.addColorStop(0, '#ffff'); k.addColorStop(.5, '#fff5'); k.addColorStop(1, '#fff0');
      g.fillStyle = k; g.filter = 'blur(5px)'; g.beginPath(); g.moveTo(46, 250); g.lineTo(8, 10); g.lineTo(120, 10); g.lineTo(82, 250); g.fill();
    });
    beam = add(car, new THREE.PlaneGeometry(8, 24), new THREE.MeshBasicMaterial({ map: tex, color: '#ffe2a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), 0, .2, -13.8);
    beam.rotation.x = -PI / 2;
    const hitbox = box(car, 2.2, 2.2, 4.4, new THREE.MeshBasicMaterial({ visible: false }), 0, 1, 0); hitbox.userData.car = true; picks.push(hitbox); flatten(shell); wheels.forEach(w => flatten(w));
  }

  /* ── Coast: water, pier, Ferris wheel ── */
  const { time, hor, mid, top, dawn } = sky.uniforms;
  const sea = new THREE.ShaderMaterial({
    fog: false, uniforms: { time, hor, mid, top, dawn },
    vertexShader: `varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `varying vec3 w; uniform float time,dawn; uniform vec3 hor,mid,top; ${NOISE}
      void main(){
        float r=length(w.xz-cameraPosition.xz), k=smoothstep(30.,900.,r);
        float v=n(vec2(w.x*.12,w.z*.5+time*.5))*.6+n(vec2(w.x*.35-time*.2,w.z*1.1+time*.8))*.4;
        vec3 c=mix(mix(top*.62,mid*.8,v),hor,k*.85);
        float az=abs((w.x-cameraPosition.x)/r-.02); c+=dawn*vec3(1.,.72,.4)*smoothstep(.1+.1*(1.-k),.0,az)*step(.5-.12*k,v)*.75; // sun on the water
        float foam=smoothstep(.6,.75,n(vec2(w.x*.2,w.z*.35+time*.35)))*smoothstep(-585.,-545.,w.z); c=mix(c,vec3(1.,.95,.9),foam*.6);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const water = add(scene, new THREE.PlaneGeometry(5000, 2400), sea, 0, -3, -1730); water.rotation.x = -PI / 2;
  const wheel = new THREE.Group(), gondolas = [], park = group(33, 0, -582);
  {
    const steel = lam('#fff0e2'), wood = lam('#75504f');
    box(park, 46, .5, 11, wood, 8, 0, 0); for (let i = 0; i < 12; i++) for (const z of [-4.6, 4.6]) box(park, .4, 7, .4, wood, -14 + i * 4, -3.4, z);
    wheel.position.y = 14.5; park.add(wheel);
    for (const z of [-1, 1]) { add(wheel, new THREE.TorusGeometry(12, .14, 5, 40), steel, 0, 0, z); add(wheel, new THREE.TorusGeometry(8, .08, 4, 36), steel, 0, 0, z); }
    add(wheel, new THREE.CylinderGeometry(.8, .8, 3, 12), lam('#d4492f')).rotation.x = PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 2 * PI; for (const z of [-1, 1]) box(wheel, .1, 12, .1, steel, sin(a) * 6, cos(a) * 6, z).rotation.z = -a;
      const g = new THREE.Group(); g.position.set(sin(a) * 12, cos(a) * 12, 0); wheel.add(g); gondolas.push(g);
      box(g, 1.9, 1.1, 1.5, lam(['#d4492f', '#ffcf56', '#2f8f97', '#e888a8'][i % 4]), 0, -1.5, 0); add(g, new THREE.ConeGeometry(1.4, .7, 8), steel, 0, -.3, 0); glow(g, '#ffdf9a', 1.6, 0, 0, 1.4, .7);
    }
    for (const s of [-1, 1]) for (const z of [-2, 2]) box(park, .4, 16, .4, steel, s * 3.2, 7.2, z).rotation.z = s * .42;
    // stalls along the pier
    ['#e888a8', '#ffcf56', '#2f8f97'].forEach((c, i) => { box(park, 4, 2.6, 3.4, steel, 17 + i * 5, 1.5, 0); add(park, new THREE.ConeGeometry(3.3, 2, 4), lam(c), 17 + i * 5, 3.8, 0).rotation.y = PI / 4; });
    gondolas.forEach(g => flatten(g)); flatten(wheel, ...gondolas); flatten(park, wheel);
  }

  /* ── Birds ── */
  const birds = [];
  for (let i = 0; i < 9; i++) {
    const g = group(0, 0, 0), mat = new THREE.MeshBasicMaterial({ color: '#25213f', side: THREE.DoubleSide, fog: false });
    const wing = s => add(g, mesh3([0, 0, -.14, 0, 0, .14, s * .85, 0, .1]), mat);
    g.userData = { l: wing(-1), r: wing(1), p: rnd() * 9, x: rnd() * 16, y: rnd() * 6, z: rnd() * 14 }; birds.push(g);
  }

  /* ── Every frame ── */
  const look = new THREE.Vector3(), from = new THREE.Vector3(-30, 26, 34), mouse = { x: 0, y: 0, sx: 0, sy: 0 }, ray = new THREE.Raycaster();
  let tall = 0, hop = 0, lastD = 13, honks;

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    // At most 1.5x sharpness and about 2.4 million pixels, however big the screen
    renderer.setPixelRatio(min(devicePixelRatio || 1, 1.5, Math.sqrt(2.4e6 / (w * h))) * quality);
    renderer.setSize(w, h, false); camera.aspect = w / h; tall = 1 - S(.75, 1.25, camera.aspect); camera.fov = lerp(45, 62, tall); camera.updateProjectionMatrix();
  }
  // a, b: stop names. k: 0 to 1 between them
  function render(a, b, k, now, dt) {
    const A = STOPS[a], B = STOPS[b], mix = (f, i) => lerp(A[f][i], B[f][i], k), T = lerp(A.t, B.t, k), seg = min(2, floor(T));
    const num = arr => lerp(arr[seg], arr[seg + 1], T - seg), tint = (out, arr) => out.lerpColors(arr[seg], arr[seg + 1], T - seg);
    // car
    const d = mix('car', 0), off = mix('car', 1), step = d - lastD; lastD = d;
    car.position.set(roadX(d) + off, groundY(off, d) + .05, -d);
    car.rotation.set(Math.atan2(roadY(d + 1) - roadY(d - 1), 2), -Math.atan2(roadX(d + 1) - roadX(d - 1), 2), 0, 'YXZ');
    for (const w of wheels) w.rotation.x -= step / .36;
    hop = max(0, hop - dt * 2.4);
    shell.position.y = sin(hop * PI) * .5 + (reduced ? 0 : sin(d * 2.3) * .025 * min(1, abs(step) * 4));
    shell.rotation.x = reduced ? 0 : lerp(shell.rotation.x, min(.05, max(-.05, step * .05)), .1);
    // camera
    const m = 1 - Math.exp(-dt * 3); mouse.sx += (mouse.x - mouse.sx) * m; mouse.sy += (mouse.y - mouse.sy) * m;
    const cd = mix('cam', 0), ld = lerp(mix('look', 0), mix('tall', 0), tall);
    camera.position.set(roadX(cd) + mix('cam', 1) + mouse.sx * .7, roadY(cd) + mix('cam', 2) - mouse.sy * .3, -cd);
    camera.lookAt(look.set(roadX(ld) + lerp(mix('look', 1), mix('tall', 1), tall), roadY(ld) + lerp(mix('look', 2), mix('tall', 2), tall), -ld));
    // time of night
    const u = sky.uniforms, night = num(NIGHT);
    for (const n of ['top', 'mid', 'hor', 'lit', 'shade']) tint(u[n].value, SKY[n]);
    u.night.value = night; u.tall.value = tall; u.dawn.value = S(2.2, 3, T); u.coast.value = S(440, 515, d); u.time.value = puddle.material.uniforms.time.value = now;
    tint(scene.fog.color, SKY.fog); tint(key.color, SKY.key); tint(hemi.color, SKY.hemi); tint(hemi.groundColor, SKY.low); key.intensity = num(POWER); hemi.intensity = lerp(2.6, 2.1, night);
    key.target.position.copy(car.position); key.position.copy(car.position).add(from);
    for (const s of glows) {
      const near = s.userData.z === null ? 1 : 1 - S(150, 210, abs(s.userData.z + cd)); s.visible = near > 0; // lamps fade out with distance
      if (near) s.material.opacity = min(1, s.userData.power * lerp(.45, 1, night)) * near;
    }
    for (const f of faces) f.color.setScalar(lerp(.9, .97, night));
    beam.material.opacity = night * night; dome.position.copy(camera.position); puddle.visible = cafe.visible = cd < 60;
    for (const p of forest) p.visible = p.userData.d > cd - 45 && p.userData.d < cd + 330;
    park.visible = water.visible = cd > 250;
    // idle life
    wheel.rotation.z = -now * .12; for (const g of gondolas) g.rotation.z = now * .12; tail.rotation.y = sin(now * 1.3) * .5;
    const coast = d > 440;
    for (const g of birds) {
      const q = g.userData, f = sin(now * 7 + q.p * 3) * .55; g.visible = night < .8; q.l.rotation.z = -f; q.r.rotation.z = f;
      g.position.set((coast ? -24 : 0) + q.x + (now * .7 + q.p) % 30 * .7, (coast ? 14 : 17) + q.y + sin(now * .5 + q.p), -(coast ? 560 : 38) - q.z);
    }
    renderer.render(scene, camera);
  }

  function pick(x, y) {
    ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, camera);
    const hit = ray.intersectObjects(picks, false)[0]; return hit && hit.distance < 70 ? hit.object.userData : null;
  }
  function honk() {
    hop = reduced ? 0 : 1;
    try {
      honks ??= new AudioContext(); honks.resume();
      for (const t of [0, .2]) for (const f of [392, 494]) {
        const o = honks.createOscillator(), v = honks.createGain(), q = honks.currentTime + t; o.type = 'square'; o.frequency.value = f;
        v.gain.setValueAtTime(.04, q); v.gain.setValueAtTime(.0001, q + .13); o.connect(v).connect(honks.destination); o.start(q); o.stop(q + .14);
      }
    } catch { /* silent car */ }
  }
  // Returns false once there is nothing left to lower
  const slower = k => { if (quality <= .45) return false; quality = max(.45, quality * k); resize(); return true; };
  // Visit every stop once before showing anything, so shaders and textures are ready and the first drive doesn't stutter
  async function warm() {
    await Promise.all(previews);
    await renderer.compileAsync(scene, camera);
    for (const s of Object.keys(STOPS)) { render(s, s, 0, 0, 0); await new Promise(requestAnimationFrame); }
  }
  scene.updateMatrixWorld(true); for (const s of glows) s.userData.z = car.getObjectById(s.id) ? null : s.getWorldPosition(look).z;
  resize();
  return { render, resize, pick, honk, mouse, slower, warm };
}
