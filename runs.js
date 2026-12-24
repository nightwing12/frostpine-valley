// Three tubing runs. The meadow hill lives in the valley; the two larger ones are carved
// into their own mountainsides (offset along X) and are only built when first visited.
import * as T from 'three'
import {batch,forest} from './models.js'
const {sin,cos,PI,abs,hypot,exp,min,max,sqrt,floor}=Math,{clamp,lerp,smoothstep,damp}=T.MathUtils
export const NEEDED=5
const KEY='frostpine-rides'

export const RUNS=[
 {id:'meadow',name:'Meadow Hill',ride:'Tubing run',top:'Hilltop',ox:0,start:[14,-36],finish:10,half:2.3,stop:14,cx:()=>14,steer:9,drag:.012,push:.8,sun:null,fog:.009},
 {id:'ridge',name:'Pine Ridge',ride:'Pine Ridge',top:'Pine Ridge summit',ox:420,w:96,z0:-88,z1:88,cell:.4,start:[420,-72],finish:58,half:3.6,drop:31,steer:15,drag:.012,push:.55,fog:.0068,
  cx(z){const t=clamp((z+72)/18,0,1);return 420+t*t*(3-2*t)*(8.5*sin((z+72)*.066))*(1-smoothstep(z,40,60))},kicks:[[-34,1.0],[8,1.35]],spruces:34,firs:300},
 {id:'summit',name:'Thunder Peak',ride:'Thunder Peak',top:'Thunder Peak summit',ox:1000,w:170,z0:-285,z1:285,cell:.5,start:[1000,-262],finish:232,half:3.9,drop:118,steer:19,drag:.0085,push:.5,fog:.0040,
  cx(z){const t=clamp((z+262)/30,0,1);return 1000+t*t*(3-2*t)*(21*sin((z+262)*.0235)+8.5*sin((z+262)*.057))*(1-smoothstep(z,205,240))},
  kicks:[[-196,1.0],[-128,1.25],[-64,1.1],[-52,.8],[14,1.45],[82,1.2],[96,.9],[148,1.6],[186,1.0]],spruces:58,firs:760}]

