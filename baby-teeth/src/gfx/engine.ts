// Owns the WebGL renderer: environment lighting, the blurred backdrop pass and post effects.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const BLUR = new THREE.ShaderMaterial({
  uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, haze: { value: new THREE.Vector4() } }, vertexShader: VS, depthTest: false, depthWrite: false,
  fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 d; uniform vec4 haze; void main(){ vec4 c=texture2D(t,vUv)*.1964; vec2 o1=d*1.4117,o2=d*3.2941,o3=d*5.1765;
    c+=(texture2D(t,vUv+o1)+texture2D(t,vUv-o1))*.2969; c+=(texture2D(t,vUv+o2)+texture2D(t,vUv-o2))*.0945; c+=(texture2D(t,vUv+o3)+texture2D(t,vUv-o3))*.0104; float l=dot(c.rgb,vec3(.3,.6,.1)); c.rgb=mix(mix(c.rgb,vec3(l),haze.a*.45),haze.rgb,haze.a); gl_FragColor=c; }`,
});

export class Engine {
  r: THREE.WebGLRenderer; private composer: EffectComposer; private pass: RenderPass; private bloom: UnrealBloomPass; private grade: ShaderPass;
  private back: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]; private quad = new FullScreenQuad(BLUR);
  env: THREE.Texture; w = 1; h = 1;

  constructor(canvas: HTMLCanvasElement) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.env = this.makeEnv();
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, target);
    this.pass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.55, 1.0);
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uV: { value: 1 } }, vertexShader: VS,
      fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uV; void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; vec2 q=(vUv-.5)*vec2(1.05,.95);
        c*=1.-.8*uV*smoothstep(.14,.66,dot(q,q))*vec3(.62,.8,.7); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.03); gl_FragColor=vec4(c,1.); }`,
    });
    for (const p of [this.pass, this.bloom, this.grade, new OutputPass()]) this.composer.addPass(p);
    const t = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.back = [t(), t()];
  }

  /** A soft-box studio in mouth colours, baked once for reflections. */
  private makeEnv() {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 p; void main(){ vec3 c=mix(vec3(.30,.05,.09),vec3(.95,.52,.50),smoothstep(-.7,.7,p.y)); c+=vec3(.5,.42,.4)*smoothstep(.2,1.,p.z)*.7; gl_FragColor=vec4(c,1.); }',
    })));
    const box = (x: number, y: number, z: number, w: number, h: number, v: number, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    box(-7, 9, 9, 7, 5, 9); box(9, 6, 7, 2.5, 8, 5, 0xfff0e0); box(0, 13, -3, 12, 3, 4, 0xffd8d0); box(-12, 0, -4, 3, 9, 1.6, 0x9fd8ff);
    const g = new THREE.PMREMGenerator(this.r), t = g.fromScene(s, 0.02).texture; g.dispose(); return t;
  }

  private full = [1, 1]; private slow = 0; quality = 1;
  /** Drops resolution a step if frames stay slow, so weaker machines still play smoothly. */
  pace(dt: number) {
    this.slow = Math.max(0, this.slow + (dt > 0.021 ? 1 : -0.5)); if (this.slow < 90 || this.quality <= 0.5) return;
    this.slow = 0; this.quality -= 0.25; this.resize(this.full[0], this.full[1]);
  }
  resize(fw: number, fh: number) {
    this.full = [fw, fh]; const k = this.quality * Math.min(1, 2560 / fw), w = Math.round(fw * k), h = Math.round(fh * k); this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.composer.setPixelRatio(1); this.composer.setSize(w, h);
    this.bloom.setSize(w / 2, h / 2);
    for (const t of this.back) t.setSize(Math.round(w / 2), Math.round(h / 2));
  }

  /** Draws `behind` out of focus, then `scene` in focus over it. */
  render(scene: THREE.Scene, cam: THREE.Camera, behind?: { scene: THREE.Scene; cam: THREE.Camera; blur: number; haze: THREE.Color }, vignette = 1) {
    const r = this.r;
    if (behind) {
      const tm = r.toneMapping, [a, b] = this.back; r.toneMapping = THREE.NoToneMapping;
      const sh = r.shadowMap.autoUpdate; r.setRenderTarget(a); r.clear(); r.render(behind.scene, behind.cam); r.shadowMap.autoUpdate = sh;
      for (const k of [1, 1.9]) for (const [src, dst, dx, dy] of [[a, b, 1, 0], [b, a, 0, 1]] as const) {
        BLUR.uniforms.t.value = src.texture; BLUR.uniforms.d.value.set(dx * behind.blur * k / src.width, dy * behind.blur * k / src.height);
        const h = behind.haze; BLUR.uniforms.haze.value.set(h.r, h.g, h.b, k > 1 && dy ? 0.36 : 0);
        r.setRenderTarget(dst); this.quad.render(r);
      }
      r.setRenderTarget(null); r.toneMapping = tm; scene.background = a.texture;
    }
    this.pass.scene = scene; this.pass.camera = cam as THREE.PerspectiveCamera; this.grade.uniforms.uV.value = vignette;
    this.composer.render();
  }
}

/** Frees GPU memory held by a scene that won't be drawn again. */
export function dispose(root: THREE.Object3D) {
  root.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); (o as THREE.Light & { shadow?: THREE.LightShadow }).shadow?.dispose?.(); for (const k of [m.material].flat()) k?.dispose?.(); });
}
