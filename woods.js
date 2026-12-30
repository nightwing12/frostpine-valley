// The forest between the hills: a packed trail that winds through the trees, opens into a glade and
// forks towards Pine Ridge and Thunder Peak. It is its own piece of land, built on the first visit.
import * as T from 'three'
import {batch,forest} from './models.js'
import {reach,way} from './links.js'
import {beside} from './drifts.js' // only used once everything is loaded
const {sin,cos,PI,abs,hypot,min,max,sqrt}=Math,{clamp,smoothstep}=T.MathUtils
export const OX=1700
export const WOODS={id:'woods',name:'Forest trail',top:'Forest trail',ox:OX,w:124,z0:-134,z1:134,box:[OX-53,OX+53,-94,94],cell:.4,start:[OX,9999],drop:0,half:0,finish:9999,fog:.0085,trail:true,kicks:[],cx:()=>OX}
const LINES=[[[0,104],[0,88],[-7,70],[4,52],[10,36],[2,20],[0,8]],[[0,8],[-14,-4],[-22,-22],[-16,-42],[-30,-60],[-38,-80],[-40,-104]],[[0,8],[13,-6],[18,-24],[32,-38],[26,-58],[36,-78],[40,-104]]]
export const PATHS=LINES.map(l=>new T.CatmullRomCurve3(l.map(([x,z])=>new T.Vector3(OX+x,0,z))).getSpacedPoints(150).map(p=>[p.x,p.z])),FORK=[OX,8]
const flat=PATHS.flat()
// The moose knows another way: no posts, no sign, only a gap between the trees.
export const GUIDE=new T.CatmullRomCurve3([[11,12],[22,17],[33,24],[42,36],[46,47],[51,51]].map(([x,z])=>new T.Vector3(OX+x,0,z))).getSpacedPoints(26).map(p=>[p.x,p.z])
export const offGuide=(x,z)=>{let b=1e9;for(const [u,v] of GUIDE)b=Math.min(b,hypot(u-x,v-z));return b}
// Somebody very large lives out to the west. His tracks cross the trail and wander off between the trees to a cave.
export const LAIR={x:OX-38.5,z:30.5,a:Math.atan2(5,2.8)}
export const TRACK=new T.CatmullRomCurve3([[2,74],[-7,68.5],[-15,61],[-22,52],[-27,43],[-31,36],[-32.6,33.8]].map(([x,z])=>new T.Vector3(OX+x,0,z))).getSpacedPoints(96).map(p=>[p.x,p.z])
export const offLair=(x,z)=>{let b=hypot(x-LAIR.x,z-LAIR.z)-6.5;if(x>OX+12||z>84||z<20)return b;for(const [u,v] of TRACK)b=Math.min(b,hypot(u-x,v-z));return b}
export function offTrail(x,z){let b=1e9;for(const [u,v] of flat){const d=(u-x)*(u-x)+(v-z)*(v-z);if(d<b)b=d}return sqrt(b)}
export function woodsLand(noise){return (x,z)=>{
 const d=min(offTrail(x,z),offGuide(x,z)+2.2,max(0,offLair(x,z))+1.5),g=smoothstep(hypot(x-LAIR.x,z-LAIR.z),6,13)*smoothstep(hypot(x-FORK[0],z-FORK[1]),7,18),n=(k,s)=>noise(x*k+s,z*k)-.5
 return 2.6*smoothstep(-z,-90,90)+.55*sin(z*.075)+n(.036,3)*8*smoothstep(d,2,17)*g+n(.13,9)*1.5*smoothstep(d,1.1,5)*(.3+.7*g)+n(.55,1)*.24*smoothstep(d,.8,2)-.13*(1-smoothstep(d,.65,1.45))+max(0,abs(x-OX)-50)*.5}}
