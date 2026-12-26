// Keyed whole-body actions, hand placement and the removable backpack for the rigged explorer.
// Angles are degrees in rig space (+Z forward, +X the child's left), the same convention as character/motion.py.
import * as T from 'three'
const {clamp}=T.MathUtils,D=Math.PI/180
const q=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),vd=new T.Vector3(),m1=new T.Matrix4(),m2=new T.Matrix4()
const SIDES=[['L',1],['R',-1]]
function base(){
 const p={hips:[0,0,0],spine:[1,0,0],chest:[-1,0,0],neck:[3,0,0],head:[-3,0,0]}
 for(const [k,s] of SIDES)Object.assign(p,{['thigh'+k]:[0,0,-3.8*s],['shin'+k]:[0,0,-.9*s],['foot'+k]:[0,6*s,4.7*s],['toe'+k]:[0,0,0],['clavicle'+k]:[0,0,-3*s],['upperarm'+k]:[4,0,-27*s],['forearm'+k]:[10,-8*s,-9*s],['hand'+k]:[14,0,-5*s]})
 return p
}
// "thigh" sets both sides, mirrored; "thighL" sets one. Values add to the standing pose.
export function pose(changes,extra={}){
 const p=base();for(const [name,v] of Object.entries(changes)){const add=(k,s)=>{p[k][0]+=v[0];p[k][1]+=(v[1]||0)*s;p[k][2]+=(v[2]||0)*s};if(p[name])add(name,1);else for(const [k,s] of SIDES)add(name+k,s)}
 p.pos=[0,-.004,0];p.free=[0];p.lie=[0];for(const k in extra)p[k]=[].concat(extra[k]);return p
}
// Monotone cubic curves: smooth through every key without overshooting any of them.
export function track(keys){
 const x=keys.map(k=>k[0]),names=Object.keys(keys[0][1]),n=x.length,curves={}
 for(const name of names)curves[name]=keys[0][1][name].map((_,c)=>{
  const y=keys.map(k=>k[1][name][c]),d=[],m=[];for(let i=0;i<n-1;i++)d.push((y[i+1]-y[i])/(x[i+1]-x[i]))
  for(let i=0;i<n;i++)m.push(i===0||i===n-1||d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));return {y,m}})
 const out={};for(const name of names)out[name]=[]
 return t=>{t=clamp(t,x[0],x[n-1]);let i=0;while(i<n-2&&t>x[i+1])i++;const h=x[i+1]-x[i],u=(t-x[i])/h,a=u*u*(3-2*u),b=u*(1-u)*(1-u),c=-u*u*(1-u)
  for(const name of names)curves[name].forEach(({y,m},k)=>out[name][k]=y[i]+(y[i+1]-y[i])*a+h*(m[i]*b+m[i+1]*c));return out}
}
export const vec=(...keys)=>{const f=track(keys.map(([t,...v])=>[t,{v}]));return t=>f(t).v}

