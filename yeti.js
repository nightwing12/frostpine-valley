// The yeti: enormous, shy and very huggable. He lives in a cave off the forest trail; his tracks lead there. A hug makes
// a friend, and friends pull faces for pictures.
import * as T from 'three'
import {model as unpack} from './unpack.js'
import {measured,batch} from './models.js'
import {coat,groundShadow,SHADOW} from './fur.js'
import {LAIR,TRACK} from './woods.js'
import {GLOBAL} from './look.js'
import bytes from './assets/yeti.glb.gz'
const {clamp,damp,lerp,smoothstep}=T.MathUtils,{sin,cos,hypot,atan2,PI,min,max,abs,random,floor,exp,sqrt}=Math,D=PI/180,wrapAngle=a=>atan2(sin(a),cos(a)),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const F=[sin(LAIR.a),cos(LAIR.a)],R=[cos(LAIR.a),-sin(LAIR.a)]            // out of the cave mouth, and to its side
const spot=(side,ahead)=>[LAIR.x+F[0]*ahead+R[0]*side,LAIR.z+F[1]*ahead+R[1]*side],local=(x,z)=>{const u=x-LAIR.x,v=z-LAIR.z;return [u*R[0]+v*R[1],u*F[0]+v*F[1]]}
const IN=[3.35,3.15,2.95],OUT=[5.0,4.9,4.1],DOOR=[1.28,2.5]              // half width, half depth, height; the mouth
export const REACH=.68                                                    // how close a hug is

