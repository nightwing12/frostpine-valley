// What the light and air look like everywhere: one sun, haze that glows towards it, a sky with drifting cloud, and
// the materials that carry a landscape (rock, needles, ice). Colours here are linear light; film.js develops them.
import * as T from 'three'
export const SUN_DIR=new T.Vector3(-.62,.47,-.70).normalize()
const S=`vec3(${SUN_DIR.toArray().map(v=>v.toFixed(5))})`
// Values every material can read, whatever it is made of: haze and glow of the air, how light it is for things that
// are only pictures, and two warm lamps (the lantern, the chalet's windows). hours.js moves them.
export const GLOBAL={uHaze:{value:new T.Vector3(.397,.578,.838)},uAirGlow:{value:new T.Vector3(1,.66,.34)},uLit:{value:new T.Vector3(1,1,1)},uThick:{value:1},uMood:{value:new T.Vector3()},uLampA:{value:new T.Vector4()},uLampB:{value:new T.Vector4()},uDen:{value:new T.Vector3()},uShadeFar:{value:new T.Vector2(1e5,2e5)}}
{const own=Symbol('compile'),wrap=Symbol('wrapped');Object.defineProperty(T.Material.prototype,'onBeforeCompile',{configurable:true,set(f){this[own]=f;this[wrap]=(s,r)=>{Object.assign(s.uniforms,GLOBAL);f.call(this,s,r)}},get(){return this[wrap]??=s=>{Object.assign(s.uniforms,GLOBAL)}}});T.Material.prototype.customProgramCacheKey=function(){return String(this[own]||'')}}
T.ShaderChunk.common+='\nuniform vec3 uHaze,uAirGlow,uLit;uniform vec4 uLampA,uLampB;uniform vec3 uDen;uniform float uThick;uniform vec2 uShadeFar;\n'
// On the long hills shadows only reach so far. They thin out with distance from the eye, never at the edge of the map,
// so nothing changes when the map moves along with the tube.
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace(/(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? )(getShadow\( directionalShadowMap[^;]*?\) )(: 1\.0;)/,(_,a,b,c)=>a+'mix('+b+',.80,smoothstep(uShadeFar.x,uShadeFar.y,length(vViewPosition))) '+c)
T.ShaderChunk.lights_fragment_end+=`
 {vec4 lamp=uLampA;for(int i=0;i<2;i++){if(lamp.w>.001){vec3 q=(viewMatrix*vec4(lamp.xyz,1.)).xyz+vViewPosition;float d=length(q),reach=i==0?9.:17.,k=clamp(1.-pow(d/reach,4.),0.,1.);
  if(i==1&&uDen.z>0.){vec3 o=(vec4(-q,0.)*viewMatrix).xyz;float v=dot(o.xz,uDen.xy),u=dot(o.xz,vec2(uDen.y,-uDen.x));k*=max(1.-smoothstep(.94,1.06,length(vec3(u/4.7,v/4.4,max(o.y,0.)/1.7))),.55*smoothstep(1.,3.,v)*(1.-smoothstep(.28,.52,abs(u)/max(v,.1)))*step(o.y,.6));}
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.50,.17)*lamp.w*k*k*(max(dot(normal,q/max(d,.01)),0.)*.8+.2)/(d*d+(i==0?.85:3.));}lamp=uLampB;}}
`
// Haze: thicker with distance, blue away from the sun and golden towards it. Every material picks this up.
T.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogDir;\n#endif'
T.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogDir=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif'
T.ShaderChunk.fog_pars_fragment=T.ShaderChunk.fog_pars_fragment.replace('varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogDir;')
// It is mixed in before the film curve, so that it is light among light.
// Narkowicz's fit of the ACES curve, on slightly desaturated light so that bright colours roll off to white, then the
// grade. Computers do this once for the whole picture (film.js); phones do it as each surface is drawn.
export const FILM=`vec3 develop(vec3 x){x=mat3(.86,.06,.04,.10,.90,.08,.04,.04,.88)*max(x,0.);vec3 c=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.10);c+=vec3(-.006,.0,.016)*(1.-l)*smoothstep(0.,.15,l);return clamp(c*mix(vec3(1.),vec3(1.015,1.,.975),smoothstep(.4,1.,l)),0.,1.);}`
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',FILM+'\nvec3 CustomToneMapping(vec3 color){return develop(color*toneMappingExposure);}')
const DEVELOP=T.ShaderChunk.tonemapping_fragment
T.ShaderChunk.fog_fragment=''
T.ShaderChunk.tonemapping_fragment=`#ifdef USE_FOG
 {float fd=length(vFogDir);
 #ifdef FOG_EXP2
 float thick=fogDensity*uThick;float fogFactor=1.-exp(-thick*thick*fd*fd);
 #else
 float fogFactor=smoothstep(fogNear,fogFar,fd);
 #endif
 float toSun=max(dot(vFogDir/max(fd,1e-4),${S}),0.);
 vec3 haze=uHaze*mix(vec3(.86,.96,1.08),vec3(1.35,1.16,.98),toSun*toSun)+uAirGlow*(.38*pow(toSun,8.)+.35*pow(toSun,40.));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,fogFactor);}
#endif
`+DEVELOP
const FINISH='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'
export const NOISE=`
 float n2h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.x)*p.y+p.x*7.13);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(n2h(i),n2h(i+vec2(1,0)),f.x),mix(n2h(i+vec2(0,1)),n2h(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*n2(p);p=mat2(1.62,1.18,-1.18,1.62)*p+7.3;a*=.5;}return s;}`