const stand=pose({}),squat=pose({hips:[24],spine:[16],chest:[8],neck:[-6],head:[-14],thigh:[-78,0,9],shin:[112],foot:[-34],upperarm:[-20],forearm:[-30]},{pos:[0,-.30,-.10]})
export const flat=(arm,leg,more={})=>pose({hips:[-90],spine:[1],chest:[2],neck:[-2],head:[5],thigh:[3,0,leg],shin:[4],foot:[24,6,0],upperarm:[4,0,arm],forearm:[9,0,4],...more},{pos:[0,-.622,-.42],free:1,lie:1})
const sitting=pose({hips:[-22],spine:[18],chest:[10],neck:[4],head:[2],thigh:[-112,0,6],shin:[112],foot:[20],upperarm:[34,0,10],forearm:[4]},{pos:[0,-.545,-.33],free:.35})
export const ANGEL={sweepFrom:3.75,sweep:1.3,count:4}
ANGEL.sweepTo=ANGEL.sweepFrom+ANGEL.sweep*ANGEL.count;ANGEL.end=ANGEL.sweepTo+4.3
const E0=ANGEL.sweepTo
const angelKeys=[[0,stand],
 [.45,pose({hips:[2,-6],spine:[3,-8,-3],chest:[4,-12,-3],neck:[4],head:[4,-14],upperarmR:[24,0,-20],forearmR:[-46],upperarmL:[-34,0,2],forearmL:[-72]})],
 [1.0,pose({hips:[12,-8],spine:[10,-10,-4],chest:[8,-14,-4],head:[6,-18],thigh:[-22],shin:[36],foot:[-14],upperarmR:[14,0,-28],forearmR:[-16],upperarmL:[-12],forearmL:[-30]},{pos:[0,-.06,-.02]})],
 [1.75,pose({hips:[16],spine:[20],chest:[10],neck:[-4],head:[-8],thigh:[-92,0,10],shin:[124],foot:[-32],upperarm:[40,0,-8],forearm:[2]},{pos:[0,-.33,-.17]})],
 [2.3,sitting],
 [2.75,pose({hips:[-52],spine:[16],chest:[10],neck:[12],head:[14],thigh:[-62,0,5],shin:[72],foot:[14],upperarm:[36,0,-16],forearm:[-10]},{pos:[0,-.60,-.38],free:.85,lie:.55})],
 [3.3,flat(4,0,{neck:[4],head:[10]})],[3.6,flat(2,0)],[E0+.15,flat(2,0)],
 [E0+.75,pose({hips:[-48],spine:[22],chest:[16],neck:[14],head:[12],thigh:[-52,0,6],shin:[60],foot:[14],upperarm:[-34,0,0],forearm:[-22]},{pos:[0,-.60,-.38],free:.85,lie:.5})],
 [E0+1.3,pose({hips:[-10],spine:[24],chest:[14],neck:[2],head:[-4],thigh:[-114,0,8],shin:[122],foot:[2],upperarm:[-44,0,2],forearm:[-24]},{pos:[0,-.535,-.27],free:.2})],
 [E0+1.95,pose({hips:[38],spine:[22],chest:[8],neck:[-10],head:[-22],thigh:[-104,0,10],shin:[118],foot:[-34],upperarm:[-42],forearm:[-30]},{pos:[0,-.33,-.05]})],
 [E0+2.6,pose({hips:[10],spine:[6],chest:[2],head:[-4],thigh:[-16],shin:[24],foot:[-8]},{pos:[0,-.03,0]})],
 [E0+3.1,pose({hips:[2,14],spine:[2,16],chest:[0,20],neck:[4,16],head:[4,24],forearm:[-12]})],[E0+3.7,pose({chest:[3,-6],upperarmR:[20,0,-16],forearmR:[-50],upperarmL:[-20],forearmL:[-60]})],[E0+4.3,stand]]
