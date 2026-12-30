import {tailor} from './tailor.js'
import {batch} from './models.js'
import * as T from 'three'
import {explorer} from './explorer.js'

// Local forward is -Z. Limb rotations are relative to the hip and shoulder.
export function child(scene){
 const node=(parent,x=0,y=0,z=0)=>{
  const group=new T.Group()
  group.position.set(x,y,z)
  parent.add(group)
  return group
 }
 const shell=new T.SphereGeometry(1,24,16)
 const fabrics=new Map()
 function fabric(color){
  if(!fabrics.has(color))fabrics.set(color,new T.MeshStandardMaterial({color,roughness:.82}))
  return fabrics.get(color)
 }
 function oval(parent,color,x,y,z,w,h,d){
  const m=new T.Mesh(shell,fabric(color))
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  m.receiveShadow=true
  parent.add(m)
  return m
 }
 const root=node(scene),body=node(root),head=node(body,0,.51,0)
 const red=0xc62e12,navy=0x15273c,boot=0x241f22,cream=0xffe6b9,gold=0xe59722
 const {loft,flex}=tailor(fabric)
 const panels=[[-.075,.202,.159],[-.064,.215,.17]]
 for(let i=0;i<5;i++){
  const y=-.055+i*.079,w=.21-.012*Math.sin(i*.9),d=.161-.009*Math.sin(i*.8)
  panels.push([y,w-.008,d-.006],[y+.012,w,d],[y+.046,w+.004,d+.006],[y+.07,w,d])
 }
 panels.push([.36,.172,.136],[.389,.106,.101])
 loft(body,red,panels,.85,.016)
 loft(body,navy,[[-.079,.209,.163],[-.063,.217,.173]],.85)
 cord(body,panels.map(([y,w,d])=>[0,y,-d-.002]),.006,navy)
 loft(body,navy,[[.325,.177,.148],[.353,.206,.173],[.39,.19,.166],[.411,.173,.15]],.87,.023)
 loft(body,gold,[[.382,.181,.166],[.404,.186,.171],[.433,.174,.15]],.91,.026)
 loft(head,0xb47550,[[-.097,.04,.064,-.06],[-.081,.084,.104,-.045],[-.038,.124,.131,-.032],[.008,.14,.147,-.021],[.043,.142,.14,-.023],[.084,.143,.144,-.02],[.14,.126,.119,-.01],[.179,.071,.072]],.93)
 loft(head,0x462820,[[-.089,.115,.058,.069],[-.058,.14,.086,.06],[.012,.153,.112,.046],[.069,.156,.142,.016],[.124,.142,.134]],.9,.024)
 for(const s of [-1,1]){
  oval(head,0x261f1e,s*.055,.039,-.158,.012,.014,.008)
  oval(head,0xb46a4a,s*.14,.024,-.02,.018,.037,.026)
 }
 oval(head,0xc68662,0,.006,-.169,.02,.018,.018)
 loft(head,navy,[[.073,.164,.169],[.139,.168,.17],[.18,.159,.161],[.217,.137,.141],[.248,.097,.104],[.265,.036,.039]],1,.012)
 loft(head,gold,[[.071,.167,.174],[.078,.175,.182],[.134,.173,.18],[.143,.165,.169]],1)
 loft(body,red,[[.22,.141,.065,.11],[.276,.208,.084,.119],[.334,.211,.092,.113],[.363,.193,.069,.108]],.77,.022)
 loft(body,0x24454e,[[-.013,.117,.052,.19],[.008,.145,.079,.186],[.057,.151,.084,.19],[.236,.144,.076,.183],[.287,.116,.058,.183],[.301,.082,.038,.18]],.48,.008)
 loft(body,0x36636b,[[.167,.135,.026,.256],[.183,.148,.036,.247],[.259,.144,.046,.226],[.29,.114,.047,.203]],.46)
 loft(body,0x1d3a43,[[.016,.103,.021,.268],[.034,.119,.031,.266],[.119,.118,.029,.266],[.144,.099,.023,.264]],.38)
 for(const s of [-1,1]){
  loft(body,0x784524,[[.143,.014,.006,.283],[.223,.014,.006,.284],[.272,.014,.006,.262]],.4).position.x=s*.08
  cord(body,[[s*.08-.017,.19,.292],[s*.08+.017,.19,.292],[s*.08+.017,.16,.292],[s*.08-.017,.16,.292],[s*.08-.017,.19,.292]],.004,0xd4ab69)
 }
 const hair=node(head)
 for(const s of [-1,1]){
  const braid=node(hair,s*.121,.038,.078)
  for(let strand=0;strand<3;strand++){
   const points=[]
   for(let i=0;i<=42;i++){
    const u=i/42,a=4.25*Math.PI*u+strand*2*Math.PI/3
    points.push([s*(.045*Math.sin(Math.PI*u)+.022*Math.sin(a)),-.249*u,.194*u+.015*Math.sin(2*a)])
   }
   cord(braid,points,.021,[0xf4cc79,0xffdf93,0xcd923e][strand])
  }
  loft(braid,gold,[[-.262,.033,.031,.198],[-.239,.037,.032,.188]])
  loft(braid,0xf1c16d,[[-.323,.013,.011,.21],[-.291,.032,.026,.208],[-.259,.023,.02,.197]],.92,.09)
  oval(head,0xfee2bc,s*.054,.044,-.165,.003,.004,.003)
  oval(head,0xb35846,s*.087,-.001,-.138,.024,.012,.004)
  cord(body,[[s*.138,.038,-.132],[s*.128,.21,-.145],[s*.136,.352,-.109],[s*.141,.377,-.011],[s*.149,.306,.174]],.019,0x24454e)
  cord(head,[[s*.034,.066,-.161],[s*.056,.07,-.154],[s*.079,.066,-.142]],.004,0x704123)
 }
 function cord(parent,points,r,color){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  parent.add(new T.Mesh(new T.TubeGeometry(path,Math.max(16,points.length),r,7),fabric(color)))
 }
 cord(head,[[-.035,-.022,-.163],[0,-.032,-.168],[.035,-.022,-.163]],.0035,0x863f31)
 for(let i=0;i<42;i++){
  const a=i*Math.PI/21
  oval(head,gold,Math.cos(a)*.17,.11,Math.sin(a)*.177,.006,.036,.006)
 }
 for(let i=0;i<48;i++){
  const a=i*2.4,b=Math.acos(1-2*i/48)
  oval(head,cream,.05*Math.sin(b)*Math.cos(a),.27+.05*Math.cos(b),.05*Math.sin(b)*Math.sin(a),.017,.019,.017)
 }
 for(const s of [-1,1]){
  cord(body,[[s*.08,.31,.179],[s*.141,.255,.189],[s*.127,.095,.21],[s*.061,.034,.212]],.009,0x75938b)
 }
 cord(body,[[-.043,.275,.235],[0,.307,.244],[.043,.275,.235]],.009,navy)
 oval(body,cream,0,.084,.298,.036,.035,.007)
 oval(body,red,0,.084,.2987,.025,.024,.005)
 const limbs=[-1,1].map(s=>{
  const hip=node(root,s*.094),knee=node(hip,0,-.245),foot=node(knee,0,-.231)
  loft(hip,navy,[[-.433,.094,.1],[-.409,.099,.105],[-.393,.09,.097],[-.382,.095,.104],[-.357,.09,.095],[-.309,.087,.094],[-.268,.092,.098],[-.244,.093,.102],[-.217,.087,.097],[-.192,.092,.104],[-.115,.1,.11],[-.029,.105,.122],[.059,.102,.11]],.83,.026,knee)
  loft(foot,boot,[[-.061,.09,.14,-.049],[-.031,.093,.145,-.05],[-.002,.09,.136,-.048],[.02,.088,.111,-.027],[.044,.086,.095],[.097,.095,.098],[.112,.096,.098]],.63)
  loft(foot,0x121820,[[-.083,.089,.14,-.05],[-.078,.098,.151,-.05],[-.054,.099,.152,-.05],[-.049,.094,.149,-.05]],.57)
  loft(foot,0x78543c,[[.062,.097,.104],[.093,.098,.104]],.72)
  for(let i=0;i<3;i++)cord(foot,[[-.053,.027*i,-.169+.026*i],[0,.014+.027*i,-.169+.026*i],[.053,.027*i,-.169+.026*i]],.006,cream)
  const arm=node(body,s*.19,.315),elbow=node(arm,0,-.201)
  loft(arm,red,[[-.363,.064,.069],[-.339,.079,.086],[-.309,.084,.089],[-.296,.077,.081],[-.281,.085,.091],[-.224,.087,.094],[-.203,.081,.09],[-.178,.085,.092],[-.153,.09,.095],[-.121,.086,.09],[-.108,.093,.096],[-.043,.098,.106],[.018,.092,.098],[.051,.061,.072],[.066,.027,.039]],.94,.021,elbow)
  loft(elbow,navy,[[-.194,.067,.074],[-.145,.074,.077]],.85)
  loft(elbow,gold,[[-.304,.023,.024,-.019],[-.29,.051,.052,-.014],[-.263,.061,.069,-.009],[-.219,.062,.073],[-.182,.059,.064]],.78)
  cord(elbow,[[-s*.024,-.2,-.037],[-s*.046,-.22,-.063],[-s*.052,-.249,-.067]],.023,gold)
  return {s,hip,knee,foot,arm,elbow}
 })
 const picker=document.querySelector('#picker')
 let girl=true,rigged=null
 try{girl=localStorage.getItem('explorer')!=='boy'}catch{}
 function choose(value){
  girl=value
  rigged?.choose(value)
  hair.visible=girl
  fabric(0x462820).color.set(girl?0xf0bd65:0x462820)
  fabric(red).color.set(girl?0x962453:red)
  fabric(gold).color.set(girl?0x57d0c7:gold)
  fabric(navy).color.set(girl?0x31253e:navy)
  for(const button of picker.querySelectorAll('[data-id]'))button.setAttribute('aria-pressed',String(button.dataset.id===(girl?'girl':'boy')))
  try{localStorage.setItem('explorer',girl?'girl':'boy')}catch{}
 }
 for(const button of [...picker.children])button.onclick=()=>{choose(button.dataset.id==='girl');button.blur()}
 choose(girl)
 const nodes=[]
 root.traverse(o=>{if(o.isGroup)nodes.push(o)})
 nodes.forEach(batch)
 let switching=false
 // The Blender explorer replaces this procedural one once its GLB is decoded.
 // ?classic keeps the procedural model for comparison.
 const state={model:'procedural',error:null}
 state.ready=new Promise(done=>{
  if(new URLSearchParams(location.search).has('classic'))return done()
  rigged=explorer(scene,{onReady(){state.model='rigged';root.visible=false;rigged.wrap.visible=true;first=true;done()},onError(e){state.error=String(e);console.warn('Using the procedural explorer:',e);done()}})
  rigged.choose(girl)
 })
 let first=false
 let phase=0,pace=0,slide=0,seat=0,angle=0
 const damp=T.MathUtils.damp
 function gamepad(){
  const swap=Array.from(navigator.getGamepads?.()||[]).some(p=>p?.buttons[2]?.pressed)
  if(swap&&!switching)choose(!girl)
  switching=swap
 }
 function pose(s){
  gamepad()
  if(state.model==='rigged'){rigged.pose(first?{...s,snap:true}:s);first=false}else classic(s)
 }
 pose.wear=f=>rigged?.wear(f);pose.dress=()=>rigged?.choose(girl);pose.shift=d=>{rigged?.shift(d);for(const l of limbs)if(l.lock){l.lock[0]+=d.x;l.lock[1]+=d.z}}
 pose.state=state;pose.rigged=()=>rigged;pose.root=()=>state.model==='rigged'?rigged.wrap:root
 return pose
 function classic({x,y,z,vx,vz,ice,drift,ride,slope,dt,t,yaw,snap,sample,stamp,sink,climb}){
  const speed=Math.hypot(vx,vz),run=Math.min(1,Math.max(0,(speed-3)/2))
  pace=damp(pace,Math.min(1,speed/1.3),10,dt)
  slide=damp(slide,ice?1:0,8,dt)
  seat=damp(seat,ride?1:0,14,dt)
  const dtMove=Math.min(1,speed/.55)
  const target=ride?yaw:speed>.16?Math.atan2(-vx,-vz):angle
  const turn=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))
  angle=snap?yaw:angle+turn*(1-Math.exp(-14*dt))
  if(snap){phase=0;seat=ride?1:0;pace=0;slide=0}
  const stride=.84+.38*run
  phase+=dt*speed/stride*(1-slide)
  const walk=pace*(1-slide)*(1-seat)
  const wave=Math.sin(2*Math.PI*phase),lean=T.MathUtils.clamp(turn,-.6,.6)
  const weight=.024*wave*walk
  const rise=.024*Math.cos(4*Math.PI*(phase-.14))*walk
  const ca=Math.cos(angle),sa=Math.sin(angle)
  root.position.set(x+ca*weight,y+.525+rise+.035*seat-.054*slide,z-sa*weight)
  root.rotation.set(slope,angle,0,'YXZ')
  const push=Math.sin(climb*Math.PI*6)*sink
  body.rotation.x=-.32*sink+.1*push-.1*walk-.19*run*walk+.19*seat-.14*slide
  body.rotation.y=.13*wave*walk-.15*lean
  body.rotation.z=-.045*wave*walk+.24*lean*pace+.095*slide*Math.sin(t*.003)-seat*vx*.052
  body.position.y=.005*Math.sin(t*.003)+.007*walk*Math.sin(phase*4*Math.PI)
  hair.rotation.x=-.12*walk*Math.cos(phase*6.28)-.16*run
  hair.rotation.z=.13*wave*walk
  head.rotation.y=.064*Math.sin(t*.002)+.36*lean-body.rotation.y*.65
  head.rotation.x=-.33*sink-body.rotation.x*.6+.09*drift
  for(const limb of limbs){
   const {s,hip,knee,foot,arm,elbow}=limb
   const cycle=(phase+(s===1?.5:0))%1
   const stance=.55-.16*run
   const swing=Math.max(0,(cycle-stance)/(1-stance))
   const lift=Math.sin(Math.PI*swing)
   const reach=stride*stance*.5
   const bx=x+ca*s*.094,bz=z-sa*s*.094
   if(snap||!limb.lock||cycle<limb.last||speed<.1||ice||ride){
    const lead=reach*dtMove*(1-slide)*(1-seat)
    limb.lock=[bx-sa*lead,bz-ca*lead]
    if(!snap&&speed>.5&&!ice&&!ride&&cycle<limb.last)stamp(...limb.lock,angle)
   }
   limb.last=cycle
   const forward=(bx-limb.lock[0])*sa+(bz-limb.lock[1])*ca
   const offset=T.MathUtils.clamp((swing>0?reach*(2*T.MathUtils.smoothstep(swing,0,1)-1):forward)*pace,-.29,.29)*(1-slide)+slide*s*.108
   const terrain=sample(bx-sa*offset,bz-ca*offset)
   const clearance=lift*(.115+.10*run+(drift?.15:0))*walk
   const drop=T.MathUtils.clamp(root.position.y-terrain-.082-clearance,.125,.476)
   const length=T.MathUtils.clamp(Math.hypot(offset,drop),.05,.4759)
   const a=.245,b=.231
   const thigh=Math.atan2(offset,drop)+Math.acos(T.MathUtils.clamp((a*a+length*length-b*b)/(2*a*length),-1,1))
   const shin=-Math.acos(T.MathUtils.clamp((length*length-a*a-b*b)/(2*a*b),-1,1))
   hip.rotation.x=T.MathUtils.lerp(thigh,1.72,seat)
   knee.rotation.x=T.MathUtils.lerp(shin,-.25,seat)
   const grade=Math.atan((sample(bx-sa*.12,bz-ca*.12)-sample(bx+sa*.12,bz+ca*.12))/.24)
   foot.rotation.x=(-thigh-shin+grade-.27*lift)*(1-seat)-.23*seat
   arm.rotation.z=s*(sink*.7+.14+.85*slide+.45*seat+.08*walk*Math.cos(phase*6.28))
   arm.rotation.x=sink*1.43+s*push*.51-offset*2.25*walk-.14-.38*run*walk+.18*seat+slide*s*.28
   elbow.rotation.x=sink*.65+.26+.8*run*walk+.23*seat+.12*walk*lift
  }
  flex()
 }
}
