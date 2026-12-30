// Three tubing runs. The meadow hill lives in the valley; the two larger ones are carved
// into their own mountainsides (offset along X) and are only built when first visited.
import {smooth,weathered} from './stone.js'
import * as T from 'three'
import {batch,forest} from './models.js'
import {GLOBAL} from './look.js'
import {WOODS,woodsLand,plantWoods,offTrail,sign,snag} from './woods.js'
import {deep,heap} from './drifts.js'
import {CABIN,furnish} from './cabin.js'
import {LINKS,blend,reach as apart,createLinks} from './links.js'
const {sin,cos,PI,abs,hypot,exp,min,max,sqrt,floor}=Math,{clamp,lerp,smoothstep,damp}=T.MathUtils
export const NEEDED=5
const KEY='frostpine-rides',SECRET='frostpine-moose'

export const RUNS=[
 {id:'meadow',name:'Meadow Hill',ride:'Tubing run',top:'Hilltop',ox:0,start:[14,-36],finish:10,half:2.3,stop:14,cx:()=>14,steer:9,drag:.012,push:.8,sun:null,fog:.006},
 {id:'ridge',name:'Pine Ridge',ride:'Pine Ridge',top:'Pine Ridge summit',ox:420,w:96,z0:-88,z1:88,cell:.4,start:[420,-72],finish:58,half:3.6,drop:31,steer:15,drag:.012,push:.55,fog:.0052,
  cx(z){const t=clamp((z+72)/18,0,1);return 420+t*t*(3-2*t)*(8.5*sin((z+72)*.066))*(1-smoothstep(z,40,60))},kicks:[[-34,1.0],[8,1.35]],spruces:34,firs:300},
 {id:'summit',name:'Thunder Peak',ride:'Thunder Peak',top:'Thunder Peak summit',ox:1000,w:170,z0:-285,z1:285,cell:.5,start:[1000,-262],finish:232,half:3.9,drop:118,steer:19,drag:.0085,push:.5,fog:.0033,
  cx(z){const t=clamp((z+262)/30,0,1);return 1000+t*t*(3-2*t)*(21*sin((z+262)*.0235)+8.5*sin((z+262)*.057))*(1-smoothstep(z,205,240))},
  kicks:[[-196,1.0],[-128,1.25],[-64,1.1],[-52,.8],[14,1.45],[82,1.2],[96,.9],[148,1.6],[186,1.0]],spruces:58,firs:760}]

// The secret one: nothing marks the way there. It is found by wandering off the forest trail, or by following the moose.
const bends=z=>{const u=z+672,t=clamp(u/40,0,1);return t*t*(3-2*t)*(38*sin(u*.0108)+13*sin(u*.0295)+4.2*sin(u*.0610))*(1-smoothstep(z,600,642))}
RUNS[5]={id:'moose',name:'Moose Mountain',ride:'Moose Mountain',top:'Moose Mountain summit',ox:2800,w:200,z0:-700,z1:700,cell:LITE?.9:.6,start:[2800,-672],finish:636,half:4.2,drop:345,steer:23,drag:.0072,push:.5,fog:.0036,long:true,gap:10,
 cx:z=>2800+bends(z),gorges:[[-190,-60],[300,420]],rollers:[[-560,-500],[70,150],[470,530]],arches:[-470,-20,452],
 kicks:[[-610,1.1],[-440,1.5],[-385,1.2],[-330,1.9],[-262,1.0],[-250,1.0],[-215,1.3],[10,2.2],[190,1.4],[204,1.0],[262,2.0],[436,1.2],[560,2.5]],spruces:LITE?70:135,firs:LITE?850:1700}
