// Deformable snow. A scrolling depth map stores how far the surface has been pressed (or
// piled) in metres. A dense mesh around the explorer displaces it; farther out it is shaded only.
import * as T from 'three'
import {SUN_DIR} from './look.js'
const T_=LITE?1:2,N=1024,CELL=.025,HALF=LITE?96:144          // 25.6 m of memory, 7.2 m of real geometry
const mod=(a,n)=>((a%n)+n)%n
const GLSL=`
uniform sampler2D uPress,uGround,uSilhouette;uniform vec2 uCenter,uOrigin;uniform vec4 uGrid;uniform vec2 uShift;uniform mat4 uSun;uniform vec3 uSunTint;
float pressAt(ivec2 p){return texelFetch(uPress,ivec2(p.x&${N-1},p.y&${N-1}),0).r;}
float press(vec2 w){vec2 g=w/${CELL};ivec2 i=ivec2(floor(g));vec2 f=fract(g);return mix(mix(pressAt(i),pressAt(i+ivec2(1,0)),f.x),mix(pressAt(i+ivec2(0,1)),pressAt(i+ivec2(1,1)),f.x),f.y);}
float within(vec2 w){vec2 d=abs(w-uCenter);return 1.-smoothstep(11.,12.4,max(d.x,d.y));}
`
export function snowfield(renderer,scene,base){
 const depth=new Float32Array(N*N),map=new T.DataTexture(depth,N,N,T.RedFormat,T.FloatType)
 map.needsUpdate=true
 const uniforms={uPress:{value:map},uGround:{value:null},uSilhouette:{value:null},uCenter:{value:new T.Vector2()},uOrigin:{value:new T.Vector2()},uGrid:{value:new T.Vector4(1,1,1,0)},uShift:{value:new T.Vector2()},uSun:{value:new T.Matrix4()},uSunTint:{value:new T.Color(.33,.42,.62)}}
 let ci=0,cj=0,dirtyLo=N,dirtyHi=-1
 const grounds=new Map()

 function dress(material,patch){
  const before=material.onBeforeCompile
  material.onBeforeCompile=(shader,r)=>{
   before?.call(material,shader,r);Object.assign(shader.uniforms,uniforms)
   let v=shader.vertexShader,f=shader.fragmentShader
   v=v.replace('#include <common>','#include <common>\nvarying vec3 vSnow;'+(patch?GLSL+`
    vec4 node(ivec2 p){return texelFetch(uGround,clamp(p,ivec2(0),ivec2(int(uGrid.y),int(uGrid.w))),0);}
    vec4 land(vec2 w){vec2 g=(w-uOrigin)*uGrid.x;ivec2 i=ivec2(floor(g));vec2 k=fract(g);vec4 b=node(i+ivec2(1,0)),c=node(i+ivec2(0,1));
     // Same two triangles per cell as the hillside mesh, or cracks open along the edge of the patch.
     bool low=k.x+k.y<1.;vec4 a=node(low?i:i+ivec2(1,1));if(!low)k=1.-k.yx;return a+(low?b-a:c-a)*(low?k.x:k.y)+(low?c-a:b-a)*(low?k.y:k.x);}`:''))
   if(patch){
    v=v.replace('#include <uv_vertex>','').replace('#include <beginnormal_vertex>',`vec2 snowXZ=position.xz+uCenter;vec4 snowL=land(snowXZ);vec3 objectNormal=normalize(vec3(snowL.y,1.,snowL.z));`)
    v=v.replace('#include <begin_vertex>',`float rim=max(abs(position.x),abs(position.z));vec3 transformed=vec3(snowXZ.x,snowL.x+press(snowXZ)*(1.-smoothstep(${(HALF*CELL-.85).toFixed(2)},${(HALF*CELL-.27).toFixed(2)},rim)),snowXZ.y);
     vec2 snowUV=vec2((snowXZ.x-uOrigin.x)/uGrid.z,1.-(snowXZ.y-uOrigin.y)/uGrid.z)+uShift;
     vMapUv=(mapTransform*vec3(snowUV,1.)).xy;vNormalMapUv=(normalMapTransform*vec3(snowUV,1.)).xy;vRoughnessMapUv=(roughnessMapTransform*vec3(snowUV,1.)).xy;`)
   }
   v=v.replace('#include <project_vertex>','#include <project_vertex>\nvSnow=(modelMatrix*vec4(transformed,1.)).xyz;')
   f=f.replace('#include <common>','#include <common>\nvarying vec3 vSnow;'+GLSL+`
    float snowGrain(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);
     #define H(a) fract(sin(dot(a,vec2(127.1,311.7)))*43758.55)
     return mix(mix(H(i),H(i+vec2(1,0)),q.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),q.x),q.y);}`)
   f=f.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    ${patch?'':`{vec2 d=abs(vSnow.xz-uCenter);if(max(d.x,d.y)<${(HALF*CELL-.25).toFixed(3)})discard;}`}
    float snowNear=within(vSnow.xz),snowD=0.,snowO=0.;vec2 snowG=vec2(0.);
    if(snowNear>0.){float e=${CELL};snowD=press(vSnow.xz);float a=press(vSnow.xz+vec2(e,0.)),b=press(vSnow.xz-vec2(e,0.)),c=press(vSnow.xz+vec2(0.,e)),d=press(vSnow.xz-vec2(0.,e));
     snowG=vec2(a-b,c-d)/(2.*e);
     float worked=smoothstep(.004,.03,abs(snowD)+.02*length(snowG));
     snowG+=worked*.62*(vec2(snowGrain(vSnow.xz*62.),snowGrain(vSnow.zx*62.+9.))-.5)${LITE?'':'+worked*.4*(vec2(snowGrain(vSnow.xz*23.),snowGrain(vSnow.zx*23.+5.))-.5)'};
     ${LITE?'':`float r=.085;float wide=(press(vSnow.xz+vec2(r,0.))+press(vSnow.xz-vec2(r,0.))+press(vSnow.xz+vec2(0.,r))+press(vSnow.xz-vec2(0.,r)))*.25;
     snowO=clamp((wide-snowD)*7.+max(0.,-snowD)*1.1,0.,.62)*snowNear;`}${LITE?'snowO=clamp(max(0.,-snowD)*5.,0.,.5)*snowNear;':''}snowG*=snowNear;}
    // Low ridges combed by the wind, at two sizes, seen best where the sun rakes across them.
    ${LITE?'':`{float far=length(vViewPosition);vec2 w=mat2(.83,.56,-.56,.83)*vSnow.xz;w.x+=1.3*snowGrain(vSnow.xz*.35);float e=.05,fade=1.-smoothstep(18.,75.,far);
     #define RIDGE(p) (snowGrain((p)*vec2(1.15,.26))*.115+snowGrain((p)*vec2(4.6,1.1)+17.)*.030)
     float h=RIDGE(w);vec2 g=vec2(RIDGE(w+vec2(e,0.))-h,RIDGE(w+vec2(0.,e))-h)/e;snowG+=(g*mat2(.83,.56,-.56,.83))*.62*fade*(1.-smoothstep(.01,.05,abs(snowD)));}`}`)
   f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal-(viewMatrix*vec4(snowG.x,0.,snowG.y,0.)).xyz);`)
   f=f.replace('#include <opaque_fragment>',`
    float sunlit=clamp(dot(reflectedLight.directDiffuse,vec3(.6)),0.,1.);
    outgoingLight*=mix(vec3(1.),vec3(.42,.56,.80),snowO);
    // Light that has wandered through the snow comes back out blue where it is thin or shaded.
    outgoingLight+=uLit*vec3(.010,.030,.065)*(1.-sunlit)*(1.+2.*snowO);
    // Ice crystals: each tiny cell holds one mirror, and flashes when it happens to face halfway to the sun.
    if(${LITE?'length(vViewPosition)<14.&&sunlit>.1':'true'}){vec3 V=cameraPosition-vSnow;float q=length(V),lod=log2(max(q,.6)*1.15),fl=floor(lod);vec3 H=normalize(V/q+SUNWARD);float s=0.;
     for(int k=0;k<${LITE?1:2};k++){vec2 p=vSnow.xz*(${LITE?170:210}./exp2(fl+float(k))),i=floor(p);vec3 r=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9))))*43758.5);vec3 n=normalize(vec3((r.x-.5)*2.4,1.,(r.y-.5)*2.4));float d=length(fract(p)-.5);s+=pow(max(dot(n,H),0.),420.)*smoothstep(.5,.1,d)*(.4+r.z)*(k==0?${LITE?'1.':'1.-fract(lod)'}:fract(lod));}
     outgoingLight+=vec3(1.,.93,.84)*s*9.*sunlit*(1.-smoothstep(16.,42.,q));}
    {vec4 s=uSun*vec4(vSnow,1.);vec2 q=s.xy*.5+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&s.z>-1.){float k=0.;float w=mix(.004,.011,clamp(s.z*.5+.5,0.,1.));for(int i=-${T_};i<=${T_};i++)for(int j=-${T_};j<=${T_};j++)k+=texture2D(uSilhouette,q+vec2(i,j)*w*${LITE?'1.1':'.6'}).r;outgoingLight*=mix(vec3(1.),uSunTint,smoothstep(0.,.12,uLit.g)*k/${LITE?'9':'25'}.*smoothstep(.08,.4,sunlit));}}
    #include <opaque_fragment>`)
   shader.vertexShader=v;shader.fragmentShader=f.replace('SUNWARD',`vec3(${SUN_DIR.toArray().map(v=>v.toFixed(5))})`)
  }
  material.customProgramCacheKey=()=>'snow'+patch
  return material
 }
 const patchMaterial=base.clone();patchMaterial.onBeforeCompile=base.onBeforeCompile
 dress(base,false);dress(patchMaterial,true)
 const geometry=new T.BufferGeometry(),pos=[],index=[],EACH=LITE?2:1,w=HALF*2/EACH+1 // a phone keeps every second corner; the shading still has them all
 for(let j=0;j<w;j++)for(let i=0;i<w;i++)pos.push((i*EACH-HALF)*CELL,0,(j*EACH-HALF)*CELL)
 for(let j=0;j<w-1;j++)for(let i=0;i<w-1;i++){const p=j*w+i;index.push(p,p+w,p+1,p+1,p+w,p+w+1)}
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));geometry.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(w*w*2),2));geometry.setIndex(index)
 const patch=new T.Mesh(geometry,patchMaterial);patch.frustumCulled=false;patch.receiveShadow=true;scene.add(patch)

 // Registers a square ground lattice so the patch follows exactly the same surface.
 function land(name,mesh,width,depth,nx,nz,x0,z0,shift=[0,0]){
  const p=mesh.geometry.attributes.position,m=mesh.geometry.attributes.normal,data=new Float32Array((nx+1)*(nz+1)*4)
  for(let i=0;i<p.count;i++){const ny=m.getY(i);data.set([p.getY(i),m.getX(i)/ny,m.getZ(i)/ny,0],i*4)}
  const t=new T.DataTexture(data,nx+1,nz+1,T.RGBAFormat,T.FloatType);t.needsUpdate=true
  grounds.set(name,{t,origin:new T.Vector2(x0,z0),grid:new T.Vector4(nx/width,nx,110,nz),shift})
 }
 // Sends the heights to the graphics card ahead of time.
 const warm=name=>renderer.initTexture(grounds.get(name).t)
 function use(name,keep=false){const g=grounds.get(name);uniforms.uGround.value=g.t;uniforms.uOrigin.value.copy(g.origin);uniforms.uGrid.value.copy(g.grid);uniforms.uShift.value.set(...g.shift);if(!keep)clear()}
 // Moves everything pressed so far along with the child, into the next area.
 function carry(dx,dz){
  const di=Math.round(dx/CELL),dj=Math.round(dz/CELL),old=depth.slice(),k=mod(di,N);ci+=di;cj+=dj
  for(let j=0;j<N;j++){const from=j*N,to=mod(j+dj,N)*N;depth.set(old.subarray(from,from+N-k),to+k);depth.set(old.subarray(from+N-k,from+N),to)}
  dirtyLo=0;dirtyHi=N-1
 }
 function clear(){depth.fill(0);dirtyLo=0;dirtyHi=N-1}
 function wipe(i0,i1,j0,j1){for(let j=j0;j<j1;j++){const r=mod(j,N)*N;for(let i=i0;i<i1;i++)depth[r+mod(i,N)]=0}dirtyLo=0;dirtyHi=N-1}
 function follow(x,z){
  // Memory scrolls in 1.6 m steps; fresh snow is revealed on the far side.
  const S=64,i=Math.round(x/CELL/S)*S,j=Math.round(z/CELL/S)*S,h=N/2
  if(Math.abs(i-ci)>=N||Math.abs(j-cj)>=N)clear()
  else{
   if(i>ci)wipe(ci+h,i+h,j-h,j+h);else if(i<ci)wipe(i-h,ci-h,j-h,j+h)
   if(j>cj)wipe(i-h,i+h,cj+h,j+h);else if(j<cj)wipe(i-h,i+h,j-h,cj-h)
  }
  ci=i;cj=j
  uniforms.uCenter.value.set(Math.round(x/CELL/4)*4*CELL,Math.round(z/CELL/4)*4*CELL)
 }
 function flush(){
  if(dirtyHi<dirtyLo)return
  // three.js ranges assume RGBA data, so changed rows of this one-channel map go up directly.
  const gl=renderer.getContext(),t=renderer.properties.get(map).__webglTexture
  if(!t)map.needsUpdate=true
  else{
   renderer.state.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0)
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,dirtyLo,N,dirtyHi-dirtyLo+1,gl.RED,gl.FLOAT,depth,dirtyLo*N)
  }
  dirtyLo=N;dirtyHi=-1
 }
 const hash=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v)}
 // Presses a tapered capsule. Displaced volume (less what compacts) is heaped just outside it.
 const ring=[]
 function press(ax,az,bx,bz,ra,rb,down,{edge=.03,rim=.05,pile=.45,cap=.07,tread=0,dirX=0,dirZ=0}={}){
  const m=Math.max(ra,rb)+rim*2.2,i0=Math.floor((Math.min(ax,bx)-m)/CELL),i1=Math.ceil((Math.max(ax,bx)+m)/CELL),j0=Math.floor((Math.min(az,bz)-m)/CELL),j1=Math.ceil((Math.max(az,bz)+m)/CELL)
  if(i1<ci-N/2+2||i0>ci+N/2-2||j1<cj-N/2+2||j0>cj+N/2-2)return
  const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz+1e-9;let moved=0,weight=0;ring.length=0
  for(let j=j0;j<=j1;j++){const r=mod(j,N)*N;for(let i=i0;i<=i1;i++){
   const px=i*CELL-ax,pz=j*CELL-az,u=Math.min(1,Math.max(0,(px*dx+pz*dz)/l)),qx=px-u*dx,qz=pz-u*dz,d=Math.hypot(qx,qz)-(ra+(rb-ra)*u),k=r+mod(i,N)
   if(d<0){
    const q=Math.min(1,-d/edge),shape=Math.sqrt(q*(2-q));let to=-down*shape
    if(tread&&q>=.6){const along=(px*dx+pz*dz)/Math.sqrt(l);to+=tread*(mod(along,.036)<.014?1:0)}
    if(to<depth[k]){moved+=depth[k]-to;depth[k]=to}
   }else if(d<rim*2.2){
    const lead=dirX||dirZ?Math.max(.15,1+1.1*(qx*dirX+qz*dirZ)/(Math.hypot(qx,qz)+1e-6)):1
    const g=Math.exp(-((d-rim*.35)**2)/(rim*rim*.5))*(.55+.9*hash(i>>1,j>>1))*lead;ring.push(k,g);weight+=g
   }
  }}
  if(moved>0&&weight>0){const e=moved*pile/weight;for(let n=0;n<ring.length;n+=2){const k=ring[n],top=cap*(.6+.6*hash(k,7));if(depth[k]<top)depth[k]=Math.min(top,depth[k]+e*ring[n+1])}}
  const lo=mod(j0,N),hi=mod(j1,N);if(lo<=hi){dirtyLo=Math.min(dirtyLo,lo);dirtyHi=Math.max(dirtyHi,hi)}else{dirtyLo=0;dirtyHi=N-1}
 }
 function boot(x,z,angle,down){
  const s=Math.sin(angle),c=Math.cos(angle),at=(f,r)=>[x-s*f+c*r,z-c*f-s*r]
  const [hx,hz]=at(-.075,0),[ax,az]=at(.0,0),[bx,bz]=at(.065,0)
  press(hx,hz,ax,az,.043,.040,down,{edge:.016,rim:.026,pile:.5,cap:.028,tread:.007});press(ax,az,bx,bz,.041,.050,down,{edge:.016,rim:.026,pile:.5,cap:.028,tread:.007})
 }
 // Falling snow slowly fills every hollow: a few rows at a time, all of them in about a second.
 let row=0;function fill(dt,rate){if(!(rate>0))return;const n=LITE?12:16,k=Math.exp(-rate*dt*N/n);for(let j=0;j<n;j++){const r=((row+j)%N)*N;for(let i=r;i<r+N;i++){const v=depth[i];if(v!==0)depth[i]=Math.abs(v)<.0008?0:v*k}}dirtyLo=Math.min(dirtyLo,row);dirtyHi=Math.max(dirtyHi,Math.min(N-1,row+n-1));row=(row+n)%N}
 const read=(x,z)=>{const i=Math.round(x/CELL),j=Math.round(z/CELL);return Math.abs(i-ci)<N/2&&Math.abs(j-cj)<N/2?depth[mod(j,N)*N+mod(i,N)]:0}
 // Whether the memory reaches this far: always a little beyond where prints can be seen.
 const covers=(x,z)=>Math.abs(x/CELL-ci)<N/2-24&&Math.abs(z/CELL-cj)<N/2-24
 return {uniforms,covers,fill,press,boot,follow,flush,land,use,warm,carry,clear,read,patch,dress}
}

// A tight sun-aligned silhouette of the explorer, projected on the snow as a soft moving shadow.
export function silhouette(renderer,scene,uniforms,sunDirection,layer=3,span=1.5){
 const target=new T.WebGLRenderTarget(LITE?256:512,LITE?256:512,{format:T.RedFormat,depthBuffer:false}),cam=new T.OrthographicCamera(-span,span,span,-span,.1,14),white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,depthTest:false,depthWrite:false,fog:false,toneMapped:false})
 cam.layers.set(layer);uniforms.uSilhouette.value=target.texture;const old=new T.Color(),d=sunDirection.clone().normalize()
 return function render(center){
  cam.position.copy(center).addScaledVector(d,7);cam.up.set(0,1,0);cam.lookAt(center);cam.updateMatrixWorld();uniforms.uSun.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const a=renderer.getClearAlpha(),auto=renderer.shadowMap.needsUpdate,env=scene.environment;renderer.getClearColor(old);scene.overrideMaterial=white;renderer.shadowMap.needsUpdate=false;renderer.setRenderTarget(target);renderer.setClearColor(0,1);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.setClearColor(old,a);scene.overrideMaterial=null;renderer.shadowMap.needsUpdate=auto
 }
}
