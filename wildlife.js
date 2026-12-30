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
import dog from './assets/dog.glb.gz'
const {clamp,damp,lerp,smoothstep}=T.MathUtils,{sin,cos,PI,abs,hypot,atan2,min,max}=Math,wrapAngle=a=>atan2(sin(a),cos(a)),ease=u=>u*u*(3-2*u)
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),qa=new T.Quaternion(),qb=new T.Quaternion(),qc=new T.Quaternion(),ea=new T.Euler(0,0,0,'YXZ'),va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),vd=new T.Vector3(),ve=new T.Vector3(),vf=new T.Vector3(),m1=new T.Matrix4()
// notice: starts watching; flee: moves off; safe: settles again. Speeds in m/s, sizes in metres.
export const KINDS={
 deer:{bytes:deer,name:'White-tailed deer',coat:.030,strands:330,layers:14,walk:1.15,run:8,notice:15,flee:8,safe:19,room:.75,toe:.42,graze:.10,mass:.055,hoof:[.017,.052],lift:.16,bound:.30},
 elk:{bytes:elk,name:'Elk',coat:.085,strands:230,layers:16,walk:1.25,run:7,notice:17,flee:8.5,safe:20,room:.95,toe:.42,graze:.16,mass:.075,hoof:[.027,.082],lift:.15,bound:.16},
 moose:{bytes:moose,name:'Moose',coat:.070,strands:210,layers:16,walk:1.2,run:4.6,notice:17,flee:8,safe:18,room:1.05,toe:.42,graze:.62,mass:.095,hoof:[.036,.112],lift:.20,bound:.05},
 fox:{bytes:fox,name:'Red fox',coat:.066,strands:520,sleek:.55,layers:20,walk:.95,run:6.5,notice:11,flee:5.5,safe:13,room:.4,toe:.55,graze:.07,mass:.020,hoof:null,lift:.16,bound:.22,perch:.008},
 squirrel:{bytes:squirrel,name:'Red squirrel',coat:.034,strands:1100,sleek:.45,layers:16,walk:1.1,run:2.9,notice:6,flee:3.6,safe:7,room:.15,toe:.6,graze:.02,mass:0,hoof:null,lift:.35,bound:.75,perch:.021},
 dog:{bytes:dog,name:'Scout',coat:.058,strands:420,sleek:.6,layers:20,walk:1.1,run:8.5,notice:0,flee:0,safe:9,room:.3,toe:.5,graze:.04,mass:.030,hoof:null,lift:.17,bound:.26,perch:.004}}
// Footfalls for hind left, hind right, fore left, fore right. Walking goes round the corners (hind, then the fore on the
// same side), trotting pairs the diagonals, and a gallop lands both hinds, then both fores.
const GAITS={walk:{off:[0,.5,.75,.25],duty:.63},trot:{off:[0,.5,.5,0],duty:.42},gallop:{off:[0,.10,.50,.61],duty:.27}}

