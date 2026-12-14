// The header picture: a mountain lake at sunset, with the café from the night drive on the far shore.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const { sin, cos, abs, min, max, PI, hypot, floor } = Math;
const smooth = (a: number, b: number, x: number) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const NOISE = `
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }`;

// [x, z, height, radius]
type Peak = [number, number, number, number];
const NEAR: Peak[] = [[150, -420, 150, 190], [268, -450, 112, 170], [62, -440, 84, 130], [-190, -430, 66, 170], [-300, -440, 104, 190], [400, -430, 90, 170]];
const FAR: Peak[] = [[-60, -820, 120, 260], [90, -860, 190, 330], [-260, -850, 160, 300], [330, -840, 200, 320], [-520, -840, 170, 320], [600, -850, 160, 320]];

const hash = (x: number, y: number) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
function noise(x: number, y: number) {
  const i = floor(x), j = floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
// Ridged slopes falling away from each summit
function height(peaks: Peak[], x: number, z: number) {
  let y = -4;
  for (const [px, pz, h, r] of peaks) {
    const d = hypot(x - px, (z - pz) * 1.15) / r;
    if (d > 1) continue;
    const ridge = 1 - abs(noise(x * .028 + px, z * .028) * 2 - 1), fine = noise(x * .09, z * .09);
    y = max(y, h * ((1 - d) ** 1.25) * (.72 + .28 * ridge * smooth(0, .25, d) + .28 * (1 - smooth(0, .25, d))) + (fine - .5) * 9 * (1 - d));
  }
  return y;
}

export function createScene(canvas: HTMLCanvasElement, paper: string, reduced: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  let ratio = min(devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(ratio);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .5, 3000);
  scene.fog = new THREE.Fog('#d98a86', 120, 1500);
  scene.add(new THREE.HemisphereLight('#b9b4ec', '#6b4a66', 2.1));
  const sunlight = new THREE.DirectionalLight('#ffb27a', 3.4); sunlight.position.set(-60, 34, 22); scene.add(sunlight);

  const lam = (color: string) => new THREE.MeshLambertMaterial({ color, flatShading: true });
  const add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };

  /* ── Sky: the layered cloud noise is slow, so it is drawn once into a texture ── */
  const baked = new THREE.WebGLRenderTarget(2048, 640, { type: THREE.HalfFloatType, depthBuffer: false });
  {
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: `varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: `varying vec2 u; ${NOISE}
        float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
        void main(){ float az=(u.x*2.-1.)*1.5, e=u.y*.8; vec2 p=vec2(az*2.1,e*4.2), w=vec2(fbm(p*1.1+2.),fbm(p*1.1+9.));
          gl_FragColor=vec4(fbm(p*vec2(1.,1.5)+w*1.5),n(vec2(az*7.+e*12.,e*34.-az*12.)),0.,1.); }`,
    });
    const s = new THREE.Scene(), q = add(s, new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false;
    renderer.setRenderTarget(baked); renderer.render(s, camera); renderer.setRenderTarget(null); mat.dispose();
  }
  const sky = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { time: { value: 0 }, tall: { value: 0 }, clouds: { value: baked.texture } },
    vertexShader: `varying vec3 d0; void main(){ d0=position; gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww; gl_Position.z*=.999999; }`,
    fragmentShader: `varying vec3 d0; uniform float time,tall; uniform sampler2D clouds;
      vec3 rgb(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
      void main(){
        vec3 d=normalize(d0); float e=d.y, az=atan(d.x,-d.z);
        vec3 top=rgb(58.,74.,124.), mid=rgb(140.,116.,164.), hor=rgb(250.,158.,118.), lit=rgb(255.,210.,96.), shade=rgb(204.,104.,124.);
        vec3 c=mix(hor,mid,smoothstep(.0,.2,e)); c=mix(c,top,smoothstep(.13,.42,e));
        float sun=max(dot(d,normalize(vec3(.0,.125,-1.))),0.);
        c+=vec3(1.,.5,.2)*(.4*pow(sun,90.)+.14*pow(sun,10.)); c=mix(c,vec3(1.,.9,.62),smoothstep(.99905,.9993,sun));
        vec2 bake=texture2D(clouds,vec2((az+.1*sin(time*.018))/3.+.5,e/.8)).rg, heap=vec2(az-.44,e-.25)/vec2(.3,.085);
        float cover=.5+abs(e-.2)*.5+.16*smoothstep(.14,-.12,az)-.3*exp(-dot(heap,heap))+tall*.5*smoothstep(.17,.24,e);
        float v=bake.r, m=smoothstep(cover,cover+.035,v);
        float l=1.02-(v-cover)*2.3-smoothstep(.34,.14,e)*.3+(bake.g-.5)*.12; l=floor(l*5.+.5)/5.;
        c=mix(c,mix(shade,lit,clamp(l,0.,1.)),m*smoothstep(.03,.1,e)*.95);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const dome = add(scene, new THREE.SphereGeometry(1500, 32, 20), sky); dome.renderOrder = 10; dome.frustumCulled = false;

  /* ── Mountains, catching the last light ── */
  const range = (peaks: Peak[], z: number, width: number, depth: number, step: number, low: string, high: string, snow: string, line: number) => {
    let g: THREE.BufferGeometry = new THREE.PlaneGeometry(width, depth, width / step, depth / step).rotateX(-PI / 2).translate(0, 0, z);
    let p = g.attributes.position as THREE.BufferAttribute;
    const jitter = Array.from({ length: p.count }, () => [(rnd() - .5) * step * .7, (rnd() - .5) * step * .7]);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + jitter[i][0], zz = p.getZ(i) + jitter[i][1]; p.setXYZ(i, x, height(peaks, x, zz), zz); }
    g = g.toNonIndexed(); p = g.attributes.position as THREE.BufferAttribute; // one flat colour per facet
    const col = new Float32Array(p.count * 3), c = new THREE.Color(), a = new THREE.Color(low), b = new THREE.Color(high), s = new THREE.Color(snow);
    for (let i = 0; i < p.count; i += 3) {
      const mid = (f: (k: number) => number) => (f(i) + f(i + 1) + f(i + 2)) / 3, x = mid(k => p.getX(k)), y = mid(k => p.getY(k)), zz = mid(k => p.getZ(k));
      c.copy(a).lerp(b, smooth(0, line, y)).lerp(s, smooth(line * .95, line * 1.12, y + (noise(x * .05, zz * .05) - .5) * line * .6)); for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    add(scene, g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  };
  range(FAR, -850, 2000, 560, 22, '#7d648e', '#a27a9b', '#e9b3a8', 140);
  range(NEAR, -420, 1200, 420, 10, '#3d3f63', '#6b5b82', '#ffe0cc', 92);

  /* ── Shore and pines ── */
  const bank = (x: number) => 78 + 10 * sin(x * .045) + 7 * sin(x * .11 + 2) - 26 * smooth(26, 80, abs(x)); // distance to the far shore
  const rise = (x: number, d: number) => { const k = d - bank(x); return k < 0 ? -1.5 : min(1, k / 5) * 1.6 - .5 + smooth(6, 120, k) * 16 * (.5 + noise(x * .02, d * .02)); };
  {
    const g = new THREE.PlaneGeometry(700, 240, 140, 60).rotateX(-PI / 2).translate(0, 0, -155), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, rise(p.getX(i), -p.getZ(i)));
    g.computeVertexNormals(); add(scene, g, lam('#5b5878'));
  }
  {
    const cones = [[2.1, 3.4, 2.3], [1.75, 3, 4], [1.3, 2.7, 5.6], [.8, 2.3, 7.1]].map(([r, h, y], i) => new THREE.ConeGeometry(r, h, 7).toNonIndexed().rotateY(i * .5).translate(0, y, 0));
    const geo = mergeGeometries([...cones, new THREE.CylinderGeometry(.18, .26, 1.4, 5).toNonIndexed().translate(0, .6, 0)]);
    const spots: [number, number, number, number][] = []; // x, y, z, size
    while (spots.length < 950) {
      const x = (rnd() - .5) * 520, d = bank(x) + 5 + rnd() ** 1.6 * 130;
      if (x > 12 && x < 42 && d < 101) continue; // clearing for the café
      if (abs(x) < 9 && rnd() < .8) continue;      // gap under the sun
      spots.push([x, rise(x, d) - .3, -d, .75 + rnd() * .9]);
    }
    // a few close ones frame the right-hand edge
    for (const [x, z, s] of [[21, -24, 1.1], [25.5, -27, 1.5], [30, -24, 1.25], [-27, -30, 1], [-31, -27, 1.4], [-36, -31, 1.2]]) spots.push([x, -.6, z, s]);
    const pines = new THREE.InstancedMesh(geo, lam('#ffffff'), spots.length), o = new THREE.Object3D(), c = new THREE.Color();
    spots.forEach(([x, y, z, s], i) => {
      o.position.set(x, y, z); o.rotation.y = rnd() * 6; o.scale.set(s, s * (.95 + rnd() * .4), s); o.updateMatrix(); pines.setMatrixAt(i, o.matrix);
      pines.setColorAt(i, c.set(['#2c3a52', '#34405c', '#2b3148', '#3f4560'][i % 4]));
    });
    pines.frustumCulled = false; scene.add(pines);
    for (const [x, w] of [[26, 9], [-32, 9]]) { const isle = add(scene, new THREE.SphereGeometry(1, 14, 8), lam('#4a4868'), x, -1.1, -27); isle.scale.set(w, 1.3, 6); }
  }

  /* ── The café ── */
  {
    const g = new THREE.Group(); g.position.set(26, rise(26, 92) + .2, -90); g.rotation.y = -.22; g.scale.setScalar(1.15); scene.add(g);
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);
    box(15, 3.6, 6, lam('#a9acc6'), 0, 1.6, 0); box(15.6, .5, 6.6, lam('#f0b7a3'), 0, 3.5, 0);
    const warm = new THREE.MeshBasicMaterial({ color: '#ffd27f', fog: false });
    for (const x of [-5.4, -2.7, 0]) box(2.2, 1.8, .1, warm, x, 1.9, 3.05); box(1.3, 2.4, .1, warm, 3.2, 1.3, 3.05); box(1.8, 1.3, .1, warm, 5.6, 2, 3.05);
    for (let i = 0; i < 10; i++) box(.85, .1, 1.4, lam(i % 2 ? '#fff0e2' : '#d4492f'), -6.5 + i * .85, 3.1, 3.7).rotation.x = .35;
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d')!;
    q.fillStyle = '#fff1df'; q.fillRect(0, 0, 512, 128); q.fillStyle = '#25213f'; q.font = '700 92px "Barlow Condensed","Arial Narrow",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText("Mike's Cafe", 256, 68, 480);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const ink = lam('#25213f'); add(g, new THREE.BoxGeometry(9.2, 2.3, .3), [ink, ink, ink, ink, new THREE.MeshBasicMaterial({ map: t, fog: false }), ink], -1.5, 5.2, 1);
    for (const x of [-5, 2]) box(.15, 1, .15, ink, x, 4, 1);
  }

  /* ── Lake: mirrors everything, then fades into the page ── */
  const lake = new Reflector(new THREE.PlaneGeometry(900, 190), {
    textureWidth: 960, textureHeight: 540, clipBias: .003, multisample: 0,
    shader: {
      name: 'Lake', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, paper: { value: new THREE.Color(paper) }, tallPx: { value: 1 } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 w; void main(){ vUv=textureMatrix*vec4(position,1.); w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform float time,tallPx; uniform vec3 paper; varying vec4 vUv; varying vec3 w; ${NOISE}
        void main(){
          vec2 uv=vUv.xy/vUv.w; float near=smoothstep(-70.,0.,w.z);
          uv+=(vec2(n(vec2(w.x*.35,w.z*2.6+time*.7)),n(vec2(w.x*.9,w.z*1.7-time*.5)))-.5)*vec2(.012,.03)*(.35+near);
          vec3 c=texture2D(tDiffuse,uv).rgb*vec3(.86,.84,.9);
          c+=vec3(1.,.75,.5)*.10*smoothstep(.72,.8,n(vec2(w.x*.12,w.z*3.+time*.4)));
          float y=gl_FragCoord.y/tallPx; c=mix(paper,c,smoothstep(.0,.2,y+(n(vec2(gl_FragCoord.x/tallPx*5.,y*38.))-.5)*.045*smoothstep(0.,.05,y)));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    },
  });
  lake.rotation.x = -PI / 2; lake.position.set(0, 0, -78); scene.add(lake);
  const water = (lake.material as THREE.ShaderMaterial).uniforms;

  /* ── Birds ── */
  const birds = Array.from({ length: 8 }, () => {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#2b2547', side: THREE.DoubleSide, fog: false });
    const wing = (s: number) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.2, 0, 0, .2, s * 1.2, 0, .15], 3)); return add(g, b, m); };
    scene.add(g); return { g, l: wing(-1), r: wing(1), x: rnd() * 22, y: rnd() * 7, p: rnd() * 9 };
  });

  const mouse = { x: 0, y: 0 }, at = { x: 0, y: 0 }, look = new THREE.Vector3();
  let tall = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; tall = 1 - smooth(.8, 1.3, camera.aspect); camera.fov = 38 + tall * 14; camera.updateProjectionMatrix();
    sky.uniforms.tall.value = tall; water.tallPx.value = h * ratio;
  }
  function render(t: number) {
    at.x += (mouse.x - at.x) * .04; at.y += (mouse.y - at.y) * .04;
    camera.position.set(at.x * 2.2 + tall * 6, 4.6 - at.y * .6, 14);
    camera.lookAt(look.set(at.x * .8 + tall * 14, 15 + tall * 7, -90)); dome.position.copy(camera.position);
    sky.uniforms.time.value = water.time.value = t;
    for (const b of birds) { const f = sin(t * 7 + b.p * 3) * .5; b.l.rotation.z = -f; b.r.rotation.z = f; b.g.position.set(-2 + b.x + sin(t * .07 + b.p * .2) * 14, 27 + b.y + cos(t * .4 + b.p), -80); }
    renderer.render(scene, camera);
  }

  /* ── Run only while the header is on screen ── */
  let raf = 0, last = 0, slow = 0, visible = true;
  const loop = (now: number) => {
    if (now - last < 12) { raf = requestAnimationFrame(loop); return; }
    render(now / 1000);
    const dt = now - last; last = now; slow = dt > 24 && dt < 200 ? slow + 1 : max(0, slow - 1);
    if (slow > 45 && ratio > .8) { ratio *= .8; renderer.setPixelRatio(ratio); resize(); slow = 0; }
    raf = requestAnimationFrame(loop);
  };
  const sizes = new ResizeObserver(() => { resize(); render(reduced ? 4 : last / 1000); }); sizes.observe(canvas);
  const onScreen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible && !reduced) raf = requestAnimationFrame(loop); });
  onScreen.observe(canvas);
  const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; } };
  if (!reduced) addEventListener('pointermove', move);
  resize(); render(4);
  return () => { cancelAnimationFrame(raf); sizes.disconnect(); onScreen.disconnect(); removeEventListener('pointermove', move); renderer.dispose(); };
}
