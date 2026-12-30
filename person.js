// How the child is drawn and how the face stays alive: skin that lets light through, wet eyes, hair made of many
// strands, fluffy fur, snow that clings to clothes; then blinking, glancing about and smiling.
import * as T from 'three'
import {coat} from './fur.js'
import {NOISE} from './look.js'
const {damp,clamp}=T.MathUtils
export const snowy={value:.10}   // how high up the clothes snow clings, in metres
const REST=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;varying float vUp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;').replace('#include <project_vertex>','#include <project_vertex>\nvUp=(transpose(mat3(viewMatrix))*(normalMatrix*objectNormal)).y;')
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;varying float vUp;'+NOISE.replace('OCT','2'))}
const compile=(m,key,f)=>{m.onBeforeCompile=f;m.customProgramCacheKey=()=>'person'+key;return m}
export function skin(m){
 m.color.setRGB(.96,.95,.95);m.roughness=.56;m.envMapIntensity=.62
 return compile(m,'skin',s=>{REST(s);s.fragmentShader=s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   float pores=n2(vRest.xy*1500.+vRest.z*900.),mottle=n2(vRest.xy*260.+vRest.zy*170.);float close=1.-smoothstep(.5,2.2,length(vViewPosition));
   diffuseColor.rgb*=1.+close*((pores-.5)*.10+(mottle-.5)*.11*vec3(.5,1.,1.1));diffuseColor.rgb=pow(diffuseColor.rgb,vec3(1.,1.04,1.06));`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(mottle-.5)*.18-.06*smoothstep(.02,.0,abs(vRest.x)),.3,.9);')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(close>0.){float h=(pores*.6+mottle*.7)*.00011;vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),a=cross(Y,normal),b=cross(normal,X);float d=dot(X,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);normal=normalize(abs(d)*normal-close*g);}`)
  // Light that enters skin comes out a little further on, redder: shadows on a face have warm, soft edges.
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS>0
   {float d=dot(normal,directionalLights[0].direction);vec3 w=vec3(.46,.20,.13);vec3 soft=clamp((d+w)/(1.+w),0.,1.);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*RECIPROCAL_PI*(soft*soft*(1.+w*.4)-clamp(d,0.,1.))*vec3(1.,.92,.90);
    // Thin edges glow when the sun is behind them.
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.)*pow(clamp(dot(-normalize(vViewPosition),directionalLights[0].direction),0.,1.),2.);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*rim*vec3(.30,.10,.06);}
   #endif`)})
}
export function eye(m,bones){
 const c=[bones.eyeL,bones.eyeR].map(b=>b.getWorldPosition(new T.Vector3()));m.roughness=.16;m.envMapIntensity=.40
 return compile(m,'eye',s=>{REST(s);s.uniforms.uEye={value:c[0]};s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uEye;')
  .replace('#include <color_fragment>',`#include <color_fragment>
   {vec3 q=vRest-uEye;q.x=abs(vRest.x)-uEye.x;float white=smoothstep(.45,.70,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))/max(.02,max(diffuseColor.r,diffuseColor.b)))*smoothstep(.16,.30,diffuseColor.r);
    diffuseColor.rgb=mix(diffuseColor.rgb*.82,diffuseColor.rgb*vec3(.80,.77,.755),white);
    // The lid and lashes shade the top of the eye, and the corners sit deeper.
    diffuseColor.rgb*=mix(1.,.34,smoothstep(.0005,.0085,q.y))*mix(1.,.62,smoothstep(.006,.015,abs(q.x)))*mix(1.,.80,smoothstep(-.003,-.007,q.y));}`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS>0
   {vec3 V=normalize(vViewPosition),H=normalize(V+normalize(directionalLights[0].direction+vec3(0.,.25,.55)));reflectedLight.directSpecular+=vec3(1.)*smoothstep(.9978,.9990,dot(normalize(vNormal),H))*1.5;}
   #endif`)})
}
// Hair: strands are cut out along the edges and tips of each lock, and light runs along them in two bands.
export function hair(m){
 m.side=T.DoubleSide;m.roughness=.78;m.envMapIntensity=.55;m.normalScale?.setScalar(.35)
 const dye={value:new T.Color()},dyed={value:0};m.userData.dye=(c,who)=>{dyed.value=c?1:0;if(c)dye.value.set(c).multiplyScalar(who==='girl'?1/.36:1/.040)}
 return compile(m,'hair',s=>{s.uniforms.uDye=dye;s.uniforms.uDyed=dyed;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uDye;uniform float uDyed;float hh(float n){return fract(sin(n*91.345)*47453.5453);}float strand;')
  .replace('#include <color_fragment>',`float cover=vColor.a;{// Strands are never drawn finer than the screen can show; far away several share one.
   float q=vMapUv.x*110.,wide=fwidth(q),share=exp2(ceil(log2(max(wide*1.5,1.))));q/=share;float id=floor(q),far=smoothstep(6.,14.,wide);strand=mix(hh(id+share),.5,far);float need=mix(strand*.90+.06+.35*abs(fract(q)-.5),.42,far);if(cover<.97&&cover<need)discard;}
   diffuseColor.rgb*=vColor.rgb*(.88+.24*strand)*mix(.78,1.,smoothstep(0.,.6,cover));
   diffuseColor.rgb=mix(diffuseColor.rgb,uDye*dot(diffuseColor.rgb,vec3(.3,.59,.11)),uDyed);`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition);vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);vec3 along=X*uy.x-Y*ux.x;float n=dot(along,along);along=n>1e-16?along/sqrt(n):vec3(0.,1.,0.);vec3 N=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
    #if NUM_DIR_LIGHTS>0
    vec3 V=normalize(vViewPosition),L=directionalLights[0].direction,H=normalize(L+V);float lit=clamp(dot(N,L)*.7+.3,0.,1.);
    vec3 A=normalize(along+N*(.10+.12*(strand-.5))),B=normalize(along-N*(.16+.20*(strand-.5)));float a=dot(A,H),b=dot(B,H);
    vec3 sheen=vec3(1.,.93,.82)*pow(max(0.,1.-a*a),75.)*.16+diffuseColor.rgb*pow(max(0.,1.-b*b),16.)*.55;
    reflectedLight.directSpecular=reflectedLight.directSpecular*.15+directionalLights[0].color*sheen*lit*RECIPROCAL_PI*1.6*vColor.r;
    // Fair hair is translucent: it lights up at the edges against the sun.
    reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*RECIPROCAL_PI*(clamp(dot(N,L)*.6+.4,0.,1.)-clamp(dot(N,L),0.,1.))*.55+diffuseColor.rgb*directionalLights[0].color*pow(clamp(dot(-V,L),0.,1.),4.)*(1.-abs(dot(N,V)))*.45;
    #endif
   }`)})
}
// Clothes: matt woven shells, with snow clinging from the boots upwards and a few flakes on the shoulders.
export function garment(m,base){
 m.envMapIntensity=.75
 return compile(m,'garment'+(m.isMeshPhysicalMaterial?1:0),s=>{REST(s);s.uniforms.uSnowy=snowy
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSnowy;')
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float clump=n2(vRest.xy*46.+vRest.z*31.),grain=n2(vRest.xz*210.+vRest.y*170.);
    float stuck=smoothstep(uSnowy,uSnowy*.25,vRest.y+.03+(clump-.5)*.16)*smoothstep(.30,.62,clump*.55+grain*.45+.12*smoothstep(uSnowy,0.,vRest.y));
    stuck=max(stuck,smoothstep(.62,.95,vUp)*smoothstep(.74,.90,n2(vRest.xz*330.)*.8+.2*clump)*.6*step(.5,vRest.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.91),stuck*.92);roughnessFactor=mix(roughnessFactor,.95,stuck);`)})
}
// Fur grown in layers over a soft core (ear muffs, pompom).
export function fluffy(o,length){
 const layers=LITE?7:16,look={wind:{value:new T.Vector3()},length,snow:1,strands:LITE?760:980},out=[];const base=o.material;o.material=coat(0,look);o.material.name='fluff'
 for(let i=1;i<=layers;i++){const s=new T.SkinnedMesh(o.geometry,coat(i/layers,look));s.material.name='fluff';s.name=o.name;s.bind(o.skeleton,o.bindMatrix);s.frustumCulled=false;s.receiveShadow=true;o.parent.add(s);out.push(s)}
 base.dispose();return out
}
// Blinks, glances and smiles.
export function face(rig){
 const parts=rig.parts.filter(o=>o.morphTargetDictionary),eyes=[rig.bones.eyeL,rig.bones.eyeR],set=(k,v)=>{for(const o of parts){const i=o.morphTargetDictionary[k];if(i!==undefined)o.morphTargetInfluences[i]=v}}
 let blinkIn=2,blink=0,again=false,smile=.2,look=[0,0],at=new T.Vector3(),turn=new T.Quaternion(),eye=[0,0],lookIn=1,mood=0,moodIn=6
 return {set hold(v){hold=v},update(dt,{ride,speed,act,drift,camera,head}){
  if((blinkIn-=dt)<0){blink=.0001;again=Math.random()<.16;blinkIn=again?.32:1.8+Math.random()*4.2}
  if(blink>0){blink+=dt;if(blink>.20)blink=0}
  const b=blink<=0?0:blink<.065?blink/.065:blink<.095?1:Math.max(0,1-(blink-.095)/.105),lid=b*b*(3-2*b)
  if((moodIn-=dt)<0){moodIn=5+Math.random()*9;mood=Math.random()<.5?0:.35+Math.random()*.4}
  smile=damp(smile,ride||camera?1:act?.65:Math.max(.15+mood,speed>3?.5:0),2.5,dt)
  if((lookIn-=dt)<0){lookIn=.5+Math.random()*2.4;look=Math.random()<.4||ride?[0,ride?.04:0]:[(Math.random()-.5)*.46,(Math.random()-.6)*.20];if(Math.abs(look[0]-eye[0])>.25&&Math.random()<.4&&!blink)blink=.0001}
  // Into the lens, wherever the head happens to point.
  if(camera){head.getWorldPosition(at);at.y+=.06;at.subVectors(camera,at).applyQuaternion(turn.copy(head.getWorldQuaternion(turn)).invert());look=[clamp(Math.atan2(at.x,at.z),-.55,.55),clamp(-Math.atan2(at.y,Math.hypot(at.x,at.z)),-.35,.35)]}
  if(speed>1)look[1]=Math.max(look[1],drift?.12:.02);for(let i=0;i<2;i++)eye[i]=damp(eye[i],look[i],38,dt)
  set('blink',hold??Math.min(1,lid+Math.max(0,eye[1])*.55+smile*.06));set('smile',smile);for(const e of eyes)e.rotation.set(eye[1],eye[0],0)
 }}
 var hold
}