export function createRuns({scene,snow,field,sun,valleyHeight,valleyGroup,firs,noise,mesh,mat,texture}){
 let rand=seedRandom(77),rides=[0,0,0],current=0
 try{const s=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(s))rides=RUNS.map((_,i)=>max(0,s[i]|0))}catch{}
 const built=[{group:valleyGroup,trees:null}]
 function seedRandom(s){return()=>(s=s*16807%2147483647)/2147483647}
 const slopeOf=(run,z)=>(run.cx(z+.5)-run.cx(z-.5))
 function progress(run,z){return clamp((z-run.start[1])/(run.finish+22-run.start[1]),0,1)}
 // Analytic design surface: mountain slope, carved bowl with walls, rollers and kickers.
 function design(run,x,z){
  const t=progress(run,z),k=slopeOf(run,z),d=(x-run.cx(z))/sqrt(1+k*k),a=abs(d),h=run.half
  let y=run.drop*(run.id==='ridge'?(1-t)*(1-t)*(1+2*t):(1-t)**1.22)
  const chute=1-smoothstep(a,h+.3,h+1.6),wall=smoothstep(a,h-.6,h+2.6)
  if(run.id==='summit')y+=.55*sin(z*.14)*smoothstep(t,.05,.12)*(1-smoothstep(t,.86,.95))*chute
  y+=.030*min(a,h)**2+wall*(1.75+.5*noise(x*.23,z*.23))*(1-.75*smoothstep(z,run.finish-4,run.finish+10))
  // The outside of a bend is banked like a bobsleigh turn.
  const curve=(run.cx(z+3)-2*run.cx(z)+run.cx(z-3))/9;y+=clamp(-curve*d*16,-.1,1.15)*smoothstep(a,.6,h)*(1-smoothstep(a,h+4,h+9))
  for(const [kz,size] of run.kicks){const u=(z-kz)/7;if(u>0&&u<1.16)y+=size*(u<1?u*u*(1.6-.6*u):1-(u-1)/.16)*(1-smoothstep(a,h-1.3,h+.4))}
  const off=max(0,a-h-2.6);y+=min(off*.13,5)+(noise(x*.09,z*.09)-.5)*min(off*.35,3.2)+(noise(x*.31+9,z*.31)-.5)*min(off*.16,.7)
  const side=max(0,abs(x-run.ox)-run.w*.5+16);y+=side*.75
  return y
 }
 function lattice(run){
  const nx=Math.round(run.w/run.cell),nz=Math.round((run.z1-run.z0)/run.cell),x0=run.ox-run.w/2,data=new Float32Array((nx+1)*(nz+1))
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)data[j*(nx+1)+i]=design(run,x0+i*run.cell,run.z0+j*run.cell)
  return {nx,nz,x0,data}
 }
 function read(run,x,z){
  const g=run.grid??=lattice(run),u=clamp((x-g.x0)/run.cell,0,g.nx-.001),v=clamp((z-run.z0)/run.cell,0,g.nz-.001),i=floor(u),j=floor(v),a=u-i,b=v-j,w=g.nx+1,d=g.data,k=j*w+i
  return (d[k]*(1-a)+d[k+1]*a)*(1-b)+(d[k+w]*(1-a)+d[k+w+1]*a)*b
 }
 const runAt=x=>x<230?0:x<700?1:2
 const height=(x,z)=>{const i=runAt(x);return i?read(RUNS[i],x,z):valleyHeight(x,z)}

 function build(i){
  const run=RUNS[i],group=new T.Group();scene.add(group)
  height(run.ox,0);const {nx,nz,x0,data}=run.grid,D=run.z1-run.z0
  const g=new T.PlaneGeometry(run.w,D,nx,nz).rotateX(-PI/2).translate(run.ox,0,(run.z0+run.z1)/2),p=g.attributes.position,uv=g.attributes.uv
  for(let k=0;k<p.count;k++){p.setY(k,data[k]);uv.setXY(k,(p.getX(k)-x0)/110,1-(p.getZ(k)-run.z0)/110)}
  g.computeVertexNormals();const land=new T.Mesh(g,snow);land.receiveShadow=true;land.frustumCulled=false;group.add(land);field.land(run.id,land,run.w,D,nx,nz,x0,run.z0)
  // Distant range, standing on the same falling ground.
  const reach=run.id==='summit'?620:430,n=170,range=new T.PlaneGeometry(reach*2,reach*2,n,n).rotateX(-PI/2),q=range.attributes.position,colors=[]
  for(let k=0;k<q.count;k++){const x=q.getX(k),z=q.getZ(k),out=hypot(max(0,abs(x)-run.w*.5+5),max(0,run.z0-z-2,z-run.z1-2));let h=0;for(let s=74;s>5;s*=.52)h+=s*abs(noise(x/s+31*i,z/s+17)-.5)*1.9;q.setY(k,design(run,run.ox+clamp(x,-run.w/2,run.w/2),clamp(z,run.z0,run.z1))-9+smoothstep(out,0,34)*9+clamp((out-12)/75,0,1)*(h+14))}
  range.computeVertexNormals();for(let k=0;k<q.count;k++)colors.push(...new T.Color(range.attributes.normal.getY(k)>.66+rand()*.16?0xe8f1ff:0x3a4a5d).toArray())
  range.setAttribute('color',new T.Float32BufferAttribute(colors,3));const far=new T.Mesh(range,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));far.position.x=run.ox;group.add(far)
  // Forest: modelled spruces line the chute, light card trees fill the slopes.
  const near=[],wide=[],trees=[]
  for(let k=0;near.length<run.spruces&&k<6000;k++){const z=lerp(run.z0+8,run.z1-8,rand()),s=rand()<.5?-1:1,x=run.cx(z)+s*(run.half+5.2+rand()*9)*sqrt(1+slopeOf(run,z)**2);if(clear(x,z,3.4)&&near.every(([a,b])=>hypot(a-x,b-z)>4.6))near.push([x,z,5.5+rand()*8])}
  for(let k=0;wide.length<run.firs&&k<30000;k++){const z=lerp(run.z0+3,run.z1-3,rand()),x=run.ox+(rand()-.5)*(run.w-8);if(clear(x,z,9)&&near.every(([a,b])=>hypot(a-x,b-z)>3))wide.push([x,z,6+rand()*11])}
  function clear(x,z,gap){for(let v=-14;v<=14;v+=2)if(hypot(x-run.cx(z+v),v)<run.half+gap)return false;return abs(x-run.ox)<run.w/2-4&&!(z>run.finish-6&&abs(x-run.cx(z))<13)&&!(hypot(x-run.start[0],z-run.start[1])<10)}
  forest(group,near,height,rand);firs(group,wide,height);trees.push(...near,...wide)
  dress(run,group);built[i]={group,trees};return built[i]
 }
 function dress(run,group){
  const post=mat(0x4b3226),tip=mat(0xd74920),white=mat(0xe0ebfa),blue=mat(0x1d4f86),props=new T.Group();group.add(props)
  const block=(x,y,z,w,h,d,m)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;props.add(b);return b}
  let side=0
  for(let z=run.start[1]+5;z<run.finish;z+=run.id==='summit'?8.5:6.5){const k=slopeOf(run,z),n=sqrt(1+k*k);for(const s of [-1,1]){const x=run.cx(z)+s*(run.half+2.3)/n,zz=z-s*k*(run.half+2.3)/n,y=height(x,zz);block(x,y+.42,zz,.10,1.2,.10,post);block(x,y+.95,zz,.13,.24,.13,tip);block(x,y+1.09,zz,.15,.06,.15,white)}}
  // Chevron boards announce the sharper bends.
  for(let z=run.start[1]+18,last=-99;z<run.finish-12;z+=2){const c=(run.cx(z+6)-2*run.cx(z)+run.cx(z-6))/36,s=-Math.sign(c);if(abs(c)>.022&&z-last>13){last=z;const x=run.cx(z)+s*(run.half+3.2),y=height(x,z);const sign=new T.Mesh(new T.PlaneGeometry(1.7,.62),new T.MeshStandardMaterial({map:chevron(),roughness:.7,side:T.DoubleSide}));sign.position.set(x,y+1.35,z);sign.rotation.y=PI+Math.atan(slopeOf(run,z))*.8;if(-s>0)sign.scale.x=-1;group.add(sign);sign.castShadow=true;block(x,y+.6,z+.05,.09,1.5,.09,post)}}
  for(const [z,text] of [[run.start[1]+4.5,run.name.toUpperCase()],[run.finish-2,'FINISH']]){const x=run.cx(z),y=max(height(x-4.6,z),height(x+4.6,z),height(x,z)+.3);for(const s of [-1,1])block(x+s*4.7,y+1.5,z,.2,4.2,.2,post);const b=new T.Mesh(new T.PlaneGeometry(9.2,1),new T.MeshStandardMaterial({map:banner(text),roughness:.85,side:T.DoubleSide}));b.position.set(x,y+3.0,z);b.rotation.y=PI;b.castShadow=true;group.add(b);block(x,y+3.56,z,9.5,.12,.14,white)}
  void blue;batch(props)
 }
 let chev;function chevron(){return chev??=texture(256,(c,n)=>{c.fillStyle='#d8431d';c.fillRect(0,0,n,n);c.strokeStyle='#fff';c.lineWidth=30;for(let i=0;i<3;i++){c.beginPath();c.moveTo(50+i*70,30);c.lineTo(100+i*70,n/2);c.lineTo(50+i*70,n-30);c.stroke()}})}
 function banner(text){return texture(512,(c,n)=>{c.fillStyle='#173f63';c.fillRect(0,0,n,n);c.fillStyle='#f4f8fc';c.fillRect(0,0,n,26);c.fillRect(0,n-26,n,26);c.save();c.translate(n/2,n/2);c.scale(.22*Math.min(1,13/text.length)*1.0,2.0);c.font='bold 190px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,8);c.restore()})}

 function enter(i){
  if(!built[i])build(i)
  if(i!==current||!field.active){built.forEach((b,k)=>{if(b)b.group.visible=k===i});field.use(i?RUNS[i].id:'valley');field.active=true;current=i;scene.fog.density=RUNS[i].fog;light.x=NaN}
  return RUNS[i]
 }
 // The static shadow map is re-centred in coarse steps instead of being redrawn each frame.
 const home=sun.position.clone(),light=new T.Vector3(NaN,0,0)
 function shadows(x,z,renderer){
  if(!current){if(light.x!==0){light.set(0,0,0);sun.position.copy(home);sun.target.position.set(0,0,0);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}return}
  if(!(hypot(x-light.x,z+14-light.z)<17)){light.set(x,height(x,z),z+14);sun.target.position.copy(light);sun.position.copy(light).add(home);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}
 }
 const unlocked=i=>api.demo||i===0||rides[i-1]>=NEEDED&&unlocked(i-1)
 function finish(){
  if(api.demo)return null;const before=RUNS.map((_,i)=>unlocked(i));rides[current]++
  try{localStorage.setItem(KEY,JSON.stringify(rides))}catch{}
  const opened=RUNS.findIndex((_,i)=>unlocked(i)&&!before[i]);return opened<0?null:RUNS[opened]
 }

 // Sliding: gravity along the real surface, light snow drag, edge steering, banks and flight.
 const G=9.8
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
   if(s.air){s.vy-=G*h;s.y+=s.vy*h;s.time+=h;if(s.y<=ground){s.hit=min(1,max(0,-(s.vy-(ground-s.last)/h))/7);if(s.time>.16)event='land';s.y=ground;s.air=false;s.vy=0}}
   else{const vy=(ground-s.last)/h,next=s.y+(s.vy-G*h)*h;if(next>ground+(current?.018:.05)){s.air=true;s.time=0;s.y=next;s.vy-=G*h}else{s.vy=lerp(s.vy,vy,min(1,h*40));s.y=ground}}
   s.last=ground
  }
  s.done=s.z>=run.finish+(current?3:0);return event
 }
 const api={demo:false,height,enter,slide,finish,unlocked,shadows,trees:()=>built[current]?.trees,rides:()=>rides,setRides(v){rides=v},get current(){return current},get run(){return RUNS[current]},bounds(){const r=RUNS[current];return current?[r.ox-r.w/2+9,r.ox+r.w/2-9,r.z0+10,r.z1-10]:[-30,31,-43,29]}}
 return api
}

