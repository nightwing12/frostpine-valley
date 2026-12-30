// Deep snow. Wind heaps it up beside the forest trail, below the tubing runs, near the hilltops and round the meadow.
// Everything that needs to know (the land, boots, animals, sounds) asks deep(x, z): below 1 is inside a drift, and the
// further below, the nearer its middle. Some drifts hide a pocket where a child sinks in to the waist.
import {OX,FORK,PATHS,offTrail,offGuide,offLair} from './woods.js'
import {reach} from './links.js'
import {RUNS} from './runs.js' // only used once everything is loaded
const {sin,cos,hypot,atan2,min,max,PI}=Math
const area=x=>x<230?0:x<700?1:x<1400?2:x<1950?3:x<2500?4:5
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u)
// x, z, half length, half width, turn, wobble seed, pocket radius
const patch=(x,z,a,b,turn=0,seed=1,pocket=0)=>({x,z,a,b,c:cos(turn),s:sin(turn),seed,pocket,far:max(a,b)*1.2})
const LIST=[[patch(-20,-3,4.6,3.0,1.3,2),patch(-15,19,4.2,2.7,.25,5),patch(9,23.5,3.6,2.3,-.2,8)],[],[],[],[],[]]
const clear=(i,x,z,r)=>reach(i,x,z)>21.5+r
function forest(){
 let n=9173;const rand=()=>(n=n*16807%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rand(),signs=[[0,3.4],[2.6,84.5],[-37.4,-86],[37.4,-86]]
 // The forest: some lap right against the trail, others wait a few steps further in.
 for(let k=0,pockets=0;LIST[3].length<30&&k<6000;k++){
  const path=PATHS[k%3],[u,v]=path[Math.floor(R(4,path.length-4))],turn=rand()*PI,big=LIST[3].length<9,a=big?R(3.2,4.2):R(1.9,3.0),b=a*R(.60,.85),d=R(b+.7,a+(k%2?2:3.5)),t=rand()*2*PI,x=u+cos(t)*d,z=v+sin(t)*d,r=a*1.15
  if(offTrail(x,z)<a*1.12+.75||offTrail(x,z)>a+3.4||offGuide(x,z)<a+1||hypot(x-FORK[0],z-FORK[1])<a+9||Math.abs(z)>90||!clear(3,x,z,r)||signs.some(([p,q])=>hypot(OX+p-x,q-z)<a+2.5)||LIST[3].some(o=>hypot(o.x-x,o.z-z)<o.far+r+1.2))continue
  const pocket=big&&pockets<5?(pockets++,1.25):0;LIST[3].push(patch(x,z,a,b,turn,k,pocket))
 }
 LIST[3]=LIST[3].filter(o=>offLair(o.x,o.z)>o.far+.6)
}
// The hills: at the foot of each run, and on the shoulder beside the start, always clear of the tubing lane.
let done=false
function hills(){
 done=true;forest();let n=4177;const rand=()=>(n=n*16807%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rand()
 const off=(i,x,z,r)=>{const run=RUNS[i];if(z>run.finish+6+r)return true;for(let q=-r;q<=r;q+=1)if(Math.abs(x-run.cx(z+q))<run.half+r+.8)return false;return true}
 for(const [i,wants] of [[1,[[411,72,3.6,2.8],[429,73,3.4,2.6],[437,-52,3.6,2.7],[404,-58,3.2,2.4]]],[2,[[991,249,4.2,3.0],[1010,250,3.8,2.8],[1022,-238,4.2,3.0],[978,-240,3.8,2.7]]],[5,[[2790,653,4.6,3.2],[2811,655,4.2,3.0],[2822,-648,4.6,3.2],[2784,-645,4.0,2.9]]]])
  wants.forEach(([x,z,a,b],k)=>{for(let q=0;q<400;q++){const u=x+R(-q,q)*.05,v=z+R(-q,q)*.05;if(clear(i,u,v,a*1.15)&&off(i,u,v,a*1.2)&&LIST[i].every(o=>hypot(o.x-u,o.z-v)>o.far+a)){LIST[i].push(patch(u,v,a,b,R(-.5,.5),k+i*7,k===0?1.25:0));break}}})
}
function inside(o,x,z){const dx=x-o.x,dz=z-o.z;if(dx>o.far||dx<-o.far||dz>o.far||dz<-o.far)return 9;const u=(dx*o.c+dz*o.s)/o.a,v=(dz*o.c-dx*o.s)/o.b,t=atan2(v,u);return hypot(u,v)*(1+.075*sin(3*t+o.seed)+.05*sin(5*t+o.seed*2.3))}
const meadow=(x,z)=>hypot((x-6)/6,(z-5)/9)
export function deep(x,z){if(!done)hills();const i=area(x);let d=i?9:meadow(x,z);for(const o of LIST[i])d=min(d,inside(o,x,z));return d}
// How much higher the snow lies there. The meadow's first drift has its own, steeper bank (main.js).
export function heap(x,z){if(!done)hills();let y=0;for(const o of LIST[area(x)]){const d=1-inside(o,x,z);if(d>0)y=max(y,ease(d/.42)*(.40+.05*sin(x*1.7+o.seed)*cos(z*1.3)))}return y}
let holes=null
export const pockets=()=>holes??=(done||hills(),0)||[{x:5,z:7,r:1.85,area:0},...LIST.flatMap((l,i)=>l.filter(o=>o.pocket).map(o=>({x:o.x,z:o.z,r:o.pocket,area:i})))]
// The nearest drift's edge, in metres: thin background trees keep away from places a child will stand in.
export const beside=(x,z)=>{if(!done)hills();let b=99;for(const o of LIST[area(x)])b=min(b,hypot(o.x-x,o.z-z)-o.far);return b}
export const drifts=LIST