const angelTrack=track(angelKeys)
export function angelPose(t){
 const p=angelTrack(t),u=(t-ANGEL.sweepFrom)/ANGEL.sweep
 if(u>0&&u<ANGEL.count){
  // Arms travel from the hips to above the shoulders, trailed slightly by the hands; legs open and close.
  const w=.5-.5*Math.cos(2*Math.PI*u),h=.5-.5*Math.cos(2*Math.PI*Math.max(0,u-.045)),roll=Math.sin(2*Math.PI*u)
  for(const [k,s] of SIDES){p['clavicle'+k][2]+=14*w*s;p['upperarm'+k][2]+=88*w*s;p['forearm'+k][2]+=(13*h-2)*s;p['hand'+k][2]+=10*(h-w)*s*6;p['thigh'+k][2]+=25*w*s;p['foot'+k][1]+=5*w*s}
  p.hips[1]+=1.2*roll;p.head[1]+=3*Math.sin(Math.PI*u*.5);p.chest[0]+=.8*Math.sin(5*u)
 }
 return p
}
const reachDown=pose({hips:[34],spine:[28],chest:[18],neck:[-6],head:[-6],thigh:[-86,0,9],shin:[112],foot:[-28]},{pos:[0,-.33,-.09]})
export const SCOOP=2.1,THROW=.95,PLACE=1.05,LIFT=1.25,DECOR=2.6,PAT=1.1,DRESS=3.1
const scoopTrack=track([[0,stand],[.5,reachDown],[.88,reachDown],[1.35,pose({hips:[5],spine:[6],chest:[6],neck:[8],head:[12]},{pos:[0,-.02,0]})],[1.85,pose({spine:[3],chest:[3],neck:[6],head:[10]})],[SCOOP,stand]])
const liftTrack=track([[0,pose({hips:[30],spine:[24],chest:[14],head:[-18],thigh:[-60],shin:[80],foot:[-22]},{pos:[0,-.17,-.09]})],[.4,pose({hips:[34],spine:[24],chest:[14],head:[-16],thigh:[-92,0,12],shin:[118],foot:[-28]},{pos:[0,-.34,-.13]})],[.9,pose({hips:[8],spine:[-3],chest:[-4],head:[-2],thigh:[-24,0,6],shin:[32],foot:[-10]},{pos:[0,-.06,-.03]})],[LIFT,pose({hips:[-4],spine:[-5],chest:[-4],head:[6],thigh:[-3],shin:[10]},{pos:[0,-.012,-.02]})]])
const placeTrack=track([[0,pose({hips:[-4],spine:[-5],chest:[-4],head:[6],thigh:[-3],shin:[10]},{pos:[0,-.012,-.02]})],[.5,pose({hips:[10],spine:[4],chest:[6],head:[-12],toe:[-18],foot:[18]},{pos:[0,.030,.05]})],[.7,pose({hips:[10],spine:[5],chest:[6],head:[-8]},{pos:[0,.012,.05]})],[PLACE,stand]])
const decorTrack=track([[0,stand],[.5,pose({chest:[2,-10,-2],spine:[2,-6],head:[4,-12,3]})],[.95,pose({chest:[2,-6],head:[14,-6]})],[1.45,pose({hips:[8],spine:[6],chest:[6,8],head:[-10]},{pos:[0,.005,.03]})],[2.15,pose({hips:[8],spine:[6],chest:[6,8],head:[-8]},{pos:[0,.005,.03]})],[DECOR,stand]])
// Both hands go behind to the pack, come forward with something, then place it: arms at chest height, a hat up on tiptoe.
const dressTrack=up=>track([[0,stand],[.5,pose({chest:[-3],spine:[-2],head:[5]})],[.95,pose({chest:[1],head:[12]})],[1.35,pose({chest:[2],head:[up?4:8]})],
 [1.95,up?pose({hips:[9],spine:[4],chest:[3],head:[-20],toe:[-20],foot:[20]},{pos:[0,.036,.055]}):pose({hips:[10],spine:[7],chest:[6],head:[-8]},{pos:[0,0,.04]})],
 [2.45,up?pose({hips:[9],spine:[4],chest:[3],head:[-20],toe:[-16],foot:[16]},{pos:[0,.030,.055]}):pose({hips:[10],spine:[7],chest:[6],head:[-6]},{pos:[0,0,.04]})],[DRESS,stand]])
const patTrack=track([[0,pose({hips:[24],spine:[20],chest:[10],head:[-14]},{pos:[0,-.10,-.06]})],[.75,pose({hips:[24],spine:[18],chest:[10],head:[-10]},{pos:[0,-.10,-.05]})],[PAT,stand]])
export const TRACKS={angel:angelPose,scoop:scoopTrack,lift:liftTrack,place:placeTrack,decor:decorTrack,pat:patTrack,sticks:dressTrack(false),hat:dressTrack(true)}
export const HANDS={
 // Local hand paths: x to the child's left, y up from the soles, z forward.
 scoop:{R:vec([0,-.24,.60,.12],[.5,-.13,.06,.40],[.82,-.055,.055,.40],[1.3,-.050,.79,.27],[1.8,-.05,.79,.27],[SCOOP,-.17,.76,.25]),L:vec([0,.24,.60,.12],[.5,.13,.06,.40],[.82,.055,.055,.40],[1.3,.050,.82,.27],[1.8,.05,.82,.27],[SCOOP,.22,.62,.12])},
 throw:{R:vec([0,-.17,.76,.25],[.30,-.27,1.17,-.15],[.42,-.20,1.27,.14],[.48,-.11,1.17,.36],[.64,.07,.74,.30],[THROW,-.20,.60,.12]),L:vec([0,.22,.62,.12],[.30,.15,1.00,.36],[.48,.24,.78,.10],[THROW,.24,.60,.10])},
 decorOut:vec([0,-.24,.60,.12],[.5,-.13,1.03,-.15],[.78,-.12,1.02,-.16],[1.15,-.13,1.00,.26])}
