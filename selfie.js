// Selfies: the child turns round to face the camera, so the view behind becomes the backdrop. Dragging turns both,
// to choose the background; the child strikes one of a few poses and keeps looking into the lens.
import * as T from 'three'
const {sin,cos,PI,max,min}=Math,{damp,clamp}=T.MathUtils,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
// Hands: where the palm is (left, up from the soles, forward), which way fingers and palm point.
const POSES=[
 {name:'Selfie',R:t=>[[-.17,1.02,.52],[-.05,.25,1],[.45,.1,1]],L:null,add:{chest:[-2,12,0],neck:[0,-4,5],head:[-2,-8,8]},turn:.10},
 {name:'Wave',L:t=>[[(innerHeight>innerWidth?.205:.27)+.04*sin(t*9),1.235,.15],[.28*sin(t*9)+.10,1,.05],[0,.05,1]],R:null,add:{chest:[0,-3,-3],neck:[0,0,-3],head:[-2,2,-6]},turn:-.06},
 {name:'Hooray',L:t=>[[.25,1.44+.02*sin(t*5),.05],[.25,1,.05],[-.1,.05,1]],R:t=>[[-.25,1.44+.02*sin(t*5+1),.05],[-.25,1,.05],[.1,.05,1]],add:{spine:[-3],chest:[-5],head:[-6,0,3]},turn:0},
 {name:'Heart hands',L:t=>[[.050,.985+.006*sin(t*3),.265],[-.42,.86,.12],[-.86,-.42,-.05]],R:t=>[[-.050,.985+.006*sin(t*3),.265],[.42,.86,.12],[.86,-.42,-.05]],add:{chest:[3],neck:[2,0,4],head:[2,0,9]},turn:0},
 {name:'Hands on hips',L:()=>[[.185,.74,.045],[-.35,-.45,.55],[-1,0,-.1]],R:()=>[[-.185,.74,.045],[.35,-.45,.55],[1,0,-.1]],add:{hips:[0,0,-3],spine:[-2,0,2],chest:[-4,6,3],head:[0,-6,7]},turn:.14}]
for(const p of POSES)for(const k in p.add)while(p.add[k].length<3)p.add[k].push(0)
export function selfies(){
 const hands={L:{p:V(),f:V(),n:V(),w:0},R:{p:V(),f:V(),n:V(),w:0}};let on=false,amount=0,clock=0,pose=0,settle=0,faceY=null
 return {
  get on(){return on},get amount(){return amount},get pose(){return POSES[pose].name},get faceY(){return faceY},get arriving(){return on&&clock<.9},
  start(){on=true;clock=0;pose=0;settle=0},stop(){on=false},next(){pose=(pose+1)%POSES.length;settle=0;return POSES[pose].name},
  // Whether the child has turned round and is ready for a picture.
  get ready(){return on&&amount>.85&&settle>.6},
  // Returns what the body should do, in the same form as playing in the snow does.
  update(dt,{x,y,z,yaw,angle,head}){
   clock+=dt;amount=damp(amount,on?1:0,on?4:7,dt);if(amount<.002)amount=0;settle=min(1,settle+dt*1.8)
   if(head!=null)faceY=faceY==null||!amount?head:damp(faceY,head,6,dt)
   if(!on){for(const k in hands)hands[k].w=0;return null}
   const P=POSES[pose],s=sin(angle),c=cos(angle),spin=(v,[a,b,d])=>v.set(-c*a-s*d,b,s*a-c*d),w=clamp(amount*1.3-.3,0,1)
   for(const k of ['L','R']){const h=hands[k],f=P[k];h.w=damp(h.w,f?w:0,7,dt);if(f){const [p,q,n]=f(clock);spin(tmp,p);tmp.x+=x;tmp.y+=y;tmp.z+=z;if(h.w<.03)h.p.copy(tmp);else h.p.lerp(tmp,1-Math.exp(-12*dt));spin(tmp,q);h.f.lerp(tmp,1-Math.exp(-10*dt));if(h.f.lengthSq()<.01)h.f.copy(tmp);spin(tmp,n);h.n.lerp(tmp,1-Math.exp(-10*dt));if(h.n.lengthSq()<.01)h.n.copy(tmp)}}
   return {lock:true,vx:0,vz:0,slow:1,face:yaw+PI+P.turn,act:{add:P.add,addW:w*settle,hands}}
  }}
}
const tmp=V()