export function beast(scene,kind,{ground:floor,open,mark,spray,sun,field,trees,seen,hidden=[],size=1,leader=null,seed=1,mind=null}){
 const K=KINDS[kind],ground=(x,z)=>floor(x,z)+(K.perch||0),wrap=new T.Group(),model=new T.Group();wrap.add(model);wrap.visible=false;wrap.userData.explorer=true;scene.add(wrap);wrap.scale.setScalar(size)
 let s0=seed*7919%2147483647;const rand=()=>(s0=s0*16807%2147483647)/2147483647
 const wind={value:new T.Vector3()},b={kind,name:K.name,x:0,z:0,angle:0,speed:0,turn:0,state:'idle',clock:0,until:2,goal:null,phase:0,distance:99,closest:99,present:false,area:-1,home:[0,0],range:10,tall:1}
 const shells=[],legs=[],B={},P={},mood={dip:0,look:0,nod:0,alarm:0,tail:0,side:0,rear:0,dig:0,sit:0,wag:0,lie:0,roll:0,paw:0};let ready=false,headTip={y:0,z:-9},shadow=null,height=1,plan=0,heading=0,jump=0,body={y:0,pitch:0,lean:0},pace={walk:1,trot:0,gallop:0},earT=0,ears=[0,0],listen=0,muzzle=new T.Vector3(),dipFix=0,cl=null,stand=0
 const loaded=unpack(K.bytes).then(g=>{
  model.add(g.scene);g.scene.updateMatrixWorld(true);const furs=[];g.scene.traverse(o=>{if(o.isBone){B[o.name]=o;o.rest=o.position.clone();o.mp=new T.Vector3();o.mq=new T.Quaternion()}if(o.isMesh){o.frustumCulled=false;o.receiveShadow=true;if(hidden.includes(o.name))o.visible=false;if(o.name==='fur')furs.push(o);else{o.material.transparent=false;o.material.alphaTest=0;o.material.depthWrite=true;o.material.envMapIntensity=o.name==='eyes'?1.6:.8}}})
  const at=(o,v=new T.Vector3())=>{v.set(0,0,0);for(let p=o;p?.isBone;p=p.parent)v.add(p.rest);return v};for(const n in B)P[n]=at(B[n])
  for(const o of furs){const v=o.geometry.attributes.position;for(let i=0;i<v.count;i++)if(v.getZ(i)>headTip.z)headTip={y:v.getY(i),z:v.getZ(i)}
  const LAYERS=LITE?Math.round(K.layers*(mind?.32:.45)):K.layers,look={wind,length:K.coat,strands:K.strands,sleek:K.sleek??1};o.material=coat(0,look);for(let i=1;i<=LAYERS;i++){const m=new T.SkinnedMesh(o.geometry,coat(i/LAYERS,look));m.bind(o.skeleton,o.bindMatrix);m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=i;o.parent.add(m);shells.push(m)}}
  const dark=groundShadow(field,sun,min(.035,P.thighL.y*.045));shadow=[];g.scene.traverse(o=>{if(o.isMesh&&o.visible&&['fur','antlers','hoof'].includes(o.name)){const m=o.isSkinnedMesh?new T.SkinnedMesh(o.geometry,dark):new T.Mesh(o.geometry,dark);if(m.isSkinnedMesh)m.bind(o.skeleton,o.bindMatrix);m.frustumCulled=false;m.renderOrder=-1;m.layers.set(SHADOW);shadow.push([o.parent,m])}});shadow=shadow.map(([p,m])=>(p.add(m),m));measured(g.scene)
  for(const [hind,names] of [[true,['thigh','shin','cannon','foot']],[false,['arm','fore','pastern','paw']]])for(const [k,s] of [['L',1],['R',-1]]){
   const n=names.map(q=>B[q+k]),r=names.map(q=>P[q+k]),toe=new T.Vector3(r[3].x,0,r[3].z+r[3].y*K.toe);legs.push({hind,s,n,r,toe,seg:[0,1,2].map(i=>r[i+1].clone().sub(r[i])),len:[0,1,2].map(i=>r[i+1].distanceTo(r[i])),ank:r[3].clone().sub(toe),root:new T.Vector3(),last:new T.Vector3(),soft:0,gap:0,fold:0,rush:0,done:false,small:0,half:0,go:0,lp:0,phi0:0,tilt:[0,0,0],x:0,y:0,z:0,sx:0,sy:0,sz:0,u:1,phi:0,swing:false,q:[0,1,2].map(()=>new T.Vector3()),c:new T.Vector3()})}
  legs.forEach(limits);height=P.thighL.y;b.tall=P.head.y;ready=true;if(b.present)place(b.x,b.z,b.angle)
 }).catch(e=>console.warn(kind,e))
 // ---- body frame: rotations are set in model space and handed to the bones ----
 const face=(n,q)=>{const o=B[n],p=o.parent;o.mq.copy(q);if(p?.isBone){o.quaternion.copy(p.mq).invert().multiply(q);o.mp.copy(o.rest).applyQuaternion(p.mq).add(p.mp)}else{o.quaternion.copy(q);o.mp.copy(o.position)}return o}
 const rot=(x,y=0,z=0)=>qa.setFromEuler(ea.set(x,y,z)),tilt=(v,a,out)=>{const c=cos(a),s=sin(a),y=v.y,z=v.z;return out.set(v.x,y*c-z*s,y*s+z*c)}
 // How long a leg is when its joints are folded by k. The joints are coupled as in the living animal: stifle and hock close
 // together, while a foreleg bends at the elbow and, only when it is off the ground, folds at the knee as well.
 const folded=(L,k)=>{const t=L.tilt;if(L.hind){t[1]=k;t[2]=k*-.05}else if(k<0){t[1]=-k;t[2]=0}else{const q=L.fold*k*k/(k+.3);t[1]=-k+.35*q;t[2]=-.55*k+2.1*q}
  let y=0,z=0,x=0;for(let i=0;i<3;i++){const g=L.seg[i],c=cos(t[i]),n=sin(t[i]);x+=g.x;y+=g.y*c-g.z*n;z+=g.y*n+g.z*c}return va.set(x,y,z).length()}
 function limits(L){const a=L.seg.map(g=>atan2(-g.z,-g.y));L.most=L.hind?min(a[1]-a[0],a[1]-a[2])*.86:abs(a[1]-a[0])*.86;L.fold=0;L.long=folded(L,-L.most);L.least=L.hind?1.0:1.25;L.rest=L.r[3].distanceTo(L.r[0]);L.glide=L.rest*(L.hind?.04:.13);L.long=min(L.long,L.rest*1.16)}
 // The shoulder blade is not jointed to the ribs: it glides along them, which is where a straight foreleg finds its reach.
 // One smooth answer for every foot position: fold the leg until it is as long as the way to the foot, then point it there.
 function solve(L){
  const root=L.root.copy(L.n[0].parent.mp).add(vb.copy(L.n[0].rest).applyQuaternion(L.n[0].parent.mq)),F=tilt(L.ank,L.phi,vf).add(L.c).sub(root),far=F.length(),soft=L.rest,room=L.long+L.glide-soft,all=far>soft?soft+room*(1-Math.exp(-(far-soft)/room)):far,slip=max(0,all-soft)/room*L.glide,D=all-slip
  let lo=-L.most,hi=L.least;for(let i=0;i<18;i++){const k=(lo+hi)/2;if(folded(L,k)>D)lo=k;else hi=k}
  L.gap=max(0,far-slip-folded(L,(lo+hi)/2));qb.setFromUnitVectors(vb.copy(va).normalize(),F.normalize());root.addScaledVector(F,slip);let from=root
  for(let i=0;i<3;i++){qc.copy(qb).multiply(rot(L.tilt[i]));{const o=L.n[i];if(!i)o.position.copy(o.rest).add(vb.copy(F).multiplyScalar(slip).applyQuaternion(qa.copy(o.parent.mq).invert()));face(o.name,qc);if(!i)o.mp.copy(root)}L.q[i].copy(L.seg[i]).applyQuaternion(qc).add(from);from=L.q[i]}
  face(L.n[3].name,rot(L.phi))
 }
 const world=(v,out)=>{const c=cos(b.angle),s=sin(b.angle),x=v.x*size,z=v.z*size;return out.set(b.x+x*c+z*s,0,b.z-x*s+z*c)}
 function place(x,z,angle=rand()*6.28){Object.assign(b,{x,z,angle,speed:0,turn:0,state:'idle',clock:0,until:1+rand()*4,goal:null,closest:99,phase:rand()});heading=angle;jump=0;cl=null;mood.alarm=0;for(const L of legs){world(L.toe,vf);L.x=vf.x;L.z=vf.z;L.y=ground(L.x,L.z);L.swing=false;L.u=1;L.phi=L.go=L.fold=0}body.lean=0;body.y=ground(x,z);body.fresh=true}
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
  let want=mind?mind(b,dt,p,{steer,go,face:a=>heading=a}):think(dt,p);if(b.hold){wrap.position.copy(b.hold.position);wrap.quaternion.copy(b.hold.quaternion);b.speed=0;draw(dt,t,p,true);for(const L of legs){world(L.toe,vf);L.x=vf.x;L.z=vf.z;L.y=ground(L.x,L.z);L.swing=false}body.fresh=true;return}if(b.state==='climb')return
  // ---- travel ----
  const err=wrapAngle((want||b.face?heading:b.state==='alert'?facing(p):b.angle)-b.angle),quick=mind?(want?5:3):b.state==='flee'?min(3.4,17/max(1,b.speed)):want?1.5:1.15*(1-min(1,b.speed/.7)),rate=clamp(err*3,-quick,quick);b.turn=damp(b.turn,want||b.face&&abs(err)>.12||b.state==='alert'&&abs(err)>.5?rate:0,mind?11:7,dt);b.angle=wrapAngle(b.angle+b.turn*dt)
  want*=max(.12,cos(min(1.5,abs(err))));{const legsUp=8*Math.pow(.8/(height*size),.35),v=damp(b.speed,want,want>b.speed?(b.state==='flee'?3.2:2):3.2,dt);b.speed=clamp(v,b.speed-legsUp*.8*dt,b.speed+legsUp*dt)};if(b.speed<.03&&!want)b.speed=0
  const x0=b.x,z0=b.z;let ju=0;if(b.state==='pounce'){ju=clamp((b.clock-.35)/.72,0,1);const k=ease(ju)*1.55;b.x=b.from[0]+sin(b.angle)*k;b.z=b.from[1]+cos(b.angle)*k}
  else if(b.speed){const nx=b.x+sin(b.angle)*b.speed*dt,nz=b.z+cos(b.angle)*b.speed*dt,fits=fit(),room=mind?K.room*size*.6:min(fits,K.room*size*(b.state==='flee'&&b.distance<4?.42:.7));if(!mind&&fits<0||open(nx,nz,room)){b.x=nx;b.z=nz}else{b.speed*=1-min(1,dt*9);plan=min(plan,.05);const e=.5;if(open(nx,b.z,room))b.x=nx;else if(open(b.x,nz,room))b.z=nz;void e}}
  if(!b.close)apart(p,x0,z0)
  step(dt,ju);if(!wrap.visible&&!seen(b.x,b.y,b.z,3*size)){return}
  draw(dt,t,p,false,ju)
 }
 const facing=p=>{const a=atan2(p.x-b.x,p.z-b.z);return a+.75*(Math.sign(wrapAngle(b.angle-a))||1)}
 function step(dt,ju){
  const hip=height*size,v=b.speed,f=v/Math.sqrt(9.8*hip),small=kind==='squirrel',moving=v>.10&&!ju,was=b.gait||'walk';b.froude=f
  // Each change of gait has its own speed up and down, so an animal near the edge does not dither.
  const up=was==='walk'?.78:.66,top=was==='gallop'?1.05:b.state==='flee'?.95:1.4,g=b.gait=small||b.wade>.3&&v>.5||K.bound>.1&&f>top?'gallop':f>up?'trot':'walk'
  for(const n in pace)pace[n]=damp(pace[n],n===g?1:0,b.state==='flee'?7:4.5,dt);const sum=pace.walk+pace.trot+pace.gallop,mix=(a,c,e)=>(pace.walk*a+pace.trot*c+pace.gallop*e)/sum
  // Small animals step faster. A gallop quickens little with speed; the bounds get longer instead.
  const beat=min(5.2,2.05*Math.pow(1.18/hip,.38))*(.58+.42*min(1,v/K.run)),stride=mix(hip*(.66+2.0*min(.38,f)+.8*max(0,min(.8,f)-.38)),hip*(1.35+.75*min(1.5,f)),max(hip*1.2,v/beat)),rate=(b.speed+abs(b.turn)*hip*.55*pace.walk/sum)/stride
  const duty=max(min(mix(.63,.42,.27),mix(.72,.76,.92)*hip/stride),1-rate*(.40*Math.sqrt(hip)+.10));b.rate=rate;b.duty=duty;b.stride=stride
  const air=.48*Math.sqrt(hip)+.12
  if(ju>0&&ju<1){b.air=true;return}if(b.air){b.air=false;for(const L of legs){world(L.toe,vf);L.x=vf.x;L.z=vf.z;L.y=ground(L.x,L.z);L.swing=false}}
  if(moving){if(!b.going)b.phase=duty;b.phase=(b.phase+rate*dt)%1}const off=GAITS[g].off
  let busy=0;for(const L of legs)if(L.swing)busy++
  legs.forEach((L,i)=>{
   world(L.toe,vf);const away=hypot(vf.x-L.x,vf.z-L.z)
   if(moving){
    // Every leg keeps its own clock and drifts into the new rhythm; it never jumps to another part of its step.
    const due=(b.phase+off[i])%1,old=L.lp;let round=false;if(!b.going){L.lp=due;L.rush=0;L.done=due>duty+(1-duty)*.4}else{let e=due-old;e-=Math.round(e);L.rush=damp(L.rush,clamp(e*2.6,-.45,.65),9,dt);L.lp=(old+rate*dt*(1+L.rush))%1;round=L.lp<old}
    if(round)L.done=false
    // Once a foot is off the ground it always finishes its step, however the pace changes under it.
    if(L.swing&&!L.auto){L.u=min(1,L.u+max((L.lp-old+(round?1:0))/(1-L.from),dt/air));aim(L,(1-L.u)*min(air,(1-L.from)/rate),duty/rate*.46,dt);if(L.u>=1){land(L);L.done=L.lp>=duty}}
    else if(L.swing){L.u=min(1,L.u+dt*rate/max(.2,1-duty)*1.3+dt);aim(L,(1-L.u)*.2,duty/rate*.35,dt);if(L.u>=1)land(L)}
    else if(L.lp>=duty&&!L.done||g!=='walk'&&away>hip*.62&&L.lp>duty*.45&&L.lp<.9){lift(L);L.from=min(.95,L.lp)}
    else{L.phi=damp(L.phi,.55*smoothstep(L.lp,duty*.62,duty),24,dt);if(away>hip*(.56-.10*min(1,abs(b.turn)))&&busy<3&&g==='walk'&&L.lp<duty-.06){lift(L,1);busy++}}
   }else{
    if(!L.swing&&away>hip*.10&&busy<(away>hip*.24?2:1)){lift(L,1);busy++}
    if(L.swing){L.auto=1;L.done=true;L.u=min(1,L.u+dt/(.32*Math.sqrt(hip)+.10));aim(L,(1-L.u)*.25,0,dt);if(L.u>=1)land(L)}else L.phi=damp(L.phi,0,9,dt)
   }
   L.fold=damp(L.fold,L.swing?sin(PI*Math.pow(clamp(L.u,0,1),.75)):0,22,dt)
  });b.going=moving
 }
 function lift(L,auto=0){L.swing=true;L.auto=L.small=auto;L.u=0;L.from=.5;L.sx=L.x;L.sy=L.y;L.sz=L.z;L.phi0=L.phi;L.go=b.speed}
 // Where the foot will come down: under the hip as it will be then, half a stance further on, and turned with the body.
 function aim(L,left,half,dt){
  L.half=L.u<.05?half*b.speed:damp(L.half,half*b.speed,14,dt);const t=left+half,a=b.angle+b.turn*t*.5,q=b.angle+b.turn*t,c=cos(q),s=sin(q),x=L.toe.x*size,z=L.toe.z*size;L.go=L.u<.05?b.speed:damp(L.go,b.speed,16,dt)
  const tx=b.x+x*c+z*s+sin(a)*(left*L.go+L.half),tz=b.z-x*s+z*c+cos(a)*(left*L.go+L.half),run=1-pace.walk,e=ease(L.u)-(L.small?0:(1-b.duty-min(.4*(1-b.duty),.75*height*size/b.stride))*(ease(L.u)-L.u)),hop=Math.pow(max(0,sin(PI*Math.pow(L.u,.85))),1.25)
  L.x=lerp(L.sx,tx,e);L.z=lerp(L.sz,tz,e);L.y=lerp(L.sy,ground(tx,tz),e)+K.lift*height*size*(.62+1.0*run)*(L.small?.7:1)*hop;L.phi=L.phi0*(1-ease(min(1,L.u*2)))+(L.hind?.85:1.15)*(L.small?.5:1)*Math.pow(sin(PI*clamp(L.u,0,1)),1.4)}
 function land(L,snap){if(snap){world(L.toe,vf);L.x=vf.x;L.z=vf.z}L.swing=false;L.auto=0;L.y=ground(L.x,L.z);if(b.distance<26)mark?.(K,L.x,L.z,b.angle,size);if(b.speed>3&&spray&&b.distance<30)spray.burst(L.x,L.y+.05,L.z,sin(b.angle)*b.speed*.12,.9,cos(b.angle)*b.speed*.12,small()?2:4,.28)}
 const small=()=>kind==='squirrel'||kind==='fox'||kind==='dog'
 function draw(dt,t,p,trunk,ju=0){
  const c=cos(b.angle),s=sin(b.angle),fz=P.armL.z*size,hz=P.thighL.z*size,time=t*.001+seed*3.7,state=b.state
  // ---- mood ----
  const near=b.distance,watch=mind?b.gaze:state==='alert'||state==='flee'&&b.speed<1||state==='idle'&&near<K.notice;const to=wrapAngle((b.gaze?.x!=null?atan2(b.gaze.x-b.x,b.gaze.z-b.z):atan2(p.x-b.x,p.z-b.z))-b.angle)
  mood.dip=damp(mood.dip,state==='graze'?1:0,state==='alert'||state==='flee'?6:2,dt);mood.look=damp(mood.look,watch?clamp(to,-1.5,1.5):state==='idle'?.7*sin(time*.37)*smoothstep(sin(time*.21+2),-.3,.3):0,watch?4:1.6,dt);mood.alarm=damp(mood.alarm,state==='alert'?1:state==='flee'?.8:0,5,dt);mood.tail=damp(mood.tail,state==='flee'?1:0,6,dt);mood.paw=damp(mood.paw,b.paw?1:0,8,dt);mood.roll=damp(mood.roll,b.roll>0&&b.roll<1?1:0,9,dt);mood.rear=damp(mood.rear,mind?(b.beg?1:0):kind==='squirrel'&&!trunk&&(state==='graze'||state==='alert')&&b.speed<.05?1:0,7,dt);listen=damp(listen,state==='listen'?1:0,5,dt);mood.sit=damp(mood.sit,b.sit&&b.speed<.1||trunk&&b.hold?1:0,6,dt);mood.wag=damp(mood.wag,b.wag||0,4,dt);mood.lie=damp(mood.lie,b.lie&&b.speed<.1?1:0,4,dt);const shake=b.shake>0?sin(time*46)*min(1,b.shake*3,(1.1-b.shake)*6):0
  // ---- trunk ----
  const ph=b.phase*2*PI,run=clamp(b.speed/.5,0,1),sum=pace.walk+pace.trot+pace.gallop,gal=pace.gallop/sum*run,trot=pace.trot/sum*run,walk=pace.walk/sum*run;let gy=0,pitch=0,flex=0,roll=0
  if(!trunk){
   const yf=ground(b.x+s*fz,b.z+c*fz),yh=ground(b.x+s*hz,b.z+c*hz),k=fz/(fz-hz),base=yf*(1-k)+yh*k,slope=atan2(yh-yf,fz-hz);if(body.fresh){body.y=base;body.pitch=slope;body.fresh=false}body.y=damp(body.y,base,14,dt);body.pitch=damp(body.pitch,slope,8,dt)
   const amp=min(1,.45+(b.froude||0)*.30),B1=.35+K.bound;
   // A bound: the hinds push off and the nose comes up, the back stretches, the fores take the weight, the back gathers again.
   gy=height*(-.012*walk-.028*trot-gal*.055+walk*.010*cos(ph*2+.6)+trot*.022*cos(ph*2+1.2)+gal*(K.bound*.34+(b.wade||0)*.42)*amp*cos(ph-2.0));pitch=-gal*.17*B1/.65*amp*cos(ph-.95);flex=gal*.30*B1/.65*amp*cos(ph-1.75);roll=walk*.022*sin(ph)-clamp(b.turn*b.speed*.017,-.17,.17)
   const lay=1-(listen*.10+.012);if(ju>0&&ju<1){gy+=.78*4*ju*(1-ju)/size*.55;body.lean=damp(body.lean,ju<.45?-.75:1.05,ju<.45?16:9,dt)}else if(state==='pounce'){const cr=b.clock<.35?ease(b.clock/.35):0;gy-=.10*cr*height;if(ju>=1){body.lean=damp(body.lean,.55*(1-smoothstep(b.clock,1.7,2.2)),12,dt);if(!b.dug){b.dug=true;const nx=b.x+s*.34,nz=b.z+c*.34;spray?.burst(nx,ground(nx,nz)+.05,nz,s*.4,2,c*.4,46,.9);field.press(nx,nz,nx+s*.05,nz+c*.05,.11,.10,.13,{edge:.06,rim:.07,pile:.6,cap:.06})}}}
   if(state!=='pounce')body.lean=damp(body.lean,0,10,dt);pitch+=body.lean;wrap.position.set(b.x,body.y,b.z);wrap.rotation.set(0,b.angle,0);if(b.roll>0&&b.roll<1){const a=ease(b.roll)*2*PI,mid=.17*size;wrap.rotateZ(a);wrap.position.y+=mid*(1-cos(a));wrap.position.x+=cos(b.angle)*mid*sin(a);wrap.position.z-=sin(b.angle)*mid*sin(a)}gy+=height*(lay-1)
   if(mood.sit>.01){gy-=mood.sit*height*.345;pitch-=mood.sit*.68;flex-=mood.sit*.16}if(mood.lie>.01)gy-=mood.lie*height*.60;roll+=shake*.30
  }else if(b.hold){gy=-height*.345;pitch=-.68;flex=-.16}else{gy=.010;flex=.25*sin(b.clock*19)*b.up}
  const H=B.hips;H.position.copy(H.rest);H.position.y+=gy-mood.rear*(mind?height*.10:.012);const tip=pitch+body.pitch*(trunk?0:1),breath=.006*sin(time*1.9),bend=clamp(b.turn*.22,-.34,.34);if(!trunk||b.hold){const pivot=(P.thighL.z+P.armL.z)/2;H.position.z=pivot+(H.rest.z-pivot)*cos(tip);H.position.y+=-(H.rest.z-pivot)*sin(tip)}
  const splay=mood.dip*(kind==='moose'?.10:.05),rear=mood.rear*-.95;face('hips',rot(tip+rear+flex*.5,-bend*.5,roll));face('spine',rot(tip+rear*1.05+splay*.5,0,roll*.3));face('chest',rot(tip+rear*.95-flex*.5+splay+breath,bend*.5,-roll*(shake?.6:1)))
  // ---- head: grazing keeps lowering until the lips reach the snow ----
  const lx=mood.look*(1-mood.dip*.9),bobn=walk*.035*cos(ph*2)+trot*.03*cos(ph*2),dig=mood.dig=damp(mood.dig,state==='pounce'&&ju>=1?1-smoothstep(b.clock,1.7,2.1):0,15,dt),dip=max(mood.dip,listen*.35,dig*.8,(b.low||0))
  if(mood.dip>.5&&!trunk&&kind!=='squirrel'){muzzle.copy(B.head.mp).add(va.set(0,-(P.head.y-headTip.y),headTip.z-P.head.z).applyQuaternion(B.head.mq));dipFix=clamp(dipFix+(muzzle.y*size-K.graze*(1+.5*sin(time*.9)*.3))*dt*2.2,-.4,1.0)}
  const A=dip*(1.02+dipFix*.55),forward=gal*.34+trot*.12+walk*.10-mood.alarm*.10+(rear?-rear*.55:0),n1=tip+rear+A*1.05+forward+bobn,n2=tip*.8+rear+A*1.30+forward*1.1+bobn;face('neckA',rot(n1,lx*.22+bend,shake*.35));face('neckB',rot(n2,lx*.55+bend));const chew=state==='graze'||state==='idle'?max(0,sin(time*7.5))*(sin(time*.8)>-.2?1:0):b.pant?.9+.5*sin(time*21):0;if(b.bark>0)b.bark-=dt
  face('head',rot(tip*.35+A*.78+dig*.6+listen*.3+.03*chew-mood.alarm*.04+(rear?.10+.05*sin(time*21)*(state==='graze'?1:0):0),lx+bend,listen*.25*sin(time*2.3)+.05*sin(time*.6)+shake*.6+(mind&&b.sit?.16*sin(time*.43)*smoothstep(sin(time*.31),.2,.6):0)));qb.copy(B.head.mq).multiply(rot(.10*chew*(mind?1.7:1)+(b.bark>0?.42*sin(PI*min(1,b.bark/.18)):0)+(b.mouth?.16:0)));face('jaw',qb)
  // Ears turn on their own; the tail flicks, and a white-tail raises its flag when it runs.
  earT-=dt;if(earT<0){earT=.5+rand()*2.4;const i=rand()<.5?0:1;ears[i]=(rand()-.35)*1.1;if(rand()<.35)ears[1-i]=(rand()-.35)*.8}
  ['L','R'].forEach((k,i)=>{const e=B['ear'+k],q=e.eq??=new T.Quaternion(),a=mood.alarm;q.slerp(rot(-.1*a+gal*-.55-listen*-.25,(i?-1:1)*(ears[i]*(1-a*.8)-a*.35),0),1-Math.exp(-10*dt));qb.copy(B.head.mq).multiply(q);face('ear'+k,qb)})
  const flick=max(0,sin(time*9))*smoothstep(sin(time*.53+seed),.72,.9),flag=kind==='deer'?mood.tail*2.3:kind==='fox'?mood.tail*.55+run*.25:kind==='dog'?-mood.sit*.5:0,wag=mood.wag*.62*sin(time*(11+5*mood.wag))+sin(time*2.1)*.10+flick*.5*sin(time*19);face('tail',rot(tip+rear*.55+flag*.75-(trunk?.1:0),wag*(kind==='squirrel'?.35:1)+bend*-1.2));face('tailtip',rot(tip+rear*.4+flag+.10*sin(time*1.7)+(kind==='squirrel'?.35*flick:0),wag*1.6-bend*2))
  // ---- legs ----
  legs.forEach((L,i)=>{const {c:C}=L
   if(trunk&&b.hold){C.copy(L.toe);C.z+=L.hind?height*.62:-height*.02;L.phi=L.fold=0}
   else if(trunk){const w=sin(b.clock*19+(L.hind?0:2.6)+L.s*.5)*b.up;C.set(L.toe.x*1.15,.004+max(0,w)*.006,L.toe.z+w*.018);L.phi=0}
   else if(b.air||ju>0&&ju<1){const k=sin(PI*ju);C.copy(L.toe).sub(vb.set(0,H.rest.y,0));C.y+=.10*k*height;C.z+=(L.hind?-.22:.25)*k*height;tilt(C,tip,C);C.y+=H.rest.y+gy;L.phi=.7*k;L.fold=k;L.last.copy(C);L.soft=1}
   else{const dx=L.x-b.x,dz=L.z-b.z;C.set((dx*c-dz*s)/size,(L.y-body.y-(L.swing?0:K.mass*.7*size))/size,(dx*s+dz*c)/size);if(mood.sit>.01&&L.hind)C.z+=mood.sit*height*.62;if(mood.paw>.01&&!L.hind&&L.s>0){vb.set(L.toe.x*.9,height*.80+.05*sin(time*9)*height,L.toe.z+height*.42);C.lerp(vb,mood.paw);L.phi=lerp(L.phi,.5,mood.paw)}if(mood.roll>.01){vb.set(L.toe.x*1.25,height*(L.hind?.24:.20)+height*.06*sin(time*14+i*2),L.toe.z+height*(L.hind?.30:.18));C.lerp(vb,mood.roll);L.phi=lerp(L.phi,.9,mood.roll)}if(mood.lie>.01&&mood.roll<.5){C.z+=mood.lie*height*(L.hind?.50:.52);C.x+=mood.lie*L.s*height*(L.hind?.10:-.02)};if(b.wade>.05&&L.swing)C.y+=b.wade*.10*height*sin(PI*L.u);if(L.soft>.01){L.soft=damp(L.soft,0,15,dt);C.lerp(L.last,L.soft)}}
   if(mood.rear>.02&&!L.hind){(mind?va.set(L.s*.055,-.19+.02*sin(time*7+L.s),.17):va.set(L.s*.007,-.012+.0015*sin(time*21+L.s),.034)).applyQuaternion(B.head.mq).add(B.head.mp);C.lerp(va,mood.rear);L.phi=lerp(L.phi,.9,mood.rear)}
   solve(L)})
  wind.value.set(.14*sin(time*1.7),0,-.05*min(6,b.speed)+.08*sin(time*2.3+1))
  const y=wrap.position.y+height*size;wrap.visible=seen(b.x,y,b.z,2.6*height*size+.4);if(!wrap.visible)return
  const far=seen.range(b.x,y,b.z)/(size*Math.sqrt(height/.8)),n=shells.length,every=far<11?1:far<20?2:far<38?4:0;if(every!==stand){stand=every;shells.forEach((m,i)=>m.visible=!!every&&(n-1-i)%every===0)}for(const m of shadow)m.visible=!trunk&&far<60
 }
 return {data:b,wrap,shift(d){b.x+=d.x;b.z+=d.z;body.y+=d.y;wrap.position.add(d);for(const L of legs){L.x+=d.x;L.sx+=d.x;L.y+=d.y;L.sy+=d.y;L.z+=d.z;L.sz+=d.z}},ready:loaded,update,legs,get muzzle(){return [headTip.y-P.head.y,headTip.z-P.head.z]},get rig(){return B},place(x,z,a){b.present=true;place(x,z,a)},leave(){b.present=false;wrap.visible=false},settle(area,home,range){b.area=area;b.home=home;b.range=range},blocks(u,v){return b.present&&b.state!=='climb'&&hypot(b.x-u,b.z-v)<berth},startle(x,z){if(b.present&&b.state!=='flee'&&b.state!=='climb'&&hypot(b.x-x,b.z-z)<4.5)go('flee',9)},go,think}
}
