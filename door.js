// The cabin door. The room is far away from the chalet in the world, so the doorway holds a picture of what
// is on the other side, taken as the door starts to open and drawn from the right place. The camera moves up to
// the child's eyes on the threshold, and there the picture gives way to the real thing.
import * as T from 'three'
const {abs,hypot,sin,cos}=Math,{clamp,damp,smoothstep}=T.MathUtils
export const DOOR={0:{x:-10,z:-12.285,out:1},4:{x:2200,z:3.305,out:-1}},OTHER={0:4,4:0}
const SIZE={0:[1.30,2.24,.08],4:[1.02,2.07,0]},BACK=.35
export function doorway({scene,leaves,render,ready}){
 const views={},swing={0:0,4:0};let taken=false
 for(const a of [0,4]){
  const d=DOOR[a],o=DOOR[OTHER[a]],cam=new T.PerspectiveCamera(86,1.5,BACK+.24,760)
  // Where the child's eyes would be on the far side, a step before the threshold.
  cam.position.set(o.x,1.34,o.z+d.out*BACK);cam.rotation.set(-.06,d.out>0?0:Math.PI,0,'YXZ');cam.updateMatrixWorld()
  const view={cam,picture:null,frame(r){const size=r.getDrawingBufferSize(new T.Vector2()),wide=size.x/size.y;if(!view.picture||view.picture.image.width!==size.x||view.picture.image.height!==size.y){view.picture?.dispose();m.uniforms.uView.value=view.picture=new T.FramebufferTexture(size.x,size.y);view.picture.minFilter=view.picture.magFilter=T.LinearFilter}
   cam.aspect=wide;cam.fov=2*Math.atan(Math.max(.93,.8/wide))*57.2958;cam.updateProjectionMatrix();m.uniforms.uMatrix.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)}}
  const m=new T.ShaderMaterial({uniforms:{uView:{value:null},uMatrix:{value:new T.Matrix4()},uMove:{value:new T.Vector3(o.x-d.x,0,o.z-d.z)},uLow:{value:a?new T.Vector3(o.x-60,0,o.z-1):new T.Vector3(o.x-4.6,0,-2.95)},uHigh:{value:a?new T.Vector3(o.x+60,60,o.z+45):new T.Vector3(o.x+4.6,2.85,o.z+1)}},
   vertexShader:'uniform vec3 uMove;varying vec3 vAt,vEye;void main(){vec4 w=modelMatrix*vec4(position,1.);vAt=w.xyz+uMove;vEye=cameraPosition+uMove;gl_Position=projectionMatrix*viewMatrix*w;}',
   // Follow the line of sight to the walls and floor beyond, so the picture keeps its depth from wherever it is seen.
   fragmentShader:'uniform sampler2D uView;uniform mat4 uMatrix;uniform vec3 uLow,uHigh;varying vec3 vAt,vEye;void main(){vec3 d=normalize(vAt-vEye),t=max((uLow-vAt)/d,(uHigh-vAt)/d);vec3 hit=vAt+d*min(t.x,min(t.y,t.z));vec4 q=uMatrix*vec4(hit,1.);gl_FragColor=vec4(texture2D(uView,clamp(q.xy/q.w*.5+.5,.002,.998)).rgb,1.);}'})
  const plane=new T.Mesh(new T.PlaneGeometry(SIZE[a][0],SIZE[a][1]),m);plane.position.set(d.x,SIZE[a][2]+SIZE[a][1]/2,d.z);if(d.out<0)plane.rotation.y=Math.PI;plane.visible=false;plane.userData.explorer=true;scene.add(plane);views[a]=Object.assign(view,{plane})
 }
 const here=a=>DOOR[a],ahead=(a,x,z)=>here(a)?(z-here(a).z)*here(a).out:99
 const near=(a,x,z)=>here(a)?hypot(x-here(a).x,z-here(a).z):99
 return {views,
  // Swings the leaf; true while the way through is clear.
  update(area,x,z,vx,vz,dt){
   for(const a of [0,4])views[a].plane.visible=false
   if(!here(area)){swing[0]=swing[4]=0;taken=false;return}
   const d=here(area),far=near(area,x,z),coming=vz*d.out<-.25&&abs(x-d.x)<1.1+far*.4,open=ready(OTHER[area])&&(far<1.95&&coming||far<(swing[area]>.05?1.7:.55))
   if(open&&!taken){render(OTHER[area],views[area]);taken=true}if(!open&&swing[area]<.01)taken=false
   swing[area]=damp(swing[area],open?1:0,open?4.2:3.4,dt);const s=swing[area]<.004?0:swing[area]
   views[area].plane.visible=s>0;const leaf=leaves(area);if(leaf)leaf.rotation.y=-1.86*smoothstep(s,0,1)
  },
  // Where the handle is just now.
  grip:area=>{const l=here(area)&&leaves(area);if(!l||swing[area]<.01)return null;const s=area?-.89:1.17,c=cos(l.rotation.y),n=sin(l.rotation.y),out=area?-.07:.09,p=l.getWorldPosition(new T.Vector3());return {x:p.x+s*c+out*n,y:1.03,z:p.z-s*n+out*c,w:1-smoothstep(swing[area],.90,.99)}},
  passable:(area,x,z)=>{const d=here(area);return !!d&&swing[area]>.55&&abs(x-d.x)<.34&&ahead(area,x,z)<.75&&ahead(area,x,z)>-.5},
  // Walking up to an open door, a small nudge towards the middle of it.
  nudge(area,x,z,vz,dt){const d=here(area);if(!d||swing[area]<.05||vz*d.out>-.2||abs(x-d.x)>1.05||ahead(area,x,z)>1.9||ahead(area,x,z)<0)return 0;return clamp((d.x-x)*4,-1.1,1.1)*dt},
  // Over the threshold?
  through:(area,x,z,vz)=>{const d=here(area);return !!d&&swing[area]>.5&&abs(x-d.x)<.4&&ahead(area,x,z)<.25+abs(vz)*.045&&vz*d.out<0},
  move:area=>{const a=here(area),b=here(OTHER[area]);return [b.x-a.x,b.z-a.z]},
  // The door on the far side is found open, and falls shut behind the child.
  passed(area){swing[area]=1;swing[OTHER[area]]=0;taken=true;render(OTHER[area],views[area])},
  // How far the camera may stand back: 0 right at the threshold.
  room(area,x,z){const d=here(area);if(!d||swing[area]<.02&&near(area,x,z)>1)return 1;return abs(x-d.x)>1.1?1:Math.max(1-smoothstep(swing[area],.02,.4),smoothstep(abs(ahead(area,x,z)),.22,area?1.75:1.5))}
 }
}