// ---- the cave ----
function cavern(scene,{height,noise}){
 const group=new T.Group();scene.add(group);const y0=height(LAIR.x,LAIR.z);group.position.set(LAIR.x,y0,LAIR.z);group.rotation.y=LAIR.a;group.visible=false
 const rock=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.93,flatShading:true}),dim=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.95,flatShading:true,envMapIntensity:.30,side:T.DoubleSide}),add=(g,m,x=0,y=0,z=0)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;group.add(a);return a}
 const n3=(x,y,z)=>noise(x+y*.37,z-y*.61)-.5,lin=c=>new T.Color(c),stone=lin(0x69727d),dark=lin(0x4a525d),snow=lin(0xe3ecf7),ice=lin(0x7fa6c9),c=new T.Color()
 // Colour from the shape: snow lies on whatever faces up, the rest is banded stone.
 function paint(g,{inside=false,cap=.50}={}){g=g.index?g.toNonIndexed():g;g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,out=new Float32Array(p.count*3);for(let i=0;i<p.count;i+=3){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),up=n.getY(i);c.copy(stone).lerp(dark,clamp(.5+1.3*n3(x*.9,y*2.4,z*.9),0,1)).multiplyScalar(.85+.4*noise(x*3.1+y,z*2.7));if(inside)c.lerp(ice,.16+.22*smoothstep(y,.4,2.6)).multiplyScalar(.62+.25*smoothstep(z,-1,3));else if(up>cap+.35*n3(x*1.7,y,z*1.7))c.copy(snow);for(let k=0;k<3;k++)out.set([c.r,c.g,c.b],(i+k)*3)}g.setAttribute('color',new T.BufferAttribute(out,3));g.deleteAttribute('uv');return g}
 function dome([w,d,h],inside){
  const A=inside?LITE?52:64:LITE?80:112,E=inside?LITE?16:20:LITE?24:34,pos=[],idx=[]
  for(let j=0;j<=E;j++)for(let i=0;i<=A;i++){const a=i/A*2*PI,e=j/E*PI/2,q=Math.pow(cos(e),inside?.55:.72),x=sin(a)*q,z=cos(a)*q,y=sin(e),k=inside?1+.26*n3(x*2.6+5,y*2.6,z*2.6)+.13*n3(x*6,y*6,z*6):1+.34*n3(x*1.7+2,y*1.6,z*1.7+7)+.22*n3(x*4.1,y*3.4,z*4.3+3)+.09*n3(x*9,y*8,z*9);pos.push(x*w*k,(y*h*(inside?k:.86+.14*k+.12*n3(x*2.2,1,z*2.2+4)))-(j?0:.7),z*d*k)}
  const W=A+1,cut=(...v)=>v.every(k=>abs(pos[k*3])<DOOR[0]+.12&&pos[k*3+1]<DOOR[1]+.05&&pos[k*3+2]>0)
  for(let j=0;j<E;j++)for(let i=0;i<A;i++){const a=j*W+i,b=a+1,e=a+W,f=e+1;if(cut(a,b,e,f))continue;idx.push(...(inside?[a,e,b,b,e,f]:[a,b,e,b,f,e]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);return paint(g,{inside})}
 add(dome(OUT,false),rock);add(dome(IN,true),dim).castShadow=false
 const boulder=(r,seed,sx=1,sy=1,sz=1)=>{const g=new T.IcosahedronGeometry(r,LITE?2:4),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/r,y=p.getY(i)/r,z=p.getZ(i)/r,k=1+.42*n3(x*1.5+seed,y*1.5,z*1.5+seed*2)+.18*n3(x*4+seed,y*4,z*4);p.setXYZ(i,x*r*k*sx,y*r*k*sy,z*r*k*sz)}return g}
 // The mouth: two rings of boulders that lean on each other.
 let s=3;for(const [z,out] of [[3.05,0],[3.95,.10],[4.70,.32]])for(let i=0;i<=12;i++){const t=i/12*PI,x=cos(t)*(DOOR[0]+.62+out),y=max(0,sin(t))*(DOOR[1]+.30+out*.6)-.10,r=.62+.14*sin(s*2.3);s+=1.7;const g=boulder(r,s,1,1,1.12);g.translate(x,y,z-.35*abs(cos(t))*(out>.2?1:0)+.10*sin(s));add(paint(g,{cap:.45}),rock)}
 for(const [x,z,r] of [[-4.6,2.6,.9],[-5.3,.2,.75],[4.9,1.8,1.0],[5.4,-.9,.6],[3.4,4.4,.55],[-3.2,4.9,.42],[0,-5.0,.95],[-3.4,-4.0,.8],[3.6,-3.9,.9]])add(paint(boulder(r,x+z,1.15,.8,1).translate(x,r*.25+height(LAIR.x+R[0]*x+F[0]*z,LAIR.z+R[1]*x+F[1]*z)-y0,z)),rock)
 // Icicles along the brow.
 const spike=new T.ConeGeometry(.045,.5,7).translate(0,-.25,0),glass=new T.MeshStandardMaterial({color:0xcfe6f7,roughness:.12,metalness:.05,transparent:true,opacity:.82}),teeth=new T.InstancedMesh(spike,glass,15),m4=new T.Matrix4();for(let i=0;i<15;i++){const u=(i/14*2-1)*1.05,k=.5+1.1*noise(i*3.3,1);teeth.setMatrixAt(i,m4.compose(V(u,DOOR[1]-.10-.42*u*u,4.62+.1*sin(i*4)),new T.Quaternion(),V(.8+.4*k,k,.8+.4*k)))}group.add(teeth)
 // Trodden floor, darker than the snow outside.
 {const g=new T.CircleGeometry(3.45,40).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const [x,z]=[p.getX(i),p.getZ(i)];p.setY(i,height(LAIR.x+R[0]*x+F[0]*z,LAIR.z+R[1]*x+F[1]*z)-y0+.03)}g.computeVertexNormals();const f=add(g,new T.MeshStandardMaterial({color:0x6d747c,roughness:.98,envMapIntensity:.45}));f.castShadow=false}
 // His nest of fir boughs.
 const bough=new T.InstancedMesh(new T.CylinderGeometry(.012,.022,.95,5),new T.MeshStandardMaterial({color:0xffffff,roughness:1,envMapIntensity:.5}),LITE?130:300);for(let i=0;i<bough.count;i++){const a=i*2.399,r=.45+.62*sqrt(noise(i*1.7,3)),o=new T.Object3D();o.position.set(sin(a)*r,.10+.20*smoothstep(r,.4,1.0)+.07*noise(i,9),-1.75+cos(a)*r*.8);o.rotation.set(PI/2+.4*(noise(i,5)-.5),a+PI/2+.9*(noise(i,7)-.5),0,'YXZ');o.updateMatrix();bough.setMatrixAt(i,o.matrix);bough.setColorAt(i,c.set(i%4?0x2f4a34:0x6b5136).multiplyScalar(.7+.7*noise(i*2.1,2)))}bough.castShadow=bough.receiveShadow=true;group.add(bough)
 // Ice crystals that hold the light.
 const glow=new T.MeshStandardMaterial({color:0x6fc3f2,emissive:0x2f9fe0,emissiveIntensity:1.1,roughness:.08,flatShading:true,transparent:true,opacity:.92});for(const [x,z,k] of [[-2.55,-.9,1],[2.45,-1.3,.85],[-1.9,-2.2,.7],[2.65,.7,.6]])for(let i=0;i<5;i++){const h=(.35+.55*noise(i*3+x,z))*k,g=new T.CylinderGeometry(.0,.075*k,h*.35,6).translate(0,h*.83,0),b=new T.CylinderGeometry(.075*k,.085*k,h*.66,6).translate(0,h*.33,0);for(const q of [g,b]){const a=add(q,glow,x+.13*(i-2)*k,0,z+.10*sin(i*4));a.rotation.set(.35*sin(i*2.1),0,-.30*(i-2)*.7);a.castShadow=false}}
 // A washing line of lost mittens, socks and hats. Nobody knows how he gets them.
 const rope=new T.CatmullRomCurve3([V(-2.85,2.0,-1.0),V(-1.2,1.80,-2.0),V(.6,1.78,-2.25),V(2.6,2.05,-1.35)]);add(new T.TubeGeometry(rope,40,.008,5),new T.MeshStandardMaterial({color:0x9b8461,roughness:1})).castShadow=false
 const mitten=new T.Shape();mitten.moveTo(-.055,0);mitten.lineTo(.055,0);mitten.lineTo(.062,-.12);mitten.bezierCurveTo(.12,-.10,.15,-.17,.115,-.20);mitten.bezierCurveTo(.09,-.22,.075,-.20,.066,-.18);mitten.bezierCurveTo(.07,-.31,-.075,-.31,-.066,-.16);mitten.closePath()
 const sock=new T.Shape();sock.moveTo(-.045,0);sock.lineTo(.045,0);sock.lineTo(.045,-.20);sock.bezierCurveTo(.05,-.24,.17,-.24,.16,-.29);sock.bezierCurveTo(.15,-.33,-.02,-.34,-.045,-.27);sock.closePath()
 const hat=new T.Shape();hat.moveTo(-.12,-.26);hat.lineTo(.12,-.26);hat.lineTo(.115,-.19);hat.bezierCurveTo(.12,-.02,-.12,-.02,-.115,-.19);hat.closePath()
 const geo=[mitten,sock,hat].map(s=>new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:true,bevelSize:.016,bevelThickness:.016,bevelSegments:3,curveSegments:10})),hung=[];[[0,0xc22a30],[1,0xe0a52c],[0,0x2b8c8f],[2,0x3b57a8],[1,0x4e8a3a],[0,0xc9507f],[2,0xd9871c],[0,0xc22a30]].forEach(([k,color],i)=>{const u=.10+i*.115,p=rope.getPoint(u),t=rope.getTangent(u),a=add(geo[k],new T.MeshStandardMaterial({color,roughness:.95,envMapIntensity:.6}),p.x,p.y,p.z);a.rotation.y=atan2(-t.z,t.x);a.scale.setScalar(1.15);a.castShadow=false;hung.push(a)})
 // A neat stack of snowballs, for guests.
 const ball=new T.IcosahedronGeometry(.085,3),white=new T.MeshStandardMaterial({color:0xe6eef8,roughness:.95,envMapIntensity:.6});for(const [x,y,z] of [[0,0,0],[.17,0,0],[.085,0,.15],[-.085,0,.15],[.255,0,.15],[.17,0,.29],[0,0,.29],[.085,.14,.09],[0,.14,.21],[.17,.14,.21],[.085,.27,.17]])add(ball,white,1.75+x,.11+y,1.2+z)
 for(const h of hung)h.userData.flex=true;glow.transparent=false;batch(group)
 return {group,y0,sway(t){hung.forEach((h,i)=>h.rotation.z=.05*sin(t*.0012+i*1.3))}}
}
// Rock, for feet, animals and the camera: how far into the wall a point is, above 0 inside it.
export function rockAt(x,z,y=0,pad=0){const [u,v]=local(x,z);if(hypot(u,v)>6.4)return false;const inner=hypot(u/(IN[0]-pad),v/(IN[1]-pad)),outer=hypot(u/(OUT[0]+pad),v/(OUT[1]+pad));if(v>1.5&&v<5.4+pad&&y<DOOR[1]-.1){if(abs(u)<DOOR[0]-.12-pad)return false;if(abs(u)<DOOR[0]+1.1)return true}return y<.2?inner>1&&outer<1:hypot(inner,y/IN[2])>1&&hypot(outer,y/OUT[2])<1}

