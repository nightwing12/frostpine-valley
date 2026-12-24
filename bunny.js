// A shy wild rabbit. It forages, washes, listens, and always keeps out of arm's reach.
import * as T from 'three'
import {model as unpack} from './unpack.js'
import bytes from './assets/bunny.glb.gz'
const {clamp,damp,smoothstep}=T.MathUtils,wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const vn=new T.Vector3(),vy=new T.Vector3(0,1,0)
export const SPACE={notice:7.5,flee:4.2,safe:8.5}
export function rabbit(scene,{ground,open,mark,spray,shade,sun,layer=3}){
 const wrap=new T.Group();wrap.visible=false;wrap.userData.explorer=true;scene.add(wrap)
 const sunny=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shade,color:0x2b3f5c,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));sunny.visible=false;sunny.renderOrder=1;scene.add(sunny);sunny.userData.explorer=true
 const LAYERS=LITE?12:22,uniforms={uWind:{value:new T.Vector3()}},b={x:-1,z:8.5,angle:1,state:'sit',clock:0,until:3,tx:0,tz:0,speed:0,phase:0,startled:0,weights:{sit:1,alert:0,groom:0,hop:0},closest:99}
 let mixer,actions={},head,seed=9;const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const ready=new Promise((done,fail)=>unpack(bytes).then(g=>{
  const model=g.scene;wrap.add(model);mixer=new T.AnimationMixer(model);for(const c of g.animations){const a=actions[c.name]=mixer.clipAction(c);a.play();a.setEffectiveWeight(c.name==='sit'?1:0)}
  const meshes=[];model.traverse(o=>{if(o.isBone&&o.name==='head')head=o;if(o.isMesh){o.frustumCulled=false;meshes.push(o)}})
  for(const o of meshes){o.receiveShadow=true;o.layers.enable(layer);if(o.material.name!=='fur')continue
   o.material=coat(0);for(let i=1;i<=LAYERS;i++){const s=new T.SkinnedMesh(o.geometry,coat(i/LAYERS));s.bind(o.skeleton,o.bindMatrix);s.frustumCulled=false;s.receiveShadow=true;s.renderOrder=i;o.parent.add(s)}}
  wrap.visible=true;done()
 },fail))
 // Shell fur: each layer keeps only the strands still growing at that height.
 // The height is a uniform so every layer shares one compiled shader.
 function coat(h){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,envMapIntensity:.9})
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms,{uLayer:{value:h}})
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;varying float vFur;uniform vec3 uWind;uniform float uLayer;').replace('#include <color_vertex>','vColor=color;vRest=position;vFur=color.a;').replace('#include <begin_vertex>',`vec3 transformed=position;{float L=color.a*.03,h=uLayer;vec3 comb=vec3(0.,-.42,-.80);comb-=normal*dot(comb,normal);transformed+=normal*L*h*(1.-.30*h)+comb*L*h*h*.78+uWind*L*h*h;}`)
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vRest;varying float vFur;uniform float uLayer;
    float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
    float strands(vec3 p,float h){vec3 i=floor(p),f=fract(p);float best=0.;for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int c=0;c<2;c++){vec3 o=vec3(a,b,c)-step(f,vec3(.5));vec3 k=i+o;vec3 j=vec3(h31(k),h31(k+17.),h31(k+41.));float len=.45+.55*h31(k+7.);float d=length(f-o-.2-.6*j);best=max(best,(1.-smoothstep(0.,mix(.62,.20,h/len),d))*step(h,len));}return best;}
    float soft(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>',`{float h=uLayer;if(h>0.&&(vFur<.05||strands(vRest*560.,h)<.32))discard;
     float fleck=soft(vRest*300.),patchy=soft(vRest*70.);vec3 tip=mix(vColor.rgb*.62,vColor.rgb*1.35,smoothstep(.25,.75,fleck));tip=mix(tip,vColor.rgb*.42,smoothstep(.86,1.,h)*step(.55,fleck)*.6);
     diffuseColor.rgb*=mix(vColor.rgb,tip,clamp(vFur*2.,0.,1.)*.85)*(.86+.28*patchy)*mix(vFur>.05?.42:1.,1.08,pow(h,.7));}`)
  };m.customProgramCacheKey=()=>'fur';return m
 }
 function go(x,z,speed,state){b.tx=x;b.tz=z;b.goal=speed;b.state=state;b.clock=0}
 function pick(px,pz){
  // Prefer spots that stay within view of the explorer without being near them.
  let best=null,score=-1e9
  for(let i=0;i<14;i++){const a=rand()*6.283,d=1.6+rand()*4.5,x=b.x+Math.cos(a)*d,z=b.z+Math.sin(a)*d;if(!open(x,z)||!clear(b.x,b.z,x,z))continue;const r=Math.hypot(x-px,z-pz);if(r<SPACE.notice-.5)continue;const s=-Math.max(0,r-13)*1.2+rand()*3;if(s>score){score=s;best=[x,z]}}
  return best
 }
 const clear=(ax,az,bx,bz)=>{for(let t=.2;t<=1;t+=.2)if(!open(ax+(bx-ax)*t,az+(bz-az)*t))return false;return true}
 function escape(px,pz){
  // Fan out from "directly away" until there is an open lane.
  const away=Math.atan2(b.z-pz,b.x-px);let best=null,score=-1e9
  for(let i=0;i<24;i++){const off=(i%2?1:-1)*Math.ceil(i/2)*.262,a=away+off;for(const d of [6,3.5]){const x=b.x+Math.cos(a)*d,z=b.z+Math.sin(a)*d;if(!open(x,z)||!clear(b.x,b.z,x,z))continue;const vx=x-b.x,vz=z-b.z,u=clamp(((px-b.x)*vx+(pz-b.z)*vz)/(d*d),0,1),pass=Math.hypot(b.x+vx*u-px,b.z+vz*u-pz);const s=Math.min(Math.hypot(x-px,z-pz),11)-Math.abs(off)*1.1+d*.3-(pass<1.8?20*(1.8-pass):0);if(s>score){score=s;best=[x,z]}break}}
  return best||[b.x+Math.cos(away)*3,b.z+Math.sin(away)*3]
 }
 // Cornered: it dives into the powder with a puff and comes up somewhere quiet.
 function burrow(px,pz){
  const y=ground(b.x,b.z);spray?.burst(b.x,y+.05,b.z,0,1.7,0,40,.8);spray?.burst(b.x,y+.05,b.z,0,.8,0,24,1.4);b.hidden=3;b.speed=b.phase=0;b.state='sit';b.dives=(b.dives||0)+1
  let best=null,score=-1;for(let i=0;i<160;i++){const x=rand()*46-23,z=rand()*48-25,d=Math.hypot(x-px,z-pz);if(open(x,z)&&Math.min(d,14)>score+.01){score=Math.min(d,14);best=[x,z]}}
  if(best)[b.x,b.z]=best
 }
 function update(dt,t,px,pz,pv,active){
  sunny.visible=wrap.visible=!!mixer&&active;if(!mixer||!active||dt<=0)return
  if(b.hidden>0){b.hidden-=dt;b.distance=99;wrap.visible=sunny.visible=false;if(b.hidden<=0){if(Math.hypot(px-b.x,pz-b.z)<9){b.hidden=.5;burrow(px,pz)}else{wrap.visible=sunny.visible=true;b.state='alert';b.until=3;b.clock=0;spray?.burst(b.x,ground(b.x,b.z)+.05,b.z,0,1.2,0,18,.5)}}if(b.hidden>0)return}
  if(Math.hypot(px-b.x,pz-b.z)<1.75)return burrow(px,pz)
  const dx=px-b.x,dz=pz-b.z,near=Math.hypot(dx,dz);b.distance=near;b.closest=Math.min(b.closest,near);b.clock+=dt
  const calm=pv<.3?.82:pv>2.4?1.35:1      // running spooks it sooner, standing still lets it relax
  if(near<SPACE.flee*calm&&b.state!=='flee'||b.state==='flee'&&b.speed<.5&&near<SPACE.flee*calm){const [x,z]=escape(px,pz);go(x,z,6.6,'flee');b.startled=1}
  else if(b.state==='flee'&&Math.hypot(b.tx-b.x,b.tz-b.z)<.8){if(near<SPACE.safe){const [x,z]=escape(px,pz);go(x,z,6.2,'flee')}else{b.state='alert';b.until=2.2+rand()*2;b.clock=0}}
  else if(b.state!=='flee'&&b.state!=='alert'&&near<SPACE.notice*calm){b.state='alert';b.until=2.5+rand()*2.5;b.clock=0}
  else if(b.state==='hop'&&Math.hypot(b.tx-b.x,b.tz-b.z)<.25){const k=rand();b.state=k<.24?'groom':k<.4?'alert':'sit';b.until=2.5+rand()*4.5;b.clock=0}
  else if(b.state!=='hop'&&b.state!=='flee'&&b.clock>b.until){const p=pick(px,pz);if(p)go(p[0],p[1],1.5,'hop');else{b.state='sit';b.until=2;b.clock=0}}
  const moving=b.state==='hop'||b.state==='flee',left=Math.hypot(b.tx-b.x,b.tz-b.z)
  const face=moving?Math.atan2(b.tx-b.x,b.tz-b.z):b.state==='alert'&&near<14?Math.atan2(dx,dz)+.55*Math.sign(wrapAngle(b.angle-Math.atan2(dx,dz))||1):b.angle,turn=wrapAngle(face-b.angle)
  b.angle=wrapAngle(b.angle+clamp(turn,-1,1)*(1-Math.exp(-(b.state==='flee'?13:moving?6:3.4)*dt)))
  // Hopping comes in bounds: thrust while airborne, a beat of rest between slow hops.
  const pace=moving?b.goal*Math.max(.15,Math.cos(Math.min(1.5,Math.abs(turn)))):0;b.speed=damp(b.speed,pace,moving?9:12,dt)
  const cadence=b.state==='flee'?3.1:1.75,old=b.phase
  if(b.speed>.12||b.phase>.02&&b.phase<.97)b.phase+=dt*cadence;else b.phase=0
  const land=Math.floor(b.phase)>Math.floor(old);b.phase%=1
  const thrust=b.state==='flee'?.55+.9*Math.sin(Math.PI*clamp((b.phase-.04)/.62,0,1)):1.75*Math.max(0,Math.sin(Math.PI*clamp((b.phase-.06)/.60,0,1))),step=b.speed*thrust*dt,nx=b.x+Math.sin(b.angle)*step,nz=b.z+Math.cos(b.angle)*step
  if(open(nx,nz)){b.x=nx;b.z=nz}else if(moving){b.tx=b.x;b.tz=b.z}
  if(land&&(moving||b.speed>.3)){mark(b.x,b.z,b.angle);if(b.state==='flee')spray?.burst(b.x,ground(b.x,b.z)+.03,b.z,-Math.sin(b.angle)*.8,1,-Math.cos(b.angle)*.8,7,.35)}
  const want={sit:0,alert:0,groom:0,hop:0};want[b.speed>.25||b.phase>.03?'hop':moving?'sit':b.state]=1;let sum=0;for(const n in want)sum+=b.weights[n]=damp(b.weights[n],want[n],n==='hop'?16:8,dt)
  for(const n in actions){actions[n].setEffectiveWeight(b.weights[n]/sum);const d=actions[n].getClip().duration;actions[n].time=n==='hop'?b.phase*d:(t*.001)%d}
  mixer.update(0)
  const e=.10,sx=Math.sin(b.angle),cz=Math.cos(b.angle),y=ground(b.x,b.z),pitch=Math.atan2(ground(b.x-sx*e,b.z-cz*e)-ground(b.x+sx*e,b.z+cz*e),2*e)
  const lift=b.weights.hop/sum*(b.state==='flee'?.12:.045)*Math.max(0,Math.sin(Math.PI*clamp((b.phase-.08)/.50,0,1)))
  wrap.position.set(b.x,y-.012+lift,b.z);wrap.rotation.set(clamp(pitch,-.7,.7),b.angle,0,'YXZ')
  // Soft contact shade that stretches away from the sun and thins as it leaves the ground.
  const sl=Math.hypot(sun.x,sun.z),ox=-sun.x/sl,oz=-sun.z/sl;sunny.position.set(b.x+ox*(.07+lift),y+.012,b.z+oz*(.07+lift));vn.set(ground(b.x-.1,b.z)-ground(b.x+.1,b.z),.2,ground(b.x,b.z-.1)-ground(b.x,b.z+.1)).normalize();sunny.quaternion.setFromUnitVectors(vy,vn);sunny.rotateY(Math.atan2(ox,oz));sunny.scale.set(.34,1,.52);sunny.material.opacity=.66-1.8*lift
  if(!moving&&near<12&&head){const a=clamp(wrapAngle(Math.atan2(dx,dz)-b.angle),-.9,.9);b.look=damp(b.look||0,b.state==='groom'?0:a*.7,4,dt);head.rotateY(b.look)}
  uniforms.uWind.value.set(.16*Math.sin(t*.0017),0,-.10*b.speed*.3+.10*Math.sin(t*.0023+1))
 }
 return {startle(x,z){if(Math.hypot(b.x-x,b.z-z)<3.2&&b.state!=='flee'){const [u,v]=escape(x,z);go(u,v,6.2,'flee')}},ready,update,wrap,data:b,place(x,z){b.x=x;b.z=z;b.state='sit';b.clock=0;b.until=3;b.speed=b.phase=0;b.closest=99}}
}
