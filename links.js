// Forest lanes that join the areas. Each one is a sunken path that bends a quarter turn between high
// banks and thick firs, and exists in exactly the same shape in both of the areas it joins. Half way round
// neither end can be seen, so the child (with camera, tracks and snowballs) is carried from one copy to the
// other in the middle of a step and nothing on screen changes.
import * as T from 'three'
import {batch,forest} from './models.js'
const {PI,abs,hypot,atan2,sin,cos}=Math,{clamp,lerp,smoothstep}=T.MathUtils
const HUB=3,R=9,C=R*Math.SQRT1_2,TURN=R*PI/4,WALL=1.7,STEP=1.6    // the snow's memory scrolls in 1.6 m steps
const snapped=(a,b)=>a+Math.round((b-a)/STEP)*STEP
// From the forest a lane sets off along z (way: -1 north, +1 south) and always bends round to the west.
export const LINKS=[[0,1,[1697.4,105.4],[41.2,16],true],[1,-1,[1657.4,-105.4],[453.8,-70.9],true],[2,-1,[1737.4,-105.4],[1033.8,-260.9],true],[5,1,[1745.4,76.4],[2833.8,-676.1],false]]
 .map(([to,way,a,b,marked])=>({to,way,marked,at:{[HUB]:a,[to]:[snapped(a[0],b[0]),snapped(a[1],b[1])]},base:{},group:null,trees:[]}))
const JOINS=[0,1,2,3,4,5].map(i=>LINKS.filter(l=>l.at[i]))
// Distance from the middle of the path, and how far along it: 0 is the middle of the bend, negative towards the forest.
function lane(l,u,v){
 v*=l.way;const px=u+C,pz=v+C
 if(pz<0&&px>=pz)return [abs(px-R),pz-TURN];if(px<0)return [abs(pz-R),TURN-px]
 return [abs(hypot(px,pz)-R),(atan2(pz,px)-PI/4)*R]
}
const point=(l,s)=>s<-TURN?[R-C,l.way*(-C+s+TURN)]:s>TURN?[-C-(s-TURN),l.way*(R-C)]:[R*cos(s/R+PI/4)-C,l.way*(R*sin(s/R+PI/4)-C)]
const home=(l,area)=>area===HUB?-1:1
function shape(l,u,v,noise){
 const [d,s]=lane(l,u,v),n=(k,q)=>noise(u*k+q,v*k+q)-.5
 return -.12*(1-smoothstep(d,.6,1.5))+(2.5+1.5*n(.21,31))*smoothstep(d,1.5,4.8)*(1-smoothstep(abs(s),14,20))+n(.5,7)*.35*smoothstep(d,1.2,3)
}
// The land of one area with its lanes worked in.
export function blend(area,x,z,land,noise){
 let y=null;for(const l of JOINS[area]){const u=x-l.at[area][0],v=z-l.at[area][1],q=u*u+v*v;if(q>720)continue
  const w=1-smoothstep(Math.sqrt(q),20,26.5);y=lerp(y??land(x,z),level(l,area,land)+shape(l,u,v,noise),w)}
 return y??land(x,z)
}
// Each copy sits at the height of the ground where the lane comes out.
function level(l,area,land){return l.base[area]??=(([u,v])=>land(l.at[area][0]+u,l.at[area][1]+v))(point(l,20*home(l,area)))}
export const reach=(area,x,z)=>{let b=1e9;for(const l of JOINS[area])b=Math.min(b,hypot(x-l.at[area][0],z-l.at[area][1]));return b}
// Banks cannot be climbed, and the far half of a lane belongs to the other area.
export function walled(area,x,z,u,v){
 for(const l of JOINS[area]){const [a,b]=l.at[area];if(hypot(u-a,v-b)>27)continue
  const [d0]=lane(l,x-a,z-b),[d,s]=lane(l,u-a,v-b);if(s*home(l,area)<-4.5&&s*home(l,area)>-24&&d<6&&!(d0>WALL&&d>=d0))return true
  if(abs(s)<15.5&&d>WALL&&d<6&&!(d0>WALL&&d>=d0))return true}
 return false
}
export function within(area,x,z){for(const l of JOINS[area]){const [d,s]=lane(l,x-l.at[area][0],z-l.at[area][1]);if(d<1.9&&abs(s)<20)return true}return false}
// Is the child coming up to the middle, heading out? Then: where to, and how far the world moves. It happens just
// before the bend opens up ahead, and turning back simply undoes it.
export function crossing(area,x,z,vx,vz){
 for(const l of JOINS[area]){const [a,b]=l.at[area],[d,s]=lane(l,x-a,z-b);if(d>2.2||s*home(l,area)>2.4||s*home(l,area)<-6||(lane(l,x+vx*.05-a,z+vz*.05-b)[1]-s)*home(l,area)>-.005)continue
  const to=area===HUB?l.to:HUB,[u,v]=l.at[to];return {to,move:[u-a,l.base[to]-l.base[area],v-b]}}
 return null
}
// A little mist hangs in the hollows; it also hides that the far mountains are not the same ones.
export function mist(area,x,z,own){for(const l of JOINS[area]){const u=x-l.at[area][0],v=z-l.at[area][1];if(hypot(u,v)>18)continue;const [d,s]=lane(l,u,v);return lerp(own,.024,(1-smoothstep(abs(s),2,14))*(1-smoothstep(d,2,6)))}return own}
// Way points through a lane, leaving the given area.
export const way=(area,to)=>{const l=JOINS[area].find(l=>area===HUB?l.to===to:true),h=home(l,area);return [19,15,11,8,5.5,3,1,-1.2].map(s=>{const [u,v]=point(l,s*h);return [l.at[area][0]+u,l.at[area][1]+v]})}
export const neighbours=(area,x,z)=>JOINS[area].map(l=>[area===HUB?l.to:HUB,hypot(x-l.at[area][0],z-l.at[area][1])]).sort((a,b)=>a[1]-b[1])

