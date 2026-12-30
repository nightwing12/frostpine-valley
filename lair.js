// The yeti's cave: a dome of boulders with a lamp-lit den inside, off the forest trail.
import * as T from 'three'
import {batch} from './models.js'
import {smooth,chisel,weathered} from './stone.js'
import {LAIR} from './woods.js'
const {clamp,smoothstep}=T.MathUtils,{sin,cos,hypot,atan2,PI,min,max,abs,sqrt}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const F=[sin(LAIR.a),cos(LAIR.a)],R=[cos(LAIR.a),-sin(LAIR.a)]     // out of the mouth, and to its side
export const spot=(side,ahead)=>[LAIR.x+F[0]*ahead+R[0]*side,LAIR.z+F[1]*ahead+R[1]*side],local=(x,z)=>{const u=x-LAIR.x,v=z-LAIR.z;return [u*R[0]+v*R[1],u*F[0]+v*F[1]]}
const IN=[4.35,4.1,4.0],OUT=[6.0,5.9,5.2],DOOR=[1.50,2.72]              // half width, half depth, height; and the clear opening

// What is really there: every rock face, seen from above in five layers, turned into a map of how far the nearest rock is.
const LAYERS=[.22,.9,1.5,2.1,2.7,3.3],CELL=.08,SPAN=7.6,W=Math.ceil(SPAN*2/CELL)
function survey(group,list){
 const maps=LAYERS.slice(1).map(()=>new Float32Array(W*W).fill(1e6)),a=V(),b=V(),c=V(),u=V(),v=V()
 for(const o of list){o.updateMatrix();const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count;for(let i=0;i<n;i+=3){const at=(t,k)=>t.fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(o.matrix);at(a,0);at(b,1);at(c,2);u.subVectors(b,a);v.subVectors(c,a);const s=max(1,Math.ceil(max(u.length(),v.length(),b.distanceTo(c))/(CELL*.8)));for(let j=0;j<=s;j++)for(let k=0;k<=s-j;k++){const x=a.x+(u.x*j+v.x*k)/s,y=a.y+(u.y*j+v.y*k)/s,z=a.z+(u.z*j+v.z*k)/s;if(y<LAYERS[0]||y>=LAYERS.at(-1))continue;let l=0;while(y>=LAYERS[l+1])l++;const e=Math.floor((x+SPAN)/CELL),f=Math.floor((z+SPAN)/CELL);if(e>=0&&f>=0&&e<W&&f<W)maps[l][f*W+e]=0}}}
 // Exact distances, one axis at a time.
 const f=new Float32Array(W),d=new Float32Array(W),hull=new Int32Array(W),z=new Float32Array(W+1)
 const pass=(get,set)=>{for(let q=0;q<W;q++)f[q]=get(q);let k=0;hull[0]=0;z[0]=-1e9;z[1]=1e9;for(let q=1;q<W;q++){let s;do{const r=hull[k];s=(f[q]+q*q-f[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;hull[k]=q;z[k]=s;z[k+1]=1e9}k=0;for(let q=0;q<W;q++){while(z[k+1]<q)k++;const r=hull[k];d[q]=(q-r)*(q-r)+f[r]}for(let q=0;q<W;q++)set(q,d[q])}
 for(const m of maps){for(let x=0;x<W;x++)pass(q=>m[q*W+x],(q,v)=>m[q*W+x]=v);for(let y=0;y<W;y++)pass(q=>m[y*W+q],(q,v)=>m[y*W+q]=v);for(let i=0;i<m.length;i++)m[i]=Math.sqrt(m[i])*CELL}
 return (x,z,lo,hi)=>{const e=Math.floor((x+SPAN)/CELL),g=Math.floor((z+SPAN)/CELL);if(e<0||g<0||e>=W||g>=W)return 9;let best=9;for(let l=0;l<maps.length;l++)if(hi>LAYERS[l]&&lo<LAYERS[l+1])best=min(best,maps[l][g*W+e]);return best}
}
// ---- the cave ----
export function cavern(scene,{height,noise}){
 const group=new T.Group();scene.add(group);const y0=height(LAIR.x,LAIR.z);group.position.set(LAIR.x,y0,LAIR.z);group.rotation.y=LAIR.a;group.visible=false
 const rock=weathered(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.93,side:T.DoubleSide,shadowSide:T.DoubleSide})),dim=weathered(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.90,envMapIntensity:.30,side:T.DoubleSide}),{snow:0}),add=(g,m,x=0,y=0,z=0)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;group.add(a);return a}
 const n3=(x,y,z)=>noise(x+y*.37,z-y*.61)-.5,lin=c=>new T.Color(c),stone=lin(0x69727d),dark=lin(0x4a525d),ice=lin(0x7fa6c9),c=new T.Color()
 // Broad colour from the shape; the fine work and the snow are in stone.js.
 function paint(g,{inside=false}={}){g=smooth(g);const p=g.attributes.position,out=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);c.copy(stone).lerp(dark,clamp(.5+1.3*n3(x*.9,y*2.4,z*.9),0,1)).multiplyScalar((.95+.3*noise(x*1.4+y,z*1.3))*(.62+.38*smoothstep(y,-.1,.9)));if(inside)c.lerp(ice,.12+.20*smoothstep(y,.4,2.6)).multiplyScalar(.70+.25*smoothstep(z,-1,3));out.set([c.r,c.g,c.b],i*3)}g.setAttribute('color',new T.BufferAttribute(out,3));return g}
 function dome([w,d,h],inside){
  const A=inside?LITE?84:128:LITE?80:112,E=inside?LITE?24:36:LITE?24:34,pos=[],idx=[]
  for(let j=0;j<=E;j++)for(let i=0;i<=A;i++){const a=i/A*2*PI,e=j/E*PI/2,q=Math.pow(cos(e),inside?.55:.72),x=sin(a)*q,z=cos(a)*q,y=sin(e),k=inside?1+.26*n3(x*2.6+5,y*2.6,z*2.6)+.13*n3(x*6,y*6,z*6):max(.92,1.03+.34*n3(x*1.7+2,y*1.6,z*1.7+7)+.22*n3(x*4.1,y*3.4,z*4.3+3)+.09*n3(x*9,y*8,z*9));pos.push(x*w*k,(y*h*(inside?min(k,1.03+.02*n3(x*5,1,z*5)):.86+.14*k+.12*n3(x*2.2,1,z*2.2+4)))-(j?0:.7),z*d*k)}
  const W=A+1,cut=(...v)=>v.every(k=>pos[k*3+2]>d*.38&&Math.pow(abs(pos[k*3])/(DOOR[0]+.62),3)+Math.pow(max(0,pos[k*3+1])/(DOOR[1]+.56),3)<1)
  for(let j=0;j<E;j++)for(let i=0;i<A;i++){const a=j*W+i,b=a+1,e=a+W,f=e+1;if(cut(a,b,e,f))continue;idx.push(...(inside?[a,e,b,b,e,f]:[a,b,e,b,f,e]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);return paint(g,{inside})}
 add(dome(OUT,false),rock);add(dome(IN,true),dim).castShadow=false
 const boulder=(r,seed,sx=1,sy=1,sz=1)=>chisel(new T.IcosahedronGeometry(r,LITE?3:7),r,seed,{depth:.90,noise:(x,y,z)=>.30*n3(x*1.5+seed,y*1.5,z*1.5+seed*2)+.12*n3(x*4+seed,y*4,z*4)}).scale(sx,sy,sz)
 // The mouth: two rings of boulders that lean on each other.
 let s=3;for(const [z,out] of [[3.75,0],[4.65,.06],[5.55,.24]])for(let i=0;i<=16;i++){const t=i/16*PI,r=.66+.14*sin(s*2.3);s+=1.7;const k=Math.pow(Math.pow(abs(cos(t)),3)+Math.pow(max(0,sin(t)),3),-1/3),x=cos(t)*k*(DOOR[0]+r*1.18+out),y=max(0,sin(t))*k*(DOOR[1]+r*1.18+out*.6)-.10*(1-sin(t));const g=boulder(r,s,1,1,1.12);g.translate(x,y,z-.35*abs(cos(t))*(out>.2?1:0)+.10*sin(s));add(paint(g),rock)}
 for(const [x,z,r] of [[-5.6,3.2,1.0],[-6.4,.2,.85],[5.9,2.2,1.1],[6.5,-1.1,.7],[4.3,5.3,.62],[-4.1,5.8,.48],[0,-6.0,1.05],[-4.1,-4.8,.9],[4.4,-4.7,1.0]])add(paint(boulder(r,x+z,1.15,.8,1).translate(x,r*.25+height(LAIR.x+R[0]*x+F[0]*z,LAIR.z+R[1]*x+F[1]*z)-y0,z)),rock)
 // Icicles along the brow.
 const spike=new T.ConeGeometry(.045,.5,7).translate(0,-.25,0),glass=new T.MeshStandardMaterial({color:0xcfe6f7,roughness:.12,metalness:.05,transparent:true,opacity:.82}),teeth=new T.InstancedMesh(spike,glass,15),m4=new T.Matrix4();for(let i=0;i<15;i++){const u=(i/14*2-1)*1.35,k=(.32+.9*noise(i*3.3,1))*(.45+.75*abs(u));teeth.setMatrixAt(i,m4.compose(V(u,DOOR[1]+.16-.16*u*u,5.45+.1*sin(i*4)),new T.Quaternion(),V(.8+.4*k,k,.8+.4*k)))}group.add(teeth)
 // Trodden floor, darker than the snow outside.
 {const g=new T.RingGeometry(.001,4.7,56,LITE?12:18).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const [x,z]=[p.getX(i),p.getZ(i)];p.setY(i,height(LAIR.x+R[0]*x+F[0]*z,LAIR.z+R[1]*x+F[1]*z)-y0+.055-.13*smoothstep(hypot(x,z),4.0,4.7))}g.computeVertexNormals();const f=add(g,weathered(new T.MeshStandardMaterial({color:0x7a746c,roughness:.98,envMapIntensity:.45}),{ground:true,snow:0}));f.castShadow=false}
 // His nest of fir boughs.
 const bough=new T.InstancedMesh(new T.CylinderGeometry(.012,.022,.95,5),new T.MeshStandardMaterial({color:0xffffff,roughness:1,envMapIntensity:.5}),LITE?130:300);for(let i=0;i<bough.count;i++){const a=i*2.399,r=.45+.62*sqrt(noise(i*1.7,3)),o=new T.Object3D();o.position.set(sin(a)*r*1.12,.10+.20*smoothstep(r,.4,1.0)+.07*noise(i,9),-2.25+cos(a)*r*.9);o.rotation.set(PI/2+.4*(noise(i,5)-.5),a+PI/2+.9*(noise(i,7)-.5),0,'YXZ');o.updateMatrix();bough.setMatrixAt(i,o.matrix);bough.setColorAt(i,c.set(i%4?0x2f4a34:0x6b5136).multiplyScalar(.7+.7*noise(i*2.1,2)))}bough.castShadow=bough.receiveShadow=true;group.add(bough)
 // Ice crystals that hold the light.
 const glow=new T.MeshStandardMaterial({color:0x6fc3f2,emissive:0x2f9fe0,emissiveIntensity:1.1,roughness:.08,flatShading:true,transparent:true,opacity:.92});for(const [x,z,k] of [[-3.25,-1.2,1.15],[3.1,-1.7,1.0],[-2.5,-2.75,.85],[3.4,.9,.7]])for(let i=0;i<5;i++){const h=(.35+.55*noise(i*3+x,z))*k,g=new T.CylinderGeometry(.0,.075*k,h*.35,6).translate(0,h*.83,0),b=new T.CylinderGeometry(.075*k,.085*k,h*.66,6).translate(0,h*.33,0);for(const q of [g,b]){const a=add(q,glow,x+.13*(i-2)*k,0,z+.10*sin(i*4));a.rotation.set(.35*sin(i*2.1),0,-.30*(i-2)*.7);a.castShadow=false}}
 // A washing line of lost mittens, socks and hats. Nobody knows how he gets them.
 const rope=new T.CatmullRomCurve3([V(-3.65,2.62,-1.5),V(-1.5,2.40,-2.8),V(.8,2.38,-3.0),V(3.35,2.66,-1.9)]);add(new T.TubeGeometry(rope,40,.008,5),new T.MeshStandardMaterial({color:0x9b8461,roughness:1})).castShadow=false
 const mitten=new T.Shape();mitten.moveTo(-.055,0);mitten.lineTo(.055,0);mitten.lineTo(.062,-.12);mitten.bezierCurveTo(.12,-.10,.15,-.17,.115,-.20);mitten.bezierCurveTo(.09,-.22,.075,-.20,.066,-.18);mitten.bezierCurveTo(.07,-.31,-.075,-.31,-.066,-.16);mitten.closePath()
 const sock=new T.Shape();sock.moveTo(-.045,0);sock.lineTo(.045,0);sock.lineTo(.045,-.20);sock.bezierCurveTo(.05,-.24,.17,-.24,.16,-.29);sock.bezierCurveTo(.15,-.33,-.02,-.34,-.045,-.27);sock.closePath()
 const hat=new T.Shape();hat.moveTo(-.12,-.26);hat.lineTo(.12,-.26);hat.lineTo(.115,-.19);hat.bezierCurveTo(.12,-.02,-.12,-.02,-.115,-.19);hat.closePath()
 const geo=[mitten,sock,hat].map(s=>new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:true,bevelSize:.016,bevelThickness:.016,bevelSegments:3,curveSegments:10})),hung=[];[[0,0xc22a30],[1,0xe0a52c],[0,0x2b8c8f],[2,0x3b57a8],[1,0x4e8a3a],[0,0xc9507f],[2,0xd9871c],[0,0xc22a30]].forEach(([k,color],i)=>{const u=.10+i*.115,p=rope.getPoint(u),t=rope.getTangent(u),a=add(geo[k],new T.MeshStandardMaterial({color,roughness:.95,envMapIntensity:.6}),p.x,p.y,p.z);a.rotation.y=atan2(-t.z,t.x);a.scale.setScalar(1.15);a.castShadow=false;hung.push(a)})
 // A neat stack of snowballs, for guests.
 const ball=new T.IcosahedronGeometry(.085,3),white=new T.MeshStandardMaterial({color:0xe6eef8,roughness:.95,envMapIntensity:.6});for(const [x,y,z] of [[0,0,0],[.17,0,0],[.085,0,.15],[-.085,0,.15],[.255,0,.15],[.17,0,.29],[0,0,.29],[.085,.14,.09],[0,.14,.21],[.17,.14,.21],[.085,.27,.17]])add(ball,white,2.45+x,.11+y,1.5+z)
 const stone3=group.children.filter(o=>o.isMesh&&(o.material===rock||o.material===dim)),gap=survey(group,stone3);for(const h of hung)h.userData.flex=true;glow.transparent=false;batch(group)
 return {group,y0,gap,sway(t){hung.forEach((h,i)=>h.rotation.z=.05*sin(t*.0012+i*1.3))}}
}
// Is there rock within r of here, between two heights above the floor? Used by feet, animals, the yeti and the camera.
let den=null;export const setDen=d=>den=d
export function rockAt(x,z,lo=.25,r=.24,hi=lo+.05){if(!den||hypot(x-LAIR.x,z-LAIR.z)>7.4)return false;const [u,v]=local(x,z);if(lo>3.3)return hypot(u/OUT[0],v/OUT[1])<1&&lo<OUT[2]+.2;return den.gap(u,v,lo,hi)<r}
export const inDen=(x,z)=>{const [u,v]=local(x,z);return hypot(u/4.3,v/4.1)<1}
