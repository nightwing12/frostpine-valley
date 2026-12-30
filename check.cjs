// Smoke tests in installed Microsoft Edge. Independent parts run two at a time:
//   node check.cjs            every part
//   node check.cjs hills play only those parts
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(require.resolve('./index.html')).href

// One branch of the forest path, there and back.
async function trail(page,branch){
  await page.evaluate(()=>quiet())
  // On foot from area to area: along the shared lane, over the handover and out at the other end, with no white-out.
  const go=(a,b)=>page.evaluate(([a,b])=>{const g=frostpine,first=g.way(a,b);let jump=0,far=0,last=null;const watch=()=>{const s=g.get(),r=g.rig().rig.model.parent.position;if(last&&last[2]===g.runs.current)jump=Math.max(jump,Math.hypot(s.x-last[0],s.z-last[1]));far=Math.max(far,Math.hypot(s.x-r.x,s.z-r.z));last=[s.x,s.z,g.runs.current]}
   const there=stroll(first,watch),now=g.runs.current,on=stroll(g.way(b,a).reverse().slice(2),watch);return {there,now,on,jump,far,veiled:window.veiled||0,missed:window.missed}},[a,b]).then(r=>{assert.ok(r.now===b&&r.on&&r.jump<.5&&r.far<.6,a+' to '+b+' '+JSON.stringify(r));assert.equal(r.veiled,0,'no white-out on foot')})
  if(!branch){assert.ok(await page.evaluate(()=>stroll([[6,17.5],[16,18.4]])),'reaches the trail from the start');await go(0,3)}
  else await page.evaluate(()=>{const g=frostpine,[x,z]=g.PATHS[1].at(-9);g.arrive({to:3,arrive:[x,z,0],say:''});step()})
  {
   const seen=await page.evaluate(b=>{const g=frostpine,s=g.get(),end=g.way(3,b+1)[0],leg=[...(b?[...g.PATHS[1]].reverse():g.PATHS[0]).filter(p=>b?p[1]>s.z+1:p[1]<s.z-1),...g.PATHS[b+1].filter(p=>p[1]>end[1]+2)];const met=new Set(),ok=stroll(leg.filter((_,i)=>i%9===8),()=>g.wild.subjects().forEach(a=>Math.hypot(a.x-g.get().x,a.z-g.get().z)<30&&met.add(a.key)));return {ok,met:[...met],missed:window.missed}},branch)
   assert.ok(seen.ok,'the forest path can be walked '+JSON.stringify(seen));assert.ok(seen.met.length>=2,'animals live along it '+seen.met);await go(3,branch+1)
   const locked=await page.evaluate(()=>{const g=frostpine,s=g.runs.run.start;g.arrive({to:g.runs.current,arrive:[s[0],s[1]+.6,0],say:''});step();step();onkeydown({code:'KeyE'});step();step();return {ride:g.get().ride,open:g.runs.unlocked(g.runs.current)}});assert.deepEqual(locked,{ride:false,open:false},'a locked hill can be visited but not ridden')
   await page.evaluate(()=>{const g=frostpine,[a,b]=g.way(g.runs.current,3)[0];g.arrive({to:g.runs.current,arrive:[a,b,0],say:''});step()});await go(branch+1,3)
  }
}