export const AREAS=RUNS.slice();AREAS[3]=WOODS;AREAS[4]=CABIN;AREAS.forEach((a,i)=>a.index=i)
export function createRuns({crags,scene,snow,field,sun,valleyHeight,valleyGroup,firs,noise,mesh,mat,texture,surface,flake}){
 let rand=seedRandom(77),rides=RUNS.map(()=>0),current=0,found=false
 try{const s=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(s))rides=RUNS.map((_,i)=>max(0,s[i]|0));found=localStorage.getItem(SECRET)==='1'}catch{}
 const built=[{group:valleyGroup,trees:null}],links=createLinks(scene,{firs,mat,noise})
 // The snow's fine texture carries on unbroken from one area to the next.
 const grain=(i,[x,z])=>i?[(x-AREAS[i].ox+AREAS[i].w/2)/110,1-(z-AREAS[i].z0)/110]:[(x+55)/110,1-(z+55)/110],shift={0:[0,0],4:[0,0]}
 for(const l of LINKS){const a=grain(3,l.at[3]),b=grain(l.to,l.at[l.to]),wrap=v=>v-Math.round(v*24)/24;if(l.to)shift[l.to]=a.map((v,k)=>wrap(v+shift[3][k]-b[k]));else shift[3]=b.map((v,k)=>wrap(v-a[k]))}
 function seedRandom(s){return()=>(s=s*16807%2147483647)/2147483647}
 const slopeOf=(run,z)=>(run.cx(z+.5)-run.cx(z-.5))
 function progress(run,z){return clamp((z-run.start[1])/(run.finish+22-run.start[1]),0,1)}
 const wood=woodsLand(noise)
 // Analytic design surface: mountain slope, carved bowl with walls, rollers and kickers.
 const design=(run,x,z)=>blend(run.index,x,z,run.land??=(u,v)=>terrain(run,u,v),noise)
 function terrain(run,x,z){
  if(run.trail)return wood(x,z)+heap(x,z)
  if(run.indoor)return 0
  const t=progress(run,z),k=slopeOf(run,z),d=(x-run.cx(z))/sqrt(1+k*k),a=abs(d),h=run.half
  let y=run.drop*(run.id==='ridge'?(1-t)*(1-t)*(1+2*t):(1-t)**(run.long?1.1:1.22))
  const chute=1-smoothstep(a,h+.3,h+1.6),wall=smoothstep(a,h-.6,h+2.6)
  if(run.id==='summit')y+=.55*sin(z*.14)*smoothstep(t,.05,.12)*(1-smoothstep(t,.86,.95))*chute
  let deep=0;if(run.long){y+=8*sin(t*8*PI)*smoothstep(t,0,.04)*(1-smoothstep(t,.93,1));const band=([a,b])=>smoothstep(z,a,a+18)*(1-smoothstep(z,b-18,b));for(const q of run.rollers)y+=.62*sin(z*.17)*band(q)*chute;for(const q of run.gorges)deep+=band(q)}
  y+=.030*min(a,h)**2+wall*(1.75+3.6*deep+.5*noise(x*.23,z*.23))*(1-.75*smoothstep(z,run.finish-4,run.finish+10))
  // The outside of a bend is banked like a bobsleigh turn.
  const curve=(run.cx(z+3)-2*run.cx(z)+run.cx(z-3))/9;y+=clamp(-curve*d*16,-.1,1.15)*smoothstep(a,.6,h)*(1-smoothstep(a,h+4,h+9))
  for(const [kz,size] of run.kicks){const u=(z-kz)/7;if(u>0&&u<1.16)y+=size*(u<1?u*u*(1.6-.6*u):1-(u-1)/.16)*(1-smoothstep(a,h-1.3,h+.4))}
  const off=max(0,a-h-2.6);y+=min(off*.13,5)+(noise(x*.09,z*.09)-.5)*min(off*.35,3.2)+(noise(x*.31+9,z*.31)-.5)*min(off*.16,.7)
  const side=max(0,abs(x-run.ox)-run.w*.5+16);y+=side*.75
  return y+heap(x,z)
 }
 function lattice(run,ms=1e9){
  const g=run.work??=blank(run),{nx,nz,x0,data}=g,until=performance.now()+ms
  for(;g.j<=nz;g.j++){if(performance.now()>until)return null;for(let i=0;i<=nx;i++)data[g.j*(nx+1)+i]=design(run,x0+i*run.cell,run.z0+g.j*run.cell)}
  return g
 }
 function blank(run){
  const nx=Math.round(run.w/run.cell),nz=Math.round((run.z1-run.z0)/run.cell),x0=run.ox-run.w/2,data=new Float32Array((nx+1)*(nz+1))
  return {nx,nz,x0,data,j:0}
 }
 function read(run,x,z){
  const g=run.grid??=lattice(run),u=clamp((x-g.x0)/run.cell,0,g.nx-.001),v=clamp((z-run.z0)/run.cell,0,g.nz-.001),i=floor(u),j=floor(v),a=u-i,b=v-j,w=g.nx+1,d=g.data,k=j*w+i
  return (d[k]*(1-a)+d[k+1]*a)*(1-b)+(d[k+w]*(1-a)+d[k+w+1]*a)*b
 }
 const runAt=x=>x<230?0:x<700?1:x<1400?2:x<1950?3:x<2500?4:5
 const height=(x,z)=>{const i=runAt(x);return i?read(AREAS[i],x,z):valleyHeight(x,z)}

 // Built in small steps, so that it can go on quietly while the child is walking somewhere else.
 function* build(i){
  const run=AREAS[i],group=new T.Group();group.visible=false;scene.add(group)
  while(!run.grid){run.grid=lattice(run,2);yield}
  const {nx,nz,x0,data}=run.grid,D=run.z1-run.z0
  if(!run.indoor)yield* ribbon(run,group);else{
  const g=new T.PlaneGeometry(run.w,D,nx,nz).rotateX(-PI/2).translate(run.ox,0,(run.z0+run.z1)/2),p=g.attributes.position,uv=g.attributes.uv
  for(let k=0;k<p.count;k++){p.setY(k,data[k]);uv.setXY(k,(p.getX(k)-x0)/110,1-(p.getZ(k)-run.z0)/110)}
  g.computeVertexNormals();const land=new T.Mesh(g,snow);land.receiveShadow=true;land.frustumCulled=false;group.add(land);field.land(run.id,land,run.w,D,nx,nz,x0,run.z0);if(run.indoor)land.visible=false}
  if(run.indoor){return {group,trees:[],room:yield* furnish(group,{surface,flake})}}
  // Distant range, standing on the same falling ground.
  const reach=run.id==='moose'?460:run.id==='summit'?620:430,n=run.long?90:170,range=new T.PlaneGeometry(reach*2,run.long?2300:reach*2,n,run.long?230:n).rotateX(-PI/2),q=range.attributes.position
  for(let k=0;k<q.count;k++){if(!(k%400))yield;const x=q.getX(k),z=q.getZ(k),out=hypot(max(0,abs(x)-run.w*.5+5),max(0,run.z0-z-2,z-run.z1-2));let h=0;for(let s=74;s>5;s*=.52)h+=s*abs(noise(x/s+31*i,z/s+17)-.5)*1.9;q.setY(k,design(run,run.ox+clamp(x,-run.w/2,run.w/2),clamp(z,run.z0,run.z1))-9+smoothstep(out,0,34)*9+clamp((out-12)/75,0,1)*(h+14))}
  yield;range.computeVertexNormals();yield;for(let k=0;k<q.count;k++)rand() // every tree keeps its place
  const far=new T.Mesh(range,crags);far.position.x=run.ox;group.add(far)
  if(run.trail){const w=yield* plantWoods(group,{height,rand,firs,mat});yield* links.grow(i);w.trees.push(...links.trees(i));return {group,...w}}
  // Forest: modelled spruces line the chute, light card trees fill the slopes.
  const near=[],wide=[],trees=[]
  for(let k=0;near.length<run.spruces&&k<6000;k++){if(!(k%60))yield;const z=lerp(run.z0+8,run.z1-8,rand()),s=rand()<.5?-1:1,x=run.cx(z)+s*(run.half+5.2+rand()*9)*sqrt(1+slopeOf(run,z)**2);if(clear(x,z,3.4)&&near.every(([a,b])=>hypot(a-x,b-z)>4.6))near.push([x,z,5.5+rand()*8,true])}
  for(let k=0;wide.length<run.firs&&k<30000;k++){if(!(k%60))yield;const z=lerp(run.z0+3,run.z1-3,rand()),x=run.ox+(rand()-.5)*(run.w-8);if(clear(x,z,9)&&near.every(([a,b])=>hypot(a-x,b-z)>3))wide.push([x,z,6+rand()*11])}
  function clear(x,z,gap){for(let v=-14;v<=14;v+=2)if(hypot(x-run.cx(z+v),v)<run.half+gap)return false;return apart(i,x,z)>21&&abs(x-run.ox)<run.w/2-4&&!(z>run.finish-6&&abs(x-run.cx(z))<13)&&!(hypot(x-run.start[0],z-run.start[1])<10)&&!(hypot(x-run.start[0]-11,z-run.start[1])<5.5)}
  yield;forest(group,near,height,rand);yield;if(run.long)for(let z=run.z0;z<run.z1;z+=90){const some=wide.filter(t=>t[1]>=z&&t[1]<z+90);if(some.length)firs(group,some,height);yield}else firs(group,wide,height);yield
  if(run.long)for(const o of group.children)if(o.isInstancedMesh){o.computeBoundingSphere();run.parts.push([o,o.boundingSphere.center.z])}
  trees.push(...near,...wide)
  yield;dress(run,group);yield;yield* links.grow(i)
  // Trailhead back to the forest, and dead trunks for the owl.
  const sx=run.start[0],sz=run.start[1],posts=[[sx+12.6,sz+1.2]];sign(group,sx+12.6,height(sx+12.6,sz+1.2),sz+1.2,-1.9,[['Forest Trail',1]])
  const seats=[[8.5,13,3],[-10,9,3.2],[-13,30,2.8],[13,42,3.1]].map(([a,b,h],k)=>{const z=sz+b,x=run.cx(z)+a+Math.sign(a)*2;posts.push([x,z]);return snag(group,x,height(x,z),z,h,k+2)})
  return {group,trees:[...links.trees(i),...trees.filter(([x,z])=>posts.every(([a,b])=>hypot(a-x,b-z)>.6)),...posts.map(([x,z])=>[x,z,0])],near,perches:[],seats}
 }
 // The ground is drawn in slices. On a very long hill only the slices near the child are shown.
 function* ribbon(run,group){
  const {nx,nz,x0,data}=run.grid,c=run.cell,w=nx+1,N=w*(nz+1),normal=new Float32Array(N*3)
  for(let j=0;j<=nz;j++){if(!(j%16))yield;for(let i=0;i<=nx;i++){const k=j*w+i,a=i?1:0,b=i<nx?1:0,e=j?1:0,f=j<nz?1:0,gx=(data[k+b]-data[k-a])/((a+b)*c),gz=(data[k+f*w]-data[k-e*w])/((e+f)*c),l=1/hypot(gx,1,gz);normal[k*3]=-gx*l;normal[k*3+1]=l;normal[k*3+2]=-gz*l}}
  field.land(run.id,{geometry:{attributes:{position:{count:N,getY:i=>data[i]},normal:{getX:i=>normal[i*3],getY:i=>normal[i*3+1],getZ:i=>normal[i*3+2]}}}},nx*c,nz*c,nx,nz,x0,run.z0,shift[run.index]) // true size: run.w and D need not be whole cells
  yield;const [su,sv]=shift[run.index];run.parts=[];const rows=Math.round(60/c)
  for(let j0=0;j0<nz;j0+=rows){const m=min(rows,nz-j0),P=new Float32Array(w*(m+1)*3),U=new Float32Array(w*(m+1)*2),I=new Uint32Array(nx*m*6);let q=0
   for(let j=0;j<=m;j++)for(let i=0;i<=nx;i++){const k=j*w+i;P[k*3]=x0+i*c;P[k*3+1]=data[(j0+j)*w+i];P[k*3+2]=run.z0+(j0+j)*c;U[k*2]=i*c/110+su;U[k*2+1]=1-(j0+j)*c/110+sv}
   for(let j=0;j<m;j++)for(let i=0;i<nx;i++){const a=j*w+i,b=a+w;I[q++]=a;I[q++]=b;I[q++]=a+1;I[q++]=b;I[q++]=b+1;I[q++]=a+1}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(normal.slice(j0*w*3,(j0+m+1)*w*3),3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setIndex(new T.BufferAttribute(I,1));const land=new T.Mesh(g,snow);land.receiveShadow=true;group.add(land);run.parts.push([land,run.z0+(j0+m/2)*c]);yield}
 }
 // Snow-capped rock arches over the lane, and a gate of moose antlers at the top.
 function wonders(run,group){
  const rock=weathered(mat(0x66707c),{scale:.6}),cap=mat(0xe6eef8),bone=mat(0xcdb48c);const set=new T.Group();group.add(set);const add=(g,m)=>{const a=new T.Mesh(g,m);a.castShadow=a.receiveShadow=true;set.add(a);return a}
  for(const z of run.arches){const x=run.cx(z),y=height(x,z),R=run.half+3.3,turn=Math.atan(slopeOf(run,z));for(const snowy of [false,true]){const g=new T.TorusGeometry(R,snowy?.86:1.05,snowy?8:12,40,PI*1.06),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),k=(noise(a*.55+z,b*.55+c*.8)-.5)*(snowy?.5:1.5),l=hypot(a,b)||1;p.setXYZ(i,a+a/l*k,b+b/l*k+(snowy?.42:0),c*(1.35+.5*noise(a*.3,b*.3+z)))}g.computeVertexNormals();const m=add(snowy?g:smooth(g),snowy?cap:rock);if(snowy){const at=g.attributes.position,I=[...g.index.array],keep=[];for(let i=0;i<I.length;i+=3)if(at.getY(I[i])>R*.62&&at.getY(I[i+1])>R*.62&&at.getY(I[i+2])>R*.62)keep.push(I[i],I[i+1],I[i+2]);g.setIndex(keep)}m.position.set(x,y+.2,z);m.rotation.y=turn;m.scale.y=1.12}}
  const z=run.start[1]+4.5,x=run.cx(z),y=max(height(x-4.6,z),height(x+4.6,z),height(x,z)+.3)+3.75;for(const s of [-1,1]){const h=new T.Shape();h.moveTo(0,0);h.bezierCurveTo(.5,.05,.8,.1,1.05,.28);for(const [a,b] of [[1.45,.10],[1.55,.42],[2.15,.42],[1.95,.74],[2.55,.98],[2.1,1.12],[2.45,1.62],[1.85,1.42],[1.9,2.0],[1.42,1.52],[1.2,1.95]])h.lineTo(a,b);h.bezierCurveTo(1.0,1.2,.7,.55,0,.30);const a=add(new T.ExtrudeGeometry(h,{depth:.09,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:3,curveSegments:10}),bone);a.position.set(x+s*.25,y,z);a.scale.x=s;a.rotation.y=-s*.18}
  bone.side=T.DoubleSide
 }
 function dress(run,group){
  if(run.long)wonders(run,group)
  const post=mat(0x4b3226),tip=mat(0xd74920),white=mat(0xe0ebfa),blue=mat(0x1d4f86),props=new T.Group();group.add(props)
  const block=(x,y,z,w,h,d,m)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;props.add(b);return b}
  let side=0
  for(let z=run.start[1]+5;z<run.finish;z+=run.gap||(run.id==='summit'?8.5:6.5)){const k=slopeOf(run,z),n=sqrt(1+k*k);for(const s of [-1,1]){const x=run.cx(z)+s*(run.half+2.3)/n,zz=z-s*k*(run.half+2.3)/n,y=height(x,zz);block(x,y+.42,zz,.10,1.2,.10,post);block(x,y+.95,zz,.13,.24,.13,tip);block(x,y+1.09,zz,.15,.06,.15,white)}}
  // Chevron boards announce the sharper bends.
  for(let z=run.start[1]+18,last=-99;z<run.finish-12;z+=2){const c=(run.cx(z+6)-2*run.cx(z)+run.cx(z-6))/36,s=-Math.sign(c);if(abs(c)>.022&&z-last>13){last=z;const x=run.cx(z)+s*(run.half+3.2),y=height(x,z);const sign=new T.Mesh(new T.PlaneGeometry(1.7,.62),new T.MeshStandardMaterial({map:chevron(),roughness:.7,side:T.DoubleSide}));sign.position.set(x,y+1.35,z);sign.rotation.y=PI+Math.atan(slopeOf(run,z))*.8;if(-s>0)sign.scale.x=-1;group.add(sign);sign.castShadow=true;block(x,y+.6,z+.05,.09,1.5,.09,post)}}
  for(const [z,text] of [[run.start[1]+4.5,run.name.toUpperCase()],[run.finish-2,'FINISH']]){const x=run.cx(z),y=max(height(x-4.6,z),height(x+4.6,z),height(x,z)+.3);for(const s of [-1,1])block(x+s*4.7,y+1.5,z,.2,4.2,.2,post);const b=new T.Mesh(new T.PlaneGeometry(9.2,1),new T.MeshStandardMaterial({map:banner(text),roughness:.85,side:T.DoubleSide}));b.position.set(x,y+3.0,z);b.rotation.y=PI;b.castShadow=true;group.add(b);block(x,y+3.56,z,9.5,.12,.14,white)}
  void blue;batch(props)
 }
 let chev;function chevron(){return chev??=texture(256,(c,n)=>{c.fillStyle='#d8431d';c.fillRect(0,0,n,n);c.strokeStyle='#fff';c.lineWidth=30;for(let i=0;i<3;i++){c.beginPath();c.moveTo(50+i*70,30);c.lineTo(100+i*70,n/2);c.lineTo(50+i*70,n-30);c.stroke()}})}
 function banner(text){return texture(1024,(c,n)=>{c.scale(2,2);n=512;c.fillStyle='#173f63';c.fillRect(0,0,n,n);c.fillStyle='#f4f8fc';c.fillRect(0,0,n,26);c.fillRect(0,n-26,n,26);c.save();c.translate(n/2,n/2);c.scale(.22*Math.min(1,13/text.length)*1.0,2.0);c.font='bold 190px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,8);c.restore()})}

 // Work on an area for up to so many milliseconds. True once it is finished.
 const works=[]
 function prepare(i,ms=1e9){
  if(built[i])return true
  const work=works[i]??=build(i),until=performance.now()+ms;do{const s=work.next();if(s.done){built[i]=s.value;works[i]=null;return true}}while(performance.now()<until);return false
 }
 // "move" is set when walking through a lane: the child's surroundings come along.
 function enter(i,move=null){
  prepare(i)
  if(i!==current||!field.active){built.forEach((b,k)=>{if(b)b.group.visible=k===i});links.show(i);field.use(i?AREAS[i].id:'valley',!!move);field.active=true;current=i;scene.fog.density=AREAS[i].fog
   if(move&&!isNaN(light.x)&&i){light.add(home0.set(...move));sun.position.add(home0);sun.target.position.add(home0);sun.target.updateMatrixWorld();changed=true}else light.x=NaN}
  return AREAS[i]
 }
 // The static shadow map is re-centred in coarse steps instead of being redrawn each frame.
 const home=sun.position.clone(),light=new T.Vector3(NaN,0,0),home0=new T.Vector3();let changed=false
 function shadows(x,z,renderer){
  if(changed){changed=false;renderer.shadowMap.needsUpdate=true}
  if(current===5)for(const [o,at] of RUNS[5].parts)o.visible=abs(at-z-60)<(LITE?300:430)
  if(!current){if(light.x!==0){GLOBAL.uShadeFar.value.set(1e5,2e5);light.set(0,0,0);sun.position.copy(home);sun.target.position.set(0,0,0);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}return}
  if(AREAS[current].indoor)return
  if(!(hypot(x-light.x,z+14-light.z)<17)){light.set(x,height(x,z),z+14);GLOBAL.uShadeFar.value.set(29,43);
   // The map moves in whole texels, so the edges of standing shadows do not creep.
   const c=sun.shadow.camera,step=(c.right-c.left)/sun.shadow.mapSize.x,to=home.clone().normalize(),side=new T.Vector3(0,1,0).cross(to).normalize(),rise=to.clone().cross(side);sun.target.position.copy(light);for(const v of [side,rise]){const d=light.dot(v);sun.target.position.addScaledVector(v,Math.round(d/step)*step-d)}
   sun.position.copy(sun.target.position).addScaledVector(to,c.far-100)   // far enough back for a ridge high above to keep its shadow
   ;sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}
 }
 const unlocked=i=>i===5?found:!!RUNS[i]&&(api.demo||i===0||rides[i-1]>=NEEDED&&unlocked(i-1))
 // True the first time only.
 function discover(){if(found)return false;found=true;try{localStorage.setItem(SECRET,'1')}catch{}return true}
 function finish(){
  if(api.demo)return null;const before=RUNS.map((_,i)=>unlocked(i));rides[current]=(rides[current]|0)+1
  try{localStorage.setItem(KEY,JSON.stringify(rides))}catch{}
  const opened=RUNS.findIndex((_,i)=>unlocked(i)&&!before[i]);return opened<0?null:RUNS[opened]
 }

 // Sliding: gravity along the real surface, light snow drag, edge steering, banks and flight.
 const G=9.8
 // Heavy snow holds the tube down over ripples; only a real jump, with air still under it a moment later, lets go.
 const lifts=s=>{const t=.22;return s.y+s.vy*t-G*t*t/2-height(s.x+s.vx*t,s.z+s.vz*t)>.14}
 function slide(s,dt,input){
  const run=RUNS[current],steps=max(1,Math.ceil(dt/.012)),h=dt/steps;let event=null
  for(let n=0;n<steps;n++){
   const e=.35,gx=(height(s.x+e,s.z)-height(s.x-e,s.z))/(2*e),gz=(height(s.x,s.z+e)-height(s.x,s.z-e))/(2*e),v=hypot(s.vx,s.vz)||1e-6
   const k=slopeOf(run,s.z),tl=sqrt(1+k*k),tx=k/tl,tz=1/tl,hx=s.vx/v,hz=s.vz/v
   if(!s.air){
    const f=1/(1+gx*gx+gz*gz);s.vx-=G*.80*gx*f*h;s.vz-=G*.80*gz*f*h;s.vx+=tx*run.push*h;s.vz+=tz*run.push*h
    const d=run.drag*v+.018;s.vx-=s.vx*d*h*1.0;s.vz-=s.vz*d*h*1.0
   }
   // Leaning carves: turn the velocity, plus a little sideways shove at low speed.
   const grip=s.air?.12:1,rx=-hz,rz=hx,push=input*run.steer*grip*min(1,.35+v/12);s.vx+=rx*push*h;s.vz+=rz*push*h
   const side=s.vx*tz-s.vz*tx;if(!s.air){const c=min(1,(input?.35:.75)*h);s.vx-=side*tz*c;s.vz+=side*tx*c}
   // Snow walls catch a wide line: they cost speed but never end the ride.
   const off=(s.x-run.cx(s.z))*tz,limit=run.half-.15,out=abs(off)-limit
   if(out>0&&!s.air){const sg=Math.sign(off),sv=side*sg;if(sv>0){s.vx-=tz*sg*sv*min(1,(5+out*14)*h);s.vz+=tx*sg*sv*min(1,(5+out*14)*h);const scrub=min(.6,.55*h*(1+out));s.vx*=1-scrub;s.vz*=1-scrub;event='wall'}s.vx-=tz*sg*out*14*h;s.vz+=tx*sg*out*14*h}
   if(out>1.4){s.x-=Math.sign(off)*tz*(out-1.4)}
   const along=s.vx*tx+s.vz*tz;if(along<3){s.vx+=tx*(3-along)*3*h;s.vz+=tz*(3-along)*3*h}
   s.x+=s.vx*h;s.z+=s.vz*h
   const ground=height(s.x,s.z)
   if(s.air){s.vy-=G*h;s.y+=s.vy*h;s.time+=h;if(s.y<=ground){s.hit=min(1,max(0,-(s.vy-(ground-s.last)/h))/7);if(s.time>.16)event='land';s.y=ground;s.air=false;s.vy=(ground-s.last)/h}}   // carry on down the slope, not from a standstill
   else{const vy=(ground-s.last)/h,next=s.y+(s.vy-G*h)*h;if(next>ground+(current?.018:.05)&&lifts(s)){s.air=true;s.time=0;s.y=next;s.vy-=G*h}else{s.vy=lerp(s.vy,vy,min(1,h*40));s.y=ground}}
   s.last=ground
  }
  s.done=s.z>=run.finish+(current?3:0);return event
 }
 const api={peek(i){built.forEach((b,k)=>{if(b)b.group.visible=k===i});links.show(i)},demo:false,height,enter,areas:AREAS,prepare,has:i=>!!built[i],parts:i=>[...built[i].group.children,...(i===4?[]:links.groups(i))],lanes:links,slide,finish,unlocked,discover,shadows,trees:()=>built[current]?.trees,scenery:()=>built[current],
  // Room for an animal away from the tubing lane.
  roam(x,z,q){const r=AREAS[current];if(deep(x,z)<1.06+q*.15||apart(current,x,z)<24||r.trail&&abs(z)>94)return false;if(abs(x-r.ox)>r.w/2-4||z<r.z0+5||z>r.z1-5)return false;return r.trail||abs(x-r.cx(z))>r.half+2.6+q},offTrail,
  rides:()=>rides,setRides(v){rides=v},get current(){return current},get run(){return AREAS[current]},bounds(){const r=AREAS[current];return r.box?r.box:current?[r.ox-r.w/2+9,r.ox+r.w/2-9,r.z0+10,r.z1-10]:[-30,31,-43,29]}}
 return api
}

// Pooled powder: landings, wall scrapes, wading and the bunny's hops.
export function powderSpray(scene,map,height){
 const N=520,pos=new Float32Array(N*3).fill(-999),vel=new Float32Array(N*3),life=new Float32Array(N),fade=new Float32Array(N),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('fade',new T.BufferAttribute(fade,1))
 const m=new T.PointsMaterial({map,color:0xe9f1fb,size:.10,transparent:true,depthWrite:false,opacity:.8});m.onBeforeCompile=s=>{s.vertexShader='attribute float fade;varying float vFade;'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFade=fade;').replace('gl_PointSize = size;','gl_PointSize = size*(.5+1.1*(1.-fade));');s.fragmentShader='varying float vFade;'+s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=vFade;\n#include <opaque_fragment>')}
 const p=new T.Points(g,m);p.frustumCulled=false;scene.add(p);let next=0
 return {shift(d){for(let i=0;i<N;i++)if(life[i]>0){pos[i*3]+=d.x;pos[i*3+1]+=d.y;pos[i*3+2]+=d.z}g.attributes.position.needsUpdate=true},burst(x,y,z,vx,vy,vz,count,spread=.8){for(let k=0;k<count;k++){const i=next++%N,r=()=>Math.random()-.5;pos.set([x+r()*.35*spread,y+Math.random()*.06,z+r()*.35*spread],i*3);vel.set([vx+r()*spread*2,vy*(.4+Math.random()*.8),vz+r()*spread*2],i*3);life[i]=.45+Math.random()*.55;fade[i]=.9}},
  step(dt){let any=false;for(let i=0;i<N;i++){if(life[i]<=0){if(fade[i]){fade[i]=0;pos[i*3+1]=-999;any=true}continue}any=true;life[i]-=dt;const d=exp(-1.9*dt);vel[i*3]*=d;vel[i*3+2]*=d;vel[i*3+1]=vel[i*3+1]*d-6.5*dt;for(let a=0;a<3;a++)pos[i*3+a]+=vel[i*3+a]*dt;fade[i]=clamp(life[i]*1.7,0,.9);if(pos[i*3+1]<height(pos[i*3],pos[i*3+2]))life[i]=min(life[i],.05)}if(any){g.attributes.position.needsUpdate=true;g.attributes.fade.needsUpdate=true}}}
}
