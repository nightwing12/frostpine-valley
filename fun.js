// More winter play: tricks on the frozen pond, a snow fort to build, and a snowball game behind its walls.
import * as T from 'three'
import {pose,TRACKS} from './acts.js'
const {clamp,damp,lerp,smoothstep}=T.MathUtils,{sin,cos,hypot,atan2,PI,max,min,abs,floor,random,exp}=Math,wrapAngle=a=>atan2(sin(a),cos(a))
export const FORT={x:15,z:8,a:-PI/8,r:1.75,span:2.05}            // a: the way it faces, span: half the arc of the wall
const F=[sin(FORT.a),cos(FORT.a)],R=[cos(FORT.a),-sin(FORT.a)],at=(side,ahead)=>[FORT.x+F[0]*ahead+R[0]*side,FORT.z+F[1]*ahead+R[1]*side]

// ---- skating: long pushes, a scratch spin, a jump and a spiral ----
const open=pose({hips:[2],spine:[-2],chest:[-4],head:[-4],thighR:[10,0,2],shinR:[-0],upperarm:[-10,0,-46],forearm:[-14]},{}),
 tuck=pose({spine:[-2],chest:[-3],head:[4],thighL:[-22,0,-5],shinL:[36],footL:[10],upperarm:[-52,0,14],forearm:[-86,-30,0]},{pos:[0,.004,0]}),
 dip=pose({hips:[16],spine:[10],chest:[4],head:[-12],thigh:[-52],shin:[74],foot:[-24],upperarm:[38,0,-16],forearm:[-10]},{pos:[0,-.13,-.02]}),
 spiral=pose({hips:[52],spine:[-10],chest:[-18],neck:[-14],head:[-20],thighL:[34,0,-6],shinL:[-2],footL:[40],thighR:[-50],shinR:[6],footR:[-4],upperarm:[-34,0,-58],forearm:[-6]},{pos:[0,-.03,-.10]})
