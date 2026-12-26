// Surface shading. Every look in the game is a physical material with procedural detail
// added in the shader, so there are no texture files.
import * as THREE from 'three';

/** Smooth random values baked into a small 3D texture: one lookup instead of eight hashes. */
const baked = (() => {
  const N = 64, d = new Uint8Array(N * N * N); let k = 1234567; for (let i = 0; i < d.length; i++) { k = Math.imul(k ^ (k >>> 15), 2246822519) + 374761393 | 0; d[i] = (k >>> 13) & 255; }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
})();
/** Any material whose shader uses NOISE needs this uniform. */
export const noise = { uNoise: { value: baked } };
/** `vn` and `fbm` are quick. `vnh` and `fbh` are exact, for bumps, where the texture's coarse blending would show as steps. */
export const NOISE = /* glsl */`
precision highp sampler3D; uniform sampler3D uNoise;
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vnh(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float vn(vec3 p){ vec3 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return texture(uNoise,(i+f+.5)/64.).r; }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }
float fbh(vec3 p){ return .5*vnh(p)+.25*vnh(p*2.03+7.1)+.1875*vnh(p*4.12+21.5); }
`;

export interface Look {
  uniforms?: Record<string, THREE.IUniform>;
  vHead?: string; vert?: string; /** Edits `objectNormal`. */ normal?: string;
  fHead?: string;
  /** Edits `diffuseColor`. */ color?: string;
  /** Edits `roughnessFactor`. */ rough?: string;
  /** An expression giving surface height in world units, used to tilt the normal. May use `vWp` and `vOp`. */ bump?: string;
  /** Another vec2 varying the bump depends on. */ bumpVec?: string;
  /** Edits `totalEmissiveRadiance`; `ndv` is the facing ratio. */ glow?: string;
}
let serial = 0;
/** Adds shader code to a built-in material. `vWp` is world position, `vOp` object position. */
export function dress<M extends THREE.Material>(m: M, l: Look): M {
  const key = `look${serial++}`;
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, l.uniforms, noise);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWp; varying vec3 vOp;\n${l.vert ? NOISE : ''}${l.vHead ?? ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${l.normal ?? ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvOp = position;\n${l.vert ?? ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 q = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix*q;\n#endif\nvWp = (modelMatrix*q).xyz; }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWp; varying vec3 vOp;\n${NOISE}${l.fHead ?? ''}\n${l.bump ? `float bumpAt(vec3 vWp, vec3 vOp${l.bumpVec ? `, vec2 ${l.bumpVec}` : ''}){ return ${l.bump.replace(/\bvn\(/g, 'vnh(').replace(/\bfbm\(/g, 'fbh(')}; }` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ ${l.color ?? ''} }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ ${l.rough ?? ''} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${l.bump ? `{
        vec3 px=dFdx(vWp), py=dFdy(vWp), ox=dFdx(vOp), oy=dFdy(vOp); ${l.bumpVec ? `vec2 qx=dFdx(${l.bumpVec}), qy=dFdy(${l.bumpVec});` : ''}
        float h0=bumpAt(vWp,vOp${l.bumpVec ? `,${l.bumpVec}` : ''}), hx=bumpAt(vWp+px,vOp+ox${l.bumpVec ? `,${l.bumpVec}+qx` : ''})-h0, hy=bumpAt(vWp+py,vOp+oy${l.bumpVec ? `,${l.bumpVec}+qy` : ''})-h0;
        vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1); det*=faceDirection;
        vec3 gr=sign(det)*(hx*r1+hy*r2); vec3 bn=abs(det)*normal-gr; float bl=length(bn), face=smoothstep(.04,.3,dot(normal,normalize(vViewPosition))); if(bl>1e-12 && bl<1e12) normal=normalize(mix(normal,bn/bl,face)); }` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.); ${l.glow ?? ''} }`);
  };
  return m;
}

const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);
export const gloss = (color: THREE.ColorRepresentation, roughness = 0.3, extra: THREE.MeshPhysicalMaterialParameters = {}) => phys({ color, roughness, clearcoat: 0.8, clearcoatRoughness: 0.18, ...extra });

