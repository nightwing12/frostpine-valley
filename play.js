// Things to do in the snow: angels, snowballs and snowmen.
import * as T from 'three'
import {mergeVertices,mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {debris} from './debris.js'
import {ANGEL,TRACKS,HANDS,SCOOP,THROW,PLACE,LIFT,DECOR,PAT,DRESS,throwTwist,rollPose} from './acts.js'
const {clamp,damp,lerp,smoothstep}=T.MathUtils,wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const HELD=.05,PACKED=.085,HEAVY=.13           // hand-sized, rolling start, too big to throw
export const TIERS=[{min:.25,cap:.33,name:'bottom'},{min:.19,cap:.245,name:'middle'},{min:.14,cap:.18,name:'head'}]
export const FACE=['carrot','eyes','smile','buttons','arms','hat']
export function snowPlay(scene,{field,spray,rigged,height,pond,deep,trees,cabin,noise,toast,shadows,flake,startle,sound={},extra={}}){
 let mode='none',clock=0,act=null,actClock=0,ball=null,men=[],flying=[],splats=[],go=null,item=null,roll=0,area=0,announced='',view=null
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=V(0,1,0),me={x:0,y:0,z:0,angle:0},F=V(),L=V(),hands={R:{p:V(),w:0,f:V(),n:V()},L:{p:V(),w:0,f:V(),n:V()}},packAt=V(),packTurn=new T.Quaternion(),tmp=V(),tmp2=V()
 const local=(x,y,z,out=V())=>out.set(me.x,me.y,me.z).addScaledVector(L,x).addScaledVector(UP,y).addScaledVector(F,z)
 // ---- snow, carrot and coal ----
 const lump=mergeVertices((()=>{const g=new T.IcosahedronGeometry(1,22);g.deleteAttribute('normal');g.deleteAttribute('uv');return g})(),1e-4),lp=lump.attributes.position
 for(let i=0;i<lp.count;i++){const a=V().fromBufferAttribute(lp,i),n=noise(a.x*2.1+9,a.y*2.1+a.z*1.3)*.09+noise(a.z*5.3+3,a.x*4.7-a.y*3.1)*.045+noise(a.y*13+5,a.z*12+a.x*9)*.018;a.multiplyScalar(.93+n);lp.setXYZ(i,a.x,a.y,a.z)}
 lump.computeVertexNormals()
 const packed=new T.MeshStandardMaterial({color:0xe9f0fa,roughness:.93,envMapIntensity:1.05})
 packed.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;varying float vS;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vS=length(modelMatrix[0].xyz);\n#ifdef USE_INSTANCING\nvS*=length(instanceMatrix[0].xyz);\n#endif')
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  uniform mat3 normalMatrix;varying vec3 vO;varying float vS;float hs(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.3);return fract((p.x+p.y)*p.z);}
  float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float crust(vec3 p){return grain(p*26.)*.55+grain(p*70.)*.3+grain(p*170.)*.15;}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  float lumps=crust(vO*max(vS,.09));{vec3 p=vO*max(vS,.09);float e=.004;vec3 g=vec3(crust(p+vec3(e,0,0)),crust(p+vec3(0,e,0)),crust(p+vec3(0,0,e)))-lumps;normal=normalize(normal-normalMatrix*g*.55);}`)
  .replace('#include <opaque_fragment>','outgoingLight*=mix(vec3(.86,.91,.97),vec3(1.03),smoothstep(.25,.62,lumps));\n#include <opaque_fragment>')}
 function snowball(r){const m=new T.Mesh(lump,packed);m.scale.setScalar(r);m.receiveShadow=true;m.layers.enable(3);scene.add(m);return m}
 const orange=new T.MeshStandardMaterial({color:0xd9641c,roughness:.62}),coalStuff=new T.MeshStandardMaterial({color:0x17181b,roughness:.42,flatShading:true})
 const carrotShape=(()=>{const pts=[];for(let i=0;i<=26;i++){const t=i/26;pts.push(new T.Vector2(t===1?0:.0185*Math.pow(1-t,.62)*(1+.055*Math.sin(t*61))+.0006,t*.135))}pts.unshift(new T.Vector2(0,-.002));const g=new T.LatheGeometry(pts,18).rotateX(Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+.05*p.getZ(i)**2);g.computeVertexNormals();return g})()
 const coalShape=(()=>{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.78+.36*noise(x*2.3+4,y*2.1+z*1.7);p.setXYZ(i,x*k,y*k,z*k*.8)}g.computeVertexNormals();return g})()
 const carrot=()=>{const m=new T.Mesh(carrotShape,orange);m.castShadow=true;return m},coal=(r=.017)=>{const m=new T.Mesh(coalShape,coalStuff);m.scale.setScalar(r*(.88+.24*Math.random()));m.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6);m.castShadow=true;return m}
 // ---- stick arms: a tapered, slightly crooked branch with twigs, growing along +Y ----
 const bark=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.95}),felt=new T.MeshStandardMaterial({color:0x15161a,roughness:.88,side:T.DoubleSide}),ribbon=new T.MeshStandardMaterial({color:0x8f1f2b,roughness:.55,side:T.DoubleSide})
 const twig=(points,r0,r1,rows,sides)=>{const curve=new T.CatmullRomCurve3(points.map(p=>V(...p))),g=new T.TubeGeometry(curve,rows,1,sides,false),p=g.attributes.position,c=new Float32Array(p.count*3)
  for(let i=0;i<=rows;i++){const o=curve.getPointAt(i/rows),t=i/rows;for(let j=0;j<=sides;j++){const k=i*(sides+1)+j,n=noise(j%sides*1.9+3,i*.8+points[1][0]*90),rad=lerp(r0,r1,t)*(.86+.34*n+(i%7===3?.14:0));tmp.fromBufferAttribute(p,k).sub(o).multiplyScalar(rad*(i===rows?.35:1)).add(o);p.setXYZ(k,tmp.x,tmp.y,tmp.z);const d=.55+.75*n;c.set([.155*d,.092*d,.055*d],k*3)}}
  g.setAttribute('color',new T.BufferAttribute(c,3));g.deleteAttribute('uv');g.computeVertexNormals();return g}
 const branches=[1,-1].map(s=>mergeGeometries([twig([[0,-.09,0],[.006*s,.06,.004],[-.010*s,.17,-.006],[.012*s,.29,.008],[.004*s,.41,.0]],.0125,.0042,28,8),
  twig([[-.006*s,.225,0],[.035*s,.275,.012],[.062*s,.345,.018]],.0068,.0026,10,6),twig([[.012*s,.29,.008],[-.030*s,.335,.0],[-.050*s,.392,-.012]],.0060,.0024,10,6),twig([[-.008*s,.15,-.004],[-.028*s,.178,-.016],[-.036*s,.212,-.022]],.0050,.0022,6,6)]))
 const stick=s=>{const m=new T.Mesh(branches[s>0?0:1],bark);m.castShadow=m.receiveShadow=true;return m}
 // ---- a collapsible felt top hat, brim at y=0; "crown" squashes flat to fit in the pack ----
 const lathe=(pts,shape)=>{const g=new T.LatheGeometry(new T.SplineCurve(pts.map(p=>new T.Vector2(...p))).getPoints(pts.length*4),40),p=g.attributes.position;if(shape)for(let i=0;i<p.count;i++)shape(p,i);g.computeVertexNormals();return g}
 const crownShape=lathe([[.0001,.176],[.060,.177],[.106,.175],[.112,.168],[.108,.13],[.103,.08],[.102,.03],[.104,.0]]),bandShape=lathe([[.1035,.040],[.1062,.037],[.1058,.010],[.1045,.004]])
 const brimShape=lathe([[.100,.0],[.125,-.002],[.150,.001],[.164,.009],[.168,.014],[.165,.010],[.150,-.004],[.125,-.007],[.100,-.005]],(p,i)=>{const x=p.getX(i),z=p.getZ(i),k=smoothstep(Math.hypot(x,z),.11,.168);p.setXYZ(i,x,p.getY(i)+k*(x*x-z*z)*.55,z)})
 function topHat(){const g=new T.Group(),crown=g.crown=new T.Group();crown.add(new T.Mesh(crownShape,felt),new T.Mesh(bandShape,ribbon));g.add(crown,new T.Mesh(brimShape,felt));g.traverse(o=>o.castShadow=o.receiveShadow=true);return g}
 const inside=()=>men.filter(m=>m.area===area),building=()=>inside().find(m=>m.balls.length<3)
 const tier=()=>TIERS[building()?.balls.length??0],capNow=()=>{const m=building();return m?Math.min(tier().cap,m.balls.at(-1).r*.78):TIERS[0].cap}
 const mine=()=>{let best=null,d=1.9;for(const m of inside()){const k=Math.hypot(m.x-me.x,m.z-me.z);if(m.balls.length===3&&m.face<FACE.length&&k<d){d=k;best=m}}return best}

 const wreck=debris(scene,{snow:packed,noise,height,pond,field,spray,shadows,sound})
 // The tube runs into whatever has been built or left in the lane. Returns how much snow it hit, 0 to 1.
 function crash(s){
  let hit=0;const near=(x,z,r)=>Math.hypot(x-s.x,z-s.z)<r+.50
  for(let i=men.length;i--;){const m=men[i];if(m.area!==area||!near(m.x,m.z,m.balls[0].r*.8))continue;const top=m.balls.at(-1);if(s.y>top.mesh.position.y+top.r)continue;men.splice(i,1);wreck.smash(m.balls,m.group,s.vx,s.vz);hit=Math.max(hit,[.35,.7,1][m.balls.length-1])}
  for(let i=loose.length;i--;){const b=loose[i];if(b.area!==area||!near(b.x,b.z,b.r*.8)||s.y>b.mesh.position.y+b.r)continue;loose.splice(i,1);wreck.smash([b],null,s.vx,s.vz);hit=Math.max(hit,Math.min(.35,b.r))}
  if(hit)startle(s.x,s.z);return hit
 }
 // A finished snowman straight away, for the checks and the tour.
 function build(x,z,angle=0){const m={area,x,z,balls:[],face:FACE.length,angle,group:null};let y=height(x,z);[.31,.235,.17].forEach((r,i)=>{const b={r,mesh:snowball(r),x,z,area};b.mesh.layers.disable(3);b.mesh.castShadow=true;y+=i?m.balls[i-1].r*.80+r*.76:r*.86;b.mesh.position.set(x,y,z);m.balls.push(b)});const g=parts(m);for(let f=0;f<4;f++){m.face=f;for(const e of pieces(m)){const o=e.make();o.position.copy(e.p);if(e.nose)o.quaternion.setFromUnitVectors(V(0,0,1),e.d);g.add(o)}}m.face=FACE.length;g.updateMatrixWorld(true);const ends=limbs(m);for(const [k,s] of [['R',1],['L',-1]]){const o=stick(s);o.position.copy(ends[k].p);o.quaternion.copy(ends[k].q);g.attach(o)}const c=crownPoint(m),h=topHat();h.position.copy(c.p);h.quaternion.copy(c.q);h.scale.setScalar(c.k);g.attach(h);men.push(m);shadows();return m}
 // ---- state changes ----
 function start(name){act=name;actClock=0}
 const busy=()=>!!act||!!go
 let free=true
 function open(){return free&&!busy()}
 function angel(){
  if(!open())return
  if(mode!=='none')return toast(mode==='roll'?'Leave the snowball first':'Throw the snowball first')
  if(pond(me.x,me.z)<1.25||deep(me.x,me.z)<1.12)return toast('Find some smooth, open snow for an angel')
  const b=[local(0,0,-1.25),local(.65,0,-.6),local(-.65,0,-.6),local(0,0,.3)],ys=b.map(p=>height(p.x,p.z));if(Math.max(...ys)-Math.min(...ys)>.42)return toast('Too steep here. Find a flatter spot for an angel')
  if(b.some(p=>blocked(p.x,p.z,.25)))return toast('Not enough room here for an angel')
  start('angel')
 }
 const blocked=(x,z,pad=0)=>pond(x,z)<1+pad*.12||solid(x,z,pad)
 function solid(x,z,pad=0){return extra.wall?.(x,z,pad)||trees().some(([a,b])=>Math.hypot(a-x,b-z)<.42+pad)||area===0&&Math.abs(x+10)<4.3+pad&&Math.abs(z+15)<2.9+pad||inside().some(m=>Math.hypot(m.x-x,m.z-z)<m.balls[0].r+pad)}
 function ballKey(){
  if(!open())return
  if(mode==='none'){if(pond(me.x,me.z)<1.05)return toast('No snow to scoop on the ice');start('scoop');after=null}
  else if(mode==='hold')start('throw')
  else if(ball.r<HEAVY){mode='hold';ball.r=Math.min(ball.r,.07)}
  else toast(ball.r>=tier().min?'Too big to throw. Make a snowman!':'Too big to throw now. Keep rolling!')
 }
 let after=null
 function rollKey(){
  if(!open())return
  if(mode==='roll'){settle(ball);ball.mesh.layers.disable(3);loose.push(ball);ball=null;mode='none';return}
  if(mode==='hold')return putDown()
  const near=loose.find(b=>b.area===area&&Math.hypot(b.x-me.x,b.z-me.z)<b.r+.75);if(near){loose.splice(loose.indexOf(near),1);ball=near;ball.mesh.layers.enable(3);mode='roll';roll=0;return}
  if(pond(me.x,me.z)<1.05)return toast('No snow to roll on the ice');after='roll';start('scoop')
 }
 const loose=[]
 function putDown(){mode='roll';roll=0;ball.r=Math.max(ball.r,PACKED);local(0,0,.32+ball.r,tmp);ball.x=tmp.x;ball.z=tmp.z;announced=''}
 function settle(b,flat=.012){b.mesh.scale.setScalar(b.r);field.press(b.x,b.z,b.x,b.z,b.r*.66,b.r*.66,flat+b.r*.08,{edge:b.r*.5,rim:.05,pile:.5,cap:.03});b.mesh.position.y=height(b.x,b.z)+b.r*.86;b.mesh.castShadow=true;shadows()}
 // The one context action: build, stack or decorate.
 function context(){
  if(!open())return false
  if(mode==='roll'&&ball.r>=tier().min){
   const m=building()
   if(!m){if(blocked(ball.x,ball.z,.15)){toast('A little more room is needed here');return true}settle(ball,.03);men.push({area,x:ball.x,z:ball.z,balls:[ball],face:0,angle:0,group:null});ball=null;mode='none';start('pat');toast('That is the bottom! Now roll a middle');return true}
   if(Math.hypot(m.x-me.x,m.z-me.z)<2.1){start('lift');return true}
  }
  if(mode==='none'){const m=mine();if(m){if(!m.face)m.angle=Math.atan2(me.x-m.x,me.z-m.z);const d=m.balls[0].r+.21;walk(m.x+Math.sin(m.angle)*d,m.z+Math.cos(m.angle)*d,Math.atan2(me.x-m.x,me.z-m.z),()=>{item=null;start(m.face<4?'decor':'dress')},m);return true}}
  return false
 }
 function walk(x,z,_,then,man){go={x,z,then,man,time:0}}
 function hintText(){
  if(!free)return null;if(busy())return null
  if(mode==='roll'){const m=building();if(ball.r>=tier().min)return m?(Math.hypot(m.x-me.x,m.z-me.z)<2.1?`lift the ${tier().name} on`:null):'make this the bottom of a snowman'}
  if(mode==='none'){const m=mine();if(m)return ['give it a carrot nose','add coal eyes','add a coal smile','add coal buttons','add stick arms','put on the top hat'][m.face]}
  return null
 }
 function parts(m){
  // Everything on the head and chest hangs off one group turned towards the builder.
  if(m.group)return m.group;const g=m.group=new T.Group();g.position.set(m.x,0,m.z);g.rotation.y=m.angle;scene.add(g);return g
 }
 function surface(m,i,az,el){const b=m.balls[i],d=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),hit=b.r*(.955);return {p:d.clone().multiplyScalar(hit).add(V(0,b.mesh.position.y,0)),d}}
 function pieces(m){
  const k=m.face;if(k===0)return [{...surface(m,2,0,-.02),make:carrot,nose:true}]
  if(k===1)return [-.36,.36].map(a=>({...surface(m,2,a,.36),make:()=>coal(.027)}))
  if(k===2)return [-.52,-.28,0,.28,.52].map(a=>({...surface(m,2,a,-.50+.62*a*a),make:()=>coal(.0185)}))
  return [.52,.16,-.2].map(e=>({...surface(m,1,0,e),make:()=>coal(.027)}))
 }
 const tmpQ=new T.Quaternion()
 // Where each stick enters the middle ball, on the side of the hand that holds it, and which way it points.
 function limbs(m){const out={};for(const [k,s] of [['L',-1],['R',1]]){const q=surface(m,1,s*1.12,.34),d=V(s*.80,.56+(s>0?.10:0),.24).normalize();const p=world(m,q.p,V());d.applyAxisAngle(UP,m.angle);out[k]={p,d,q:new T.Quaternion().setFromUnitVectors(UP,d)}}return out}
 function crownPoint(m){const b=m.balls[2],k=b.r/.168,p=V(.014*k,b.mesh.position.y+b.r*.80,-.012*k);return {k,p:world(m,p,V()),q:new T.Quaternion().setFromEuler(new T.Euler(-.09,m.angle,-.10,'YXZ'))}}
 const world=(m,p,out)=>out.copy(p).applyAxisAngle(UP,m.angle).add(tmp2.set(m.x,0,m.z))

 function reset(index){
  area=index;go=null;act=null;view=null;if(ball&&mode==='hold')drop();if(ball){settle(ball);loose.push(ball);ball=null}mode='none';item?.removeFromParent();item=null;rigged()?.pack?.wear(true)
  for(const m of men){for(const b of m.balls)b.mesh.visible=m.area===index;if(m.group)m.group.visible=m.area===index}for(const b of loose)b.mesh.visible=b.area===index;for(const s of splats)s.visible=s.area===index;wreck.enter(index)
  shadows()
 }
 // Walking into the next area with a snowball in hand, or in front of you.
 function cross(index,d){
  const mine=ball;for(const b of mine?[mine,...flying]:flying){b.x+=d.x;b.z+=d.z;b.mesh.position.add(d);b.area=index}area=index
  for(const m of men){for(const b of m.balls)b.mesh.visible=m.area===index;if(m.group)m.group.visible=m.area===index}for(const b of loose)b.mesh.visible=b.area===index;for(const s of splats)s.visible=s.area===index;wreck.enter(index,d)
 }
 function drop(){ball.mesh.removeFromParent();ball=null;mode='none'}

 // ---- each frame, before the explorer is posed ----
 function update(dt,s){
  Object.assign(me,{x:s.x,y:s.y,z:s.z,angle:rigged()?.angle??s.yaw});F.set(-Math.sin(me.angle),0,-Math.cos(me.angle));L.set(-Math.cos(me.angle),0,Math.sin(me.angle))
  free=!s.ride&&!s.stuck&&!!rigged();clock+=dt
  const out={lock:false,vx:0,vz:0,face:null,act:null,slow:1,view:null};for(const k in hands)hands[k].w=0
  if(!free){if(ball||act)reset(area);return out}
  if(go){
   const dx=go.x-me.x,dz=go.z-me.z,d=Math.hypot(dx,dz);go.time+=dt;out.lock=true
   if(d>.035&&go.time<3){const v=Math.min(1.05,d*5);out.vx=dx/d*v;out.vz=dz/d*v;if(d<.35||go.man&&Math.hypot(go.man.x-me.x,go.man.z-me.z)<go.man.balls[0].r+.5)out.face=Math.atan2(me.x-go.man.x,me.z-go.man.z)}
   else{const f=Math.atan2(me.x-go.man.x,me.z-go.man.z);out.face=f;if(Math.abs(wrapAngle(f-me.angle))<.10||go.time>4.5){const then=go.then;go=null;then()}}
  }
  if(act){actClock+=dt*(act==='scoop'&&extra.quick?.()?2.4:1);out.lock=act!=='throw'}
  const w=(n,a,b)=>clamp(n/a,0,1)*clamp((b-n)/.28,0,1),ease=x=>x*x*(3-2*x),t=actClock
  if(act==='angel'){
   out.act={pose:TRACKS.angel(t),w:ease(clamp(t/.3,0,1))*ease(clamp((ANGEL.end-t)/.3,0,1))};out.act.free=out.act.pose.free[0];out.act.lie=out.act.pose.lie[0]
   out.view={yaw:me.angle+Math.PI,pitch:lerp(-.42,-1.12,smoothstep(t,1.6,3.6)*(1-.42*smoothstep(t,ANGEL.sweepTo+.8,ANGEL.sweepTo+3))),distance:lerp(2.5,2.55,smoothstep(t,2,4)),forward:-.55*smoothstep(t,1.4,3.2)}
   packing(t);if(t>=ANGEL.end){act=null;toast('A snow angel!')}
  }else if(act==='scoop'){
   out.act={pose:TRACKS.scoop(t),w:ease(w(t,.3,SCOOP))};for(const k of ['R','L']){const h=hands[k],p=HANDS.scoop[k](t);local(...p,h.p);h.w=ease(clamp(t/.35,0,1))*(k==='L'?ease(clamp((SCOOP-t)/.3,0,1)):1)
    const sgn=k==='L'?1:-1,rub=t>1.2&&t<1.85?Math.sin((t-1.2)*19)*.016:0;h.p.addScaledVector(F,rub*sgn);dir(h.f,-.25*sgn,t<1?-.55:.15,1);const up=smoothstep(t,.6,1.25);dir(h.n,t<.9?-sgn:-sgn*(1-up)*1,k==='R'?up:-up,0)}
   if(t>.48&&t<.8){const d=(t-.48)/.32;local(0,0,.40,tmp);field.press(tmp.x-L.x*.09,tmp.z-L.z*.09,tmp.x+L.x*.09,tmp.z+L.z*.09,.055,.055,.075*d,{edge:.05,rim:.04,pile:.5,cap:.03});if(Math.random()<.4)spray.burst(tmp.x,me.y+.05,tmp.z,F.x*.2,.7,F.z*.2,2,.25)}
   if(t>.78&&!ball)ball={r:.012,mesh:snowball(.01),x:me.x,z:me.z,area}
   if(ball)ball.r=lerp(.022,HELD,smoothstep(t,.8,1.6))
   if(ball&&t>1.25&&t<1.8&&Math.random()<.25)spray.burst(ball.mesh.position.x,ball.mesh.position.y-.05,ball.mesh.position.z,0,.1,0,1,.12)
   if(t>=SCOOP){act=null;mode='hold';if(after==='roll')putDown();after=null}
  }else if(act==='throw'){
   const tw=throwTwist(t);out.act={add:tw,addW:1};out.slow=.5;out.face=s.yaw
   const p=HANDS.throw.R(t);local(...p,hands.R.p);hands.R.w=ease(clamp((THROW-t)/.3,0,1));dir(hands.R.f,.1,t<.45?.8:-.3,t<.3?-.2:.8);dir(hands.R.n,.1,t<.3?.8:.2,t<.3?.5:1)
   local(...HANDS.throw.L(t),hands.L.p);hands.L.w=ease(clamp(t/.2,0,1))*ease(clamp((THROW-t)/.35,0,1));dir(hands.L.f,-.1,.1,1);dir(hands.L.n,0,-1,.1)
   if(t>=.465&&ball){const e=clamp(s.pitch+.30,-.55,.62),v=11.5;ball.v=extra.aim?.({x:me.x,y:me.y,z:me.z,yaw:s.yaw,pitch:s.pitch})||V(-Math.sin(s.yaw)*Math.cos(e)*v,Math.sin(e)*v+1.1,-Math.cos(s.yaw)*Math.cos(e)*v);ball.life=4;flying.push(ball);ball.mesh.layers.disable(3);ball=null;mode='none'}
   if(t>=THROW)act=null
  }else if(act==='pat'){
   const m=men.at(-1);out.act={pose:TRACKS.pat(t),w:ease(w(t+.3,.3,PAT))};onBall(m.balls[0],.05*Math.max(0,Math.sin(t*17)),ease(clamp((PAT-t)/.3,0,1)),.35);if(t>=PAT)act=null
  }else if(act==='lift'){
   const m=building(),a=ease(clamp((t-.35)/.8,0,1));out.act={pose:TRACKS.lift(t),w:ease(clamp(t/.2,0,1))};out.face=Math.atan2(me.x-ball.x,me.z-ball.z)
   carryPoint(tmp);ball.mesh.position.set(lerp(ball.x,tmp.x,a),lerp(height(ball.x,ball.z)+ball.r*.86,tmp.y,a),lerp(ball.z,tmp.z,a));sides(ball,clamp(t/.3,0,1))
   if(t>=LIFT){act=null;mode='carry';const d=m.balls[0].r+.20,q=Math.atan2(me.x-m.x,me.z-m.z);walk(m.x+Math.sin(q)*d,m.z+Math.cos(q)*d,0,()=>start('place'),m)}
  }else if(act==='place'){
   const m=building(),low=m.balls.at(-1),y=low.mesh.position.y+low.r*.80+ball.r*.76,a=ease(clamp(t/.58,0,1));out.act={pose:TRACKS.place(t),w:ease(w(t+.3,.3,PLACE))};out.face=Math.atan2(me.x-m.x,me.z-m.z)
   carryPoint(tmp);ball.mesh.position.set(lerp(tmp.x,m.x,a),lerp(tmp.y,y,Math.min(1,a*1.15))+.05*Math.sin(Math.PI*a),lerp(tmp.z,m.z,a));sides(ball,ease(clamp((.95-t)/.28,0,1)))
   if(t>=PLACE){ball.mesh.position.set(m.x,y,m.z);ball.x=m.x;ball.z=m.z;ball.mesh.castShadow=true;ball.mesh.layers.disable(3);m.balls.push(ball);spray.burst(m.x,y-ball.r*.7,m.z,0,.5,0,14,ball.r*1.6);ball=null;mode='none';act=null;shadows();toast(m.balls.length===2?'Great! Now roll a smaller one for the head':'Your snowman needs a face. Look what is in your backpack!')}
  }else if(act==='decor'){
   const m=mine();if(!m){act=null}else{
   out.act={pose:TRACKS.decor(t),w:ease(w(t,.3,DECOR))};out.face=Math.atan2(me.x-m.x,me.z-m.z);out.view={yaw:out.face-.5,pitch:-.10,distance:1.75,forward:.42}
   const list=pieces(m),u=clamp((t-1.45)/.72,0,1)*(list.length),n=Math.min(list.length-1,Math.floor(u)),h=hands.R,target=world(m,list[n].p,V()),d=list[n].d.clone().applyAxisAngle(UP,m.angle),reachIn=ease(clamp((t-1.12)/.33,0,1))*ease(clamp((DECOR-.1-t)/.4,0,1))
   local(...HANDS.decorOut(Math.min(t,1.15)),h.p);if(t>2.1)local(-.2,.66,.18,h.p);const gap=list[n].nose?.125:.02;h.p.lerp(target.clone().addScaledVector(d,gap+.03*Math.abs(Math.sin(u*Math.PI))*(list.length>1?1:0)),reachIn);h.w=ease(clamp(t/.3,0,1))*ease(clamp((DECOR-t)/.35,0,1))
   if(t<.85){dir(h.f,.2,-.5,-.6);dir(h.n,.3,-.2,-1)}else{dir(h.f,.3,.25,1);dir(h.n,.5,-.8,.2)}
   if(t>.72&&!item){item=list[0].nose?carrot():coal(.017);scene.add(item)}
   m.done??=0;const placed=t>=2.17?list.length:n;while(m.done<placed&&t>1.45){const e=list[m.done],o=e.make();o.position.copy(e.p);if(e.nose)o.quaternion.setFromUnitVectors(V(0,0,1),e.d);parts(m).add(o);m.done++;const s=world(m,e.p,V());spray.burst(s.x,s.y,s.z,d.x*.3,.2,d.z*.3,3,.05);if(m.done===list.length&&item){item.removeFromParent();item=item.used={}}shadows()}
   if(item?.isMesh&&list[n].nose)item.quaternion.setFromUnitVectors(V(0,0,1),d)
   if(t>=DECOR){act=null;m.done=0;m.face++;item=null;toast(m.face<FACE.length?['','Now some coal eyes','Now a big coal smile','And some coal buttons','Now two stick arms'][m.face]:'')}
  }}else if(act==='dress'){
   const m=mine();if(!m){act=null}else{
   const hat=FACE[m.face]==='hat',towards=ease(clamp((t-(hat?1.42:1.2))/.55,0,1)),back=ease(clamp((t-2.35)/.5,0,1)),reachIn=towards*(1-back)
   out.act={pose:TRACKS[hat?'hat':'sticks'](t),w:ease(w(t,.3,DRESS))};out.face=Math.atan2(me.x-m.x,me.z-m.z);out.view={yaw:out.face-.55,pitch:-.10,distance:hat?1.95:2.05,forward:.42}
   if(t>.72&&!item){item=new T.Group();if(hat)item.add(topHat());else item.add(stick(1),stick(-1));scene.add(item)}
   const ends=hat?null:limbs(m),top=hat?crownPoint(m):null
   for(const [k,s] of [['R',-1],['L',1]]){const h=hands[k],o=HANDS.decorOut(Math.min(t,1.15));let near;local(o[0]*-s,o[1],o[2],h.p)
    if(hat){const q=smoothstep(t,.95,1.2);local(s*lerp(.13,.150*top.k,q),lerp(o[1],.93,q),lerp(o[2],.30,q),h.p);near=top.p.clone().addScaledVector(L,s*.150*top.k).addScaledVector(F,-.075*top.k)}else near=ends[k].p.clone().addScaledVector(ends[k].d,.085+.05*(1-smoothstep(t,1.72,2.0)))
    if(t>2.35)local(s*.2,.72,.22,h.p);h.p.lerp(near,t>2.35?1-back:towards);h.w=ease(clamp(t/.3,0,1))*ease(clamp((DRESS-t)/.35,0,1))
    if(t<.85){dir(h.f,-.2*s,-.5,-.6);dir(h.n,-.3*s,-.2,-1)}else if(hat){dir(h.f,-.25*s,.15,1);dir(h.n,-.25*s,.9,.15)}else{dir(h.f,.15*s,.35,1);dir(h.n,-.35*s,-.75,.2)}}
   if(item&&!item.used){const carried=smoothstep(t,.95,1.3),set=t>=(hat?2.12:2.02)
    if(hat){const g=item.children[0],pop=t<1.22?0:Math.min(1,(t-1.22)/.10),spring=pop<1?pop:1+.10*Math.exp(-(t-1.32)*16)*Math.cos((t-1.32)*55);g.scale.setScalar(top.k);g.crown.scale.y=lerp(.12,1,spring)
     // Held level between both hands; the hands were placed first, so the brim follows them.
     g.position.copy(hands.R.p).add(hands.L.p).multiplyScalar(.5).addScaledVector(F,.075*top.k).lerp(top.p,smoothstep(t,1.8,2.05));g.quaternion.slerpQuaternions(tmpQ.setFromEuler(new T.Euler((1-carried)*-1.1,me.angle,0,'YXZ')),top.q,towards)
     g.position.y+=.05*Math.sin(Math.PI*towards)
    }else for(const [k,i] of [['R',0],['L',1]]){const g=item.children[i],e=ends[k],hold=dir(tmp,(k==='L'?1:-1)*.35,1,.25).clone();g.quaternion.slerpQuaternions(tmpQ.setFromUnitVectors(UP,hold),e.q,towards);const along=V(0,1,0).applyQuaternion(g.quaternion);rigged().act.palm(k,g.position);if(t<=.75)g.position.copy(hands[k].p);g.position.addScaledVector(along,-.10).lerp(tmp.copy(e.p).addScaledVector(e.d,.05*(1-smoothstep(t,1.72,2.0))),smoothstep(t,1.45,1.75))}
    if(set){const all=[...item.children],home=parts(m);home.updateMatrixWorld(true);for(const g of all){home.attach(g);const s=g.getWorldPosition(V());for(let i=0;i<(hat?3:1);i++)spray.burst(s.x,s.y,s.z,0,hat?.7:.3,0,hat?6:7,hat?.35:.12)}item.removeFromParent();item.used=true;shadows()}}
   if(t>=DRESS){act=null;item=null;m.face++;toast(hat?'⛄ Your snowman is finished!':'One last thing: a top hat!');if(hat)for(let i=0;i<6;i++)spray.burst(m.x,m.balls[2].mesh.position.y+.15,m.z,0,1.8,0,8,.7)}
  }}
  if(!act&&mode==='hold'){const h=hands.R;local(-.17,.76+.008*Math.sin(clock*7)*Math.min(1,s.speed),.25,h.p);h.w=1;dir(h.f,.25,.12,1);dir(h.n,.15,1,-.1)}
  if(mode==='carry'){carryPoint(ball.mesh.position);if(!act){sides(ball,1);out.act={add:{hips:[-4,0,0],spine:[-5,0,0],chest:[-4,0,0]},addW:1}}}
  if(!act&&mode==='roll'){
   roll=Math.min(1,roll+dt*2.6);out.act={add:rollPose(ball.r),addW:ease(roll)};out.slow=clamp(1.02-ball.r*1.5,.5,.95)
   // The ball is pushed along ahead of the hands and turns exactly as far as it travels.
   const gap=.29+ball.r,tx=me.x+F.x*gap,tz=me.z+F.z*gap,k=1-Math.exp(-14*dt);let nx=lerp(ball.x,tx,k),nz=lerp(ball.z,tz,k)
   if(solid(nx,nz,ball.r*.8)){if(!solid(nx,ball.z,ball.r*.8))nz=ball.z;else if(!solid(ball.x,nz,ball.r*.8))nx=ball.x}
   const dx=nx-ball.x,dz=nz-ball.z,d=Math.hypot(dx,dz),ice=pond(nx,nz)<1.0
   if(d>1e-5&&!solid(nx,nz,ball.r*.8)){
    ball.mesh.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(dz/d,0,-dx/d),d/ball.r));const fresh=field.read(nx+dx/d*ball.r*.4,nz+dz/d*ball.r*.4)>-.012
    if(!ice){field.press(ball.x,ball.z,nx,nz,ball.r*.62,ball.r*.62,.016+ball.r*.13,{edge:ball.r*.42,rim:.04,pile:.12,cap:.018})
     const cap=capNow();if(d<.3)ball.r=Math.min(cap,ball.r+d*(fresh?.046:.010)*(1-.4*ball.r/.33));if(Math.random()<d*4)spray.burst(nx,height(nx,nz)+.02,nz,dx/d*.3,.35,dz/d*.3,1,ball.r)
     if(ball.r>=HEAVY&&announced==='')announced='heavy',toast('It is too big to throw now. Keep rolling for a snowman!')
     if(ball.r>=cap-1e-4&&announced!=='cap')announced='cap',toast(building()?`Perfect ${tier().name} size! Roll it to your snowman`:'Perfect size for the bottom of a snowman!')}
    ball.x=nx;ball.z=nz}
   ball.mesh.position.set(ball.x,(ice?-.055:height(ball.x,ball.z))+ball.r*.90,ball.z);onBall(ball,0,ease(roll),.0)
  }
  if(ball)ball.mesh.scale.setScalar(ball.r)
  if(!act&&mode==='roll'&&Math.hypot(ball.x-me.x,ball.z-me.z)>ball.r+.95){settle(ball);ball.mesh.layers.disable(3);loose.push(ball);ball=null;mode='none';toast('The snowball got stuck. Go back to it and roll it again')}
  for(let i=flying.length;i--;)fly(flying[i],dt,i)
  if(out.act||hands.R.w||hands.L.w){out.act??={};out.act.hands=hands}
  view=out.view;return out
 }
 function dir(v,x,y,z){return v.set(0,0,0).addScaledVector(L,x).addScaledVector(UP,y).addScaledVector(F,z).normalize()}
 function carryPoint(out){return local(0,.74,.17+ball.r*.95,out)}
 function sides(b,w){for(const [k,s] of [['L',1],['R',-1]]){const h=hands[k];h.p.copy(b.mesh.position).addScaledVector(L,s*b.r*.80).addScaledVector(UP,-b.r*.42).addScaledVector(F,-b.r*.12);h.w=w;dir(h.f,-.25*s,-.15,1);dir(h.n,-s,.55,.1)}}
 function onBall(b,lift,w){
  const c=b.mesh.position;for(const [k,s] of [['L',1],['R',-1]]){const h=hands[k],n=V().addScaledVector(L,s*.42).addScaledVector(UP,.72).addScaledVector(F,-.56).normalize();const swing=Math.sin(clock*5+(s>0?0:Math.PI))*.13*(mode==='roll'?1:0);n.addScaledVector(F,swing).normalize();h.p.copy(c).addScaledVector(n,b.r*.97+lift);h.w=w;dir(h.f,-.12*s,.25,1);h.n.copy(n).negate()}}
 // The pack swings off one shoulder, stands in the snow beside the child, and goes back on afterwards.
 function packing(t){
  const pack=rigged()?.pack;if(!pack)return
  const a=smoothstep(t,.45,1.15)*(1-smoothstep(t,ANGEL.end-1.15,ANGEL.end-.45)),worn=t<.45||t>ANGEL.end-.45;pack.wear(worn);if(worn)return
  const bone=rigged().rig.bones.pack;bone.getWorldPosition(packAt);bone.getWorldQuaternion(packTurn);const gx=-.80,gz=.10,g=local(gx,0,gz);g.y=height(g.x,g.z)+.135
  pack.prop.position.lerpVectors(packAt,g,a).addScaledVector(L,-.22*Math.sin(Math.PI*a)).addScaledVector(UP,.05*Math.sin(Math.PI*a));pack.prop.quaternion.copy(packTurn).slerp(new T.Quaternion().setFromEuler(new T.Euler(-.12,me.angle+Math.PI*.55,.05,'YXZ')),a)
  if(a>.98&&!packing.down){packing.down=true;field.press(g.x-L.x*.06,g.z-L.z*.06,g.x+L.x*.06,g.z+L.z*.06,.10,.10,.05,{edge:.04,rim:.05,pile:.4,cap:.03});spray.burst(g.x,g.y-.1,g.z,0,.5,0,8,.4)}if(a<.5)packing.down=false
  if(a<.9){const h=hands.R;h.p.copy(pack.prop.position).addScaledVector(UP,.10);h.w=smoothstep(a,.0,.2)*(1-smoothstep(a,.75,.9));dir(h.f,-.5,-.5,.2);dir(h.n,.5,-.5,0);const o=hands;o.R=h}
 }
 function fly(b,dt,i){
  b.life-=dt;const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n,p=b.mesh.position;let hit=null
  for(let k=0;k<n&&!hit;k++){b.v.y-=9.8*h;b.v.multiplyScalar(1-.12*h);p.addScaledVector(b.v,h);b.mesh.rotateX(9*h)
   if(p.y<(pond(p.x,p.z)<1?-.055:height(p.x,p.z)))hit={n:UP,ground:true}
   else for(const [x,z,s] of trees())if(p.y<height(x,z)+(s||7)*.8&&Math.hypot(x-p.x,z-p.z)<.24){hit={n:V(p.x-x,0,p.z-z).normalize()};break}
   if(!hit&&area===0&&Math.abs(p.x+10)<cabin[0]&&Math.abs(p.z+15)<cabin[1]&&p.y<cabin[2])hit={n:cabin[0]-Math.abs(p.x+10)<cabin[1]-Math.abs(p.z+15)?V(Math.sign(p.x+10),0,0):V(0,0,Math.sign(p.z+15))}
   if(!hit)for(const m of inside())for(const s of m.balls)if(p.distanceTo(s.mesh.position)<s.r+.03)hit={n:p.clone().sub(s.mesh.position).normalize()};hit||=extra.struck?.(p)||null}
  if(!hit&&b.life>0)return
  flying.splice(i,1);b.mesh.removeFromParent();if(!hit)return
  spray.burst(p.x,p.y+.04,p.z,hit.n.x*1.1+b.v.x*.08,1.5,hit.n.z*1.1+b.v.z*.08,34,.8);startle(p.x,p.z)
  if(hit.ground){if(pond(p.x,p.z)>1)field.press(p.x,p.z,p.x+b.v.x*.006,p.z+b.v.z*.006,.05,.04,.045,{edge:.035,rim:.05,pile:.9,cap:.035})}
  else if(!hit.clean){const m=splats.length>23?splats.shift():new T.Mesh(lump,packed);scene.add(m);m.area=area;m.visible=true;m.position.copy(p).addScaledVector(hit.n,-.012);m.quaternion.setFromUnitVectors(UP,hit.n);m.scale.set(.075+Math.random()*.03,.022,.08);splats.push(m)}
 }
 // ---- after the explorer is posed: contact with the actual limbs ----
 const pts={}
 function settleBody(){
  const r=rigged()?.rig;if(!r)return
  if(ball&&(act==='scoop'||act==='throw'||mode==='hold')){rigged().act.palm('R',ball.mesh.position);const q=act==='scoop'?smoothstep(actClock,1.2,1.9):1;tmp.copy(hands.R.n).multiplyScalar(ball.r*.86);ball.mesh.position.add(tmp);if(q<1){rigged().act.palm('L',tmp2);rigged().act.palm('R',tmp);ball.mesh.position.lerp(tmp.add(tmp2).multiplyScalar(.5),1-q)}}
  if(item?.isMesh){rigged().act.palm('R',item.position)}
  if(act!=='angel'||actClock<1.9||actClock>ANGEL.sweepTo+1.6)return
  const at=n=>r.bones[n].getWorldPosition(pts[n]??=V()),limb=(a,b,ra,rb,firm=0)=>{const p=at(a),q=at(b),ga=height(p.x,p.z)-(p.y-ra),gb=height(q.x,q.z)-(q.y-rb),d=Math.min(.135,Math.max(ga,gb,Math.max(ga,gb)>-.06?firm:0));if(d>.006&&Math.min(ga,gb)>-.09)field.press(p.x,p.z,q.x,q.z,ra*.98,rb*.98,d,{edge:.045,rim:.055,pile:.34,cap:.05})}
  limb('hips','chest',.118,.128);limb('chest','neck',.128,.085);limb('neck','head',.07,.088)
  const h=at('head');field.press(h.x-F.x*.06,h.z-F.z*.06,h.x-F.x*.09,h.z-F.z*.09,.092,.088,clamp(height(h.x,h.z)-(h.y-.105),0,.12),{edge:.05,rim:.04,pile:.3,cap:.04})
  for(const k of ['L','R']){const on=actClock>ANGEL.sweepFrom&&actClock<ANGEL.sweepTo?.045:0;limb('upperarm'+k,'forearm'+k,.068,.058,on);limb('forearm'+k,'hand'+k,.056,.045,on);const a=at('forearm'+k),b=at('hand'+k),e=tmp.copy(b).sub(a).normalize().multiplyScalar(.10).add(b);const d=height(e.x,e.z)-(e.y-.036);if(d>.006)field.press(b.x,b.z,e.x,e.z,.045,.036,Math.min(d,.12),{edge:.035,rim:.05,pile:.34,cap:.05})
   limb('thigh'+k,'shin'+k,.086,.066);limb('shin'+k,'foot'+k,.062,.052)}
  const u=(actClock-ANGEL.sweepFrom)/ANGEL.sweep;if(u>0&&u<ANGEL.count&&Math.random()<.5){const k=Math.random()<.5?'L':'R',p=at('hand'+k),v=Math.sin(2*Math.PI*u)*(k==='L'?1:-1);spray.burst(p.x,height(p.x,p.z)+.02,p.z,L.x*v*.5-F.x*Math.abs(v)*.4,.4*Math.abs(v),L.z*v*.5-F.z*Math.abs(v)*.4,1,.25)}
 }
 function warm(){const group=new T.Group(),pack=rigged()?.pack;group.add(new T.Mesh(lump,packed),carrot(),coal(),stick(1),topHat());group.position.set(me.x,-40,me.z);group.traverse(o=>o.frustumCulled=false);scene.add(group);if(pack){pack.prop.position.set(0,-40,0);pack.prop.visible=true}return()=>{group.removeFromParent();if(pack)pack.prop.visible=pack.off}}
 return {crash,build,wreck,warm,finished:FACE.length,update,settleBody,reset,cross,angel,ballKey,rollKey,context,hintText,blocked:(x,z)=>mode==='roll'&&!act&&solid(x+F.x*(.29+ball.r),z+F.z*(.29+ball.r),ball.r*.8)||inside().some(m=>Math.hypot(m.x-x,m.z-z)<m.balls[0].r+.13)||loose.some(b=>b.area===area&&Math.hypot(b.x-x,b.z-z)<b.r+.12),get mode(){return mode},get area(){return area},get act(){return act},get clock(){return actClock},get ball(){return ball},men,loose,flying,splats,get busy(){return busy()}}
}
