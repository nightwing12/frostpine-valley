// Deer, elk, moose, fox and squirrel. One rig, one gait solver: hooves are planted in the world and
// stay there while the body travels over them, so nothing slides and every print is where a foot was.
import * as T from 'three'
import {measured} from './models.js'
import {model as unpack} from './unpack.js'
import {coat,groundShadow,SHADOW} from './fur.js'
import deer from './assets/deer.glb.gz'
import elk from './assets/elk.glb.gz'
import moose from './assets/moose.glb.gz'
import fox from './assets/fox.glb.gz'
import squirrel from './assets/squirrel.glb.gz'
const {clamp,damp,lerp,smoothstep}=T.MathUtils,{sin,cos,PI,abs,hypot,atan2,min,max}=Math,wrapAngle=a=>atan2(sin(a),cos(a)),ease=u=>u*u*(3-2*u)
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),qa=new T.Quaternion(),qb=new T.Quaternion(),ea=new T.Euler(0,0,0,'YXZ'),va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),vd=new T.Vector3(),ve=new T.Vector3(),vf=new T.Vector3(),m1=new T.Matrix4()
// notice: starts watching; flee: moves off; safe: settles again. Speeds in m/s, sizes in metres.
export const KINDS={
 deer:{bytes:deer,name:'White-tailed deer',coat:.030,strands:330,layers:14,walk:1.15,run:8,notice:15,flee:8,safe:19,room:.75,toe:.42,graze:.10,mass:.055,hoof:[.017,.052],lift:.16,bound:.30},
 elk:{bytes:elk,name:'Elk',coat:.085,strands:230,layers:16,walk:1.25,run:7,notice:17,flee:8.5,safe:20,room:.95,toe:.42,graze:.16,mass:.075,hoof:[.027,.082],lift:.15,bound:.16},
 moose:{bytes:moose,name:'Moose',coat:.070,strands:210,layers:16,walk:1.2,run:4.6,notice:17,flee:8,safe:18,room:1.05,toe:.42,graze:.62,mass:.095,hoof:[.036,.112],lift:.20,bound:.05},
 fox:{bytes:fox,name:'Red fox',coat:.066,strands:520,sleek:.55,layers:20,walk:.95,run:6.5,notice:11,flee:5.5,safe:13,room:.4,toe:.55,graze:.07,mass:.020,hoof:null,lift:.16,bound:.22,perch:.008},
 squirrel:{bytes:squirrel,name:'Red squirrel',coat:.034,strands:1100,sleek:.45,layers:16,walk:1.1,run:2.9,notice:6,flee:3.6,safe:7,room:.15,toe:.6,graze:.02,mass:0,hoof:null,lift:.35,bound:.75,perch:.021}}
const GAITS={walk:{off:[0,.5,.25,.75],duty:.63,stride:1.38},trot:{off:[0,.5,.5,0],duty:.44,stride:2.7},gallop:{off:[0,.10,.48,.60],duty:.27,stride:4.6}}

