// Owns the WebGL renderer: environment lighting and the frame itself. Each frame is drawn in high dynamic
// range, then given contact shadows, depth haze, depth of field, bloom and a film-style grade.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const screen = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 vUv;\n${fragmentShader}`, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
const DEPTH = /* glsl */`uniform sampler2D tDepth; uniform vec2 uClip, uTan;
float dist(vec2 u){ float d=texture2D(tDepth,u).r; return uClip.x*uClip.y/(uClip.y-d*(uClip.y-uClip.x)); }
// Snapped to the middle of a depth pixel: at half size the lookups fall between two, and flat ground would get stripes.
vec3 pos(vec2 u){ vec2 n=vec2(textureSize(tDepth,0)); u=(floor(u*n+.01)+.5)/n; float z=dist(u); return vec3((u*2.-1.)*uTan*z,-z); }`;


const depthU = { tDepth: { value: null as THREE.Texture | null }, uClip: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() } };
/** Darkens creases and the places where things touch. */
const AO = screen(`${DEPTH} uniform vec2 uPx; uniform float uR; void main(){
  vec3 p=pos(vUv); if(-p.z>uClip.y*.9){ gl_FragColor=vec4(1.); return; }
  vec3 a=pos(vUv+vec2(uPx.x,0.))-p, b=p-pos(vUv-vec2(uPx.x,0.)), c=pos(vUv+vec2(0.,uPx.y))-p, d=p-pos(vUv-vec2(0.,uPx.y));
  vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b, abs(c.z)<abs(d.z)?c:d));
  float rot=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))), s=0.; vec2 k=uR/(-p.z)/uTan*.5;
  for(int i=0;i<14;i++){ float r=(float(i)+.5)/14., g=rot+float(i)*2.39996; vec3 v=pos(vUv+vec2(cos(g),sin(g))*r*k)-p; float q=dot(v,v); s+=max(0.,dot(v,n)-.02)*max(0.,1.-q/(uR*uR))/(q+.03); }
  gl_FragColor=vec4(clamp(1.-s*uR*.135,0.,1.)); }`, { ...depthU, uPx: { value: new THREE.Vector2() }, uR: { value: 1.25 } });
const AO_BLUR = screen(`${DEPTH} uniform sampler2D t; uniform vec2 d; void main(){ float z=dist(vUv), s=0., w=0.; for(int i=-3;i<=3;i++){ vec2 u=vUv+d*float(i); float k=exp(-float(i*i)*.16)*max(.0001,1.-abs(dist(u)-z)*1.4); s+=texture2D(t,u).r*k; w+=k; } gl_FragColor=vec4(s/w); }`,
  { ...depthU, t: { value: null }, d: { value: new THREE.Vector2() } });
const COC = 'uniform vec4 uFocus; float coc(float z){ return max(smoothstep(uFocus.y,uFocus.z,z), uFocus.x>0. ? 1.-smoothstep(uFocus.x*.55,uFocus.x,z) : 0.); }';
/** Lens blur for the far distance, without smearing what is in focus. */
const LENS = screen(`${DEPTH} ${COC} uniform sampler2D t; uniform vec2 d; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-6;i<=6;i++){ vec2 u=vUv+d*float(i); float k=exp(-float(i*i)*.045)*(coc(dist(u))+.002); s+=min(texture2D(t,u).rgb,vec3(6.))*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`,
  { ...depthU, t: { value: null }, d: { value: new THREE.Vector2() }, uFocus: { value: new THREE.Vector4() } });
const MIX = screen(`${DEPTH} ${COC} uniform sampler2D t, tAo, tSoft; uniform vec4 uFog, uMist; uniform vec3 uAoTint, uLow, uEye; uniform mat3 uTurn; uniform vec2 uPx; void main(){
  vec3 c=texture2D(t,vUv).rgb; float z=dist(vUv), sky=0., blurK=0., f=0.;
  for(int i=0;i<4;i++){ float q=dist(vUv+uPx*vec2(i<2?-.75:.75,(i==0||i==2)?-.75:.75)), s=step(uClip.y*.9,q); sky+=s*.25; blurK+=coc(q)*(1.-s)*.25; f+=(1.-exp(-max(0.,q-14.)*uFog.a))*(1.-s)*.25; }
  float ao=mix(texture2D(tAo,vUv).r,1.,sky); vec3 lit=clamp(c*.6,0.,.7); c*=mix(mix(uAoTint,vec3(1.),lit),vec3(1.),ao);
  c=mix(c,texture2D(tSoft,vUv).rgb,blurK);
  // Haze thickens with distance and is deeper in colour lower down; mist lies in the pits.
  vec3 p=pos(vUv), w=uEye+uTurn*p; float up=normalize(uTurn*p).y; vec3 fog=mix(uLow,uFog.rgb,smoothstep(-.35,.45,up)); c=mix(c,fog,f*.9);
  float m=smoothstep(uMist.y,uMist.x,w.y)*(1.-sky)*uMist.z*(1.-exp(-z*.05)); gl_FragColor=vec4(mix(c,uFog.rgb*uMist.w,m),1.); }`,
  { ...depthU, t: { value: null }, tAo: { value: null }, tSoft: { value: null }, uFocus: LENS.uniforms.uFocus, uFog: { value: new THREE.Vector4() }, uAoTint: { value: new THREE.Color(0.2, 0.05, 0.09) }, uMist: { value: new THREE.Vector4() }, uLow: { value: new THREE.Color() }, uEye: { value: new THREE.Vector3() }, uTurn: { value: new THREE.Matrix3() }, uPx: { value: new THREE.Vector2() } });
