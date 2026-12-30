// The yeti: enormous, shy and very huggable. He lives in a cave off the forest trail; his tracks lead there. A hug makes
// a friend, and friends pull faces for pictures and go for walks.
import * as T from 'three'
import {model as unpack} from './unpack.js'
import {measured} from './models.js'
import {coat,groundShadow,SHADOW} from './fur.js'
import {LAIR,TRACK} from './woods.js'
import {GLOBAL} from './look.js'
import {cavern,setDen,rockAt,inDen,spot,local,F,R} from './lair.js'
import {route,freeSpot,clearLine} from './nav.js'
import bytes from './assets/yeti.glb.gz'
const {clamp,damp,lerp,smoothstep}=T.MathUtils,{sin,cos,hypot,atan2,PI,min,max,abs,random,floor,exp,sqrt,pow}=Math,D=PI/180,TAU=2*PI,wrapAngle=a=>atan2(sin(a),cos(a)),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),bell=(t,a,b,c,d)=>smoothstep(t,a,b)*(1-smoothstep(t,c,d)),step5=u=>u*u*u*(u*(6*u-15)+10)
export const REACH=.68,BODY=.60                                           // how close a hug is; how much room he needs
export {rockAt}

// ---- how he holds himself ----
// Each pose is a little performance: t is the time since it began. Angles are degrees, x bends forward, y turns to his
// left, z leans to his right; "hands" are places for his wrists in his own frame, with the way fingers and palms point.
const UP=[0,1,0],swing=(t,f,a=1)=>a*sin(t*f*TAU),idleArms={upperarmL:[3,0,11],upperarmR:[3,0,-11],forearmL:[-16,0,-5],forearmR:[-16,0,5],handL:[-6,0,-4],handR:[-6,0,4]}
const POSE={
 idle:()=>idleArms,
 scratch:t=>({...idleArms,chest:[4,-5,2],head:[12,-8,5],hands:{R:[[-.13,1.02+.055*swing(t,2.6)*bell(t,.5,.8,2.4,2.8),.53],[.55,-.45,.2],[0,0,-1]]},face:{grin:.25},lids:26}),
 ear:t=>({...idleArms,chest:[0,6,-5],neck:[0,0,-5],head:[2,8,-13],hands:{L:[[.35,1.80+.03*swing(t,3.4)*bell(t,.5,.8,2.2,2.6),-.02],[-.35,.9,.1],[-1,0,0]]},lids:34,face:{grin:.2}}),
 yawn:t=>{const k=bell(t,.2,1.1,1.9,2.7);return {spine:[-7*k],chest:[-12*k],neck:[-5*k],head:[-13*k,0,4*k],upperarmL:[-14*k,0,11+88*k],upperarmR:[-14*k,0,-11-88*k],forearmL:[-16-70*k,0,30*k],forearmR:[-16-70*k,0,-30*k],face:{open:k},lids:88*k,brows:8*k}},
 sit:t=>({sit:1,spine:[10],chest:[7+1.5*swing(t,.22)],neck:[4],head:[3],hands:{L:[[.20,.98,.50],[-.6,-.55,.3],[0,0,-1]],R:[[-.20,.96,.51],[.6,-.55,.3],[0,0,-1]]},face:{round:.25}}),
 // Hands over his eyes. Now and then one moves aside, he looks, and it snaps back.
 peek:t=>{const c=t%5.2,k=bell(c,2.3,2.7,3.7,3.86),s=1.0-.02;return {sit:1,spine:[17-5*k],chest:[13],neck:[6-4*k,6*k],head:[7-6*k,9*k,-4*k],hands:{L:[[.100+.12*k,.985-.06*k,.55],[-.10+.35*k,1,-.10],[0,.05,-1]],R:[[-.100,.975*s,.56],[.10,1,-.10],[0,.05,-1]]},face:{round:.30*k},brows:9*k}},
 // Twisting on the spot, fingers together, looking at the floor and back up.
 shy:t=>{const w=sin(t*1.15),up=smoothstep(sin(t*.62+.6),-.1,.5);return {sway:.05*w,hips:[0,7*w,0],spine:[6,5*w,-2*w],chest:[8,5*w,0],neck:[7],head:[20-15*up,6*w-6*(1-up),9+3*w],hands:{L:[[.050+.012*sin(t*5),1.17,.50],[-.45,.65,.25],[-.3,0,-1]],R:[[-.055-.012*sin(t*5+.8),1.13,.51],[.45,.65,.25],[.3,0,-1]]},face:{grin:.30*up},brows:12,lids:20*(1-up),gaze:up>.5?null:[-.5,-.8]}},
 wave:t=>{const k=smoothstep(t,.1,.55),w=swing(t,1.55);return {sway:-.03*k+.012*w,hips:[0,0,2*k],chest:[-2,-6*k,-5*k+2*w],neck:[0,0,-3*k],head:[-3,5*k,-8*k-2*w],upperarmR:[-12*k,0,-11-112*k],forearmR:[-16*(1-k),0,-(34+20*w)*k],handR:[0,0,-16*k*sin(t*1.55*TAU-.9)],upperarmL:[6,0,13],forearmL:[-20,0,-5],face:{grin:.9*k},brows:10}},
 // Arms out: come here, you.
 invite:t=>{const k=smoothstep(t,0,.6);return {drop:.05*k,spine:[7*k],chest:[4*k],neck:[4*k],head:[10*k,0,7*k],upperarmL:[-44*k,16*k,11+34*k],upperarmR:[-44*k,-16*k,-11-34*k],forearmL:[-22,0,-8],forearmR:[-22,0,8],handL:[8,40*k,0],handR:[8,-40*k,0],face:{grin:.9,open:.12},brows:11}},
 // A strongman, admiring each arm in turn.
 flex:t=>{const s=sin(t*1.25)>0?1:-1,k=smoothstep(t,.1,.55),p=.5+.5*sin(t*7.5);return {sway:.03*s,spine:[-4*k,0,3*s*k],chest:[-7*k,7*s*k,0],neck:[0,9*s*k,0],head:[2,26*s*k,-6*s*k],upperarmL:[0,0,11+(76+(s>0?5*p:0))*k],forearmL:[0,0,(98+(s>0?16*p:0))*k],upperarmR:[0,0,-11-(76+(s<0?5*p:0))*k],forearmR:[0,0,-(98+(s<0?16*p:0))*k],handL:[0,0,30*k],handR:[0,0,-30*k],fist:k,face:{grin:1},brows:14*p}},
 // Moose antlers, with a waggle and the tongue out.
 antlers:t=>{const w=swing(t,1.35);return {sway:.03*w,drop:.05,spine:[7],chest:[5,4*w,0],neck:[4,6*w,0],head:[8,9*w,-9*w],hands:{L:[[.30+.02*w,1.86,.05],[.38,.92,.05],[0,0,1]],R:[[-.30+.02*w,1.86,.05],[-.38,.92,.05],[0,0,1]]},splay:1,face:{open:.75},brows:10}},
 heart:t=>{const w=swing(t,.62);return {sway:.045*w,hips:[0,0,-2*w],spine:[-4,0,3*w],chest:[-4],neck:[-2],head:[-8,0,-7*w],hands:{L:[[.215,2.27+.015*w,.14],[-.86,-.42,0],[0,0,-1]],R:[[-.215,2.27+.015*w,.14],[.86,-.42,0],[0,0,-1]]},face:{grin:1},lids:16,brows:9}},
 // Star jumps: down, up, and the whole of him shakes when he lands.
 star:t=>{const c=t%1.55,dn=bell(c,0,.26,.30,.42),air=clamp((c-.36)/.56,0,1),k=c>.36&&c<.92?sin(PI*air):0,out=smoothstep(c,.34,.52)*(1-smoothstep(c,.80,1.02)),land=bell(c,.90,.98,1.06,1.42);return {hop:.30*4*air*(1-air)*(c>.36&&c<.92?1:0),legsOut:out*.85,drop:.15*dn+.13*land,spine:[15*dn+9*land-5*k],chest:[9*dn+6*land-7*k],neck:[-8*dn],head:[-9*dn-7*k+5*land],upperarmL:[22*dn,0,14+122*out],upperarmR:[22*dn,0,-14-122*out],forearmL:[-26*dn-8,0,6*out],forearmR:[-26*dn-8,0,-6*out],face:{open:.25+.75*out},brows:13*out,stiff:1.7}},
 // Up on one toe for a pirouette, arms in a ring, terribly serious.
 ballet:t=>{const c=t%6,turn=bell(c,1.0,1.5,3.6,4.1);return {spin:turn*2.35,passe:bell(c,.5,1.0,4.3,4.9),spine:[-3,0,-2],chest:[-4],neck:[-3],head:[-7,-20*(1-turn),5],hands:{L:[[.20,2.22,.16],[-.85,.5,0],[0,-.6,-.4]],R:[[-.20,2.22,.16],[.85,.5,0],[0,-.6,-.4]]},face:{round:.22},lids:58,brows:15}},
 silly:t=>{const w=swing(t,.85);return {sway:.05*w,spine:[5,0,6*w],chest:[2,0,5*w],neck:[0,0,8*w],head:[3,0,17*w],upperarmL:[-14,0,30+10*w],forearmL:[-74,0,0],handL:[0,0,34*swing(t,2.4)],upperarmR:[-14,0,-30+10*w],forearmR:[-74,0,0],handR:[0,0,34*swing(t,2.4)],splay:1,face:{open:.62},wink:1,brows:6}},
 hug:(t,h)=>{const u=h.time,on=bell(u,.15,.95,4.5,5.2),up=h.up,w=sin(u*2.2)*bell(u,1.2,1.9,4.1,4.7);return {sway:.045*w,drop:(.14-.10*up)*on,hips:[0,0,-2.5*w],spine:[(17-7*up)*on+3,0,3*w],chest:[(15-4*up)*on+2,0,2*w],neck:[7*on],head:[14*on,17*on,(12+4*w)*on],face:{grin:.85},lids:94*on,brows:7}},
 touched:t=>({sway:.03*sin(t*1.3),spine:[-2],chest:[-3,0,3],neck:[2],head:[6,0,-13],hands:{R:[[.02,1.30,.44],[.75,.35,0],[0,0,-1]]},upperarmL:[4,0,12],forearmL:[-18],face:{grin:1},lids:46,brows:14}),
 pals:t=>({crouch:.40,spine:[9],chest:[8],neck:[2],head:[1+1.5*swing(t,.4),0,7],upperarmL:[4,0,14],forearmL:[-20],upperarmR:[4,0,-14],forearmR:[-20],face:{grin:1},brows:8})}