/** Wet flesh for gums, tongue, cheeks. */
export function flesh(color: THREE.ColorRepresentation, o: { bump?: string; rough?: number; glow?: string; color?: string } = {}) {
  return dress(phys({ color, roughness: o.rough ?? 0.4, clearcoat: 0.9, clearcoatRoughness: 0.16 }), {
    bump: o.bump ?? 'fbm(vWp*2.6)*.09 + vn(vWp*17.)*.006',
    color: `float n=fbm(vWp*1.3); diffuseColor.rgb*=mix(vec3(.62,.42,.50),vec3(1.12,1.06,1.02),n); ${o.color ?? ''}`,
    glow: `totalEmissiveRadiance += diffuseColor.rgb*vec3(.5,.12,.1)*(.07+.55*pow(1.-ndv,2.5)); ${o.glow ?? ''}`,
  });
}

/** Enamel of a whole tooth model: warm at the gum, bluish and translucent at the edge. */
export function toothEnamel(u: { grime: THREE.IUniform; dim: THREE.IUniform; lit: THREE.IUniform }, tint = '1.') {
  return dress(phys({ color: 0xffffff, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.08 }), {
    uniforms: { uGrime: u.grime, uDim: u.dim, uLit: u.lit },
    fHead: 'uniform float uGrime,uDim,uLit;',
    color: `float k=clamp(vOp.y,0.,1.); vec3 c=mix(vec3(.93,.80,.60),vec3(.96,.91,.82),smoothstep(0.,.45,k)); c=mix(c,vec3(.86,.91,.97),smoothstep(.72,1.05,k)*.6);
      c*=.95+.08*fbm(vOp*vec3(9.,1.5,9.));
      float g=smoothstep(.95-uGrime*.75,1.25-uGrime*.6,fbm(vOp*3.2+3.)+(1.-k)*.55); vec3 dirt=mix(vec3(.72,.55,.13),vec3(.42,.27,.07),fbm(vOp*7.));
      c=mix(c,dirt,g*.9*step(.01,uGrime)); c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.68,.54,.56),uDim); diffuseColor.rgb=c*${tint};`,
    rough: 'roughnessFactor=mix(roughnessFactor,.55,max(uDim,uGrime*.5));',
    bump: 'vn(vOp*vec3(14.,2.2,14.))*.012 + fbm(vOp*3.2+3.)*uGrime*.12',
    glow: 'totalEmissiveRadiance += vec3(.9,.42,.3)*.09*(1.-uDim)*pow(1.-ndv,1.5)*TINT + vec3(1.,.72,.25)*uLit*(.10+.7*pow(1.-ndv,2.));'.replace('TINT', tint),
  });
}

