// Small living things in the air: smoke from the chimney, breath in the cold, and lamplight lying on the snow.
import * as T from 'three'
import {NOISE,SUN_DIR,GLOBAL} from './look.js'
const SMOKE=`varying float vAge,vSeed;uniform vec3 uTint,uLit;uniform float uDense;${NOISE.replace('OCT',LITE?'2':'3')}
 void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;if(r>1.)discard;float a=vSeed*6.28+vAge*1.3;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;float n=fbm(p*4.2+vSeed*31.+vAge*.8);
  float d=smoothstep(1.,.25,r+(n-.5)*1.0)*smoothstep(0.,.08,vAge)*pow(1.-vAge,1.4)*uDense;vec3 lit=mix(uTint*vec3(.62,.70,.84),uTint*vec3(1.22,1.08,.92),clamp(.5+p.x*-1.1-p.y*.9+(n-.5),0.,1.));gl_FragColor=vec4(lit*uLit*mix(1.8,1.,smoothstep(0.,.4,uLit.g)),d);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
const VERT=`attribute float age,seed;varying float vAge,vSeed;uniform float uScale;uniform vec2 uSize;void main(){vAge=age;vSeed=seed;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(uScale*mix(uSize.x,uSize.y,sqrt(age))/max(.2,-m.z),420.);if(age>=1.||age<=0.)gl_Position=vec4(2.,2.,2.,1.);}`
function puffs(scene,count,size,dense,tint){
 const pos=new Float32Array(count*3),vel=new Float32Array(count*3),age=new Float32Array(count).fill(1),life=new Float32Array(count).fill(1),seed=Float32Array.from({length:count},()=>Math.random()),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('age',new T.BufferAttribute(age,1));g.setAttribute('seed',new T.BufferAttribute(seed,1))
 const m=new T.ShaderMaterial({vertexShader:VERT,fragmentShader:SMOKE,transparent:true,depthWrite:false,uniforms:{uScale:{value:600},uSize:{value:new T.Vector2(...size)},uDense:{value:dense},uTint:{value:new T.Color(...tint)},uLit:GLOBAL.uLit}}),p=new T.Points(g,m);p.frustumCulled=false;scene.add(p);let next=0
 return {points:p,emit(x,y,z,vx,vy,vz,l){const i=next++%count;pos.set([x,y,z],i*3);vel.set([vx,vy,vz],i*3);age[i]=.001;life[i]=l},shift(d){for(let i=0;i<count;i++){pos[i*3]+=d.x;pos[i*3+1]+=d.y;pos[i*3+2]+=d.z}},
  step(dt,wind,rise,drag,scale){m.uniforms.uScale.value=scale;for(let i=0;i<count;i++){if(age[i]>=1)continue;age[i]=Math.min(1,age[i]+dt/life[i]);const k=Math.exp(-drag*dt);vel[i*3]=wind[0]+(vel[i*3]-wind[0])*k;vel[i*3+1]=rise+(vel[i*3+1]-rise)*k;vel[i*3+2]=wind[1]+(vel[i*3+2]-wind[1])*k;for(let a=0;a<3;a++)pos[i*3+a]+=vel[i*3+a]*dt}for(const n of ['position','age'])g.attributes[n].needsUpdate=true}}
}
export function weather(scene,valley,{height}){
 const smoke=puffs(valley,LITE?16:46,[.5,4.6],.30,[.80,.83,.88]),breath=puffs(scene,26,[.05,.42],.20,[.86,.92,1])
 // Warm pools under the windows and round the door, on the ground just in front of the chalet.
 const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;void main(){float s=0.;for(int i=-1;i<=1;i++){vec2 p=vec2((v.x-.5)*8.4-float(i)*2.4,(1.-v.y)*3.4);s+=(i==0?.75:1.)*exp(-p.x*p.x/(.55+p.y*.75))*smoothstep(0.,.5,p.y)*exp(-p.y*.95);}gl_FragColor=vec4(vec3(1.,.46,.13)*s*.62*smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x)*smoothstep(0.,.2,v.y),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})
 {const g=new T.PlaneGeometry(8.4,3.4,42,17).rotateX(-Math.PI/2).translate(-10,0,-10.55),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,Math.max(height(p.getX(i),p.getZ(i)),-.05)+.02);const m=new T.Mesh(g,glow);m.renderOrder=1;valley.add(m)}
 let smokeIn=0,breathIn=1,gust=0
 return {parts:[breath.points],shift:d=>breath.shift(d),
  update(dt,t,{valley:here,head,forward,effort,cold,scale}){
   gust=.35+.25*Math.sin(t*.00021)+.12*Math.sin(t*.0013)
   if(here){if((smokeIn-=dt)<0){smokeIn=LITE?.6:.21;smoke.emit(-12+(Math.random()-.5)*.25,6.8,-15+(Math.random()-.5)*.25,.05,1.1,.05,8.5+Math.random()*2)}smoke.step(dt,[gust,gust*.45],.52,.55,scale)}
   if(cold&&head&&(breathIn-=dt)<0){breathIn=effort?.9:2.7;const n=effort?4:5;for(let i=0;i<n;i++){const k=.25+.75*i/n,s=()=>(Math.random()-.5)*.10;breath.emit(head.x+forward.x*.10,head.y,head.z+forward.z*.10,forward.x*.75*k+s(),.05+s(),forward.z*.75*k+s(),1.0+.7*Math.random())}}
   breath.step(dt,[gust*.3,gust*.12],.10,2.6,scale)}}
}
export {SUN_DIR}