export function beast(scene,kind,{ground:floor,open,mark,spray,sun,field,trees,seen,hidden=[],size=1,leader=null,seed=1}){
 const K=KINDS[kind],ground=(x,z)=>floor(x,z)+(K.perch||0),wrap=new T.Group(),model=new T.Group();wrap.add(model);wrap.visible=false;wrap.userData.explorer=true;scene.add(wrap);wrap.scale.setScalar(size)
 let s0=seed*7919%2147483647;const rand=()=>(s0=s0*16807%2147483647)/2147483647
 const wind={value:new T.Vector3()},b={kind,name:K.name,x:0,z:0,angle:0,speed:0,turn:0,state:'idle',clock:0,until:2,goal:null,phase:0,distance:99,closest:99,present:false,area:-1,home:[0,0],range:10,tall:1}
 const shells=[],legs=[],B={},P={},mood={dip:0,look:0,nod:0,alarm:0,tail:0,side:0,rear:0};let ready=false,headTip={y:0,z:-9},shadow=null,height=1,plan=0,heading=0,jump=0,body={y:0,pitch:0,bob:0},earT=0,ears=[0,0],listen=0,muzzle=new T.Vector3(),dipFix=0,cl=null,stand=0
 const loaded=unpack(K.bytes).then(g=>{
  model.add(g.scene);g.scene.updateMatrixWorld(true);const furs=[];g.scene.traverse(o=>{if(o.isBone){B[o.name]=o;o.rest=o.position.clone();o.mp=new T.Vector3();o.mq=new T.Quaternion()}if(o.isMesh){o.frustumCulled=false;o.receiveShadow=true;if(hidden.includes(o.name))o.visible=false;if(o.name==='fur')furs.push(o);else{o.material.transparent=false;o.material.alphaTest=0;o.material.depthWrite=true;o.material.envMapIntensity=o.name==='eyes'?1.6:.8}}})
  const at=(o,v=new T.Vector3())=>{v.set(0,0,0);for(let p=o;p?.isBone;p=p.parent)v.add(p.rest);return v};for(const n in B)P[n]=at(B[n])
  for(const o of furs){const v=o.geometry.attributes.position;for(let i=0;i<v.count;i++)if(v.getZ(i)>headTip.z)headTip={y:v.getY(i),z:v.getZ(i)}
  const LAYERS=LITE?Math.round(K.layers*.45):K.layers,look={wind,length:K.coat,strands:K.strands,sleek:K.sleek??1};o.material=coat(0,look);for(let i=1;i<=LAYERS;i++){const m=new T.SkinnedMesh(o.geometry,coat(i/LAYERS,look));m.bind(o.skeleton,o.bindMatrix);m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=i;o.parent.add(m);shells.push(m)}}
  const dark=groundShadow(field,sun,min(.035,P.thighL.y*.045));shadow=[];g.scene.traverse(o=>{if(o.isMesh&&o.visible&&['fur','antlers','hoof'].includes(o.name)){const m=o.isSkinnedMesh?new T.SkinnedMesh(o.geometry,dark):new T.Mesh(o.geometry,dark);if(m.isSkinnedMesh)m.bind(o.skeleton,o.bindMatrix);m.frustumCulled=false;m.renderOrder=-1;m.layers.set(SHADOW);shadow.push([o.parent,m])}});shadow=shadow.map(([p,m])=>(p.add(m),m));measured(g.scene)
  for(const [hind,names] of [[true,['thigh','shin','cannon','foot']],[false,['arm','fore','pastern','paw']]])for(const [k,s] of [['L',1],['R',-1]]){
   const n=names.map(q=>B[q+k]),r=names.map(q=>P[q+k]),toe=new T.Vector3(r[3].x,0,r[3].z+r[3].y*K.toe);legs.push({hind,s,n,r,toe,seg:[0,1,2].map(i=>r[i+1].clone().sub(r[i])),len:[0,1,2].map(i=>r[i+1].distanceTo(r[i])),ank:r[3].clone().sub(toe),x:0,y:0,z:0,sx:0,sy:0,sz:0,u:1,phi:0,swing:false,q:[0,1,2].map(()=>new T.Vector3()),c:new T.Vector3()})}
  height=P.thighL.y;b.tall=P.head.y;ready=true;if(b.present)place(b.x,b.z,b.angle)
 }).catch(e=>console.warn(kind,e))
 // ---- body frame: rotations are set in model space and handed to the bones ----
 const face=(n,q)=>{const o=B[n],p=o.parent;o.mq.copy(q);if(p?.isBone){o.quaternion.copy(p.mq).invert().multiply(q);o.mp.copy(o.rest).applyQuaternion(p.mq).add(p.mp)}else{o.quaternion.copy(q);o.mp.copy(o.position)}return o}
 const rot=(x,y=0,z=0)=>qa.setFromEuler(ea.set(x,y,z)),tilt=(v,a,out)=>{const c=cos(a),s=sin(a),y=v.y,z=v.z;return out.set(v.x,y*c-z*s,y*s+z*c)}
 const reach=(A,C,a,l,out)=>{ // two bones, the joint always bending forward
  vd.copy(C).sub(A);const d=clamp(vd.length(),abs(a-l)+1e-4,(a+l)*.9995);vd.normalize();const q=clamp((a*a+d*d-l*l)/(2*a*d),-1,1);ve.set(0,0,1).addScaledVector(vd,-vd.z).normalize();return out.copy(A).addScaledVector(vd,a*q).addScaledVector(ve,a*Math.sqrt(1-q*q))}
 function solve(L){
  const root=L.n[0].mp,F=tilt(L.ank,L.phi,va).add(L.c),d=vb.copy(F).sub(root),rest=vc.copy(L.r[3]).sub(L.r[0]),lead=atan2(d.z,-d.y)-atan2(rest.z,-rest.y),bend=max(0,1-d.length()/rest.length()),[p1,p2,p3]=L.q;p3.copy(F)
  if(L.hind){
   let a=-lead*.55-bend*1.7;const top=(L.len[0]+L.len[1])*.992,up=vc.copy(L.seg[2]).negate(),put=a=>tilt(up,a,p2).add(F).distanceTo(root);let r=put(a);for(let i=0;i<14&&r>top;i++){const e=put(a+.07),f=put(a-.07);a+=e<f?.07:-.07;r=put(a)}
   reach(root,p2,L.len[0],L.len[1],p1)
  }else{
   let a=-lead*.5+bend*.8;const top=(L.len[1]+L.len[2])*.998,put=a=>tilt(L.seg[0],a,p1).add(root).distanceTo(F);let r=put(a);for(let i=0;i<14&&r>top;i++){const e=put(a+.06),f=put(a-.06);a+=e<f?.06:-.06;r=put(a)}
   reach(p1,F,L.len[1],L.len[2],p2)
  }
  let from=root;for(let i=0;i<3;i++){qb.setFromUnitVectors(vb.copy(L.seg[i]).normalize(),vc.copy(L.q[i]).sub(from).normalize());face(L.n[i].name,qb);from=L.q[i]}
  face(L.n[3].name,rot(L.phi))
 }
 const world=(v,out)=>{const c=cos(b.angle),s=sin(b.angle),x=v.x*size,z=v.z*size;return out.set(b.x+x*c+z*s,0,b.z-x*s+z*c)}
 function place(x,z,angle=rand()*6.28){Object.assign(b,{x,z,angle,speed:0,turn:0,state:'idle',clock:0,until:1+rand()*4,goal:null,closest:99,phase:rand()});heading=angle;jump=0;cl=null;mood.alarm=0;for(const L of legs){world(L.toe,vf);L.x=vf.x;L.z=vf.z;L.y=ground(L.x,L.z);L.swing=false;L.u=1}body.y=ground(x,z);body.fresh=true}
 function go(state,until,goal=null){b.state=state;b.clock=0;b.until=until;b.goal=goal;plan=0}
 // How much room it can insist on here; pressed against a trunk it squeezes out instead of freezing.
 // Closest the explorer and this animal ever come to each other, whichever of them is moving.
 const berth=max(.5,.62*K.room*size)
 const apart=(p,x0,z0)=>{const d0=hypot(x0-p.x,z0-p.z),dx=b.x-p.x,dz=b.z-p.z,d=hypot(dx,dz),keep=min(berth,d0);if(d>=keep)return;const k=keep/(d||1),x=p.x+dx*k,z=p.z+dz*k;if(d>.01&&open(x,z,.12)){b.x=x;b.z=z}else{b.x=x0;b.z=z0}}
 const fit=()=>{const r=K.room*size;for(const k of [1,.6,.35,.12])if(open(b.x,b.z,r*k))return r*k;return -1}
 // Looks along two dozen headings and takes the most open one near where it wants to go.
 function steer(want,far,px,pz,fear){
  let best=want,score=-1e9,free=0;const r0=fit()
  for(let i=0;i<24;i++){const off=(i%2?1:-1)*Math.ceil(i/2)*.262,a=want+off;let d=0;for(let r=.5;r<=far;r+=.55){if(r0>=0&&!open(b.x+sin(a)*r,b.z+cos(a)*r,r0))break;d=r}
   let s=min(d,far)*1.5-abs(off)*1.25-abs(wrapAngle(a-b.angle))*.35;if(fear){const u=clamp((px-b.x)*sin(a)+(pz-b.z)*cos(a),0,d),pass=hypot(b.x+sin(a)*u-px,b.z+cos(a)*u-pz);if(pass<3)s-=(3-pass)*7}
   if(s>score){score=s;best=a;free=d}}
  heading=best;return free
 }
 function wander(px,pz){
  const [hx,hz]=leader?[leader.data.x,leader.data.z]:b.home,R=leader?4.5:b.range;let best=null,score=-1e9
  for(let i=0;i<16;i++){const a=rand()*6.283,d=R*Math.sqrt(rand()),x=hx+cos(a)*d,z=hz+sin(a)*d;if(!open(x,z,K.room*size))continue;const q=hypot(x-px,z-pz),s=-max(0,K.notice-q)*2-max(0,q-24)*.4+rand()*4-abs(hypot(x-b.x,z-b.z)-6)*.3;if(s>score){score=s;best=[x,z]}}
  return best
 }
 function tree(px,pz){let best=null,score=1e9;for(const [x,z,h,near] of trees()){if(!near)continue;const d=hypot(x-b.x,z-b.z);if(d>14||h<6)continue;const s=d-min(6,hypot(x-px,z-pz));if(s<score){score=s;best=[x,z,h]}}return best}
 function think(dt,p){
  const dx=p.x-b.x,dz=p.z-b.z,near=hypot(dx,dz),calm=p.v<.3?.80:p.v>2.4?1.3:1,away=atan2(-dx,-dz),lead=leader?.data;b.distance=near;b.closest=min(b.closest,near);b.clock+=dt;plan-=dt
  // A moose with somewhere to show you: it walks on ahead, and waits, looking back, whenever you fall behind.
  const G=b.guide;if(G&&(G.on||near<14)){
   if(!G.on){G.on=true;G.start?.()}const q=G.path[G.i];if(!q||near>(b.state==='walk'?17:12)){if(b.state!=='alert')go('alert',99);b.clock=min(b.clock,90);return 0}
   if(b.state!=='walk')go('walk',99);b.clock=0;const d=hypot(q[0]-b.x,q[1]-b.z);if(d<1.5){G.i++;return b.speed}if(plan<=0){plan=.3;steer(atan2(q[0]-b.x,q[1]-b.z),min(4,d+.6),p.x,p.z,false)}return near<5?K.run*.42:near<9?K.walk*1.9:K.walk*1.25}
  let speed=0;const scared=near<K.flee*calm||lead?.state==='flee'&&b.state!=='flee'&&lead.clock>.25&&near<K.safe
  if(b.state!=='flee'&&b.state!=='climb'&&b.state!=='pounce'&&scared){go('flee',9);if(kind==='squirrel'){const t=tree(p.x,p.z);if(t)b.goal=t}}
  switch(b.state){
   case 'flee':{
    if(kind==='squirrel'&&b.goal){const [x,z,h]=b.goal,d=hypot(x-b.x,z-b.z);if(d<.5+.02*h){cl={x,z,h,y:.05,dir:1,a:atan2(b.x-x,b.z-z)};go('climb',30);break}if(plan<=0){plan=.15;heading=atan2(x-b.x,z-b.z)}speed=K.run;if(b.clock>8)go('idle',2);break}
    if(plan<=0){plan=near<4?.10:.22;const free=steer(near<4?away:lerp(0,wrapAngle(away-b.angle),.6)+b.angle,near<3.5?3.5:6.5,p.x,p.z,true);b.tight=free<1.5}
    speed=K.run*(b.tight?.45:near<K.flee?1:.8);if(near>K.safe&&b.clock>1.4)go('alert',2.5+rand()*2.5);break}
   case 'walk':{
    if(!b.goal||b.clock>b.until){go('idle',3+rand()*5);break}const [x,z]=b.goal,d=hypot(x-b.x,z-b.z);if(d<.7*size+.1){go(rand()<.72?'graze':'idle',5+rand()*8);break}
    if(plan<=0){plan=.35;if(steer(atan2(x-b.x,z-b.z),min(4.5,d+.6),p.x,p.z,false)<.5&&b.clock>1)go('idle',2)}speed=K.walk*min(1,.35+d*.6);if(near<K.notice*calm*.85)go('alert',2+rand()*2);break}
   case 'alert':if(near<K.notice*calm)b.clock=min(b.clock,b.until-.6);if(b.clock>b.until)go(rand()<.5?'graze':'idle',3+rand()*5);break
   case 'graze':case 'idle':
    if(near<K.notice*calm&&b.clock>.6&&rand()<dt*2.2){go('alert',2+rand()*3);break}
    if(b.clock>b.until){if(kind==='fox'&&rand()<.55&&near<30){go('listen',1.5+rand()*1.2);break}if(kind==='squirrel'&&rand()<.3){const t=tree(p.x,p.z);if(t){go('flee',9,t);break}}const g=wander(p.x,p.z);if(g)go('walk',9+rand()*8,g);else go('idle',3)}break
   case 'listen':if(b.clock>b.until){if(open(b.x+sin(b.angle)*1.6,b.z+cos(b.angle)*1.6,.5)){go('pounce',2.6);b.from=[b.x,b.z];b.dug=false}else go('idle',2)}break
   case 'pounce':if(b.clock>b.until)go('idle',2+rand()*3);break
   case 'climb':break
  }
  return speed
 }
 function climb(dt,p){
  // Up the bark in quick bursts, out of sight among the boughs, and down again when it is quiet.
  const near=hypot(p.x-cl.x,p.z-cl.z),top=min(4.6,cl.h*.42),burst=smoothstep(sin(b.clock*3.1+1.1),-.35,.1);b.distance=near
  if(cl.dir>0){cl.y=min(top,cl.y+dt*1.35*burst);if(cl.y>=top){cl.wait=(cl.wait||0)+dt;if(cl.wait>9+rand()*8&&near>K.safe){cl.dir=-1;cl.wait=0;cl.a=atan2(p.x-cl.x,p.z-cl.z)+1.2}}}
  else{cl.y-=dt*1.0*burst;if(near<K.flee)cl.dir=1;if(cl.y<.12){const {x,z,a}=cl,r=.42;cl=null;place(x+sin(a)*r,z+cos(a)*r,a);return}}
  const r=.193*cl.h/9*(1-max(0,cl.y-.3)/cl.h)+.012,gx=ground(cl.x,cl.z)-.35;b.x=cl.x+sin(cl.a)*r;b.z=cl.z+cos(cl.a)*r;b.up=burst
  vd.set(0,cl.dir,0);ve.set(sin(cl.a),0,cos(cl.a));vf.crossVectors(ve,vd);wrap.quaternion.setFromRotationMatrix(m1.makeBasis(vf,ve,vd));wrap.position.set(b.x,gx+.35+cl.y,b.z)
 }
 function update(dt,t,p){
  if(!ready||!b.present){wrap.visible=false;return}
  dt=min(dt,.06);if(dt<=0)return
  if(b.state==='climb'&&cl){climb(dt,p);if(cl){draw(dt,t,p,true);wrap.visible=seen(b.x,wrap.position.y,b.z,1);return}}
  let want=think(dt,p);if(b.state==='climb')return
  // ---- travel ----
  const err=wrapAngle((want?heading:b.state==='alert'?facing(p):b.angle)-b.angle),quick=b.state==='flee'?3.4:1.5,rate=clamp(err*3,-quick,quick);b.turn=damp(b.turn,want||b.state==='alert'&&abs(err)>.5?rate:0,7,dt);b.angle=wrapAngle(b.angle+b.turn*dt)
  want*=max(.12,cos(min(1.5,abs(err))));b.speed=damp(b.speed,want,want>b.speed?(b.state==='flee'?2.6:2):3.2,dt);if(b.speed<.03&&!want)b.speed=0
  const x0=b.x,z0=b.z;let ju=0;if(b.state==='pounce'){ju=clamp((b.clock-.35)/.72,0,1);const k=ease(ju)*1.55;b.x=b.from[0]+sin(b.angle)*k;b.z=b.from[1]+cos(b.angle)*k}
  else if(b.speed){const nx=b.x+sin(b.angle)*b.speed*dt,nz=b.z+cos(b.angle)*b.speed*dt,fits=fit(),room=min(fits,K.room*size*(b.state==='flee'&&b.distance<4?.42:.7));if(fits<0||open(nx,nz,room)){b.x=nx;b.z=nz}else{b.speed*=1-min(1,dt*9);plan=min(plan,.05);const e=.5;if(open(nx,b.z,room))b.x=nx;else if(open(b.x,nz,room))b.z=nz;void e}}
  apart(p,x0,z0)
  step(dt,ju);if(!wrap.visible&&!seen(b.x,b.y,b.z,3*size)){return}
  draw(dt,t,p,false,ju)
 }
 const facing=p=>{const a=atan2(p.x-b.x,p.z-b.z);return a+.75*(Math.sign(wrapAngle(b.angle-a))||1)}
 function step(dt,ju){
  const v=b.speed/size,small=kind==='squirrel',f=v/Math.sqrt(9.8*height),g=small||f>1.35&&K.bound>.1?GAITS.gallop:f>.75?GAITS.trot:GAITS.walk,moving=b.speed>.10&&!ju;b.gait=g;b.froude=f
  const stride=g.stride*height*(g===GAITS.walk?.78+.35*min(1,f/.55):g===GAITS.trot?.75+.25*min(1.3,f):.55+.30*f),rate=v/max(.05,stride);if(moving)b.phase=(b.phase+rate*dt)%1;b.rate=rate
  if(ju>0&&ju<1){b.air=true;return}if(b.air){b.air=false;for(const L of legs){world(L.toe,vf);L.x=vf.x;L.z=vf.z;L.y=ground(L.x,L.z);L.swing=false}}
  let busy=0;for(const L of legs)if(L.swing)busy++
  legs.forEach((L,i)=>{
   world(L.toe,vf);const off=hypot(vf.x-L.x,vf.z-L.z)/size
   if(moving){
    const ph=(b.phase+g.off[i])%1,swinging=ph>=g.duty;if(swinging&&!L.swing){L.swing=true;L.sx=L.x;L.sy=L.y;L.sz=L.z;L.auto=0;L.from=ph}
    if(L.swing&&!swinging&&!L.auto)land(L);if(L.swing&&!L.auto){L.u=clamp((ph-L.from)/max(.05,1-L.from),0,1);const left=(1-ph)/rate,ahead=(left+g.duty/rate*.5)*b.speed;aim(L,ahead)}else if(!L.swing){L.phi=damp(L.phi,.55*smoothstep(ph,g.duty*.78,g.duty),20,dt);if(off>height*1.05&&busy<3){L.swing=true;L.auto=1;L.u=0;L.sx=L.x;L.sy=L.y;L.sz=L.z;busy++}}
   }else{
    if(!L.swing&&off>height*.10&&busy<1){L.swing=true;L.sx=L.x;L.sy=L.y;L.sz=L.z;L.u=0;L.auto=1;busy++}
    if(L.swing){L.auto=1;L.u=min(1,L.u+dt/(.34*Math.sqrt(height*size)+.12));aim(L,0);if(L.u>=1)land(L)}else L.phi=damp(L.phi,0,9,dt)
   }
   if(L.swing&&L.auto&&moving){L.u=min(1,L.u+dt*6);aim(L,b.speed*.12);if(L.u>=1)land(L)}
  })
 }
 function aim(L,ahead){const tx=vf.x+sin(b.angle)*ahead,tz=vf.z+cos(b.angle)*ahead,e=ease(L.u),y1=ground(tx,tz),fast=b.gait===GAITS.walk?1:1.9;L.x=lerp(L.sx,tx,e);L.z=lerp(L.sz,tz,e);L.y=lerp(L.sy,y1,e)+K.lift*height*size*fast*sin(PI*Math.pow(L.u,.8));L.phi=(L.hind?1.0:1.35)*sin(PI*clamp(L.u*1.12,0,1))*(L.auto?.45:1)}
 function land(L,snap){if(snap){world(L.toe,vf);L.x=vf.x;L.z=vf.z}L.swing=false;L.auto=0;L.y=ground(L.x,L.z);if(b.distance<26)mark?.(K,L.x,L.z,b.angle,size);if(b.speed>3&&spray&&b.distance<30)spray.burst(L.x,L.y+.05,L.z,sin(b.angle)*b.speed*.12,.9,cos(b.angle)*b.speed*.12,small()?2:4,.28)}
 const small=()=>kind==='squirrel'||kind==='fox'
 function draw(dt,t,p,trunk,ju=0){
  const c=cos(b.angle),s=sin(b.angle),fz=P.armL.z*size,hz=P.thighL.z*size,time=t*.001+seed*3.7,state=b.state
  // ---- mood ----
  const near=b.distance,watch=state==='alert'||state==='flee'&&b.speed<1||state==='idle'&&near<K.notice;const to=wrapAngle(atan2(p.x-b.x,p.z-b.z)-b.angle)
  mood.dip=damp(mood.dip,state==='graze'?1:0,state==='alert'||state==='flee'?6:2,dt);mood.look=damp(mood.look,watch?clamp(to,-1.5,1.5):state==='idle'?.7*sin(time*.37)*smoothstep(sin(time*.21+2),-.3,.3):0,watch?4:1.6,dt);mood.alarm=damp(mood.alarm,state==='alert'?1:state==='flee'?.8:0,5,dt);mood.tail=damp(mood.tail,state==='flee'?1:0,6,dt);mood.rear=damp(mood.rear,kind==='squirrel'&&!trunk&&(state==='graze'||state==='alert')&&b.speed<.05?1:0,7,dt);listen=damp(listen,state==='listen'?1:0,5,dt)
  // ---- trunk ----
  const g=b.gait||GAITS.walk,ph=b.phase*2*PI,run=clamp(b.speed/.3,0,1),gal=g===GAITS.gallop?run:0,trot=g===GAITS.trot?run:0,walk=run-gal-trot;let gy=0,pitch=0,flex=0,roll=0
  if(!trunk){
   const yf=ground(b.x+s*fz,b.z+c*fz),yh=ground(b.x+s*hz,b.z+c*hz),k=fz/(fz-hz),base=yf*(1-k)+yh*k,slope=atan2(yh-yf,fz-hz);if(body.fresh){body.y=base;body.pitch=slope;body.fresh=false}body.y=damp(body.y,base,14,dt);body.pitch=damp(body.pitch,slope,8,dt)
   const amp=min(1,.5+(b.froude||0)*.35);gy=height*(walk*.012*cos(ph*2+.6)+trot*.030*cos(ph*2+1.2)+gal*K.bound*.55*amp*(.5+.5*sin(ph-1.1)));pitch=gal*.20*amp*sin(ph+.55)*(kind==='moose'?.4:1);flex=gal*.30*amp*cos(ph+.3);roll=walk*.025*sin(ph)
   const lay=1-(listen*.10+.012);if(ju>0&&ju<1){gy+=.78*4*ju*(1-ju)/size*.55;pitch=lerp(-.75,1.15,ease(ju))}else if(state==='pounce'){const cr=b.clock<.35?ease(b.clock/.35):0;gy-=.10*cr*height;if(ju>=1){pitch=.55*(1-smoothstep(b.clock,1.9,2.5));if(!b.dug){b.dug=true;const nx=b.x+s*.34,nz=b.z+c*.34;spray?.burst(nx,ground(nx,nz)+.05,nz,s*.4,2,c*.4,46,.9);field.press(nx,nz,nx+s*.05,nz+c*.05,.11,.10,.13,{edge:.06,rim:.07,pile:.6,cap:.06})}}}
   wrap.position.set(b.x,body.y,b.z);wrap.rotation.set(0,b.angle,0);gy+=height*(lay-1)
  }else{gy=.010;flex=.25*sin(b.clock*19)*b.up}
  const H=B.hips;H.position.copy(H.rest);H.position.y+=gy-mood.rear*.012;const tip=pitch+body.pitch*(trunk?0:1),breath=.006*sin(time*1.9),bend=clamp(b.turn*.22,-.34,.34);if(!trunk){const pivot=(P.thighL.z+P.armL.z)/2;H.position.z=pivot+(H.rest.z-pivot)*cos(tip);H.position.y+=-(H.rest.z-pivot)*sin(tip)}
  const splay=mood.dip*(kind==='moose'?.10:.05),rear=mood.rear*-.95;face('hips',rot(tip+rear+flex*.5,-bend*.5,roll));face('spine',rot(tip+rear*1.05+splay*.5,0,roll*.3));face('chest',rot(tip+rear*.95-flex*.5+splay+breath,bend*.5,-roll))
  // ---- head: grazing keeps lowering until the lips reach the snow ----
  const lx=mood.look*(1-mood.dip*.9),bobn=walk*.035*cos(ph*2)+trot*.03*cos(ph*2),dig=state==='pounce'&&ju>=1?1-smoothstep(b.clock,1.7,2.3):0,dip=max(mood.dip,listen*.35,dig*.8)
  if(mood.dip>.5&&!trunk&&kind!=='squirrel'){muzzle.copy(B.head.mp).add(va.set(0,-(P.head.y-headTip.y),headTip.z-P.head.z).applyQuaternion(B.head.mq));dipFix=clamp(dipFix+(muzzle.y*size-K.graze*(1+.5*sin(time*.9)*.3))*dt*2.2,-.4,1.0)}
  const A=dip*(1.02+dipFix*.55),forward=gal*.34+trot*.12+walk*.10-mood.alarm*.10+(rear?-rear*.55:0),n1=tip+rear+A*1.05+forward+bobn,n2=tip*.8+rear+A*1.30+forward*1.1+bobn;face('neckA',rot(n1,lx*.22+bend));face('neckB',rot(n2,lx*.55+bend));const chew=state==='graze'||state==='idle'?max(0,sin(time*7.5))*(sin(time*.8)>-.2?1:0):0
  face('head',rot(tip*.35+A*.78+dig*.6+listen*.3+.03*chew-mood.alarm*.04+(rear?.10+.05*sin(time*21)*(state==='graze'?1:0):0),lx+bend,listen*.25*sin(time*2.3)+.05*sin(time*.6)));qb.copy(B.head.mq).multiply(rot(.10*chew));face('jaw',qb)
  // Ears turn on their own; the tail flicks, and a white-tail raises its flag when it runs.
  earT-=dt;if(earT<0){earT=.5+rand()*2.4;const i=rand()<.5?0:1;ears[i]=(rand()-.35)*1.1;if(rand()<.35)ears[1-i]=(rand()-.35)*.8}
  ['L','R'].forEach((k,i)=>{const e=B['ear'+k],q=e.eq??=new T.Quaternion(),a=mood.alarm;q.slerp(rot(-.1*a+gal*-.55-listen*-.25,(i?-1:1)*(ears[i]*(1-a*.8)-a*.35),0),1-Math.exp(-10*dt));qb.copy(B.head.mq).multiply(q);face('ear'+k,qb)})
  const flick=max(0,sin(time*9))*smoothstep(sin(time*.53+seed),.72,.9),flag=kind==='deer'?mood.tail*2.3:kind==='fox'?mood.tail*.55+run*.25:0,wag=sin(time*2.1)*.10+flick*.5*sin(time*19);face('tail',rot(tip+rear*.55+flag*.75-(trunk?.1:0),wag*(kind==='squirrel'?.35:1)+bend*-1.2));face('tailtip',rot(tip+rear*.4+flag+.10*sin(time*1.7)+(kind==='squirrel'?.35*flick:0),wag*1.6-bend*2))
  // ---- legs ----
  legs.forEach((L,i)=>{const {c:C}=L
   if(trunk){const w=sin(b.clock*19+(L.hind?0:2.6)+L.s*.5)*b.up;C.set(L.toe.x*1.15,.004+max(0,w)*.006,L.toe.z+w*.018);L.phi=0}
   else if(b.air||ju>0&&ju<1){const k=sin(PI*ju);C.copy(L.toe).sub(vb.set(0,H.rest.y,0));C.y+=.10*k*height;C.z+=(L.hind?-.22:.25)*k*height;tilt(C,tip,C);C.y+=H.rest.y+gy;L.phi=.7*k}
   else{const dx=L.x-b.x,dz=L.z-b.z;C.set((dx*c-dz*s)/size,(L.y-body.y-(L.swing?0:K.mass*.7*size))/size,(dx*s+dz*c)/size)}
   if(mood.rear>.02&&!L.hind){va.set(L.s*.007,-.012+.0015*sin(time*21+L.s),.034).applyQuaternion(B.head.mq).add(B.head.mp);C.lerp(va,mood.rear);L.phi=lerp(L.phi,.9,mood.rear)}
   solve(L)})
  wind.value.set(.14*sin(time*1.7),0,-.05*min(6,b.speed)+.08*sin(time*2.3+1))
  const y=wrap.position.y+height*size;wrap.visible=seen(b.x,y,b.z,2.6*height*size+.4);if(!wrap.visible)return
  const far=seen.range(b.x,y,b.z)/(size*Math.sqrt(height/.8)),n=shells.length,every=far<11?1:far<20?2:far<38?4:0;if(every!==stand){stand=every;shells.forEach((m,i)=>m.visible=!!every&&(n-1-i)%every===0)}for(const m of shadow)m.visible=!trunk&&far<60
 }
 return {data:b,wrap,ready:loaded,update,legs,get rig(){return B},place(x,z,a){b.present=true;place(x,z,a)},leave(){b.present=false;wrap.visible=false},settle(area,home,range){b.area=area;b.home=home;b.range=range},blocks(u,v){return b.present&&b.state!=='climb'&&hypot(b.x-u,b.z-v)<berth},startle(x,z){if(b.present&&b.state!=='flee'&&b.state!=='climb'&&hypot(b.x-x,b.z-z)<4.5)go('flee',9)},go,think}
}
