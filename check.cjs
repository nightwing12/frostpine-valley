// Smoke tests in installed Microsoft Edge. Independent parts run two at a time:
//   node check.cjs            every part
//   node check.cjs hills play only those parts
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(require.resolve('./index.html')).href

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
 async phone(page){
  assert.equal(await page.evaluate(()=>document.documentElement.className),'touch','a phone is recognised')
  assert.ok(await page.evaluate(()=>[...document.scripts].at(-1).src.endsWith('game.lite.js')),'and gets the light bundle')
  assert.equal(await page.evaluate(()=>frostpine.state.model),'rigged')
  const touch=await page.context().newCDPSession(page),send=async(type,...p)=>{await touch.send('Input.dispatchTouchEvent',{type,touchPoints:p.map(([x,y,id])=>({x,y,id}))});await page.waitForTimeout(80)},steps=n=>page.evaluate(n=>{for(let i=0;i<n;i++)step();return frostpine.get()},n)
  await page.evaluate(()=>{step();quiet()});const a=await steps(1)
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
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 let failed=0
 async function part(name){
  const started=Date.now(),context=await browser.newContext(name==='phone'?phone:{viewport:{width:800,height:500}}),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  try{
   await page.addInitScript(()=>{
    window.now=performance.now()
    window.pad={mapping:'standard',buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0,0,0]}
    navigator.getGamepads=()=>window.connected?[pad]:[]
    window.requestAnimationFrame=cb=>window.nextFrame=cb
    window.step=(button=-1)=>{
     pad.buttons.forEach((b,i)=>b.pressed=i===button)
     window.now=(window.now||performance.now())+50
     nextFrame(window.now)
     return document.querySelector('h1').textContent
    }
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
