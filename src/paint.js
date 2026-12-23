// Car paint. Every finish is computed from the position on the car (object space, metres), so it needs no UVs or texture files.
import * as THREE from 'three';
import { lite } from './tier.js';
// The picture's alpha channel carries how mirror-like the road is (1 = not at all), so glows and shadows must add light without touching it.
const KEEP = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const LIGHT = { ...KEEP, blendDst: THREE.OneFactor }, SHADE = { ...KEEP, blendDst: THREE.OneMinusSrcAlphaFactor };
export const time = { value: 0 };
const C = c => new THREE.Color(c), DENTS = 6;
const LIB = `
uniform float uT,uDirt,uDecal; uniform vec4 uDim; uniform vec3 uC,uA; uniform mat3 normalMatrix; varying vec3 vP,vO; varying float vDent;
float h1(vec3 p){ p=fract(p*vec3(.1031,.11369,.13787)); p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
vec3 h3(vec3 p){ return vec3(h1(p),h1(p+17.1),h1(p+41.7)); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return n3(p)*.55+n3(p*2.1+3.)*.28+n3(p*4.3+7.)*.17; }
vec4 vor(vec3 p){ vec3 i=floor(p),f=fract(p),id=vec3(0.); float a=9.,b=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 r=g+h3(i+g)*.9-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=i+g; } else if(d<b) b=d; } return vec4(id,sqrt(b)-sqrt(a)); }
vec2 pl(vec3 p,vec3 n){ n=abs(n); return n.y>max(n.x,n.z)*.8?p.xz:n.x>n.z?p.zy:p.xy; }
float band(float a,float b,float x){ float w=fwidth(x)+1e-4; return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x); }
vec3 hue(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
`;
// Earned decals, in the accent colour: 1 claws 2 bolt 3 checker 4 contours 5 halftone 6 licks 7 laurel 8 shatter. D = height, length of the car; returns how much of the decal is here.
const DECAL = `
float decal(vec3 P,vec3 O,float fd){ float H=uDim.y>0.?uDim.y:1.4,L=uDim.z>0.?uDim.z:4.3,Y=uDim.x>0.?uDim.x:.3,k=0.; bool up=abs(O.y)>max(abs(O.x),abs(O.z))*.9; float z=P.z/L,y=(P.y-Y)/H,v=up?abs(P.x)*.8+.62:P.y,w=fwidth(v)+fwidth(P.z)+1e-4;
  if(uDecal<1.5){ for(int i=0;i<4;i++){ float s=P.z-.55+float(i)*.27+v*.75-.5,q=clamp((v-.34-float(i)*.03)/.72,0.,1.); k=max(k,smoothstep(w,-w,abs(s+.018*sin(v*47.+float(i)*3.))-.062*sin(q*3.14159))); } k*=up?step(abs(P.x),.62):1.; }
  else if(uDecal<2.5){ float t=abs(fract(P.z*1.15)-.5)*.44,c=.5+t+(up?.35:0.),h=.1*smoothstep(-.42,.3,z)+.012; k=smoothstep(w,-w,abs(v-c)-h)*step(abs(z),.44); }
  else if(uDecal<3.5){ vec2 q=up?P.xz:P.zy; q*=7.5; vec2 id=floor(q); float g=smoothstep(.12,-.42,z); k=step(.5,fract((id.x+id.y)*.5))*step(h1(vec3(id,3.)),g*1.5); }
  else if(uDecal<4.5){ float n=fb(P*1.15+7.)*11.,f=abs(fract(n)-.5); float a=fwidth(n); k=smoothstep(.09+a,.09-a*.2,.5-f)*smoothstep(1.,.3,a); }
  else if(uDecal<5.5){ vec2 q=(up?P.xz:P.zy)*11.; q.x+=mod(floor(q.y),2.)*.5; float r=.62*smoothstep(-.1,.5,-z+.12),a=length(fwidth(q)); k=smoothstep(r+a,r-a,length(fract(q)-.5)+.03)*step(.02,r); }
  else if(uDecal<6.5){ float u=up?abs(P.x)*1.15:v*1.15,t=.5+.5*sin(u*17.+1.5*sin(P.z*2.4)),e=L*.5-P.z,q=.62+.95*pow(t,2.2)+.22*sin(u*7.); k=smoothstep(q+.02,q-.02,e); k-=.75*smoothstep(q-.12,q-.15,e)*smoothstep(q-.3,q-.17,e); }
  else if(uDecal<7.5){ vec2 q=up?vec2(P.x,P.z-L*.24):vec2(P.z+.05,v-.66); float r=length(q),a=atan(q.x,q.y+1e-4),s=abs(a),R=up?.3:.24; float g=fract(s*4.4),lf=.052*sin(g*3.14159)*step(.5,s)*step(s,2.9); k=smoothstep(.006+w,.006-w,abs(r-R)-.004)*step(.5,s)*step(s,2.95); k=max(k,smoothstep(w,-w,abs(abs(r-R)-.03-.02*g)-lf*.55)*step(.01,lf)); k=max(k,smoothstep(w,-w,max(abs(q.x)*1.7+q.y,-q.y)-.075)); }
  else { vec4 s=vor(P*vec3(2.3,2.3,2.)+4.); float h=h1(s.xyz),g=smoothstep(.34,-.3,z); k=max(step(h,g*.62)*(.55+.45*step(h,.25)),0.); k*=smoothstep(.0,.03+w*2.,s.w); }
  return clamp(k,0.,1.); }
`;
// Each finish may set: c colour, r roughness, m metalness, e light it gives off, b bump (object space). fd fades fine detail with distance.
const F = {
  4: 'c=mix(uC,uA,pow(1.-fr,1.6)); c=mix(c,hue(fr*.8+P.y*.2)*.8,.14); m=.7; r=.28;',
  5: 'vec2 q=pl(P,O)*46.; float w=step(.5,fract((floor(q.x)+floor(q.y*.5+floor(q.x)*.5))*.5)); float l=mix(abs(fract(q.x)-.5),abs(fract(q.y)-.5),w); c=mix(uC*.25+.012,uC*.5+.05,mix(.35,(1.-l*1.6)*mix(.35,1.,w),fd)); r=.42; m=.55;',
  6: `vec2 g=vec2(P.x*1.25,P.z*.72+.12); float R=length(g),an=atan(g.y,g.x)*2.+log(R+.12)*3.6-uT*.12; float n=fb(P*1.7+4.),n2=fb(P*3.1+vec3(uT*.02,9.,0.));
    float arm=pow(.5+.5*cos(an+n*2.2),2.5)*exp(-R*.8)*smoothstep(.02,.3,R); c=mix(vec3(.002,.002,.01),uC*.4,n*n); coat=.55;
    e=arm*mix(uA,vec3(.45,.7,1.),n2)*1.7*(.35+n2)+exp(-R*R*14.)*vec3(1.,.82,.6)*1.6+uC*pow(n2,3.)*2.2+uA*pow(n,6.)*2.+vec3(.9,.15,.5)*pow(fb(P*1.3+20.),7.)*4.;
    for(int i=0;i<3;i++){ float s=i==0?16.:i==1?34.:62.; vec3 k=P*s,id=floor(k); float h=h1(id+float(i)*7.),d=length(fract(k)-.5-(h3(id)-.5)*.5); e+=mix(vec3(.7,.85,1.),vec3(1.,.8,.6),fract(h*71.))*step(i==0?.965:.955,h)*smoothstep(i==0?.2:.34,.0,d)*(i==0?5.:2.4)*(.55+.45*sin(uT*2.+h*400.))*mix(.3,1.,fd); } r=.45; m=0.;`,
  7: `vec3 q=P*2.3+(fb(P*2.)-.5)*1.3; vec4 v=vor(q); float w=fb(P*3.+vec3(0.,0.,uT*.25)); float k=smoothstep(.16+.1*w,.0,v.w),core=smoothstep(.05,.0,v.w); float ht=.45+.55*sin(uT*.8+h1(v.xyz)*6.3)*.5+.4*w+smoothstep(.9,.2,P.y)*.5;
    c=mix(uC*.6,vec3(.035,.025,.022),.5)*(.4+fb(P*14.)); e=(uA*vec3(1.,.55,.4)*k*k*2.2+vec3(1.,.62,.2)*core*3.2)*ht; r=.8-.5*k; m=.05; b=(h3(v.xyz)-.5)*.35;`,
  8: `float x=P.z*1.1+(fb(vec3(P.z*.9,P.x,uT*.12))-.5)*2.4; float f1=pow(abs(sin(x*2.2+uT*.25)),7.),f2=pow(abs(sin(x*3.4-uT*.18+2.)),10.); float rise=smoothstep(.25,.75,P.y)*smoothstep(1.5,.7,P.y+.35*n3(vec3(P.z*7.,uT*.3,1.)));
    c=uC*.5; coat=.5; e=(uA*f1*1.1+vec3(.4,.2,1.)*f2*.8)*(.25+rise)*(.55+.6*n3(vec3(P.z*16.,P.y*1.2,uT*.6)))+vec3(.1,.35,.5)*pow(1.-fr,3.)*.3; r=.3; m=.2;`,
  9: 'float t=uT*.35; vec3 q=P*2.4+vec3(0.,t,t*.6); float d=.09,a0=fb(q); b=vec3(fb(q+vec3(d,0.,0.))-a0,fb(q+vec3(0.,d,0.))-a0,fb(q+vec3(0.,0.,d))-a0)*-2.4; c=mix(uC,uA,smoothstep(.35,.7,a0)*.35); r=.045; m=1.;',
  10: `float sc=smoothstep(.35,.5,abs(fract(P.y*38.-uT*1.5)-.5)); vec3 gq=abs(fract(P*5.)-.5); float gd=smoothstep(.47,.495,max(gq.y,gq.z)); float gl=step(.93,h1(vec3(floor(P.y*9.),floor(uT*7.),1.))); float sw=smoothstep(.09,.0,abs(fract(P.z*.18-uT*.16)-.5));
    c=uC*.12; coat=.35; e=uA*(pow(1.-fr,4.)*1.1+sc*.035*fd+gd*.34+sw*.5+gl*.4+.015)+vec3(1.,.15,.6)*gl*.4; r=.3; m=.1;`,
  11: `vec2 q=pl(P,O)*9.,id=floor(q),f=fract(q)-.5; float h=h1(vec3(id,3.)); if(h>.5) f=f.yx; float ln=h<.25||h>.75?abs(f.x):abs(abs(f.x+f.y)-.0); float t=smoothstep(.065,.03,ln)*step(.22,fract(h*37.)); float nd=smoothstep(.17,.13,length(f))*step(.8,fract(h*91.)); float pu=pow(fract((id.x+id.y)*.07-uT*.55+h*.15),9.);
    c=uC*(.7+.6*n3(P*3.)); e=uA*(t*(.32+pu*5.)+nd*1.3); c=mix(c,vec3(.02),t); r=.32; m=.6;`,
  12: `vec4 v=vor(P*2.7); vec4 w=vor(P*7.+3.); b=(h3(v.xyz)-.5)*.75+(h3(w.xyz)-.5)*.16; float ck=smoothstep(.07,.0,v.w); float dp=fb(P*2.+h3(v.xyz)); c=mix(uC*vec3(.015,.12,.3),uC*vec3(.3,.62,.9),dp*dp*1.5)*(.35+.8*h1(v.xyz)); c=mix(c,uA,ck*.5); e=uC*vec3(.35,.7,1.)*(pow(1.-fr,2.5)*.5+.06)+uA*ck*.12; r=.09+.3*ck; m=.12;`,
  13: `c=mix(uC,vec3(1.),.25)+.05*hue(fr+.2); r=.24; m=.18; float br=0.; { float y=P.y+.18*sin(P.z*2.3)+.1*sin(P.z*5.1+1.)-.72; br=smoothstep(.022,.012,abs(y))+smoothstep(.014,.007,abs(P.y-.72+.34*sin(P.z*1.7+2.)))*step(0.,P.z); } c=mix(c,vec3(.11,.05,.045),clamp(br,0.,1.));
    for(int i=0;i<3;i++){ float s=i==0?1.9:i==1?3.1:5.6; vec2 q=pl(P,O)*s+float(i)*4.7,id=floor(q); vec3 h=h3(vec3(id,float(i))); if(h.x>(i==2?.55:.42)){ vec2 f=fract(q)-.5-(h.yz-.5)*.45; float a=atan(f.y,f.x)+h.x*20.,l=length(f),pt=.17+.075*abs(cos(a*2.5)); float in1=smoothstep(pt+.015,pt-.015,l); vec3 pk=mix(uA,vec3(1.,.82,.88),smoothstep(.03,.22,l)*.85+h.y*.15); pk=mix(pk,vec3(.95,.75,.2),smoothstep(.045,.03,l)); c=mix(c,pk,in1); } }`,
  14: 'vec4 v=vor(P*vec3(17.,17.,12.)+fb(P*5.)*2.); float g=h1(v.xyz); c=mix(vec3(.012),vec3(.085),g*g)*mix(vec3(1.),uC*8.+.6,.3); b=(h3(v.xyz)-.5)*.3*fd; r=.38; m=.4; vec4 w=vor(P*1.55+(fb(P*2.3)-.5)*1.5); float vn=smoothstep(.055,.022,w.w)*smoothstep(.28,.45,fb(P*1.3+5.)); c=mix(c,uA,vn); r=mix(r,.16,vn); m=mix(m,1.,vn);',
  15: `float a0=fb(P*vec3(1.4,1.2,1.05)+vec3(2.,0.,uT*.03)),a1=fb(P*1.9+11.); vec2 q=pl(P,O)*13.; float rw=floor(q.x); q.y+=mod(rw,2.)*.5; vec2 f=fract(q)-vec2(0.,.5); float sc=abs(length(f*vec2(1.,1.15))-.62); float ed=smoothstep(.09,.03,sc)*fd;
    c=uC; float rd=smoothstep(.535,.55,a0),bk=smoothstep(.66,.675,a1); c=mix(c,uA*(.75+.5*a1),rd); c=mix(c,vec3(.02,.022,.03),bk); c=mix(c,mix(vec3(.8,.62,.3),c*1.5,.4),ed*(.15+rd*.55)); r=.16; m=.12+.5*ed*rd; b=vec3(0.,f.x,f.y)*.12*fd*rd;`,
  16: `float an=atan(P.x,P.z),R=length(P.xz); float sw=fb(vec3(an*1.6+R*3.-uT*.5,P.y*7.,R*2.)); c=vec3(.0015); e=uA*pow(1.-fr,7.)*(.3+sw*2.8)*2.2+vec3(1.,.9,.75)*pow(1.-fr,16.)*5.*sw; e+=uA*smoothstep(.035,.0,abs(P.y-.62-.05*sin(an*2.+uT)))*pow(sw,2.)*4.; r=.55; m=0.; coat=.25;`,
  17: `float n=fb(P*2.1+vec3(uT*.09,0.,uT*.05)),n2=fb(P*4.6-uT*.07); c=uC*(.25+1.9*n*n2*2.); float t=floor(uT*3.2),fl=step(.45,h1(vec3(t,1.,2.)))*(.4+.6*h1(vec3(floor(uT*24.),4.,1.))); vec3 q=P*1.7+h3(vec3(t))*9.; float bt=pow(1.-abs(fb(q)*2.-1.),34.)+.6*pow(1.-abs(fb(q*2.1+5.)*2.-1.),40.); e=uA*(bt*fl*7.+pow(n,5.)*fl*2.5+pow(1.-fr,4.)*.25); r=.34; m=.35;`,
  18: `vec4 v=vor(P*vec3(3.6,3.6,2.6)); float h=h1(v.xyz),ld=smoothstep(.075,.05,v.w); vec3 g=h<.38?uC:h<.55?uA:h<.72?vec3(.62,.04,.05):h<.86?vec3(.04,.42,.2):vec3(.35,.12,.6); g*=.65+.6*fb(P*9.+h*9.); c=mix(g*.55,vec3(.03),ld); e=g*g*(1.-ld)*(.55+.25*sin(uT*.6+h*20.)); r=mix(.1+.12*fb(P*20.),.5,ld); m=ld*.8; b=(h3(v.xyz)-.5)*.16*(1.-ld)+(fb(P*24.)-.5)*.1*fd;`,
  19: 'float n=fb(P*1.5),w=P.y*5.+n*7.+fb(P*4.)*1.6,bd=.5+.5*sin(w*7.); bd=mix(.5,smoothstep(.25,.75,bd),.35+.65*fd); c=mix(uC,vec3(.62,.6,.58),.45)*mix(.32,1.,bd); c=mix(c,uA,smoothstep(.58,.64,fb(P*vec3(1.,2.,.8)+8.))*.85); r=mix(.42,.2,bd); m=.95;',
};