const FUN=['flex','antlers','ballet','star','heart','silly'],SMALL=['antlers','heart','silly'],WITH={Selfie:'ears',Wave:'wave',Hooray:'cheer','Heart hands':'heart','Hands on hips':'flex'}
POSE.ears=t=>({...POSE.pals(t),head:[2,0,9+3*swing(t,.5)],face:{grin:1},brows:14*(.5+.5*sin(t*5)),ears:1})
POSE.cheer=t=>{const w=swing(t,1.7);return {chest:[-6],neck:[-2],head:[-6,0,5*w],upperarmL:[0,0,142+7*w],upperarmR:[0,0,-142+7*w],forearmL:[-4,0,8],forearmR:[-4,0,-8],face:{open:1},brows:14}}

export function yeti(scene,{height,noise,field,spray,sun,seen,toast,sound,tracks}){
 const home=cavern(scene,{height,noise}),wrap=new T.Group(),model=new T.Group();setDen(home);wrap.add(model);wrap.userData.explorer=true;wrap.visible=false;scene.add(wrap)
 const b={x:0,z:0,angle:LAIR.a,y:0,speed:0,turn:0,state:'home',present:false,friend:false,met:false},B={},rest={},shells=[],shadow=[];let ready=false,mouth=null,teeth=null,area=-1,clock=0,hug=null,hopY=0
 try{b.friend=localStorage.getItem('frostpine-yeti')==='friend'}catch{}
 const wind={value:V()},K=LITE?7:18
 // Every joint is a weight on a spring, so nothing starts or stops dead, and small parts arrive after big ones.
 const J={},HZ={hips:1.5,spine:1.7,chest:1.85,neck:2.2,head:2.35,upperarmL:1.9,upperarmR:1.9,forearmL:2.3,forearmR:2.3,handL:2.9,handR:2.9,fingAL:3.2,fingAR:3.2,fingBL:3.2,fingBR:3.2,thumbL:3.2,thumbR:3.2},spring=(s,to,hz,z,dt)=>{const w=hz*TAU;for(let n=max(1,Math.ceil(dt/.012)),h=dt/n,i=0;i<n;i++){s.v+=(w*w*(to-s.x)-2*z*w*s.v)*h;s.x+=s.v*h}return s.x},S=(x=0)=>({x,v:0})
 const loaded=unpack(bytes).then(g=>{
  model.add(g.scene);g.scene.updateMatrixWorld(true);const furs=[]
  g.scene.traverse(o=>{if(o.isBone){B[o.name]=o;J[o.name]=[S(),S(),S()];o.userData.at=o.position.clone()}if(o.isMesh){o.frustumCulled=false;o.receiveShadow=true;if(o.name==='fur')furs.push(o);else{o.material.transparent=false;o.material.depthWrite=true;o.material.side=T.DoubleSide;o.material.envMapIntensity=o.name==='eyes'?1.5:.8;if(o.name==='mouth')mouth=o;if(o.name==='teeth')teeth=o}}})
  for(const n in B){const v=V();for(let p=B[n];p?.isBone;p=p.parent)v.add(p.position);rest[n]=v}
  for(const o of furs){const look={wind,length:.105,strands:LITE?170:230,sleek:.45};o.material=coat(0,look);for(let i=1;i<=K;i++){const m=new T.SkinnedMesh(o.geometry,coat(i/K,look));m.bind(o.skeleton,o.bindMatrix);m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=i;o.parent.add(m);shells.push(m)}
   const m=new T.SkinnedMesh(o.geometry,groundShadow(field,sun,.05));m.bind(o.skeleton,o.bindMatrix);m.frustumCulled=false;m.renderOrder=-1;m.layers.set(SHADOW);o.parent.add(m);shadow.push(m)}
  measured(g.scene);ready=true
 }).catch(e=>console.warn('yeti',e))
 // ---- places ----
 const world=(x,y,z,o)=>{const c=cos(b.angle),s=sin(b.angle);return o.set(b.x+x*c+z*s,b.y+y,b.z-x*s+z*c)},FOOT=.195,LAND=(x,z)=>height(x,z)+(area===3&&inDen(x,z)?.03:-.035)
 const feet=[1,-1].map(m=>({m,k:m>0?'L':'R',p:V(),from:V(),to:V(),yaw:0,yaw0:0,yaw1:0,swing:false,u:1,pitch:0,lift:0,down:true}))
 function place(x,z,a){Object.assign(b,{x,z,angle:a,speed:0,turn:0});b.y=LAND(x,z);path=null;gait.on=false;gait.move=0;for(const f of feet){world(FOOT*f.m,0,0,f.p);f.p.y=LAND(f.p.x,f.p.z);f.yaw=a;f.swing=false;f.u=1;f.pitch=0}hipY.x=hipY.v=0}
 const gait={phase:0,on:false,move:0},hipY=S(),swayX=S(),leanX=S(),belly=[S(),S()],scarf=[S(),S(),S()],acc=V(),last=V()
 let roam=null,target=null,wait=0,mood='idle',path=null,replan=0,staged=null,heard=false,heard2=false,called=false,spotted=false,saidHi=false,goodbye=false,walked=0,funAt=0,fun=0,little=0,stuckFor=0
 function enter(a,from=null,open=null){
  area=a;home.group.visible=a===3;hug=null;goodbye=saidHi=false;staged=target=roam=null;b.present=a===3;wrap.visible=false
  if(a===3&&!laid){laid=true;for(const p of prints)tracks.add('yeti',p.x,p.z,p.a,{s:p.s,deep:.105,stay:true})}
  // Since the hug he is not afraid of the world any more, and may turn up anywhere outdoors.
  if(b.friend&&a!==4&&from&&(a===3?random()<.8:random()<.65)){const at=somewhere(from,open,16,42);if(at){roam=at;b.present=true;place(...at,random()*TAU);b.state='out';setPose('idle');wait=1+random()*3;return}}
  if(b.present){place(...spot(0,-2.05),LAIR.a);b.state='home';setPose('peek');sitting.x=1;sitting.v=0}}
 function somewhere([x,z],open,lo,hi){for(let i=0;i<260;i++){const a=random()*TAU,d=lo+random()*(hi-lo),u=x+sin(a)*d,v=z+cos(a)*d;if(open(u,v,1.0)&&hypot(u-x,v-z)>=lo&&!(area===3&&hypot(u-LAIR.x,v-LAIR.z)<9))return [u,v]}return null}
 // The tracks that lead to him.
 const prints=[];let laid=false;{let n=0,gone=0;for(let i=1;i<TRACK.length;i++){const [x,z]=TRACK[i],[u,v]=TRACK[i-1];gone+=hypot(x-u,z-v);if(gone<.70)continue;gone=0;const a=atan2(x-u,z-v)+.10*sin(i),s=n++%2?1:-1;prints.push({x:x+cos(a)*.18*s,z:z-sin(a)*.18*s,a,s})}}
 // ---- what is in his way ----
 const solid=(p,near=true)=>(x,z,r)=>p.bulk(x,z,r)||rockAt(x,z,.25,r,2.25)||near&&hypot(x-p.x,z-p.z)<.92+r*.1
 function pick(p,list,r=BODY){const s=solid(p);for(const [x,z] of list)if(!s(x,z,r)&&p.sight?.(x,z)!==false)return [x,z];for(const g of list){const f=freeSpot(...g,r,s,1.6);if(f)return f}return null}
 // His place beside the child: ahead and to one side as the camera sees it, so he never fills the picture.
 function beside(p){const s=sin(p.yaw),c=cos(p.yaw),m=(b.x-p.x)*c-(b.z-p.z)*s<0?-1:1,at=(q,f)=>[p.x-s*f+c*q,p.z-c*f-s*q];return pick(p,[at(1.45*m,1.35),at(-1.45*m,1.35),at(1.7*m,.3),at(-1.7*m,.3),at(0,2.2),at(1.5*m,-1.1)])}
 // Where the whole of him fits into the viewfinder.
 function stage(p){if(staged&&hypot(staged.x-p.x,staged.z-p.z)<.6)return staged.at;const dir=p.yaw+PI,s=solid(p),list=[];for(const d of [4.2,3.6,5,3,2.5])for(const o of [0,.3,-.3,.6,-.6,1,-1]){const x=p.x+sin(dir+o)*d,z=p.z+cos(dir+o)*d;if(!s(x,z,1.15)&&clearLine(p.x+sin(dir+o)*1.1,p.z+cos(dir+o)*1.1,x,z,.4,s))list.push([x,z])}const at=list[0]||null;staged={x:p.x,z:p.z,at};return at}
 // Behind the child's shoulder for a selfie, on whichever side there is room.
 let chosen=null;function shoulder(p){if(chosen&&chosen.key===floor(p.yaw*3)+':'+floor(p.x*2)+':'+floor(p.z*2))return chosen.at;const s=sin(p.yaw),c=cos(p.yaw),free=(x,z,r)=>p.bulk(x,z,r)||rockAt(x,z,.25,r,1.95),at=(q,f)=>[p.x-s*f-c*q,p.z-c*f+s*q];let best=null;for(const [q,f] of [[p.beside,1.02],[-p.beside,1.02],[p.beside*1.25,.9],[-p.beside*1.25,.9],[p.beside*.7,1.35],[-p.beside*.7,1.35],[p.beside,1.7]]){const g=at(q,f);if(!free(...g,.50)){best=g;best.side=q>0?1:-1;break}}chosen={key:floor(p.yaw*3)+':'+floor(p.x*2)+':'+floor(p.z*2),at:best};return best}
 // ---- what he feels like doing ----
 function think(dt,p){
  const d=hypot(p.x-b.x,p.z-b.z),[u,v]=local(p.x,p.z),inside=area===3&&v<6.2&&abs(u)<4.4&&v>-4.4,near=roam?hypot(p.x-roam[0],p.z-roam[1])*.45:hypot(u,v),facing=atan2(p.x-b.x,p.z-b.z),bed=spot(0,-2.05);let goal=null,face=facing,pace=1.15,want='idle';clock+=dt
  if(b.state==='touched'){if(clock<2.6)return {goal:null,face,pace,want:'touched'};b.state='near'}
  if(p.selfie&&b.friend&&near<17){const at=shoulder(p);if(at){goal=at;face=p.yaw;pace=1.9;const off=hypot(at[0]-b.x,at[1]-b.z);want=off<.32?'with':'idle';return {goal,face,pace,want,through:true}}return {goal:null,face:p.yaw,pace,want:'wave'}}
  if(!b.friend){
   if(near<11&&!heard2){heard2=true;sound.call('yeti',near,0);toast('Somebody is home… and it sounds rather shy',5)}
   if(!inside||d>4.3&&!b.met){want='peek';goal=bed;if(d>7||!inside)face=LAIR.a}
   else{if(!b.met){b.met=true;clock=0;sound.call('yeti',1,0,true);toast('A yeti! He looks much too shy to be scary. Maybe he needs a hug?',7)}want=clock%9>3.4&&clock%9<5.9?'wave':'shy';goal=spot(0,-1.15)}
   return {goal,face,pace:.8,want}}
  if(roam&&d>(b.state==='out'?8:15)){                    // out for a stroll, seeing the sights
   b.state='out'
   if(!saidHi&&d<16&&d>8){want='wave';if(!called){called=true;sound.call('yeti',d,0)}}
   else if(target&&hypot(target[0]-b.x,target[1]-b.z)>.45&&(walked+=dt)<18){goal=target;pace=.95}
   else if((wait-=dt)<0){target=somewhere(roam,p.room,0,11);walked=0;wait=4+random()*5;mood=['scratch','idle','yawn','ear','ballet','star','idle'][floor(random()*7)]}
   else{want=wait>1.2?mood:'idle';face=b.angle}
   return {goal,face,pace,want}}
  if(!roam&&near>17){if(!goodbye){goodbye=true;b.state='bye';clock=0}if(b.state==='bye'&&clock<4)want='wave';else{goal=bed;face=LAIR.a;want=near>26?'sit':'idle';b.state='home'}return {goal,face,pace,want}}
  goodbye=false;if(b.state==='out')b.state='near'
  if(!saidHi&&d<6){saidHi=true;b.state='hi';clock=0;if(roam&&!spotted){spotted=true;toast('The yeti is out for a walk! Your hug made him brave',6)}sound.call('yeti',d,0,true)}
  if(p.camera&&d<12){const at=stage(p);const wide=!solid(p,false)(b.x,b.z,1.15);if(at&&hypot(at[0]-b.x,at[1]-b.z)>.7&&!settled){goal=at;pace=1.8}else settled=true;const list=wide?FUN:SMALL;want=list[fun%list.length];if(!goal&&(funAt+=dt)>(want==='ballet'?6:4.6)){funAt=0;fun++;if(random()<.5)sound.call('yeti',d,0,true)}}
  else{settled=false
   if(b.state==='hi'&&clock<3.4)want='wave'
   else if(d>3.1||d<1.0||(p.x-b.x)*sin(p.yaw)+(p.z-b.z)*cos(p.yaw)<-.35||path){goal=beside(p);pace=d>5?1.75:1.25}
   else{b.state='near';const c=clock%19;want=c>15?['scratch','ear','yawn','heart'][floor(clock/19)%4]:'idle'}}
  if(!roam&&goal){const [gu,gv]=local(...goal);if(hypot(gu,gv)>21)goal=null}
  return {goal,face,pace,want}
 }
 let settled=false
 // ---- getting there ----
 function travel(dt,p,plan){
  let {goal,face,pace,want}=plan,v=0;const s=solid(p,!plan.through),here=[b.x,b.z],off=goal?hypot(goal[0]-b.x,goal[1]-b.z):0
  if(want==='with'&&off<.32){const k=1-exp(-3*dt),x=b.x+(goal[0]-b.x)*k,z=b.z+(goal[1]-b.z)*k;b.x=x;b.z=z;path=null}
  else if(goal&&off>(path?.12:.38)){
   if((replan-=dt)<0||!path||hypot(path.goal[0]-goal[0],path.goal[1]-goal[1])>.6){replan=.9;const go=q=>route(b.x,b.z,...goal,q,(x,z,q)=>s(x,z,q)||plan.through&&hypot(x-p.x,z-p.z)<.95&&hypot(x-goal[0],z-goal[1])>.5,(x,z)=>s(x,z,1.25)?1.9:1);let r=go(BODY+.15);if(!r||hypot(r[r.length-1][0]-goal[0],r[r.length-1][1]-goal[1])>.2)r=go(BODY);path=r?Object.assign(r,{goal:[...goal]}):null}
   if(path){while(path.length>1&&hypot(path[0][0]-b.x,path[0][1]-b.z)<.45)path.shift();const [x,z]=path[0],l=hypot(x-b.x,z-b.z);let left=l;for(let i=1;i<path.length;i++)left+=hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);v=min(pace,sqrt(2*.9*max(0,left-.05)));if(l>.12)face=atan2(x-b.x,z-b.z);if(left<.14){path=null;v=0}}
  }else path=null
  // The dog has right of way.
  if(p.dog&&v){const dx=p.dog.x-b.x,dz=p.dog.z-b.z,d=hypot(dx,dz);if(d<1.25&&(dx*sin(b.angle)+dz*cos(b.angle))>.2)v*=smoothstep(d,.75,1.25)}
  const err=wrapAngle(face-b.angle),sharp=v>0?2.3:1.7;b.turn=damp(b.turn,abs(err)<.02?0:clamp(err*2.6,-sharp,sharp),6,dt);if(v===0&&abs(err)<.30&&abs(b.turn)<.4&&!gait.on)b.turn*=.5;b.angle=wrapAngle(b.angle+b.turn*dt)
  v*=pow(max(0,cos(min(1.5,abs(err)))),1.5);const was=b.speed;b.speed+=clamp(v-b.speed,-2.2*dt,1.25*dt);if(b.speed<.02&&!v)b.speed=0
  if(b.speed>0){const dx=sin(b.angle)*b.speed*dt,dz=cos(b.angle)*b.speed*dt,free=(x,z)=>!s(x,z,BODY-.06)||s(b.x,b.z,BODY-.06)&&!s(x,z,BODY-.25);if(free(b.x+dx,b.z+dz)){b.x+=dx;b.z+=dz;stuckFor=0}else if(free(b.x+dx,b.z)){b.x+=dx;b.speed*=.96}else if(free(b.x,b.z+dz)){b.z+=dz;b.speed*=.96}else{b.speed*=.8;replan=min(replan,.1);if((stuckFor+=dt)>1.2){path=target=null;stuckFor=0}}}
  leanTo=(b.speed-was)/max(dt,.001);void here;return want}
 let leanTo=0
 // ---- the hug ----
 const TIME=5.4
 const canHug=(x,z)=>b.present&&!hug&&!['peek','with'].includes(poseName)&&b.speed<.3&&hypot(x-b.x,z-b.z)<3.3&&(b.met||b.friend)&&(area!==3||clearLine(b.x,b.z,x,z,.15,(u,v,r)=>rockAt(u,v,.4,r,1.2)))
 function start(x,z){if(!canHug(x,z))return false;hug={time:0,walk:3,up:0,from:[x,z],a:atan2(x-b.x,z-b.z),first:!b.friend};path=null;toast('🤍 Awww…',2.4);sound.call('yeti',1,0);return true}
 function hugging(dt,p){
  const h=hug;if(h.walk>0){h.walk-=dt;h.from=[p.x,p.z];h.a=atan2(p.x-b.x,p.z-b.z);if(hypot(p.x-b.x,p.z-b.z)<REACH+.30)h.walk=0}else h.time+=dt
  h.up=smoothstep(h.time,1.5,2.3)*(1-smoothstep(h.time,TIME-1.6,TIME-.9));const err=wrapAngle(h.a-b.angle);b.turn=damp(b.turn,clamp(err*3,-2.4,2.4),6,dt);b.angle=wrapAngle(b.angle+b.turn*dt);b.speed=damp(b.speed,0,8,dt);leanTo=0
  if(h.time>1.1&&h.time<4.4&&(h.heart=(h.heart||0)-dt)<0){h.heart=.32;puff(p.x+(random()-.5)*.5,b.y+1.5+random()*.3,p.z+(random()-.5)*.5)}
  if(h.time>TIME){hug=null;b.state='touched';clock=0;setPose('touched');if(h.first){b.friend=true;saidHi=true;try{localStorage.setItem('frostpine-yeti','friend')}catch{}toast('🎉 You made a friend! He feels brave enough to go outside now. Take a selfie together, or point the camera at him',9);sound.chime()}else toast(['Best hug ever!','So fluffy!','He never wants to let go'][floor(random()*3)],3);sound.call('yeti',1,0,true)}
 }
 // What the child does meanwhile: steps in, wraps both arms round as much yeti as possible, and is lifted off the snow.
 const mine={L:{p:V(),f:V(),n:V(),w:0},R:{p:V(),f:V(),n:V(),w:0}}
 function child(){
  if(!hug)return null;if(hug.walk>0){const [x,z]=hug.from,d=hypot(b.x-x,b.z-z)||1,v=min(1.5,.4+d);return {lock:true,vx:(b.x-x)/d*v,vz:(b.z-z)/d*v,slow:1}}
  const t=hug.time,k=smoothstep(t,0,.8),w=smoothstep(t,.45,1.15)*(1-smoothstep(t,TIME-.85,TIME-.2)),up=hug.up,x=b.x+sin(hug.a)*REACH,z=b.z+cos(hug.a)*REACH,s=sin(hug.a),c=cos(hug.a),lift=.20*up,sw=sin(t*2.2)*bell(t,1.2,1.9,4.1,4.7)
  for(const [n,m] of [['L',-1],['R',1]]){const h=mine[n];h.w=w;h.p.set(b.x+c*(.34*m+.045*sw)+s*.24,b.y+.98+lift+.03*m,b.z-s*(.34*m+.045*sw)+c*.24);h.f.set(-s*.8-c*.35*m,.12,-c*.8+s*.35*m);h.n.set(-c*m*.9-s*.2,0,s*m*.9-c*.2)}
  return {lock:true,vx:0,vz:0,slow:1,to:[lerp(hug.from[0],x,k)+c*.045*sw,lerp(hug.from[1],z,k)-s*.045*sw],face:hug.a,lift:lift+.012*sin(t*5)*up,act:{add:{spine:[6*w,0,3*sw],chest:[5*w,0,0],neck:[0,26*w,0],head:[-14*w,34*w,8*w],thighL:[7*up+4*sin(t*3)*up,0,3*up],thighR:[-5*up-4*sin(t*3)*up,0,-3*up],shinL:[16*up,0,0],shinR:[26*up,0,0]},addW:1,hands:mine},view:{yaw:hug.a+PI+side(hug)*1.18,pitch:-.05,distance:2.5,forward:.35}}
 }
 // The camera takes the side with more room.
 function side(h){if(h.side)return h.side;const room=m=>{const a=h.a+PI+m*1.18;let d=0;for(;d<2.6;d+=.2)if(rockAt(b.x+sin(a)*d,b.z+cos(a)*d,1.0,.3,1.6))break;return d};return h.side=area===3&&room(-1)>room(1)?-1:1}
 const heartMap=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#ff5f7f';g.beginPath();g.moveTo(32,56);g.bezierCurveTo(-8,28,8,2,32,20);g.bezierCurveTo(56,2,72,28,32,56);g.fill();g.fillStyle='#ffffff80';g.beginPath();g.ellipse(20,20,6,4,-.7,0,7);g.fill();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})(),hearts=Array.from({length:12},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:heartMap,transparent:true,depthWrite:false,fog:false}));s.visible=false;s.userData.explorer=true;scene.add(s);return s});let nextHeart=0
 function puff(x,y,z){const s=hearts[nextHeart++%12];s.position.set(x,y,z);s.userData.age=0;s.userData.w=random()*6;s.visible=true}
 // ---- every frame ----
 let poseName='peek',poseAge=0,mate='';const setPose=n=>{if(n!==poseName){poseName=n;poseAge=0}}
 function update(dt,t,p){
  if(!ready||!b.present)return;dt=min(dt,.06);if(dt<=0)return
  if(area===3){home.sway(t);GLOBAL.uDen.value.set(F[0],F[1],1);GLOBAL.uLampB.value.set(LAIR.x+R[0]*.5+F[0]*.2,home.y0+2.9,LAIR.z+R[1]*.5+F[1]*.2,10.5+.5*sin(t*.004)+.3*sin(t*.011));if(!heard)for(const q of prints)if(abs(q.x-p.x)+abs(q.z-p.z)<2.2){heard=true;toast('👣 What enormous footprints! Who could have made them?',6);break}}
  const far=hypot(p.x-b.x,p.z-b.z);if(far>70&&!roam&&!goodbye){wrap.visible=false;return}
  if(hug)hugging(dt,p);else{const want=travel(dt,p,think(dt,p));setPose(b.speed>.22||path&&want!=='with'?'idle':want)}if(hug)setPose(hug.walk>0?'invite':'hug')
  poseAge+=dt;b.y=damp(b.y,LAND(b.x,b.z),9,dt);move(dt,p,far);pose(dt,t,p,far)
 }
 // ---- the walk: planted feet, a pelvis that vaults over them ----
 function move(dt,p,far){
  const v=b.speed,want=world(0,0,0,V()),off=f=>{world(FOOT*f.m,0,.0,tmp);return hypot(tmp.x-f.p.x,tmp.z-f.p.z)},twist=f=>abs(wrapAngle(b.angle-f.yaw)),still=sitting.x<.05&&hopY<.01&&passe.x<.05
  const need=still&&(v>.05||feet.some(f=>off(f)>.15||twist(f)>.42)||abs(b.turn)>.5),swinging=feet.some(f=>f.swing),stride=.74+.56*v,rate=v>.05?max(v/stride,.62):.80,duty=lerp(.68,.57,clamp((v-.5)/1.4,0,1));void want
  if((need||swinging)&&still){
   if(!gait.on){gait.on=true;const lead=off(feet[0])+twist(feet[0])*.3>off(feet[1])+twist(feet[1])*.3?0:1;gait.phase=duty+(lead?.5:0)-.001}
   gait.phase=(gait.phase+rate*dt)%1}else gait.on=false
  gait.move=damp(gait.move,gait.on?clamp(v/1.05,.12,1.25):0,gait.on?5:4,dt)
  feet.forEach((f,i)=>{
   const q=(gait.phase+(i?.5:0))%1,other=feet[1-i]
   if(gait.on&&!f.swing&&q>=duty&&!other.swing&&(need||off(f)>.05)){f.swing=true;f.u=0;f.from.copy(f.p);f.yaw0=f.yaw;f.pitch0=f.pitch}
   if(f.swing){
    const u=q>=duty?(q-duty)/(1-duty):1;f.u=max(f.u,u);const left=(1-f.u)*(1-duty)/rate,turned=b.turn*left,a=b.angle+turned,ahead=left*v+v*duty/rate*.46;f.to.set(b.x+sin(a)*ahead+cos(a)*FOOT*f.m,0,b.z+cos(a)*ahead-sin(a)*FOOT*f.m);f.to.y=LAND(f.to.x,f.to.z);f.yaw1=a+.10*f.m
    const e=step5(f.u);f.p.lerpVectors(f.from,f.to,e);f.lift=(.085+.055*min(1.3,v))*pow(sin(PI*pow(f.u,.82)),1.15);f.yaw=f.yaw0+wrapAngle(f.yaw1-f.yaw0)*e;f.pitch=lerp(f.pitch0,-.30*min(1,v),smoothstep(f.u,.10,.86))
    if(f.u>=1){f.swing=false;f.lift=0;f.p.copy(f.to);land(f,v,far)}}
   else if(gait.on&&v>.05){const s=q/duty;f.pitch=-.30*min(1,v)*(1-smoothstep(s,0,.17))+.66*min(1.1,v)*pow(smoothstep(s,.60,1),1.25)}
   else f.pitch=damp(f.pitch,0,8,dt)})
 }
 function land(f,v,far){hipY.v-=.16+.10*v;belly[0].v-=.9+.5*v;if(!(area===3&&inDen(f.p.x,f.p.z))&&!firm(f.p.x,f.p.z))tracks.add('yeti',f.p.x,f.p.z,f.yaw,{s:f.m,deep:.075+.02*random()});if(far<22){sound.stomp(far);if(!(area===3&&inDen(f.p.x,f.p.z)))for(let i=0;i<2;i++)spray.burst(f.p.x+(random()-.5)*.2,f.p.y+.04,f.p.z+(random()-.5)*.2,sin(b.angle)*v*.3,.45,cos(b.angle)*v*.3,LITE?1:3,.35)}}
 let firm=()=>false
 const tmp=V(),va=V(),vb=V(),vc=V(),vd=V(),e=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),m4=new T.Matrix4(),at=(n,o)=>o.setFromMatrixPosition(B[n].matrixWorld),bend=(n,turn)=>{const o=B[n];o.parent.getWorldQuaternion(q3);o.quaternion.premultiply(q3).premultiply(turn).premultiply(q3.invert());o.updateMatrixWorld(true)}
 // Two bones towards a place; the elbow or knee stays on the side of the pole.
 function limb(up,low,end,goal,pole,w,most=.988){
  if(w<.004)return;const k0=B[up].quaternion.clone(),k1=B[low].quaternion.clone(),S0=at(up,V()),E=at(low,V()),H=at(end,V()),a=S0.distanceTo(E),c=E.distanceTo(H),d=goal.clone().sub(S0),l=clamp(d.length(),abs(a-c)*1.05+.02,(a+c)*most);d.normalize();const n=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),k=clamp((a*a+l*l-c*c)/(2*a*l),-1,1),elbow=S0.clone().addScaledVector(d,a*k).addScaledVector(n,a*sqrt(1-k*k)),wrist=S0.clone().addScaledVector(d,l)
  bend(up,q2.setFromUnitVectors(E.sub(S0).normalize(),elbow.clone().sub(S0).normalize()));at(low,E);at(end,H);bend(low,q2.setFromUnitVectors(H.sub(E).normalize(),wrist.sub(E).normalize()))
  if(w<1){B[up].quaternion.slerp(k0,1-w);B[low].quaternion.slerp(k1,1-w);B[up].updateMatrixWorld(true)}}
 const palm=[1,-1].map(m=>({m,k:m>0?'L':'R',p:[S(),S(),S()],f:V(0,-1,0),n:V(-m,0,0),w:S(),fresh:true})),sitting=S(),passe=S(),legsOut=S(),dropS=S(),face={open:S(),round:S(),grin:S()},lid=[S(),S()],brow=S(),gazeX=S(),gazeY=S(),headX=S(),headY=S();let blink=3,saccade=[0,0],next=1,wasHop=0,weight=0
 function pose(dt,t,p,far){
  for(const s of hearts)if(s.visible){const a=s.userData.age+=dt;s.position.y+=dt*.42;s.position.x+=sin(a*3+s.userData.w)*dt*.12;s.scale.setScalar(.17*smoothstep(a,0,.25)*(1-.4*a/2.2));s.material.opacity=1-smoothstep(a,1.3,2.2);if(a>2.2)s.visible=false}
  const time=t*.001,together=poseName==='with',name=together?WITH[p.pose]||'pals':poseName;if(together&&name!==mate){mate=name;poseAge=0}if(!together)mate=''
  const P=(POSE[name]||POSE.idle)(poseAge,hug),walk=gait.move,ph=gait.phase*TAU,calm=(1-min(1,walk*1.4)),crouch=together?max(P.crouch||0,.40):0,stiff=P.stiff||1
  // Body as one: sitting, crouching, hopping, spinning on a toe.
  spring(sitting,P.sit||0,.62,1,dt);spring(passe,P.passe||0,1.1,1,dt);spring(legsOut,P.legsOut||0,3.2,.8,dt);spring(dropS,(P.drop||0)+crouch,1.5*stiff,.9,dt);const sit=clamp(sitting.x,0,1),toe=clamp(passe.x,0,1),rising=sin(PI*sit)
  hopY=P.hop||0;if(wasHop>.02&&hopY<=.02){hipY.v-=1.1;belly[0].v-=3.4;sound.stomp(far*.6);for(const f of feet){world(FOOT*f.m,0,0,f.p);f.p.y=LAND(f.p.x,f.p.z);f.yaw=b.angle;spray.burst(f.p.x,f.p.y+.04,f.p.z,0,.8,0,LITE?4:9,.5)}}wasHop=hopY
  if(P.spin){b.angle=wrapAngle(b.angle+P.spin*dt);for(const f of feet){world(FOOT*f.m*(1-.8*toe),0,0,f.p);f.p.y=LAND(f.p.x,f.p.z);f.yaw=b.angle}}
  // Weight goes from foot to foot, even when he only stands there.
  weight=damp(weight,sin(time*.55)+.45*sin(time*.23+1)>0?1:-1,.9,dt);const shift=weight*.040*calm*(1-sit)*(together||hug?.3:1),mid=cos(TAU*(gait.phase-.30))
  wrap.position.set(b.x,b.y,b.z);wrap.rotation.set(0,b.angle,0)
  const breath=sin(time*1.45),deep=1+.9*walk
  acc.set((b.x-last.x)/dt,0,(b.z-last.z)/dt);last.set(b.x,0,b.z);spring(leanX,clamp(leanTo*.045,-.10,.12),1.4,.8,dt);spring(swayX,(P.sway||0)+shift+.058*mid*min(1,walk),1.7,.85,dt)
  // Where he looks: at the child, or into the lens; eyes first, then the head.
  next-=dt;if(next<0){next=.7+random()*2.4;saccade=random()<.35?[(random()-.5)*.5,(random()-.5)*.25]:[(random()-.5)*.08,(random()-.5)*.06]}
  const watch=!P.lids||P.lids<70,lens=together||p.camera,out=b.state==='out'&&far>9;world(0,1.86-dropS.x-.5*sit,.2,va);lens?vb.set(p.cx,p.cy,p.cz):out?world(1.2*sin(time*.31),1.5,4,vb):vb.set(p.x,p.top-.22,p.z);vb.sub(va);const gy=clamp(wrapAngle(atan2(vb.x,vb.z)-b.angle),-1.25,1.25),gx=clamp(-atan2(vb.y,hypot(vb.x,vb.z)),-.5,.75),own=P.head&&(name!=='idle')?.35:1,lead=clamp(b.turn*.22,-.35,.35)*min(1,walk*2+.3)
  spring(headY,watch&&!hug&&walk<.5?gy*own:walk>=.5?gy*.25*own+lead:0,1.25,.95,dt);spring(headX,watch&&!hug?gx*own*(walk<.5?1:.4):0,1.25,.95,dt)
  spring(gazeY,watch&&!hug?(P.gaze?P.gaze[0]*.4:clamp(gy-headY.x,-.42,.42)+saccade[0]):0,5.5,.9,dt);spring(gazeX,watch&&!hug?(P.gaze?-P.gaze[1]*.35:clamp(gx-headX.x,-.3,.3)+saccade[1]):.1,5.5,.9,dt)
  // The joints.
  const swingL=cos(ph-.38),swingR=-swingL,reachL=max(0,-swingL),reachR=max(0,-swingR)
  for(const n in HZ){const a=P[n]||(!P.hands&&!P[n]&&idleArms[n])||[0,0,0],j=J[n],hz=HZ[n]*stiff*(hug?.85:1);let x=spring(j[0],(a[0]||0)*D,hz,.78,dt),y=spring(j[1],(a[1]||0)*D,hz,.78,dt),z=spring(j[2],(a[2]||0)*D,hz,.78,dt)
   switch(n){
    case 'hips':x+=leanX.x*.4+.04*walk;y+=-.15*cos(ph)*walk;z+=.055*mid*walk+shift*.55;break
    case 'spine':x+=leanX.x*.8+.05*walk+.46*rising+.010*breath;y+=.05*cos(ph)*walk;z-=.105*mid*walk+shift*1.1;break
    case 'chest':x+=.020*breath*deep+.12*rising;y+=.24*cos(ph-.2)*walk;z-=.035*mid*walk+shift*.3;break
    case 'neck':x+=headX.x*.35-leanX.x*.6-.05*walk-.2*rising;y+=headY.x*.38-.05*cos(ph-.2)*walk;z+=.045*mid*walk;break
    case 'head':x+=headX.x*.55-.05*walk+.018*sin(ph*2+.6)*walk-.012*breath;y+=headY.x*.52-.07*cos(ph-.2)*walk;z+=.055*mid*walk+.02*sin(time*.6)*calm;break
    case 'upperarmL':x+=(.46*swingL+.06)*walk;z+=.018*breath;y+=.10*swingL*walk;break
    case 'upperarmR':x+=(.46*swingR+.06)*walk;z-=.018*breath;y-=.10*swingR*walk;break
    case 'forearmL':x-=(.14+.40*pow(max(0,-cos(ph-.75)),1.2))*walk;break
    case 'forearmR':x-=(.14+.40*pow(max(0,cos(ph-.75)),1.2))*walk;break
    case 'handL':x+=.26*cos(ph-1.3)*walk;break
    case 'handR':x-=.26*cos(ph-1.3)*walk;break
    default:if(P.fist)z+=(n.endsWith('L')?-1:1)*(n.startsWith('thumb')?.7:1.5)*P.fist;else if(!P.splay){const curl=n.startsWith('thumb')?.10:.26;z+=(n.endsWith('L')?-1:1)*curl}}
   B[n].quaternion.setFromEuler(e.set(x,y,z,'YXZ'))}
  // Belly and scarf follow a moment later.
  const down=hipY.v;spring(belly[0],-down*.018,2.6,.22,dt);spring(belly[1],-swayX.v*.05,2.2,.25,dt);B.belly.position.copy(B.belly.userData.at);B.belly.position.y+=clamp(belly[0].x,-.045,.045);B.belly.position.x+=clamp(belly[1].x,-.03,.03)
  const flap=clamp(b.speed*.20+belly[0].x*3,-.05,.55);spring(scarf[0],-flap-.10*cos(ph*2)*walk,1.7,.35,dt);spring(scarf[1],-flap*1.2-.12*cos(ph*2-.5)*walk,2.0,.3,dt);spring(scarf[2],clamp(-swayX.v*.5-b.turn*.10,-.3,.3),1.6,.3,dt);B.scarfA.rotation.set(min(.03,scarf[0].x-(j0('spine')+j0('chest'))*.55),0,scarf[2].x);B.scarfB.rotation.set(min(.03,scarf[1].x-(j0('spine')+j0('chest'))*.55),0,scarf[2].x*1.2)
  // The pelvis: as high as both legs allow, so it rises over a straight leg and sinks between steps.
  const H=B.hips;H.position.copy(H.userData.at);let allow=0;wrap.updateMatrixWorld(true);const lean=swayX.x
  for(const f of feet){if(f.swing&&f.u<.88)continue;world(.175*f.m+lean,0,0,va);const g=ankle(f,vc),d=hypot(va.x-g.x,va.z-g.z),top=g.y+sqrt(max(.05,.624*.624-d*d))-b.y+.06;allow=min(allow,top-.80)}
  if(sit>.02||hopY>.01||toe>.02)allow=lerp(allow,0,max(sit,toe,hopY>.01?1:0));const low=-dropS.x*(1-sit)-.52*smoothstep(sit,0,.85)-.05*rising+hopY+.095*toe
  spring(hipY,allow-.012*min(1,walk),5.5,.85,dt);H.position.y+=clamp(hipY.x,-.22,.02)+low+.005*breath;H.position.x+=lean;H.position.z-=.10*sit
  // Face.
  for(const n in face)spring(face[n],(P.face?.[n]||0)+(n==='open'&&chuckle>0?.35*abs(sin(time*13)):0),2.6,.85,dt);chuckle-=dt;for(const o of [mouth,teeth])for(const n in face)o.morphTargetInfluences[o.morphTargetDictionary[n]]=clamp(face[n].x,0,1.05)
  blink-=dt;if(blink<-.17)blink=random()<.18?.12:1.4+random()*3.8;const shut=blink<0?sin(-blink/.17*PI):0,follow=max(0,gazeX.x)*22;spring(lid[0],max(P.lids||0,(P.wink||0)*106)+follow,4,1,dt);spring(lid[1],(P.lids||0)+follow,4,1,dt);B.lidL.rotation.x=max(lid[0].x,shut*108)*D;B.lidR.rotation.x=max(lid[1].x,shut*108)*D
  spring(brow,P.brows||0,3,.8,dt);const worry=poseName==='shy'||poseName==='peek'?1:0;for(const n of ['L','R']){B['brow'+n].position.copy(B['brow'+n].userData.at);B['brow'+n].position.y+=brow.x*.0018;B['brow'+n].rotation.z=(n==='L'?-1:1)*-.28*worry;B['eye'+n].rotation.set(gazeX.x,gazeY.x,0)}
  wrap.updateMatrixWorld(true)
  // Hands go to places in his own frame, so they ride along with him.
  const under=P.hands&&crouch?crouch:0;for(const h of palm){let to=P.hands?.[h.k],w=to?1:0,pos=to&&[to[0][0]+swayX.x*.6,to[0][1]-under,to[0][2]],f=to?.[1],n=to?.[2]
   if(hug&&hug.time>0){w=bell(hug.time,.25,1.05,TIME-1.0,TIME-.25);const pat=h.m>0?.055*max(0,sin(hug.time*9))*bell(hug.time,2.3,2.5,3.6,3.8):0;pos=[.10*h.m+.045*sin(hug.time*2.2)*bell(hug.time,1.2,1.9,4.1,4.7),.80+h.m*.09+.16*hug.up,REACH+.13+pat];f=[-h.m,.25,.05];n=[0,0,-1]}
   if(P.ears&&h.m>0===(chosen?.at?.side??1)>0){w=1;const c=cos(b.angle),s=sin(b.angle),dx=p.x-sin(p.yaw)*.17-b.x,dz=p.z-cos(p.yaw)*.17-b.z;pos=[dx*c-dz*s,p.top-.03+.02*sin(poseAge*5)-b.y,dx*s+dz*c];f=[0,1,.05];n=[0,0,1]}
   if(w){if(h.w.x<.03){h.p.forEach((q,i)=>{q.x=pos[i];q.v=0})}else h.p.forEach((q,i)=>spring(q,pos[i],2.6*stiff,.82,dt));h.f.lerp(tmp.set(...f).normalize(),1-exp(-8*dt)).normalize();h.n.lerp(tmp.set(...n).normalize(),1-exp(-8*dt)).normalize()}
   spring(h.w,w,1.9,1,dt);const k=clamp(h.w.x,0,1);if(k<.004)continue
   world(h.p[0].x,h.p[1].x,h.p[2].x,va);const high=smoothstep(h.p[1].x,1.45,1.95)*(P.ears?0:1);world(h.m*lerp(1.15,1.5,high),lerp(.35,1.75,high),lerp(-.55,.35,high),vc).sub(world(0,1.2,0,vd)).normalize();limb('upperarm'+h.k,'forearm'+h.k,'hand'+h.k,va,vc,step5(k))
   // Fingers along f, palm towards n.
   const o=B['hand'+h.k];vb.copy(h.n).addScaledVector(h.f,-h.n.dot(h.f)).normalize();m4.makeBasis(vb.clone().multiplyScalar(-h.m),h.f.clone().negate(),vc.crossVectors(vb.clone().multiplyScalar(-h.m),h.f.clone().negate()));q.setFromRotationMatrix(m4);wrap.getWorldQuaternion(q2).multiply(q);o.parent.getWorldQuaternion(q3);const goal=q3.invert().multiply(q2),turn=o.quaternion.angleTo(goal);o.quaternion.slerp(goal,k*min(1,1.9/max(turn,.01)));if(P.ears&&w)B['fingB'+h.k].rotation.set(0,0,-h.m*1.6)}
  // Legs.
  for(const f of feet){const m=f.m;ankle(f,va);let pitch=f.pitch,yaw=f.yaw,knee=1,side=.22
   if(hopY>.004||legsOut.x>.01){world(FOOT*m+legsOut.x*.24*m,.115+hopY,0,vb);va.lerp(vb,clamp(max(hopY*20,legsOut.x*2),0,1));pitch=lerp(pitch,.55,clamp(hopY*6,0,1));yaw=b.angle}
   if(toe>.01){if(m>0){world(-.02,.60,.13,vb);va.lerp(vb,toe);pitch=lerp(pitch,.9,toe);side=lerp(.22,2.2,toe)}else{va.y+=.095*toe;pitch=lerp(pitch,.62,toe)}}
   // Down onto his bottom: feet stay under him first, then slide out in front.
   if(sit>.01){const k=smoothstep(sit,.42,1);world(m*lerp(FOOT,.30,k),.115+.02*k,lerp(.02,.64,k),vb);va.lerp(vb,smoothstep(sit,.02,.4));pitch=lerp(pitch,-.85,k);yaw=b.angle+wrapAngle(yaw-b.angle)*(1-k)+.25*m*k;side=lerp(side,.8,k)}
   world(m*side,1.0,sit>.5?.9:1.7,vb).sub(world(0,1.0,0,vd)).normalize();limb('thigh'+f.k,'shin'+f.k,'foot'+f.k,va,vb,1,.9985)
   const o=B['foot'+f.k];o.parent.getWorldQuaternion(q3);const hx=sin(yaw)*.15,hz=cos(yaw)*.15,slope=f.swing||sit>.3||hopY>.01?0:atan2(LAND(f.p.x-hx,f.p.z-hz)-LAND(f.p.x+hx,f.p.z+hz),.30);o.quaternion.copy(q3.invert()).multiply(q.setFromEuler(e.set(pitch+slope,yaw,0,'YXZ')))}
  wind.value.set(.02*sin(time*1.7)-swayX.v*.05,-hipY.v*.02,-.014*b.speed+.012*sin(time*2.3))
  wrap.visible=seen(b.x,b.y+1.1,b.z,1.7)&&(hypot(p.cx-b.x,p.cz-b.z)>.8||p.cy>b.y+2.4-dropS.x);const range=seen.range(b.x,b.y+1.1,b.z)/1.6,every=range<9?1:range<18?2:4;shells.forEach((m,i)=>m.visible=(shells.length-1-i)%every===0);const hidden=area===3&&inDen(b.x,b.z);for(const m of shadow)m.visible=!hidden
 }
 let chuckle=0;const j0=n=>J[n][0].x
 // The ankle over a foot that may be rolling: over the heel as it lands, over the toes as it leaves.
 function ankle(f,o){const h=f.pitch,c=cos(h),s=sin(h);let y,z;if(h>0){y=.115*c+.17*s;z=.15+.115*s-.17*c}else{y=.115*c-.08*s;z=-.10+.115*s+.08*c}return o.set(f.p.x+sin(f.yaw)*(z+.02),f.p.y+f.lift+y,f.p.z+cos(f.yaw)*(z+.02))}
 return {data:b,wrap,home,ready:loaded,enter,update(dt,t,p){firm=p.firm||firm;update(dt,t,p)},canHug,start,child,laugh(){chuckle=1.2},get hugging(){return !!hug},get pose(){return poseName},get roaming(){return roam},prints,rig:()=>B,feet,gait,sitting,
  // For the checks: send him somewhere, or have him strike a pose.
  put:place,walkTo(x,z){target=[x,z];walked=-99;roam=[x,z];b.state='out';saidHi=true;wait=0},strike(n){mood=n;target=null;wait=1e9;b.state='out';saidHi=true;setPose(n);poseAge=0},perform(n){fun=max(0,FUN.indexOf(n));funAt=0;settled=true},
  forget(){b.friend=b.met=false;heard=heard2=called=spotted=false;hug=null;try{localStorage.removeItem('frostpine-yeti')}catch{}},
  blocked:(x,z,pad=0)=>area===3&&rockAt(x,z,.25,pad,1.3),near:(x,z)=>b.present&&!hug&&hypot(x-b.x,z-b.z)<.90,body:(x,z,r)=>b.present&&hypot(x-b.x,z-b.z)<.62+r,
  subject(){return b.present&&wrap.visible?{name:'Yeti',key:'yeti',x:b.x,z:b.z,y:b.y+1.32-dropS.x-.45*clamp(sitting.x,0,1),size:2.7}:null}}
}