export const wood = () => dress(phys({ color: 0xe2ad6c, roughness: 0.62 }), {
  color: 'float g=fbm(vWp*vec3(1.6,11.,7.)); diffuseColor.rgb*=mix(vec3(.72,.60,.48),vec3(1.16,1.1,1.0),smoothstep(.25,.7,g));', bump: 'fbm(vWp*vec3(2.,16.,10.))*.02',
});
export const biscuit = () => dress(phys({ color: 0xd89a4e, roughness: 0.85 }), {
  color: 'float g=fbm(vOp*5.); diffuseColor.rgb*=mix(vec3(.62,.46,.34),vec3(1.2,1.12,.95),g); diffuseColor.rgb*=1.-.35*smoothstep(.5,.9,vn(vOp*26.));', bump: 'fbm(vOp*9.)*.05+vn(vOp*28.)*.012',
});
export const cotton = () => dress(phys({ color: 0xffffff, roughness: 1, sheen: 1, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xdfe9ff) }), {
  color: 'diffuseColor.rgb*=.86+.2*fbm(vOp*vec3(4.,14.,14.));', bump: 'fbm(vOp*vec3(5.,20.,20.))*.06+vn(vOp*60.)*.01', glow: 'totalEmissiveRadiance+=vec3(.10,.09,.1)*pow(1.-ndv,1.5);',
});
export const tartarRock = () => dress(phys({ color: 0xa06a38, roughness: 0.75, clearcoat: 0.25, clearcoatRoughness: 0.5 }), {
  color: 'float g=fbm(vWp*2.4); diffuseColor.rgb*=mix(vec3(.45,.36,.34),vec3(1.35,1.2,.95),g);', bump: 'fbm(vWp*4.)*.16+vn(vWp*22.)*.012',
});
export const slime = (color: THREE.ColorRepresentation) => dress(phys({ color, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }), {
  color: 'diffuseColor.rgb*=mix(vec3(.6,.55,.4),vec3(1.2,1.15,1.),fbm(vOp*4.));', bump: 'fbm(vOp*5.)*.06', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.10+.45*pow(1.-ndv,2.));',
});
export const sugar = (color: THREE.ColorRepresentation) => dress(phys({ color, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.35 }), {
  color: 'diffuseColor.rgb*=.82+.35*vn(vOp*24.);', bump: 'vn(vOp*30.)*.03', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*.12+vec3(1.)*step(.965,vn(vOp*38.+vWp*3.))*.8;',
});
export const candyGlass = (color: THREE.ColorRepresentation) => dress(phys({ color, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.88 }), {
  glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.16+.9*pow(1.-ndv,2.));',
});
export const gold = () => phys({ color: 0xffc040, metalness: 1, roughness: 0.24, clearcoat: 0.6, emissive: 0xb86a00, emissiveIntensity: 0.42 });
export const ink = () => gloss(0x1b0d18, 0.12, { clearcoat: 1 });
export const eyeGlow = (c: THREE.ColorRepresentation) => new THREE.MeshBasicMaterial({ color: c });

/** Soap-film bubble. */
export const film = (tint = 0x9fe8ff) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uTint: { value: new THREE.Color(tint) } },
  vertexShader: `varying vec3 vN,vV; uniform float uT; void main(){ vec3 p=position*(1.+.03*sin(position.y*6.+uT*4.)); vec4 q=modelViewMatrix*vec4(p,1.); vN=normalMatrix*normal; vV=-q.xyz; gl_Position=projectionMatrix*q; }`,
  fragmentShader: `varying vec3 vN,vV; uniform vec3 uTint; uniform float uT; void main(){ vec3 n=normalize(vN),v=normalize(vV); float f=1.-abs(dot(n,v)); vec3 ir=.5+.5*cos(6.283*(vec3(0.,.33,.67)+f*1.7+n.y*.35+uT*.08));
    vec3 h=normalize(v+normalize(vec3(-.5,.8,.7))); float s=pow(max(dot(n,h),0.),90.)*3.+pow(max(dot(n,normalize(v+vec3(.6,-.7,.3))),0.),40.)*.5;
    gl_FragColor=vec4(mix(uTint,ir,.45)*(.35+f*1.2)+s, .10+pow(f,2.4)*.85+s); }`,
});
/** Stretched, tooth-marked chewing gum. */
export const chewed = () => dress(gloss(0xff6aa9, 0.34, { clearcoat: 0.8, clearcoatRoughness: 0.3 }), { color: 'float n=fbm(vWp*1.7); diffuseColor.rgb=mix(vec3(.62,.06,.24),vec3(1.,.36,.62),smoothstep(.25,.72,n));', bump: 'fbm(vWp*vec3(1.6,3.2,1.6))*.22+vn(vWp*7.)*.03', glow: 'totalEmissiveRadiance+=vec3(1.,.22,.5)*(.05+.45*pow(1.-ndv,2.2));' });
/** Tartar set hard as slate, with violet light in its cracks. */
export const hardRock = () => dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.35 }), { color: 'float n=fbm(vWp*2.1); float cr=1.-smoothstep(.0,.05,abs(fbm(vWp*1.3+4.)-.48)); diffuseColor.rgb=mix(vec3(.035,.03,.06),vec3(.15,.13,.22),n);', bump: 'fbm(vWp*3.)*.3', glow: 'float c2=1.-smoothstep(.0,.035,abs(fbm(vWp*1.3+4.)-.48)); totalEmissiveRadiance+=vec3(.45,.16,1.)*c2*.9;' });