/** Uniforms shared by every material on one car: colours plus up to six dents (position, depth). */
export const carUniforms = (cfg, mt) => ({ /** ride height, height, length, stripe design */ uDim: { value: mt ? new THREE.Vector4(mt.y0, mt.size[1], mt.size[2], [0, 3, 1, 2, 0, 3, 1, 3, 2][cfg.body - 14] ?? cfg.body % 4) : new THREE.Vector4() }, uDecal: { value: cfg.decal || 0 }, /** road dust, gathered while racing */ uDirt: { value: 0 }, uT: time, uC: { value: C(cfg.paint) }, uA: { value: C(cfg.accent) }, uGhost: { value: 0 }, uDent: { value: Array.from({ length: DENTS }, () => new THREE.Vector4(0, 0, 0, 0)) } });
const VERT = `uniform vec4 uDent[${DENTS}]; varying vec3 vP,vO; varying float vDent; float dn(vec3 p){ return sin(p.x*9.+p.y*5.)*sin(p.y*11.+p.z*4.)*sin(p.z*8.-p.x*6.); }\n`;
const DENT = `vP=position; vO=normal; vDent=0.; for(int i=0;i<${DENTS};i++){ vec4 d=uDent[i]; if(d.w>0.){ float w=smoothstep(1.25,.0,distance(position,d.xyz)); transformed-=normalize(d.xyz*vec3(1.,.25,1.))*d.w*w*(.85+.4*dn(position)); transformed.y-=d.w*w*.18; vDent+=w*d.w; } }`;