// ---- how he holds himself (degrees; x bends forward, y turns, z leans to his left) ----
// "drop" lowers the hips, "hands" are places for his palms in his own frame, "face" the mouth and lids.
const POSE={
 idle:{upperarmL:[4,0,7],upperarmR:[4,0,-7],forearmL:[-14,0,-3],forearmR:[-14,0,3]},
 sit:{drop:.50,spine:[12],chest:[8],neck:[4],head:[2],legs:'sit',hands:{L:[.16,1.02,.42],R:[-.16,1.02,.42]},face:{round:.35}},
 peek:{drop:.50,spine:[20],chest:[14],neck:[6],head:[4],legs:'sit',hands:{L:[.105,1.10,.52],R:[-.105,1.08,.52]},face:{}},
 shy:{spine:[5,0,3],chest:[6,-8,3],neck:[6],head:[14,10,8],hands:{L:[.07,1.22,.46],R:[-.07,1.20,.47]},face:{},brows:12},
 wave:{chest:[0,0,4],neck:[0,0,3],head:[0,0,7],upperarmR:[-14,0,-128],forearmR:[-8,0,-28],upperarmL:[4,0,8],forearmL:[-14],face:{grin:.8}},
 hug:{drop:.13,spine:[17],chest:[15],neck:[8],head:[16,16,12],face:{grin:.7},lids:78},
 flex:{spine:[-3],chest:[-6],neck:[0],head:[-2,22,0],upperarmL:[0,0,86],forearmL:[0,0,102],upperarmR:[0,0,-86],forearmR:[0,0,-102],handL:[0,0,35],handR:[0,0,-35],fist:1,face:{grin:1},brows:14},
 antlers:{drop:.05,spine:[4,0,3],head:[4,0,-10],hands:{L:[.36,2.02,.02],R:[-.36,2.02,.02]},palms:'out',face:{open:.75}},
 heart:{spine:[-3],chest:[-3],head:[-6,0,8],hands:{L:[.10,2.40,.10],R:[-.10,2.40,.10]},palms:'in',face:{grin:.9},brows:8},
 star:{chest:[-6],head:[-6,0,6],upperarmL:[0,0,138],upperarmR:[0,0,-138],forearmL:[0,0,8],forearmR:[0,0,-8],legs:'star',face:{open:1},brows:14},
 ballet:{spine:[-2,0,5],chest:[-3,0,4],head:[-8,-24,0],hands:{L:[.17,2.38,.12],R:[-.17,2.38,.12]},legs:'ballet',face:{round:.2},lids:62,brows:12},
 silly:{spine:[4,0,-6],chest:[0,0,-6],head:[4,0,-22],upperarmL:[4,0,26],forearmL:[-90,0,0],hands:{R:[-.05,1.62,.40]},face:{open:.55},wink:1},
 pals:{drop:.40,spine:[12,0,-4],chest:[8],neck:[2],head:[0,0,-8],upperarmL:[4,0,10],forearmL:[-20],face:{grin:.8}}}
const FUN=['flex','antlers','ballet','star','heart','silly'],WITH={Selfie:'ears',Wave:'wave',Hooray:'star','Heart hands':'heart','Hands on hips':'flex'}

