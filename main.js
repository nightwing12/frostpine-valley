import {sightline,details,forest} from './models.js'
import * as T from 'three'
import {SUN_DIR,skyMaterial,skyTime,rockface,cardLight,pondIce,pondMirror} from './look.js'
import {film as pictures} from './film.js'
import {weather} from './weather.js'
import {soundscape} from './audio.js'
import {deep,heap,drifts,pockets} from './drifts.js'
import {lantern} from './lantern.js'
import {puppy} from './dog.js'
import {yeti,rockAt} from './yeti.js'
import {tracks} from './tracks.js'
import {skating,fort} from './fun.js'
import {wardrobe} from './wardrobe.js'
import {finds} from './finds.js'
import {hours} from './hours.js'
import {GLOBAL} from './look.js'
import {selfies} from './selfie.js'
import {snowfield,silhouette} from './snowfield.js'
import {createRuns,powderSpray,RUNS,NEEDED} from './runs.js'
import {TRAILS,PATHS,GUIDE,sign,snag,offTrail} from './woods.js'
import {birds} from './birds.js'
import {moves,CLIMB} from './moves.js'
import {doorway,DOOR,OTHER} from './door.js'
import {blend,reach,walled,within,crossing,mist,way,neighbours} from './links.js'
import {photos} from './photo.js'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.06,760),r=new T.WebGLRenderer({antialias:LITE,stencil:true,powerPreference:'high-performance'})
document.body.append(r.domElement)
// Everything is drawn in linear light. film.js develops it, so nothing else may convert colours.
if(!LITE)r.outputColorSpace=T.LinearSRGBColorSpace;r.info.autoReset=false
const film=pictures(r),sound=soundscape(),selfie=selfies()
const ceiling=()=>Math.min(2,Math.sqrt((LITE?1500000:4600000)/(innerWidth*innerHeight)),Math.max(1.3,devicePixelRatio))
// Upright phones get a taller field of view, so the valley does not feel like a slot.
const wide=()=>70+16*clamp((1-innerWidth/innerHeight)/.5,0,1),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));let view=70
let scale=Math.min(1.2,ceiling())
onresize=()=>{r.setPixelRatio(Math.min(scale,ceiling()));r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;view=wide();cam.fov=view;cam.updateProjectionMatrix()}
onresize()
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
scene.fog=new T.FogExp2(0xa9c8ec,.006)
let seed=138
const rand=()=> (seed=seed*16807%2147483647)/2147483647,{sin,cos,PI,abs,hypot,exp}=Math
function mesh(g,m,x=0,y=0,z=0,parent=scene){let a=new T.Mesh(g,m);a.position.set(x,y,z);parent.add(a);a.castShadow=a.receiveShadow=true;return a}
const mat=color=>new T.MeshStandardMaterial({color}),box=(x,y,z,w,h,d,m,p)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p)
const sun=new T.DirectionalLight(0xffdcb4,5.6) // hours.js decides colour and strength
sun.position.copy(SUN_DIR).multiplyScalar(76);sun.castShadow=true;sun.shadow.mapSize.setScalar(LITE?1024:2048);Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,far:430});sun.shadow.normalBias=.035
const ambient=new T.HemisphereLight(0xb4d0ff,0xb4bfd2,1);scene.add(sun,ambient)
let sky=mesh(new T.SphereGeometry(700,48,32),skyMaterial());sky.renderOrder=1 // last, so clouds are only worked out where they show
sky.castShadow=false
const when=hours({renderer:r,scene,skyMaterial,dome:sky.geometry})
function texture(n,draw){let c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
T.Cache.enabled=true;const loader=new T.TextureLoader(),scans=[]
function scan(name,repeat,color=false){
 const tex=loader.load(MATERIALS[name]);scans.push(tex)
 if(color)tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.set(repeat,repeat)
 tex.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy())
 return tex
}
function surface(name,count,strength){
 return new T.MeshStandardMaterial({map:scan(name+'-Diffuse',count,true),normalMap:scan(name+'-nor_gl',count),roughnessMap:scan(name+'-Rough',count),normalScale:new T.Vector2(strength,strength)})
}
let snow=surface('snow_02',24,.82),white=mat(0xe0ebfa)
snow.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb=vec3(.86,.885,.92)*clamp(1.+(dot(diffuseColor.rgb,vec3(.333))/.385-1.)*.85,.72,1.12);`)
}
const pond=(x,z)=>hypot((x+9)/9,z/10),firstDrift=(x,z)=>hypot((x-6)/6,(z-5)/9),hill=z=>12*T.MathUtils.smoothstep(-z,1,35)
const valleyLand=(x,z)=>hill(z)*exp(-Math.pow((x-14)/13,4))+.48*clamp((1-firstDrift(x,z))*5,0,1)+heap(x,z)+(.085*sin(x*1.4+sin(z))+.06*cos(z*2+x)+.12*sin(x*.6+z*.5))*clamp((pond(x,z)-1)*5,0,1)*clamp(abs(x-14)/5,0,1)-.15*clamp((1.04-pond(x,z))*14,0,1)
function valleyHeight(x,z){return blend(0,x,z,valleyLand,noise)}
const height=(x,z)=>runs?runs.height(x,z):valleyHeight(x,z)
let runs=null
function ground(size,n,fn,m){let g=new T.PlaneGeometry(size,size,n,n).rotateX(-PI/2),v=g.attributes.position;for(let i=0;i<v.count;i++)v.setY(i,fn(v.getX(i),v.getZ(i)));g.computeVertexNormals();return mesh(g,m)}
const valley=ground(110,300,height,snow);valley.castShadow=false
function noise(x,z){let i=Math.floor(x),j=Math.floor(z),f=(a,b)=>{let v=sin(a*43.1+b*77.5)*43567;return v-Math.floor(v)},l=T.MathUtils.lerp;return l(l(f(i,j),f(i+1,j),x-i),l(f(i,j+1),f(i+1,j+1),x-i),z-j)}
const peakLand=(x,z)=>{let h=0;for(let s=55;s>.6;s*=.52)h+=s*abs(noise(x/s,z/s)-.5)*1.85;return -3+clamp((hypot(x,z)-42)/46,0,1)*(h+8)-9*(1-T.MathUtils.smoothstep(reach(0,x,z),24,38))}
const crags=rockface();let peaks=ground(360,LITE?190:340,peakLand,crags)
for(let i=0;i<341*341;i++)rand() // the trees below depend on this many draws
peaks.castShadow=false
const iceMap=scan('Ice003_2K-JPG_Color',3,true)
const iceMaterial=pondIce(new T.MeshStandardMaterial({map:iceMap,color:0x91c7e6,normalMap:scan('Ice003_2K-JPG_NormalGL',3),normalScale:new T.Vector2(.32,.32),roughnessMap:scan('Ice003_2K-JPG_Roughness',3),roughness:.48}))
let lake=mesh(new T.CircleGeometry(1,100).rotateX(-PI/2),iceMaterial,-9,-.055,0);lake.scale.set(9,1,10);lake.castShadow=false
// Painted once by textures.cjs. Each picture used up part of the random sequence, so it is
// skipped ahead by the same amount and every tree keeps its place.
const FIR_SEEDS=[1777126899,1914341042,750695071,1349652873]
function fir(i){seed=FIR_SEEDS[i];const t=loader.load(MATERIALS['fir'+i],()=>r.shadowMap.needsUpdate=true);t.colorSpace=T.SRGBColorSpace;return t}
// Where the forest trail leaves the valley the trees stand back.
const corridor=(x,z)=>x>17&&x<46&&abs(z-18.6)<2.1||reach(0,x,z)<21
let trees=[],firArt=[]
for(let i=0;i<4;i++){
let map=fir(i),m=cardLight(new T.MeshBasicMaterial({map,alphaTest:.42,side:T.DoubleSide}));firArt.push([map,m])
let batch=new T.InstancedMesh(new T.PlaneGeometry(),m,400),obj=new T.Object3D()
batch.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.45,side:T.DoubleSide});batch.castShadow=true;scene.add(batch)
map.repeat.x=.56;map.offset.x=.22;let count=0
for(let j=0;j<185;j++){
let x=rand()*132-66,z=rand()*132-66,h=5+rand()*12
if(x>-21&&x<22&&z>-44&&z<23 && !(z< -18&&x<2))continue
const cut=corridor(x,z);if(!cut)trees.push([x,z,h,abs(x)<28&&abs(z)<30])
if(abs(x)<28&&abs(z)<30)continue
for(let a of [0,PI/2]){obj.position.set(x,height(x,z)+h*.48-.2,z);obj.rotation.y=a+rand()*.35;obj.scale.set(h*.56,h,1);obj.updateMatrix();if(!cut)batch.setMatrixAt(count++,obj.matrix)}
}
batch.count=count
}
let wood=surface('weathered_brown_planks',1,.9),trim=mat(0x321f19),glow=new T.MeshBasicMaterial();glow.color.setRGB(3.4,1.55,.42)
wood.color.set(0xcb9774);for(const tex of [wood.map,wood.normalMap,wood.roughnessMap])tex.repeat.set(3,.09)
for(let i=0;i<17;i++)box(-10,i*.23-.4,-15,8,.215,5,wood)
for(let s of [-1,1]){
for(let i=0;i<11;i++)if(s===1)box(-10,3.5+i*.19,-15,8-i*.72,.2,5,wood)

box(-10+s*2.4,1.68,-12.43,1.65,1.55,.18,trim)
for(let a of [-1,1])for(let b of [-1,1])box(-10+s*2.4+a*.36,1.68+b*.33,-12.32,.63,.58,.04,glow)
}
// One continuous ridge, with only the timber and snow exterior faces exposed.
function roof(width,depth,ridge,thickness,material){
 const profile=new T.Shape()
 const eave=ridge-width*Math.tan(.48)
 profile.moveTo(-width,eave)
 profile.lineTo(0,ridge)
 profile.lineTo(width,eave)
 profile.lineTo(width,eave+thickness)
 profile.lineTo(0,ridge+thickness)
 profile.lineTo(-width,eave+thickness)
 profile.closePath()
 const geom=new T.ExtrudeGeometry(profile,{depth,bevelEnabled:true,bevelSegments:3,bevelSize:.018,bevelThickness:.018})
 mesh(geom,material,-10,0,-15-depth/2)
}
roof(4.56,6.54,5.48,.25,trim)
roof(4.65,6.72,5.73,.28,white)
box(-10,1,-12.4,1.45,2.6,.22,trim);box(-12,5,-15,.72,2.9,.85,wood)
for(let z=-36;z<=6;z+=3)for(let x of [10.7,17.3]){
let y=height(x,z);box(x,y+.5,z,.11,1.2,.11,wood);box(x,y+1,z,.14,.23,.14,mat(0xd74920));box(x,y+1.13,z,.16,.06,.16,white)
}
let tube=new T.Group();scene.add(tube)
mesh(new T.TorusGeometry(.56,.185,24,64).rotateX(PI/2),new T.MeshStandardMaterial({color:0xcf2c19,roughness:.31}),0,0,0,tube)
const frontDoor=details(scene,tube,box,mesh,wood,trim,white,glow,mat)
forest(scene,trees.filter(([x,z])=>abs(x)<28&&abs(z)<30),height,rand)
const valleyPosts=[[20.6,15.8],[4.2,-7.6],[-19.6,13.2],[21.4,2.4]]
sign(scene,20.6,height(20.6,15.8),15.8,-.75,[['Forest Trail',1]])
const valleySeats=valleyPosts.slice(1).map(([x,z],i)=>snag(scene,x,height(x,z),z,[2.7,3.2,3][i],i+1))
trees=trees.filter(([x,z])=>valleyPosts.every(([a,b])=>hypot(a-x,b-z)>1.5));for(const [x,z] of valleyPosts)trees.push([x,z,0])
let flakes=new T.BufferGeometry(),arr=Float32Array.from({length:LITE?6000:14100},()=>rand()*32-16);flakes.setAttribute('position',new T.BufferAttribute(arr,3))
let flake=texture(32,c=>{let g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,"white");g.addColorStop(1,"#ffffff00");c.fillStyle=g;c.fillRect(0,0,32,32)})
let fall=new T.Points(flakes,new T.PointsMaterial({map:flake,depthWrite:false,size:.06,transparent:true,opacity:.78}));scene.add(fall);const flakeWind=[.23,0];let blowing=0
import {child} from './child.js'
import {GAIT} from './explorer.js'
import {fauna} from './fauna.js'
import {SHADOW} from './fur.js'
import {snowPlay} from './play.js'
const field=snowfield(r,scene,snow)
const traces=tracks(scene,{field,height:(u,v)=>sample.cover(u,v)});traces.enter(0)
field.land('valley',valley,110,110,300,300,-55,-55);field.use('valley')
const PACK=.034           // how far a boot sinks into settled snow
function stamp(x,z,angle){
 sound.step(indoors()||porch(x,z)?'wood':pond(x,z)<1.02?'ice':deep(x,z)<.97?'deep':'snow',.55+.45*Math.min(1,hypot(vx,vz)/3.7))
 if(indoors())return
 if(pond(x,z)<1.02||porch(x,z))return
 if(deep(x,z)<.97){const s=sin(angle),c=cos(angle);field.press(x+s*.1,z+c*.1,x-s*.08,z-c*.08,.085,.075,.30,{edge:.05,rim:.05,pile:.32,cap:.085,dirX:-s,dirZ:-c});return}
 field.boot(x,z,angle,PACK+.008);traces.add('boot',x,z,angle+PI,{deep:PACK+.008,pressed:true})
}
const indoors=()=>runs?.current===4,den=()=>runs.scenery().room
// The chalet's wooden doorstep.
const porch=(x,z)=>!runs?.current&&abs(x+10)<1&&z<-11.62&&z>-12.7,STEP=.19
function sample(x,z){
 if(indoors())return 0
 if(porch(x,z))return STEP
 return pond(x,z)<1?-.055:height(x,z)-PACK*clamp((pond(x,z)-1)*12,0,1)-.23*T.MathUtils.smoothstep(1-deep(x,z),0,.22)
}
sample.cover=(x,z)=>porch(x,z)?STEP:pond(x,z)<1?-.055:height(x,z)
const pose=child(scene)
let snap=true,play=null,wild=null
let x,z,vx,vz,yaw,pitch,ride,bob=0,keys={},drag={},label=document.querySelector('h1'),hint=document.querySelector('#hint'),btn=document.querySelector('body>button'),foot=document.querySelector('footer'),normal=foot.innerHTML
let parked=null,own=null,stuck=false,climb=0,sink=0,escaped=false,pressing=false,buriedFor=0
hint.style.pointerEvents='auto'
hint.style.touchAction='none'
hint.onclick=()=>{if(!stuck)primary()}
hint.onpointerdown=e=>{hint.setPointerCapture(e.pointerId);pressing=true}
hint.onpointercancel=hint.onlostpointercapture=hint.onpointerup=()=>pressing=false
function powder(dt,pad){
 let distance=99;for(const p of pockets())if(p.area===(runs?.current||0))distance=Math.min(distance,hypot(x-p.x,z-p.z)-p.r)
 if(distance>.5)escaped=false
 if(distance<0&&!escaped&&!stuck&&!ride){
  stuck=true;climb=0;buriedFor=0;vx=vz=0
 }
 if(stuck){
  buriedFor+=dt
  if(buriedFor>.55&&(keys.Space||pad.climb||pressing))climb=Math.min(1,climb+dt/CLIMB)
  if(climb>=1){stuck=false;escaped=true}
 }
 sink=T.MathUtils.damp(sink,stuck?body.sunk(climb):0,climb>0?14:8,dt)
}
function reset(top=false){boarding=null;selfie.stop();body?.stop();parked=null;const run=runs?.enter(top?choice:0)||RUNS[0];play?.reset(top?choice:0);if(runs)trees=runs.trees()||valleyTrees;wild?.enter(runs.current);stuck=escaped=pressing=false;buriedFor=climb=sink=0;snap=true;x=top?run.start[0]:0;z=top?run.start[1]:17;yaw=top?PI:0;pitch=top?-.34:-.18;vx=vz=0;ride=false;eye=height(x,z)+1.19;sway=0;if(wild)settleBirds();dog?.enter(x,z,yaw,indoors())}
// Walk through to the next area behind a short white-out.
let between=0;const veil=document.createElement('div');veil.style.cssText='position:absolute;inset:0;background:#e6eff8;opacity:0;pointer-events:none;transition:opacity .32s;display:grid;place-items:center;font:500 22px Georgia,serif;color:#173f63;text-align:center;padding:30px';document.body.append(veil)
function arrive(p){boarding=null;selfie.stop();body.stop();parked=null;runs.enter(p.to);play.reset(p.to);trees=runs.trees()||valleyTrees;wild.enter(p.to);stuck=escaped=pressing=ride=false;buriedFor=climb=sink=0;snap=true;[x,z,yaw]=p.arrive;pitch=-.12;vx=vz=0;eye=height(x,z)+1.19;sway=0;const first=p.to===5&&runs.discover();if(RUNS[p.to]&&runs.unlocked(p.to))choice=p.to;dog.enter(x,z,yaw,indoors());hunt?.enter(runs.current);yard.enter(runs.current);traces.enter(runs.current);big?.enter(runs.current,[x,z],clear);skate.stop();settleBirds();toast(first?'🎉 You discovered Moose Mountain! The wildest ride of them all is yours':p.say,first?9:4.2);show3();show()}
function travel(p){if(between||ride)return;between=1;veil.textContent=p.to===4?'Stamping the snow off your boots…':p.to===5?'Squeezing between the trees…':'On the way…';veil.style.opacity=1;setTimeout(async()=>{between=2;arrive(p);await new Promise(f=>setTimeout(f,60));for(let i=0;i<60&&scans.some(t=>!t.image);i++)await new Promise(f=>setTimeout(f,25));try{await Promise.race([r.compileAsync(scene,cam),new Promise(f=>setTimeout(f,9000))])}catch{}between=0;requestAnimationFrame(()=>veil.style.opacity=0)},340)}
// On foot there is no white-out: the two areas share a lane, and in the middle of it the child, the camera,
// the footprints and any snowball move from one copy to the other between two frames.
const moved3=new T.Vector3()
function cross({to,move:[dx,dy,dz]}){
 const d=moved3.set(dx,dy,dz);runs.enter(to,[dx,dy,dz]);field.carry(dx,dz);x+=dx;z+=dz;eye+=dy;hipHeight+=dy;cam.position.add(d);cam.updateMatrixWorld();fall.userData.previous?.add(d);field.follow(x,z)
 pose.shift(d);dog.shift(d);play.cross(to,d);spray.shift(d);air.shift(d);trees=runs.trees()||valleyTrees;traces.enter(to,d);hunt.enter(to);yard.enter(to);big.enter(to,[x,z],clear);relight();wild.enter(to);choice=RUNS[to]&&runs.unlocked(to)?to:choice;flight.enter(roosts(),runs.scenery().seats||valleySeats,x,z,d)
 if(to===5&&runs.discover()){choice=5;toast('🎉 You discovered Moose Mountain! The wildest ride of them all is yours',9)}show()
}
// Gets the next area ready, a few milliseconds a frame, while the child walks towards it.
const ready=new Set([0]);let staging=null,rest=2
function ahead(dt){
 if(ride||between||(rest-=dt)>0)return
 const doors=DOOR[runs.current]?[[OTHER[runs.current],hypot(x-DOOR[runs.current].x,z-DOOR[runs.current].z)]]:[]
 for(const [to,far] of [...neighbours(runs.current,x,z),...doors].sort((a,b)=>a[1]-b[1])){
  if(ready.has(to)||LITE&&far>60)continue
  if(!runs.has(to)){runs.prepare(to,far<22?9:far<40?5:LITE?2.5:3.5);return}
  staging??=stage(to);if(staging.next().done){ready.add(to);staging=null}return
 }
}
// Shaders and pictures first, then every object is really drawn once, a few at a time, onto a single pixel that
// the ordinary picture then covers. Only a real drawing makes the graphics card finish its preparations.
const peephole=new T.PerspectiveCamera(),drawn=new WeakSet();peephole.layers.set(7)
function* stage(to){
 const parts=runs.parts(to);let done=false
 // The room has lamps of its own, so whoever walks in needs shaders for them as well.
 const panels=to===4?[0,4].map(a=>door.views[a].plane):[];parts.push(...panels)
 const all=to===4?[...parts,pose.root(),pose.rigged()?.pack?.prop,contact].filter(Boolean):parts
 r.compileAsync({traverse:f=>all.forEach(p=>p.traverse(f)),traverseVisible:f=>to===4&&parts.forEach(p=>p.traverse(f))},cam,scene).catch(()=>{}).then(()=>done=true)
 yield;if(to&&to!==4)field.warm(runs.areas[to].id);yield
 const seen=new Set(),things=[];for(const p of all)p.traverse(o=>{if(o.isMesh)things.push(o)})
 // Sizes for culling, and pictures one by one: both would otherwise all fall on the first step inside.
 let spent=performance.now();const tired=()=>performance.now()-spent>4
 for(const o of things){if(o.isInstancedMesh||o.isSkinnedMesh){if(!o.boundingSphere)o.computeBoundingSphere()}else if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();if(tired()){yield;spent=performance.now()}}
 for(const o of things)for(const m of [].concat(o.material))for(const k of ['map','normalMap','roughnessMap'])if(m[k]&&!seen.has(m[k])){seen.add(m[k]);if(m[k].image){r.initTexture(m[k]);if(tired()){yield;spent=performance.now()}}}
 for(let i=0;i<300&&!done;i++)yield
 const lamps=[];scene.traverseVisible(o=>{if(o.isLight)lamps.push(o)});for(const p of parts)p.traverse(o=>{if(o.isLight)lamps.push(o)})
 for(let i=0,shade=to===4;i<things.length||shade;){
  // Last of all the room's shadows, which the real ones replace again in this same frame.
  const now=[];let size=0,fresh=0;const last=i>=things.length;if(last){shade=false;now.push(...things.filter(o=>o.castShadow))}else while(i<things.length&&(size<60000&&fresh<2||!now.length)){const o=things[i++];now.push(o);size+=o.geometry.attributes.position.count;for(const m of [].concat(o.material))if(!drawn.has(m)){drawn.add(m);fresh++}}
  const lift=[];for(const o of [...now,...lamps]){for(let p=o.parent;p&&p!==scene;p=p.parent)if(!p.visible){lift.push(p);p.visible=true}lift.push([o,o.frustumCulled,o.visible]);o.frustumCulled=false;if(!o.isLight)o.visible=true;o.layers.enable(7)}
  const shadow=r.shadowMap.needsUpdate,auto=r.shadowMap.autoUpdate;r.shadowMap.needsUpdate=r.shadowMap.autoUpdate=false;r.setViewport(0,0,2,2);r.render(scene,peephole)
  if(last){r.shadowMap.needsUpdate=true;r.render(scene,peephole)} // shadows go by the lamps of the picture before
  r.setViewport(0,0,innerWidth,innerHeight);r.shadowMap.needsUpdate=shadow||last;r.shadowMap.autoUpdate=auto
  for(const o of [...now,...lamps])o.layers.disable(7);for(const p of lift.reverse())if(Array.isArray(p))[,p[0].frustumCulled,p[0].visible]=p;else p.visible=false
  yield
 }
}
// Indoors the sun is a narrow beam through the windows and the lamps and fire do the rest.
let inside=false;function relight(on=inside){
 // Outside, the hour and the weather decide; in the chalet it is the fire, the lamps and whatever comes through the windows.
 const n=when.now,l=when.sun,g=GLOBAL.uLit.value;if(on){film.exposure=1.12+.25*n.night;film.warm=.25;sun.color.setRGB(...l.color);sun.intensity=5*l.power/5.6;ambient.color.setRGB(.456,.631,1);ambient.groundColor.setRGB(.456,.521,.645);ambient.intensity=1.05-.62*n.night;scene.environmentIntensity=.30+.25*n.night}
 else{film.exposure=n.exposure;film.warm=0;sun.color.setRGB(...l.color);sun.intensity=l.power;ambient.color.setRGB(...n.up);ambient.groundColor.setRGB(...n.down);ambient.intensity=when.fill;scene.environmentIntensity=n.bounce}
 film.sunny=(1-n.night)*(1-n.cloud);film.night=n.night;const k=v=>Math.pow(v,.62);for(const m of dusted)m.color.setRGB(k(g.x),k(g.y),k(g.z));for(const m of panes)m.color.copy(m.userData.day??=m.color.clone()).multiply(tintOf.setRGB(g.x,g.y,g.z));GLOBAL.uDen.value.z=0;GLOBAL.uLampB.value.set(-10,1.75,-11,on?0:5.5*n.night+1.6*n.sunset)
}
const dusted=[],panes=[],tintOf=new T.Color()
function daylight(on){const c=sun.shadow.camera,k=on?7:50;Object.assign(c,{left:-k,right:k,top:k,bottom:-k});c.updateProjectionMatrix();sun.shadow.normalBias=on?.012:.035;sky.visible=fall.visible=field.patch.visible=!on;relight(on);r.shadowMap.autoUpdate=on;r.shadowMap.needsUpdate=true;contact.material.opacity=.64;if(on){sun.position.set(2200-7,9.5,14);sun.target.position.set(2200,.4,1);sun.target.updateMatrixWorld()}}
function lighting(){const on=indoors();if(on===inside)return;inside=on;daylight(on);if(on){const p=pose.state.model==='rigged'&&pose.rigged().pack,room=den();if(p){p.wear(false);p.prop.position.set(...room.peg);p.prop.rotation.set(0,PI,0)}room.reset()}else{const p=pose.state.model==='rigged'&&pose.rigged().pack;p?.wear(true)}}
// A look through the doorway: the other area, lit its own way, without the child in it. It is drawn on the
// screen just before the ordinary picture and copied, so it needs no shaders beyond those in use.
function glimpse(to,view){
 const eyes=view.cam
 const from=runs.current,at=sun.position.clone(),aim=sun.target.position.clone(),fog=scene.fog.density,prop=pose.rigged()?.pack?.prop
 // Nobody and nothing from this side belongs in the picture: not the child, the animals or the falling snow.
 const extra=[...new Set([contact,tube,fall,pose.root(),prop,...scene.children.filter(o=>o.userData.explorer||o.isPoints)])].filter(Boolean).map(o=>[o,o.visible])
 runs.peek(to);daylight(to===4);if(to!==4){sun.position.copy(SUN);sun.target.position.set(0,0,0);sun.target.updateMatrixWorld()}scene.fog.density=runs.areas[to].fog;for(const [o] of extra)o.visible=false;const sitter=to===4&&dog.portrait();const skyAt=sky.position.clone();sky.position.copy(eyes.position)
 const pool=reflection.visible;reflection.visible=to===0&&(!LITE||pond(-10,-12.4)<2.4);sightline.value.set(0,0,-.01)
 r.shadowMap.needsUpdate=true;view.frame(r);r.render(scene,eyes);r.copyFramebufferToTexture(view.picture);sitter&&sitter()
 reflection.visible=pool;sky.position.copy(skyAt);runs.peek(from);daylight(from===4);sun.position.copy(at);sun.target.position.copy(aim);sun.target.updateMatrixWorld();scene.fog.density=fog;for(const [o,v] of extra)o.visible=v;r.shadowMap.needsUpdate=true
}
const SUN=sun.position.clone(),door=doorway({scene,render:glimpse,ready:to=>ready.has(to),leaves:a=>a?runs.scenery().room?.leaf:frontDoor})
function threshold(){
 const from=runs.current,to=OTHER[from],y0=sample.cover(x,z);let [dx,dz]=door.move(from);runs.enter(to);const o=DOOR[to],deep=(z+dz-o.z)*o.out;x+=dx;if(deep<-.14)dz+=(-.14-deep)*o.out;z+=dz;const dy=sample.cover(x,z)-y0,d=moved3.set(dx,dy,dz);eye+=dy;hipHeight+=dy;cam.position.add(d);cam.updateMatrixWorld();fall.userData.previous?.add(d);field.follow(x,z)
 pose.shift(d);play.reset(to);trees=runs.trees()||valleyTrees;wild.enter(to);settleBirds();dog.enter(x,z,yaw,indoors());traces.enter(to);hunt.enter(to);yard.enter(to);big.enter(to,[x,z],clear);relight();skate.stop();show3();if(to===0)choice=0;lighting();door.passed(to);show()
}
const toCabin=()=>{if(!ride&&!indoors())travel(TRAILS[0][0])}
const toForest=()=>{if(!ride&&runs.current!==3)travel(TRAILS[0][1])}
const atTop=()=>hypot(x-runs.run.start[0],z-runs.run.start[1])<3
// The tube waits just in front of where the child arrives. Getting on starts from there: the child walks round to
// the uphill side of it, and then takes off with it, so nothing jumps.
const BEHIND=.64,waiting=()=>[runs.run.start[0],runs.run.start[1]+BEHIND];let boarding=null
function board(){
 if(ride||boarding||!atTop())return;if(!runs.unlocked(runs.current))return visit(runs.current);if(play.busy||play.mode==='carry')return
 choice=runs.current;parked=null;const [u,v]=waiting();if(hypot(x-u,z-v+BEHIND)<.12&&abs(sin(yaw))<.05&&cos(yaw)<0)takeOff();else boarding={time:0,side:x<u?-1:1}
}
function approach(dt){
 const [u,v]=waiting(),b=boarding,front=z>v-.42&&abs(x-u)<.86;b.time+=dt;const tx=front||z>v-.42?u+b.side*.92:u,tz=front?z:z>v-.42?v-.60:v-BEHIND,dx=tx-x,dz=tz-z,d=hypot(dx,dz),last=!front&&z<=v-.42,facing=pose.state.model!=='rigged'||cos(pose.rigged().angle-PI)>.97
 yaw+=Math.atan2(sin(PI-yaw),cos(PI-yaw))*(1-exp(-2.6*dt))
 if(last&&d<.06&&facing||b.time>6){takeOff();return null}
 const pace=Math.min(1.5,d*5.5);return {lock:true,vx:d>.02?dx/d*pace:0,vz:d>.02?dz/d*pace:0,slow:1,face:last&&d<.45?PI:null,act:null}
}
function takeOff(){
 const [u,v]=waiting();boarding=null;play.reset(runs.current);stuck=escaped=pressing=false;buriedFor=climb=sink=0;shiftFrom[0]=x-u;shiftFrom[1]=z-v;x=u;z=v;vx=0;vz=.25;ride=true
 Object.assign(sled,{x,z,vx,vz,vy:0,y:height(x,z),last:height(x,z),air:false,time:0,hit:0,done:false});tilt.set(0,1,0);body.board()
}
const shiftFrom=[0,0]
// Go to the top of a hill, if it has been opened.
function visit(i){if(ride||i===5&&!runs.unlocked(5))return;if(!runs.unlocked(i)){const left=NEEDED-runs.rides()[i-1];toast(left>0&&runs.unlocked(i-1)?`${RUNS[i].name} opens after ${left} more ride${left===1?'':'s'} down ${RUNS[i-1].name}`:`Open ${RUNS[i-1].name} first`);return}choice=i;reset(true);show()}
btn.onclick=()=>{if(ride)return;if(atTop())board();else visit(choice);btn.blur()}
onkeydown=e=>{if(album.open){if(e.code==='Escape'||e.code==='KeyV')album.show(false);return}if(e.code==='KeyV'&&!ride&&!e.repeat){keys={};album.show(true);return}if(e.code==='KeyP'&&!e.repeat)looking=!looking;if(e.code==='KeyT'&&!e.repeat)takeSelfie();if(e.code==='Escape'){selfie.stop();training(false)}if(tricks&&/^Digit[1-8]$/.test(e.code)&&!e.repeat){trickList[e.code[5]-1].click();return}if(selfie.on&&!e.repeat){if(e.code==='KeyQ'){selfie.next();return}if(e.code==='KeyF')selfie.stop()}if(e.code==='KeyM'&&!e.repeat)mute();if(e.code==='KeyH'&&!e.repeat)whistle();if(e.code==='KeyN'&&!e.repeat)later();if(e.code==='KeyB'&&!e.repeat)change();if(e.code==='Digit4'&&!e.repeat)toForest();if(e.code==='Digit5'&&!e.repeat)toCabin();if(e.code==='Digit6'&&!e.repeat)visit(5);keys[e.code]=true;if(e.code==='KeyR')reset();const n=/^(Digit|Numpad)([123])$/.exec(e.code);if(n&&!e.repeat)visit(n[2]-1);if(!e.repeat){if(e.code==='KeyG')snowy('angel');if(e.code==='KeyQ')snowy('ballKey');if(e.code==='KeyC')snowy('rollKey')}if((e.code==='Space'||e.code==='KeyE')&&!e.repeat)primary()}
// One button does whatever makes sense here: ride, build or decorate.
const TRICK={angel:'spin',ballKey:'jump',rollKey:'glide'},onIce=()=>!ride&&!indoors()&&pond(x,z)<.985&&play.mode==='none'&&!play.busy
const snowy=k=>{if(indoors()||yard.busy)return;if(onIce())skate.start(TRICK[k]);else play[k]()}
function takeSelfie(){
 if(selfie.on)return selfie.stop();if(ride||stuck||boarding||between)return;if(pose.state.model!=='rigged')return
 if(play.busy||['hold','roll','carry'].includes(play.mode)||indoors()&&(den().state.seat||den().state.doing||den().state.holding))return toast(indoors()?'Finish this first, then smile!':'Hands full! Put the snow down first')
 looking=false;keys={};selfie.start()
}
function primary(){if(ride||stuck)return;if(selfie.on)return selfie.ready&&snapshot();if(peek>.5)return snapshot();if(petting())return whistle();if(!indoors()&&!play.busy&&play.mode==='none'&&big.start(x,z))return;if(!indoors()&&!play.busy&&['none','hold'].includes(play.mode)&&yard.use(x,z))return;if(indoors())return den().use(x,z,toast);if(!play.context())board()}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};drag={};thumb(null)}
// index.html decides whether this is a touch device and which bundle to load.
const touch=document.documentElement.classList.contains('touch'),stickUI=document.querySelector('#stick'),knob=stickUI.firstElementChild,REACH=52
if(touch){oncontextmenu=e=>e.preventDefault();document.addEventListener('gesturestart',e=>e.preventDefault());const b=document.querySelector('#menu');b.onclick=()=>{const on=document.documentElement.classList.toggle('open');b.setAttribute('aria-expanded',on)}}
function thumb(p){stickUI.hidden=!p;if(!p)return;stickUI.style.transform=`translate(${p.x}px,${p.y}px)`;const l=Math.max(1,Math.hypot(p.dx,p.dy));knob.style.transform=`translate(${p.dx/l*REACH}px,${-p.dy/l*REACH}px)`;stickUI.dataset.run=!!p.run}
let canvas=r.domElement
canvas.onpointerdown=e=>{moved=false;canvas.setPointerCapture(e.pointerId);const move=e.pointerType==='touch'&&!selfie.on&&(ride||e.clientX<innerWidth/2)&&!Object.values(drag).some(p=>p.move);drag[e.pointerId]={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,at:performance.now(),move,dx:0,dy:0};if(move)thumb(drag[e.pointerId]);if(touch)document.documentElement.classList.remove('open')}
canvas.onpointermove=e=>{let p=drag[e.pointerId];if(!p)return
 if(tricks&&!p.move&&hypot(e.clientX-p.x0,e.clientY-p.y0)>12)lesson=null
if(p.move){const ux=(e.clientX-p.x)/REACH,uy=(p.y-e.clientY)/REACH,l=Math.hypot(ux,uy),k=l<.12?0:1/Math.max(1,l);p.dx=ux*k;p.dy=uy*k;p.run=l>1.45;thumb(p)}
else if(!ride){if(hypot(e.clientX-p.x,e.clientY-p.y)>2)moved=true;const slow=1-.62*peek;yaw-=(e.clientX-p.x)*.005*slow;pitch=clamp(pitch-(e.clientY-p.y)*.005*slow,-1.05,.28);p.x=e.clientX;p.y=e.clientY}}
canvas.onclick=e=>{if(peek>.8&&!touch&&!moved)snapshot()}
let moved=false;const snapshot=()=>{const f=selfie.on&&pose.rigged()?.rig?.face;if(f){f.hold=0;setTimeout(()=>f.hold=undefined,450)}sound.shutter();return album.take()}
// A tap on Scout swaps the snow-play buttons for things he can do; a tap anywhere else, or walking off, swaps them back.
let tricks=false,lesson=null,taught=0;const tapAt=new T.Vector3()
function touched(e){
 if(!dog.data.present||dog.data.hold||ride||stuck||between||selfie.on||peek>.3||closet.open)return false
 tapAt.set(dog.data.x,dog.wrap.position.y+.30,dog.data.z);const d=tapAt.distanceTo(cam.position);if(d>9)return false;tapAt.project(cam);if(tapAt.z>1)return false
 const reach=Math.max(touch?46:30,.40/(d*Math.tan(cam.fov*PI/360))*innerHeight/2);return hypot((tapAt.x*.5+.5)*innerWidth-e.clientX,(.5-tapAt.y*.5)*innerHeight-e.clientY)<reach}
function training(on){if(tricks===on)return;tricks=on;dog.train(on);document.body.classList.toggle('tricks',on);lesson=null;if(on){const a=Math.atan2(dog.data.x-x,dog.data.z-z),turn=q=>Math.abs(Math.atan2(sin(q-yaw),cos(q-yaw)));lesson={yaw:[a+PI/2,a-PI/2].sort((p,q)=>turn(p)-turn(q))[0]};keys={};toast('What should Scout do?',2.5)}}
canvas.addEventListener('pointerup',e=>{const p=drag[e.pointerId];if(!p||performance.now()-p.at>450||hypot(e.clientX-p.x0,e.clientY-p.y0)>12)return;if(touched(e))training(true);else if(tricks)training(false)},true)
canvas.onpointerup=canvas.onpointercancel=e=>{if(drag[e.pointerId]?.move)thumb(null);delete drag[e.pointerId]}
canvas.addEventListener('webglcontextrestored',()=>location.reload())
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
const reflection=new Reflector(new T.CircleGeometry(1,96),{textureWidth:LITE?256:512,textureHeight:LITE?256:512,multisample:0,color:0xaaccee})
reflection.rotation.x=-PI/2
reflection.scale.set(9,10,1)
reflection.position.set(-9,-.053,0)
reflection.material.transparent=true
pondMirror(reflection.material)
scene.add(reflection)
// On a phone the pond's mirror and the moving shadow are redrawn in turns, each every second frame.
let turn=0;const mirrored=reflection.onBeforeRender;reflection.onBeforeRender=function(...a){if(LITE&&turn%2&&turn>2)return;const p=door.views[0].plane,v=p.visible;p.visible=false;mirrored.apply(this,a);p.visible=v}
r.shadowMap.autoUpdate=false
r.shadowMap.needsUpdate=true
tube.children.forEach(part=>part.castShadow=false)
let previous=[]
onwheel=e=>{if(peek>.5||selfie.on)close=clamp(close*Math.exp(e.deltaY*.0011),.45,1.5)}
let close=1
const album=photos({canvas,shoot:{},touch,toast:t=>toast(t),selfie:{pose:()=>selfie.next(),done:()=>selfie.stop()},finds:()=>hunt.list(),place:()=>runs.current?runs.run.name:'Frostpine Valley'})
function controller(dt){
 const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard')
 const press=i=>!!pad?.buttons[i]?.pressed
 const axis=i=>{const n=pad?.axes[i]||0;return Math.sign(n)*Math.max(0,(abs(n)-.16)/.84)}
 if(press(3)&&!previous[3]&&!ride){if(atTop()){let i=runs.current;do i=(i+1)%RUNS.length;while(!runs.unlocked(i));visit(i)}else visit(choice)}
 if(press(1)&&!previous[1])reset()
 if(press(0)&&!previous[0])primary()
 if(press(4)&&!previous[4])snowy('angel')
 if(press(5)&&!previous[5])snowy('ballKey')
 if(press(13)&&!previous[13])snowy('rollKey')
 if(press(12)&&!previous[12])takeSelfie()
 if(press(15)&&!previous[15]&&selfie.on)selfie.next()
 previous=pad?pad.buttons.map(b=>b.pressed):[]
 if(!ride){yaw-=axis(2)*dt*2.6;pitch=clamp(pitch-axis(3)*dt*1.9,-1.05,.28)}
 return {look:press(6),climb:press(0),active:!!pad,x:axis(0),y:-axis(1),run:press(7)||press(10)}
}
let elapsed=0,frames=0,stable=0
function tune(dt){
 elapsed+=dt;frames++
 if(elapsed<2)return
 const fps=frames/elapsed
 stable=fps>57?stable+1:0
 let next=scale
 if(fps<49){if(scale<=.86&&film.level>0&&!ride)film.level--;else next=Math.max(.65,scale*.87)}
 else if(stable>=3){next=Math.min(ceiling(),scale+.08);stable=0}
 if(next!==scale){scale=next;onresize()}
 frames=elapsed=0
}
// Hill menu: shows progress towards the next run.
const menu=document.querySelector('#runs'),note=document.querySelector('#toast');let noteTimer=0
const places=[];RUNS.forEach((run,i)=>{const b=places[i]=document.createElement('button');b.onclick=()=>{visit(i);b.blur();document.documentElement.classList.remove('open')};menu.append(b)})
function show(){RUNS.forEach((run,i)=>{const b=places[i],open=runs.unlocked(i);b.hidden=i===5&&!open;const n=runs.rides()[i];b.innerHTML=`<i>${open?i+1:'🔒'}</i>${run.name}<em>${!open?`${Math.min(NEEDED,runs.rides()[i-1])}/${NEEDED}`:i<2&&n<NEEDED?`${n}/${NEEDED}`:n?`${n} ★`:'new'}</em>`;b.dataset.open=open;b.setAttribute('aria-label',run.name+(open?', open':', locked'));b.setAttribute('aria-pressed',String(open&&choice===i))})}
{const b=document.createElement('button');b.innerHTML='<i>4</i>Forest trail<em>walk</em>';b.dataset.open=true;b.onclick=()=>{toForest();b.blur();document.documentElement.classList.remove('open')};menu.append(b)}
{const b=document.createElement('button');b.innerHTML='<i>5</i>Cosy cabin<em>warm</em>';b.dataset.open=true;b.onclick=()=>{toCabin();b.blur();document.documentElement.classList.remove('open')};menu.append(b)}
menu.append(places[5])
// Sound, time of day and weather share one small row.
const dials=document.createElement('div');dials.id='dials';menu.insertBefore(dials,places[5])
const dial=['H','M','N','B'].map((k,i)=>{const b=document.createElement('button');b.onclick=()=>{[whistle,mute,later,change][i]();b.blur()};dials.append(b);return b})
const show3=()=>{const [a,b,c,d]=when.label;[['🐕',indoors()&&!dog.me.home?'Scout, stay here':'Call Scout','H'],[sound.on?'🔊':'🔇','Sound '+(sound.on?'on':'off'),'M'],[a,'Time of day: '+b,'N'],[c,'Weather: '+d,'B']].forEach(([icon,name,key],i)=>{dial[i].textContent=icon;dial[i].title=name+(touch?'':' ('+key+')');dial[i].setAttribute('aria-label',name)})}
function whistle(){
 if(ride||between)return;if(dog.me.home&&!indoors()){sound.whistle();return toast('Scout is by the fire in the cabin. Go in and call him!')}
 if(indoors()&&!dog.me.home){dog.stay();show3();return toast('Scout sits down by the fire')}
 const first=dog.me.home;sound.whistle();dog.call();show3();if(first)toast('🐕 Scout is coming with you!')
}
// Close enough to the dog on his rug to call him with the button that does everything.
const petting=()=>indoors()&&dog.me.home&&hypot(dog.data.x-x,dog.data.z-z)<1.3&&!den().state.holding&&!den().state.seat&&!den().state.doing
function mute(){sound.toggle();show3()}
function later(){when.nextTime();show3();toast(when.label[0]+' '+({day:'Good morning!',sunset:'The sun is going down',night:'Night falls. Look up!'})[when.time])}
function change(){when.nextWeather();show3();toast(when.label[2]+' '+when.label[3])}
show3()
// Install: a real prompt where the browser offers one, otherwise a short explanation.
{const alone=matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone,apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;let ask=null
 const b=document.createElement('button');b.id='install';b.innerHTML='<i>＋</i>Install game';b.hidden=alone||!apple;menu.insertBefore(b,dials.nextSibling)
 b.onclick=async()=>{b.blur();if(ask){ask.prompt();const {outcome}=await ask.userChoice;ask=null;b.hidden=outcome==='accepted'}else toast('Tap the Share button in Safari, then “Add to Home Screen”',7)}
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;b.hidden=false});addEventListener('appinstalled',()=>{b.hidden=true;toast('Frostpine Valley is installed. It works offline too!',5)})}
function toast(text,hold=4.2){note.textContent=text;note.className='on';clearTimeout(noteTimer);noteTimer=setTimeout(()=>note.className='',hold*1000)}
const contact=mesh(new T.PlaneGeometry(1.15,.86).rotateX(-PI/2),new T.MeshBasicMaterial({map:flake,color:0x15273a,transparent:true,opacity:.64,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
contact.castShadow=false
const aim=[0,0];let shift=null,shiftX=0,shiftZ=0;let peek=0,zoom=1,jolt=0,lean=0,spin=0,eye=0,sway=0,hipHeight=0,running=false,lastClimb=0
scene.traverse(o=>{if(o.isPoints&&o.material.isPointsMaterial)dusted.push(o.material);if(o.material?.name==='pane'&&!panes.includes(o.material))panes.push(o.material)});relight(false)
reset()
let last=performance.now()
const up=new T.Vector3(0,1,0)
let rush=0,looking=false,inView=true,followed=null,framed=null,zoomed=24
// Behind a trunk or over a rise there is nothing to photograph.
function hidden(b,d){const c=cam.position,ux=(b.x-c.x)/d,uz=(b.z-c.z)/d;for(let s=2;s<d-.8;s+=1.5)if(height(c.x+ux*s,c.z+uz*s)>c.y+(b.y+b.size*.2-c.y)*s/d)return true;for(const [u,v,h] of trees){const s=(u-c.x)*ux+(v-c.z)*uz;if(s>.6&&s<d-.4&&h>3&&abs((u-c.x)*uz-(v-c.z)*ux)<.10+.012*h)return true}return false}
function bodyInView(v){if(v===inView)return;inView=v;pose.root().traverse(o=>v?o.layers.enable(0):o.layers.disable(0))}
// Everything placed so far belongs to the valley and is hidden while on another mountain.
const valleyGroup=new T.Group();for(const o of [...scene.children])if(o!==sky&&o!==fall&&o!==tube&&o!==contact&&o!==field.patch&&!o.isLight&&o!==pose.root()&&!o.userData.explorer)valleyGroup.add(o)
scene.add(valleyGroup,sun.target)
function firs(group,sites,height){
 firArt.forEach(([map,m],v)=>{const mine=sites.filter((_,i)=>i%4===v),b=new T.InstancedMesh(new T.PlaneGeometry(),m,mine.length*2),o=new T.Object3D();b.castShadow=true;b.frustumCulled=false
 b.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.45,side:T.DoubleSide})
 let n=0;mine.forEach(([x,z,h])=>{for(const a of [0,PI/2]){o.position.set(x,height(x,z)+h*.48-.3,z);o.rotation.y=a+x;o.scale.set(h*.56,h,1);o.updateMatrix();b.setMatrixAt(n++,o.matrix)}});group.add(b)})
}
// Forest climbing the lower slopes of the mountains, which also gives them their size.
{let s=4177;const q=()=>(s=s*16807%2147483647)/2147483647,sites=[];for(let i=0;sites.length<(LITE?200:1100)&&i<40000;i++){const a=q()*6.2832,d=60+q()*62,u=cos(a)*d,v=sin(a)*d,y=peakLand(u,v);if(y<-1||y>27+8*q()||reach(0,u,v)<40)continue;if(hypot(peakLand(u+1.5,v)-y,peakLand(u,v+1.5)-y)>2.1||noise(u*.07,v*.07)<.30+y*.010)continue;sites.push([u,v,6+q()*7])}firs(valleyGroup,sites,peakLand)}
runs=createRuns({crags,scene,snow,field,sun,valleyHeight,valleyGroup,firs,noise,mesh,mat,texture,surface,flake})
trees.push(...runs.lanes.trees(0));runs.enter(0)
const valleyTrees=trees,spray=powderSpray(scene,flake,(a,b)=>sample.cover(a,b)-.05),body=moves({spray,cover:(a,b)=>sample.cover(a,b)}),air=weather(scene,valleyGroup,{height:valleyHeight}),sled={x:0,z:0,y:0,vx:0,vz:0,vy:0,last:0,air:false,time:0,hit:0},tilt=new T.Vector3(0,1,0)
let choice=0
// The tube takes up room, but never holds on to somebody who is walking away from it.
const onTube=(u,v)=>{if(!tube.visible||ride)return false;const p=tube.position,d=hypot(u-p.x,v-p.z);return d<.60&&d<hypot(x-p.x,z-p.z)}
let shake=0,seated=0
const TUBE=.76              // child sized: about 1.1 m across
// Open, gentle ground only: no pond, drifts, chalet, trees or hillside.
const meadow=(u,v)=>pond(u,v)>1.12&&deep(u,v)>1.1&&!(abs(u+10)<5&&abs(v+15)<3.8)&&u>-24&&u<24&&v>-26&&v<24&&!(u>1.5&&v<-3)&&!valleyTrees.some(([X,Z])=>hypot(X-u,Z-v)<.75)&&!play?.blocked(u,v)
// Room for something of radius q to stand: no ice, buildings, trunks or tubing lanes.
const buckets=new WeakMap();function trunks(u,v,q){const list=trees;let g=buckets.get(list);if(!g){g=new Map();for(const t of list){const k=Math.floor(t[0]/4)+','+Math.floor(t[1]/4);g.get(k)?.push(t)||g.set(k,[t])}buckets.set(list,g)}const a=Math.floor(u/4),b=Math.floor(v/4);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(const t of g.get(i+','+j)||[])if(hypot(t[0]-u,t[1]-v)<q+.22)return true;return false}
// Everything a large body must go round.
const bulk=(u,v,q)=>{
 if(trunks(u,v,q-.12)||yard.blocked(u,v,q)||yard.post(u,v,q)||pond(u,v)<1+q*.1&&!runs.current)return true
 for(const m of play.men)if(m.area===runs.current&&hypot(m.x-u,m.z-v)<m.balls[0].r+q)return true;for(const b of play.loose)if(b.area===runs.current&&hypot(b.x-u,b.z-v)<b.r+q)return true
 if(tube.visible&&hypot(tube.position.x-u,tube.position.z-v)<.58+q)return true
 if(!runs.current&&abs(u+10)<4.15+q&&abs(v+15)<2.75+q)return true
 const [a,b,c,d]=runs.bounds();return u<a+q||u>b-q||v<c+q||v>d-q}
// Where the yeti may turn up: places people walk past.
const sight=(u,v,q)=>room(u,v,q)&&(runs.current===0?hypot(u,v)<25:runs.current!==3||offTrail(u,v)<9);const clear=(u,v,q)=>sight(u,v,q)&&!bulk(u,v,q);let big=null;const room=(u,v,q)=>{if(big&&(big.blocked(u,v,q)||big.body(u,v,q*.5)))return false;
 if(trunks(u,v,q)||play?.blocked(u,v))return false;const i=runs.current
 if(i===0)return pond(u,v)>1+.1*q+.06&&deep(u,v)>1.04&&!(abs(u+10)<4.4+q&&abs(v+15)<3.2+q)&&hypot(u,v)<44&&reach(0,u,v)>24&&!(u>1&&u<27&&v<-3)
 return runs.roam(u,v,q)}
const frustum=new T.Frustum(),ball=new T.Sphere(),viewMatrix=new T.Matrix4();let viewKey=-1
const seen=(u,h,v,q)=>{ball.center.set(u,h,v);ball.radius=q;return frustum.intersectsSphere(ball)};seen.range=(u,h,v)=>hypot(u-cam.position.x,h-cam.position.y,v-cam.position.z)*Math.tan(cam.fov*PI/360)/Math.tan(PI/5)
cam.layers.enable(SHADOW)
wild=fauna(scene,{field,spray,sun:sun.position.clone(),shade:flake,ground:(u,v)=>sample.cover(u,v)-.02,open:room,hop:(u,v)=>runs.current?room(u,v,.3):meadow(u,v),trees:()=>trees,seen,rabbitMark(u,v,a){const s=sin(a),c=cos(a),dot=(f,q,ra,l)=>{const px=u+s*f+c*q,pz=v+c*f-s*q;field.press(px,pz,px+s*l,pz+c*l,ra,ra*.9,.022,{edge:.02,rim:.018,pile:.4,cap:.012})};dot(.10,.052,.021,.075);dot(.10,-.052,.021,.075);dot(-.10,.016,.017,.02);dot(-.17,-.014,.017,.02)}});const bunny=wild.bunny
wild.settle({0:n=>({...(n%3===0?{elk:[8.5,-.5,8,2.6]}:{buck:[8.5,-.5,9,2.6],doe:[10.5,1,6,1.2]}),fox:n%2?[-15,14,14]:[17,12,12],red:[20,8,8],bunny:[-1,8.5],friend:[3.5,15.5]}),
 1:n=>({elk:[442,-52,12],...(n%2?{fox:[405,-60,12]}:{red:[438,-66,8]}),hare:[428,-62]}),
 2:n=>({moose:[1020,-240,12],...(n%2?{buck:[978,-246,11],doe:[976,-243,6]}:{fox:[980,-250,12]}),hare:[1010,-252]}),
 // The glade nearly always has somebody in it; the rest are spread along both branches.
 5:n=>({moose:[2788,-652,10],...(n%2?{elk:[2822,-640,12]}:{fox:[2824,-655,10]}),hare:[2809,-661]}),
 3:n=>{const g=[1700+3,6,8,1],w=[1700-24,-34,10],e=[1700+27,-36,10],s=[1700-7,42,10],turn=[[g,w,e],[e,g,w],[w,e,g]][n%3];return {buck:turn[0],doe:[turn[0][0]+3,turn[0][1]+2,6],elk:turn[1],moose:runs.unlocked(5)?turn[2]:[1711,11,5,1.2,{path:GUIDE,start:()=>toast('The moose looks back at you. Does it want you to follow?',6)}],fox:n%2?s:[1700+30,-62,12],red:n%2?[1700-28,-60,9]:[1700+5,62,9],friend:n%2?[1700+6,68]:[1700-4,70],hare:n%2?[1700+22,-12]:[1700-18,-14],bunny:[1700+5,30]}}})
wild.enter(0)
// The dog goes nearly everywhere the child does: through deep snow, over the pond, into the cabin, but not through walls or trunks.
const dog=puppy(scene,{bed:[2200.66,-.62,.05],field,spray,sun:sun.position.clone(),seen,trees:()=>trees,depth:(u,v)=>deep(u,v),mark(K,u,v,a,size){if(indoors()||pond(u,v)<1.02||porch(u,v))return;const s=sin(a),c=cos(a);field.press(u-s*.012,v-c*.012,u+s*.02,v+c*.02,.030,.026,.030,{edge:.016,rim:.022,pile:.4,cap:.02})},
 ground:(u,v)=>pond(u,v)<1?-.055:sample.cover(u,v)-(indoors()||porch(u,v)?0:.015),say(kind,b){const dx=b.x-cam.position.x,dz=b.z-cam.position.z,d=hypot(dx,dz)||1;kind==='crunch'?sound.crunch(d):sound.call(kind,d,(dx*cos(yaw)-dz*sin(yaw))/d)},
 open(u,v,q){if(indoors())return abs(u-2200)<4.1&&abs(v)<2.8&&!den().solid(u,v);const [a,b,c,d]=runs.bounds();return !trunks(u,v,q)&&!play?.blocked(u,v)&&!yard.blocked(u,v,q*.6)&&!big?.blocked(u,v,q)&&!big?.body(u,v,-.08)&&!(abs(u+10)<4.4+q&&abs(v+15)<3.0+q)&&(within(runs.current,u,v)||u>a&&u<b&&v>c&&v<d)&&!(tube.visible&&!ride&&hypot(u-tube.position.x,v-tube.position.z)<.7)}})
const cabinShelf=[2199.36,1.62,-2.30]
var hunt=finds(scene,{tracks:traces,trees:()=>trees,height,room,field,toast,sound,cabinSpot:cabinShelf,changed:()=>closet.refresh(),start:a=>a===0?[0,15]:a===3?[1700,84]:RUNS[a]?RUNS[a].start:[0,0]})
hunt.enter(0)
// Clothes: a third button beside Girl and Boy.
const closet=wardrobe({count:()=>hunt.count,who:()=>document.querySelector('#picker [data-id=boy]').getAttribute('aria-pressed')==='true'?'boy':'girl',changed:()=>{pose.dress();dog.collar(closet.collar)}})
{const b=document.createElement('button');b.textContent='👕';b.title='Clothes';b.setAttribute('aria-label','Clothes');b.onclick=()=>{b.blur();if(!ride&&!stuck&&!boarding&&!selfie.on){keys={};closet.show(!closet.open);if(closet.open)document.documentElement.classList.remove('open')}};document.querySelector('#picker').append(b)
 for(const q of document.querySelectorAll('#picker [data-id]'))q.addEventListener('click',()=>closet.refresh())}
pose.wear(closet.outfit);dog.ready.then(()=>dog.collar(closet.collar))
big=yeti(scene,{height:(u,v)=>sample.cover(u,v),noise,field,spray,tracks:traces,sun:sun.position.clone(),seen,toast,sound});big.enter(0,[x,z],clear)
const lap={position:tube.position,quaternion:tube.quaternion,lift:.11,ahead:-.30}
function walkies(dt,t){
 if(tricks&&(ride||stuck||selfie.on||peek>.3||closet.open||between||hypot(vx,vz)>.45||hypot(dog.data.x-x,dog.data.z-z)>6))training(false)
 big.update(dt,t,{x,z,yaw,angle:pose.state.model==='rigged'?pose.rigged().angle:0,selfie:selfie.on,pose:selfie.pose,beside:innerHeight>innerWidth?.36:.62,camera:peek>.4,cx:cam.position.x,cy:cam.position.y,cz:cam.position.z,top:mouth.y+.24,room:clear,bulk,dog:dog.data.present&&!dog.data.hold?dog.data:null,
  sight:(u,v)=>!RUNS[runs.current]||!runs.current||abs(u-runs.run.cx(v))>runs.run.half+.6,firm:(u,v)=>pond(u,v)<1.02||porch(u,v)})
 traces.update(dt,when.now.fill);traces.show(!indoors())
 hunt.update(dt,t,x,z,eye-1.19,ride||between);if(closet.open&&(ride||selfie.on||hypot(vx,vz)>.9))closet.show(false)
 const g=pose.state.model==='rigged'&&pose.rigged();dog.update(dt,t,{x,z,v:hypot(vx,vz),yaw,angle:g?.angle||0,inside:indoors(),still:!!(play.act||doing.lock||doing.act||peek>.3||own?.act),ride:ride&&!(own?.act)?lap:null,selfie:selfie.on,shoulder:innerHeight>innerWidth?.42:.76,throwing:play.flying.at(-1)||null,wild:indoors()||ride?[]:wild.beasts.filter(b=>b.data.present&&b.wrap.visible&&b.data.kind!=='squirrel').map(b=>b.data)})
}
// Places a bird can sit: bough tips, posts, stumps, the chalet ridge and open snow.
const flight=birds(scene,{seen,player:()=>({x,z,y:eye-1.19,v:hypot(vx,vz)})})
function roosts(){
 const out=[],here=runs.scenery(),c=runs.current,down=(u,v)=>sample.cover(u,v)-.004;let n=0
 for(const t of trees)if(t[3]&&t[2]<16&&t[5]?.length)for(let i=0;i<4;i++){const [a,b,d]=t[5][(n+=7)%t[5].length],k=t[2]/9,s=sin(t[4]),q=cos(t[4]);if(b*k<6.5)out.push([t[0]+(a*q+d*s)*k,height(t[0],t[1])-.35+b*k,t[1]+(-a*s+d*q)*k])}
 if(c===0){for(let v=-36;v<=6;v+=3)for(const u of [10.7,17.3])out.push([u,height(u,v)+1.165,v]);for(let u=-3;u<=3;u++)out.push([-10+u*.01,6.02,-15+u*.9]);for(let i=0;i<40;i++){const u=rand()*40-20,v=rand()*40-18;if(meadow(u,v))out.push([u,down(u,v),v,down])}}
 else{out.push(...here.perches);const o=runs.run;for(const t of trees.filter(t=>t[3]).slice(0,60)){const u=t[0]+1.6,v=t[1]+.8;if(room(u,v,.3))out.push([u,down(u,v),v,down])}void o}
 return out}
const settleBirds=()=>flight.enter(runs.current===4?[]:roosts(),runs.current===4?[]:runs.scenery().seats||valleySeats,x,z)
const yard=fort(scene,{height,field,spray,noise,toast,sound,shadows:()=>r.shadowMap.needsUpdate=true}),skate=skating(scene,{spray,toast,sound,rig:()=>pose.state.model==='rigged'?pose.rigged():null})
play=snowPlay(scene,{field,spray,rigged:()=>pose.state.model==='rigged'?pose.rigged():null,height,pond,deep,trees:()=>trees,cabin:[4.05,2.65,3.1],noise,toast,shadows:()=>r.shadowMap.needsUpdate=true,startle:(u,v)=>wild.startle(u,v),sound,extra:{struck:p=>yard.struck(p),aim:v=>yard.aim(v),wall:(u,v,p)=>yard.blocked(u,v,p),quick:()=>!!yard.game}})
yard.enter(0)
settleBirds();dog.enter(x,z,yaw,indoors());hunt?.enter(runs.current);yard.enter(runs.current);traces.enter(runs.current);big?.enter(runs.current,[x,z],clear);skate.stop()
// Animals call now and then from where they are; one that notices the child sounds the alarm, and running hooves are heard.
let callIn=4;const mood=new WeakMap(),beat=new WeakMap();function voices(dt){
 const from=(u,v)=>{const dx=u-cam.position.x,dz=v-cam.position.z,d=hypot(dx,dz)||1;return [d,(dx*cos(yaw)-dz*sin(yaw))/d]}
 for(const b of [...wild.beasts,...wild.rabbits]){const d=b.data;if(!b.wrap.visible)continue;const before=mood.get(d);if(before!==d.state){mood.set(d,d.state);if(d.state==='flee'&&before&&(d.calledAt??-99)<last/1000-7){d.calledAt=last/1000;const [r,s]=from(d.x,d.z);sound.call(d.kind||'rabbit',r,s,true)}}
  if(d.kind&&d.kind!=='squirrel'&&d.kind!=='fox'&&d.speed>1.8){const n=(beat.get(d)||0)+dt*(1.6+d.speed*.35);beat.set(d,n%1);if(n>=1){const [r,s]=from(d.x,d.z);sound.hooves(r,s,d.kind==='deer'?.7:1)}}}
 if((callIn-=dt)<0){callIn=4+Math.random()*7;const near=[...wild.subjects(),...flight.subjects()].map(b=>[b.key,...from(b.x,b.z)]).filter(b=>b[1]<60&&b[0]!=='rabbit'&&b[0]!=='hare');for(let i=near.length;i--;)if(when.now.night>.5&&/cardinal|chickadee|jay|bunting|squirrel/.test(near[i][0]))near.splice(i,1);if(near.length){const [k,r,s]=near[Math.floor(Math.random()*near.length)];sound.call(k,r,s)}}
}
// Who else is in the selfie: the nearest animal, bird or snowman the camera can see behind the child.
const lamp=lantern(scene),palmAt=new T.Vector3(),spot3=new T.Vector3(),me0=()=>selfie.on&&selfie.amount>.4;function company(){
 let best=null,near=45;const men=play.men.filter(m=>m.area===runs.current&&m.balls.length>1).map(m=>({name:'a snowman',key:null,x:m.x,z:m.z,y:height(m.x,m.z)+.7}))
 for(const b of [...(indoors()?[]:[...wild.subjects(),...flight.subjects()]),...men,dog.subject(),big.subject()].filter(Boolean)){const d=hypot(b.x-cam.position.x,b.z-cam.position.z);if(d>(b.small?14:near)||d>=near||d<(b.key==='dog'||b.key==='yeti'?1.1:1.6))continue;spot3.set(b.x,b.y,b.z).project(cam);if(spot3.z<1&&abs(spot3.x)<.9&&abs(spot3.y)<.85&&!hidden(b,d)){near=d;best=b}}
 return {name:best?'Selfie with '+best.name.toLowerCase():'Selfie',key:best?.key||null,animal:best?.key?best.name:null,pose:selfie.pose}
}
addEventListener('selfie',()=>primary())
let iced=false,doing={},held=0,dressed=0;const mouth=new T.Vector3(),skipBreath=false
// The help along the bottom steps back once the child is busy playing.
let busyFor=0;function quietly(dt){busyFor=hypot(vx,vz)>.3||ride?Math.min(9,busyFor+dt):Math.max(0,busyFor-dt*.6);document.body.classList.toggle('calm',busyFor>6||peek>.4||selfie.on)}
// Round buttons for mouse and touch.
const tools=document.querySelector('#tools'),toolList=[[touch?'👼':'G','Snow angel',()=>snowy('angel')],[touch?'❄️':'Q','Snowball',()=>snowy('ballKey')],[touch?'⛄':'C','Roll snow',()=>snowy('rollKey')],[touch?'📷':'F','Look closer',()=>looking=!looking],[touch?'🤳':'T','Selfie',()=>takeSelfie()],[touch?'🖼️':'V','Photo album',()=>{keys={};album.show(true)}]].map(([k,name,run])=>{const b=document.createElement('button');b.innerHTML=`<i>${k}</i><span>${name}</span>`;b.onclick=()=>{run();b.blur()};tools.append(b);return b})
const trickList=[['🐕','Sit','sit'],['💤','Lie down','lie'],['🔄','Roll over','roll'],['🐾','Shake paw','paw'],['🌀','Spin','spin'],['🙏','Beg','beg'],['🔊','Speak','speak'],['🍪','Cookie','cookie']].map(([k,name,what],i)=>{const b=document.createElement('button');b.className='trick';b.innerHTML=`<i>${touch?k:i+1}</i><span>${name}</span>`;b.onclick=()=>{dog.ask(what);b.blur()};b.hidden=true;tools.append(b);return b})
function labels(){if(labels.tricks!==tricks){labels.tricks=tricks;for(const b of trickList)b.hidden=!tricks;for(const b of toolList)b.hidden=tricks}if(tricks){tools.hidden=false;return}const q=play.mode,set=(i,t)=>{const s=toolList[i].lastChild;if(s.textContent!==t)s.textContent=t};const ice=onIce();if(touch&&ice!==labels.ice){labels.ice=ice;(ice?['🌀','🤸','⛸️']:['👼','❄️','⛄']).forEach((k,i)=>toolList[i].firstChild.textContent=k)}set(0,ice?'Spin':'Snow angel');set(1,ice?'Jump':q==='hold'?'Throw':q==='roll'&&play.ball?.r<.13?'Pick up':'Snowball');set(2,ice?'Glide':q==='roll'?'Let go':'Roll snow');set(3,looking?'Put away':touch?'Camera':'Camera');tools.hidden=ride||stuck||selfie.on;for(let i=0;i<3;i++)toolList[i].hidden=indoors()}
const shade=silhouette(r,scene,field.uniforms,sun.position),shadeAt=new T.Vector3()
pose.state.ready.then(()=>{for(const o of [pose.root(),tube])o.traverse(m=>m.layers.enable(3))})
// Legs and hips plough a continuous trench; a sunken body presses a hole around itself.
function wade(dt,drift){
 if(ride||indoors()||pond(x,z)<1)return
 const v=hypot(vx,vz)
 if(drift&&v>.1&&!stuck){const d=T.MathUtils.smoothstep(1-deep(x,z),0,.22),ux=vx/v,uz=vz/v;for(const s of [-1,1])field.press(x-uz*.09*s-ux*.12,z+ux*.09*s-uz*.12,x-uz*.09*s,z+ux*.09*s,.10,.09,.15*d,{edge:.07,rim:.07,pile:.35,cap:.08,dirX:ux,dirZ:uz})}
 if(sink>.05){spray.burst(x,height(x,z)+.02,z,0,sin(climb*60)>.8&&climb>.05?1.3:0,0,sin(climb*60)>.8&&climb>.05?4:0,1);field.press(x,z-.03,x,z+.03,.23+.05*sin(climb*40),.23,.10+.16*climb+.05*sink,{edge:.12,rim:.10,pile:.4,cap:.11})}
}
function frame(t){
let raw=(t-last)/1000,dt=clamp(raw,0,.08);last=t;if(raw>0&&raw<.25)tune(raw)
field.follow(x,z)
const pad=controller(dt);let ice=pond(x,z)<1,drift=deep(x,z)<1,stick=Object.values(drag).find(p=>p.move),down=k=>keys[k]?1:0
let f=pad.y+down('KeyW')-down('KeyS')+down('ArrowUp')-down('ArrowDown')+(stick?.dy||0),a=pad.x+down('KeyD')-down('KeyA')+(stick?.dx||0)
const going=boarding?approach(dt):null
if(ride){
own=pose.state.model==='rigged'?body.update(dt,{x,z,y:sled.y,angle:pose.rigged().angle,ride}):null
const px=x,pz=z,event=runs.slide(sled,dt,a);({x,z,vx,vz}=sled)
const pace=hypot(vx,vz),to=Math.atan2(-vx,-vz);yaw+=Math.atan2(sin(to-yaw),cos(to-yaw))*(1-exp(-dt*(runs.current?3.6:2)));pitch=T.MathUtils.damp(pitch,-.17-Math.atan((height(x,z)-height(x+vx/pace*3,z+vz/pace*3))/3)*.85,5,dt)
if(!sled.air)field.press(px,pz,x,z,.30,.30,.045,{edge:.13,rim:.09,pile:.45,cap:.05})
if(event==='land'){sound.land(sled.hit);spray.burst(x,sled.y+.05,z,vx*.35,1.2+1.6*sled.hit,vz*.35,26+Math.round(44*sled.hit),1.6);jolt=.10*sled.hit+.02}
else if(event==='wall'&&pace>4)spray.burst(x,sled.y+.1,z,vx*.4,1.5,vz*.4,3,1.1)
else if(!sled.air&&abs(a)>.3&&pace>5)spray.burst(x+cos(yaw)*a*.5,sled.y+.03,z-sin(yaw)*a*.5,vx*.35+cos(yaw)*a*1.2,.9,vz*.35-sin(yaw)*a*1.2,2,.5)
{const fortHit=yard.crash(sled,play.wreck),hit=Math.max(play.crash(sled),fortHit);if(hit){const k=1-.34*hit;sled.vx*=k;sled.vz*=k;vx=sled.vx;vz=sled.vz;jolt=.05+.09*hit;shake=Math.max(shake,hit);if(hit>.6)toast(fortHit?'💥 Smash! Right through the fort':'💥 Smash! Right through the snowman')}}
if(sled.done){ride=false;body.leave({x,z,vx,vz});parked=[x,z,Math.atan2(-vx,-vz)];const s=2/Math.max(1,pace);vx*=s;vz*=s;pitch=-.16;const opened=runs.finish(),n=runs.rides()[runs.current];toast(runs.demo?'What a ride!':opened?`🎉 ${opened.name} is open! ${touch?'Find it in the menu':'Press '+(RUNS.indexOf(opened)+1)+' to go there'}`:n<NEEDED&&runs.current<2?`Ride ${n} of ${NEEDED} on ${runs.run.name}`:`What a ride! ${n} so far`);show()}
}else{
yaw+=(down('ArrowLeft')-down('ArrowRight'))*dt*2
running=!!(keys.ShiftLeft||keys.ShiftRight||pad.run||stick?.run);
lighting();doing=indoors()?den().update(dt,t,{x,z,a,f,rig:pose.state.model==='rigged'?pose.rigged():null},toast):play.update(dt,{x,z,y:pond(x,z)<1?-.055:height(x,z),yaw,pitch,ride,stuck,speed:hypot(vx,vz)});{const rigged=pose.state.model==='rigged',wanted=!!(a||f);own=rigged?body.update(dt,{x,z,y:hipHeight,angle:pose.rigged().angle,stuck,climb,working:climb>lastClimb,input:wanted,busy:!!doing.act||doing.lock,door:peek<.3&&door.grip(runs.current)}):null
 if(own){doing={...doing,act:own.act,...(own.lock?{lock:true,vx:0,vz:0}:{}),...(own.to?{to:own.to}:{})};if(body.off)parked=[...body.tube,parked?.[2]||0]}}
if(going)doing=going
const act2=going||indoors()?null:yard.update(dt,t,{x,z,y:height(x,z),yaw,pitch,holding:play.mode==='hold',wind:when.now.wind});if(act2)doing={...doing,...act2}
if(tricks){const h=dog.child({x,z,angle:pose.state.model==='rigged'?pose.rigged().angle:0});if(h&&!doing.act&&!doing.lock)doing={...doing,...h}}
{const h=indoors()?null:big.child();if(h)doing={...doing,...h}}
const glide=skate.update(dt,{x,z,vx,vz,on:ice&&!indoors()&&!going,input:!!(a||f)});if(glide)doing={...doing,...(doing.act?{}:glide.act?{act:glide.act}:{}),slow:Math.min(doing.slow??1,glide.slow??1),lift:glide.lift,spin:glide.turn}
if(ice&&!iced&&!indoors()){iced=true;toast(touch?'⛸️ You are skating! Tap Spin, Jump or Glide':'⛸️ You are skating! G spins, Q jumps, C glides',5)}
if(selfie.on&&(a||f||doing.act||doing.lock))selfie.stop()
{const g=pose.state.model==='rigged'&&pose.rigged(),s=selfie.update(dt,{x,y:hipHeight,z,yaw,angle:g?.angle||0,head:mouth.y||null});if(s)doing={...doing,...s}}
if(doing.lock)a=f=0;if(doing.to)[x,z]=doing.to
const pushing=a||f
// Momentum: quick to lean into a step, slower to wind up a run or stop from one.
let speed=(stuck?0:drift?1.15-.35*T.MathUtils.smoothstep(1-deep(x,z),0,.7):ice?3.6:running?GAIT.run.speed:GAIT.walk.speed)/Math.max(1,hypot(a,f)),k=1-exp(-dt*(ice?(pushing?1.1:.42):pushing?(hypot(vx,vz)>2?4.2:6):hypot(vx,vz)>2?4.5:8))
speed*=doing.slow
vx+=((a*cos(yaw)-f*sin(yaw))*speed-vx)*k;vz+=((-f*cos(yaw)-a*sin(yaw))*speed-vz)*k
if(doing.lock){const k=1-exp(-dt*14);vx+=(doing.vx-vx)*k;vz+=(doing.vz-vz)*k}
let valid=(u,v)=>doing.lock||door.passable(runs.current,u,v)||indoors()&&!den().solid(u,v)||!indoors()&&!wild.blocks(u,v,x,z)&&!play.blocked(u,v)&&(!yard.blocked(u,v,.13)||yard.blocked(x,z,.13))&&(!big.blocked(u,v,.26)||big.blocked(x,z,.26))&&(!big.near(u,v)||hypot(u-big.data.x,v-big.data.z)>hypot(x-big.data.x,z-big.data.z))&&!onTube(u,v)&&!walled(runs.current,x,z,u,v)&&!(abs(u+10)<4.3&&abs(v+15)<2.9)&&!trees.some(([X,Z])=>abs(X-u)<.42&&abs(Z-v)<.42)
const [bx0,bx1,bz0,bz1]=runs.bounds()
const lane=within(runs.current,x,z)
if(!doing.lock)x+=door.nudge(runs.current,x,z,vz,dt)
if(valid(x+vx*dt,z))x=lane?x+vx*dt:clamp(x+vx*dt,bx0,bx1)
if(valid(x,z+vz*dt))z=lane||door.passable(runs.current,x,z+vz*dt)?z+vz*dt:clamp(z+vz*dt,bz0,bz1)
if(!between&&!stuck&&door.through(runs.current,x,z,vz)&&!doing.lock)threshold()
else if(!between&&!stuck){const c=crossing(runs.current,x,z,vx,vz);if(c)cross(c)}
}
ahead(dt);door.update(runs.current,x,z,vx,vz,dt)
powder(dt,pad)
if(!ride&&!stuck&&!between&&play&&!play.act&&!doing.lock)for(const p of TRAILS[runs.current])if(p.r&&hypot(p.at[0]-x,p.at[1]-z)<p.r)travel(p)
cam.updateMatrixWorld();frustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));wild.update(dt,t,x,z,hypot(vx,vz));flight.update(dt,t)
if(!indoors())play.wreck.update(dt,ride?sled:null);spray.step(dt);jolt=T.MathUtils.damp(jolt,0,7,dt)
let top=atTop()
label.textContent=stuck?'Snow pocket':ride?runs.run.ride:top?runs.run.top:drift&&!indoors()?'Deep snow':runs.current?runs.run.name:ice?'Frozen pond':z<-4&&abs(x-14)<5?'Tubing hill':'Snow meadow'
{const text=ride?'Riding…':top&&runs.unlocked(runs.current)?'Ride tube　›':'↗　'+RUNS[choice].name;if(btn.textContent!==text)btn.textContent=text}
{const next=petting()?'call Scout':big.canHug(x,z)&&play.mode==='none'&&!play.busy?(big.data.friend?'hug the yeti':'give the yeti a hug'):!indoors()&&!play.busy&&['none','hold'].includes(play.mode)&&yard.hint(x,z)?yard.hint(x,z):indoors()?den().hint(x,z):play.hintText();hint.hidden=ride||tricks||boarding||selfie.on||play.busy||peek>.4||!next&&!(top&&runs.unlocked(runs.current));hint.textContent=(pad.active?'A / Cross':touch?'Tap':'Press E')+(next?' to '+next:' to ride')}labels()
if(stuck){
 hint.hidden=false
 hint.textContent=(pad.active?'Hold A / Cross':touch?'Hold here':'Hold Space')+' to climb out　'+Math.round(100*climb)+'%'
}
let instructions=pad.active?(ride?'Left stick　 Steer　 B / Circle　 Return':'Sticks　 Move & look　 RT / R2　 Run　 Y / Triangle　 Hill'):ride?(touch?'Drag to steer':'A / D　 Steer　　 R　 Return'):normal
if(foot.dataset.mode!==instructions)foot.dataset.mode=instructions,foot.innerHTML=instructions
bob+=dt*hypot(vx,vz)*3
sway=T.MathUtils.damp(sway,ride||ice?0:Math.min(1,hypot(vx,vz)/3),9,dt)
const target=(ride?sled.y:ice?-.055:sample.cover(x,z))+(ride?.72:1.19-.29*T.MathUtils.smoothstep(1-deep(x,z),0,.22))
eye=T.MathUtils.damp(eye,target,ride?(sled.air?14:26):14,dt)
const floor=ride?sled.y:sample.cover(x,z)
const base=floor-(ice||ride||indoors()||porch(x,z)?0:PACK)-.72*sink-.23*T.MathUtils.smoothstep(1-deep(x,z),0,.22)
const rideNormal=new T.Vector3(height(x-.4,z)-height(x+.4,z),.8,height(x,z-.4)-height(x,z+.4)).normalize()
if(ride){if(sled.air){tilt.lerp(shadeAt.set(vx,0,vz).multiplyScalar(-sled.vy*.004).add(up),1-exp(-2.5*dt))}else tilt.lerp(rideNormal,1-exp(-16*dt));tilt.normalize()}
const slope=ride?Math.atan((height(x,z-1)-height(x,z+1))/2):0
hipHeight=snap?base:T.MathUtils.damp(hipHeight,base,ride?50:22,dt)
const rigged=pose.state.model==='rigged'
pose({x,y:rigged&&ride?floor+.185-jolt:hipHeight-(ride?.17:0),z,vx,vz,ice,drift,ride,slope,dt,t,yaw,snap,sample,stamp,sink,climb,stuck,lastClimb,input:!!(a||f),normal:ride?tilt:null,heading:ride?Math.atan2(-vx,-vz):0,air:ride&&sled.air?clamp(sled.time*3-.45,0,1):0,camera:me0()?cam.position:null,act:ride?own?.act:doing.act,seatTo:own?.seat??null,lift:(own?.lift||0)+(ride?0:doing.lift||0),spin:ride?0:doing.spin||0,aloft:!ride&&!ice&&doing.lift>.02,back:own?.back||0,face:ride?null:doing.face,steer:ride?(lean=T.MathUtils.damp(lean,-a,6,dt)):(lean=0)})
lastClimb=climb
skate.settle({on:ice&&!ride&&!indoors()});skate.fade(dt,when.now.fill);skate.show(!runs.current)
if(!ride&&!indoors())play.settleBody()
wade(dt,drift)
contact.visible=pose.state.model!=='rigged'||ride
contact.position.set(x,floor+.018,z)
contact.rotation.x=Math.atan((height(x,z- .25)-height(x,z+.25))*2)
contact.rotation.z=Math.atan((height(x+.25,z)-height(x-.25,z))*2)
const wasSnap=snap;snap=false
// The camera drifts back as the ride begins and closes in again after it.
seated=wasSnap?(ride?1:0):T.MathUtils.damp(seated,ride?1:0,2.4,dt)
const pivot=eye-.24+.47*seated-sink*.32
let distance=T.MathUtils.lerp(indoors()?2.35:3.0,3.9,seated)*zoom
for(let d=.3;d<=distance;d+=.15){
 const cx=x+sin(yaw)*cos(pitch)*d,cz=z+cos(yaw)*cos(pitch)*d
 if(indoors()&&(abs(cx-2200)>4.35||abs(cz)>3.15||cz<-2.55&&abs(cx-2200)<1.15||pivot-sin(pitch)*d>2.62)||height(cx,cz)>pivot-sin(pitch)*d-.16||(abs(cx+10)<4.2&&abs(cz+15)<3.45&&!(abs(cx+10)<.9&&cz>-12.2))||trees.some(([tx,tz])=>abs(tx-cx)<.46&&abs(tz-cz)<.46)||runs.current===3&&rockAt(cx,cz,Math.max(.23,pivot-sin(pitch)*d-big.home.y0),.24)){distance=Math.max(.7,d-.16);break}
}
distance=Math.max(.7,distance);
// While choosing clothes the camera comes round to the front.
dressed=T.MathUtils.damp(dressed,closet.open?1:0,3,dt);if(closet.open&&pose.state.model==='rigged'){const to=pose.rigged().angle+PI;yaw+=Math.atan2(sin(to-yaw),cos(to-yaw))*(1-exp(-3*dt));pitch=T.MathUtils.damp(pitch,-.10,3,dt)}
peek=T.MathUtils.damp(peek,!ride&&(keys.KeyF||pad.look||looking)?1:0,6,dt)
// Looking closer moves up to the explorer's own eyes, so their head never blocks the view.
const near=Math.max(T.MathUtils.smoothstep(peek,0,.75),1-door.room(runs.current,x,z));distance=T.MathUtils.lerp(distance,-.12,near);bodyInView(distance>.62)
// For a selfie the camera comes in close, level with the face.
const me=selfie.amount,tall=innerHeight>innerWidth;if(me){distance=T.MathUtils.lerp(distance,Math.min(distance,clamp((tall?1.5:1.18)*close,.8,2.4)),me);if(selfie.arriving)pitch=T.MathUtils.damp(pitch,-.07,5,dt);else if(selfie.on)pitch=T.MathUtils.damp(pitch,clamp(pitch,-.5,.16),12,dt)}
// Scripted views (angel, decorating) ease in, then hand the camera back where it is.
const shot=!ride&&doing.view;held=T.MathUtils.damp(held,shot?1:0,shot?2.2:3,dt)
if(shot){yaw+=Math.atan2(sin(shot.yaw-yaw),cos(shot.yaw-yaw))*(1-exp(-1.9*dt));pitch=T.MathUtils.damp(pitch,shot.pitch,2.4,dt);shift=shot;const g=pose.rigged().angle;shiftX=-sin(g);shiftZ=-cos(g)}
const off=held*(shift?.forward||0);if(shift)distance=T.MathUtils.lerp(distance,Math.min(distance,shift.distance),held)
cam.position.set(x+shiftX*off+sin(yaw)*cos(pitch)*distance,pivot+.22*near-(shift?.lie||0)*held-sin(pitch)*distance,z+shiftZ*off+cos(yaw)*cos(pitch)*distance)
{const k=exp(-3.2*dt);shiftFrom[0]*=ride?k:0;shiftFrom[1]*=ride?k:0;cam.position.x+=shiftFrom[0];cam.position.z+=shiftFrom[1];shake=T.MathUtils.damp(shake,0,5,dt);if(shake>.01){cam.position.x+=sin(t*.071)*.035*shake;cam.position.y+=sin(t*.093+1)*.045*shake}}
// Side on to the child and Scout, with both of them clear of the buttons.
taught=T.MathUtils.damp(taught,tricks?1:0,3,dt);if(tricks&&lesson){yaw+=Math.atan2(sin(lesson.yaw-yaw),cos(lesson.yaw-yaw))*(1-exp(-2.6*dt));pitch=T.MathUtils.damp(pitch,-.13,3,dt)}
if(taught>.01){const wide=innerWidth>innerHeight,mx=(dog.data.x-x)*.5*taught,mz=(dog.data.z-z)*.5*taught,side=wide?.62*taught:0;cam.position.x+=mx+cos(yaw)*side;cam.position.z+=mz-sin(yaw)*side;cam.position.y-=(wide?.30:.62)*taught}
if(dressed>.01){const wide=innerWidth>innerHeight;distance=T.MathUtils.lerp(distance,Math.min(distance,wide?1.95:2.5),dressed);cam.position.set(x+sin(yaw)*cos(pitch)*distance-cos(yaw)*(wide?.30:0)*dressed,pivot-(wide?.12:.52)*dressed-sin(pitch)*distance,z+cos(yaw)*cos(pitch)*distance+sin(yaw)*(wide?.30:0)*dressed)}
if(me&&selfie.faceY)cam.position.y+=(selfie.faceY-.015-pivot)*me
cam.rotation.set(pitch,yaw,0,'YXZ')
if(peek>.002){
 let best=null,least=.34;const men=runs.current===play.area?play.men.filter(m=>m.balls.length>1).map(m=>({name:'My snowman',key:null,id:'man',x:m.x,z:m.z,y:height(m.x,m.z)+.7,size:1.2})):[];for(const b of [...wild.subjects(),...flight.subjects(),...men,dog.subject(),big.subject()].filter(Boolean)){const dx=b.x-cam.position.x,dz=b.z-cam.position.z,d=hypot(dx,dz),ay=Math.atan2(-dx,-dz),o=Math.atan2(sin(ay-yaw),cos(ay-yaw)),id=b.id||b.key,w=abs(o)+d*(b.small?.012:.0025)-(id===followed?.10:0);if(d<(b.small?18:55)&&w<least&&!hidden(b,d)){least=w;best=[o,Math.atan2(b.y-cam.position.y,d),id,b,d]}}
 followed=best?.[2];if(best){aim[0]=T.MathUtils.damp(aim[0],best[0],5,dt);aim[1]=T.MathUtils.damp(aim[1],best[1]-pitch,5,dt)}
 cam.rotation.set(pitch+aim[1]*peek,yaw+aim[0]*peek,0,'YXZ');framed=best?{...best[3],far:best[4]}:null
}else aim[0]=aim[1]=0
album.view(peek>.5&&!ride||selfie.on,selfie.on?company():framed,selfie.on);if(peek<.05&&!selfie.on)close=1
const tight=clamp(framed?2.3*Math.atan2(framed.size,framed.far)*180/PI:24,framed?.small?5:8,framed?.key==='yeti'?50:24)*close;zoomed=T.MathUtils.damp(zoomed,clamp(tight,4.5,50),3,dt);rush=T.MathUtils.damp(rush,ride?clamp((hypot(vx,vz)-6)/18,0,1)*11:0,2.2,dt);let fov=view+rush-(view-zoomed)*peek;fov=T.MathUtils.lerp(fov,tall?50:40,me);if(abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
contact.visible&&=!indoors();{const s=runs.run.start;if(parked&&hypot(parked[0]-x,parked[1]-z)>16)parked=null;const tx=ride?x:parked?parked[0]:s[0],tz=ride?z:parked?parked[1]:s[1]+BEHIND
tube.visible=!!RUNS[runs.current];tube.position.set(tx,(ride?floor:height(tx,tz))+TUBE*.21-jolt*.5,tz);tube.scale.set(TUBE*(1+jolt),TUBE*(1-jolt*2.2),TUBE*(1+jolt))
tube.quaternion.setFromUnitVectors(up,ride?tilt:up);if(ride||parked)tube.rotateY(ride?Math.atan2(-vx,-vz):parked[2])}
walkies(dt,t)
cam.updateMatrixWorld();sightline.value.set(x,floor+.75,z).applyMatrix4(cam.matrixWorldInverse)
reflection.visible=!runs.current&&(!LITE||pond(x,z)<2.4)
if(!indoors()&&!between)scene.fog.density=ride?runs.run.fog:mist(runs.current,x,z,runs.run.fog)
sky.position.copy(cam.position);runs.shadows(x,z,r)
if(!fall.userData.previous)fall.userData.previous=cam.position.clone();const delta=fall.userData.previous.sub(cam.position);fall.position.copy(cam.position);const sky2=when.now;blowing=1+.5*sin(t*.0007)+.3*sin(t*.0023);const falling=Math.floor(arr.length/3*sky2.flakes*(LITE?1:1))*3;flakes.setDrawRange(0,falling/3);for(let i=1;i<falling;i+=3){for(let j=-1;j<=1;j++)arr[i+j]=T.MathUtils.euclideanModulo(arr[i+j]+delta.getComponent(j+1)+16,32)-16;arr[i]-=dt*(.65+i%7*.13)*sky2.fall;if(arr[i]<-16)arr[i]+=32;arr[i-1]+=dt*(sin(t*.001+i)*.23+sky2.wind*blowing);arr[i+1]+=dt*sky2.wind*.4*blowing}fall.userData.previous.copy(cam.position);flakes.attributes.position.needsUpdate=true
turn++;if(!indoors()){field.flush();if(!LITE||turn%2||turn<4)shade(shadeAt.set(x,floor+.55,z))}if(when.update(dt))relight()
if(!indoors()){field.fill(dt,when.now.fill);const g=pose.state.model==='rigged'&&pose.rigged(),hand=g&&!ride&&!stuck&&!selfie.on&&!doing.act&&play.mode!=='roll'&&play.mode!=='carry'&&own?.act==null&&peek<.4;lamp.update(dt,t,{want:when.now.night>.45||when.now.thick>8&&when.now.night>.1,palm:hand?g.act.palm('L',palmAt):null,x,y:floor,z,yaw:g?.angle||0})}else lamp.update(dt,t,{want:false,palm:null})
skyTime.value=t*.001;if(!skipBreath){const g=pose.state.model==='rigged'&&pose.rigged(),b=g?.rig?.bones?.head;if(b)b.getWorldPosition(mouth);air.update(dt,t,{valley:!runs.current,head:b&&peek<.3&&!selfie.on&&!closet.open?mouth:null,forward:shadeAt.set(-sin(g?.angle||0),0,-cos(g?.angle||0)),effort:hypot(vx,vz)>2.4,cold:!indoors(),scale:r.domElement.height/2/Math.tan(cam.fov*PI/360)})}
sound.update(dt,{speed:hypot(vx,vz),ride,air:sled.air,ice,indoors:indoors(),carve:lean,blow:when.now.wind});if(!indoors()&&!between)voices(dt);quietly(dt)
if(between<2){r.info.reset();film.render(scene,cam,{focus:me>.05?cam.position.distanceTo(mouth)-.06:framed?.far||14,blur:me>.05?me*(big.pose==='with'?.30:.62):clamp(peek*1.3-.3,0,1)*(framed?1:.5),time:t*.001,indoors:indoors()})}if(album.pending)album.pending();requestAnimationFrame(frame)
}
show()
if(touch)toast('Left thumb moves. Push further to run. Right thumb looks around.')
// Ask for every shader at once, before the first frame, so the browser can compile them side by side.
// This includes things that appear later (snowballs, carrot, coal, the loose backpack).
const started=Promise.allSettled([pose.state.ready,wild.ready]).then(async()=>{
 const done=play.warm();cam.updateMatrixWorld()
 try{await r.compileAsync(scene,cam)}catch(e){console.warn(e)}
 requestAnimationFrame(frame);setTimeout(()=>{done();document.querySelector('#loading')?.remove()},250)
})



const tour=new URLSearchParams(location.search).has('tour')
// A repeating live demonstration of the real game. Any input takes over.
if(tour)started.then(()=>{
 const panel=document.createElement('button')
 panel.style.cssText='top:auto;bottom:84px;right:auto;left:30px;background:#102432e6'
 document.body.append(panel);runs.demo=true
 let live=true,phase=(new URLSearchParams(location.search).get('from')|0)-1,began=0,count=0,last=performance.now(),fps=0,low=999,once={}
 const samples=[],tap=(name,when,run)=>{if(when&&!once[name]){once[name]=true;run()}}
 function stop(){if(!live)return;live=false;keys={};looking=false;runs.demo=false;show();panel.remove()}
 panel.onclick=stop
 addEventListener('keydown',stop,{once:true})
 canvas.addEventListener('pointerdown',stop,{once:true})
 const turn=to=>yaw+=Math.atan2(sin(to-yaw),cos(to-yaw))*.05
 const lane=()=>{const n=z+4+hypot(vx,vz)*.45,c=(vx*(n-z)-vz*(runs.run.cx(n)-x))/(hypot(vx,vz)*hypot(runs.run.cx(n)-x,n-z)+1e-6);keys.KeyD=c>.12;keys.KeyA=c<-.12}
 const hill=i=>({name:RUNS[i].name,start(){visit(i)},run(s){tap('go',s>2,board);if(ride)lane();return s>4&&!ride}})
 function snowman(s){
  const m=play.men.at(-1),q=play.mode;keys={}
  if(play.busy)return false
  if(m?.face===play.finished&&m.balls.length===3){turn(Math.atan2(x-m.x,z-m.z)+.5);keys.KeyS=(once.back??=s)&&s<once.back+1.2;return s>once.back+5}
  if(m?.balls.length===3){tap('face'+m.face,true,()=>play.context());return false}
  if(q==='none'){play.rollKey();return false}
  if(q==='roll'){const need=m?[0,.21,.16][m.balls.length]:.30;keys.KeyW=true;if(play.ball.r<need)yaw+=.0085;else if(!m)play.context();else{turn(Math.atan2(x-m.x,z-m.z));if(hypot(x-m.x,z-m.z)<1.8)play.context()}}
  return s>110
 }
 const steps=[
  {name:'Look around',start(){reset()},run:s=>(yaw+=.004,s>4)},
  {name:'Skate on the pond',start(){reset();yaw=.48},run:s=>(keys.KeyW=s<11,s>13)},
  {name:'Deep snow',start(){reset();yaw=-.46},run:s=>(keys.KeyW=z>4,keys.Space=buriedFor>1.3,s>17)},
  {name:'Watch the bunny',start(){reset();const b=bunny.data;yaw=Math.atan2(x-b.x,z-b.z)},run(s){const b=bunny.data;turn(Math.atan2(x-b.x,z-b.z));looking=s>1&&s<10;keys.KeyW=s>10.5&&s<14;return s>15.5}},
  {name:'Snow angel',start(){reset()},run:s=>(tap('angel',s>.6,()=>play.angel()),s>17)},
  {name:'Throw a snowball',start(){reset();yaw=.9},run:s=>(tap('scoop',s>.5,()=>play.ballKey()),tap('throw',s>3.6,()=>play.ballKey()),s>7)},
  {name:'Build a snowman',start(){reset()},run:snowman},
  hill(0),hill(1),hill(2),
  {name:'Walk through the forest',start(){arrive(TRAILS[0][1])},run(s){const line=PATHS[0],q=line.find(p=>p[1]<z-2.5)||line.at(-1);turn(Math.atan2(x-q[0],z-q[1]));keys.KeyW=s>1;return s>24}},
  {name:'Look closely at an animal',start(){const b=wild.buck.data;arrive({to:0,arrive:[b.x+7,b.z+5,0],say:''})},run(s){const b=wild.buck.data;turn(Math.atan2(x-b.x,z-b.z));looking=s>1.2&&s<8;tap('photo',s>5,()=>album.take());return s>11}},
  {name:'Hot chocolate in the cabin',start(){arrive(TRAILS[0][0])},run(s){const d=den(),h=d.state,go=(a,b)=>{const l=hypot(2200+a-x,b-z);turn(Math.atan2(x-2200-a,z-b));keys.KeyW=l>.3;return l<.35};if(!h.holding&&!h.cups){if(once.a||go(.4,.5)){once.a=1;if(once.b||go(3.2,.2)){once.b=1;keys={};if(!h.doing)d.use(x,z,toast)}}}else if(!once.c){if(once.d||go(.5,.4)){once.d=1;if(go(-.95,-.6)){once.c=1;keys={};d.use(2200-1.3,-1.2,toast)}}}else{keys={};if(h.seat&&h.w>=1&&h.holding)d.use(x,z,toast);if(h.cups)return (once.e??=s)<s-2}return s>70}}]
 function demo(t){
  if(!live)return
  if(Array.from(navigator.getGamepads?.()||[]).some(p=>p?.buttons.some(b=>b.pressed)||p?.axes.some(a=>abs(a)>.2)))return stop()
  count++
  if(t-last>=1000){fps=Math.round(count*1000/(t-last));last=t;count=0;samples.push([steps[phase]?.name,fps])}
  const s=(t-began)/1000
  if(!began||steps[phase].run(s)){phase=(phase+1)%steps.length;began=t;once={};keys={};looking=false;steps[phase].start()}
  panel.textContent='Live tour　•　'+steps[phase].name+'　•　'+fps+' FPS　 |　 Take over'
  requestAnimationFrame(demo)
 }
 window.tourSamples=samples
 requestAnimationFrame(demo)
})

// Read-only hooks for the automated checks, plus direct placement when ?debug is present.
window.frostpine={traces,bulk,training,touched,tricks:()=>tricks,big,turnTo(a,b=pitch){yaw=a;pitch=b},yard,skate,hunt,closet,when,lamp,dog,relight,selfie,takeSelfie,drifts,deep,film,sound,tube,camera:cam,way,crossed:()=>[...ready],door,renderer:r,field,play,bunny,wild,flight,album,travel,arrive,TRAILS,PATHS,room,den:()=>indoors()?den():null,meadow,runs,RUNS,sled,visit,scene,ready:started,state:pose.state,keys:()=>keys,get:()=>({x,z,vx,vz,yaw,ride,stuck,climb,sink,between,ice:pond(x,z)<1,ground:sample(x,z)}),rig:()=>pose.rigged(),info:()=>r.info.render,
 ...(new URLSearchParams(location.search).has('debug')?{place(nx,nz,ny=0,np=-.18){reset();x=nx;z=nz;yaw=ny;pitch=np;eye=height(x,z)+1.19},stand(nx,nz,ny=yaw){x=nx;z=nz;yaw=ny;vx=vz=0},look(ny,np=pitch){yaw=ny;pitch=np},cam,zoom(v){zoom=v}}:{})}