// ---- signs ----
function plank(text,side){
 const c=document.createElement('canvas');c.width=640;c.height=136;const k=c.getContext('2d');k.fillStyle='#7a5636';k.fillRect(0,0,640,136);for(let i=0;i<70;i++){k.strokeStyle=`rgba(${i%3?'40,24,12':'190,150,105'},${.05+.1*((i*37%10)/10)})`;k.lineWidth=1+i%3;k.beginPath();const y=i*1.95;k.moveTo(0,y);k.bezierCurveTo(200,y+8*sin(i),420,y-8*cos(i*2),640,y+3);k.stroke()}
 k.fillStyle='#fbf4e4';k.font='bold 62px Georgia';k.textAlign='center';k.textBaseline='middle';const s=(side<0?'‹  ':'')+text+(side>0?'  ›':'');k.font=`bold ${Math.min(62,Math.floor(62*580/k.measureText(s).width))}px Georgia`;k.fillText(s,320,72);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
export function sign(group,x,y,z,yaw,lines){
 const wood=new T.MeshStandardMaterial({color:0x4f3626,roughness:.95}),snow=new T.MeshStandardMaterial({color:0xe4edf8,roughness:.8}),s=new T.Group();s.position.set(x,y,z);s.rotation.y=yaw;group.add(s)
 const add=(g,m,px,py,pz)=>{const a=new T.Mesh(g,m);a.position.set(px,py,pz);a.castShadow=a.receiveShadow=true;s.add(a);return a}
 const tall=1.28+lines.length*.36;add(new T.CylinderGeometry(.06,.075,tall+.4,10),wood,0,tall/2-.2,0);add(new T.SphereGeometry(.10,14,8,0,6.3,0,1.6).scale(1,.6,1),snow,0,tall,0)
 lines.forEach(([text,side=0],i)=>{const h=1.42+(lines.length-1-i)*.36,m=new T.MeshStandardMaterial({map:plank(text,side),roughness:.9}),b=add(new T.BoxGeometry(1.42,.30,.05),[wood,wood,snow,wood,m,m],side*.22,h,.075);b.rotation.z=.02*sin(i*4+text.length);add(new T.BoxGeometry(1.40,.045,.075),snow,side*.22,h+.168,.075).rotation.z=b.rotation.z})
 return s
}
// A weathered dead trunk with a flat broken top: an owl's favourite seat.
export function snag(group,x,y,z,tall=2.9,seed=1){
 const g=new T.CylinderGeometry(.13,.25,tall+.5,14,16).translate(0,(tall-.5)/2,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const h=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),r=1+.13*sin(a*5+h*1.2+seed)+.06*sin(a*11+h*5);p.setX(i,p.getX(i)*r+.05*sin(h*1.1+seed));p.setZ(i,p.getZ(i)*r+.04*cos(h*1.4+seed))}g.computeVertexNormals()
 const bark=new T.MeshStandardMaterial({color:0x6b5a4c,roughness:.97}),snow=new T.MeshStandardMaterial({color:0xe4edf8,roughness:.8}),s=new T.Group();s.position.set(x,y,z);group.add(s)
 const add=(g,m)=>{const a=new T.Mesh(g,m);a.castShadow=a.receiveShadow=true;s.add(a);return a};add(g,bark)
 for(const [h,a,l] of [[tall*.62,seed,.62],[tall*.78,seed+2.4,.42]]){const c=new T.QuadraticBezierCurve3(new T.Vector3(0,h,0),new T.Vector3(cos(a)*l*.6,h+.05,sin(a)*l*.6),new T.Vector3(cos(a)*l,h+.32*l,sin(a)*l));add(new T.TubeGeometry(c,8,.032,7),bark)}
 add(new T.SphereGeometry(.145,16,8,0,6.3,0,1.5).scale(1,.32,1).translate(.05*sin(tall*1.1+seed),tall-.01,.04*cos(tall*1.4+seed)),snow);return [x+.05*sin(tall*1.1+seed),y+tall+.035,z+.04*cos(tall*1.4+seed)]
}
export function* plantWoods(group,{height,rand,firs,mat}){
 const near=[],wide=[],solid=[],perches=[],edge=WOODS.w/2-3,R=(a,b)=>a+(b-a)*rand(),off=(x,z,q=21)=>reach(3,x,z)>q,spaced=(x,z,q)=>near.every(([a,b])=>hypot(a-x,b-z)>q)
 const want=LITE?38:112;for(let k=0;near.length<want&&k<9000;k++){const [u,v]=flat[Math.floor(rand()*flat.length)],a=rand()*6.283,d=R(2.7,10),x=u+cos(a)*d,z=v+sin(a)*d;if(!(k%200))yield;if(!off(x,z)||offTrail(x,z)<2.5||offGuide(x,z)<2.9||hypot(x-FORK[0],z-FORK[1])<11||abs(z)>101||!spaced(x,z,3.5))continue;near.push([x,z,R(5,14),true])}
 for(let k=0;wide.length<(LITE?420:640)&&k<30000;k++){const x=OX+R(-edge,edge),z=R(-102,102);if(!(k%200))yield;if(off(x,z)&&offTrail(x,z)>8.5&&offGuide(x,z)>3&&hypot(x-FORK[0],z-FORK[1])>16&&spaced(x,z,2.4))wide.push([x,z,R(7,17)])}
 // Beyond the lanes the wood simply goes on.
 const deep=LITE?90:150;for(let k=0,n=0;n<deep&&k<3000;k++){const x=OX+R(-edge,edge),z=(rand()<.5?-1:1)*R(102,130);if(!off(x,z))continue;wide.push([x,z,R(9,17)]);n++}
 const seen=wide.filter(([x,z])=>beside(x,z)>4.5&&offLair(x,z)>1.6);wide.length=0;wide.push(...seen);{const keep=near.filter(([x,z])=>offLair(x,z)>1.9);near.length=0;near.push(...keep)}
 yield;forest(group,near,height,rand,true);yield;firs(group,wide,height);yield
 // Boulders, fallen trunks and stumps, each with its own cap of snow.
 const props=new T.Group(),rock=mat(0x6d7580),bark=mat(0x54402f),cut=mat(0xb48c5c),snow=mat(0xe2ebf7);rock.flatShading=true;group.add(props);const add=(g,m,x,y,z)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;props.add(a);return a}
 for(let k=0,n=0;n<34&&k<900;k++){const [u,v]=flat[Math.floor(rand()*flat.length)],a=rand()*6.283,d=R(1.9,7),x=u+cos(a)*d,z=v+sin(a)*d,D=offTrail(x,z),kind=n%3;if(!(k%5))yield;if(!off(x,z,21)||D<(kind===1?2.7:1.7)||abs(z)>92||offGuide(x,z)<2.2||offLair(x,z)<1.5||!spaced(x,z,1.5)||solid.some(([a,b])=>hypot(a-x,b-z)<2.6))continue;n++
  if(kind===0){const q=R(.28,.75),g=new T.IcosahedronGeometry(q,2),p=g.attributes.position,e=new T.Vector3();for(let i=0;i<p.count;i++){e.fromBufferAttribute(p,i);const f=1+.16*sin(e.x/q*4.1+n)+.12*sin(e.y/q*5+e.z/q*3+n*2);p.setXYZ(i,e.x*f*1.2,e.y*f*.8,e.z*f)}g.computeVertexNormals();const y=height(x,z)+q*.18,c=g.clone().scale(.97,.8,.97),s=c.attributes.position;for(let i=0;i<s.count;i++)if(s.getY(i)<q*.15)s.setY(i,q*.10);c.computeVertexNormals();add(g,rock,x,y,z).rotation.y=n;add(c,snow,x,y+q*.20,z).rotation.y=n;solid.push([x,z,0]);if(q>.5)perches.push([x,y+q*.80,z])}
  else if(kind===1){const l=R(2.2,4),w=R(.14,.24),t=rand()*3.14,y=height(x,z)+w*.6;const g=new T.CylinderGeometry(w*.8,w,l,12).rotateX(PI/2),b=add(g,bark,x,y,z);b.rotation.set(Math.atan2(height(x-sin(t),z-cos(t))-height(x+sin(t),z+cos(t)),2),t,0,'YXZ');const s=add(new T.CylinderGeometry(w*.62,w*.78,l*.93,12,1,false).scale(1,1,1).rotateX(PI/2).scale(1,.5,1),snow,x,y+w*.72,z);s.rotation.copy(b.rotation);for(const q of [-.36,-.12,.12,.36])solid.push([x+sin(t)*l*q,z+cos(t)*l*q,0])}
  else{const w=R(.2,.34),h=R(.3,.55),y=height(x,z);add(new T.CylinderGeometry(w,w*1.25,h+.3,14),bark,x,y+h/2-.15,z);add(new T.CylinderGeometry(w*.93,w*.93,.02,14),cut,x,y+h+.01,z);add(new T.SphereGeometry(w*.9,14,7,0,6.3,0,1.5).scale(1,.36,1),snow,x,y+h+.01,z);solid.push([x,z,0]);perches.push([x,y+h+w*.33,z])}}
 // Marker posts keep the way easy to follow.
 const post=mat(0x4b3226),tip=mat(0xd74920);let n=0;for(const path of PATHS)for(let i=8;i<path.length-6;i+=17){const [x,z]=path[i],[a,b]=path[i+1],l=hypot(a-x,b-z),s=n++%2?1:-1,px=x+(b-z)/l*1.5*s,pz=z-(a-x)/l*1.5*s;if(hypot(px-FORK[0],pz-FORK[1])<4||!off(px,pz))continue;const y=height(px,pz);add(new T.BoxGeometry(.09,1.1,.09),post,px,y+.35,pz);add(new T.BoxGeometry(.115,.16,.115),tip,px,y+.80,pz);add(new T.BoxGeometry(.13,.05,.13),snow,px,y+.90,pz);perches.push([px,y+.925,pz])}
 yield;batch(props);yield
 const at=(x,z,yaw,lines)=>{sign(group,OX+x,height(OX+x,z),z,yaw,lines);solid.push([OX+x,z,0])}
 at(0,3.4,0,[['Pine Ridge',-1],['Thunder Peak',1],['Frostpine Valley']]);at(2.6,84.5,0,[['Forest Trail']]);at(-37.4,-86,PI+.25,[['Pine Ridge',1]]);at(37.4,-86,PI-.25,[['Thunder Peak',-1]])
 const seats=[[9,-3.4,3],[-9.5,14,3.4],[-24,-30,2.8],[-26,-52,3.2],[24,-32,3.1],[31,-68,2.9],[-6.5,58,3],[8,44,3.3],[42.4,48.5,4.2],[53.6,45,4.6]].map(([x,z,h],i)=>{solid.push([OX+x,z,0]);return snag(group,OX+x,height(OX+x,z),z,h,i+1)});yield
 return {trees:[...near,...wide,...solid],perches,seats,near}
}
// The ways between the areas, and where the menu puts you down. "at" is a spot just past the middle of a lane.
const past=(a,b)=>way(a,b).at(-1)
export const TRAILS={
 4:[{at:[2200,3.6],to:0,arrive:[-10,-10.3,PI],say:'Back out into the snow'}],
 0:[{at:[-10,-12.6],to:4,arrive:[2200,1.25,0],say:'Come in and warm up'},{at:past(0,3),to:3,arrive:[OX,87,0],say:'The forest trail. Walk softly, and see who lives here'}],
 1:[{at:past(1,3),to:3,arrive:[OX-38.9,-86,PI],say:'Back into the forest'}],
 2:[{at:past(2,3),to:3,arrive:[OX+38.6,-86,PI],say:'Back into the forest'}],
 3:[{at:past(3,0),to:0,arrive:[21.6,18.3,PI/2],say:'Frostpine Valley'},{at:past(3,1),to:1,arrive:[430.6,-73,PI/2],say:'Pine Ridge'},{at:past(3,2),to:2,arrive:[1011.6,-263,PI/2],say:'Thunder Peak'},{at:past(3,5),to:5,arrive:[2810.6,-673,PI/2],say:'Moose Mountain'}],
 5:[{at:past(5,3),to:3,arrive:[OX+48,58,.5],say:'Back into the forest'}]}
