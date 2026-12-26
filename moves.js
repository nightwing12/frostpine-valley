// The in-between movements: into and out of deep snow, onto and off the tube, a hand on the cabin door.
import * as T from 'three'
import {pose,track,vec} from './acts.js'
const {clamp,smoothstep:ss}=T.MathUtils,{sin,cos,PI,hypot}=Math
export const CLIMB=2.5,MOUNT=1.0,OFF=1.55,DUST=1.9,FALL=.75
const stand=pose({}),braced=pose({hips:[14],spine:[12],chest:[8],neck:[-8],head:[-14],thigh:[-14],shin:[22],foot:[-6]},{pos:[0,.08,.04]})
// Hands on the edge, a push, one knee up, the other foot through, and up.
const climbing=track([[0,pose({hips:[8],spine:[8],chest:[6],head:[-6]},{pos:[0,0,0]})],[.16,braced],
 [.36,pose({hips:[28,4],spine:[14,3],chest:[8],neck:[-12],head:[-22],thighL:[6],shinL:[30],thighR:[-46,0,10],shinR:[84],foot:[10]},{pos:[0,.17,.10]})],
 [.56,pose({hips:[54,-5,4],spine:[14],chest:[6],neck:[-14],head:[-30],thighR:[-122,0,16],shinR:[116],footR:[14],thighL:[-10],shinL:[34],footL:[34]},{pos:[0,.09,.10]})],
 [.74,pose({hips:[38,4],spine:[14],chest:[6],neck:[-10],head:[-16],thighR:[-104,0,8],shinR:[104],footR:[-16],thighL:[-56,0,10],shinL:[118],footL:[26]},{pos:[0,-.24,.02]})],
 [.88,pose({hips:[26],spine:[14],chest:[6],head:[-14],thighR:[-62,0,4],shinR:[70],footR:[-20],thighL:[-38,0,4],shinL:[62],footL:[-6]},{pos:[0,-.11,-.02]})],[1,stand]])
