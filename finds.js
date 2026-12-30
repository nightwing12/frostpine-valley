// Fifteen glass ornaments hang about the valley. They twinkle when somebody is near, and a trail of paw prints leads to some.
import * as T from 'three'
const {sin,cos,hypot,atan2,PI,max,min,abs}=Math
export const FINDS=[
 [0,'Red bauble','🔴',0xc01622],[0,'Silver moon','🌙',0xc9d2dc],[0,'Golden star','⭐',0xe0a52c],
 [1,'Blue ice drop','💧',0x2a6fc4],[1,'Holly bauble','🌿',0x1f7a3f],[2,'Thunder ball','⚡',0x5a3fb0],[2,'Snowflake','❄️',0xa9d8f2],
 [3,'Acorn','🌰',0xa5602c],[3,'Fox bauble','🦊',0xd9661f],[3,'Purple bell','🔔',0x8a3aa8],[3,'Forest green ball','🌲',0x14603a],[3,'Candy cane ball','🍬',0xe05a78],
 [5,'Moose bauble','🫎',0x7a4a2c],[5,'Aurora ball','🌌',0x20b894],[4,'Gingerbread','🍪',0xb06a34]]
const LED={0:1,3:8}                              // the ornament at the end of the paw prints
export function finds(scene,{trees,height,room,field,toast,sound,changed,cabinSpot,start}){
 let got=new Set(),area=-1,here=[],trail=null,noticed=false
 try{got=new Set(JSON.parse(localStorage.getItem('frostpine-finds'))||[])}catch{}
 const save=()=>{try{localStorage.setItem('frostpine-finds',JSON.stringify([...got]))}catch{}}
 const ballGeo=new T.SphereGeometry(.078,28,20),capGeo=new T.CylinderGeometry(.015,.017,.022,14),wire=new T.TorusGeometry(.011,.0022,6,16),line=new T.CylinderGeometry(.0012,.0012,.09,4),gold=new T.MeshStandardMaterial({color:0xcaa24c,metalness:.95,roughness:.3})
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const g=canvas.getContext('2d');for(const [w,h] of [[30,1.6],[1.6,30]]){const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');g.save();g.translate(32,32);g.scale(w,h);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()}{const q=g.createRadialGradient(32,32,0,32,32,12);q.addColorStop(0,'#fffc');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,64,64)}
 const spark=new T.CanvasTexture(canvas),group=new T.Group();scene.add(group)
 const items=FINDS.map(([a,name,icon,color],i)=>{const o=new T.Group(),ball=new T.Mesh(ballGeo,new T.MeshStandardMaterial({color,metalness:.55,roughness:.12,envMapIntensity:1.7,emissive:color,emissiveIntensity:.10})),cap=new T.Mesh(capGeo,gold),ring=new T.Mesh(wire,gold),string=new T.Mesh(line,gold);cap.position.y=.082;ring.position.y=.10;string.position.y=.145;const glint=new T.Sprite(new T.SpriteMaterial({map:spark,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));glint.scale.setScalar(.01);o.add(ball,cap,ring,string,glint);o.visible=false;group.add(o);return {i,area:a,name,icon,o,glint,x:0,z:0,y:0}})
 // The same boughs every time: low ones that can be walked up to, spread out over the area.
 function hang(a){
  const list=items.filter(f=>f.area===a),spots=[]
  if(a===4)return list.forEach(f=>set(f,...cabinSpot))
  const rand=(n=>()=>(n=n*16807%2147483647)/2147483647)(a*7717+9173),options=[]
  for(const t of trees()){if(!t[5]?.length||!t[3])continue;const k=t[2]/9,s=sin(t[4]),q=cos(t[4]);for(const [x,y,z] of t[5]){const u=t[0]+(x*q+z*s)*k,v=t[1]+(-x*s+z*q)*k,h=height(t[0],t[1])-.35+y*k,up=h-height(u,v);if(up<.75||up>1.75)continue;const d=hypot(u-t[0],v-t[1])||1,nu=u+(u-t[0])/d*.35,nv=v+(v-t[1])/d*.35;if(room(nu,nv,.3)){options.push([u,h-.17,v]);break}}}
  const [sx,sz]=start(a)
  list.forEach((f,n)=>{let best=null,score=-1e9;for(const o of options){const d=hypot(o[0]-sx,o[2]-sz),apart=min(99,...spots.map(p=>hypot(p[0]-o[0],p[2]-o[2]))),s=min(apart,22)*1.2-abs(d-(12+n*9))+rand()*14;if(s>score){score=s;best=o}}if(best){spots.push(best);set(f,...best)}else f.lost=true})
 }
 const set=(f,x,y,z)=>{f.x=x;f.y=y;f.z=z;f.lost=false;f.o.position.set(x,y,z);f.o.rotation.y=f.i*2.1}
 // Paw prints wander from the start towards one of them.
 function lay(a){
  trail=null;const f=items[LED[a]];if(!f||f.lost||got.has(f.i))return;const [sx,sz]=start(a);let x=sx+2.2,z=sz-3;const out=[];let dir=atan2(f.x-x,f.z-z)
  for(let n=0;n<700&&hypot(f.x-x,f.z-z)>1.1;n++){const want=atan2(f.x-x,f.z-z)+.55*sin(n*.09);let best=null;for(const off of [0,.3,-.3,.6,-.6,1,-1,1.5,-1.5,2.2,-2.2]){const q=want+off;if(room(x+sin(q)*.6,z+cos(q)*.6,.28)){best=q;break}}if(best===null)break;dir+=Math.atan2(sin(best-dir),cos(best-dir))*.5;if(!room(x+sin(dir)*.27,z+cos(dir)*.27,.12))dir=best;x+=sin(dir)*.27;z+=cos(dir)*.27;out.push({x:x+cos(dir)*(n%2?.045:-.045),z:z-sin(dir)*(n%2?.045:-.045),a:dir,down:false})}
  if(hypot(f.x-x,f.z-z)<2.5&&out.length>12)trail=out
 }
 function enter(a){area=a;noticed=false;hang(a);here=items.filter(f=>f.area===a&&!f.lost&&!got.has(f.i));for(const f of items)f.o.visible=here.includes(f);if(a in LED)lay(a);else trail=null}
 function shift(){}
 function update(dt,t,x,z,y,busy){
  for(const f of here){const d=hypot(f.x-x,f.z-z);f.o.rotation.z=.10*sin(t*.0013+f.i);const beat=Math.pow(max(0,sin(t*.0022+f.i*1.9)),6),close=max(0,1-d/26);f.glint.scale.setScalar(.02+.42*beat*min(1,close*2));f.glint.material.opacity=beat*min(1,close*2.2);f.glint.position.set(.02,.02,.05)
   if(d<1.05&&!busy){got.add(f.i);save();f.o.visible=false;here=here.filter(q=>q!==f);sound.chime();toast(`${f.icon} ${f.name}! ${got.size} of ${FINDS.length} ornaments`,5);changed(got.size);if(LED[area]===f.i)trail=null;break}}
  if(trail)for(const p of trail){const d=abs(p.x-x)+abs(p.z-z);if(p.down?d>34:d<13){p.down=!p.down;if(p.down){const s=sin(p.a),c=cos(p.a);field.press(p.x-s*.012,p.z-c*.012,p.x+s*.022,p.z+c*.022,.030,.027,.034,{edge:.015,rim:.024,pile:.45,cap:.02})}}if(!noticed&&d<2.4){noticed=true;toast('🐾 Fresh paw prints! Where do they lead?',5)}}
 }
 return {enter,update,items,get count(){return got.size},get got(){return got},get here(){return here},get trail(){return trail},nearest(x,z,r){let best=null;for(const f of here){const d=hypot(f.x-x,f.z-z);if(d<r){r=d;best=f}}return best},list:()=>FINDS.map(([,name,icon],i)=>({name,icon,got:got.has(i)})),group}
}
