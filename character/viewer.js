// Turntable used to judge the character outside the game. Open preview.html.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
const q=new URLSearchParams(location.search),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.01,50)
document.body.append(r.domElement);r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
scene.background=new T.Color(0x9fb6cb);scene.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.55
const sun=new T.DirectionalLight(0xffe4be,2.6);sun.position.set(2,3,2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-1,right:1,top:1.5,bottom:-1});sun.shadow.normalBias=.01;scene.add(sun)
const floor=new T.Mesh(new T.CircleGeometry(2.5,64).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xe6eef8,roughness:.9}));floor.position.y=-.016;floor.receiveShadow=true;scene.add(floor)
const c=new OrbitControls(cam,r.domElement);c.autoRotate=!q.has('still');c.autoRotateSpeed=1.6;c.enableDamping=true
const num=(k,d)=>+(q.get(k)??d),a=num('a',25)*Math.PI/180,d=num('d',3);c.target.set(0,num('y',.65),0);cam.position.set(Math.sin(a)*d,num('y',.65)+num('h',.25),Math.cos(a)*d)
const size=()=>{r.setPixelRatio(Math.min(2,devicePixelRatio));r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};onresize=size;size()
let mixer,clock=new T.Clock()
new GLTFLoader().parse(Uint8Array.from(atob(CHARACTER_GLB),x=>x.charCodeAt(0)).buffer,'',g=>{
 scene.add(g.scene);let tris=0;g.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;tris+=o.geometry.index.count/3;if(/^boy/i.test(o.name))o.visible=q.has('boy');if(/^girl/i.test(o.name))o.visible=!q.has('boy')}})
 mixer=new T.AnimationMixer(g.scene);const bar=document.querySelector('#clips');let on
 const play=x=>{on?.fadeOut(.25);on=mixer.clipAction(x).reset().fadeIn(on?.25:0).play()}
 for(const x of g.animations){const b=document.createElement('button');b.textContent=x.name;b.onclick=()=>play(x);bar.append(b)}
 const first=g.animations.find(x=>x.name===q.get('clip'));if(first)play(first)
 if(q.has('t'))mixer.setTime(num('t',0))
 document.querySelector('#info').textContent=Math.round(tris).toLocaleString()+' triangles in file';window.ready=true;window.gltf=g
})
r.setAnimationLoop(()=>{const dt=clock.getDelta();if(!q.has('t'))mixer?.update(dt);c.update();r.render(scene,cam)})