const FINAL = screen(`uniform sampler2D t; uniform float uV, uT, uSat; uniform vec3 uShade, uGlow; uniform vec2 uPx; void main(){
  vec2 q=vUv-.5; float r2=dot(q,q); vec2 ca=q*r2*.0045;
  vec3 c=vec3(texture2D(t,vUv+ca).r,texture2D(t,vUv).g,texture2D(t,vUv-ca).b);
  vec3 near=(texture2D(t,vUv+vec2(uPx.x,0.)).rgb+texture2D(t,vUv-vec2(uPx.x,0.)).rgb+texture2D(t,vUv+vec2(0.,uPx.y)).rgb+texture2D(t,vUv-vec2(0.,uPx.y)).rgb)*.25; c=max(vec3(0.),c+clamp(c-near,-.12,.12)*.45);
  c*=mix(vec3(1.),vec3(.16,.09,.14),uV*smoothstep(.12,.62,dot(q*vec2(1.,1.06),q*vec2(1.,1.06))));
  float l=dot(c,vec3(.25,.65,.1)); c=mix(vec3(l),c,uSat); c*=mix(uShade,uGlow,smoothstep(.02,.55,l)); c=pow(max(c,0.)*5.,vec3(1.1))/5.*.98;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(fract(52.9829*fract(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(.06711,.00584))))-.5)*.014; }`,
  { t: { value: null }, uV: { value: 1 }, uT: { value: 0 }, uSat: { value: 1.12 }, uShade: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: new THREE.Color(1, 1, 1) }, uPx: { value: new THREE.Vector2() } }, { toneMapped: true });

export interface Shot {
  /** Distances from the camera: near blur starts, far blur starts, far blur is full. */
  focus?: [number, number, number]; lens?: number;
  fog?: THREE.Color; fogLow?: THREE.Color; fogAmount?: number; /** Mist: full below, gone above, how thick, how bright. */ mist?: [number, number, number, number]; vignette?: number; shade?: THREE.Color; glow?: THREE.Color; sat?: number; bloom?: number; ao?: number;
}
export const QUALITY = ['Fast', 'Balanced', 'Full'] as const;
const WHITE = new THREE.Color(1, 1, 1);

export class Engine {
  r: THREE.WebGLRenderer; private bloom: UnrealBloomPass; private quad = new FullScreenQuad(AO); private cv = new THREE.Vector2();
  private main: THREE.WebGLRenderTarget; private comp: THREE.WebGLRenderTarget; private half: THREE.WebGLRenderTarget[];
  env: THREE.Texture; w = 1; h = 1; /** Smoothed frames per second. */ fps = 60;

