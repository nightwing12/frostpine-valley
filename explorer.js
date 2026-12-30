// Rigged explorer: Blender GLB, blended clips, rolling foot contact and loose braids.
// The rig faces +Z with identity joint rests; the game faces -Z, hence the half turn.
import * as T from 'three'
import {model as unpack} from './unpack.js'
import bytes from './assets/child.glb.gz'
import {actor,removablePack} from './acts.js'
import {skin,eye,hair as strands,garment,fluffy,face,snowy} from './person.js'

export const GAIT={walk:{speed:1.6,stride:1.0,stance:.6},run:{speed:3.7,stride:1.78,stance:.37},deep:{speed:.95,stride:.80,stance:.62}}
const {damp,lerp,clamp,smoothstep}=T.MathUtils
const PALETTE={
 girl:{shell:0x9a2149,trouser:0x373349,knit:0x2b9999,knitband:0xede8db,fluff:0xf3e4dc,plush:0xd9c4bb,fleece:0x2b8c8f,glove:0x26787d,pack:0x244d5c,boot:0x5c4030,trim:0x211f2b},
 boy:{shell:0xb8461c,trouser:0x22344a,knit:0x24425f,knitband:0xd99a35,fluff:0xf2ede0,fleece:0xd08a2a,glove:0x2a3a4c,pack:0x37503c,boot:0x4b3a30,trim:0x1c2026}}
const q=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const SKIN=new T.Color().setRGB(.96,.95,.95)
const SOLE=.016          // outsole below the model origin

