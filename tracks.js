// Prints that stay. The snow remembers 25 metres around the child in full depth; everything farther away is drawn as a
// flat mark that fades out exactly where the pressed one fades in, so no print ever appears or vanishes in view.
import * as T from 'three'
const {sin,cos,abs,max,hypot}=Math,MAX=LITE?500:1100
const SHAPE={yeti:0,boot:1,paw:2},SIZE={yeti:.62,boot:.36,paw:.16}
function atlas(){
 const c=document.createElement('canvas');c.width=384;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,384,128);g.fillStyle='#fff';const blob=(x,y,a,b,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()};g.filter='blur(2.5px)'
 blob(64,86,17,22);blob(64,62,25,22);[[-21,28,7.5],[-7,20,7.5],[7,19,7],[21,25,6.5]].forEach(([x,y,r])=>blob(64+x,y+4,r,r*1.25))
 blob(192,92,18,22);blob(192,48,21,30);blob(192,70,17,20)
 blob(320,78,24,21);[[-25,44],[-9,26],[9,26],[25,44]].forEach(([x,y])=>blob(320+x,y+6,10,13))
 const t=new T.CanvasTexture(c);t.anisotropy=8;return t}
export function tracks(scene,{field,height,light}){
 const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),info=new T.InstancedBufferAttribute(new Float32Array(MAX*2),2),geo=new T.InstancedBufferGeometry().copy(plane);geo.setAttribute('aInfo',info)
 // Multiplies what is already there, so it needs no light of its own: shadowed blue in the hollow, whatever the hour.
 const material=new T.ShaderMaterial({uniforms:{map:{value:atlas()},uCenter:field.uniforms.uCenter},transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`attribute vec2 aInfo;varying vec2 vUvs,vAt;varying float vA,vFar;void main(){vUvs=vec2((uv.x+aInfo.x)/3.,uv.y);vA=aInfo.y;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vAt=w.xz;vec4 m=viewMatrix*w;vFar=-m.z;gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform sampler2D map;uniform vec2 uCenter;varying vec2 vUvs,vAt;varying float vA,vFar;void main(){vec2 d=abs(vAt-uCenter);float out_=smoothstep(10.6,12.2,max(d.x,d.y)),a=texture2D(map,vUvs).r*vA*out_*(1.-smoothstep(38.,75.,vFar));if(a<.01)discard;gl_FragColor=vec4(mix(vec3(1.),${LITE?'vec3(.60,.70,.86)':'vec3(.36,.47,.70)'},a),1.);}`})
 const mesh=new T.InstancedMesh(geo,material,MAX);mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=-1;scene.add(mesh)
 const byArea=new Map(),o=new T.Object3D(),q=new T.Quaternion(),n=new T.Vector3(),UP=new T.Vector3(0,1,0);let list=[],dirty=true,faded=0
 const PRESS={
  boot(p){field.boot(p.x,p.z,p.a,p.deep)},
  paw(p){const s=sin(p.a),c=cos(p.a);field.press(p.x-s*.012,p.z-c*.012,p.x+s*.022,p.z+c*.022,.030,.027,p.deep,{edge:.015,rim:.024,pile:.45,cap:.02})},
  // Huge, bare and four-toed: heel, ball, toes, and the snow pushed up behind.
  yeti(p){const f=[sin(p.a),cos(p.a)],r=[cos(p.a),-sin(p.a)],d=p.deep,s=p.s;field.press(p.x-f[0]*.12,p.z-f[1]*.12,p.x+f[0]*.10,p.z+f[1]*.10,.095,.135,d,{edge:.05,rim:.05,pile:.5,cap:.05});for(let i=0;i<4;i++){const u=(i-1.5)*.066*s,v=.235-.012*i;field.press(p.x+f[0]*v+r[0]*u,p.z+f[1]*v+r[1]*u,p.x+f[0]*(v+.02)+r[0]*u,p.z+f[1]*(v+.02)+r[1]*u,.036,.032,d*.8,{edge:.02,rim:.02,pile:.3,cap:.03})}}}
 function add(kind,x,z,a,{s=1,deep=.04,stay=false,pressed=false}={}){const p={kind,x,z,a,s,deep,stay,pressed,life:1};if(!pressed&&field.covers(x,z)){PRESS[kind](p);p.pressed=true}list.push(p);if(list.length>MAX){const i=list.findIndex(p=>!p.stay);list.splice(i<0?0:i,1)}dirty=true;return p}
 function enter(area,d=null){const carry=d?list.filter(p=>field.covers(p.x+d.x,p.z+d.z)).map(p=>({...p,x:p.x+d.x,z:p.z+d.z,stay:false})):[];if(!byArea.has(area))byArea.set(area,[]);list=byArea.get(area);for(const p of list)p.pressed=false;list.push(...carry);while(list.length>MAX)list.shift();dirty=true}
 function update(dt,fill){
  if(fill>0){faded+=dt;if(faded>.5){const k=Math.exp(-fill*faded);faded=0;for(let i=list.length;i--;){const p=list[i];p.life*=k;if(p.life<.06&&!p.stay)list.splice(i,1)}dirty=true}}
  // Ready before they can be seen: the moment the snow around the child reaches them.
  for(const p of list){const on=field.covers(p.x,p.z);if(on&&!p.pressed){PRESS[p.kind](p);p.pressed=true;if(p.stay)p.life=1}else if(!on&&p.pressed)p.pressed=false}
  if(!dirty)return;dirty=false;mesh.count=list.length
  list.forEach((p,i)=>{const k=SIZE[p.kind],e=.2;n.set(height(p.x-e,p.z)-height(p.x+e,p.z),2*e,height(p.x,p.z-e)-height(p.x,p.z+e)).normalize();o.position.set(p.x,height(p.x,p.z)+.012,p.z);o.quaternion.setFromUnitVectors(UP,n).multiply(q.setFromAxisAngle(UP,p.a+Math.PI));o.scale.set(k*(p.s<0?-1:1),1,k);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);info.setXY(i,SHAPE[p.kind],Math.min(1,p.life*(p.stay?1:1))*.9)})
  mesh.instanceMatrix.needsUpdate=true;info.needsUpdate=true
 }
 return {add,enter,update,mesh,clear(area){byArea.set(area,[])},get list(){return list},show(v){mesh.visible=v}}
}