const mix=(a,b,k)=>{const o={};for(const n in a)o[n]=a[n].map((v,i)=>v+(b[n][i]-v)*k);return o}
export const TRICKS={spin:{time:2.9,name:'Spin'},jump:{time:1.25,name:'Jump'},glide:{time:2.6,name:'Glide'}}
export function skating(scene,{spray,toast,sound,rig}){
 let trick=null,clock=0,turned=0,stroke=0,push=0,chain=[],since=9,level=0,last=null
 const canvas=document.createElement('canvas');canvas.width=canvas.height=LITE?1024:2048;const g=canvas.getContext('2d'),map=new T.CanvasTexture(canvas),W=canvas.width;map.anisotropy=8
 // Fine white lines where the blades have been.
 const marks=new T.Mesh(new T.CircleGeometry(1,72).rotateX(-PI/2),new T.MeshStandardMaterial({color:0xf2f8ff,map,transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}));marks.scale.set(8.97,1,9.97);marks.position.set(-9,-.049,0);marks.renderOrder=1;marks.receiveShadow=true;scene.add(marks)
 const px=(x,z)=>[((x+9)/8.97*.5+.5)*W,(z/9.97*.5+.5)*W];let dirty=0
 const scratch=(a,b,w,o)=>{const p=px(...a),q=px(...b);g.strokeStyle=`rgba(255,255,255,${o})`;g.lineWidth=w*W/2048;g.lineCap='round';g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke();dirty=1}
 const blades=[],steel=new T.MeshStandardMaterial({color:0xc9d3da,metalness:.9,roughness:.25});let fitted=false
 function fit(){const r=rig();if(!r||fitted)return;fitted=true;for(const k of ['L','R']){const b=new T.Mesh(new T.BoxGeometry(.006,.030,.215),steel),foot=r.rig.bones['foot'+k],p=foot.getWorldPosition(new T.Vector3());b.userData.foot=foot;b.userData.explorer=true;b.visible=false;b.castShadow=false;scene.add(b);blades.push(b);void p}}
 const v=new T.Vector3(),q=new T.Quaternion(),trail=[null,null]
 function start(name){if(trick)return;trick=name;clock=0;turned=0;if(since>2.5)chain=[];chain.push(name);sound.carve?.(.5)}
 function update(dt,s){
  // Snowfall slowly covers old lines.
  level=damp(level,s.on?1:0,6,dt);since+=dt;const out={lift:level*.024,turn:0};if(!s.on){trick=null;return level>.01?out:null}
  const speed=hypot(s.vx,s.vz)
  if(trick){
   clock+=dt;const t=clock,T0=TRICKS[trick].time;out.slow=trick==='glide'?1:.25
   if(trick==='spin'){const w=smoothstep(t,.25,.8)*(1-smoothstep(t,2.2,2.75)),k=smoothstep(t,.7,1.25)*(1-smoothstep(t,1.95,2.35));out.turn=(2.2+13.5*k)*w*1.12;out.act={pose:mix(open,tuck,k),w:smoothstep(t,0,.3)*(1-smoothstep(t,2.45,2.9))};if(random()<dt*26*w)spray.burst(s.x+(random()-.5)*.2,-.03,s.z+(random()-.5)*.2,(random()-.5)*1.4,.35,(random()-.5)*1.4,1,.18)}
   else if(trick==='jump'){const fly=clamp((t-.34)/.56,0,1),air=fly>0&&fly<1;out.lift+=.42*4*fly*(1-fly);out.turn=air?2*PI/.56:0;const d=t<.34?smoothstep(t,.05,.26):(t<.9?0:1-smoothstep(t,.96,1.25));out.act={pose:mix(mix(open,tuck,air?sin(PI*fly):0),dip,d),w:smoothstep(t,0,.14)*(1-smoothstep(t,1.05,1.25))};if(t>.9&&!out.landed&&turned<100){turned+=100;sound.land(.35);spray.burst(s.x,-.03,s.z,s.vx*.3,.7,s.vz*.3,12,.4)}}
   else out.act={pose:spiral,w:smoothstep(t,0,.6)*(1-smoothstep(t,2.0,2.6))}
   turned+=out.turn*dt
   if(t>T0){const did=trick;trick=null;since=0;if(chain.length>=3&&new Set(chain.slice(-3)).size===3){toast('⛸️ Spin, jump and glide. What a show!');chain=[];s.cheer?.()}else if(did==='spin'&&!last){last=did;toast(`⛸️ ${Math.round(turned/(2*PI))} turns! Now try a jump`)}}
  }else if(s.input&&speed>.3){
   // Pushing off to one side and then the other, with the arms swinging across.
   push=damp(push,1,4,dt);stroke+=dt*(.75+.12*speed);const a=sin(stroke*2*PI),k=push;out.act={add:{hips:[7*k,-7*a*k,3.5*a*k],spine:[4*k,-3*a*k,0],chest:[2*k,-8*a*k,0],thighL:[max(0,a)*15*k,0,max(0,a)*19*k],shinL:[max(0,a)*6*k,0,0],thighR:[max(0,-a)*15*k,0,-max(0,-a)*19*k],shinR:[max(0,-a)*6*k,0,0],upperarmL:[-24*a*k,0,-16*k],upperarmR:[24*a*k,0,16*k],forearmL:[-16*k,0,0],forearmR:[-16*k,0,0],head:[-7*k,5*a*k,0]},addW:1}
  }else push=damp(push,0,5,dt)
  return out
 }
 // After the pose: blades under the boots, and lines on the ice.
 function settle(s){
  fit();const on=s.on;blades.forEach((b,i)=>{b.visible=on;if(!on){trail[i]=null;return}const f=b.userData.foot;f.getWorldPosition(v);f.getWorldQuaternion(q);b.quaternion.copy(q);b.position.copy(v).add(new T.Vector3(0,-.079,.045).applyQuaternion(q))
   const down=b.position.y<.0+.012;if(down){const p=[b.position.x,b.position.z],o=trail[i];if(o){const d=hypot(p[0]-o[0],p[1]-o[1]);if(d>.012){if(d<.6)scratch(o,p,trick==='spin'?1.6:1.9,.5);trail[i]=p}}else trail[i]=p}else trail[i]=null})
  if(dirty&&(settle.n=(settle.n||0)+1)%3===0){map.needsUpdate=true;dirty=0}
 }
 function fade(dt,rate){fade.t=(fade.t||0)+dt*rate;if(fade.t>4){fade.t=0;g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,.10)';g.fillRect(0,0,W,W);g.globalCompositeOperation='source-over';map.needsUpdate=true}}
 return {start,update,settle,fade,show(v){marks.visible=v;if(!v)for(const b of blades)b.visible=false},stop(){trick=null},get trick(){return trick},get turned(){return turned%100},canvas}
}

// ---- the fort and its range ----
const STAGES=4,GAME=45
export function fort(scene,{height,field,spray,noise,toast,sound,shadows,sky}){
 let stage=0,work=null,best=0,game=null,area=0
 try{const s=JSON.parse(localStorage.getItem('frostpine-fort'));if(s){stage=s.stage||0;best=s.best||0}}catch{}
 const save=()=>{try{localStorage.setItem('frostpine-fort',JSON.stringify({stage,best}))}catch{}}
 const group=new T.Group();scene.add(group)
 // A block of packed snow: soft corners, slightly uneven faces.
 const shape=(()=>{const n=LITE?5:9,g=new T.BoxGeometry(1,1,1,n,n-1,n-2),p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const l=Math.pow(Math.pow(abs(v.x*2),7)+Math.pow(abs(v.y*2),7)+Math.pow(abs(v.z*2),7),1/7);v.multiplyScalar(1/l);const k=1+.05*(noise(v.x*6+3,v.y*6+v.z*5)-.5)+.03*(noise(v.z*14,v.x*13+v.y*11)-.5);p.setXYZ(i,v.x*k,v.y*k,v.z*k)}g.deleteAttribute('uv');g.computeVertexNormals();return g})()
 const snow=new T.MeshStandardMaterial({color:0xe6eef8,roughness:.94,envMapIntensity:1.05}),blocks=[]
 const rows=[[.30,.52],[.27,.50],[.25,.48],[.22,.42]];let y=0
 rows.forEach(([h,w],r)=>{const rr=FORT.r-r*.03,n=Math.round(2*FORT.span*rr/w),step=2*FORT.span/n;for(let i=0;i<n;i++){if(r===3&&i%2===0)continue;const a=FORT.a-FORT.span+(i+.5+(r%2&&r<3?.5:0))*step;if(a>FORT.a+FORT.span)continue;const x=FORT.x+sin(a)*rr,z=FORT.z+cos(a)*rr;blocks.push({r,i,x,z,y:y+h/2-.03,a:a+(noise(i*3,r*7)-.5)*.10,s:[step*rr*(1.0+.02*noise(i,r)),h*1.04,.34-.03*r+.05*noise(r*5,i*2)],on:0,gone:false})}y+=h-.015})
 const wall=new T.InstancedMesh(shape,snow,blocks.length);wall.castShadow=wall.receiveShadow=true;wall.frustumCulled=false;group.add(wall)
 const m4=new T.Matrix4(),qq=new T.Quaternion(),UP=new T.Vector3(0,1,0),pp=new T.Vector3(),ss=new T.Vector3()
 const base=min(...blocks.filter(b=>b.r===0).map(b=>height(b.x,b.z)))
 function lay(){blocks.forEach((b,i)=>{const e=b.on<=0?0:1-Math.pow(1-b.on,3);wall.setMatrixAt(i,m4.compose(pp.set(b.x,lerp(height(b.x,b.z),base,.6)+b.y+(1-e)*.12,b.z),qq.setFromAxisAngle(UP,b.a),ss.set(...b.s).multiplyScalar(max(1e-4,e))))});wall.instanceMatrix.needsUpdate=true}
 // The flag, on the right-hand end of the wall.
 const pole=new T.Mesh(new T.CylinderGeometry(.012,.016,1.25,10),new T.MeshStandardMaterial({color:0x6b4a30,roughness:.8})),clothGeo=new T.PlaneGeometry(.52,.32,14,6).translate(.26,0,0),flag=new T.Mesh(clothGeo,new T.MeshStandardMaterial({color:0xc22a30,roughness:.75,side:T.DoubleSide})),end=at(2.35,.35);pole.position.set(end[0],base+1.35,end[1]);flag.position.set(end[0],base+1.80,end[1]);pole.castShadow=flag.castShadow=true;group.add(pole,flag);const rest=clothGeo.attributes.position.array.slice()
 // ---- targets: painted boards on posts that swing up from the snow ----
 const face=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');for(const [r,k] of [[128,'#b8232a'],[98,'#f3efe6'],[70,'#b8232a'],[42,'#f3efe6'],[20,'#e0a52c']]){g.fillStyle=k;g.beginPath();g.arc(128,128,r,0,7);g.fill()}g.globalAlpha=.10;g.strokeStyle='#40200a';for(let i=0;i<60;i++){g.beginPath();const x=random()*256;g.moveTo(x,0);g.bezierCurveTo(x+8,90,x-8,170,x+4,256);g.stroke()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})()
 const wood=new T.MeshStandardMaterial({color:0x76512f,roughness:.85}),front=new T.MeshStandardMaterial({map:face,roughness:.7}),board=new T.CylinderGeometry(.34,.34,.045,40).rotateX(PI/2).rotateZ(PI/2),postGeo=new T.BoxGeometry(.07,.62,.05)
 const targets=[[-1.6,5.6,10],[1.7,6.4,10],[.1,8.2,20],[-2.1,9.8,30],[2.0,10.6,30]].map(([side,ahead,points],i)=>{const o=new T.Group(),hinge=new T.Group(),disc=new T.Mesh(board,[wood,front,front]),post=new T.Mesh(postGeo,wood);post.position.y=.31;disc.position.set(0,.86,-.05);hinge.add(post,disc);o.add(hinge);const [x,z]=at(side,ahead);o.position.set(x,height(x,z)-.04,z);o.rotation.y=FORT.a;hinge.rotation.x=PI/2;for(const m of [disc,post])m.castShadow=m.receiveShadow=true;group.add(o);return {o,hinge,disc,side,ahead,points,x,z,up:0,want:0,clock:0,sway:i>2?.9:0,phase:i}})
 for(const t of targets)t.hinge.rotation.set(1.5,0,0)
 // Where the snowball will go, as a line of small dots.
 const dots=new T.InstancedMesh(new T.SphereGeometry(.018,8,6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthWrite:false}),16);dots.frustumCulled=false;dots.visible=false;scene.add(dots)
 const board2=document.createElement('div');board2.id='score';board2.hidden=true;document.body.append(board2)
 const near=(x,z)=>hypot(x-FORT.x,z-FORT.z)
 function enter(a){area=a;group.visible=a===0;if(game)finish(true);work=null;blocks.forEach(b=>b.on=b.gone?0:b.r<stage||!stage&&b.r===0&&b.i>7&&b.i<11?1:0);lay();shadows()}
 const broken=()=>stage>=STAGES&&blocks.some(b=>b.gone)
 function hint(x,z){if(area!==0||work||game)return null;const d=near(x,z);if(stage<STAGES)return d<3.3?(stage?'add the next row to your fort':'build a snow fort'):null;if(broken())return d<3.3?'mend your fort':null;return d<1.6?'play the snowball game':null}
 function use(x,z){
  if(area!==0||work||game)return false;const h=hint(x,z);if(!h)return false
  if(stage<STAGES||broken()){work={time:0,from:[x,z],to:[FORT.x-F[0]*.15,FORT.z-F[1]*.15],row:blocks.filter(b=>stage<STAGES?b.r===stage||b.gone&&b.r<stage:b.gone),mend:stage>=STAGES};return true}
  game={time:GAME,count:3.2,score:0,hits:0,streak:0,beep:4};toast('Knock down as many targets as you can!',2.6);return true}
 function finish(quiet){const s=game.score;game=null;for(const t of targets)t.want=0;board2.hidden=true;dots.visible=false;if(quiet)return;const record=s>best;if(record){best=s;save()}toast(s?(record?`🏆 ${s} points, a new best!`:`${s} points! Your best is ${best}`):'Time is up! Try again',5.5);if(s)sound.chime()}
 function raise(){const free=targets.filter(t=>!t.want&&t.up<.05&&t.clock<=0);if(free.length){const t=free[floor(random()*free.length)];t.want=1;t.clock=5.2-1.2*min(1,(GAME-game.time)/GAME)}}
 function update(dt,t,s){
  if(area!==0)return null;let out=null
  {const w=s.wind,p=clothGeo.attributes.position;for(let i=0;i<p.count;i++){const u=rest[i*3]/.52;p.setZ(i,(.05+.03*w)*u*sin(t*.006*(1+w*.4)-u*6.5)+.02*u*sin(t*.011-u*11+rest[i*3+1]*8));p.setY(i,rest[i*3+1]-.10*u*u*(1-min(1,w)))}p.needsUpdate=true;if(i2++%6===0)clothGeo.computeVertexNormals();flag.rotation.y=.6+.25*sin(t*.0009)}
  if(work){
   work.time+=dt;const row=work.row,k=(work.time-.55)/2.3,q=clamp(work.time/.5,0,1);out={lock:true,vx:0,vz:0,slow:1,to:[lerp(work.from[0],work.to[0],q*q*(3-2*q)),lerp(work.from[1],work.to[1],q*q*(3-2*q))],face:FORT.a+PI+FORT.span*.75*(2*clamp(k,0,1)-1),act:{pose:TRACKS.pat((work.time*1.0)%1.1),w:smoothstep(work.time,.1,.5)*(1-smoothstep(work.time,3.0,3.4))}}
   row.forEach((b,i)=>{const due=i/row.length;if(k>due){if(!b.on){b.on=.01;b.gone=false;spray.burst(b.x,height(b.x,b.z)+b.y,b.z,0,.6,0,5,.4);if(i%2===0)sound.step('snow',.8)}b.on=min(1,b.on+dt*5)}});lay();if(floor(work.time*4)!==floor((work.time-dt)*4))shadows()
   if(work.time>3.4){for(const b of row)b.on=1;const mended=work.mend;if(!mended)stage++;work=null;save();lay();shadows();toast(mended?'🏰 Good as new!':stage>=STAGES?'🏰 Your fort is finished! Stand inside to play the snowball game':['','A good start! Now the second row','Getting tall! One more row','Now the battlements on top'][stage],4);if(stage>=STAGES)sound.chime()}}
  if(game){
   if(game.count>0){const n=Math.ceil(game.count);game.count-=dt;if(n!==Math.ceil(game.count)&&n<4)sound.tick?.(n===1);if(game.count<=0){raise();raise()}}
   else{game.time-=dt;if((game.next=(game.next??1.2)-dt)<0){game.next=1.5;if(targets.filter(t=>t.want).length<3)raise()}if(game.time<=0||near(s.x,s.z)>7)finish(near(s.x,s.z)>7)}
   if(game){board2.hidden=false;const text=game.count>0?`Ready… ${Math.max(1,Math.ceil(game.count))}`:`⏱ ${Math.ceil(game.time)}　🎯 ${game.score}${best?'　🏆 '+best:''}`;if(board2.textContent!==text)board2.textContent=text}}
  let moving=false;for(const q of targets){q.clock-=dt;if(q.want&&q.clock<0){q.want=0;q.clock=1}const was=q.up;q.up=damp(q.up,q.want,q.want?7:9,dt);if(abs(q.up-was)>.004)moving=true;const f=sin((t*.0011+q.phase)*1.3);const [x,z]=at(q.side+(game?q.sway*f:0),q.ahead);q.x=x;q.z=z;q.o.position.set(x,height(x,z)-.04,z);q.hinge.rotation.x=1.52*(1-q.up)+.18*sin(min(1,q.up)*PI)*(q.want?-1:1);q.o.visible=q.up>.01||!!game}
  if(game&&(i3=(i3+1)%6)===0||moving&&i3%3===0)shadows()
  // Aim line while a snowball is in hand.
  dots.visible=!!(game&&s.holding);if(dots.visible){const v=aim(s),p=new T.Vector3(s.x-sin(s.yaw)*.25,s.y+1.02,s.z-cos(s.yaw)*.25);let n=0;for(let i=0;i<16;i++){for(let j=0;j<3;j++){v.y-=9.8*.022;p.addScaledVector(v,.022)}const ok=p.y>height(p.x,p.z);dots.setMatrixAt(i,m4.compose(p,qq.identity(),ss.setScalar(ok?1-.03*i:1e-4)));n+=ok}dots.instanceMatrix.needsUpdate=true}
  return out
 }
 let i2=0,i3=0
 // The throw itself: straight where the camera looks, bent a little towards a target close to that line.
 const SPEED=11.5
 function aim({x,y,z,yaw,pitch}){
  const e=clamp(pitch+.30,-.55,.62),v=new T.Vector3(-sin(yaw)*cos(e)*SPEED,sin(e)*SPEED+1.1,-cos(yaw)*cos(e)*SPEED);if(!game)return v
  let pick=null,least=.16;for(const t of targets){if(!t.want)continue;const d=abs(wrapAngle(atan2(-(t.x-x),-(t.z-z))-yaw));if(d<least){least=d;pick=t}}
  if(pick){const d=hypot(pick.x-x,pick.z-z)-.3,time=d/SPEED*1.06,dy=pick.o.position.y+.86-(y+1.02),u=new T.Vector3((pick.x-x)/time*(d/(d+.3)),dy/time+4.9*time,(pick.z-z)/time*(d/(d+.3)));const k=1-smoothstep(least,.06,.16);v.lerp(u,.55+.45*k)}
  return v}
 // Snowballs in flight ask whether they have struck a wall or a board.
 function struck(p){
  if(area!==0)return null
  for(const t of targets){if(t.up<.6)continue;const dx=p.x-t.x,dz=p.z-t.z,d=dx*F[0]+dz*F[1],s=dx*R[0]+dz*R[1],h=p.y-(t.o.position.y+.86);if(abs(d)<.14&&hypot(s,h)<.40){const r=hypot(s,h);if(game&&t.want){const bull=r<.10,pts=t.points+(bull?10:0);game.streak++;game.score+=pts;game.hits++;pop(`+${pts}${bull?' bullseye!':''}`);sound.knock?.()}t.want=0;t.clock=1.1;return {n:new T.Vector3(-F[0],.2,-F[1]).normalize(),clean:true}}}
  if(within(p.x,p.z,-.04,b=>p.y>top(b)-b.s[1]*.6&&p.y<top(b)+b.s[1]*.45)){const a=atan2(p.x-FORT.x,p.z-FORT.z),o=hypot(p.x-FORT.x,p.z-FORT.z)>FORT.r?1:-1;return {n:new T.Vector3(sin(a)*o,0,cos(a)*o)}}
  return null}
 // Is this spot inside a standing block (that passes the test)?
 const top=b=>lerp(height(b.x,b.z),base,.6)+b.y
 function within(u,v,pad,test){const d=hypot(u-FORT.x,v-FORT.z);if(abs(d-FORT.r)>.45+pad)return null
  for(const b of blocks){if(b.on<.5||!test(b))continue;const dx=u-b.x,dz=v-b.z,c=cos(b.a),s=sin(b.a);if(abs(dx*c-dz*s)<b.s[0]*.5+pad&&abs(dx*s+dz*c)<b.s[2]*.5+pad)return b}return null}
 // The tube goes straight through: what it touches bursts, and what stood on that comes down.
 function crash(s,wreck){
  if(area!==0||!stage||work||hypot(s.x-FORT.x,s.z-FORT.z)>FORT.r+1.2)return 0
  const hit=blocks.filter(b=>b.on>.5&&hypot(b.x-s.x,b.z-s.z)<.80&&top(b)-b.s[1]*.5<s.y+.75&&top(b)+b.s[1]*.5>s.y-.1);if(!hit.length)return 0
  for(const b of hit){b.on=0;b.gone=true}
  const fall=[];for(let r=1;r<4;r++)for(const b of blocks)if(b.r===r&&b.on>.5){const under=blocks.filter(q=>q.r===r-1&&q.on>.5&&hypot(q.x-b.x,q.z-b.z)<b.s[0]*.80);if(!under.length||under.length<2&&random()<.45){b.on=0;b.gone=true;fall.push(b)}}
  const piece=b=>({p:new T.Vector3(b.x,top(b),b.z),r:.19});wreck.wall(hit.map(piece),fall.map(piece),s.vx,s.vz);lay();if(game)finish(true);return min(1,hit.length/7)}
 function pop(text){const e=document.createElement('div');e.className='pop';e.textContent=text;document.body.append(e);setTimeout(()=>e.remove(),900)}
 return {enter,hint,use,update,aim,struck,crash,post:(u,v,q)=>area===0&&(hypot(u-end[0],v-end[1])<.08+q||targets.some(t=>t.up>.05&&hypot(t.x-u,t.z-v)<.35+q)),blocked:(u,v,pad=0)=>area===0&&stage>0&&within(u,v,pad,b=>b.r===0),get stage(){return stage},set stage(n){stage=n;enter(area)},get game(){return game},get best(){return best},get busy(){return !!work},targets,group}
}