const falling=track([[0,stand],[.22,pose({hips:[-5],spine:[-4],head:[8],upperarm:[-30,0,72],forearm:[-26],thigh:[-20],shin:[36]})],[.5,pose({hips:[12],spine:[10],head:[4],upperarm:[-34,0,42],forearm:[-30]})],[FALL,stand]])
// Bend and sweep the snow from both legs, twice, then a little shake.
const dusting=track([[0,stand],[.32,pose({hips:[24],spine:[20],chest:[10],head:[2],thigh:[-24],shin:[14]},{pos:[0,-.015,-.06]})],[1.15,pose({hips:[26],spine:[20],chest:[10],head:[0],thigh:[-26],shin:[14]},{pos:[0,-.015,-.06]})],[1.5,pose({hips:[2],chest:[0,9],spine:[0,5],head:[0,-6]})],[1.7,pose({hips:[2],chest:[0,-7],spine:[0,-4],head:[0,5]})],[DUST,stand]])
const leaping=track([[0,pose({hips:[44],spine:[22],chest:[10],neck:[-10],head:[-32]},{pos:[0,-.07,-.05]})],[.32,pose({hips:[40],spine:[20],chest:[10],neck:[-8],head:[-28],thigh:[-56],shin:[62]},{pos:[0,-.09,-.04]})],[.60,pose({hips:[-4],spine:[10],chest:[8],head:[-4],thigh:[-84,0,8],shin:[70],upperarm:[-30,0,56],forearm:[-24]})],[MOUNT,pose({hips:[-14],spine:[14],chest:[8],head:[0],thigh:[-92,0,8],shin:[62],upperarm:[-10,0,30],forearm:[-30]})]])
const leaving=track([[0,pose({hips:[-10],spine:[14],chest:[8],thigh:[-92,0,8],shin:[70],foot:[8]})],[.45,pose({hips:[20],spine:[26],chest:[12],neck:[-6],head:[-12],thigh:[-112,0,10],shin:[112],foot:[-6]},{pos:[0,.02,.03]})],[.82,pose({hips:[34],spine:[20],chest:[8],neck:[-8],head:[-16],thighL:[-98,0,8],shinL:[92],thighR:[-54,0,8],shinR:[96],foot:[-18]},{pos:[0,-.20,-.02]})],[1.12,pose({hips:[14],spine:[8],chest:[4],head:[-6],thighL:[-34],shinL:[38],thighR:[-8],shinR:[22],foot:[-6]},{pos:[0,-.045,0]})],[OFF,stand]])
const swipe={L:vec([0,.24,.60,.12],[.32,.13,.52,.17],[.55,.13,.26,.18],[.72,.14,.50,.19],[.95,.13,.25,.18],[1.2,.17,.52,.17],[1.55,.24,.60,.12]),R:vec([0,-.24,.60,.12],[.40,-.13,.52,.17],[.63,-.13,.26,.18],[.80,-.14,.50,.19],[1.03,-.13,.25,.18],[1.26,-.17,.52,.17],[1.55,-.24,.60,.12])}
export function moves({spray,cover}){
 const V=()=>new T.Vector3(),hands={L:{p:V(),w:0,f:V(),n:V()},R:{p:V(),w:0,f:V(),n:V()}},SIDE=[['L',1],['R',-1]],F=V(),L=V(),edge={L:V(),R:V()},from=V(),glide=V()
 let was=false,fell=9,dust=9,fade=1,planted=false,board=9,off=9,puffs=0
 const set=(k,x,y,z,w,f,n)=>{const h=hands[k];h.p.set(x,y,z);h.w=w;h.f.copy(f);h.n.copy(n)}
 const local=(k,s,p,w,n)=>set(k,s.x+L.x*p[0]+F.x*p[2],s.y+p[1],s.z+L.z*p[0]+F.z*p[2],w,V().copy(F).add(V().set(0,-.9,0)),n)
 return {
  board(){board=0;off=9;dust=fell=9},leave(s){off=0;from.set(s.x,0,s.z);glide.set(s.vx,0,s.vz)},stop(){board=off=dust=fell=9;was=planted=false},
  get off(){return off<OFF},get tube(){const k=.22*(1-Math.exp(-off*4.5));return [from.x+glide.x*k,from.z+glide.z*k]},
  // How much of the hole is still above the knees at this point of the climb.
  sunk:c=>1-ss(c,.06,.80),
  // Returns {act, seat, lift, back, lock, to, face} or null when nothing of its own is going on.
  update(dt,s){
   const {x,z,y,angle,ride,stuck,climb,input,busy}=s;F.set(-sin(angle),0,-cos(angle));L.set(-cos(angle),0,sin(angle));for(const k in hands)hands[k].w=0
   if(ride){
    if(board>=MOUNT)return null;board+=dt;const t=board,k=ss(t,.40,.74),grip=1-ss(t,.34,.50);
    for(const [n,q] of SIDE)set(n,x+L.x*.27*q-F.x*.44,y+.38,z+L.z*.27*q-F.z*.44,grip,V().copy(F).add(V().set(0,-.5,0)),V().set(0,-1,0).addScaledVector(F,.4))
    return {act:{pose:leaping(t),w:ss(t,0,.1)*(1-ss(t,.72,MOUNT)),legs:ss(t,.28,.42),hands},seat:k,lift:.24*sin(PI*clamp((t-.36)/.42,0,1)),back:.64*(1-k)}
   }
   if(off<OFF){
    off+=dt;const t=off,k=1-ss(t,.40,.82),go=ss(t,.42,1.12),[tx,tz]=this.tube
    for(const [n,q] of SIDE)set(n,tx+L.x*.50*q+F.x*.10,y+.36,tz+L.z*.50*q+F.z*.10,ss(t,.10,.34)*(1-ss(t,.62,.84)),V().copy(F).add(V().set(0,-.4,0)),V().set(0,-1,0))
    return {act:{pose:leaving(t),w:ss(t,.05,.35)*(1-ss(t,1.25,OFF)),hands,free:1-ss(t,1.0,1.3)},seat:k,lift:.10*sin(PI*clamp((t-.46)/.46,0,1)),back:0,lock:true,to:[tx+F.x*.98*go,tz+F.z*.98*go]}
   }
   if(stuck&&!was){fell=0;planted=false}if(!stuck&&was&&climb>=1)dust=0,fade=1;was=stuck
   if(stuck){
    if(fell<FALL){fell+=dt;if(climb<=0)return {act:{pose:falling(fell),w:ss(fell,0,.12)*(1-ss(fell,.5,FALL)),hands}}}
    if(climb<=0)return null
    if(!planted){planted=true;from.set(x,0,z);for(const [n,q] of SIDE){const p=edge[n].set(x+F.x*.40+L.x*.21*q,0,z+F.z*.40+L.z*.21*q);p.y=cover(p.x,p.z)+.02}}
    const c=climb,g=ss(c,.03,.14)*(1-ss(c,.66,.80)),go=.50*ss(c,.34,.96),q=s.working?sin(c*46)*(1-c):0,P=climbing(c);P.chest[2]+=3*q;P.hips[2]+=2*q
    for(const [n] of SIDE){const p=edge[n];set(n,p.x,p.y,p.z,g,V().copy(F).add(V().set(0,-.12,0)),V().set(0,-1,0))}
    return {act:{pose:P,w:ss(c,0,.10),hands,free:1-ss(c,.90,1)},lock:true,to:[from.x+F.x*go,from.z+F.z*go]}
   }
   if(dust<DUST){
    dust+=dt;if(input||busy)fade=Math.max(0,fade-dt*4.5);if(fade<=0){dust=9;return null}const w=ss(dust,0,.25)*(1-ss(dust,DUST-.3,DUST))*fade,r=ss(dust,.05,.32)*(1-ss(dust,1.2,1.5))*fade
    for(const [n,q] of SIDE)local(n,s,swipe[n](dust),r,V().copy(F).negate().addScaledVector(L,-.3*q))
    const beat=Math.floor(dust/.2);if(beat!==puffs&&dust>.4&&dust<1.25){puffs=beat;spray.burst(x+F.x*.16,y+.36,z+F.z*.16,F.x*.3,.1,F.z*.3,5,.35)}
    return {act:{pose:dusting(dust),w,hands}}
   }
   // The nearer hand goes to the handle and swings the door.
   const d=s.door;if(d&&!busy){const right=(d.x-x)*L.x+(d.z-z)*L.z<0,k=right?'R':'L',l=hypot(d.x-x-L.x*(right?-.14:.14),d.y-(y+.88),d.z-z-L.z*(right?-.14:.14)),ahead=(d.x-x)*F.x+(d.z-z)*F.z;
    const w=(1-ss(l,.55,.90))*ss(ahead,-.12,.06)*d.w;if(w>.01){set(k,d.x,d.y,d.z,w,V().copy(F).add(V().set(0,.15,0)),V().copy(F).addScaledVector(L,right?.3:-.3));return {act:{w:0,hands}}}}
   return null
  }
 }
}