export const throwTwist=track([[0,{chest:[0,0,0],spine:[0,0,0],hips:[0,0,0],head:[0,0,0]}],[.30,{chest:[-7,-22,-3],spine:[-3,-12,0],hips:[0,-7,0],head:[2,24,0]}],[.48,{chest:[10,13,2],spine:[6,9,0],hips:[3,5,0],head:[-8,-16,0]}],[.64,{chest:[15,20,3],spine:[9,11,0],hips:[4,6,0],head:[-14,-20,0]}],[THROW,{chest:[0,0,0],spine:[0,0,0],hips:[0,0,0],head:[0,0,0]}]])
// Bent over the ball: low and folded for a small one, driving forward for a big one.
export function rollPose(r,out={}){const k=clamp((r-.08)/.24,0,1),trunk=84-38*k,tilt=trunk*.44;return {hips:[tilt,0,0],spine:[trunk*.32,0,0],chest:[trunk*.24,0,0],neck:[-trunk*.14,0,0],head:[-trunk*.34,0,0],thighL:[-tilt,0,0],thighR:[-tilt,0,0],pos:[0,-.225+.145*k,-.11+.05*k]}}

const LEG=/^(thigh|shin|foot|toe)/
export function actor(rig,turn){
 const {bones,model}=rig,all=Object.values(bones),rest=bones.hips.userData.rest,clean=all.map(()=>new T.Quaternion()),cleanHips=new T.Vector3();let saved=false
 const at=(b,v)=>b.getWorldPosition(v)
 const arms={};for(const [k,s] of SIDES){
  const up=bones['upperarm'+k],fore=bones['forearm'+k],hand=bones['hand'+k],a=at(up,new T.Vector3()),b=at(fore,new T.Vector3()),c=at(hand,new T.Vector3()),f=c.clone().sub(b).normalize(),n=new T.Vector3(-s*.72,-.68,.12);n.addScaledVector(f,-n.dot(f)).normalize()
  arms[k]={s,up,fore,hand,a:a.distanceTo(b),b:b.distanceTo(c),f,n,basis:new T.Matrix4().makeBasis(f,n,vc.crossVectors(f,n).clone()).transpose()}
 }
 // The mixer skips unchanged tracks, so edits are undone before it runs again.
 function before(){if(saved){all.forEach((b,i)=>b.quaternion.copy(clean[i]));bones.hips.position.copy(cleanHips)}}
 function after(){all.forEach((b,i)=>clean[i].copy(b.quaternion));cleanHips.copy(bones.hips.position);saved=true}
 const angle=v=>q.setFromEuler(e.set(v[0]*D,v[1]*D,v[2]*D,'YXZ'))
 function body(act){
  if(act.pose&&act.w>0){const legs=act.legs??1;for(const n in act.pose)if(bones[n])bones[n].quaternion.slerp(angle(act.pose[n]),act.w*(LEG.test(n)?legs:1));const p=act.pose.pos;bones.hips.position.lerp(va.set(rest.x+p[0],rest.y+p[1],rest.z+p[2]),act.w)}
  if(act.add&&act.addW>0){for(const n in act.add)if(bones[n]){const v=act.add[n];bones[n].quaternion.multiply(q2.identity().slerp(angle(v),act.addW))}const p=act.add.pos;if(p)bones.hips.position.add(va.set(...p).multiplyScalar(act.addW))}
 }
 // Two-bone arm: the elbow hangs down, out and behind; the palm is turned to the requested surface.
 function reach(k,{p,w,f,n}){
  if(!(w>0))return;const {s,up,fore,hand,a,b,basis}=arms[k],keep=[up,fore,hand].map(o=>o.quaternion.clone())
  const R=model.getWorldQuaternion(new T.Quaternion()),palm=vd.copy(p);if(f)palm.addScaledVector(f,-.062)
  if(n)palm.addScaledVector(n,-.026)
  const S=at(up,new T.Vector3()),d=palm.clone().sub(S),l=clamp(d.length(),.165,(a+b)*.985);d.normalize()
  const pole=vc.set(s*.75,-.75,-.55).applyQuaternion(R);pole.addScaledVector(d,-pole.dot(d)).normalize()
  const c=clamp((a*a+l*l-b*b)/(2*a*l),-1,1),elbow=S.clone().addScaledVector(d,a*c).addScaledVector(pole,a*Math.sqrt(1-c*c)),wrist=S.clone().addScaledVector(d,l)
  turn(up,q2.setFromUnitVectors(at(fore,va).sub(S).normalize(),elbow.clone().sub(S).normalize()));at(fore,vb)
  turn(fore,q2.setFromUnitVectors(at(hand,va).sub(vb).normalize(),wrist.sub(vb).normalize()))
  if(f&&n){const F=f.clone().normalize(),N=n.clone();N.addScaledVector(F,-N.dot(F)).normalize();m1.makeBasis(F,N,new T.Vector3().crossVectors(F,N)).multiply(basis);const want=q.setFromRotationMatrix(m1);hand.parent.getWorldQuaternion(q3);const local=q3.invert().multiply(want)
   // Wrists only bend so far.
   const swing=hand.quaternion.angleTo(local);hand.quaternion.slerp(local,swing>1.35?1.35/swing:1);hand.updateMatrixWorld(true)}
  if(w<1)[up,fore,hand].forEach((o,i)=>o.quaternion.slerp(keep[i],1-w));up.updateMatrixWorld(true)
 }
 function palm(k,out){const {hand,f,n}=arms[k];hand.getWorldQuaternion(q);at(hand,out);return out.add(va.copy(f).multiplyScalar(.062).applyQuaternion(q)).add(va.copy(n).multiplyScalar(.026).applyQuaternion(q))}
 return {before,after,body,reach,palm}
}

