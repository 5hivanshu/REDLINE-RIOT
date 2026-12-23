// Post-processing, particles, ribbons, skid marks.
import * as THREE from 'three';
import { LIGHT, SHADE } from './paint.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SUN, uN } from './world.js';
import { lite } from './tier.js';

const V = (...a) => new THREE.Vector3(...a);
const DEPTH = 'uniform highp sampler2D tDepth; uniform mat4 uInv; vec3 P(vec2 u){ vec2 n=u*2.-1.; return vec3(n.x*uInv[0].x+uInv[3].x,n.y*uInv[1].y+uInv[3].y,uInv[3].z)/(uInv[2].w*(texture2D(tDepth,u).x*2.-1.)+uInv[3].w); /* the inverse projection is mostly zeros, and this runs dozens of times a pixel */ }', VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
/** Soft contact shadows at half resolution: 16 rotated patterns, then a 4x4 depth-aware blur that removes the pattern again. */
class Occlusion extends Pass {
  constructor(camera, n) {
    super(); this.needsSwap = false; this.camera = camera; const rt = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = rt(); this.b = rt(); this.a.texture.minFilter = this.a.texture.magFilter = THREE.NearestFilter;
    const mat = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: f, depthTest: false, depthWrite: false });
    this.ao = mat({ tDepth: { value: null }, uInv: { value: camera.projectionMatrixInverse }, uPx: { value: new THREE.Vector2() }, uAsp: { value: 1 } }, `varying vec2 vUv; uniform vec2 uPx; uniform float uAsp; ${DEPTH}
      void main(){ vec3 p=P(vUv); if(p.z<-110.){ gl_FragColor=vec4(1.,.55,0.,1.); return; } vec3 r=P(vUv+vec2(uPx.x,0.))-p,l=p-P(vUv-vec2(uPx.x,0.)),t=P(vUv+vec2(0.,uPx.y))-p,b=p-P(vUv-vec2(0.,uPx.y)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
        vec2 m=mod(floor(gl_FragCoord.xy),4.); float j=fract((m.x*4.+m.y)*.4375+.03),R=1.4,s=min(.14,R*.75/-p.z),a=0.; for(int i=0;i<${n};i++){ float k=(float(i)+j+.1)/${n}.1,h=float(i)*2.4+j*6.283; vec3 v=P(vUv+vec2(cos(h)/uAsp,sin(h))*k*s)-p; float d=length(v)+1e-4; a+=max(0.,dot(v/d,n)-.12-.003*-p.z)*smoothstep(R,R*.3,d); }
        gl_FragColor=vec4(1.-min(.85,a/${n}.*2.4)*smoothstep(105.,60.,-p.z),-p.z/200.,0.,1.); }`);
    this.blur = mat({ tA: { value: this.a.texture }, uPx: this.ao.uniforms.uPx }, 'varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx; void main(){ vec2 c=texture2D(tA,vUv).rg; float s=0.,w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 q=texture2D(tA,vUv+vec2(x,y)*uPx).rg; float k=max(0.,1.-abs(q.g-c.g)*60./(.02+c.g*3.))+1e-3; s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,0.,0.,1.); }');
    this.q = new FullScreenQuad();
  }
  setSize(w, h) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); this.a.setSize(w, h); this.b.setSize(w, h); this.ao.uniforms.uPx.value.set(1 / w, 1 / h); }
  render(r, _, read) { const u = this.ao.uniforms; u.tDepth.value = read.depthTexture; u.uAsp.value = this.camera.aspect; this.q.material = this.ao; r.setRenderTarget(this.a); this.q.render(r); this.q.material = this.blur; r.setRenderTarget(this.b); this.q.render(r); }
}
/** The stock glow without its last step: writing back into the anti-aliased buffer cost a second full resolve. The grade adds the glow instead. */
class Glow extends UnrealBloomPass {
  render(r, _, read) {
    const q = this._fsQuad, draw = (m, rt) => { q.material = m; r.setRenderTarget(rt); q.render(r); }, D = UnrealBloomPass; let src = this.renderTargetBright;
    this.highPassUniforms.tDiffuse.value = read.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold; draw(this.materialHighPassFilter, src);
    for (let i = 0; i < this.nMips; i++) { const m = this.separableBlurMaterials[i], u = m.uniforms; u.colorTexture.value = src.texture; u.direction.value = D.BlurDirectionX; draw(m, this.renderTargetsHorizontal[i]); u.colorTexture.value = this.renderTargetsHorizontal[i].texture; u.direction.value = D.BlurDirectionY; draw(m, src = this.renderTargetsVertical[i]); }
    const u = this.compositeMaterial.uniforms; u.bloomStrength.value = this.strength; u.bloomRadius.value = this.radius; u.bloomTintColors.value = this.bloomTintColors; draw(this.compositeMaterial, this.renderTargetsHorizontal[0]);
  }
}
export function makePost(renderer, scene, camera, quality) {
  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { ...(lite && renderer.extensions.has('EXT_color_buffer_float') ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : { type: THREE.HalfFloatType }) /* phones: half the memory traffic; nothing there reads alpha */, samples: lite ? navigator.deviceMemory >= 8 ? 2 : 0 /* the biggest phones can smooth edges in the tile, the others do it in the last pass */ : [2, 2, 4][quality] })), v3 = () => ({ value: V(1, 1, 1) });
  const bloom = new Glow(new THREE.Vector2(256, 256), .17, .6, 1.2), occ = quality && !lite ? new Occlusion(camera, quality > 1 ? 12 : 8) : null;
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tAO: { value: null }, tGlow: { value: null }, uSun: v3(), uRush: { value: 0 }, uTint: { value: new THREE.Color(0, 0, 0) }, uWave: { value: new THREE.Vector4() }, uAsp: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) }, tDepth: { value: null }, uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Matrix4() }, uSunD: v3(), uHaze: v3(), uGlow: v3(), uFog: v3(), uSh: v3(), uHi: v3(), uSat: { value: 1 }, uProj: { value: camera.projectionMatrix }, uT: { value: 0 }, uBox: { value: new THREE.Matrix4() }, uEco: { value: 0 }, uShaft: { value: 0 }, uDof: { value: new THREE.Vector2() } },
    vertexShader: VERT,
    fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse,tAO,tGlow; uniform vec3 uSun,uSunD,uHaze,uGlow,uFog,uSh,uHi; uniform float uRush,uAsp,uSat,uShaft; uniform vec3 uTint; uniform vec4 uWave; uniform vec2 uRes,uDof; uniform mat4 uCam,uProj,uBox; uniform float uT,uEco;
      float r(vec2 p){ return fract(52.9829189*fract(dot(floor(p*uRes),vec2(.06711056,.00583715)))); }
      float L(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); } vec3 T(vec2 u){ vec3 c=max(texture2D(tDiffuse,u).rgb,0.); return c/(1.+L(c)); }
      #if FULL
      ${DEPTH} float open(vec2 u){ return step(.99998,texture2D(tDepth,u).x)*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.); }
      float box(vec3 v,float lo){ vec3 q=(uBox*vec4(v,1.)).xyz; return step(abs(q.x),1.5)*step(abs(q.z),3.1)*step(lo,q.y)*step(q.y,2.6); } float mine(vec3 v){ return box(v,.07); } float own(vec2 u){ return box(P(u),.24); } // is this the player's car?
      #endif
      void main(){ vec2 U=vUv; if(uWave.w!=0.){ vec2 q=(U-uWave.xy)*vec2(uAsp,1.); float wl=length(q),wk=(wl-uWave.z)/.09; U-=q/max(wl,1e-3)/vec2(uAsp,1.)*uWave.w*exp(-wk*wk); } // a blast bends the picture
        vec2 d=U-.5; float l=length(d*vec2(uAsp,1.)),j=r(U); vec4 px=texture2D(tDiffuse,U); vec3 c=px.rgb;
        #if LITE
        { vec2 o=.5/uRes; vec3 m=c/(1.+L(c)),A=T(U-o),B=T(U+vec2(o.x,-o.y)),C=T(U+vec2(-o.x,o.y)),E=T(U+o); float la=L(A),lb=L(B),lc=L(C),le=L(E),lm=L(m),lo=min(lm,min(min(la,lb),min(lc,le))),hi=max(lm,max(max(la,lb),max(lc,le))),ed=smoothstep(.05,.16,hi-lo);
          vec3 s=clamp(m+(m*4.-A-B-C-E)*.3,min(m,min(min(A,B),min(C,E))),max(m,max(max(A,B),max(C,E)))); if(ed>0.){ vec2 g=vec2(lc+le-la-lb,la+lc-lb-le); g=clamp(g/(min(abs(g.x),abs(g.y))+max((la+lb+lc+le)*.03,.008)),-6.,6.)/uRes; vec3 n=.5*(T(U-g/6.)+T(U+g/6.)),w=n*.5+.25*(T(U-g*.5)+T(U+g*.5)); float lw=L(w); if(lw<lo||lw>hi) w=n; s=mix(s,w,ed); } c=s/max(.02,1.-L(s)); }
        #else
        { vec2 e=.8/uRes; vec3 a=texture2D(tDiffuse,U+vec2(e.x,0.)).rgb,b=texture2D(tDiffuse,U-vec2(e.x,0.)).rgb,s=texture2D(tDiffuse,U+vec2(0.,e.y)).rgb,t=texture2D(tDiffuse,U-vec2(0.,e.y)).rgb; 
          // Smooth jagged edges (bright trim against dark road is what multisampling misses), sharpen everything else.
          vec2 o=.5/uRes; vec3 A=T(U-o),B=T(U+vec2(o.x,-o.y)),C=T(U+vec2(-o.x,o.y)),E=T(U+o); float la=L(A),lb=L(B),lc=L(C),le=L(E),lm=L(c/(1.+L(c))),lo=min(lm,min(min(la,lb),min(lc,le))),hi=max(lm,max(max(la,lb),max(lc,le))),ed=smoothstep(.05,.16,hi-lo);
          vec3 sh=clamp(c+(c*4.-a-b-s-t)*.24,min(c,min(min(a,b),min(s,t))),max(c,max(max(a,b),max(s,t))));
          if(ed>0.){ vec2 g=vec2(lc+le-la-lb,la+lc-lb-le); g=clamp(g/(min(abs(g.x),abs(g.y))+max((la+lb+lc+le)*.03,.008)),-6.,6.)/uRes; vec3 n=.5*(T(U-g/6.)+T(U+g/6.)),w=n*.5+.25*(T(U-g*.5)+T(U+g*.5)); float lw=L(w); if(lw<lo||lw>hi) w=n; w/=max(.02,1.-L(w)); sh=mix(sh,w,ed); }
          c=sh; }
        #endif
        #if FULL
        vec3 p=P(U); float ao=1.;
        #if !LITE
        if(uEco<1.5) ao=texture2D(tAO,U).r;
        if(uDof.y>0.){ // background blur; the subject stays sharp
          vec2 e=vec2(1.)/uRes; float nz=-p.z,nr=step(-P(U+vec2(e.x,0.)).z,nz*.7)+step(-P(U-vec2(e.x,0.)).z,nz*.7)+step(-P(U+vec2(0.,e.y)).z,nz*.7)+step(-P(U-vec2(0.,e.y)).z,nz*.7),co=clamp((nz-uDof.x)/nz,0.,1.)*uDof.y; vec3 s=c*.05; float w=.05; for(int i=0;i<20;i++){ float q=sqrt((float(i)+.5)/20.)*co,a=float(i)*2.4+j*1.5; vec2 u=U+vec2(cos(a)/uAsp,sin(a))*q; float z=-P(u).z,cq=clamp((z-uDof.x)/z,0.,1.)*uDof.y,k=smoothstep(co*.35,co*.75+1e-6,cq); s+=texture2D(tDiffuse,u).rgb*k; w+=k; } c=mix(s/w,min(c,s/w),nr*.2); /* soft rim round the subject, never a bright one */ }
        c*=mix(1.,ao,1.-smoothstep(1.5,4.,max(c.r,max(c.g,c.b))));
        // Wet road: follow the mirrored ray through the picture and show what it hits. shortcut: only things already on screen reflect, add a mirrored render if that ever looks wrong.
        float wet=clamp(1.-px.a,0.,1.);
        if(wet>mix(.03,.45,min(1.,uEco))&&uDof.y<=0.){ vec3 up=vec3(uCam[0].y,uCam[1].y,uCam[2].y),V=normalize(p),wp=(uCam*vec4(p,1.)).xyz; float rg=1.-wet; up=normalize(up+(sin(wp.zxy*vec3(5.1,0.,4.3)+uT*vec3(1.3,0.,1.7))*.006)); vec3 R=reflect(V,up),h; float t=.3,lt=0.,hit=0.; vec2 su=U;
          for(int i=0;i<SSR;i++){ if(uEco>1.5) break; h=p+R*t; vec4 q=uProj*vec4(h,1.); su=q.xy/q.w*.5+.5; if(su.x<0.||su.x>1.||su.y>1.||h.z>-.3) break; vec3 at=P(su); if(mine(at)>.5) break; float dz=at.z-h.z; /* nothing is seen through the player's own car */ if(dz>.02&&dz<.4+(t-lt)*1.3){ float t0=t; for(int k=0;k<5;k++){ float m=(lt+t)*.5; h=p+R*m; q=uProj*vec4(h,1.); su=q.xy/q.w*.5+.5; if(P(su).z>h.z) t=m; else lt=m; } if(abs(P(su).z-h.z)<.2+t*.05&&texture2D(tDiffuse,su).a>.97){ hit=smoothstep(60.,25.,t); break; } t=t0; } lt=t; t*=SSRG; }
          if(hit>0.){ vec3 rc=vec3(0.); float bl=(.003+.05*rg)*min(1.,t*.12); for(int i=0;i<6;i++) rc+=min(texture2D(tDiffuse,su+vec2(0.,(float(i)-2.5+(j-.5)*.4)*bl*.7)).rgb,vec3(1.1)); float F=.06+.94*pow(1.-max(0.,dot(-V,up)),4.),ed=smoothstep(0.,.08,min(su.x,1.-su.x))*smoothstep(1.,.9,su.y); c=mix(c,rc/6.,clamp((F*2.+.05)*wet*1.25,0.,.92)*ed*hit); } }
        #endif
        // Haze that hugs the ground and glows towards the sun.
        float D=length(p); vec3 rd=mat3(uCam)*(p/D); float sky=step(.99998,texture2D(tDepth,U).x); D=mix(D,2600.,sky); float t=clamp(rd.y*uFog.y*D,-6.,60.),f=uFog.x*exp(-max(0.,uCam[3].y-uFog.z)*uFog.y)*D*(abs(t)>1e-3?(1.-exp(-t))/t:1.),sd=max(dot(rd,uSunD),0.); vec3 fc=uHaze+uGlow*(pow(sd,5.)*.42+pow(sd,40.)*.7); c=mix(c,fc,(1.-exp(-f))*mix(1.,.8,sky));
        #endif
        c+=texture2D(tGlow,U).rgb;
        if(uRush>.01&&l>.34){ float k=uRush*.085*smoothstep(.34,.95,l); vec3 a=vec3(0.); for(int i=0;i<RUSH;i++){ float t=(float(i)+j)/float(RUSH); vec2 su=U-d*k*t; vec3 s=texture2D(tDiffuse,su).rgb*mix(vec3(1.08,1.,.92),vec3(.92,1.,1.08),t);
          #if FULL && !LITE
          s=mix(s,c,own(su));
          #endif
          a+=s; } float bl=smoothstep(.34,.6,l);
          #if FULL
          bl*=1.-own(U); // the world streaks past, your car stays crisp
          #endif
          c=mix(c,a/float(RUSH),bl); }
        #if FULL
        if(uSun.z>.01){ vec2 s=uSun.xy-U; float g=0.,o=0.; float ns=uEco>1.5?5.:float(FULL); for(int i=0;i<FULL;i++){ if(float(i)>=ns) break; g+=open(U+s*(float(i)+j)/ns*.92); } g/=ns; float sl=length(s*vec2(uAsp,1.)); vec3 sh=uGlow*g*g*uShaft*uSun.z*exp(-sl*1.7); c+=sh/(1.+dot(sh,vec3(9.))); /* never brighter than the road can bear */
          for(int i=0;i<4;i++) o+=open(uSun.xy+vec2(cos(float(i)*1.57),sin(float(i)*1.57)*uAsp)*.008); o*=uSun.z*.25*min(1.,uShaft*3.); vec2 q=d*vec2(uAsp,1.),h=(uSun.xy-.5)*vec2(uAsp,1.); float gh=smoothstep(.09,.07,length(q+h*.45))*.05+smoothstep(.045,.03,length(q+h*.8))*.09+smoothstep(.17,.16,length(q+h*1.25))*smoothstep(.12,.16,length(q+h*1.25))*.05; c+=uGlow*o*(exp(-abs(s.y)*130.)*exp(-abs(s.x)*2.6)*.5+gh+exp(-sl*9.)*.5); }
        #endif
        c+=uTint*(.1+.9*smoothstep(.25,1.,l));
        c*=1.-smoothstep(.55,1.35,l)*.42; c=pow(max(c,0.)*5.5,vec3(1.14))*.1818; float lu=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(lu),c,uSat),0.)*mix(uSh,uHi,smoothstep(.015,.45,lu));
        gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
        gl_FragColor.rgb+=(j-.5)*.008;
}`, defines: undefined,
  });
  grade.uniforms.tGlow.value = bloom.renderTargetsHorizontal[0].texture; if (occ) grade.uniforms.tAO.value = occ.b.texture; // ShaderPass clones its uniforms and drops render-target textures
  grade.material.defines = { LITE: lite ? 1 : 0, RUSH: lite ? 4 : 8, FULL: lite && quality ? 4 : [0, 10, 24][quality], SSR: [0, 20, 30][quality], SSRG: ['1.', '1.3', '1.19'][quality] }; if (quality) for (const t of [comp.renderTarget1, comp.renderTarget2]) t.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  comp.addPass(new RenderPass(scene, camera)); if (occ) comp.addPass(occ); comp.addPass(bloom); comp.addPass(grade);
  const p = V(), f = V(); let sunVis = 0;
  return {
    /** look = the arena's film settings; focus = distance that stays sharp (0 = no blur) */
    render(dt, rush, look, focus = 0, car = null, film = null) {
      if (car) { grade.uniforms.uBox.value.copy(car.matrixWorld).invert().multiply(camera.matrixWorld); } else grade.uniforms.uBox.value.makeScale(0, 0, 0);
      camera.getWorldDirection(f); p.copy(camera.position).addScaledVector(SUN, 1000).project(camera); const on = f.dot(SUN);
      const want = !look.night && on > .1 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(p.x), Math.abs(p.y)) - .9) * 1.4) * Math.min(1, (on - .1) * 2.5) : 0; sunVis += (want - sunVis) * Math.min(1, dt * 8);
      const u = grade.uniforms; u.uT.value += dt; if (film) { u.uTint.value.copy(film.tint); const w = film.wave; u.uWave.value.w = 0; if (w.t > 0) { f.set(w.x, w.y, w.z).project(camera); const q = 1 - w.t / w.d; if (f.z < 1) u.uWave.value.set(f.x * .5 + .5, f.y * .5 + .5, q * 1.1, w.k * (1 - q)); } } u.uSun.value.set(p.x * .5 + .5, p.y * .5 + .5, sunVis); u.uSunD.value.copy(SUN); u.uRush.value = rush; u.uAsp.value = camera.aspect; u.tDepth.value = comp.readBuffer.depthTexture; u.uInv.value.copy(camera.projectionMatrixInverse); u.uCam.value.copy(camera.matrixWorld);
      const h = u.uHaze.value, k = hazeC.set(look.haze); h.set(k.r, k.g, k.b); u.uGlow.value.set(...look.glow); u.uFog.value.set(...look.air); u.uSh.value.set(...look.sh); u.uHi.value.set(...look.hi); u.uSat.value = look.sat; u.uShaft.value = look.shaft; u.uDof.value.set(focus, focus ? look.blur ?? .016 : 0); comp.render(dt);
    },
    comp, bloom, grade, set glow(v) { bloom.enabled = v; grade.uniforms.tGlow.value = v ? bloom.renderTargetsHorizontal[0].texture : null; },
    dispose() { for (const p of comp.passes) p.dispose?.(); if (occ) { occ.a.dispose(); occ.b.dispose(); occ.ao.dispose(); occ.blur.dispose(); occ.q.dispose(); } for (const t of [comp.renderTarget1, comp.renderTarget2]) t.depthTexture?.dispose(); comp.dispose(); },
    /** 1 = reflect only real puddles; 2 = drop reflections, soft shading and most sun-shaft samples */ set eco(v) { grade.uniforms.uEco.value = v; if (occ) occ.enabled = v < 2; }, resize(w, h, pr) { grade.uniforms.uRes.value.set(w * pr, h * pr); comp.setPixelRatio(pr); comp.setSize(w, h); const b = quality > 1 ? 2 : 4; bloom.setSize(w * pr / b, h * pr / b); },
  };
}
const hazeC = new THREE.Color();

const CAP = 2200;
export function makeFx(scene) {
  const pos = new Float32Array(CAP * 3), col = new Float32Array(CAP * 4), siz = new Float32Array(CAP * 3), vel = new Float32Array(CAP * 3), eyeV = new THREE.Vector3(), eyeP = new THREE.Vector3(), P = Array.from({ length: CAP }, () => ({ life: 0 })); let head = 0, dim = 1, share = 1;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('pc', new THREE.BufferAttribute(col, 4)); g.setAttribute('ps', new THREE.BufferAttribute(siz, 3)); g.setAttribute('pv', new THREE.BufferAttribute(vel, 3));
  // Premultiplied blending: alpha 0 adds light (sparks), alpha 1 covers (smoke). ps = size, seed (seed 0 = plain dot), age 0..1 (+2 = burning: white hot, then red, then soot)
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uH: { value: 800 }, uV: { value: eyeV }, uAs: { value: 1.6 }, uSun: { value: SUN }, uDim: { value: 1 }, uN },
    vertexShader: 'attribute vec4 pc; attribute vec3 ps,pv; varying vec4 vC; varying float vS,vA,vH; varying vec3 vL,vK; uniform float uH,uAs; uniform vec3 uSun,uV; void main(){ vC=pc; vS=ps.y; vH=step(1.5,ps.z); vA=ps.z-2.*vH; vL=mat3(viewMatrix)*uSun; vec4 p=modelViewMatrix*vec4(position+vec3(0.,step(.001,pc.a)*ps.x*.4,0.),1.); /* smoke stands on the road instead of being sliced by it */ gl_Position=projectionMatrix*p; gl_PointSize=min(uH*.5,ps.x*uH/max(.1,-p.z)); vK=vec3(1.,0.,1.); if(ps.y<=0.&&ps.x<.3){ vec4 e=projectionMatrix*(p-vec4(mat3(viewMatrix)*(pv-uV)*.011,0.)); vec2 l=(gl_Position.xy/max(.1,gl_Position.w)-e.xy/max(.1,e.w))*vec2(uAs,1.); float n=length(l),k=1.+min(7.,n*uH*.5/max(1.,gl_PointSize)); vK=vec3(l/max(n,1e-5),k); gl_PointSize=min(uH*.25,gl_PointSize*k*.8); } /* a spark is a line as long as it flies during one picture */ vC*=smoothstep(1.4,4.6+min(3.,ps.x)+vH*3.,-p.z); /* fire right before the lens would hide the road */ }',
    fragmentShader: `varying vec4 vC; varying float vS,vA,vH; varying vec3 vL,vK; uniform float uDim;
      uniform sampler2D uN; // baked noise: one look-up, since blasts pile many billows on each other
      void main(){ vec2 q=gl_PointCoord*2.-1.; q.y=-q.y; float d=length(q); if(d>1.) discard; if(vS<=0.){ float e=length(vec2(dot(q,vK.xy),dot(q,vec2(-vK.y,vK.x))*vK.z)),a=smoothstep(1.,.1,e); a*=mix(1.,a*(.55+.45*dot(q,vK.xy)),step(1.01,vK.z)); gl_FragColor=vec4(vC.rgb*a,vC.a*a); return; }
        // A billow: a lumpy ball whose edge frays with age, lit from the sun's side so it has a bright and a dark face.
        float an=vS*9.+vA*(vS-.6)*1.6,c=cos(an),s=sin(an); vec2 r=mat2(c,s,-s,c)*q; float n=(texture2D(uN,r*(.13+.05*vA)+vS*vec2(3.,7.)).r-.47)*1.7+.5,a=smoothstep(0.,.42,1.-d+(n-.55)*(.9+vA*.5))*smoothstep(1.,.72,d); vec3 N=normalize(vec3(q,sqrt(max(0.,1.-d*d))+.15));
        float lt=.34+.95*clamp(dot(N,vL)*.5+.42+(n-.5)*1.3,0.,1.);
        if(vH<.5){ gl_FragColor=vec4(vC.rgb*a*lt,vC.a*a); return; }
        float t=clamp((1.-vA*1.25)*(.55+.6*(1.-d))+(n-.5)*1.15,0.,1.); vec3 f=mix(vec3(.05,.043,.04)*lt*uDim,vec3(.75,.07,.008),smoothstep(.12,.34,t)); f=mix(f,vec3(1.9,.5,.055),smoothstep(.3,.56,t)); f=mix(f,vec3(2.7,1.5,.5),smoothstep(.55,.9,t));
        a*=vC.a; gl_FragColor=vec4(f*a,a*(1.-.35*smoothstep(.4,.8,t))); }` }));
  pts.frustumCulled = false; pts.renderOrder = 6; scene.add(pts);
  const c = new THREE.Color(), rnd = Math.random, R = (a = 1) => (rnd() - .5) * 2 * a, rot = (q, x, y, z) => { const a = 2 * (q.y * z - q.z * y), b = 2 * (q.z * x - q.x * z), d = 2 * (q.x * y - q.y * x); return [x + q.w * a + q.y * d - q.z * b, y + q.w * b + q.z * a - q.x * d, z + q.w * d + q.x * b - q.y * a]; };
  const at = (car, x, y, z) => { const p = rot(car.vis.q, x, y, z); return [car.vis.x + p[0], car.vis.y + p[1], car.vis.z + p[2]]; };
  function spawn(x, y, z, vx, vy, vz, o) { if (share < 1 && rnd() > share) return; const p = P[head]; head = (head + 1) % CAP; Object.assign(p, { x, y, z, vx, vy, vz, life: o.life, max: o.life, s: o.s, grow: o.grow || 0, g: o.g || 0, drag: o.drag || 0, a: o.n ? .95 : o.a || 0, heat: o.n ? 2 : 0, seed: o.n || o.a && o.a < 1 ? .1 + rnd() : 0, fl: o.fl }); c.set(o.c).multiplyScalar((o.k || 1) * (o.a ? dim : 1)); p.r = c.r; p.gn = c.g; p.b = c.b; }
  // Skid marks laid on the road
  const SK = 1400, sp = new Float32Array(SK * 12), sc = new Float32Array(SK * 16), sg = new THREE.BufferGeometry(), si = []; let sh = 0; for (let i = 0; i < SK; i++) { const o = i * 4; si.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 4)); sg.setIndex(si); sg.setAttribute('e', new THREE.BufferAttribute(Float32Array.from({ length: SK * 4 }, (_, i) => i % 2 ? 1 : -1), 1));
  const skid = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -2, ...SHADE, vertexShader: 'attribute vec4 color; attribute float e; varying float a,x; varying vec2 w; void main(){ a=color.a; x=e; w=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float a,x; varying vec2 w; void main(){ float g=.75+.25*sin(x*17.),n=.8+.2*sin(w.x*3.1+sin(w.y*2.3)*2.); gl_FragColor=vec4(vec3(.012),a*g*n*smoothstep(1.,.55,abs(x))); }' })); skid.frustumCulled = false; skid.renderOrder = 1; scene.add(skid);
  const tracks = new Map(), TN = 22, hsl = (h, s, l) => c.setHSL(h, s, l);
  const COLS = { 0: t => hsl(.02 + .09 * (1 - t), 1, .5), 1: (t, T) => hsl((t * 1.1 + T * .6) % 1, 1, .55), 2: () => c.set('#8dff2a'), 3: t => hsl(.53 + t * .15, 1, .58), 4: t => hsl(.93 - t * .06, 1, .6) };
  class Trail { // two ribbons of light from the tail lamps
    constructor(style) { this.style = style; this.pts = []; this.p = new Float32Array(TN * 12); this.c = new Float32Array(TN * 16); const b = new THREE.BufferGeometry(), ix = []; for (let s = 0; s < 2; s++) for (let i = 0; i < TN - 1; i++) { const o = (s * TN + i) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } b.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); b.setAttribute('color', new THREE.BufferAttribute(this.c, 4)); b.setAttribute('e', new THREE.BufferAttribute(Float32Array.from({ length: TN * 4 }, (_, i) => i % 2 ? 1 : -1), 1)); b.setIndex(ix); this.mesh = new THREE.Mesh(b, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...LIGHT, vertexShader: 'attribute vec4 color; attribute float e; varying vec4 vC; varying float vE; void main(){ vC=color; vE=e; vec4 p=modelViewMatrix*vec4(position,1.); vC.a*=smoothstep(4.,16.,-p.z); /* never wires across the lens */ gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec4 vC; varying float vE; void main(){ float k=clamp(1.-abs(vE),0.,1.); gl_FragColor=vec4(vC.rgb*(k*k*.55+pow(k,9.)*1.6)+vec3(1.4)*pow(k,14.),vC.a); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; scene.add(this.mesh); this.on = 0; }
    update(car, dt, T) {
      this.on += ((car.boosting ? 1 : 0) - this.on) * Math.min(1, dt * 5); this.mesh.visible = this.on > .02 || this.pts.some(p => p.a > .02); const q = this.pts, a = at(car, .62, .62, -2.1), b = at(car, -.62, .62, -2.1);
      if (!q.length || Math.hypot(q[0].a0[0] - a[0], q[0].a0[2] - a[2]) > 1) { if (q.length && Math.hypot(q[0].a0[0] - a[0], q[0].a0[2] - a[2]) > 25) q.length = 0; q.unshift({ a0: a, b0: b, a: this.on }); if (q.length > TN) q.pop(); }
      if (!this.mesh.visible) return; for (let s = 0; s < 2; s++) for (let i = 0; i < TN; i++) { const e = q[Math.min(i, q.length - 1)], w = i ? (s ? e.b0 : e.a0) : s ? b : a, t = i / (TN - 1), h = .06 + .16 * (1 - t), al = i < q.length ? e.a * (1 - t) ** 1.6 * .6 * Math.min(1, (q.length - 1 - i) / 8) : 0, o = s * TN + i; this.p.set([w[0], w[1] - h, w[2], w[0], w[1] + h, w[2]], o * 6); COLS[this.style](t, T).multiplyScalar(3); this.c.set([c.r, c.g, c.b, al, c.r, c.g, c.b, al], o * 8); }
      this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.color.needsUpdate = true;
    }
    dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  }
  // Expanding rings for shockwaves, landings and skills
  const ringG = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), rings = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(ringG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...LIGHT, uniforms: { uC: { value: new THREE.Color() }, uK: { value: 0 } }, vertexShader: 'varying vec2 u; varying float z; void main(){ u=position.xz; vec4 p=modelViewMatrix*vec4(position,1.); z=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 u; varying float z; uniform vec3 uC; uniform float uK; void main(){ float d=length(u); float r=pow(smoothstep(.7,.97,d),3.)*smoothstep(1.,.97,d); gl_FragColor=vec4(uC*r*uK*1.5*smoothstep(2.5,8.,z),1.); }' })); m.visible = false; m.renderOrder = 5; scene.add(m); return { m, t: 0, d: 1, r: 1 }; }); let rh = 0;
  const ring = (x, y, z, color, r = 8, d = .6, inward) => { const e = rings[rh++ % rings.length]; Object.assign(e, { t: d, d, r, inward }); e.m.position.set(x, y + .3, z); api.lay?.(e.m); e.m.material.uniforms.uC.value.set(color); e.m.visible = true; };
  // Pickup orbs, missiles, oil, grapple lines
  const D = new THREE.Object3D(), mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
  const coreM = new THREE.MeshPhysicalMaterial({ color: '#0c0e12', metalness: .9, roughness: .12, clearcoat: 1, emissive: '#ff2f22', emissiveIntensity: .25 }), orb = mk(new THREE.OctahedronGeometry(.5, 0), coreM, 64), hoop = mk(new THREE.TorusGeometry(.86, .035, lite ? 4 : 8, lite ? 22 : 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb43a').multiplyScalar(3) }), 128), oil = mk(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#050407', roughness: .04, metalness: .3, iridescence: 1, iridescenceIOR: 1.7, transparent: true, opacity: .92, polygonOffset: true, polygonOffsetFactor: -3 }), 80);
  const rocketG = new THREE.CapsuleGeometry(.13, .8, 4, 12).rotateX(Math.PI / 2), rocket = mk(rocketG, new THREE.MeshStandardMaterial({ color: '#e9e8e2', metalness: .4, roughness: .3 }), 24);
  const parts = [new RoundedBoxGeometry(.6, .8, .26, 3, .06), new THREE.TorusGeometry(.12, .035, 6, 14).translate(-.08, .46, 0), new THREE.CylinderGeometry(.05, .07, .24, 10).rotateZ(-.6).translate(.27, .48, 0)].map(g => g.index ? g.toNonIndexed() : g), can = mk(mergeGeometries(parts), new THREE.MeshPhysicalMaterial({ color: '#c8140f', roughness: .35, clearcoat: .8, emissive: '#ff2010', emissiveIntensity: .35 }), 24), band = mk(new THREE.BoxGeometry(.61, .09, .275), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d0').multiplyScalar(1.4) }), 24);
  const lp = new Float32Array(36), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const line = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: new THREE.Color('#5fe08a').multiplyScalar(4) })); line.frustumCulled = false; scene.add(line);
  const put = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.setScalar(s); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }, done = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; };
  const api = {
    Trail, ring, spawn, count: { particles: 0 }, /** Share of particles that are made, 0..1. */ set share(v) { share = v; }, night(v) { dim = pts.material.uniforms.uDim.value = v ? .16 : 1; },
    items(race, t, dt) {
      let n = 0; if (race) for (const b of race.orbs) if (!b.off) { const y = b.y + 1.05 + Math.sin(t * 2 + b.s) * .1; put(orb, n, b.x, y, b.z, 1, 0, t * 1.5 + b.s, 0); put(hoop, n * 2, b.x, y, b.z, 1, t * 1.1 + b.s, t * .7, 0); put(hoop, n * 2 + 1, b.x, y, b.z, .8, 1.5 - t * .9, t + b.s, .6); if (++n > 63) break; } done(orb, n); done(hoop, n * 2);
      n = 0; if (race) for (const b of race.cans) if (!b.off && n < 24) { put(can, n, b.x, b.y + .85 + Math.sin(t * 2 + b.s) * .08, b.z, 1.25, 0, t * 1.4 + b.s, 0); put(band, n, b.x, b.y + .85 + Math.sin(t * 2 + b.s) * .08, b.z, 1.25, 0, t * 1.4 + b.s, 0); n++; } done(can, n); done(band, n);
      n = 0; let k = 0; if (race) for (const h of race.hazards) if (h.k === 'oil' && n < 80) put(oil, n++, h.x, h.y + .04, h.z, h.r * Math.min(1, h.t * 4, (h.life - h.t) * 2)); else if (h.k === 'fire' && rnd() < dt * 16) { spawn(h.x + R(.9), h.y + .15, h.z + R(.9), R(.4), 1.5 + rnd() * 2, R(.4), { life: .5 + rnd() * .5, s: .9, grow: .5, c: '#fff', n: 1 }); if (rnd() < .2) spawn(h.x, h.y + 1, h.z, R(.6), 2.2, R(.6), { life: 1.2, s: .8, grow: 2, c: '#2a2624', a: .3, k: .4, drag: .6 }); } done(oil, n);
      n = 0; if (race) for (const m of race.missiles) if (m.x !== undefined && n < 24) { put(rocket, n++, m.x, m.y, m.z, 1, 0, m.h, 0); for (let i = 0; i < 2; i++) spawn(m.x - Math.sin(m.h) * (.8 + i), m.y, m.z - Math.cos(m.h) * (.8 + i), R(.6), R(.4) + .3, R(.6), { life: .8, s: .5, grow: 1.4, c: '#d8d4cc', k: .8, a: .4, drag: 1 }); spawn(m.x - Math.sin(m.h) * .8, m.y, m.z - Math.cos(m.h) * .8, 0, 0, 0, { life: .08, s: 1.4, c: '#ff8a30', k: 5 }); } done(rocket, n);
      if (race) for (const o of race.cars) if (o.hook > 0 && o.hookTo && k < 6) { lp.set([o.vis.x, o.vis.y + .6, o.vis.z, o.hookTo.vis.x, o.hookTo.vis.y + .6, o.hookTo.vis.z], k++ * 6); } lg.setDrawRange(0, k * 2); lg.attributes.position.needsUpdate = true;
    },
    /** Continuous effects of one car: tyre smoke, dust, damage smoke, skill glows. */
    car(car, dt, dust, wet) {
      const v = Math.hypot(car.vx, car.vz), hit = p => rnd() < dt * p, gnd = car.air < .1;
      if (gnd && car.slip > 3.2 && v > 7 && !car.off) for (const s of [.8, -.8]) if (hit((lite ? 24 : 40) * Math.min(1.5, car.slip / 5))) { const p = at(car, s, .25, -1.6); spawn(...p, car.vx * .3 + R(1.4), .8 + rnd() * 1.6, car.vz * .3 + R(1.4), { life: 1.3 + rnd() * 1.1, s: .8, grow: 4.6, c: '#e4e0da', k: .85, a: .2, drag: 1.5 }); }
      if (gnd && (car.off || wet && v > 22) && v > 8 && hit(wet && !car.off ? 28 : 50)) { const p = at(car, R(.9), .15, -1.6); spawn(...p, car.vx * .35 + R(1.5), 1 + rnd() * 1.6, car.vz * .35 + R(1.5), { life: .7 + rnd() * .7, s: .6, grow: wet ? 2.2 : 3.6, c: wet ? '#c4ccd8' : dust, k: .8, a: wet ? .16 : .42, drag: 1.3, g: 1 }); }
      if (car.hp < 40 && hit(26)) { const p = at(car, R(.3), .8, 1.2); spawn(...p, car.vx * .5 + R(.5), 1.6, car.vz * .5 + R(.5), { life: 1.2, s: .5, grow: 2.6, c: car.hp < 18 ? '#1b1a1a' : '#8c8c8c', a: .5, k: .7, drag: .8 }); if (car.hp < 18) spawn(...p, car.vx * .8, 1.6, car.vz * .8, { life: .5, s: .5, grow: .9, c: '#fff', n: 1 }); }
      if (car.emp > 0 && hit(30)) { const p = at(car, R(.9), .4 + rnd() * .7, R(2)); spawn(...p, car.vx + R(3), R(3), car.vz + R(3), { life: .14, s: .35, c: '#5fd8ff', k: 7 }); }
      if (car.rail > 0 && gnd && hit(60)) { const p = at(car, rnd() < .5 ? .85 : -.85, .08, -1.4); spawn(...p, car.vx * .6, .4, car.vz * .6, { life: .3, s: .2, c: '#bfe4ff', k: 6 }); }
      if (car.boosting && !car.out) { if (hit(45)) { const p = at(car, rnd() < .5 ? .4 : -.4, .4, -2.4); spawn(...p, car.vx * .55 + R(1.5), R(1) + .6, car.vz * .55 + R(1.5), { life: .25 + rnd() * .3, s: .1, c: rnd() < .4 ? '#9fd4ff' : '#ff9a3a', k: 8, fl: 1 }); } if (hit(26)) { const p = at(car, R(.4), .4, -2.6); spawn(...p, car.vx * .8, R(.4), car.vz * .8, { life: .5, s: .25, grow: 1.5, c: '#8f8a86', a: .1, k: .8 }); } }
      if (car.well > 0 && hit(5)) ring(car.vis.x, car.vis.y, car.vis.z, '#8a5cff', 26, .8, true);
    },
    sparks(x, y, z, n = 14, col = '#ffb347', v = 9) { for (let i = 0; i < n; i++) spawn(x, y, z, R(v), rnd() * v * .8, R(v), { life: .25 + rnd() * .5, s: .07 + rnd() * .07, c: col, k: 9, g: 22, drag: .5 }); },
    debris(car, d, n) { const p = at(car, d[0] * 1.1, .5 + d[1] * .3, d[2] * 2.1), w = rot(car.vis.q, d[0], 0, d[2]); for (let i = 0; i < n; i++) spawn(...p, car.vx * .5 + w[0] * 3 + R(5), 2 + rnd() * 5, car.vz * .5 + w[2] * 3 + R(5), { life: 1 + rnd(), s: .1 + rnd() * .12, c: ['#1a1b1d', car.cfg.paint, '#9aa0a6'][i % 3], a: 1, k: .8, g: 17, drag: .2 }); api.sparks(...p, n * 2, '#ffb347', 6 + n * .3); },
    boom(x, y, z, k = 1) { /* k = how much fire: less when you are about to drive through it */ // white flash, rolling fireball, burning scraps, then a tall column of smoke
      for (let i = 0; i < 3; i++) spawn(x, y + 1.2, z, 0, 0, 0, { life: .1 + i * .05, s: (9 - i * 2) * k, c: '#ffd9a0', k: 1.5 - i * .4 });
      for (let i = 0; i < 14; i++) spawn(x + R(1.4), y + 1, z + R(1.4), R(3.4), 3.5 + rnd() * 6, R(3.4), { life: 2.2 + rnd() * 1.8, s: 1.6, grow: 5, c: i % 3 ? '#262322' : '#4a3a30', a: .7, k: .8, drag: 1 });
      for (let i = 0; i < 30 * k; i++) { const a = rnd() * 6.28, v = 3 + rnd() * 9; spawn(x + Math.cos(a) * .6, y + .5 + rnd(), z + Math.sin(a) * .6, Math.cos(a) * v, 1.5 + rnd() * 10, Math.sin(a) * v, { life: (.8 + rnd() * 1.1) * (.4 + .6 * k), s: 1, grow: (3.6 + rnd() * 1.6) * k, c: '#fff', drag: 2.7, n: 1 }); }
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; spawn(x + Math.cos(a), y + .2, z + Math.sin(a), Math.cos(a) * 17, .5 + rnd(), Math.sin(a) * 17, { life: 1.1 + rnd() * .6, s: .9, grow: 3.4, c: '#8a7d70', a: .3, k: .8, drag: 2.4 }); } // dust driven out along the road
            for (let i = 0; i < 16; i++) spawn(x, y + 1, z, R(13), 6 + rnd() * 11, R(13), { life: 1 + rnd(), s: .13, c: '#ff8a2a', k: 4, g: 15, drag: .3, fl: 1 });
      api.sparks(x, y + 1, z, 60, '#ffc060', 19); api.puff(x, y, z, '#6a5f55', 20); ring(x, y, z, '#ff8a3a', 17, .5); ring(x, y + .2, z, '#fff0d8', 9, .28); },
    puff(x, y, z, color, n = 14) { for (let i = 0; i < n; i++) { const a = rnd() * 6.28; spawn(x + Math.cos(a), y + .15, z + Math.sin(a), Math.cos(a) * 5, .6 + rnd(), Math.sin(a) * 5, { life: .8 + rnd() * .5, s: .7, grow: 2.6, c: color, a: .35, k: .8, drag: 3 }); } },
    /** The winner's own way to celebrate. i = its number among the victory effects, n = how much; later(s, f) runs f after s seconds. */
    victory(i, x, y, z, n, later) {
      const burst = (c, w = 1) => { const a = x + R(16), b = y + 9 + rnd() * 9, d = z + R(16); for (let q = 0; q < n * .35 * w; q++) { const u = rnd() * 6.28, v = rnd() * 2 - 1, r = Math.sqrt(1 - v * v), s = 9 + rnd() * 2; spawn(a, b, d, Math.cos(u) * r * s, v * s, Math.sin(u) * r * s, { life: 1.1 + rnd() * .7, s: .16, c, k: 7, g: 5, drag: 1.6 }); } };
      if (i === 1) for (let q = 0; q < 9; q++) later(q * .38, () => burst(['#ff3a2a', '#ffc93a', '#4ab8ff', '#7aff6a', '#ff6ad0'][q % 5])); else if (i === 2) for (let q = 0; q < 14; q++) later(q * .13, () => { for (const s of [5, -5]) for (let j = 0; j < n * .06; j++) spawn(x + s, y - 2.8, z, R(1.6), 11 + rnd() * 6, R(1.6), { life: .8 + rnd() * .5, s: .09, c: '#ffd08a', k: 9, g: 15, drag: .4 }); });
      else if (i === 3) for (let q = 0; q < 10; q++) later(q * .2, () => { for (let j = 0; j < n * .16; j++) spawn(x + R(11), y + 7 + rnd() * 3, z + R(11), R(1), -1, R(1), { life: 2.6 + rnd(), s: .13, c: j % 3 ? '#ffcb4a' : '#fff0b0', k: 2.2, g: 3, drag: 1.2 }); });
      else if (i === 4) for (let q = 0; q < 3; q++) later(q * .5, () => { this.ring(x, y - 2.8, z, '#bfe4ff', 15, .6); burst('#cfeaff', 1.3); for (let j = 0; j < 24; j++) spawn(x + R(.4), y - 3 + j * .8, z + R(.4), 0, 0, 0, { life: .22, s: 1.1, c: '#dff1ff', k: 9 }); });
      else if (i === 5) for (let q = 0; q < 12; q++) later(q * .16, () => { for (const s of [1, -1]) for (let j = 0; j < 3; j++) spawn(x + s * 4, y - 2.6, z, s * (2 + rnd() * 3), 2 + rnd() * 2.5, R(2), { life: 2.2 + rnd(), s: 1.1, grow: 2.6, c: s > 0 ? '#d8202c' : '#f0ede4', a: .5, k: .9, drag: 1 }); });
      else this.confetti(x, y, z, n);
    },
    confetti(x, y, z, n = 120) { for (let i = 0; i < n; i++) spawn(x + R(9), y + rnd() * 5, z + R(5), R(7), 5 + rnd() * 12, R(7), { life: 2.5 + rnd() * 2, s: .16, c: ['#e0161c', '#f1efe8', '#f1b21a', '#8d949c', '#e0161c'][i % 5], k: 1.1, a: 1, g: 7, drag: 1.1 }); },
    firework(x, y, z) { const h = ['#ff3a2a', '#ffb52e', '#fff1d8', '#5fb0ff'][Math.floor(rnd() * 4)]; for (let i = 0; i < 120; i++) { const a = rnd() * 6.28, b = Math.acos(R()), v = 26 + rnd() * 8; spawn(x, y, z, Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v, Math.sin(b) * Math.sin(a) * v, { life: 1.3 + rnd() * .7, s: .8, c: i % 4 ? h : '#fff4e0', k: 6, g: 9, drag: 1.2 }); } },
    skid(car) {
      if (!(car.slip > 2.6) || car.air > .1 || car.off || Math.hypot(car.vx, car.vz) < 5) { tracks.delete(car.id); return; } const last = tracks.get(car.id), cur = [.8, -.8].map(s => { const p = at(car, s, .035, -1.42); return p; });
      const gap = last ? Math.hypot(last[0][0] - cur[0][0], last[0][2] - cur[0][2]) : 0; if (last && gap < .5) return; tracks.set(car.id, cur); if (!last || gap > 6) return; const al = Math.min(.5, (car.slip - 2.4) * .09);
      for (const w of [0, 1]) { const o = sh * 12, a = last[w], b = cur[w]; let nx = b[2] - a[2], nz = -(b[0] - a[0]); const l = Math.hypot(nx, nz) / .13 || 1; nx /= l; nz /= l; sp.set([a[0] - nx, a[1], a[2] - nz, a[0] + nx, a[1], a[2] + nz, b[0] - nx, b[1], b[2] - nz, b[0] + nx, b[1], b[2] + nz], o); for (let i = 0; i < 4; i++) sc.set([.008, .008, .009, al], sh * 16 + i * 4); sh = (sh + 1) % SK; }
      sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true;
    },
    reset() { sp.fill(0); sg.attributes.position.needsUpdate = true; tracks.clear(); for (const p of P) p.life = 0; siz.fill(0); api.items(null, 0, 0); },
    update(dt, h, cam) {
      pts.material.uniforms.uH.value = h; if (cam && dt > 0) { eyeV.copy(cam.position).sub(eyeP).divideScalar(dt); if (eyeV.lengthSq() > 2e4) eyeV.set(0, 0, 0); eyeP.copy(cam.position); pts.material.uniforms.uAs.value = cam.aspect; }
      for (const e of rings) if (e.t > 0) { e.t -= dt; const q = 1 - Math.max(0, e.t) / e.d, k = e.inward ? 1 - q : q; e.m.scale.setScalar(.3 + e.r * (1 - (1 - k) ** 2)); e.m.material.uniforms.uK.value = e.inward ? q * (1 - q) * 2 : 1 - q; if (e.t <= 0) e.m.visible = false; }
      const was = api.count.particles; let n = 0; for (let i = 0; i < CAP; i++) { const p = P[i]; if (p.life <= 0) { if (siz[i * 3]) siz[i * 3] = 0; continue; } n++; p.life -= dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const q = Math.max(0, p.life / p.max), f = Math.min(1, q * 1.6), m = p.a && p.a < 1 ? p.a : 1; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; vel[i * 3] = p.vx; vel[i * 3 + 1] = p.vy; vel[i * 3 + 2] = p.vz; const j = i * 4; col[j] = p.r * f * m; col[j + 1] = p.gn * f * m; col[j + 2] = p.b * f * m; col[j + 3] = p.a * f; siz[i * 3] = Math.max(.02, p.s + p.grow * (1 - q * q)); /* bursts out, then slows */ siz[i * 3 + 1] = p.seed; siz[i * 3 + 2] = 1 - q + p.heat; }
      api.count.particles = n; if (n || was) g.attributes.position.needsUpdate = g.attributes.pc.needsUpdate = g.attributes.ps.needsUpdate = g.attributes.pv.needsUpdate = true;
    },
  }; return api;
}
