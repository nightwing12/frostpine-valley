// What is left when the tube meets a snowman: lumps of packed snow that fly, thump down and break again, and the
// hat, sticks, carrot and coal, each tumbling on its own. They stay lying in the snow afterwards.
import * as T from 'three'
const {min,max,hypot,random,exp,ceil,abs}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),R=(a,b)=>a+(b-a)*random()
export function debris(scene,{snow,noise,height,pond,field,spray,shadows,sound}){
 const COUNT=LITE?90:180,o=new T.Object3D(),UP=V(0,1,0),n=V(),a=V(),q=new T.Quaternion()
 // Broken snow has flat faces where it split and crumbly corners.
 const shapes=[3,8].map(seed=>{const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,cuts=Array.from({length:7},(_,i)=>[V(noise(i*3.1+seed,1)-.5,noise(i*2.3,seed)-.5,noise(seed+i,i*1.7)-.5).normalize(),.55+.3*noise(i+seed*2,9)]);
  for(let i=0;i<p.count;i++){n.fromBufferAttribute(p,i);let k=1;for(const [d,l] of cuts){const s=n.dot(d);if(s>l)k=min(k,l/s)}k*=.93+.16*noise(n.x*4+seed,n.y*4+n.z*3);p.setXYZ(i,n.x*k,n.y*k,n.z*k)}g.deleteAttribute('uv');g.computeVertexNormals();return g})
 const sets=shapes.map(g=>{const m=new T.InstancedMesh(g,snow,COUNT/2);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.layers.enable(3);for(let i=0;i<COUNT/2;i++)m.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));scene.add(m);return m})
 const lumps=Array.from({length:COUNT},(_,i)=>({p:V(),v:V(),q:new T.Quaternion(),w:V(),s:V(1,1,1),r:0,on:false,rest:true,area:-1,set:sets[i%2],at:i>>1})),things=[];let next=0,area=0,moving=false,quiet=0
 const show=b=>{const k=b.on&&b.area===area?1:0;o.position.copy(b.p);o.quaternion.copy(b.q);o.scale.copy(b.s).multiplyScalar(k*b.r);o.updateMatrix();b.set.setMatrixAt(b.at,o.matrix);b.set.instanceMatrix.needsUpdate=true}
 const launch=(b,p,v,spin)=>{b.p.copy(p);b.v.copy(v);b.q.set(random()-.5,random()-.5,random()-.5,random()-.5).normalize();b.w.set(R(-1,1),R(-1,1),R(-1,1)).multiplyScalar(spin);b.rest=false;b.hits=0;b.age=0;b.area=area;moving=true}
 function lump(p,v,r,spin=9){const b=lumps[next++%COUNT];b.on=true;b.r=r;b.s.set(R(.8,1.25),R(.65,1),R(.8,1.2));launch(b,p,v,spin);show(b);return b}
 // One ball of the snowman bursts into a few big lumps and many small ones; v is the push it got.
 function burst(centre,r,v,force){
  const big=LITE?4:6,small=LITE?6:13
  for(let i=0;i<big+small;i++){const large=i<big;n.set(R(-1,1),R(-.8,1),R(-1,1)).normalize();a.copy(n).multiplyScalar(r*(large?.5:.85)).add(centre);const k=R(.55,1.05);lump(a,V(v.x*k+n.x*force,v.y*k+max(0,n.y)*force*.9+R(.2,1.1),v.z*k+n.z*force),large?r*R(.34,.52):r*R(.09,.24))}
  spray.burst(centre.x,centre.y,centre.z,v.x*.55,1.5+force*.5,v.z*.55,LITE?26:52,r*5)
 }
 // Snowman m = {balls, group}; the tube comes with velocity (vx, vz).
 function smash(balls,group,vx,vz){
  const speed=hypot(vx,vz),f=min(1,speed/14),side=V(vz,0,-vx).normalize()
  balls.forEach((b,i)=>{const c=b.mesh.position.clone(),share=[.92,.55,.30][i];b.mesh.removeFromParent()
   // The tube sweeps the bottom away; what stood on it is thrown up a little and left behind to fall.
   const v=V(vx*share,[.9,2.0,2.7][i]*(.5+f),vz*share).addScaledVector(side,R(-.8,.8))
   if(i===2&&f<.95){const h=lump(c,v,b.r*.98,4);h.s.set(1,1,1);h.whole=true}else burst(c,b.r,v,1.0+1.9*f)})
  if(group){group.updateMatrixWorld(true);for(const g of [...group.children]){scene.attach(g);const k=R(.25,.6),tall=g.children?.length?'hat':g.geometry?.attributes.color?'stick':'bit',r={hat:.05,stick:.012,bit:.014}[tall],b={mesh:g,p:g.position,q:g.quaternion,v:V(),w:V(),r,kind:tall,on:true};
   const turn=g.quaternion.clone();launch(b,g.position.clone(),V(vx*k+R(-1,1),R(1.6,3.6)*(.6+.5*f),vz*k+R(-1,1)),tall==='hat'?7:11);g.quaternion.copy(turn);things.push(b)}group.removeFromParent()}
  while(things.length>44)things.shift().mesh.removeFromParent()
  const c=balls[0];field.press(c.x-vx/speed*.15,c.z-vz/speed*.15,c.x+vx/speed*.5,c.z+vz/speed*.5,.34,.30,.03,{edge:.12,rim:.16,pile:1.2,cap:.09});sound.smash?.(f);shadows()
 }
 // Blocks of a snow wall. Those the tube meets burst; those left hanging drop and break where they land.
 function wall(hit,loose,vx,vz){
  const speed=hypot(vx,vz)||1,f=min(1,speed/12),big=LITE?2:3,small=LITE?2:5
  for(const {p,r} of hit){for(let i=0;i<big+small;i++){const large=i<big,k=R(.45,1.0);n.set(R(-1,1),R(-.4,1),R(-1,1)).normalize();a.copy(n).multiplyScalar(r*.7).add(p);lump(a,V(vx*k+n.x*(1+1.4*f),R(.6,2.6)*(.5+f)+n.y,vz*k+n.z*(1+1.4*f)),large?r*R(.38,.62):r*R(.12,.26))}spray.burst(p.x,p.y,p.z,vx*.5,1.4+f,vz*.5,LITE?6:12,.6)}
  for(const {p,r} of loose){const b=lump(p.clone(),V(vx*.12+R(-.4,.4),R(.1,.7),vz*.12+R(-.4,.4)),r*.92,3);b.whole=true}
  sound.smash?.(f);shadows()
 }
 function move(b,dt,sled){
  const steps=max(1,ceil(dt/.012)),h=dt/steps;b.age+=dt
  for(let k=0;k<steps&&!b.rest;k++){
   b.v.y-=9.8*h;b.v.multiplyScalar(1-(b.kind==='hat'?.9:.18)*h);b.p.addScaledVector(b.v,h);const w=b.w.length();if(w>.01)b.q.premultiply(q.setFromAxisAngle(a.copy(b.w).divideScalar(w),w*h))
   // The tube shoves aside whatever lies in its way.
   if(sled&&!sled.air){const dx=b.p.x-sled.x,dz=b.p.z-sled.z,d=hypot(dx,dz);if(d<.60&&b.p.y<sled.y+.34){const s=1/max(d,.05);b.p.x=sled.x+dx*s*.60;b.p.z=sled.z+dz*s*.60;b.v.x=max(-14,min(14,sled.vx*.8+dx*s*1.6));b.v.z=max(-16,min(16,sled.vz*.8+dz*s*1.6));b.v.y=max(b.v.y,.8)}}
   const ice=pond(b.p.x,b.p.z)<1,ground=(ice?-.055:height(b.p.x,b.p.z))+b.r*(b.kind?1:.52)
   if(b.p.y<ground){
    const e=.12,gx=(height(b.p.x+e,b.p.z)-height(b.p.x-e,b.p.z))/(2*e),gz=(height(b.p.x,b.p.z+e)-height(b.p.x,b.p.z-e))/(2*e);n.set(-gx,1,-gz).normalize();const into=-b.v.dot(n);b.p.y=ground
    if(into>0){
     if(b.whole&&into>2.0&&!b.hits){b.on=false;b.rest=true;b.whole=false;show(b);burst(b.p.clone(),b.r,V(b.v.x*.6,.3,b.v.z*.6),.9);return}
     if(!b.hits++&&!ice&&into>1&&b.r>.035)field.press(b.p.x,b.p.z,b.p.x+b.v.x*.01,b.p.z+b.v.z*.01,b.r*.8,b.r*.7,min(.05,b.r*.4),{edge:b.r*.5,rim:.04,pile:.7,cap:.03});if(into>1.6&&b.r>.045)spray.burst(b.p.x,b.p.y,b.p.z,b.v.x*.2,.7,b.v.z*.2,3,.3)
     b.v.addScaledVector(n,into*(b.kind?1.25:1.10))}
    const grip=exp(-h*(ice?1.2:b.kind?9:6.5));b.v.x*=grip;b.v.z*=grip;b.w.multiplyScalar(exp(-h*7));if(b.r>.03&&!b.kind){b.w.x+=(b.v.z/b.r-b.w.x)*min(1,h*9);b.w.z+=(-b.v.x/b.r-b.w.z)*min(1,h*9)} // rolls to a stop
    if(b.kind==='stick'||b.kind==='hat'){a.copy(UP).applyQuaternion(b.q);if(b.kind==='stick')n.copy(a).addScaledVector(n,-a.dot(n)).normalize();else n.x+=.12;q.setFromUnitVectors(a,n);b.q.premultiply(new T.Quaternion().slerp(q,min(1,h*8)))}
    if(b.age>7||b.v.lengthSq()<.03&&(!b.kind||(b.still=(b.still||0)+h)>.5)){b.rest=true;b.v.set(0,0,0)}
   }
  }
 }
 return {smash,wall,get active(){return moving},pieces:()=>[...lumps.filter(b=>b.on),...things],
  update(dt,sled=null){
   // A tube coming back through the leftovers scatters them again.
   if(sled&&!sled.air)for(const b of [...lumps,...things])if(b.on&&b.rest&&b.area===area&&hypot(b.p.x-sled.x,b.p.z-sled.z)<.6&&abs(b.p.y-sled.y)<.5){b.rest=false;b.still=b.age=0;moving=true}
   if(!moving)return;let any=false;for(const b of lumps)if(b.on&&!b.rest){move(b,dt,sled);if(b.on)show(b);any=true}for(const b of things)if(!b.rest){move(b,dt,sled);any=true}
   if(!any){moving=false;shadows()}},
  enter(i,d=null){area=i;for(const b of [...lumps,...things]){if(d&&b.on&&!b.rest){b.p.add(d);b.area=i}if(b.mesh)b.mesh.visible=b.area===i;else show(b)}}}
}