// Splits the worn backpack (bag and harness) into a rigid copy that can stand in the snow.
export function removablePack(rig,scene){
 const packIndex=rig.parts[0].skeleton.bones.indexOf(rig.bones.pack),prop=new T.Group(),swaps=[],origin=rig.bones.pack.userData.restWorld
 for(const o of rig.parts){
  if(!['pack','trim','metal'].includes(o.material.name)||/^(girl|boy)/.test(o.name))continue
  const g=o.geometry,ix=g.index.array,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,N=si.count,up=Int32Array.from({length:N},(_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
  for(let i=0;i<ix.length;i+=3){const a=find(ix[i]);up[find(ix[i+1])]=a;up[find(ix[i+2])]=a}
  const own=new Uint8Array(N);for(let i=0;i<N;i++)for(let c=0;c<4;c++)if(si.getComponent(i,c)===packIndex&&sw.getComponent(i,c)>.02)own[find(i)]=1
  const gone=[],stay=[];for(let i=0;i<ix.length;i+=3)(own[find(ix[i])]||o.material.name==='pack'?gone:stay).push(ix[i],ix[i+1],ix[i+2])
  if(!gone.length)continue
  const h=new T.BufferGeometry();for(const k of ['position','normal','uv','tangent','color'])if(g.attributes[k])h.setAttribute(k,g.attributes[k]);h.setIndex(gone)
  const m=new T.Mesh(h,o.material);m.position.copy(origin).negate();m.receiveShadow=true;m.frustumCulled=false;m.layers.enable(3);prop.add(m);swaps.push([o,g.index,new T.BufferAttribute(new ix.constructor(stay),1)])
 }
 prop.visible=false;scene.add(prop);let off=false
 return {prop,wear(on){if(on===!off)return;off=!on;prop.visible=off;for(const [o,full,part] of swaps)o.geometry.setIndex(on?full:part)},get off(){return off}}
}