const parts={
 async controls(page){
  assert.equal(await page.evaluate(()=>step()),'Snow meadow')
  assert.equal(await page.evaluate(()=>frostpine.state.model),'rigged','the Blender explorer must load over file://')
  assert.equal(await page.evaluate(()=>frostpine.state.error),null)
  await page.screenshot({path:'test.jpg'})
  for(const id of ['boy','girl']){
   const button=page.locator('[data-id='+id+']')
   await button.click()
   assert.equal(await button.getAttribute('aria-pressed'),'true')
   assert.deepEqual(await page.evaluate(id=>{step();const other=id==='girl'?'boy':'girl',shown=w=>frostpine.rig().rig.parts.filter(o=>o.name.startsWith(w)).map(o=>o.visible);return [shown(id).every(Boolean),shown(other).some(Boolean)]},id),[true,false])
  }
  await page.click('body>button')
  assert.equal(await page.evaluate(()=>step()),'Hilltop')
  await page.keyboard.press('Space')
  assert.equal(await page.evaluate(()=>step()),'Tubing run')
  await page.evaluate(()=>{for(let i=0;i<8;i++)step()})
  await page.screenshot({path:'ride.jpg'})
  await page.setViewportSize({width:160,height:100})
  await page.evaluate(()=>window.connected=true)
  for(const id of ['Xbox','DualSense']){
   await page.evaluate(id=>pad.id=id,id)
   assert.equal(await page.evaluate(()=>step(1)),'Snow meadow')
   assert.equal(await page.evaluate(()=>step(3)),'Hilltop')
   assert.equal(await page.evaluate(()=>step(0)),'Tubing run')
  }
 },
 async journey(page){
  const j=await page.evaluate(()=>{
   quiet();connected=true;const out=[]
   const until=(want,button,max)=>{for(let i=0;i<max;i++)if(step(button)===want)return true;return false}
   for(let i=0;i<130;i++)step();out.push(step())
   step(1);pad.axes=[-.55,-1,0,0];out.push(until('Frozen pond',7,160))
   const ice=frostpine.get();pad.axes=[0,0,0,0];step();step();const glide=frostpine.get();out.push(Math.hypot(glide.x-ice.x,glide.z-ice.z)>.1)
   step(1);pad.axes=[.5,-1,0,0];out.push(until('Deep snow',7,160));out.push(until('Snow pocket',7,200))
   pad.axes=[0,0,0,0];for(let i=0;i<20;i++)step();out.push(step())
   out.push(until('Deep snow',0,80));return out
  })
  assert.deepEqual(j,['Snow meadow',true,true,true,true,'Snow pocket',true])
  // Boots that carry weight must stay put while the child walks past them.
  const slip=await page.evaluate(()=>{
   step(1);pad.axes=[0,-1,0,0];for(let i=0;i<40;i++)step();let worst=0,n=0,at={}
   for(let i=0;i<120;i++){now-=50-1000/60;step();for(const l of frostpine.rig().rig.legs){const p=[l.ball.x,l.ball.z];if(l.down&&at[l.k]){worst=Math.max(worst,Math.hypot(p[0]-at[l.k][0],p[1]-at[l.k][1]));n++}at[l.k]=l.down?p:null}}
   return {worst,n}})
  assert.ok(slip.n>60&&slip.worst<.02,'planted boots slipped '+JSON.stringify(slip))
 },
 async hills(page){
  assert.equal(await page.evaluate(()=>{quiet();step();frostpine.visit(1);step();return frostpine.runs.current}),0,'Pine Ridge starts locked')
  const ride=()=>page.evaluate(()=>{
   const g=frostpine;g.visit(g.runs.current);onkeydown({code:'Space'});step();if(!g.get().ride)return null;let air=0,n=0,far=0
   while(g.get().ride&&n++<4000){const s=g.get(),R=g.runs.run,v=Math.hypot(s.vx,s.vz),z=s.z+4+v*.45,tx=R.cx(z)-s.x,tz=z-s.z,c=(s.vx*tz-s.vz*tx)/(v*Math.hypot(tx,tz)+1e-6);connected=true;pad.axes[0]=-Math.max(-1,Math.min(1,-c*3));if(g.sled.air)air++;far=Math.max(far,Math.abs(s.x-R.cx(s.z)));step()}
   pad.axes[0]=0;return {done:!g.get().ride,seconds:n*.05,air:air*.05,far,rides:g.runs.rides().slice(),open:[0,1,2].map(g.runs.unlocked)}})
  const length=[]
  for(let hill=0;hill<2;hill++){
   for(let k=1;k<=5;k++){const r=await ride();assert.ok(r?.done,'ride finishes');assert.equal(r.rides[hill],k);assert.equal(r.open[hill+1],k===5,'opens on the fifth ride');length[hill]=r.seconds}
   await page.evaluate(h=>{frostpine.visit(h);step()},hill+1);assert.equal(await page.evaluate(()=>frostpine.runs.current),hill+1)
  }
  const last=await ride();assert.ok(last.done&&last.air>2&&last.far<9,JSON.stringify(last));length[2]=last.seconds
  assert.ok(length[1]>length[0]*1.5&&length[2]>length[1]*1.8,'each hill is longer '+length)
  await page.reload();await page.waitForFunction('window.frostpine');await page.evaluate(()=>frostpine.ready)
  assert.deepEqual(await page.evaluate(()=>[0,1,2].map(frostpine.runs.unlocked)),[true,true,true],'unlocks are remembered')
  return length.map(n=>n.toFixed(1)+' s').join(' / ')
 },
 // Getting on the tube: it waits where the ride begins, and neither it, the child nor the camera ever jumps.
 async boarding(page){
  for(const [dx,dz] of [[0,0],[1.6,.9],[-1.2,1.9],[.9,-1.8]]){
   const r=await page.evaluate(([dx,dz])=>{quiet();const g=frostpine;g.visit(0);step();const [sx,sz]=g.runs.run.start;g.arrive({to:0,arrive:[sx+dx,sz+dz,Math.PI-.8*Math.sign(dx)],say:''});for(let i=0;i<20;i++){now-=50-1000/60;step()}
    const rig=g.rig().rig,at=()=>[g.tube.position.clone(),rig.hips.getWorldPosition(g.tube.position.clone()),g.camera.position.clone()],out={tube:0,child:0,camera:0,wait:0};let was=at(),n=0;onkeydown({code:'Space'});onkeyup({code:'Space'})
    while(n++<600){now-=50-1000/60;step();const p=at();['tube','child','camera'].forEach((k,i)=>out[k]=Math.max(out[k],p[i].distanceTo(was[i])));was=p;if(!g.get().ride)out.wait++;else if((out.riding=(out.riding||0)+1)>70)break}return out},[dx,dz])
   assert.ok(r.riding>70&&r.wait<270,JSON.stringify(r));assert.ok(r.tube<.09&&r.child<.13&&r.camera<.14,'nothing jumps on boarding '+JSON.stringify([dx,dz,r]))
  }
 },
 // A snowman in the lane is smashed: it slows the tube, falls to pieces, and the pieces come to rest on the snow.
 // Deep snow lies in every outdoor area, clear of the trails, and children wade, sink and climb out there too.
 async drifts(page){
  const r=await page.evaluate(()=>{quiet();const g=frostpine,out={count:g.drifts.map(l=>l.length),walked:[]};
   for(const i of [3,1,2,5]){const o=g.drifts[i].find(o=>!o.pocket),run=(n)=>{let l;for(let k=0;k<n;k++){now-=50-1000/30;l=step()}return l}
    g.arrive({to:i,arrive:[o.x,o.z+o.far+1.2,0],say:''});const start=run(8),k=g.keys();k.KeyW=1;let label='',low=0,slow=9,y0=g.runs.height(o.x,o.z)
    for(let q=0;q<260&&label!=='Deep snow';q++)label=run(1);run(26);const s=g.get();slow=Math.hypot(s.vx,s.vz);for(let a=-.5;a<=.5;a+=.05)for(let b=-.2;b<=1;b+=.05)low=Math.min(low,g.field.read(s.x+a,s.z+b));k.KeyW=0;out.walked.push([i,label,+slow.toFixed(2),+low.toFixed(3),+(y0-g.runs.height(o.x,o.z+o.far+1)).toFixed(2)])}
   const p=g.drifts[3].find(o=>o.pocket);g.arrive({to:3,arrive:[p.x,p.z,0],say:''});for(let q=0;q<60;q++)step();out.sunk=g.get().sink;const k=g.keys();k.Space=1;for(let q=0;q<200;q++)step();k.Space=0;for(let q=0;q<30;q++)step();out.free=g.get().sink;return out})
  assert.ok(r.count[0]>=3&&r.count[3]>=20&&[1,2,5].every(i=>r.count[i]>=3),JSON.stringify(r));for(const [i,label,speed,low] of r.walked)assert.ok(label==='Deep snow'&&speed<1.2&&low<-.10,'wading in area '+i+' '+JSON.stringify(r))
  assert.ok(r.sunk>.5&&r.free<.1,'sinks into a pocket in the forest and climbs out '+JSON.stringify(r));return 'drifts per area '+r.count.join('/')
 },
 async smash(page){
  const r=await page.evaluate(()=>{quiet();const g=frostpine,p=g.play;g.visit(0);step();const z=-16;p.build(14,z,Math.PI);const out={men:p.men.length};onkeydown({code:'Space'});let last=null,n=0
   while(n++<2500){now-=50-1000/60;const s=g.get(),v=Math.hypot(s.vx,s.vz),before=p.men.length;step();if(before&&!p.men.length){const w=g.get();out.before=v;out.after=Math.hypot(w.vx,w.vz);out.gap=Math.abs(w.z-z)}if(!g.get().ride)break}
   for(let i=0;i<600&&p.wreck.active;i++){now-=50-1000/60;step()}
   const all=p.wreck.pieces();out.left=p.men.length;out.pieces=all.length;out.hard=all.filter(b=>b.kind).length;out.rest=!p.wreck.active;out.off=Math.max(...all.map(b=>Math.abs(b.p.y-g.runs.height(b.p.x,b.p.z))));out.spread=Math.max(...all.map(b=>Math.hypot(b.p.x-14,b.p.z-z)));out.bad=all.filter(b=>!Number.isFinite(b.p.x+b.p.y+b.p.z)).length;out.done=!g.get().ride;return out})
  assert.equal(r.men,1);assert.equal(r.left,0,JSON.stringify(r));assert.ok(r.gap<1.4&&r.after<r.before*.9&&r.after>1,'it costs speed '+JSON.stringify(r));assert.ok(r.pieces>30&&r.hard===14&&r.rest&&!r.bad&&r.off<.35&&r.spread>1.5,JSON.stringify(r));assert.ok(r.done,'and the ride goes on to the end')
  return r.pieces+' pieces, '+r.before.toFixed(1)+' to '+r.after.toFixed(1)+' m/s'
 },
 async play(page){
  const r=await page.evaluate(()=>{
   quiet();const g=frostpine,p=g.play,k=g.keys(),out={},run=(n,f)=>{for(let i=0;i<n;i++){if(f?.(i))return true;now-=50-1000/30;step()}return false}
   const lowest=(x,z,r)=>{let m=0;for(let a=-r;a<=r;a+=.05)for(let b=-r;b<=r;b+=.05)m=Math.min(m,g.field.read(x+a,z+b));return m}
   run(5);const s=g.get();onkeydown({code:'KeyG'});run(12);out.angelStarts=p.act;out.angelEnds=run(600,()=>!p.act)
   out.packBack=!g.rig().pack.off;out.print=lowest(s.x,s.z+.9,.5);out.wings=[-1,1].map(q=>lowest(s.x+q*.42,s.z+.75,.08))
   onkeydown({code:'KeyQ'});out.scooped=run(120,()=>p.mode==='hold');onkeydown({code:'KeyQ'});out.thrown=run(60,()=>p.flying.length===1);out.landed=run(150,()=>!p.flying.length);run(40)
   onkeydown({code:'KeyC'});out.rolling=run(140,()=>p.mode==='roll');const small=p.ball.r;k.KeyW=1;const grown=run(1500,i=>{k.KeyD=i%200>100?1:0;k.ArrowRight=1;return p.ball?.r>.27});out.grew=grown&&p.ball.r>small*2.5
   k.KeyW=k.KeyD=k.ArrowRight=0;run(5);onkeydown({code:'KeyQ'});run(3);out.tooBig=p.mode
   for(let tier=0;tier<3;tier++){
    if(tier){run(120,()=>!p.busy);onkeydown({code:'KeyC'});run(140,()=>p.mode==='roll');p.ball.r=[0,.23,.17][tier];run(3)}
    onkeydown({code:'KeyE'});run(400,()=>p.men[0]?.balls.length===tier+1);run(120,()=>!p.busy)}
   out.tiers=p.men[0]?.balls.length;out.sizes=p.men[0]?.balls.every((b,i,a)=>!i||b.r<a[i-1].r)
   for(let i=0;i<6;i++){onkeydown({code:'KeyE'});run(400,()=>p.men[0].face===i+1);run(60,()=>!p.busy)}
   out.face=p.men[0]?.face;out.pieces=p.men[0]?.group?.children.length;const m=p.men[0],bits=m.group.children;out.top=bits.at(-1).position.y-m.balls[2].mesh.position.y;out.wide=0;for(const b of bits.slice(-3,-1)){b.geometry.computeBoundingBox();const v=b.geometry.boundingBox.max.clone().applyMatrix4(b.matrix);out.wide+=Math.abs(v.x)}return out})
  assert.equal(r.angelStarts,'angel');assert.ok(r.angelEnds&&r.packBack,'angel finishes and the pack goes back on');assert.ok(r.print<-.05&&r.wings.every(d=>d<-.03),'the angel stays pressed in the snow '+JSON.stringify(r))
  assert.ok(r.scooped&&r.thrown&&r.landed,'snowball '+JSON.stringify(r));assert.ok(r.rolling&&r.grew,'the ball grows as it rolls '+JSON.stringify(r));assert.equal(r.tooBig,'roll','a big ball cannot be picked up or thrown')
  assert.equal(r.tiers,3);assert.ok(r.sizes);assert.equal(r.face,6);assert.equal(r.pieces,14,'carrot, two eyes, five smile pieces, three buttons, two arms, a hat')
  assert.ok(r.top>.05&&r.wide>.7,'hat on top, arms out to the sides '+JSON.stringify(r))
 },
 async bunny(page){
  const r=await page.evaluate(async()=>{
   quiet();const g=frostpine;await g.bunny.ready;let closest=99,wet=0,moved=0,px=g.bunny.data.x,pz=g.bunny.data.z
   for(let i=0;i<2400;i++){const s=g.get(),b=g.bunny.data,k=g.keys();const to=Math.atan2(s.x-b.x,s.z-b.z);connected=true;const d=Math.atan2(Math.sin(to-s.yaw),Math.cos(to-s.yaw));pad.axes=[-Math.sin(d),-Math.cos(d),0,0];now-=50-1000/30;step(7);closest=Math.min(closest,b.distance??99);if(!g.meadow(b.x,b.z))wet++;moved+=Math.hypot(b.x-px,b.z-pz);px=b.x;pz=b.z}
   return {closest,wet,moved}})
  assert.ok(r.closest>1.2,'nobody can catch the bunny '+JSON.stringify(r));assert.equal(r.wet,0,'it keeps to open snow');assert.ok(r.moved>20)
  return 'closest approach '+r.closest.toFixed(2)+' m in 80 s of chasing'
 },
 trails:page=>trail(page,0),
 trailsPeak:page=>trail(page,1),
 // The child is always there: after a ride, off the ice, out of deep snow, whatever the first step of the day was.
 async body(page){
  for(const how of ['ride','ice','snow']){
   const r=await page.evaluate(how=>{quiet();const g=frostpine,out={how,bad:0,n:0},rig=g.rig().rig,look=()=>{out.n++;for(const o of [rig.model,...rig.legs.map(l=>l.foot)])if(!o.matrixWorld.elements.every(Number.isFinite))out.bad++},run=(n,k)=>{for(let i=0;i<n;i++){g.keys().KeyW=k;now-=50-1000/30;step();look()}g.keys().KeyW=0};step()
    if(how==='ride'){g.runs.demo=true;g.visit(0);onkeydown({code:'Space'});onkeyup({code:'Space'});step();for(let i=0;i<3000&&g.get().ride;i++){step();look()}out.done=!g.get().ride;run(60,0);run(60,1)}
    if(how==='ice'){g.arrive({to:0,arrive:[-9,0,0],say:''});run(240,1);out.done=!g.get().ice}
    if(how==='snow'){g.arrive({to:0,arrive:[5,9.8,0],say:''});for(let i=0;i<200&&!g.get().stuck;i++)run(1,1);const deep=g.get().sink;run(24,0);out.sunk=g.get().sink;const z=g.get().z;g.keys().Space=1;run(100,0);g.keys().Space=0;out.done=!g.get().stuck&&g.get().sink<.05&&out.sunk>.8;out.moved=z-g.get().z;run(70,0);void deep}
    return out},how)
   assert.ok(r.done&&r.n>100,JSON.stringify(r));assert.equal(r.bad,0,'the child never drops out of sight '+JSON.stringify(r));if(how==='snow')assert.ok(r.moved>.3,'climbs out onto the snow ahead '+JSON.stringify(r))
   await page.reload();await page.waitForFunction('window.frostpine');await page.evaluate(()=>frostpine.ready)
  }
 },
 async secret(page){
  const r=await page.evaluate(()=>{quiet();const g=frostpine,out={};onkeydown({code:'Digit6'});step();out.hidden=g.runs.current===0&&[...document.querySelectorAll('#runs button')].at(-1).hidden;g.arrive(g.TRAILS[0][1]);step();stroll([...g.PATHS[0].filter((p,i)=>p[1]<84&&p[1]>20&&i%9===8)])
   const d=g.wild.moose.data;let near=99,waited=0,i=0,told=false;const walk=n=>stroll(()=>[d.x,d.z],()=>{const p=g.get(),l=Math.hypot(p.x-d.x,p.z-d.z);near=Math.min(near,l);told||=document.body.textContent.includes('want you to follow')},n)
   walk(60);const a=[d.x,d.z];for(let k=0;k<700;k++){now-=50-1000/30;step()}const b=[d.x,d.z];for(let k=0;k<200;k++){now-=50-1000/30;step()}out.waits=Math.hypot(d.x-b[0],d.z-b[1])<.5;out.a=a;out.b=b;out.waitState=d.state
   walk(2600);out.near=near;out.told=told;out.end=[g.get().x-1700,g.get().z,d.x-1700,d.z,d.guide?.i];if(g.runs.current===3)stroll(g.way(3,5));out.leaving=g.runs.current===5&&!window.veiled;return out})
  assert.ok(r.hidden,'nothing gives it away '+JSON.stringify(r));assert.ok(r.told&&r.waits&&r.near>.6,'the moose leads and waits '+JSON.stringify(r));assert.ok(r.leaving,'following the moose finds the way '+JSON.stringify(r))
  for(let i=0;i<200&&await page.evaluate(()=>frostpine.runs.current!==5||!!frostpine.get().between);i++)await page.waitForTimeout(50)
  assert.deepEqual(await page.evaluate(()=>{step();return [frostpine.runs.current,frostpine.runs.unlocked(5),frostpine.runs.unlocked(1)]}),[5,true,false],'discovered, and open at once')
  await page.reload();await page.waitForFunction('window.frostpine');await page.evaluate(()=>frostpine.ready);assert.ok(await page.evaluate(()=>{quiet();step();onkeydown({code:'Digit6'});step();return frostpine.runs.current===5}),'remembered, with its own key')
 },
 async mountain(page){
  const r=await page.evaluate(()=>{quiet();const g=frostpine;step();g.runs.discover();g.visit(5);onkeydown({code:'Space'});step();let n=0,far=0,air=0,bad=0,hops=0,up=false;const R=g.RUNS[5];connected=true
   while(g.get().ride&&n++<7000){const s=g.get(),v=Math.hypot(s.vx,s.vz),z=s.z+4+v*.45,tx=R.cx(z)-s.x,tz=z-s.z,c=(s.vx*tz-s.vz*tx)/(v*Math.hypot(tx,tz)+1e-6);pad.axes[0]=-Math.max(-1,Math.min(1,-c*3));far=Math.max(far,Math.abs(s.x-R.cx(s.z)));if(g.sled.air)air++;if(g.sled.air&&!up)hops++;up=g.sled.air;if(!Number.isFinite(s.x+s.z))bad++;step()}
   const T=g.RUNS[2];return {drift:Math.abs(g.field.uniforms.uGrid.value.x*R.cell-1)*(R.z1-R.z0),done:!g.get().ride,seconds:n*.05,far,air:air*.05,hops,bad,ratio:(R.finish-R.start[1])/(T.finish-T.start[1]),rides:g.runs.rides()[5]}})
  assert.ok(r.drift<.001,'the snow around the tube lines up with the hillside to the very bottom '+r.drift);assert.ok(r.done&&!r.bad&&r.far<9&&r.rides===1,JSON.stringify(r));assert.ok(r.ratio>=2&&r.seconds>95,'two to three times Thunder Peak '+JSON.stringify(r));assert.ok(r.hops<=17&&r.air>6,'flies off the jumps and stays down in between '+JSON.stringify(r));return r.seconds.toFixed(0)+' s ride, '+r.ratio.toFixed(1)+' times as long as Thunder Peak'
 },
 async animals(page){
  const r=await page.evaluate(async()=>{quiet();const g=frostpine,out={};await g.wild.ready;for(const to of [0,3]){g.arrive({...g.TRAILS[to?0:3][to?1:0]});step()
    for(const name of ['buck','doe','elk','moose','fox','red']){const b=g.wild[name],d=b.data;if(!d.present)continue;let near=99,high=0,bad=0,far=0,x0=d.x,z0=d.z;const s=g.get();stroll(()=>[d.x,d.z],()=>{const p=g.get(),up=b.wrap.position.y-g.runs.height(p.x,p.z),l=Math.hypot(p.x-d.x,p.z-d.z);if(l<near&&up<1){near=l;high=up};if(!Number.isFinite(d.x+d.z))bad++;far=Math.max(far,Math.hypot(d.x-x0,d.z-z0))},500);out[to+name]={kind:d.kind,near:+near.toFixed(2),high:+high.toFixed(2),far:+far.toFixed(1),bad}}}return out})
  const all=Object.values(r);assert.ok(all.length>=5,'animals are out '+JSON.stringify(r));for(const a of all){assert.equal(a.bad,0);assert.ok(a.near>.45,'nobody walks through an animal '+JSON.stringify(r))}
  return Object.entries(r).map(([k,a])=>k+' '+a.near).join(', ')
 },
 // Chased hard, then left alone: no joint may snap from one frame to the next, planted feet stay put and legs reach the snow.
 async gaits(page){
  const r=await page.evaluate(async()=>{quiet();const g=frostpine,out={};await g.wild.ready;g.arrive({...g.TRAILS[0][1]});step()
   for(const name of ['buck','elk','moose','fox']){const b=g.wild[name],d=b.data,s=g.get(),T=d.tall*b.wrap.scale.x;d.guide=null;b.place(s.x,s.z-6,0);const o=out[name]={snap:0,slip:0,short:0,top:0,steps:0,run:0},prev={},spin={};let t=1000,ran=0
    for(let i=0;i<900;i++){const chase=i>60&&i<420,q={x:chase?d.x-Math.sin(d.angle)*4:d.x+200,z:chase?d.z-Math.cos(d.angle)*4:d.z,v:chase?4:0},was=b.legs.map(L=>[L.x,L.z,L.swing]);b.update(1/60,t+=1000/60,q);b.wrap.visible=true;o.top=Math.max(o.top,d.speed);if(d.state==='pounce')continue;if(d.gait==='gallop'||d.speed>3)ran++
     b.legs.forEach((L,j)=>{if(!L.swing&&!was[j][2])o.slip=Math.max(o.slip,Math.hypot(L.x-was[j][0],L.z-was[j][1]));if(j===0&&L.swing&&!was[j][2]&&d.speed>3)o.steps++;o.short=Math.max(o.short,L.gap/d.tall)
      L.n.forEach(n=>{const k=n.name,p=prev[k];if(p){const w=p.clone().invert().premultiply(n.mq);if(w.w<0)w.set(-w.x,-w.y,-w.z,-w.w);const a=2*Math.acos(Math.min(1,w.w))*57.3,l=Math.hypot(w.x,w.y,w.z)||1,v=[w.x/l*a,w.y/l*a,w.z/l*a],u=spin[k];if(u&&i>5)o.snap=Math.max(o.snap,Math.hypot(v[0]-u[0],v[1]-u[1],v[2]-u[2]));spin[k]=v}prev[k]=(p||n.mq.clone()).copy(n.mq)})})}
    o.run=ran/60;for(const k in o)o[k]=+o[k].toFixed(3)}return out})
  for(const [k,a] of Object.entries(r)){assert.ok(a.top>4&&a.run>1.5,k+' runs away '+JSON.stringify(r));assert.ok(a.snap<(k==='fox'?85:48),k+' moves without snapping '+JSON.stringify(r));assert.ok(a.slip<.001,k+' feet do not slide');assert.ok(a.short<(k==='fox'?.4:.25),k+' legs reach '+JSON.stringify(r));const beat=a.steps/a.run;assert.ok(beat>(k==='fox'?2:1.1)&&beat<4.5,k+' strides at a natural pace '+beat.toFixed(2))}
  return Object.entries(r).map(([k,a])=>k+' '+a.snap.toFixed(0)+'\u00b0 '+(a.steps/a.run).toFixed(1)+'/s').join(', ')
 },
 async birds(page){
  const r=await page.evaluate(()=>{quiet();const g=frostpine,f=g.flight,out={};g.arrive({...g.TRAILS[0][1]});step();const run=(n,h)=>{for(let i=0;i<n;i++){h?.();now-=50-1000/30;step()}}
   out.out=f.all.filter(b=>b.state!=='away').length;const flew=new Set();run(1500,()=>f.all.forEach(b=>b.state==='fly'&&flew.add(b)));out.flew=flew.size;out.low=Math.min(...f.all.filter(b=>b.state==='perch').map(b=>b.p.y-g.runs.height(b.p.x,b.p.z)))
   out.owl=f.owl.state;const q=f.owl.p.clone();g.arrive({to:3,arrive:[q.x+1.5,q.z+1.5,0],say:''});let left=false;run(60,()=>left||=f.owl.state==='fly');out.left=left||f.owl.p.distanceTo(q)>4
   f.pass();run(3);out.flock=f.flock.filter(b=>b.state==='pass').length;run(500);out.gone=f.flock.every(b=>b.state==='away');return out})
  assert.ok(r.out>=3&&r.flew>=3,'birds flit about '+JSON.stringify(r));assert.ok(r.low>-.05,'none sink into the snow');assert.equal(r.owl,'perch');assert.ok(r.left,'the owl keeps its distance');assert.ok(r.flock>=4&&r.gone,'a flock passes over '+JSON.stringify(r))
 },
 async photos(page){
  const look=()=>page.evaluate(()=>{const g=frostpine,d=g.wild.buck.data;let best=null;for(let a=0;a<6.28&&!best;a+=.3){const x=d.x+Math.sin(a)*8,z=d.z+Math.cos(a)*8;g.arrive({to:0,arrive:[x,z,Math.atan2(x-d.x,z-d.z)],say:''});g.keys().KeyF=1;for(let i=0;i<25;i++)step();if(g.album.subject?.key==='deer'||g.album.subject?.key===d.kind)best=g.album.subject.name}return best})
  assert.ok(await look(),'looking closely finds the deer');const shoot=async()=>{const n=await page.evaluate(()=>frostpine.album.list.length);await page.evaluate(()=>{onkeydown({code:'Space',preventDefault(){}});step();onkeyup({code:'Space'});step()});await page.waitForFunction(n=>frostpine.album.list.length>n,n,{polling:60});await page.waitForTimeout(750)}
  await shoot();await page.evaluate(()=>step());await shoot();const first=await page.evaluate(()=>{const p=frostpine.album.list[0];return {name:p.name,key:p.key,size:p.blob.size,type:p.blob.type}});assert.ok(first.key&&first.size>8000&&first.type==='image/jpeg',JSON.stringify(first))
  await page.waitForTimeout(300);await page.reload();await page.waitForFunction('window.frostpine');await page.evaluate(()=>frostpine.ready);await page.evaluate(()=>frostpine.album.ready);assert.equal(await page.evaluate(()=>frostpine.album.list.length),2,'photos are kept')
  await page.evaluate(()=>{step();onkeydown({code:'KeyV'});step()});assert.equal(await page.locator('#prints img').count(),2);assert.ok(await page.locator('#seen .got').count()>=1,'the animal is ticked off')
  const wipe=page.locator('#prints button',{hasText:/Delete|Really/}).first();await wipe.click();assert.equal(await page.locator('#prints img').count(),2,'deleting asks first');await wipe.click();await page.waitForFunction(()=>document.querySelectorAll('#prints img').length===1,null,{polling:60})
  return Math.round(first.size/1024)+' KB photo of '+first.name
 },
 // Day, sunset and night follow each other, a lantern is lit after dark, the choice is remembered, and falling snow fills tracks.
 async sky(page){
  const r=await page.evaluate(()=>{const g=frostpine,out={seen:[]},run=n=>{for(let i=0;i<n;i++){now-=50-1000/30;step()}};quiet();run(5);const light=()=>{let l=0;g.scene.traverse(o=>{if(o.isDirectionalLight)l=o.intensity});return l};out.day=light();
   for(let i=0;i<3;i++){onkeydown({code:'KeyN'});run(260);out.seen.push([g.when.time,+light().toFixed(2),+g.lamp.level.toFixed(2)])}
   const k=g.keys();k.KeyW=1;run(60);k.KeyW=0;run(20);const deepest=()=>{const s=g.get();let m=0;for(let a=-1;a<1;a+=.05)for(let b=-.5;b<3;b+=.05)m=Math.min(m,g.field.read(s.x+a,s.z+b));return m};out.fresh=deepest();run(120);out.still=deepest();
   onkeydown({code:'KeyB'});onkeydown({code:'KeyB'});out.weather=g.when.weather;run(1500);out.filled=deepest();out.kept=JSON.parse(localStorage.getItem('frostpine-sky'));return out})
  assert.deepEqual(r.seen.map(s=>s[0]),['sunset','night','day']);assert.ok(r.seen[1][1]<r.day*.3&&Math.abs(r.seen[2][1]-r.day)<.1,JSON.stringify(r));assert.ok(r.seen[0][2]<.1&&r.seen[1][2]>.9&&r.seen[2][2]<.1,'lantern only at night '+JSON.stringify(r))
  assert.ok(r.fresh<-.02&&Math.abs(r.still-r.fresh)<.002,'tracks stay in clear weather '+JSON.stringify(r));assert.ok(r.weather==='flurries'&&r.filled>r.fresh*.75,'and fill in a snowstorm '+JSON.stringify(r));assert.equal(r.kept.weather,'flurries')
 },
 // Scout waits by the cabin fire, comes when called, keeps up on foot, fetches a snowball, rides along and can be told to stay.
 async dog(page){
  await page.evaluate(()=>frostpine.dog.ready)
  const r=await page.evaluate(()=>{const g=frostpine,d=g.dog,out={},run=n=>{for(let i=0;i<n;i++){now-=50-1000/30;step()}},k=g.keys,far=()=>{const s=g.get();return Math.hypot(s.x-d.data.x,s.z-d.data.z)};quiet();run(5)
   out.start=[d.me.home,d.data.present];onkeydown({code:'KeyH'});run(3);out.outside=d.me.home
   g.arrive(g.TRAILS[0][0]);run(30);out.cabin=[d.data.present,d.data.sit];k().KeyW=1;run(28);k().KeyW=0;run(20);out.near=far();onkeydown({code:'KeyE'});run(40);out.called=[d.me.home,far()]
   g.arrive({to:0,arrive:[0,12,0],say:''});run(60);out.valley=[d.data.present,far()];let worst=0,inside=0;k().KeyW=1;k().ShiftLeft=1;for(let i=0;i<90;i++){run(3);worst=Math.max(worst,far());if(g.get().ice)k().KeyD=1}k().KeyW=k().KeyD=k().ShiftLeft=0;out.worst=worst;run(60);out.rest=[far(),d.data.sit]
   g.arrive({to:0,arrive:[0,14,0],say:''});run(60);g.play.ballKey();for(let i=0;i<120&&g.play.mode!=='hold';i++)run(1);run(20);g.play.ballKey();const seen=new Set();let ran=0;for(let i=0;i<420;i++){run(1);seen.add(d.me.task);ran=Math.max(ran,far())}out.fetch=[[...seen],d.me.fetched,ran]
   g.takeSelfie();run(150);out.selfie=[d.me.task,d.data.sit];g.selfie.stop();run(10)
   g.visit(0);run(3);onkeydown({code:'Space'});run(120);out.ride=[!!d.data.hold,g.get().ride,far()];for(let i=0;i<80&&g.get().ride;i++)run(10);run(20);out.after=[!!d.data.hold,far(),d.me.task]
   const o=g.drifts[3].find(o=>!o.pocket);g.arrive({to:3,arrive:[o.x,o.z+o.far+.8,0],say:''});run(20);k().KeyW=1;let wade=0;for(let i=0;i<150;i++){run(1);wade=Math.max(wade,d.data.wade)}k().KeyW=0;out.wade=[wade,far()]
   g.arrive(g.TRAILS[0][0]);run(30);onkeydown({code:'KeyH'});run(10);out.stay=[d.me.home,d.data.sit];g.arrive({to:0,arrive:[0,12,0],say:''});run(5);out.gone=d.data.present;return out})
  assert.deepEqual(r.start,[true,false]);assert.equal(r.outside,true);assert.deepEqual(r.cabin,[true,true]);assert.ok(r.near<1.7&&!r.called[0]&&r.called[1]<2,JSON.stringify(r));assert.ok(r.valley[0]&&r.valley[1]<2&&r.worst<7&&r.rest[0]<2.6&&r.rest[1],'keeps up '+JSON.stringify(r))
  assert.ok(['chase','find','bring','ask'].every(t=>r.fetch[0].includes(t))&&r.fetch[1]===1&&r.fetch[2]>4,'fetches '+JSON.stringify(r));assert.deepEqual(r.selfie,['pose',true]);assert.ok(r.ride[0]&&r.ride[1]&&r.ride[2]<.6&&!r.after[0]&&r.after[1]<4,'rides along '+JSON.stringify(r));assert.ok(r.wade[0]>.8&&r.wade[1]<4,'wades '+JSON.stringify(r));assert.deepEqual([r.stay,r.gone],[[true,true],false]);return 'fetched from '+r.fetch[2].toFixed(1)+' m'
 },
 // Clothes change the right materials for each child and are remembered; ornaments can all be reached, are collected on touch and unlock colours.
 async clothes(page){
  await page.evaluate(()=>frostpine.dog.ready)
  const r=await page.evaluate(()=>{const g=frostpine,out={},run=n=>{for(let i=0;i<n;i++){now-=50-1000/30;step()}},shell=()=>{let c;g.scene.traverse(o=>{if(o.material?.name==='shell')c=o.material.color.getHexString()});return c},click=q=>document.querySelector(q).click();localStorage.removeItem('frostpine-outfit');quiet();run(3)
   click('#picker [data-id=girl]');click('#picker button:last-child');run(60);out.open=g.closet.open;out.locked=document.querySelectorAll('#wardrobe button:disabled').length;g.closet.put('jacket','#1f6f9c');out.girl=shell();click('#picker [data-id=boy]');run(2);out.boy=shell();click('#picker [data-id=girl]');run(2);out.again=shell();out.saved=JSON.parse(localStorage.getItem('frostpine-outfit')).girl.jacket
   const k=g.keys();k.KeyW=1;run(60);k.KeyW=0;out.closed=!g.closet.open;out.lost=[];const seen=new Set()
   for(const a of [0,1,2,3,5,4]){g.arrive({to:a,arrive:a===4?[2200,1.25,0]:a===0?[0,14,0]:a===3?[1700,84,0]:[...g.RUNS[a].start,0],say:''});run(3);if(a===3)out.trail=g.hunt.trail?.length||0;for(const f of g.hunt.items.filter(f=>f.area===a)){if(f.lost){out.lost.push(f.name);continue}const n=g.hunt.count;let ok=false;for(let q=0;q<6.28&&!ok;q+=.4)for(const d of [.5,.7,.9])if(a===4||g.room(f.x+Math.sin(q)*d,f.z+Math.cos(q)*d,.2)){g.arrive({to:a,arrive:[f.x+Math.sin(q)*d,f.z+Math.cos(q)*d,0],say:''});ok=true;break}run(3);if(g.hunt.count>n)seen.add(f.name)}}
   out.seen=seen.size;out.kept=JSON.parse(localStorage.getItem('frostpine-finds')).length;g.arrive({to:0,arrive:[0,14,0],say:''});run(3);click('#picker button:last-child');run(5);out.unlocked=document.querySelectorAll('#wardrobe button:disabled').length;return out})
  assert.ok(r.open&&r.closed&&r.locked===5&&r.unlocked===0,JSON.stringify(r));assert.ok(r.girl===r.again&&r.girl!==r.boy&&r.saved==='#1f6f9c',JSON.stringify(r));assert.ok(!r.lost.length&&r.seen===15&&r.kept===15&&r.trail>30,JSON.stringify(r));return r.seen+' ornaments'
 },
 // Tricks on the pond, a fort built in four goes that then blocks the way, and a round of the snowball game.
 async winterplay(page){
  const r=await page.evaluate(()=>{const g=frostpine,out={},run=n=>{for(let i=0;i<n;i++){now-=50-1000/30;step()}},k=g.keys,press=c=>onkeydown({code:c});localStorage.removeItem('frostpine-fort');g.yard.stage=0;quiet()
   g.arrive({to:0,arrive:[-6,6,0],say:''});run(5);k().KeyW=1;run(40);k().KeyW=0;press('KeyG');let turns=0;for(let i=0;i<95;i++){run(1);turns=Math.max(turns,g.skate.turned)}out.spin=[turns/6.28,g.skate.trick]
   press('KeyQ');let high=0;const y0=g.get().ground;for(let i=0;i<45;i++){run(1);high=Math.max(high,g.scene.getObjectByName?g.rig().wrap.position.y:0)}out.jump=high-y0;press('KeyC');run(20);out.glide=g.skate.trick;run(80);const px=g.skate.canvas.getContext('2d').getImageData(0,0,g.skate.canvas.width,g.skate.canvas.height).data;let ink=0;for(let i=3;i<px.length;i+=4)if(px[i])ink++;out.ink=ink
   g.arrive({to:0,arrive:[15.4,6.2,-2.7],say:''});run(5);out.hint=document.querySelector('#hint').textContent;for(let i=0;i<4;i++){press('KeyE');run(115)}out.stage=g.yard.stage;out.saved=JSON.parse(localStorage.getItem('frostpine-fort')).stage
   g.arrive({to:0,arrive:[15,8,Math.PI-Math.PI/8],say:''});run(5);k().KeyW=1;run(90);k().KeyW=0;const s=g.get();out.held=Math.hypot(s.x-15,s.z-8)
   const standing=()=>{const m=g.yard.group.children[0],e=m.instanceMatrix.array;let n=0;for(let i=0;i<m.count;i++)if(Math.abs(e[i*16])+Math.abs(e[i*16+2])>.05)n++;return n};out.whole=standing()
   g.visit(0);run(3);press('Space');let speed=0,before=0;for(let i=0;i<900&&(i<60||g.get().ride);i++){const s=g.get();before=Math.hypot(s.vx,s.vz);run(1);if(standing()<out.whole&&!speed)speed=before}run(40);out.crash=[out.whole-standing(),g.play.wreck.pieces().length,speed];const q=g.get(),free=[0,1.57,3.14,4.71].filter(a=>!g.yard.blocked(q.x+Math.sin(a)*.3,q.z+Math.cos(a)*.3,.13)).length;out.free=free
   g.arrive({to:0,arrive:[15.2,6.6,-2.9],say:''});run(5);out.mend=document.querySelector('#hint').textContent;press('KeyE');run(130);out.mended=standing()
   g.arrive({to:0,arrive:[15,8,Math.PI-Math.PI/8],say:''});run(5);press('KeyE');run(110);out.on=!!g.yard.game;let best=0;for(let i=0;i<1500&&g.yard.game;i++){const t=g.yard.targets.filter(t=>t.want&&t.clock>1)[0],s=g.get();best=g.yard.game.score;if(g.play.mode==='none'&&!g.play.busy)press('KeyQ');else if(g.play.mode==='hold'&&!g.play.busy&&t){g.turnTo(Math.atan2(-(t.x-s.x),-(t.z-s.z))+.03,-.1);press('KeyQ')}run(1)}out.score=best;run(5);out.best=JSON.parse(localStorage.getItem('frostpine-fort')).best;out.over=!g.yard.game;return out})
  assert.ok(r.spin[0]>3&&!r.spin[1]&&r.jump>.3&&r.glide==='glide'&&r.ink>500,JSON.stringify(r));assert.match(r.hint,/build a snow fort/);assert.ok(r.stage===4&&r.saved===4&&r.held<1.6,'fort '+JSON.stringify(r));assert.ok(r.crash[0]>=6&&r.crash[0]<r.whole&&r.crash[1]>15&&r.crash[2]>3&&r.free>1,'the tube goes through it '+JSON.stringify(r));assert.match(r.mend,/mend your fort/);assert.equal(r.mended,r.whole);assert.ok(r.on&&r.over&&r.score>=80&&r.best>=r.score,'game '+JSON.stringify(r));return r.score+' points'
 },
 // Huge footprints lead from the trail to a cave. The yeti hides, comes out shyly, is hugged, stays a friend and poses for pictures.
 async yeti(page){
  await page.evaluate(()=>frostpine.big.ready)
  const r=await page.evaluate(()=>{const g=frostpine,y=g.big,out={},run=n=>{for(let i=0;i<n;i++){now-=50-1000/30;step()}},hint=()=>document.querySelector('#hint'),far=()=>{const s=g.get();return Math.hypot(s.x-y.data.x,s.z-y.data.z)};quiet();y.forget()
   const first=y.prints[4],last=y.prints.at(-1);g.arrive({to:3,arrive:[first.x+1,first.z+1,0],say:''});run(30);out.print=g.field.read(first.x,first.z);out.trail=[g.traces.list.length>=y.prints.length,g.traces.mesh.count>=y.prints.length,g.traces.list.every(p=>!g.field.covers(p.x,p.z)||p.pressed)];out.toast=document.querySelector('#toast').textContent
   out.walk=[];for(const p of [...y.prints.filter((p,i)=>i>4&&i%6===0),last]){out.walk.push(stroll([[p.x,p.z]]))}out.hiding=y.pose
   const L={x:1700-38.5,z:30.5,a:Math.atan2(5,2.8)},at=(u,v)=>[L.x+Math.sin(L.a)*v+Math.cos(L.a)*u,L.z+Math.cos(L.a)*v-Math.sin(L.a)*u]
   out.wall=[[4.9,0],[-5.0,.5],[0,-4.9],[2.6,4.6]].some(([u,v])=>y.blocked(...at(u,v),.2))&&[0,.7,1.4,2.1,2.8,3.5,4.2,4.9,5.6].filter(a=>{for(let d=2;d<7;d+=.1)if(y.blocked(...at(Math.sin(a)*d,Math.cos(a)*d),.2))return true}).length>=7;out.inside=stroll([at(0,6),at(0,1.6)]);run(90);out.shy=y.pose;out.hint=[hint().hidden,hint().textContent]
   onkeydown({code:'KeyE'});let lift=0,near=9;const y0=g.rig().wrap.position.y;for(let i=0;i<190;i++){run(1);lift=Math.max(lift,g.rig().wrap.position.y-y0);near=Math.min(near,far())}out.hug=[lift,near,y.hugging];run(60);out.friend=[y.data.friend,localStorage.getItem('frostpine-yeti')]
   out.out=stroll([at(0,2.5),at(0,9)]);run(260);out.follows=far();g.takeSelfie();const poses=new Set();run(240);for(let i=0;i<5;i++){poses.add(y.pose);onkeydown({code:'KeyQ'});run(30)}out.selfie=[[...poses],far(),y.subject()?.name];g.selfie.stop();run(20)
   g.keys().KeyF=1;const faces=new Set();for(let i=0;i<560;i++){run(1);if(i>150)faces.add(y.pose)}g.keys().KeyF=0;out.faces=faces.size;out.stage=far();run(10)
   // From now on he turns up outdoors, somewhere different each time, walks about, and never indoors.
   const seen=[],spots=[];for(let i=0;i<14;i++){const a=[0,3,1,2,5][i%5];g.arrive({to:a,arrive:a===0?[0,14,0]:a===3?[1700,84,0]:[...g.RUNS[a].start,0],say:''});run(2);if(y.data.present&&y.roaming){const s=g.get();seen.push(a);spots.push([y.data.x,y.data.z]);out.close=Math.min(out.close??99,far());if(g.bulk(y.data.x,y.data.z,.45))(out.bad??=[]).push([a,y.data.x,y.data.z])}}
   out.seen=[...new Set(seen)].length;out.times=seen.length;let gone=0;for(let i=0;i<40&&!(y.data.present&&y.roaming);i++){g.arrive({to:0,arrive:[0,14,0],say:''});run(1)}const p0=[y.data.x,y.data.z];for(let i=0;i<900;i++){run(1);gone=Math.max(gone,Math.hypot(y.data.x-p0[0],y.data.z-p0[1]))}out.strolled=gone
   g.arrive({to:4,arrive:[2200,1.25,0],say:''});run(3);out.gone=[y.data.present,y.home.group.visible]
   // However he walks, no part of him goes through anything, and a planted foot stays where it is.
   const V=g.camera.position.constructor,v=new V(),PARTS={head:.2,chest:.30,spine:.36,hips:.32,forearmL:.07,forearmR:.07,handL:.05,handR:.05,shinL:.1,shinR:.1,footL:.1,footR:.1};out.through=[];out.slide=0;out.reached=[]
   const walk=(name,from,to,n=700)=>{y.put(...from,Math.atan2(to[0]-from[0],to[1]-from[1]));y.walkTo(...to);let hit=0,i=0;const was={};for(;i<n;i++){run(1);if(i>4)for(const k in PARTS){v.setFromMatrixPosition(y.rig()[k].matrixWorld);if(g.bulk(v.x,v.z,PARTS[k])||y.blocked(v.x,v.z,PARTS[k])&&!k.startsWith('foot'))hit++;if(k.startsWith('foot')){const q=was[k];if(q&&y.data.speed>.4&&Math.abs(v.y-q.y)<.002){const m=Math.hypot(v.x-q.x,v.z-q.z);if(m<y.data.speed*.02)out.slide=Math.max(out.slide,m)}was[k]=v.clone()}}if(Math.hypot(y.data.x-to[0],y.data.z-to[1])<.55)break}if(hit)out.through.push([name,hit]);out.reached.push(i<n)}
   y.data.friend=true;g.yard.stage=4;for(let i=0;i<60&&!(y.data.present&&y.roaming);i++){g.arrive({to:0,arrive:[15,-9,0],say:''});run(1)}
   walk('fort',[15,2.5],[15,14.6]);walk('fort side',[10,8],[20,8]);walk('fort mouth',[13,14],[15.3,7.2]);walk('cabin',[-17,-15],[-3,-15]);g.play.build(6,4);run(2);walk('snowman',[1,4.1],[11,4]);return out})
  assert.ok(r.print<-.05&&/footprints/.test(r.toast),'prints '+JSON.stringify(r));assert.ok(r.walk.filter(Boolean).length>=r.walk.length-1&&r.wall&&r.inside,'the way there is open '+JSON.stringify(r));assert.equal(r.hiding,'peek');assert.ok(/shy|wave/.test(r.shy)&&!r.hint[0]&&/give the yeti a hug/.test(r.hint[1]),JSON.stringify(r))
  assert.ok(r.hug[0]>.12&&r.hug[1]<.8&&!r.hug[2]===false||r.hug[0]>.12&&r.hug[1]<.8,'hug '+JSON.stringify(r));assert.deepEqual(r.friend,[true,'friend']);assert.ok(r.out&&r.follows<3.6,'follows '+JSON.stringify(r));assert.ok(r.selfie[0].length===1&&r.selfie[0][0]==='with'&&r.selfie[1]<1.5,'selfie '+JSON.stringify(r));assert.ok(r.faces>=4&&r.stage>2.2&&r.stage<6,'funny faces '+JSON.stringify(r));assert.ok(r.seen>=3&&r.times>=5&&r.close>=14&&!r.bad&&r.strolled>2,'out and about '+JSON.stringify(r));assert.deepEqual(r.gone,[false,false]);assert.deepEqual(r.trail,[true,true,true],'the whole trail is there from the start');assert.deepEqual(r.through,[],'he goes round things '+JSON.stringify(r));assert.ok(r.reached.every(Boolean)&&r.slide<.012,'and gets there '+JSON.stringify(r));return r.faces+' funny faces, met outside in '+r.seen+' areas'
 },
 // Tapping Scout brings up his tricks; each does what it says; tapping elsewhere or walking brings the snow play back.
 async tricks(page){
  await page.evaluate(()=>frostpine.dog.ready)
  const r=await page.evaluate(()=>{const g=frostpine,d=g.dog,out={},run=n=>{for(let i=0;i<n;i++){now-=50-1000/30;step()}},canvas=document.querySelector('canvas'),shown=()=>[...document.querySelectorAll('#tools button')].filter(b=>!b.hidden).map(b=>b.textContent.replace(/^./u,'').trim())
   const tap=(x,y)=>{for(const n of ['pointerdown','pointerup'])canvas.dispatchEvent(new PointerEvent(n,{pointerId:7,pointerType:'mouse',clientX:x,clientY:y,bubbles:true}))},scout=()=>{const v=new g.camera.position.constructor(d.data.x,d.wrap.position.y+.3,d.data.z).project(g.camera);return [(v.x*.5+.5)*innerWidth,(.5-v.y*.5)*innerHeight]};canvas.setPointerCapture=()=>{}
   quiet();d.me.home=false;g.arrive({to:0,arrive:[0,14,0],say:''});run(70);out.before=shown().length;tap(...scout());run(20);out.open=[g.tricks(),shown().join()]
   const press=i=>{onkeydown({code:'Digit'+i})};out.did={};press(2);run(40);out.did.lie=d.data.lie;press(3);let up=9;for(let i=0;i<70;i++){run(1);const q=d.wrap.quaternion;up=Math.min(up,1-2*(q.x*q.x+q.z*q.z))}out.did.roll=up;press(4);run(40);out.did.paw=d.data.paw;run(50);press(5);let turned=0,a=d.data.angle;for(let i=0;i<60;i++){run(1);turned+=Math.atan2(Math.sin(d.data.angle-a),Math.cos(d.data.angle-a));a=d.data.angle}out.did.spin=turned;press(6);run(30);out.did.beg=d.data.beg;run(70);press(8);let ate=false;for(let i=0;i<260;i++){run(1);ate||=!!d.me.ate}out.did.cookie=ate
   tap(20,innerHeight-90);run(5);out.away=[g.tricks(),shown().length,d.me.task];run(60);tap(...scout());run(10);out.again=g.tricks();g.keys().KeyW=1;run(30);g.keys().KeyW=0;out.walked=[g.tricks(),shown().length];run(60);const s=g.get();out.follows=Math.hypot(s.x-d.data.x,s.z-d.data.z);return out})
  assert.equal(r.before,6);assert.ok(r.open[0]&&/Sit.*Roll over.*Cookie/.test(r.open[1]),JSON.stringify(r));assert.ok(r.did.lie&&r.did.roll<-.9&&r.did.paw&&r.did.spin>4.5&&r.did.beg&&r.did.cookie,JSON.stringify(r));assert.deepEqual(r.away,[false,6,'heel']);assert.ok(r.again&&!r.walked[0]&&r.walked[1]===6&&r.follows<4,JSON.stringify(r))
 },
 // A selfie: the child turns to the lens, strikes every pose, is photographed by name with whoever is behind, and walks off again.
 async selfie(page){
  const r=await page.evaluate(()=>{const g=frostpine,out={poses:[]},run=n=>{for(let i=0;i<n;i++){now-=50-1000/30;step()}};quiet();g.arrive({to:0,arrive:[2,16,2.9],say:''});g.play.build(2.6,20.5,0);run(5);onkeydown({code:'KeyT'});run(60)
   const facing=()=>{const h=g.rig().rig.bones.head,q=h.getWorldQuaternion(g.camera.quaternion.clone()),f=g.camera.position.clone().set(0,0,1).applyQuaternion(q),t=g.camera.position.clone().sub(h.getWorldPosition(g.camera.position.clone())).normalize();return f.dot(t)}
   out.on=g.selfie.on&&g.selfie.ready;out.facing=facing();out.far=g.camera.position.distanceTo(g.rig().rig.bones.head.getWorldPosition(g.camera.position.clone()));for(let i=0;i<5;i++){out.poses.push(g.selfie.pose);onkeydown({code:'KeyQ'});run(30)}out.ball=g.play.mode;out.who=g.album.subject?.name;return out})
  assert.ok(r.on&&r.facing>.93&&r.far>.8&&r.far<1.6,JSON.stringify(r));assert.equal(new Set(r.poses).size,5);assert.equal(r.ball,'none','Q changes the pose, not the snowball');assert.equal(r.who,'Selfie with a snowman')
  await page.evaluate(()=>{const p=frostpine.selfie;onkeydown({code:'Space',preventDefault(){}});step()});await page.waitForFunction(()=>frostpine.album.list.length===1,null,{polling:60});assert.equal(await page.evaluate(()=>frostpine.album.list[0].name),'Selfie with a snowman')
  const off=await page.evaluate(()=>{const g=frostpine,k=g.keys(),a=g.get();k.KeyW=1;for(let i=0;i<40;i++)step();k.KeyW=0;const b=g.get();onkeydown({code:'KeyT'});step();const again=g.selfie.on;g.visit(0);step();return {moved:Math.hypot(b.x-a.x,b.z-a.z),again,on:g.selfie.on}})
  assert.ok(off.moved>.5&&off.again&&!off.on,'walking off or going somewhere ends it '+JSON.stringify(off))
 },
 async cabin(page){
  await page.evaluate(()=>quiet());const area=()=>page.evaluate(()=>frostpine.runs.current),until=async n=>{for(let i=0;i<120&&await area()!==n;i++)await page.waitForTimeout(50);assert.equal(await area(),n);for(let i=0;i<200&&await page.evaluate(()=>!!frostpine.get().between);i++)await page.waitForTimeout(50);await page.evaluate(()=>{step();step()})}
  assert.ok(await page.evaluate(()=>{frostpine.arrive({to:0,arrive:[-10,-9.2,0],say:''});for(let i=0;i<4000&&!g_ready();i++)step();return stroll([[-9.4,-11.2],[-10,-12.6]]);function g_ready(){return frostpine.crossed().includes(4)}}),'walks in at the door');await until(4);assert.equal(await page.evaluate(()=>window.veiled||0),0,'no white-out at the door')
  const s=await page.evaluate(async()=>{await frostpine.dog.ready;for(let i=0;i<20;i++){now-=50-1000/30;step()}const d=frostpine.dog;return [d.me.home,d.data.present,d.wrap.visible,d.data.sit,Math.hypot(d.data.x-2200,d.data.z)<1.5,frostpine.hunt.here.some(f=>f.area===4)]});assert.deepEqual(s,[true,true,true,true,true,true],'Scout sits by the fire when the child walks in')
  const r=await page.evaluate(()=>{const g=frostpine,d=g.den(),out={steps:[]},run=(n,f)=>{for(let i=0;i<n;i++){now-=50-1000/30;step();if(f?.())return true}return false},E=()=>onkeydown({code:'KeyE'}),up=()=>{g.keys().KeyW=1;run(10);g.keys().KeyW=0;return run(130,()=>!d.state.seat)}
   out.packOff=!!g.rig().pack.off
   out.toKitchen=stroll([[2200.2,.6],[2202.9,.5],[2203.3,.1]]);out.at=[g.get().x,g.get().z,g.runs.current];for(let i=0;i<4;i++){out.steps.push(d.hint(g.get().x,g.get().z));E();run(3);run(260,()=>!d.state.doing)}out.made=d.state.holding
   out.toFire=stroll([[2200.4,.4],[2199.1,-.45]]);out.chair=d.hint(g.get().x,g.get().z);if(!d.state.holding||out.chair)E();run(4);run(90,()=>!d.state.holding||d.hint(g.get().x,g.get().z));for(let i=0;i<4&&d.state.holding;i++){E();run(4);run(110,()=>!d.state.holding||d.hint(g.get().x,g.get().z))}out.cups=d.state.cups
   if(!d.state.seat){E();run(90)}out.sat=d.state.seat;out.up=up();const spot=g.get();out.clear=!d.solid(spot.x,spot.z)
   out.log=stroll([[2200,-.9],[2200,-2.1]]);E();run(120,()=>!d.state.doing);out.burning=d.state.burning
   out.toBed=stroll([[2200,.2],[2197.4,.2],[2197.15,-1.7]]);E();run(150);out.bed=d.state.seat;out.lying=g.rig().rig?1:0;out.risen=up();onkeydown({code:'KeyG'});run(3);out.noAngel=!g.play.act;out.toDoor=stroll([[2198,.6],[2200,1.8],[2200,3.6]]);out.veiled=window.veiled||0;return out})
  assert.deepEqual(r.steps,['warm some milk','stir in the cocoa','pour it into your mug','add marshmallows'],JSON.stringify(r));assert.ok(r.toKitchen&&r.made,JSON.stringify(r));assert.equal(r.cups,1,'hot chocolate drunk to the last sip '+JSON.stringify(r));assert.equal(r.sat,'sit',JSON.stringify(r));assert.ok(r.up&&r.clear&&r.burning&&r.risen&&r.noAngel&&r.packOff,JSON.stringify(r));assert.equal(r.bed,'bed',JSON.stringify(r));assert.equal(r.veiled,0,'and out again')
  await until(0);assert.equal(await page.evaluate(()=>!!frostpine.rig().pack.off),false,'the backpack goes back on');assert.ok(await page.evaluate(()=>frostpine.yard.group.visible&&!frostpine.dog.data.present),'the fort is still there, and Scout stays in')
 },
 async phone(page){
  assert.equal(await page.evaluate(()=>document.documentElement.className),'touch','a phone is recognised')
  assert.ok(await page.evaluate(()=>[...document.scripts].at(-1).src.endsWith('game.lite.js')),'and gets the light bundle')
  assert.equal(await page.evaluate(()=>frostpine.state.model),'rigged')
  const touch=await page.context().newCDPSession(page),send=async(type,...p)=>{const n=await page.evaluate(()=>window.felt);await touch.send('Input.dispatchTouchEvent',{type,touchPoints:p.map(([x,y,id])=>({x,y,id}))});await page.waitForFunction(n=>window.felt>n,n,{polling:20});await page.waitForTimeout(80)},steps=n=>page.evaluate(n=>{for(let i=0;i<n;i++)step();return frostpine.get()},n)
  await page.evaluate(()=>{window.felt=0;for(const k of ['pointerdown','pointermove','pointerup'])addEventListener(k,()=>felt++,true);step();quiet()});const a=await steps(1) // a busy computer delivers touches late
  await send('touchStart',[90,560,1]);await send('touchMove',[90,520,1]);const walk=await steps(30);assert.ok(Math.hypot(walk.vx,walk.vz)>.8&&Math.hypot(walk.vx,walk.vz)<1.8,'thumb walks '+JSON.stringify(walk));assert.ok(walk.z<a.z-.8)
  await send('touchMove',[90,460,1]);const run=await steps(30);assert.ok(Math.hypot(run.vx,run.vz)>2.5,'pushing further runs '+JSON.stringify(run))
  await send('touchStart',[90,460,1],[300,300,2]);await send('touchMove',[90,460,1],[240,300,2]);assert.ok(Math.abs((await steps(2)).yaw-run.yaw)>.2,'second thumb looks around');await send('touchEnd')
  const still=await steps(30);assert.ok(Math.hypot(still.vx,still.vz)<.05,'letting go stops')
  await page.tap('#menu');await page.tap('#runs button');await steps(2);await page.tap('#hint');assert.equal((await steps(2)).ride,true,'tap the prompt to ride')
 }
}
const phone={viewport:{width:390,height:664},isMobile:true,hasTouch:true,deviceScaleFactor:2,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'}

;(async()=>{
 const names=process.argv.slice(2).length?process.argv.slice(2):Object.keys(parts)
 const browser=await chromium.launch({...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'msedge'}),args:['--enable-unsafe-swiftshader']})
 let failed=0
 async function part(name){
  const started=Date.now(),context=await browser.newContext(name==='phone'?phone:{viewport:{width:800,height:500}}),page=await context.newPage(),errors=[]
  if(process.env.BROWSER_PATH)page.setDefaultTimeout(240000) // drawing without a graphics card is slow
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  try{
   await page.addInitScript(()=>{
    window.now=performance.now()
    window.pad={mapping:'standard',buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0,0,0]}
    navigator.getGamepads=()=>window.connected?[pad]:[]
    let queue=[];window.requestAnimationFrame=cb=>queue.push(cb);window.nextFrame=t=>{const q=queue;queue=[];for(const f of q)f(t)}
    window.step=(button=-1)=>{
     pad.buttons.forEach((b,i)=>b.pressed=i===button)
     window.now=(window.now||performance.now())+50
     nextFrame(window.now);if(window.frostpine?.get().between)window.veiled=(window.veiled||0)+1
     return document.querySelector('h1').textContent
    }
    // Walk to each point in turn with the stick, easing sideways when something is in the way.
    window.stroll=(points,each,limit=0)=>{connected=true;const chase=typeof points==='function',list=chase?[0]:points;let ok=true;const g=frostpine,start=g.runs.current
     for(const q of list){let stuck=0,side=0,sign=1,done=false,s=g.get(),best=1e9;for(let i=0;i<(limit||1500);i++){const [tx,tz]=chase?points():q;s=g.get();const l=Math.hypot(tx-s.x,tz-s.z);if(!chase&&l<.35||g.runs.current!==start||s.between){done=true;break}if(l<best-.05){best=l;stuck=0}else if(++stuck>18){side=22;stuck=0;sign=-sign;best=l+.6}let a=Math.atan2(-(tx-s.x),-(tz-s.z))-s.yaw;if(side>0){side--;a+=1.25*sign}const k=l<1&&!chase?.55:1;pad.axes=[-Math.sin(a)*k,-Math.cos(a)*k,0,0];now-=50-1000/30;step(chase?7:-1);each?.()}ok&&=done||chase;if(!done&&!chase)(window.missed??=[]).push([q,s.x,s.z,s.climb,s.stuck])}
     pad.axes=[0,0,0,0];return ok}
    // Advance the same simulation without paying for thousands of GPU draws.
    window.quiet=()=>{for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[n]=()=>{}}
   })
   await page.goto(url);await page.waitForFunction('window.frostpine');await page.evaluate(()=>frostpine.ready)
   const note=await parts[name](page)
   assert.deepEqual(errors,[]);console.log('ok   '+name+' '+((Date.now()-started)/1000).toFixed(1)+' s'+(note?'  '+note:''))
  }catch(e){failed++;console.error('FAIL '+name+'\n'+e.message+(errors.length?'\n'+errors.slice(0,3).join('\n'):''))}
  finally{await context.close()}
 }
 try{const queue=[...names];await Promise.all([0,1].map(async()=>{while(queue.length)await part(queue.shift())}))}finally{await browser.close()}
 if(failed)process.exit(1)
 console.log('All checks passed')
})()