  constructor(canvas: HTMLCanvasElement) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.info.autoReset = false;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.env = this.makeEnv();
    const t = (o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.main = t({ samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.comp = t(); depthU.tDepth.value = this.main.depthTexture;
    this.half = [t({ type: THREE.UnsignedByteType }), t({ type: THREE.UnsignedByteType }), t(), t()];
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.6, 1.0);
  }

  /** A soft-box studio in mouth colours, baked once for reflections. */
  private makeEnv() {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 p; void main(){ vec3 c=mix(vec3(.20,.03,.07),vec3(.80,.46,.46),smoothstep(-.7,.8,p.y)); c+=vec3(.5,.42,.4)*smoothstep(.2,1.,p.z)*.45; gl_FragColor=vec4(c,1.); }',
    })));
    const box = (x: number, y: number, z: number, w: number, h: number, v: number, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    box(-7, 9, 9, 6, 4, 14); box(9, 6, 7, 1.6, 8, 8, 0xfff0e0); box(0, 13, -3, 12, 2, 6, 0xffd8d0); box(-12, 0, -4, 2, 9, 3, 0x9fd8ff); box(13, 2, -6, 2, 9, 3, 0xffb0c8); for (let i = 0; i < 5; i++) box(-3 + i * 1.7, 12, 5, 0.7, 2.2, 9);
    const g = new THREE.PMREMGenerator(this.r), t = g.fromScene(s, 0.012).texture; g.dispose(); return t;
  }

  /** Photographs a scene all round from one point, for use as a soft backdrop. */
  panorama(scene: THREE.Scene, at: THREE.Vector3) {
    const t = new THREE.WebGLCubeRenderTarget(384, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.1, 80, t), tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; c.position.copy(at); scene.add(c); c.update(this.r, scene); scene.remove(c); this.r.toneMapping = tm;
    const g = new THREE.PMREMGenerator(this.r), out = g.fromCubemap(t.texture); g.dispose(); t.dispose(); return out;
  }

  private full = [1, 1]; private slow = 0; private scale = 1;
  /** 0 is fastest, 2 is everything on. Drops by itself if frames stay slow. */
  level = 2; /** Set when the player picked the level, so it stays put. */ fixed = false;
  pace(dt: number) {
    if (dt > 0 && dt < 0.5) this.fps += (1 / dt - this.fps) * 0.04;
    if (this.fixed) return;
    this.slow = Math.max(0, this.slow + (dt > 0.021 ? 1 : -0.5)); if (this.slow < 90) return; this.slow = 0;
    if (this.level > 0) this.setLevel(this.level - 1); else if (this.scale > 0.5) { this.scale -= 0.25; this.resize(this.full[0], this.full[1]); }
  }
  setLevel(n: number) { this.level = n; this.scale = 1; this.slow = 0; this.resize(this.full[0], this.full[1]); }
  resize(fw: number, fh: number) {
    this.full = [fw, fh]; const k = this.scale * Math.min(1, [1280, 1920, 2560][this.level] / fw), w = Math.round(fw * k), h = Math.round(fh * k); this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false);
    const samples = this.level ? 4 : 2; if (this.main.samples !== samples) { this.main.dispose(); this.main.samples = samples; } this.main.setSize(w, h); this.comp.setSize(w, h); const w2 = Math.ceil(w / 2), h2 = Math.ceil(h / 2);
    for (const t of this.half) t.setSize(w2, h2); this.bloom.setSize(w2, h2);
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.quad.render(this.r); }

  /** Draws `scene`, then the shadows in creases, haze, lens and film work. */
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, o: Shot = {}, t = 0) {
    const r = this.r, { main, comp, half } = this, w2 = half[0].width, h2 = half[0].height; r.info.reset();
    r.setRenderTarget(main); r.clear(); r.render(scene, cam);
    const tan = Math.tan(cam.fov * Math.PI / 360); depthU.uClip.value.set(cam.near, cam.far); depthU.uTan.value.set(tan * cam.aspect, tan);
    AO.uniforms.uPx.value.set(1 / this.w, 1 / this.h); AO.uniforms.uR.value = o.ao ?? 1.25; this.pass(AO, half[0]);
    for (const [src, dst, x, y] of [[half[0], half[1], 1, 0], [half[1], half[0], 0, 1]] as const) { AO_BLUR.uniforms.t.value = src.texture; AO_BLUR.uniforms.d.value.set(x / w2, y / h2); this.pass(AO_BLUR, dst); }
    const f = o.focus ?? [0, 1e3, 1e4]; LENS.uniforms.uFocus.value.set(f[0], f[1], f[2], 0); const s = (o.lens ?? 1) * this.h / 1000;
    LENS.uniforms.t.value = main.texture; LENS.uniforms.d.value.set(s / w2, s * 0.35 / h2); this.pass(LENS, half[2]); LENS.uniforms.t.value = half[2].texture; LENS.uniforms.d.value.set(-s * 0.35 / w2, s / h2); this.pass(LENS, half[3]);
    const m = MIX.uniforms, g = o.fog ?? WHITE; m.t.value = main.texture; m.tAo.value = half[0].texture; m.tSoft.value = half[3].texture; m.uLow.value.copy(o.fogLow ?? g); m.uMist.value.set(...(o.mist ?? [-1e4, -1e4 + 1, 0, 1])); m.uEye.value.setFromMatrixPosition(cam.matrixWorld); m.uTurn.value.setFromMatrix4(cam.matrixWorld); m.uPx.value.set(1 / this.w, 1 / this.h); m.uFog.value.set(g.r, g.g, g.b, o.fogAmount ?? 0); this.pass(MIX, comp);
    this.bloom.strength = o.bloom ?? 0.22; this.bloom.render(r, comp, comp, 0, false);
    const q = FINAL.uniforms; q.t.value = comp.texture; q.uV.value = o.vignette ?? 1; q.uT.value = t; q.uSat.value = o.sat ?? 1.12; q.uShade.value.copy(o.shade ?? WHITE); q.uGlow.value.copy(o.glow ?? WHITE); q.uPx.value.set(1 / this.w, 1 / this.h); this.pass(FINAL, null);
  }
}

/** Frees GPU memory held by a scene that won't be drawn again. */
export function dispose(root: THREE.Object3D) {
  root.traverse(o => { const m = o as THREE.Mesh; if (!m.geometry?.userData.keep) m.geometry?.dispose(); (o as THREE.Light & { shadow?: THREE.LightShadow }).shadow?.dispose?.(); for (const k of [m.material].flat()) k?.dispose?.(); });
}