function plant(l,{firs,mat,noise}){
 let k=l.to*7919+101;const rand=()=>(k=k*16807%2147483647)/2147483647,near=[],wide=[],spaced=(u,v,q)=>near.every(([a,b])=>hypot(a-u,b-v)>q),height=(u,v)=>shape(l,u,v,noise)
 const some=(n,list,lo,hi,far,gap,h0,h1,flag)=>{for(let i=0;list.length<n&&i<9000;i++){const u=rand()*46-23,v=rand()*46-23,[d]=lane(l,u,v);if(hypot(u,v)<far&&d>lo&&d<hi&&spaced(u,v,gap)&&(flag||wide.every(([a,b])=>hypot(a-u,b-v)>1.5)))list.push(flag?[u,v,h0+rand()*(h1-h0),true]:[u,v,h0+rand()*(h1-h0)])}}
 some(LITE?26:46,near,3.0,6.6,20.5,LITE?2.9:2.4,6,12,true);some(LITE?175:230,wide,5.2,40,22.5,1.7,8,15,false)
 const g=l.group=new T.Group();forest(g,near,height,rand,true);firs(g,wide,height)
 const props=new T.Group();g.add(props)
 if(l.marked){const post=mat(0x4b3226),tip=mat(0xd74920),snow=mat(0xe2ebf7),box=(w,h,d,m,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;props.add(b)}
  let n=0;for(const s of [-18,-13,-8.5,-4,.5,5,9.5,13.5,18.5]){const [a,b]=point(l,s),[c,d]=point(l,s+.1),e=hypot(c-a,d-b),q=n++%2?1.45:-1.45,x=a+(d-b)/e*q,z=b-(c-a)/e*q,y=height(x,z);box(.09,1.1,.09,post,x,y+.35,z);box(.115,.16,.115,tip,x,y+.80,z);box(.13,.05,.13,snow,x,y+.90,z)}batch(props)}
 l.trees=[...near,...wide]
}
export function createLinks(scene,tools){
 const ready=l=>{if(!l.group){plant(l,tools);l.group.visible=false;scene.add(l.group)}return l}
 return {
  // Plants the lanes of an area one at a time.
  *grow(area){for(const l of JOINS[area])if(!l.group){ready(l);yield}},
  trees:area=>JOINS[area].flatMap(l=>ready(l).trees.map(([x,z,h,near,turn,boughs])=>[x+l.at[area][0],z+l.at[area][1],h,near,turn,boughs])),
  groups:area=>JOINS[area].map(l=>ready(l).group),
  show(area){for(const l of LINKS){if(!l.group)continue;l.group.visible=!!l.at[area];if(l.at[area])l.group.position.set(l.at[area][0],l.base[area],l.at[area][1])}}}
}