export function yeti(scene,{height,noise,field,spray,sun,seen,toast,sound}){
 const home=cavern(scene,{height,noise}),wrap=new T.Group(),model=new T.Group();wrap.add(model);wrap.userData.explorer=true;wrap.visible=false;scene.add(wrap)
 const b={x:0,z:0,angle:LAIR.a,y:0,speed:0,state:'home',present:false,friend:false,met:false},B={},rest={},Q={},shells=[],shadow=[];let ready=false,mouth=null,teeth=null,area=-1,clock=0,poseName='peek',shown='',settled=0,hug=null,face={open:0,round:0,grin:0},lid=0,blink=3,wink=0,drop=.5,brow=0,funAt=0,fun=0,step=0,goodbye=false,legMode=[0,0,0],holdOff=0,chuckle=0,saidHi=false
 try{b.friend=localStorage.getItem('frostpine-yeti')==='friend'}catch{}
 const wind={value:V()},K=LITE?7:18
 const loaded=unpack(bytes).then(g=>{
  model.add(g.scene);g.scene.updateMatrixWorld(true);const furs=[]
  g.scene.traverse(o=>{if(o.isBone){B[o.name]=o;Q[o.name]=new T.Quaternion()}if(o.isMesh){o.frustumCulled=false;o.receiveShadow=true;if(o.name==='fur')furs.push(o);else{o.material.transparent=false;o.material.depthWrite=true;o.material.side=T.DoubleSide;o.material.envMapIntensity=o.name==='eyes'?1.5:.8;if(o.name==='mouth')mouth=o;if(o.name==='teeth')teeth=o}}})
  for(const n in B){const v=V();for(let p=B[n];p?.isBone;p=p.parent)v.add(p.position);rest[n]=v}B.hips.userData.at=B.hips.position.clone()
  for(const o of furs){const look={wind,length:.105,strands:LITE?170:230,sleek:.45};o.material=coat(0,look);for(let i=1;i<=K;i++){const m=new T.SkinnedMesh(o.geometry,coat(i/K,look));m.bind(o.skeleton,o.bindMatrix);m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=i;o.parent.add(m);shells.push(m)}
   const m=new T.SkinnedMesh(o.geometry,groundShadow(field,sun,.05));m.bind(o.skeleton,o.bindMatrix);m.frustumCulled=false;m.renderOrder=-1;m.layers.set(SHADOW);o.parent.add(m);shadow.push(m)}
  measured(g.scene);ready=true
 }).catch(e=>console.warn('yeti',e))
 // ---- limbs: hands and feet go to places, elbows and knees follow ----
 const e=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),va=V(),vb=V(),vc=V(),vd=V(),inv=new T.Quaternion(),hands={L:{p:V(),w:0},R:{p:V(),w:0}},feet={L:{p:V(),from:V(),to:V(),u:1,yaw:0},R:{p:V(),from:V(),to:V(),u:1,yaw:0}}
 const at=(n,out)=>out.setFromMatrixPosition(B[n].matrixWorld),worldTurn=(n,turn)=>{const o=B[n];o.parent.getWorldQuaternion(q3);o.quaternion.premultiply(q3).premultiply(turn).premultiply(q3.invert());o.updateMatrixWorld(true)}
 function limb(up,low,end,target,pole,w,most=.985){
  if(w<.01)return;const keep=[B[up].quaternion.clone(),B[low].quaternion.clone()],S=at(up,V()),E=at(low,V()),H=at(end,V()),a=S.distanceTo(E),c=E.distanceTo(H),d=target.clone().sub(S),l=clamp(d.length(),abs(a-c)*1.05+.02,(a+c)*most);d.normalize();const n=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),k=clamp((a*a+l*l-c*c)/(2*a*l),-1,1),elbow=S.clone().addScaledVector(d,a*k).addScaledVector(n,a*sqrt(1-k*k)),wrist=S.clone().addScaledVector(d,l)
  worldTurn(up,q2.setFromUnitVectors(E.sub(S).normalize(),elbow.clone().sub(S).normalize()));at(low,E);at(end,H);worldTurn(low,q2.setFromUnitVectors(H.sub(E).normalize(),wrist.sub(E).normalize()))
  if(w<1){B[up].quaternion.slerp(keep[0],1-w);B[low].quaternion.slerp(keep[1],1-w);B[up].updateMatrixWorld(true)}}
 const out=(p,v)=>{const c=cos(b.angle),s=sin(b.angle);return v.set(b.x+p[0]*c+p[2]*s,b.y+p[1],b.z-p[0]*s+p[2]*c)}
 const stand=(k,v)=>out([(k==='L'?.20:-.20),0,.02],v)
 function place(x,z,a){b.x=x;b.z=z;b.angle=a;b.y=height(x,z);b.speed=0;for(const k in feet){const f=feet[k];stand(k,f.p);f.p.y=height(f.p.x,f.p.z);f.u=1;f.yaw=a}}
 const bed=()=>place(...spot(0,-1.55),LAIR.a)
 function enter(a,from=null,open=null){area=a;home.group.visible=a===3;hug=null;goodbye=saidHi=false;staged=target=roam=null;b.present=a===3;wrap.visible=false;for(const p of prints)p.down=false
  // Since the hug he is not afraid of the world any more, and may turn up anywhere outdoors.
  if(b.friend&&a!==4&&from&&(a===3?random()<.8:random()<.65)){const at=somewhere(from,open,16,42);if(at){roam=at;b.present=true;place(...at,random()*6.28);b.state='out';poseName='idle';rest2=1+random()*3;return}}
  if(b.present){bed();b.state='home';poseName='peek'}}
 let roam=null,target=null,rest2=0,mood2='idle'
 function somewhere([x,z],open,lo,hi){for(let i=0;i<260;i++){const a=random()*6.28,d=lo+random()*(hi-lo),u=x+sin(a)*d,v=z+cos(a)*d;if(open(u,v,1.0)&&hypot(u-x,v-z)>=lo&&!(area===3&&hypot(u-LAIR.x,v-LAIR.z)<7))return [u,v]}return null}
 // ---- the tracks: huge, bare and four-toed ----
 const prints=[];{let last=null,n=0,gone=0;for(let i=1;i<TRACK.length;i++){const [x,z]=TRACK[i],[u,v]=TRACK[i-1];gone+=hypot(x-u,z-v);if(gone<.74)continue;gone=0;const a=atan2(x-u,z-v)+.10*sin(i),s=n++%2?1:-1;prints.push({x:x+cos(a)*.19*s,z:z-sin(a)*.19*s,a,s,down:false})}void last}
 function press(x,z,a,s,deep=.105){const f=[sin(a),cos(a)],r=[cos(a),-sin(a)];field.press(x-f[0]*.12,z-f[1]*.12,x+f[0]*.10,z+f[1]*.10,.095,.135,deep,{edge:.05,rim:.05,pile:.5,cap:.05});for(let i=0;i<4;i++){const q=(i-1.5)*.066*s,d=.235-.012*i;field.press(x+f[0]*d+r[0]*q,z+f[1]*d+r[1]*q,x+f[0]*(d+.02)+r[0]*q,z+f[1]*(d+.02)+r[1]*q,.036,.032,deep*.8,{edge:.02,rim:.02,pile:.3,cap:.03})}}
 let heard=false
 function track(x,z){let left=5;for(const p of prints){const d=abs(p.x-x)+abs(p.z-z);if(p.down?d>36:d<15&&left>0){p.down=!p.down;if(p.down){left--;press(p.x,p.z,p.a,p.s)}}if(!heard&&d<2.2){heard=true;toast('👣 What enormous footprints! Who could have made them?',6)}}}
 // ---- where he goes and what he feels ----
 function think(dt,p){
  const d=hypot(p.x-b.x,p.z-b.z),[u,v]=local(p.x,p.z),inside=area===3&&v<4.8&&abs(u)<3.4&&v>-3.4,near=roam?hypot(p.x-roam[0],p.z-roam[1])*.45:hypot(u,v);let goal=null,face=atan2(p.x-b.x,p.z-b.z),pace=1.25,want='idle';clock+=dt
  if(hug)return null
  if(p.selfie&&b.friend&&near<17){                      // a picture together: behind the child's shoulder, down at their height
   const s=sin(p.yaw),c=cos(p.yaw);goal=[p.x-s*1.02-c*p.beside,p.z-c*1.02+s*p.beside];face=p.yaw;pace=2.4;want=hypot(goal[0]-b.x,goal[1]-b.z)<.4?'with':'idle'}
  else if(!b.friend){
   if(near<9&&!heard2){heard2=true;sound.call('yeti',near,0);toast('Somebody is home… and it sounds rather shy',5)}
   if(!inside){want='peek';goal=spot(0,-1.55);face=LAIR.a}
   else if(d>3.5&&!b.met){want='peek';goal=spot(0,-1.55)}
   else{if(!b.met){b.met=true;sound.call('yeti',1,0,true);toast('A yeti! He looks much too shy to be scary. Maybe he needs a hug?',7)}want=clock%7<2.2?'wave':'shy';goal=spot(0,-1.0)}}
  else if(roam&&d>(b.state==='out'?8:15)){              // out for a stroll, seeing the sights
   b.state='out';if(!saidHi&&d<16&&d>8){want='wave';if(!called){called=true;sound.call('yeti',d,0)}}
   else if(target&&hypot(target[0]-b.x,target[1]-b.z)>.6&&(walked+=dt)<14){goal=target;pace=.85}
   else if((rest2-=dt)<0){target=somewhere(roam,p.room,0,11);walked=0;rest2=3+random()*5;mood2=['idle','idle','silly','heart','ballet','star'][floor(random()*6)]}
   else{want=rest2>1?mood2:'idle';face=b.angle}}
  else{
   if(!roam&&near>17){goodbye||(goodbye=true,b.state='bye',clock=0);if(b.state==='bye'&&clock<4){want='wave'}else{goal=spot(0,-1.55);face=LAIR.a;want=near>26?'peek':'idle';b.state='home'}}
   else{goodbye=false;if(!saidHi&&d<6){saidHi=true;b.state='hi';clock=0;if(roam&&!spotted){spotted=true;toast('The yeti is out for a walk! Your hug made him brave',6)}sound.call('yeti',d,0,true)}
    if(p.camera&&d<12){const at=stage(p);if(hypot(at[0]-b.x,at[1]-b.z)>.7){goal=at;pace=2.2}want=FUN[fun];if((funAt+=dt)>2.8){funAt=0;fun=(fun+1)%FUN.length;if(random()<.5)sound.call('yeti',d,0,true)}}
    else if(b.state==='hi'&&clock<3)want='wave'
    else if(d>2.9||(p.x-b.x)*sin(p.yaw)+(p.z-b.z)*cos(p.yaw)<-.2)goal=beside(p)
    else if(clock%16>12)want=['heart','silly','flex'][floor(clock/16)%3]}
   if(b.state==='out')b.state='near';if(!roam&&goal&&near<=17){const [gu,gv]=local(...goal);if(hypot(gu,gv)>21)goal=null}}
  // Round the child, not through them.
  if(goal&&hypot(goal[0]-b.x,goal[1]-b.z)>.5){const gx=goal[0]-b.x,gz=goal[1]-b.z,l=hypot(gx,gz),k=clamp(((p.x-b.x)*gx+(p.z-b.z)*gz)/(l*l),0,1),nx=b.x+gx*k-p.x,nz=b.z+gz*k-p.z;if(k>.02&&k<.98&&hypot(nx,nz)<1.0){const here=atan2(b.x-p.x,b.z-p.z),there=atan2(goal[0]-p.x,goal[1]-p.z),a=here+(Math.sign(wrapAngle(there-here))||1)*.85;goal=[p.x+sin(a)*1.7,p.z+cos(a)*1.7];if(want==='with')want='idle'}}
  return {goal,face,pace,want}
 }
 let heard2=false,called=false,spotted=false,walked=0
 // Where the whole of him fits into the viewfinder.
 let staged=null;function stage(p){if(staged&&hypot(staged[2]-p.x,staged[3]-p.z)<.6)return staged;const dir=p.yaw+PI;let best=null;for(const d of [4.2,3.6,5,3,2.5])for(const o of [0,.3,-.3,.6,-.6,1,-1]){const x=p.x+sin(dir+o)*d,z=p.z+cos(dir+o)*d;let ok=true;for(let q=.8;q<=d&&ok;q+=.5)ok=p.open(p.x+sin(dir+o)*q,p.z+cos(dir+o)*q);if(ok&&p.open(x,z,2.1)&&!best)best=[x,z,p.x,p.z]}return staged=best||[b.x,b.z,p.x,p.z]}
 // His place beside the child: ahead and to one side as the camera sees it, so he never fills the picture.
 function beside(p){const s=sin(p.yaw),c=cos(p.yaw),m=(b.x-p.x)*c-(b.z-p.z)*s<0?-1:1;return [p.x-s*1.35+c*1.45*m,p.z-c*1.35-s*1.45*m]}
 // One way in and out: through the mouth.
 function route(to){
  if(area!==3)return to;const [u,v]=local(b.x,b.z),[gu,gv]=local(...to),inside=hypot(u,v)<3.0,goalIn=hypot(gu,gv)<3.0
  if(abs(u)<1.15&&v>=2.2&&v<5.9)return goalIn?spot(0,1.9):spot(0,6.3)
  if(inside===goalIn)return to
  if(inside)return abs(u)>.35&&v<2.1?spot(0,2.3):spot(0,6.3)
  return v<5.3?spot((Math.sign(u)||1)*6.4,6.4):abs(u)<.6?spot(0,1.9):spot(0,6.3)}
 const den=(x,z)=>area===3&&hypot(x-LAIR.x,z-LAIR.z)<7.5
 function update(dt,t,p){
  if(!ready||!b.present)return;if(area===3){home.sway(t);GLOBAL.uLampB.value.set(LAIR.x+R[0]*.5+F[0]*.2,home.y0+2.35,LAIR.z+R[1]*.5+F[1]*.2,8.5+.5*sin(t*.004)+.3*sin(t*.011));track(p.x,p.z)}
  const far=hypot(p.x-b.x,p.z-b.z);if(far>60){wrap.visible=false;return}
  const plan=think(dt,p);if(plan){let {goal,face,pace,want}=plan,move=0
   if(goal&&hypot(goal[0]-b.x,goal[1]-b.z)>(want==='with'?.06:.25)){const g=route(goal),dx=g[0]-b.x,dz=g[1]-b.z,l=hypot(dx,dz);move=min(pace,.35+l*2);if(l>.35){face=atan2(dx,dz);if(p.room&&!den(b.x,b.z)&&!den(...g)){let best=null;for(const q of [0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9])if(p.room(b.x+sin(face+q)*1.0,b.z+cos(face+q)*1.0,.5)){best=q;break}if(best===null){move=0;target=null}else face+=best}}}
   const turn=wrapAngle(face-b.angle);b.angle=wrapAngle(b.angle+clamp(turn*4,-2.6,2.6)*dt);b.speed=damp(b.speed,move*max(0,cos(turn))**2,5,dt);if(want==='with'){const k=1-exp(-4*dt);b.x+=(goal[0]-b.x)*k;b.z+=(goal[1]-b.z)*k}else{let nx=b.x+sin(b.angle)*b.speed*dt,nz=b.z+cos(b.angle)*b.speed*dt;const gap=hypot(nx-p.x,nz-p.z);if(gap>1.05||gap>far){b.x=nx;b.z=nz}else b.speed=0}
   poseName=b.speed>.25&&want!=='with'?'idle':want}
  b.y=damp(b.y,height(b.x,b.z)+(den(b.x,b.z)&&hypot(...local(b.x,b.z))<3.4?.03:-.03),12,dt)
  if(hug)hugging(dt,p)
  draw(dt,t,p,far)
 }
 // ---- the hug ----
 const TIME=5.4
 function canHug(x,z){return b.present&&!hug&&poseName!=='peek'&&b.speed<.3&&hypot(x-b.x,z-b.z)<3.3&&(b.met||b.friend)}
 function start(x,z){if(!canHug(x,z))return false;const a=atan2(x-b.x,z-b.z);hug={time:0,walk:3,from:[x,z],a,first:!b.friend};toast('🤍 Awww…',2.4);sound.call('yeti',1,0);return true}
 function hugging(dt,p){
  const h=hug;if(h.walk>0){h.walk-=dt;h.from=[p.x,p.z];h.a=atan2(p.x-b.x,p.z-b.z);if(hypot(p.x-b.x,p.z-b.z)<REACH+.30)h.walk=0}else h.time+=dt;b.angle=wrapAngle(b.angle+clamp(wrapAngle(h.a-b.angle)*5,-3,3)*dt);b.speed=0;poseName='hug'
  if(h.time>1.1&&h.time<4.4&&(h.heart=(h.heart||0)-dt)<0){h.heart=.32;puff(p.x+(random()-.5)*.5,b.y+1.5+random()*.3,p.z+(random()-.5)*.5)}
  if(h.time>TIME){hug=null;clock=12;if(h.first){b.friend=true;saidHi=true;try{localStorage.setItem('frostpine-yeti','friend')}catch{}toast('🎉 You made a friend! He feels brave enough to go outside now. Take a selfie together, or point the camera at him',9);sound.chime()}else toast(['Best hug ever!','So fluffy!','He never wants to let go'][floor(random()*3)],3);sound.call('yeti',1,0,true)}
 }
 // What the child does meanwhile: steps in, wraps both arms round as much yeti as possible, and is lifted off the snow.
 const mine={L:{p:V(),f:V(),n:V(),w:0},R:{p:V(),f:V(),n:V(),w:0}}
 function child(){
  if(!hug)return null;if(hug.walk>0){const [x,z]=hug.from,d=hypot(b.x-x,b.z-z)||1,v=min(1.5,.4+d);return {lock:true,vx:(b.x-x)/d*v,vz:(b.z-z)/d*v,slow:1}}const t=hug.time,k=smoothstep(t,0,.8),w=smoothstep(t,.55,1.25)*(1-smoothstep(t,TIME-.85,TIME-.2)),up=smoothstep(t,1.5,2.2)*(1-smoothstep(t,TIME-1.5,TIME-.9)),x=b.x+sin(hug.a)*REACH,z=b.z+cos(hug.a)*REACH,s=sin(hug.a),c=cos(hug.a),lift=.20*up
  for(const [n,m] of [['L',-1],['R',1]]){const h=mine[n];h.w=w;h.p.set(b.x+c*.34*m+s*.24,b.y+.98+lift+.03*m,b.z-s*.34*m+c*.24);h.f.set(-s*.8-c*.35*m,.12,-c*.8+s*.35*m);h.n.set(-c*m*.9-s*.2,0,s*m*.9-c*.2)}
  return {lock:true,vx:0,vz:0,slow:1,to:[lerp(hug.from[0],x,k),lerp(hug.from[1],z,k)],face:hug.a,lift:lift+.012*sin(t*5)*up,act:{add:{spine:[6*w,0,3*sin(t*2.2)*w],chest:[5*w,0,0],neck:[0,26*w,0],head:[-14*w,34*w,8*w],thighL:[7*up,0,3*up],thighR:[-5*up,0,-3*up],shinL:[16*up,0,0],shinR:[26*up,0,0]},addW:1,hands:mine},view:{yaw:hug.a+PI+(hug.side??=1)*1.18,pitch:-.05,distance:2.5,forward:.35}}
 }
 // Little hearts.
 const heartMap=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#ff5f7f';g.beginPath();g.moveTo(32,56);g.bezierCurveTo(-8,28,8,2,32,20);g.bezierCurveTo(56,2,72,28,32,56);g.fill();g.fillStyle='#ffffff80';g.beginPath();g.ellipse(20,20,6,4,-.7,0,7);g.fill();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})(),hearts=Array.from({length:12},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:heartMap,transparent:true,depthWrite:false,fog:false}));s.visible=false;s.userData.explorer=true;scene.add(s);return s});let nextHeart=0
 function puff(x,y,z){const s=hearts[nextHeart++%12];s.position.set(x,y,z);s.userData.age=0;s.userData.w=random()*6;s.visible=true}
 // ---- every frame: the pose, then the places hands and feet must be ----
 function draw(dt,t,p,far){
  for(const s of hearts)if(s.visible){const a=s.userData.age+=dt;s.position.y+=dt*.42;s.position.x+=sin(a*3+s.userData.w)*dt*.12;s.scale.setScalar(.17*smoothstep(a,0,.25)*(1-.4*a/2.2));s.material.opacity=1-smoothstep(a,1.3,2.2);if(a>2.2)s.visible=false}
  const together=p.selfie&&poseName==='with',mate=together?WITH[p.pose]||'pals':null,P=POSE[together?(mate==='ears'?'pals':mate):poseName]||POSE.idle,ears=together&&mate==='ears',crouch=together?.42:0,k=1-exp(-dt*(hug?4.5:5.5)),time=t*.001,breath=sin(time*1.5)
  wrap.position.set(b.x,b.y,b.z);wrap.rotation.set(0,b.angle,0)
  const walk=clamp(b.speed/.9,0,1),ph=step*PI,look=clamp(wrapAngle(atan2(p.x-b.x,p.z-b.z)-b.angle),-1,1)*(P.head&&poseName!=='shy'||together?0:1)
  drop=damp(drop,max(P.drop||0,crouch)+(p.jolt||0),5,dt)
  for(const n in B){const a=P[n]||POSE.idle[n]&&!P.hands&&poseName!=='sit'&&POSE.idle[n]||[0,0,0];e.set((a[0]||0)*D,(a[1]||0)*D,(a[2]||0)*D,'YXZ')
   if(n==='hips'){e.y+=.10*sin(ph)*walk;e.z+=.05*cos(ph)*walk}if(n==='chest'){e.x+=.012*breath;e.y-=.14*sin(ph)*walk;if(together)e.x+=.10}if(n==='neck')e.y+=look*.35;if(n==='head'){e.y+=look*.45;e.z+=.03*sin(time*.6);if(poseName==='shy')e.z+=.05*sin(time*1.3)}
   if(n==='upperarmL'&&walk)e.x+=.42*sin(ph)*walk;if(n==='upperarmR'&&walk)e.x-=.42*sin(ph)*walk;if(n==='forearmR'&&poseName==='wave'||n==='forearmR'&&mate==='wave')e.z+=.34*sin(time*8);if(P.fist&&/^fing/.test(n))e.z=(n.endsWith('L')?-1:1)*1.5;if(P===POSE.star&&/^upperarm/.test(n))e.z+=(n.endsWith('L')?1:-1)*.10*sin(time*7)
   if(n.startsWith('brow')){e.set(0,0,0)}if(n.startsWith('lid')){continue}
   Q[n].slerp(q.setFromEuler(e),k);B[n].quaternion.copy(Q[n])}
  const hop=P===POSE.star?.0:0;B.hips.position.copy(B.hips.userData.at);B.hips.position.y+=-drop+.018*abs(sin(ph))*walk+.006*breath+hop;if(P.legs==='sit')B.hips.position.z-=.10
  // Face.
  for(const n in face)face[n]=damp(face[n],hug?(POSE.hug.face[n]||0):(P.face?.[n]||0)+(chuckle>0&&n==='open'?.35*abs(sin(time*13)):0),9,dt);chuckle-=dt;for(const o of [mouth,teeth])for(const n in face)o.morphTargetInfluences[o.morphTargetDictionary[n]]=face[n]
  blink-=dt;if(blink<-.16)blink=1.6+random()*3.6;const shut=blink<0?sin(-blink/.16*PI):0;lid=damp(lid,P.lids||0,6,dt);wink=damp(wink,P.wink||0,9,dt);B.lidL.rotation.x=max(lid,shut*105,wink*105)*D;B.lidR.rotation.x=max(lid,shut*105)*D;brow=damp(brow,P.brows||0,7,dt);for(const n of ['L','R']){B['brow'+n].position.y=(B['brow'+n].userData.y??=B['brow'+n].position.y)+brow*.0018;B['brow'+n].rotation.z=(n==='L'?1:-1)*(poseName==='shy'||poseName==='peek'?-.28:0)}
  wrap.updateMatrixWorld(true)
  // Hands.
  const low=together&&P.hands?crouch-(P.drop||0):0;for(const [n,m] of [['L',1],['R',-1]]){const h=hands[n];let to=P.hands?.[n],w=to?1:0
   if(hug){const f=smoothstep(hug.time,.45,1.35)*(1-smoothstep(hug.time,TIME-.9,TIME-.1));to=null;w=f;va.set(b.x+sin(b.angle)*(REACH+.13)+cos(b.angle)*.10*m,b.y+.80+m*.09+.16*smoothstep(hug.time,1.5,2.2)*(1-smoothstep(hug.time,TIME-1.5,TIME-.9)),b.z+cos(b.angle)*(REACH+.13)-sin(b.angle)*.10*m)}
   else if(ears&&n==='L'){to=null;w=1;va.set(p.x,p.top+.02,p.z).addScaledVector(vb.set(sin(p.yaw),0,cos(p.yaw)),-.16)}
   else if(to)out([to[0],to[1]-low+(poseName==='shy'?.012*sin(time*3+m):0),to[2]],va)
   if(w){if(h.w<.03)h.p.copy(va);else h.p.lerp(va,1-exp(-9*dt))}h.w=damp(h.w,w,6,dt)
   // Elbows out and down; up for anything over his head.
   const high=h.p.y-b.y>1.7&&!(ears&&n==='L');out([m*(high?1.4:1.1),high?1.7:.4,high?.3:-.5],vc).sub(out([0,1.2,0],vd)).normalize();limb('upperarm'+n,'forearm'+n,'hand'+n,h.p,vc,h.w)
   // Fingers: straight up for ears and antlers, curled round the child in a hug.
   const turn=h.w>.1&&(ears&&n==='L'||P.palms||poseName==='peek'||poseName==='shy');if(turn&&!hug){const o=B['hand'+n];o.parent.getWorldQuaternion(q3);wrap.getWorldQuaternion(q2);e.set(0,poseName==='peek'||poseName==='shy'?m*-1.2:0,P.palms==='in'?m*-2.6:PI-(poseName==='shy'?m*.9:poseName==='peek'?m*.35:0),'YXZ');q.setFromEuler(e);o.quaternion.slerp(q3.invert().multiply(q2).multiply(q),h.w);if(ears&&n==='L')B['fingB'+n].rotation.set(0,0,-1.6)}
   else if(hug){const o=B['hand'+n];o.parent.getWorldQuaternion(q3);wrap.getWorldQuaternion(q2);q2.multiply(q.setFromAxisAngle(vd.set(0,0,1),-m*1.25)).multiply(q.setFromAxisAngle(vd.set(0,1,0),-m*PI/2));o.quaternion.slerp(q3.invert().multiply(q2),h.w);B['fingA'+n].rotation.z=B['fingB'+n].rotation.z=-m*.35*h.w}}
  // Feet: planted, or taking one slow step after the other.
  legMode=legMode.map((v,i)=>damp(v,P.legs===['sit','star','ballet'][i]?1:0,5,dt));const [sitting,starry,balance]=legMode
  if(walk>.02||feet.L.u<1||feet.R.u<1)step+=dt*(1.15+.55*b.speed)*(b.speed>.05||feet.L.u<1||feet.R.u<1?1:0)
  const pair=['L','R'];for(const [i,n] of pair.entries()){const f=feet[n],o=feet[pair[1-i]];stand(n,vc);vc.x+=sin(b.angle)*b.speed*.42;vc.z+=cos(b.angle)*b.speed*.42;vc.y=height(vc.x,vc.z)
   if(f.u>=1&&o.u>=1&&(hypot(vc.x-f.p.x,vc.z-f.p.z)>(b.speed>.15?.36:.11)||abs(wrapAngle(b.angle-f.yaw))>.5)){f.u=0;f.from.copy(f.p);f.y0=f.yaw}
   if(f.u<1){f.u=min(1,f.u+dt/(b.speed>1.5?.30:.42));const u=f.u*f.u*(3-2*f.u);f.p.lerpVectors(f.from,vc,u);f.p.y+=.13*sin(PI*f.u);f.yaw=f.y0+wrapAngle(b.angle-f.y0)*u;if(f.u>=1){f.p.y=vc.y;f.yaw=b.angle;if(area!==3||hypot(...local(f.p.x,f.p.z))>4.6)(p.firm?.(f.p.x,f.p.z)||press)(f.p.x,f.p.z,b.angle,n==='L'?1:-1,.085);if(far<18)sound.stomp?.(far)}}
   const m=n==='L'?1:-1;va.copy(f.p);va.y+=.115;if(sitting>.01)va.lerp(out([m*.30,.13,.62],vb),sitting);if(starry>.01)va.lerp(out([m*.36,.115+(m>0?.16+.05*sin(time*7):0),.0],vb),starry);if(balance>.01&&m>0)va.lerp(out([.62,.52+.03*sin(time*2),.05],vb),balance)
   out([m*(sitting>.5?.8:.25),1,sitting>.5?1:2],vb).sub(out([0,1,0],vd)).normalize();limb('thigh'+n,'shin'+n,'foot'+n,va,vb,1,.998)
   const o2=B['foot'+n];o2.parent.getWorldQuaternion(q3);e.set(-.9*sitting+(f.u<1?.35*sin(PI*f.u):0)+(m>0?balance*1.0:0),f.yaw,m>0?-.5*starry:0,'YXZ');o2.quaternion.copy(q3.invert()).multiply(q.setFromEuler(e))}
  wind.value.set(.02*sin(time*1.7),0,-.012*b.speed+.012*sin(time*2.3))
  wrap.visible=seen(b.x,b.y+1.1,b.z,1.7)&&(hypot(p.cx-b.x,p.cz-b.z)>.85||p.cy>b.y+2.4-drop);const range=seen.range(b.x,b.y+1.1,b.z)/1.6,every=range<9?1:range<18?2:4;shells.forEach((m,i)=>m.visible=(shells.length-1-i)%every===0);const hidden=area===3&&hypot(...local(b.x,b.z))<4.6;for(const m of shadow)m.visible=!hidden
 }
 return {data:b,wrap,home,ready:loaded,enter,update,canHug,start,child,laugh(){chuckle=1.2},get hugging(){return !!hug},get pose(){return poseName},prints,rig:()=>B,
  forget(){b.friend=b.met=false;heard=heard2=called=spotted=false;hug=null;try{localStorage.removeItem('frostpine-yeti')}catch{}},
  blocked:(x,z,pad=0)=>area===3&&(rockAt(x,z,0,pad)||false),near:(x,z)=>b.present&&!hug&&hypot(x-b.x,z-b.z)<.95,get roaming(){return roam},
  subject(){return b.present&&wrap.visible?{name:'Yeti',key:'yeti',x:b.x,z:b.z,y:b.y+1.32-drop,size:2.7}:null}}
}