const octaves=n=>NOISE.replace('OCT',String(n))
export const skyTime={value:0}
export function skyMaterial(disk=true){return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uTime:skyTime,uDisk:{value:disk?1:0},uMood:GLOBAL.uMood},
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform float uTime,uDisk;uniform vec3 uMood;${octaves(LITE?3:5)}
 float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 void main(){vec3 d=normalize(v),s=${S};float a=max(dot(d,s),0.),h=max(d.y,0.);
  // Deep blue overhead, pale and warm near the ground.
  vec3 c=mix(vec3(.58,.78,1.02),vec3(.085,.27,.74),1.-exp(-h*3.6));c=mix(c,vec3(.040,.135,.48),smoothstep(.25,1.,h));
  c=mix(c,vec3(1.05,.86,.66),exp(-h*9.)*(.10+.62*pow(a,3.)));
  c+=vec3(1.,.70,.40)*(.32*pow(a,7.)+.75*pow(a,60.));
  float dusk=uMood.x,night=uMood.y,grey=uMood.z;
  if(dusk>.001){float west=.5+.5*dot(normalize(d.xz+1e-4),normalize(s.xz));vec3 e=mix(vec3(.74,.36,.42),vec3(.13,.15,.40),1.-exp(-h*3.));e=mix(e,vec3(.045,.065,.22),smoothstep(.3,1.,h));
   e=mix(e,mix(vec3(.62,.34,.46),vec3(1.75,.66,.20),west*west),exp(-h*(6.5-2.5*west))*(.45+.55*west));e+=vec3(1.5,.50,.12)*(.35*pow(a,5.)+.8*pow(a,40.));c=mix(c,e,dusk);}
  if(night>.001){vec3 e=mix(vec3(.020,.038,.085),vec3(.0035,.0075,.024),1.-exp(-h*3.2));e+=vec3(.05,.075,.13)*pow(a,14.);
   if(d.y>0.){
    // Stars of many sizes, a few of them twinkling.
    for(int i=0;i<2;i++){vec3 q=d*(i==0?95.:210.),id=floor(q);float r=h3(id+float(i)*7.);if(r>(i==0?.988:.982)){vec3 o=fract(q)-.5-(vec3(h3(id+3.),h3(id+5.),h3(id+9.))-.5)*.5;float tw=.72+.28*sin(uTime*(2.+5.*h3(id+2.))+r*900.);e+=mix(vec3(.70,.82,1.),vec3(1.,.86,.70),h3(id+4.))*smoothstep(.20,.0,length(o))*tw*(i==0?1.5:.55)*uDisk*smoothstep(.0,.12,d.y)*(1.-grey);}}
    // Northern lights: hanging curtains that fold and drift.
    vec2 p=d.xz/(d.y+.30);float tt=uTime*.020;float north=smoothstep(-.7,.35,dot(normalize(d.xz),normalize(vec2(.25,-1.))));vec3 glow=vec3(0.);
    for(int i=0;i<${LITE?2:3};i++){float k=float(i);float fold=n2(p*vec2(1.1,.7)+vec2(tt+k*3.1,k*5.))+.45*n2(p*2.6+vec2(-tt*1.6,k*9.));float line=abs(fold-.66-.07*k);float rays=.55+.45*n2(vec2(p.x*9.+p.y*4.+k*4.,uTime*.12));float sheet=exp(-line*(15.+5.*k))*rays;glow+=mix(vec3(.10,.95,.42),vec3(.46,.20,.85),smoothstep(.22,.75,h+.12*k))*sheet*(.50-.12*k);}
    e+=glow*north*smoothstep(.06,.24,d.y)*(1.-smoothstep(.70,1.,d.y))*(1.-grey)*.62;
    // The moon, with its seas.
    float m=acos(clamp(dot(d,s),-1.,1.));e+=uDisk*(1.-grey*.93)*(smoothstep(.0235,.0220,m)*vec3(2.5,2.6,2.7)*(.72+.42*n2((d.xy-s.xy)*95.+3.))+vec3(.16,.21,.32)*exp(-m*16.));
   }c=mix(c,e,night);}
  if(d.y>.015){
   // Fair-weather cloud on a flat layer, lit from the side of the sun, with thin high streaks above.
   vec2 p=d.xz/(d.y+.10),w=vec2(uTime*.0045,uTime*.0016);
   float n=fbm(p*.62+w),cover=smoothstep(.50,.76,n),lit=${LITE?'clamp(1.35-(n-.5)*3.4,0.,1.)':'clamp((n-fbm(p*.62+w+s.xz*.16))*3.2+.55,0.,1.)'};
   float veil=pow(${LITE?'n2':'fbm'}(vec2(p.x*.22+p.y*.10,p.y*.95-p.x*.25)+w*.5+20.)*${LITE?'.8':'1.'},2.2);
   float fade=smoothstep(.015,.16,d.y);
   cover=max(cover,grey*(.70+.30*smoothstep(.25,.6,n)));vec3 body=mix(vec3(.56,.66,.84),vec3(1.30,1.24,1.18),lit)+vec3(1.,.72,.42)*(.55*pow(a,6.)+1.6*pow(a,40.))*(1.-cover*.55)*(1.-grey);body=mix(body,mix(vec3(.50,.27,.36),vec3(1.55,.62,.34),lit),dusk);body=mix(body,vec3(.022,.034,.062)+vec3(.09,.12,.17)*lit*(.25+pow(a,5.)),night);body=mix(body,vec3(dot(body,vec3(.3,.6,.1)))*vec3(.93,.98,1.06),grey*.8);
   c=mix(c,mix(vec3(.98,1.,1.03)+vec3(.6,.36,.16)*pow(a,8.),vec3(1.35,.55,.42),dusk),veil*.62*fade*(1.-night));
   c=mix(c,body,cover*mix(fade,1.,grey)*mix(.88,.97,grey));
   c+=uDisk*(1.-dusk)*(1.-night)*(1.-grey)*vec3(1.,.86,.62)*(26.*smoothstep(.99952,.99975,a)+3.2*pow(a,1400.))*(1.-cover*.93);
  }
  gl_FragColor=vec4(c,1.);${FINISH}}`})}
// Mountains: rock where it is steep, snow where it can lie, both broken up finer than the mesh.
export function rockface(){
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.96,envMapIntensity:.85})
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt,vUpright;').replace('#include <project_vertex>','#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;vUpright=normalize(mat3(modelMatrix)*objectNormal);')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt,vUpright;float vSnowy;'+octaves(LITE?2:5)+`
   float crag(vec3 p,vec3 n){${LITE?'vec3 a=abs(n);return fbm(a.y>.72?p.xz:a.x>a.z?p.zy:p.xy+31.)*1.25;':''}vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return fbm(p.zy*vec2(1.,.75))*w.x+fbm(p.xz)*w.y+fbm(p.xy*vec2(1.,.75)+31.)*w.z;}
   vec3 dent(vec3 n,float h,float k){vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);vec3 a=cross(Y,n),b=cross(n,X);float d=dot(X,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*n-k*g);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   vec3 up=normalize(vUpright);float big=crag(vAt*.11,up),mid=crag(vAt*.52+9.,up);
   float lie=up.y+(big-.5)*.55+(mid-.5)*.42;vSnowy=smoothstep(.60,.70,lie);
   float strata=.5+.5*sin(vAt.y*.85+big*9.+vAt.x*.07);
   vec3 rock=mix(vec3(.060,.068,.082),vec3(.185,.180,.178),mid*.75+strata*.22);rock=mix(rock,vec3(.20,.165,.135),smoothstep(.55,.75,big)*.45);
   rock=mix(rock,vec3(.60,.67,.77),.34*smoothstep(.40,.60,lie)); // rime in the cracks
   diffuseColor.rgb=mix(rock,vec3(.86,.90,.95),vSnowy);`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {float near=1.-smoothstep(90.,320.,length(vViewPosition));normal=dent(normal,mix(mid*2.6+big*4.,mid*.35,vSnowy),.35+.65*near);}`)
 }
 m.customProgramCacheKey=()=>'rockface';return m
}
// Flat pictures of firs, far away. They take their light from which way we look: gold behind us, blue against the sun.
export function cardLight(m){
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  #ifdef USE_FOG
  {vec2 g=normalize(vFogDir.xz+1e-4),q=normalize(${S}.xz);float k=smoothstep(-.75,.85,dot(g,q));outgoingLight*=mix(vec3(1.18,1.04,.88),vec3(.30,.40,.58),k);outgoingLight+=vec3(.9,.55,.25)*pow(max(dot(g,q),0.),14.)*.10*(1.-smoothstep(.45,.75,diffuseColor.a*.5));}
  outgoingLight*=uLit;
  #endif
  #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'cards';return m
}
// Pond ice: clear and dark in the middle, dusted by the wind, with snow creeping in from an uneven shore.
export const SHORE=LITE?`float shore(vec2 w){float r=length(vec2((w.x+9.)/9.,w.y/10.)),a=n2(w*.42)*.5+n2(w*1.1+3.)*.5,b=n2(w*2.6+4.);return clamp(smoothstep(.80,.985,r+(a-.5)*.30+(b-.5)*.08)+.62*smoothstep(.62,.82,n2(vec2(w.x*.30+w.y*.16,w.y*1.1-w.x*.4)+17.)+(b-.5)*.25),0.,1.);}`:`float shore(vec2 w){float r=length(vec2((w.x+9.)/9.,w.y/10.)),a=fbm(w*.42),b=fbm(w*1.9+4.);return clamp(smoothstep(.80,.985,r+(a-.5)*.36+(b-.5)*.10)+.62*smoothstep(.58,.80,fbm(vec2(w.x*.30+w.y*.16,w.y*1.1-w.x*.4)+17.)+(b-.5)*.25),0.,1.);}`
export function pondIce(m){
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>','#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;float drifted;'+octaves(LITE?2:4)+SHORE)
   .replace('#include <map_fragment>',`#include <map_fragment>\ndrifted=shore(vAt.xz);{float l=dot(diffuseColor.rgb,vec3(.333));diffuseColor.rgb=mix(vec3(.020,.060,.085),vec3(.30,.47,.56),smoothstep(.10,.62,l));}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.89,.95),drifted);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor*.55,.09,.5),.92,drifted);')
 };m.customProgramCacheKey=()=>'pond';return m
}
export function pondMirror(m){
 m.vertexShader=m.vertexShader.replace('varying vec4 vUv;','varying vec4 vUv;varying vec3 vAt;').replace('vUv = textureMatrix','vAt=(modelMatrix*vec4(position,1.)).xyz;vUv = textureMatrix')
 m.fragmentShader=`uniform vec3 color;uniform sampler2D tDiffuse;varying vec4 vUv;varying vec3 vAt;${octaves(LITE?2:4)}${SHORE}
 void main(){vec3 e=cameraPosition-vAt;float l=length(e),c=abs(e.y)/l,f=.05+.95*pow(1.-c,3.2);vec2 w=(vec2(fbm(vAt.xz*3.1),fbm(vAt.zx*3.1+8.))-.5)*.030/(1.+l*.08);vec2 u=vUv.xy/vUv.w+w;
  vec3 r=${LITE?'texture2D(tDiffuse,u).rgb':'(texture2D(tDiffuse,u).rgb*2.+texture2D(tDiffuse,u+vec2(.004,.002)).rgb+texture2D(tDiffuse,u-vec2(.002,.004)).rgb)*.25'};
  gl_FragColor=vec4(r*vec3(.86,.95,1.),clamp(f*.85,0.,.8)*(1.-shore(vAt.xz)));${FINISH}}`
}