/** Adds dents (and, with a finish, special paint) to any built-in material. */
export function dress(mat, u, finish = -1) {
  const code = F[finish] || '', painted = finish >= 0; mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + DENT);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGhost;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(uGhost>0.&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*2.,4.)<2.*uGhost) discard;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif(uGhost>0.){ float gf=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.); gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.3,.78,1.)*(.18+1.7*gf),.7*uGhost); }'); if (!painted) return;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LIB + DECAL)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 P=vP,O=normalize(vO),c=diffuseColor.rgb,e=vec3(0.),b=vec3(0.); float r=roughness,m=metalness,coat=1.,fr=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),fd=smoothstep(.03,.004,length(fwidth(P)));\n${code}
        ${finish < 4 ? `/* deep candy coat: bright where it faces you, dark and richer at the edges, with a fine sparkle */ ${finish === 0 ? 'c=mix(c*c*.55,c*1.12,smoothstep(.05,.75,fr));' + (lite ? '' : ' c*=1.+(h1(floor(P*520.))-.5)*.3*fd;') : ''}
        if(uDim.y>0.){ float X=abs(P.x),k=0.,sl=P.z+P.y*.9,top=smoothstep(.2,.4,O.y);
          if(uDim.w<.5) k=(band(.07,.24,X)+band(.275,.29,X))*top; else if(uDim.w<1.5) k=(band(.2,.5,P.x)+band(.15,.17,P.x)+band(.53,.55,P.x))*top;
          else if(uDim.w<2.5){ vec2 q=pl(P,O)*vec2(9.,9.); q.x+=mod(floor(q.y),2.)*.5; float t=smoothstep(.1,-uDim.z*.5,P.z)*.37,d=length(fract(q)-.5),w=fwidth(q.x)+fwidth(q.y); w=min(w,.5); k=smoothstep(t+w,t-w,d+.02)*step(.001,t); }
          else k=band(-1.25,-.82,sl)+band(-.74,-.69,sl)+band(-1.38,-1.33,sl);
          k=clamp(k,0.,1.); c=mix(c,uA,k); m=mix(m,min(m,.15),k); r=mix(r,.42,k); coat*=1.-.65*k; /* satin stripes on gloss paint */ }` : ''}
        if(uDecal>.5){ float k=decal(P,O,fd); vec3 dc=distance(uA,uC)<.22?(dot(uC,vec3(.33))>.4?vec3(.02):vec3(.85)):uA; c=mix(c,dc,k); e*=1.-k*.8; m=mix(m,min(m,.2),k); r=mix(r,.36,k); }
        ${finish !== 5 && finish !== 16 ? `if(uDim.y>0.){ /* gloss carbon along the sills, edged with a pinstripe */ float sy=uDim.x+uDim.y*(.2+.07*smoothstep(uDim.z*.1,-uDim.z*.45,P.z)),w=fwidth(P.y)+1e-4,sk=smoothstep(sy+w,sy-w,P.y),pn=band(sy,sy+.014,P.y); ${lite ? 'float wv=.5;' : 'vec2 q=pl(P,O)*46.; float wv=step(.5,fract((floor(q.x)+floor(q.y*.5+floor(q.x)*.5))*.5));'} c=mix(c,vec3(.012)+vec3(.03)*mix(.5,wv,fd),sk); c=mix(c,uA,pn); e*=1.-sk; r=mix(r,.3,sk); m=mix(m,.4,sk); b*=1.-sk; }` : ''}
        ${lite ? '' : 'if(uDirt>.02) c=mix(c,vec3(.075,.062,.05),smoothstep(.7,.2,P.y)*smoothstep(.3,.7,fb(P*vec3(5.,9.,5.)))*uDirt);'}
        { float s=smoothstep(.02,.16,vDent*(.45+1.1*fb(P*13.))); float bare=smoothstep(.16,.34,vDent*(.3+1.3*fb(P*vec3(22.,40.,9.)))); c=mix(c,c*.5+.01,s*.5); e*=1.-s*.7; c=mix(c,vec3(.34,.33,.32),bare); r=mix(r,.55,s); m=mix(m,.8,bare); coat*=1.-s*.8; b+=(vec3(fb(P*8.),fb(P*8.+5.),fb(P*8.+9.))-.5)*s*1.5; }
        diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=r;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=m;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+normalMatrix*b);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=e;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=coat;\n#endif');
  }; mat.customProgramCacheKey = () => 'car' + finish; return mat;
}
export function paint(cfg, u, k = cfg.finish) {
  const o = { color: cfg.paint, roughness: .3, metalness: .72, clearcoat: 1, clearcoatRoughness: .04 };
  if (k === 0) { const l = C(cfg.paint).getHSL({}); if (l.s < .15 && l.l > .75) o.metalness = .12; }
  if (k === 1) Object.assign(o, { roughness: .62, metalness: .35, clearcoat: 0 }); if (k === 2) Object.assign(o, { color: C(cfg.paint).lerp(C('#ffffff'), .45), roughness: .05, metalness: 1, clearcoat: 0 }); if (k === 3) Object.assign(o, { color: C('#ffb84a').lerp(C(cfg.paint), .08), roughness: .16, metalness: 1 });
  return dress(new THREE.MeshPhysicalMaterial(o), u, k);
}
