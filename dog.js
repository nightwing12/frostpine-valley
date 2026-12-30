// Scout, a young husky. He lives by the fire in the cabin until he is called; from then on he keeps the child company: trots at heel, ploughs through deep snow in bounds, fetches
// snowballs, sits for a selfie, rides in the child's lap on the tube and barks when there is something to say.
import * as T from 'three'
import {beast} from './wildlife.js'
const {clamp,damp,smoothstep}=T.MathUtils,{sin,cos,hypot,atan2,min,max,abs,PI}=Math,SIZE=.84,HALF=new T.Quaternion(0,1,0,0)
export function puppy(scene,{ground,depth,open,field,spray,sun,seen,trees,mark,say,bed}){
 const rand=Math.random,me={task:'heel',clock:0,side:1,calm:0,spot:null,ball:null,shake:0,area:-1,fetched:0,home:true},hold={position:new T.Vector3(),quaternion:new T.Quaternion()},v=new T.Vector3(),q=new T.Quaternion()
 let child={x:0,z:0,v:0,angle:0},sunk=0,rideWas=false,barkIn=0,barks=0,woof=9,snow=0
 let posing=false;const look=(...a)=>posing||seen(...a);look.range=(...a)=>posing?3:seen.range(...a)
 const floor=(x,z)=>ground(x,z)-sunk
 const it=beast(scene,'dog',{ground:floor,open,mark,spray,sun,field,trees,seen:look,size:SIZE,seed:13,mind}),b=it.data
 const prize=new T.Mesh(new T.IcosahedronGeometry(.036,3),new T.MeshStandardMaterial({color:0xe9f0fa,roughness:.93}));prize.visible=false;const gift=prize.clone();gift.userData.explorer=true;gift.visible=false;scene.add(gift)
 it.ready.then(()=>{const [y,z]=it.muzzle;it.rig.head.add(prize);prize.position.set(0,y-.022,z-.012);it.wrap.traverse(o=>o.name==='collar'&&(o.material.roughness=.5))})
 // The cookie: baked golden, chocolate chips, one bite.
 const cookie=new T.Group();{const g=new T.CylinderGeometry(.032,.034,.011,20),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+.0025*sin(p.getX(i)*190)*cos(p.getZ(i)*170));g.computeVertexNormals();cookie.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0xc98d4a,roughness:.85})));const chip=new T.SphereGeometry(.0052,8,6),dark=new T.MeshStandardMaterial({color:0x3a2114,roughness:.5});for(let i=0;i<8;i++){const c=new T.Mesh(chip,dark),a=i*2.4,q=.008+.017*Math.sqrt(i/8);c.position.set(sin(a)*q,.0065,cos(a)*q);cookie.add(c)}}cookie.visible=false;cookie.userData.explorer=true;scene.add(cookie)
 const bark=(n=1)=>{barks=n;barkIn=0},task=(name,extra={})=>Object.assign(me,{task:name,clock:0,spot:null,stuck:0},extra)
 // A free place near the child: `side` to the right, `ahead` in front.
 const beside=(side,ahead)=>{const s=sin(child.angle),c=cos(child.angle),x=child.x+s*ahead-c*side,z=child.z+c*ahead+s*side;return [x,z]}
 function free(x,z){if(open(x,z,.2))return [x,z];for(let r=.4;r<4;r+=.4)for(let a=0;a<6.28;a+=.7)if(open(x+sin(a)*r,z+cos(a)*r,.2))return [x+sin(a)*r,z+cos(a)*r];return [x,z]}
 let plan=0
 function toward(x,z,speed,stop,api,dt){
  const d=hypot(x-b.x,z-b.z);if(d<stop)return 0;plan-=dt;if(plan<=0){plan=.12;const free=api.steer(atan2(x-b.x,z-b.z),min(3.5,d+.3),child.x,child.z,false);me.stuck=free<.4&&d>1?(me.stuck||0)+1:0}return min(speed,.5+d*2.6)}
 function mind(b,dt,p,api){
  const d=hypot(p.x-b.x,p.z-b.z);b.distance=d;me.clock+=dt;b.sit=b.face=b.lie=false;b.gaze=true;b.close=false;b.pant=b.speed>2.5||me.calm<4&&me.ran>2;me.ran=damp(me.ran||0,b.speed,.25,dt);b.mouth=prize.visible;b.low=0;b.state='idle'
  if(b.hold)return 0
  b.beg=b.paw=false;b.roll=0
  if(me.task==='trick')return perform(dt,p,api,d)
  me.calm=p.v<.25?me.calm+dt:0
  if(me.home){                                       // by the fire: head up when the child comes close
   b.gaze=d<3.2;b.wag=d<1.6?.9:d<3?.4:0;b.pant=false;b.sit=true;b.face=d<1.5;api.face(atan2(p.x-b.x,p.z-b.z));return 0}
  // Left far behind, it catches up out of sight.
  if(d>26||me.stuck>40){const [x,z]=free(p.x+sin(p.yaw)*4.5,p.z+cos(p.yaw)*4.5);it.place(x,z,atan2(p.x-x,p.z-z));me.stuck=0;if(prize.visible&&me.task==='find')task('heel');return 0}
  switch(me.task){
   case 'pose':{const [x,z]=me.spot;b.close=true;b.wag=.8;const left=hypot(x-b.x,z-b.z);if(left>.35&&me.clock<4)return toward(x,z,4,.1,api,dt)||.3;b.sit=b.face=true;api.face(p.yaw);b.gaze={x:p.x+sin(p.yaw)*2,z:p.z+cos(p.yaw)*2};return 0}
   case 'chase':{                                     // after the snowball while it flies, then to where it fell
    b.wag=.5;b.gaze=false;const t=me.ball;if(t&&t.life>0&&t.mesh.parent){me.spot=[t.mesh.position.x,t.mesh.position.z]}const [x,z]=me.spot;if(hypot(x-p.x,z-p.z)>24||me.clock>9){task('heel');return 0}
    if(hypot(x-b.x,z-b.z)<.5&&!(t&&t.mesh.parent)||me.stuck>6){task('find',{spot:[x,z]});return 0}return toward(x,z,8.2,.3,api,dt)||.4}
   case 'find':b.state='graze';b.low=.8;b.wag=1;b.gaze=false;snow-=dt;if(snow<0){snow=.11;const x=b.x+sin(b.angle)*.42,z=b.z+cos(b.angle)*.42;spray.burst(x,ground(x,z)+.03,z,-sin(b.angle)*1.1,1.2,-cos(b.angle)*1.1,5,.6);field.press(x,z,x+sin(b.angle)*.05,z+cos(b.angle)*.05,.07,.06,.035,{edge:.05,rim:.04,pile:.5,cap:.07})}
    if(me.clock>1.15){prize.visible=true;task('bring')}return 0
   case 'bring':b.wag=.7;if(d<1.15||me.clock>14){prize.visible=false;gift.visible=true;gift.position.set(b.x+sin(b.angle)*.34,ground(b.x,b.z)+.05,b.z+cos(b.angle)*.34);me.fetched++;task('ask');bark(2);return 0}{const [x,z]=beside(.3*me.side,.75);return toward(x,z,6.5,.3,api,dt)||(b.face=true,api.face(atan2(p.x-b.x,p.z-b.z)),d>1.15?.8:0)}
   case 'ask':b.sit=b.face=true;b.wag=1;api.face(atan2(p.x-b.x,p.z-b.z));if(me.clock>7||p.v>1.2)task('heel');return 0
   case 'shake':b.shake=1.1-me.clock;b.gaze=false;snow-=dt;if(snow<0&&me.clock<.9){snow=.06;spray.burst(b.x,ground(b.x,b.z)+.32,b.z,(rand()-.5)*3,1.1,(rand()-.5)*3,4,.7)}if(me.clock>1.1){b.shake=0;task('heel')}return 0
   case 'come':b.wag=1;if(d<1.0){task('ask');bark(1);return 0}return toward(p.x,p.z,7.5,.9,api,dt)
   case 'watch':{                                     // someone is out there: sit still and look
    const w=me.wild;b.wag=.15;if(!w||me.clock>9||p.v>2.6||d>3.4){task('heel',{quiet:14});return 0}b.gaze={x:w.x,z:w.z};b.sit=b.face=true;api.face(atan2(w.x-b.x,w.z-b.z));return 0}
   case 'play':{b.wag=.8;const t=me.clock;if(p.v>.6||t>6.5){task('heel');return 0}const a=me.turn+t*1.9*me.side,r=2.6+.7*sin(t*1.3),x=p.x+sin(a)*r,z=p.z+cos(a)*r;return toward(x,z,4.4,.2,api,dt)||2}
   case 'sniff':{b.wag=.25;if(p.v>.7||me.clock>7){task('heel');return 0}if(!me.spot){const a=rand()*6.28,r=1.6+rand()*2.2;me.spot=free(p.x+sin(a)*r,p.z+cos(a)*r)}const s=toward(...me.spot,1.1,.35,api,dt);b.gaze=false;if(!s){b.state='graze';b.low=.7}return s}
  }
  // ---- at heel: beside and a little behind when walking, leading a run ----
  me.quiet=max(0,(me.quiet||0)-dt);b.wag=p.v>.3?.35:.55*smoothstep(sin(me.clock*.7),-.2,.5)
  if(me.wild&&!me.quiet&&p.v<2.4&&d<3){task('watch');if(hypot(me.wild.x-b.x,me.wild.z-b.z)>15&&!p.still)bark(1);return 0}
  const c=cos(b.angle),s=sin(b.angle),right=(b.x-p.x)*-cos(p.angle)+(b.z-p.z)*sin(p.angle);if(abs(right)>.3&&p.v>.3)me.side=Math.sign(right)
  const lead=p.v>2.6?1.5:p.v>.3?.35:0,[x,z]=beside(me.side*(p.v>2.6?1.15:.8),lead),far=hypot(x-b.x,z-b.z);void c;void s
  if(p.v<.25){
   if(d<2.3&&d>.55){if(me.calm>9&&!p.still){me.calm=0;const k=rand();if(k<.4)task('sniff');else if(k<.62&&!p.inside)task('play',{turn:atan2(b.x-p.x,b.z-p.z)});return 0}
    if(me.calm>1.2){b.sit=true}b.face=true;api.face(atan2(p.x-b.x,p.z-b.z)+.5*me.side);return 0}
   return toward(x,z,3.5,.5,api,dt)}
  if(far<.35)return p.v
  b.gaze=false;return toward(x,z,min(8.5,p.v+far*1.3),.1,api,dt)
 }
 // ---- tricks ----
 const LONG={sit:9e9,lie:9e9,roll:2.3,paw:2.8,spin:1.7,beg:3.0,speak:1.5,cookie:3.1}
 function perform(dt,p,api,d){
  const t=me.clock,k=me.trick,face=atan2(p.x-b.x,p.z-b.z);b.wag=.6;b.gaze=true;b.face=true;api.face(face)
  if(k==='cookie'){                                    // comes up close, sits, and is very, very good
   if(d>1.02&&t<.1*1+2.2&&!me.near){me.clock=min(t,.05);const s=toward(p.x,p.z,2.2,.98,api,dt);if(s)return s}me.near=true;b.sit=true;b.wag=1
   if(t>1.35&&!me.ate){me.ate=true;say('crunch',b)}if(me.ate&&t<2.6){b.bark=.09+.09*sin(t*24);if(rand()<dt*14)spray.burst(b.x+sin(b.angle)*.34,ground(b.x,b.z)+.36,b.z+cos(b.angle)*.34,0,.2,0,1,.12)}}
  else if(d>2.1&&t<.05){me.clock=0;const s=toward(p.x,p.z,3,1.7,api,dt);if(s)return s}
  else if(k==='sit')b.sit=true
  else if(k==='lie')b.lie=true
  else if(k==='roll'){b.gaze=false;b.face=false;b.lie=true;b.roll=t>.55?min(.999,(t-.55)/1.35):0}
  else if(k==='paw'){b.sit=true;b.paw=t>.35&&t<2.4}
  else if(k==='spin'){b.gaze=false;const u=min(1,t/1.35);b.angle+=dt*(u<1?2*PI/1.35*sin(PI*u)*PI/2:0);b.face=u>=1;b.wag=1}
  else if(k==='beg'){b.beg=t<2.5;b.sit=!b.beg;b.wag=1}
  else if(k==='speak'){b.sit=true;if(!me.spoke){me.spoke=true;bark(3)}}
  if(t>LONG[k]){me.trick='sit';me.clock=.06}
  return 0}
 function ask(k){if(me.task!=='trick')return;Object.assign(me,{trick:k,clock:0,near:false,ate:false,spoke:false,stuck:0});b.roll=0}
 function train(on){if(on){prize.visible=false;task('trick',{trick:'sit'})}else if(me.task==='trick'){b.beg=b.paw=false;b.roll=0;cookie.visible=false;task('heel')}}
 // The child turns to him, and bends down to hold out the cookie or take his paw.
 const hand={R:{p:new T.Vector3(),f:new T.Vector3(),n:new T.Vector3(),w:0},L:{p:new T.Vector3(),f:new T.Vector3(),n:new T.Vector3(),w:0}}
 function give({x,z}){
  if(me.task!=='trick')return null;const t=me.clock,a=atan2(-(b.x-x),-(b.z-z)),d=hypot(b.x-x,b.z-z)||1,ux=(b.x-x)/d,uz=(b.z-z)/d,k=me.trick,on=k==='cookie'&&me.near?smoothstep(t,.1,.8)*(1-smoothstep(t,1.6,2.2)):k==='paw'?smoothstep(t,.3,.8)*(1-smoothstep(t,2.1,2.6)):0,h=hand.R,y=ground(x,z)
  h.w=on;const reach=k==='paw'?.40:.42,out=k==='paw'?.055:0;h.p.set(b.x-ux*reach+cos(b.angle)*out,y+(k==='paw'?.325+.02*sin(t*9):.47),b.z-uz*reach-sin(b.angle)*out);h.f.set(ux,-.15,uz);h.n.set(0,1,0)
  cookie.visible=k==='cookie'&&me.near&&t>.15&&t<1.38;if(cookie.visible)cookie.position.copy(h.p).add(new T.Vector3(ux*.03,.03,uz*.03))
  const low=on;return {face:a,act:{add:{hips:[20*low,0,0],spine:[20*low,0,0],chest:[14*low,0,0],neck:[-8*low,0,0],head:[-14*low+8,0,0],thighL:[-46*low,0,3*low],thighR:[-46*low,0,-3*low],shinL:[54*low,0,0],shinR:[54*low,0,0],footL:[-26*low,0,0],footR:[-26*low,0,0],pos:[0,-.085*low,-.05*low]},addW:1,hands:on>0?hand:undefined}}}
 // ---- every frame ----
 function update(dt,t,p){
  if(!b.present){rideWas=false;return}
  child=p;const deep=b.hold?0:smoothstep(1-depth(b.x,b.z),0,.22);b.wade=damp(b.wade||0,deep,6,dt);sunk=.17*b.wade*(1-.35*min(1,b.speed/2.5))
  me.wild=null;let near=17;for(const w of p.wild||[]){const d=hypot(w.x-b.x,w.z-b.z);if(d<near&&d>3){near=d;me.wild=w}}
  // The lap on the tube.
  if(p.ride){if(!b.hold){b.hold=hold;prize.visible=gift.visible=false;bark(1)}q.copy(p.ride.quaternion);v.set(0,p.ride.lift,p.ride.ahead).applyQuaternion(q);hold.position.copy(p.ride.position).add(v);hold.quaternion.copy(q).multiply(HALF);b.x=hold.position.x;b.z=hold.position.z;b.angle=p.angle;b.gaze=false;b.wag=.5;b.sit=true;b.pant=true}
  else if(rideWas){b.hold=null;const [x,z]=free(...beside(.75,.2));it.place(x,z,p.angle);task('shake')}
  rideWas=!!p.ride
  if(gift.visible&&hypot(gift.position.x-p.x,gift.position.z-p.z)>9)gift.visible=false
  if(!me.home&&p.throwing&&p.throwing!==me.ball&&!b.hold&&['heel','ask','sniff','play','watch'].includes(me.task)){me.ball=p.throwing;task('chase',{spot:[p.throwing.mesh.position.x,p.throwing.mesh.position.z]});gift.visible=false}
  if(p.selfie&&me.task==='trick')train(false);if(p.selfie&&me.task!=='pose'&&!b.hold&&!me.home){const s=sin(p.yaw),c=cos(p.yaw);prize.visible=false;task('pose',{spot:free(p.x+c*p.shoulder-s*1.15,p.z-s*p.shoulder-c*1.15)});if(hypot(b.x-p.x,b.z-p.z)>2.4)it.place(...me.spot,p.yaw)}else if(!p.selfie&&me.task==='pose')task('heel')
  // It has been wading: shake it off on firm ground.
  if(deep>.6)me.wet=(me.wet||0)+dt;else if(me.wet>1.2&&me.task==='heel'&&p.v<1.5&&!b.hold){me.wet=0;task('shake')}
  it.update(dt,t,p)
  if(b.wade>.25&&b.speed>.5){const d=b.wade,c=cos(b.angle),s=sin(b.angle),x=b.x+s*.12,z=b.z+c*.12;field.press(x-s*.12,z-c*.12,x,z,.12,.11,.12*d,{edge:.08,rim:.07,pile:.38,cap:.08,dirX:s,dirZ:c});if(sin(b.phase*2*PI-1.2)>.6)spray.burst(x+s*.15,ground(x,z)+.04,z+c*.15,s*b.speed*.5,1.1,c*b.speed*.5,3,.8)}
  if(barks>0&&(barkIn-=dt)<0){barks--;barkIn=.34+rand()*.16;b.bark=.18;say('dog',b)}
  if((woof-=dt)<0){woof=14+rand()*22;if(me.task==='play'||me.task==='chase')bark(2)}
 }
 // The collar shares its mesh with the brass tag, so only what was red changes.
 let dyed=null;function collar(color){it.wrap.traverse(o=>{if(o.name!=='collar')return;const a=o.geometry.attributes.color;dyed??=[...Array(a.count).keys()].filter(i=>a.getX(i)>.2&&a.getY(i)<.12);const c=new T.Color(color);for(const i of dyed)a.setXYZ(i,c.r,c.g,c.b);a.needsUpdate=true})}
 return {data:b,me,ask,train,child:give,get trick(){return me.task==='trick'?me.trick:null},collar,beast:it,// Sitting by the fire for the view through the open door; returns what puts him away again.
 portrait(){if(!me.home||b.present)return null;posing=true;it.place(...bed);for(let i=0;i<24;i++)it.update(.05,i*50,{x:bed[0],z:bed[1]+2.6,v:0,yaw:0,angle:0});posing=false;it.wrap.visible=true;return ()=>it.leave()},
 shift(d){it.shift(d);if(me.spot)me.spot=[me.spot[0]+d.x,me.spot[1]+d.z];gift.position.add(d)},wrap:it.wrap,ready:it.ready,update,call(){if(b.hold||!b.present)return;if(me.home){me.home=false;task('come');bark(1);return}if(hypot(b.x-child.x,b.z-child.z)>1.3||me.task!=='heel')task('come');else{task('ask');bark(1)}},stay(){me.home=true;prize.visible=gift.visible=false;it.place(...bed);task('heel')},enter(x,z,yaw,inside){b.hold=null;rideWas=false;prize.visible=gift.visible=false;child={...child,x,z};if(me.home){if(inside){it.place(...bed);task('heel')}else it.leave();return}const [u,w]=free(x+cos(yaw)*.9+sin(yaw)*.2,z-sin(yaw)*.9+cos(yaw)*.2);it.place(u,w,yaw+PI);task('heel')},
  subject(){return b.present&&it.wrap.visible&&!b.hold?{name:'Scout',key:'dog',x:b.x,z:b.z,y:it.wrap.position.y+.52*SIZE,size:.55}:null}}
}