// Pooled powder: landings, wall scrapes, wading and the bunny's hops.
export function powderSpray(scene,map,height){
 const N=520,pos=new Float32Array(N*3).fill(-999),vel=new Float32Array(N*3),life=new Float32Array(N),fade=new Float32Array(N),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('fade',new T.BufferAttribute(fade,1))
 const m=new T.PointsMaterial({map,color:0xe9f1fb,size:.10,transparent:true,depthWrite:false,opacity:.8});m.onBeforeCompile=s=>{s.vertexShader='attribute float fade;varying float vFade;'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFade=fade;').replace('gl_PointSize = size;','gl_PointSize = size*(.5+1.1*(1.-fade));');s.fragmentShader='varying float vFade;'+s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=vFade;\n#include <opaque_fragment>')}
 const p=new T.Points(g,m);p.frustumCulled=false;scene.add(p);let next=0
 return {burst(x,y,z,vx,vy,vz,count,spread=.8){for(let k=0;k<count;k++){const i=next++%N,r=()=>Math.random()-.5;pos.set([x+r()*.35*spread,y+Math.random()*.06,z+r()*.35*spread],i*3);vel.set([vx+r()*spread*2,vy*(.4+Math.random()*.8),vz+r()*spread*2],i*3);life[i]=.45+Math.random()*.55;fade[i]=.9}},
  step(dt){let any=false;for(let i=0;i<N;i++){if(life[i]<=0){if(fade[i]){fade[i]=0;pos[i*3+1]=-999;any=true}continue}any=true;life[i]-=dt;const d=exp(-1.9*dt);vel[i*3]*=d;vel[i*3+2]*=d;vel[i*3+1]=vel[i*3+1]*d-6.5*dt;for(let a=0;a<3;a++)pos[i*3+a]+=vel[i*3+a]*dt;fade[i]=clamp(life[i]*1.7,0,.9);if(pos[i*3+1]<height(pos[i*3],pos[i*3+2]))life[i]=min(life[i],.05)}if(any){g.attributes.position.needsUpdate=true;g.attributes.fade.needsUpdate=true}}}
}