export function explorer(scene,{onReady,onError}){
 const wrap=new T.Group();wrap.userData.explorer=true;wrap.visible=false;scene.add(wrap)
 let rig=null,girl=true,outfit=()=>({colors:{}}),act=null,pack=null
 unpack(bytes).then(gltf=>{
  try{rig=prepare(gltf);act=actor(rig,turn);rig.face=face(rig);pack=removablePack(rig,scene);choose(girl);onReady?.()}catch(e){onError?.(e)}
 },e=>onError?.(e))

 function prepare(gltf){
  const model=gltf.scene,bones={},parts=[],mixer=new T.AnimationMixer(model),actions={}
  wrap.add(model)
  model.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){o.frustumCulled=false;o.receiveShadow=true;parts.push(o)}})   // moving shadows come from the silhouette pass
  model.updateMatrixWorld(true);const drawn=new Map();for(const o of [...parts]){if(o.material.name==='fluff'){parts.push(...fluffy(o,/girl/.test(o.name)?.015:.021));continue}if(!drawn.has(o.material))drawn.set(o.material,cloth(o.material,bones));o.material=drawn.get(o.material)}
  for(const clip of gltf.animations){const a=actions[clip.name]=mixer.clipAction(clip);a.play();a.setEffectiveWeight(0)}
  for(const need of ['idle','walk','run','deep','ice','ride','push','wait'])if(!actions[need])throw Error('Missing clip '+need)
  model.updateMatrixWorld(true)
  const at=n=>bones[n].getWorldPosition(new T.Vector3())
  bones.hips.userData.rest=bones.hips.position.clone();bones.pack.userData.restWorld=at('pack')
  const legs=['L','R'].map((k,i)=>{
   const s=i?-1:1,hip=at('thigh'+k),knee=at('shin'+k),ankle=at('foot'+k),toe=at('toe'+k)
   return {k,s,thigh:bones['thigh'+k],shin:bones['shin'+k],foot:bones['foot'+k],toe:bones['toe'+k],a:hip.distanceTo(knee),b:knee.distanceTo(ankle),
    // Ankle and heel relative to the ball of the foot on a flat sole.
    ankle:new T.Vector3(0,ankle.y+SOLE,ankle.z-toe.z),heel:new T.Vector3(0,0,ankle.z-.043-toe.z),side:ankle.x-toe.x,
    down:false,ball:new T.Vector3(),yaw:0,off:new T.Vector3(),timer:1,u:1,lift:0,flat:0,target:new T.Vector3(),last:new T.Vector3()}
  })
  const braids=['L','R'].map(k=>({chain:[1,2,3].map(i=>bones['braid'+i+k]),root:bones['braid0'+k],x:0,z:0,vx:0,vz:0}))
  return {model,mixer,actions,bones,parts,legs,braids,hips:bones.hips,weights:Object.fromEntries(Object.keys(actions).map(n=>[n,n==='idle'?1:0]))}
 }

 // Every part gets the drawing that suits what it is (person.js).
 function cloth(m,bones){
  const base=m.name.replace(/_(girl|boy)$/,'')
  for(const k of ['map','normalMap','roughnessMap'])if(m[k])m[k].anisotropy=8
  if(base==='skin')return skin(m)
  if(base==='eye')return eye(m,bones)
  if(base==='hair')return strands(m)
  if(base==='lash'||base==='brow'){m.side=T.DoubleSide;m.vertexColors=false;m.roughness=.7;m.envMapIntensity=.4;return m}
  if(!LITE&&['shell','trouser','knit','knitband','fleece','glove','pack'].includes(base)){
   const p=new T.MeshPhysicalMaterial();T.MeshStandardMaterial.prototype.copy.call(p,m);p.defines={STANDARD:'',PHYSICAL:''};m=p
   m.sheen=base==='shell'?.25:.6;m.sheenRoughness=.7;m.sheenColor=new T.Color(0xffffff).multiplyScalar(base==='shell'?.22:.16)
  }
  return base==='metal'||base==='plush'?m:garment(m,base)
 }

 function choose(value){
  girl=value;if(!rig)return
  const who=girl?'girl':'boy',worn=outfit(who),colors={...PALETTE[who],...worn.colors}
  for(const o of rig.parts){
   const side=/^(girl|boy)/.exec(o.name)?.[0]||/^(girl|boy)/.exec(o.parent?.name||'')?.[0]
   o.visible=!side||side===who
   if(colors[o.material.name])o.material.color.set(colors[o.material.name])
   o.material.userData.dye?.(worn.hair,who);if(/^skin/.test(o.material.name))o.material.color.set(worn.skin||'#ffffff').multiply(SKIN);if(/^brow/.test(o.material.name))o.material.color.set(worn.hair||(girl?0x805e3d:0x3d281a)).multiplyScalar(worn.hair?.55:1)
  }
 }

 // Rotate a joint by a world-space quaternion.
 function turn(bone,world){bone.parent.getWorldQuaternion(q3);bone.quaternion.premultiply(q3).premultiply(world).premultiply(q3.invert());bone.updateMatrixWorld(true)}
 function reach(leg,target){
  const hip=leg.thigh.getWorldPosition(va).clone(),knee=leg.shin.getWorldPosition(vb).clone(),ankle=leg.foot.getWorldPosition(vc).clone()
  const {a,b}=leg,d=clamp(hip.distanceTo(target),.16,(a+b)*.996)
  const now=knee.clone().sub(hip).angleTo(ankle.clone().sub(knee)),want=Math.PI-Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1))
  const axis=X.clone().applyQuaternion(leg.thigh.getWorldQuaternion(q))
  turn(leg.shin,q2.setFromAxisAngle(axis,want-now))
  leg.foot.getWorldPosition(vc)
  turn(leg.thigh,q2.setFromUnitVectors(vc.sub(hip).normalize(),vb.copy(target).sub(hip).normalize()))
 }

 let angle=0,phase=0,travel=0,lean=0,bank=0,look=0,drop=0,puff=0,seat=0
 const old=new T.Vector3(),vel=new T.Vector3(),acc=new T.Vector3(),head=new T.Vector3(),headV=new T.Vector3()
 function pose(s){
  const {x,y,z,vx,vz,ice,drift,ride,slope,dt,t,yaw,snap,sample,stamp,sink,climb,stuck,normal,air=0,steer=0,act:doing=null,seatTo=null,lift=0,back=0}=s
  if(!rig)return
  const speed=Math.hypot(vx,vz),{legs,actions,bones,weights}=rig
  if(snap){angle=yaw;vel.set(vx,0,vz);acc.set(0,0,0);lean=bank=look=drop=0;for(const n in weights)weights[n]=0;weights[ride&&!(seatTo<1)?'ride':'idle']=1}
  // ---- facing and momentum ----
  const target=s.spin?angle:ride?(s.heading??yaw):s.face!=null?s.face:speed>.18?Math.atan2(-vx,-vz):angle,diff=wrapAngle(target-angle)
  const rate=ride?20:ice?5:7+3*Math.min(1,speed/3)
  if(!snap)angle=wrapAngle(angle+diff*(1-Math.exp(-rate*dt)))
  if(s.spin)angle=wrapAngle(angle+s.spin*dt)
  const sa=Math.sin(angle),ca=Math.cos(angle)
  if(dt>0){va.set((vx-vel.x)/dt,0,(vz-vel.z)/dt).clampLength(0,9);acc.lerp(va,1-Math.exp(-9*dt));vel.set(vx,0,vz)}
  const push=-(acc.x*sa+acc.z*ca)
  lean=damp(lean,ride?0:clamp(push*.020,-.13,.15),7,dt);bank=damp(bank,ride?0:clamp(-diff*speed*.10,-.17,.17),7,dt);look=damp(look,clamp(diff*.8,-.7,.7),8,dt)
  // ---- clip weights share one gait phase so blends never scissor the legs ----
  const go=ride&&!(seatTo<.02)||stuck||seatTo>.02&&!ride?0:smoothstep(speed,.06,.75),run=smoothstep(speed,GAIT.walk.speed+.25,GAIT.run.speed-.3)
  const want={idle:0,walk:0,run:0,deep:0,ice:0,ride:0,push:0,wait:0}
  const effort=stuck&&climb>s.lastClimb+1e-5
  if(seatTo!=null){const on=seatTo>.02?1:0;want.ride=on;want[ride?'run':'idle']=1-on}
  else if(ride)want.ride=1
  else if(sink>.12){want.push=effort?1:0;want.wait=effort?0:1}
  else if(ice){want.ice=.35+.65*smoothstep(speed,.2,1.2)*1;want.idle=1-want.ice;if(s.input){want.walk=.35*want.ice;want.ice*=.65}}
  else{want.idle=1-go;const moving=go;if(drift)want.deep=moving;else{want.run=moving*run;want.walk=moving*(1-run)}}
  const wadeRun=drift?0:run
  let sum=0;for(const n in weights){weights[n]=snap?weights[n]:damp(weights[n],want[n],ride?9:8,dt);sum+=weights[n]}
  const gaitW=(weights.walk+weights.run+weights.deep)/sum,dw=weights.deep/(weights.walk+weights.run+weights.deep+1e-6)
  const slow=clamp(speed/GAIT.walk.speed,.45,1)
  const stride=lerp(lerp(GAIT.walk.stride*lerp(.55,1,slow),GAIT.run.stride*clamp(speed/GAIT.run.speed,.75,1.1),wadeRun),GAIT.deep.stride,dw)
  const stance=lerp(lerp(GAIT.walk.stance,GAIT.run.stance,wadeRun),GAIT.deep.stance,dw)
  if(go<.02&&gaitW<.05)phase=0
  phase=(phase+dt*speed/stride*(ice?.45:1))%1
  for(const n in actions){
   const a=actions[n];a.setEffectiveWeight(weights[n]/sum)
   a.time=n==='walk'||n==='run'||n==='deep'?phase*a.getClip().duration:(t*.001*(n==='push'?.9:1))%a.getClip().duration
  }
  act.before();rig.mixer.update(0);act.after();if(doing)act.body(doing)
  // ---- body placement ----
  seat=damp(seat,ride?1:0,ride?14:6,dt);if(snap)seat=ride?1:0;if(seatTo!=null)seat=seatTo
  // The seated origin drops so the hips rest in the well, just behind centre.
  wrap.position.set(x+sa*(.13*seat+back),y+SOLE-.50*seat+lift+(seatTo==null?0:ride?-.185*(1-seat):.185*seat),z+ca*(.13*seat+back))
  wrap.rotation.set(0,angle+Math.PI,0,'YXZ')
  if(ride){q.setFromUnitVectors(Y,normal||Y);wrap.quaternion.premultiply(q);wrap.rotateZ(-steer*.13);wrap.position.addScaledVector(va.copy(normal||Y).sub(Y),-.05)}
  if(doing?.lie>0){// Lie along the ground, not along the horizon.
   const n=vc.set(s0(x+sa*.45-.4,z+ca*.45,sample)-s0(x+sa*.45+.4,z+ca*.45,sample),.8,s0(x+sa*.45,z+ca*.45-.4,sample)-s0(x+sa*.45,z+ca*.45+.4,sample)).normalize()
   q.setFromUnitVectors(Y,n);q2.identity().slerp(q,doing.lie);wrap.quaternion.premultiply(q2)
  }
  rig.hips.rotateX(lean);rig.hips.rotateZ(bank);bones.spine.rotateX(lean*.6);bones.neck.rotateY(look*.35);bones.head.rotateY(look*.45)
  if(ride){bones.spine.rotateZ(-steer*.12);bones.chest.rotateZ(-steer*.10);bones.head.rotateZ(steer*.10);bones.head.rotateY(-steer*.22)
   for(const k of ['L','R']){bones['upperarm'+k].rotateZ((k==='L'?1:-1)*air*.9);bones['forearm'+k].rotateX(-air*.35)}}
  if(!ride&&sink<.12&&drift){const up=clamp((sample(x-sa*.3,z-ca*.3)-sample(x+sa*.3,z+ca*.3))/.6,-.5,.5);rig.hips.rotateX(up*.18)}
  else if(!ride&&!ice){const up=clamp((sample(x-sa*.3,z-ca*.3)-sample(x+sa*.3,z+ca*.3))/.6,-.6,.6);rig.hips.rotateX(up*.24)}
  rig.model.updateWorldMatrix(true,true)
  // ---- feet ----
  if(ride||sink>.12||seatTo>.02||s.aloft){for(const l of legs){l.down=false;l.timer=l.u=1;l.lift=0;l.off.set(0,0,0)}drop=damp(drop,0,10,dt)}
  else feet({x,z,dt,snap,sample,stamp,ice,speed,sa,ca,gaitW,stance,go,drift,free:doing?.free||0,hold:!!doing?.pose})
  if(doing?.hands)for(const k of ['L','R'])act.reach(k,doing.hands[k])
  hair(dt,snap,ride,doing?.lie||0)
  rig.face.update(dt,{camera:s.camera||null,head:bones.head,ride,speed,act:!!doing,drift});snowy.value=damp(snowy.value,s.warm?-.06:drift||doing?.lie>.5?.50:.10,s.warm?.5:drift||doing?.lie>.5?.55:.03,dt)
 }

 function sole(leg,sample,pitch,yaw,out){
  // Rigid boot rolling over heel, flat and ball, on the local snow plane.
  const s=Math.sin(yaw),c=Math.cos(yaw),b=leg.ball,g=Math.atan2(sample(b.x-s*.1,b.z-c*.1)-sample(b.x+s*.1,b.z+c*.1),.2),side=Math.atan2(sample(b.x+c*.05,b.z-s*.05)-sample(b.x-c*.05,b.z+s*.05),.1)
  q.setFromAxisAngle(Y,yaw+Math.PI);q.multiply(q2.setFromAxisAngle(X,-clamp(g,-.6,.6)));q.multiply(q2.setFromAxisAngle(Z,-clamp(side,-.35,.35)))
  va.copy(leg.ankle);vb.set(0,0,0);if(pitch<0)vb.copy(leg.heel)
  va.sub(vb).applyAxisAngle(X,pitch).add(vb).applyQuaternion(q)
  out.set(b.x,sample(b.x,b.z),b.z).add(va)
  return q.clone().multiply(q2.setFromAxisAngle(X,pitch))
 }
 function feet({x,z,dt,snap,sample,stamp,ice,speed,sa,ca,gaitW,stance,go,drift,free,hold}){
  const {legs}=rig,moving=go>.25&&!ice,yaw=angle
  let need=0
  for(const leg of legs){
   const u=(phase+(leg.s===1?0:.5))%1
   leg.foot.getWorldPosition(leg.last)
   const fk=leg.last,ball=leg.toe.getWorldPosition(vc).clone(),fwd=va.set(0,0,1).applyQuaternion(leg.foot.getWorldQuaternion(q))
   // World pitch of the animated boot: positive means heel raised.
   const pitch=Math.asin(clamp(-fwd.y,-1,1)),out=yaw-leg.s*-.09
   leg.pitch=pitch
   let plant
   if(snap){leg.down=true;leg.ball.set(ball.x,0,ball.z);leg.yaw=out;leg.timer=1;leg.off.set(0,0,0)}
   if(ice){leg.down=false;leg.ball.set(ball.x,0,ball.z);leg.yaw=out;leg.off.multiplyScalar(Math.exp(-8*dt))
    leg.rot=sole(leg,sample,clamp(pitch,-.1,.25)*gaitW,out,leg.target);leg.target.y=Math.max(leg.target.y,leg.target.y+(gaitW>.1&&u>stance?.03*Math.sin((u-stance)/(1-stance)*Math.PI):0));leg.timer=1;continue}
   if(moving)plant=u<stance
   else{
    const error=Math.hypot(leg.ball.x-ball.x,leg.ball.z-ball.z),other=legs[leg.s===1?1:0]
    if(hold)plant=leg.down||leg.timer>=1
    else if(leg.down)plant=!((error>.075||Math.abs(wrapAngle(leg.yaw-out))>.5)&&other.down)
    else plant=leg.timer>=1
   }
   if(plant&&!leg.down){
    leg.down=true;leg.yaw=out
    // Land where the boot actually is, so contact never snaps.
    leg.ball.set(ball.x+leg.off.x*(1-leg.u),0,ball.z+leg.off.z*(1-leg.u))
    if(speed>.12||leg.stepped)stamp(leg.ball.x+sa*.045,leg.ball.z+ca*.045,yaw,leg.s);leg.stepped=false
   }else if(!plant&&leg.down){leg.down=false;leg.timer=0;leg.stepped=!moving;leg.off.copy(leg.target).sub(fk);leg.lift=moving?0:.055}
   // A sharp turn can leave a planted boot behind; let it go before the leg overstretches.
   if(leg.down&&Math.hypot(leg.ball.x-ball.x,leg.ball.z-ball.z)>.42){leg.ball.x=lerp(leg.ball.x,ball.x,1-Math.exp(-14*dt));leg.ball.z=lerp(leg.ball.z,ball.z,1-Math.exp(-14*dt))}
   if(leg.down){
    const roll=moving?pitch:0;leg.flat=damp(leg.flat??0,roll,moving?40:12,dt)
    leg.rot=sole(leg,sample,clamp(leg.flat,-.35,.95),leg.yaw,leg.target)
    leg.bend=Math.max(0,leg.flat)
   }else{
    leg.timer=Math.min(1,leg.timer+dt/.30);const w=moving?clamp((u-stance)/(1-stance),0,1):leg.timer;leg.u=smoothstep(w,0,1)
    const fade=1-leg.u;leg.target.copy(fk);leg.target.x+=leg.off.x*fade;leg.target.z+=leg.off.z*fade
    const ground=sample(leg.target.x,leg.target.z),here=sample(x,z)
    const free=fk.y-(wrap.position.y-SOLE)+here+leg.off.y*fade*.5+leg.lift*Math.sin(Math.PI*w)
    const floor=ground+leg.ankle.y+(moving?.028*Math.sin(Math.PI*w):0)+Math.max(0,leg.pitch)*.075
    leg.target.y=Math.max(free,floor)
    if(drift){const cover=s0(leg.target.x,leg.target.z,sample);leg.target.y=Math.max(leg.target.y,cover+(.10+leg.ankle.y)*Math.sin(Math.PI*w)*gaitW+(1-gaitW)*floor*0)}
    leg.rot=leg.foot.getWorldQuaternion(new T.Quaternion());leg.flat=leg.pitch;leg.bend=0
   }
   // Lying down or sitting: the legs leave their footholds and are planted afresh on the way up.
   if(free>0){
    leg.foot.getWorldPosition(vb);leg.target.lerp(vb,free);leg.rot.slerp(leg.foot.getWorldQuaternion(q),free);leg.bend*=1-free
    if(free>.3){leg.down=true;leg.ball.set(ball.x,0,ball.z);leg.yaw=out;leg.off.set(0,0,0);leg.timer=1;leg.flat=0}
   }
   const hip=leg.thigh.getWorldPosition(vb),flat=Math.hypot(hip.x-leg.target.x,hip.z-leg.target.z),max=(leg.a+leg.b)*.992
   if((leg.down||!moving)&&free<.05)need=Math.max(need,hip.y-leg.target.y-Math.sqrt(Math.max(.01,max*max-flat*flat)))
  }
  // Lower the pelvis just enough for the supporting leg, then solve both.
  // One bad number here would stay for good and take the whole child out of sight, so it never gets to stay.
  if(!Number.isFinite(need+drop)){need=drop=0;for(const l of legs){l.down=true;l.timer=l.u=1;l.lift=l.flat=l.bend=0;l.off.set(0,0,0);l.toe.getWorldPosition(l.ball);l.foot.getWorldPosition(l.target);l.foot.getWorldQuaternion(l.rot)}}
  drop=snap?need:need>drop?damp(drop,need,30,dt):damp(drop,need,9,dt)
  wrap.position.y-=clamp(drop,0,.22);rig.model.updateWorldMatrix(true,true)
  for(const leg of legs){
   reach(leg,leg.target)
   leg.foot.parent.getWorldQuaternion(q);leg.foot.quaternion.copy(q.invert().multiply(leg.rot));
   if(leg.down)leg.toe.rotation.set(-leg.bend,0,0)
   leg.foot.updateMatrixWorld(true)
  }
 }
 const s0=(x,z,sample)=>sample.cover?sample.cover(x,z):sample(x,z)

 // Braids are damped pendulums that rest on the jacket and pack straps.
 function hair(dt,snap,ride,lie=0){
  const {bones,braids}=rig;bones.head.getWorldPosition(va)
  if(snap||dt<=0){head.copy(va);headV.set(0,0,0);for(const b of braids)b.x=b.z=b.vx=b.vz=0;if(snap)return}
  const v=vb.copy(va).sub(head).divideScalar(Math.max(dt,1e-3)),a=v.clone().sub(headV).divideScalar(Math.max(dt,1e-3)).clampLength(0,40);headV.copy(v);head.copy(va)
  bones.head.getWorldQuaternion(q);a.applyQuaternion(q2.copy(q).invert())
  const hp=Math.asin(clamp(-vc.set(0,0,1).applyQuaternion(q).y,-1,1)),cp=Math.asin(clamp(-vc.set(0,0,1).applyQuaternion(bones.chest.getWorldQuaternion(q)).y,-1,1)),roll=Math.asin(clamp(vc.set(1,0,0).applyQuaternion(bones.head.getWorldQuaternion(q)).y,-1,1))
  const rest=clamp(Math.max(cp-hp,-hp),-.1,.8)*(1-lie),steps=Math.max(1,Math.ceil(dt/.012)),h=dt/steps
  for(const b of braids)for(let i=0;i<steps;i++){
   b.vx+=(-90*(b.x-rest)-9*b.vx+a.z*3.2-Math.max(0,a.y)*.25)*h;b.vz+=(-90*(b.z+roll*.7*(1-lie)-(b===braids[0]?.5:-.5)*lie)-9*b.vz-a.x*3.0)*h
   b.x+=b.vx*h;b.z+=b.vz*h
   if(b.x<rest-.04){b.x=rest-.04;b.vx=Math.abs(b.vx)*.2}
   b.x=Math.min(b.x,1.1);b.z=clamp(b.z,-.6,.6)
  }
  for(const b of braids){b.root.rotation.set(b.x*.45,0,b.z*.35);b.chain.forEach((c,i)=>c.rotation.set(b.x*(.25+.05*i),0,b.z*.27))}
  puff=damp(puff,clamp(headV.y*-.012,-.014,.014),18,dt);bones.pack.position.y=(bones.pack.userData.y??=bones.pack.position.y)+puff
 }
 // The whole world has moved by d; nothing about the pose changes.
 function shift(d){wrap.position.add(d);head.add(d);if(rig)for(const l of rig.legs)for(const v of [l.ball,l.target,l.last]){v.x+=d.x;v.z+=d.z;if(v!==l.ball)v.y+=d.y}}
 return {wrap,choose,wear(f){outfit=f;choose(girl)},pose,shift,get act(){return act},get pack(){return pack},get ready(){return !!rig},get rig(){return rig},get phase(){return phase},get angle(){return angle}}
}
