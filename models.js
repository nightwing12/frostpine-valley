import * as T from 'three'
import {SUN_DIR} from './look.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// Three measures skinned shapes bone by bone the first time they are drawn, a long pause for a furry animal.
// These are never culled, so the resting shape is near enough.
export function measured(root){root.traverse(o=>{if(!o.isSkinnedMesh||o.boundingSphere)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone()})}

// Batch fixed details by material, retaining independent transforms for joints.
export function batch(parent){for(const _ of batching(parent));}
// The same, a little at a time.
export function* batching(parent){
 const groups=new Map()
 for(const part of [...parent.children]){
  if(part.userData.flex||!part.isMesh||part.isInstancedMesh||part.material.transparent)continue
  const key=part.material
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(part)
 }
 for(const [material,list] of groups){
  if(list.length<2)continue
  const all=[]
  for(const p of list){
   if(all.length%40===39)yield
   p.updateMatrix()
   const g=p.geometry.clone().applyMatrix4(p.matrix)
   if(!material.map)g.deleteAttribute('uv')
   all.push(g.index?g.toNonIndexed():g)
  }
  yield
  const joined=new T.Mesh(mergeGeometries(all),material)
  joined.castShadow=list[0].castShadow
  joined.receiveShadow=true
  parent.remove(...list)
  parent.add(joined);yield
 }
}
export function details(scene,tube,box,mesh,wood,trim,white,glow,mat){
 const pine=mat(0x14463b),brass=mat(0xd89846),iron=mat(0x28282b)
 const cabin=new T.Group()
 scene.add(cabin)
 const board=(x,y,z,w,h,d,m)=>box(x,y,z,w,h,d,m,cabin)
 for(const s of [-1,1]){
  const center=-10+s*2.4
  for(const sign of [-1,1]){
   const x=center+sign*1.09
   board(x,1.69,-12.41,.46,1.56,.16,pine)
   for(let i=0;i<9;i++)board(x,1.07+.155*i,-12.315,.39,.075,.075,pine).rotation.x=.46
  }
  board(center,.875,-12.31,1.92,.13,.42,trim)
  board(center,.966,-12.22,1.89,.08,.23,white)
  board(-10+s*3.94,1.53,-12.49,.2,3.84,.23,trim)
  board(-10+s*.82,1.2,-12.31,.15,2.54,.25,wood)
  board(-10+s*1.12,1.35,-12.23,.16,.36,.18,glow)
  for(let y of [1.14,1.56])board(-10+s*1.12,y,-12.23,.24,.07,.24,iron)
  for(let i=0;i<7;i++)board(-10+s*4.025,1.78,-17+i*.67,.13,3.55,.13,trim)
 }
 board(-10,2.45,-12.22,1.94,.18,.41,wood)
 board(-10,2.58,-12.21,1.99,.1,.45,white)
 // The door hangs on hinges at its left edge.
 const door=new T.Group(),leaf=new T.Group();door.position.set(-10.665,0,-12.235);leaf.position.copy(door.position).negate();door.add(leaf);scene.add(door)
 for(let i=0;i<7;i++)box(-10.57+i*.19,1.2,-12.236,.178,2.24,.075,wood,leaf)
 box(-10,1.78,-12.185,.73,.62,.05,trim,leaf);box(-10,1.2,-12.276,1.26,2.2,.01,trim,leaf)
 for(let s of [-1,1])box(-10+s*.16,1.78,-12.155,.265,.52,.03,glow,leaf)
 box(-9.49,1.05,-12.165,.09,.29,.08,brass,leaf);batch(leaf)
 board(-10,.07,-12.04,2,.24,.83,wood)
 board(-10,3.4,-12.43,8.4,.17,.27,trim)
 board(-10,4.29,-12.42,1.27,1.16,.22,trim)
 for(let s of [-1,1])for(let h of [-1,1])board(-10+s*.265,4.29+h*.235,-12.29,.45,.38,.06,glow)
 for(let i=0;i<39;i++){
  const x=-4.44+i*.233
  mesh(new T.ConeGeometry(.015+.023*Math.abs(Math.cos(i)),.08+.31*Math.abs(Math.sin(12.3*i)),7),white,-10+x,5.43-Math.abs(x)*.52,-11.697,cabin).rotation.z=Math.PI
 }
 board(-12,6.5,-15,.93,.17,1.05,iron)
 board(-12,6.64,-15,.95,.13,1.08,white)
 batch(cabin)
 // Raised edging, reinforced base and sewn handles.
 for(const [radius,y,width,m] of [[.739,.034,.011,white],[.738,-.04,.016,iron],[.457,.15,.009,white]]){
  mesh(new T.TorusGeometry(radius,width,8,80).rotateX(Math.PI/2),m,0,y,0,tube)
 }
 mesh(new T.CylinderGeometry(.57,.5,.078,56),iron,0,-.127,0,tube)
 for(let s of [-1,1]){
  const path=new T.CatmullRomCurve3([-.13,-.1,.1,.13].map((z,i)=>new T.Vector3(s*.54,i===0||i===3?.16:.24,z)))
  mesh(new T.TubeGeometry(path,16,.024,8),iron,0,0,0,tube)
 }
 batch(tube);return door
}
// Boughs and trunks between the camera and the explorer dissolve so they never block the view.
export const sightline={value:new T.Vector3(0,0,-1)}
function seeThrough(m){
 m.onBeforeCompile=s=>{s.uniforms.uSight=sightline;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uSight;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  {vec3 f=-vViewPosition;float t=dot(f,uSight)/dot(uSight,uSight);if(t>-.1&&t<.93){float d=length(f-uSight*max(t,0.)),grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(smoothstep(1.25,.55,d)>grain)discard;}}`)}
 return m
}
// Boughs are plain swept shapes; needles, clumps of snow and frost are cut and coloured per pixel. tip.x runs
// across a bough (-1 to 1) and tip.y along it.
function needles(m,cap){
 const before=m.onBeforeCompile;m.onBeforeCompile=s=>{before(s)
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 tip;varying vec2 vTip;varying vec3 vBough;varying float vKind,vLump;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTip=tip;vBough=position;vLump=fract(sin(dot(floor(position*5.),vec3(12.98,78.2,37.7)))*4375.5);\n#ifdef USE_INSTANCING\nvKind=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5);\n#else\nvKind=.5;\n#endif')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vTip;varying vec3 vBough;varying float vKind,vLump;float nh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(nh(i),nh(i+vec3(1,0,0)),f.x),mix(nh(i+vec3(0,1,0)),nh(i+vec3(1,1,0)),f.x),f.y),mix(mix(nh(i+vec3(0,0,1)),nh(i+vec3(1,0,1)),f.x),mix(nh(i+vec3(0,1,1)),nh(i+vec3(1,1,1)),f.x),f.y),f.z);}')
   .replace('#include <color_fragment>',`#include <color_fragment>
${LITE?`    float e=abs(vTip.x),lump=vLump;
    ${cap?`diffuseColor.rgb=vec3(.84,.875,.92)*(.90+.14*lump);`:`float row=vTip.y*30.-e*7.+vKind*9.,saw=abs(fract(row)-.5)*2.,near=1.-smoothstep(6.,16.,length(vViewPosition));if(e>mix(1.,1.06-.55*saw,near))discard;
    vec3 green=mix(vec3(.012,.034,.024),vec3(.040,.088,.046),lump*.7+.3*e)*mix(1.,mix(1.35,.55,saw),near)*(.78+.5*vKind);diffuseColor.rgb=mix(green,vec3(.62,.70,.76),smoothstep(.45,.80,lump*.8+.12*vTip.y)*.55);`}`:`    float e=abs(vTip.x),lump=nn(vBough*7.),fine=nn(vBough*31.);
    ${cap?`if(e>.60+.52*lump||vTip.y>.90+.12*fine)discard;
    diffuseColor.rgb=vec3(.84,.875,.92)*(.90+.14*lump);`:`float row=vTip.y*30.-e*7.+vKind*9.,wide=fwidth(row),saw=abs(fract(row)-.5)*2.,near=1.-smoothstep(.25,.8,wide),len=.70+.30*nh(vec3(floor(row),sign(vTip.x)*3.,vKind*50.));
    if(e>mix(.86,len*(1.-.62*saw)+.12,near)||vTip.y>.985-.10*saw*near)discard;
    vec3 green=mix(vec3(.012,.034,.024),vec3(.040,.088,.046),lump*.7+.3*e);green=mix(green,vec3(.075,.100,.040),smoothstep(.72,1.,vTip.y)*.55);green*=mix(1.,mix(1.35,.55,saw),near)*(.78+.5*vKind);
    float rime=smoothstep(.50,.78,lump*.62+fine*.38+.10*vTip.y);diffuseColor.rgb=mix(green,vec3(.62,.70,.76),rime*.62);`}`}`)
   .replace('#include <normal_fragment_maps>',LITE?'#include <normal_fragment_maps>':`#include <normal_fragment_maps>
    normal=normalize(normal+(vec3(nn(vBough*${cap?'9.':'24.'}),nn(vBough*${cap?'9.':'24.'}+40.),nn(vBough*${cap?'9.':'24.'}+80.))-.5)*${cap?'.55':'1.1'});`)
   .replace('#include <opaque_fragment>',`outgoingLight+=uLit*uAirGlow*diffuseColor.rgb*vec3(1.,1.24,1.53)*pow(max(dot(normalize(-vViewPosition),(viewMatrix*vec4(SUNWARD,0.)).xyz),0.),3.)*${cap?'.30':'1.5'};
    #include <opaque_fragment>`).replace('SUNWARD',`vec3(${SUN_DIR.toArray().map(v=>v.toFixed(5))})`)
 };m.customProgramCacheKey=()=>'needles'+cap;return m
}
// light: fewer, broader boughs, for phones and for the densely planted forest.
const shapes={}
export function forest(scene,trees,height,rand,light=LITE){
 // Every wood shares the same modelled trees, so later ones cost no more shaders or memory.
 const {template,boughs}=shapes[light]??=fir(rand,light)
 plant(scene,trees,height,template,boughs)
}
function fir(rand,light){
 const boughs=[]          // exact resting points on the snow of some boughs, for a nine metre tree
 // Model staggered sprays of needles with individual snow caps for nearby trees.
 const template=new T.Group()
 const bark=seeThrough(new T.MeshStandardMaterial({color:0x392d27}))
 const leaf=needles(seeThrough(new T.MeshStandardMaterial({color:0xffffff,roughness:.88})),false)
 const snow=needles(seeThrough(new T.MeshStandardMaterial({color:0xffffff,roughness:.85})),true)
 template.add(new T.Mesh(new T.CylinderGeometry(.035,.193,9,9).translate(0,4.5,0),bark))
 const spray=bough(false),blanket=bough(true)
 const whorls=LITE?46:light?54:72,wider=LITE?1.3:light?1.2:1
 for(let j=0;j<whorls;j++){
  let a=j*2.4,h=1.1+j*7.776/whorls,len=(9.6-h)*(.16+rand()*.12)
  for(let k=-1;k<=1;k++){
   const direction=a+k*.32
   for(const cap of [false,true]){
    if(cap&&(rand()<.15||light&&k))continue
    const p=new T.Mesh(cap?blanket:spray,cap?snow:leaf)
    const size=len*(k===0?1:.76)
    p.scale.set((.16*size+.025)*wider,cap?.056*size+.034:.11*size+.03,.54*size)
    p.position.set(Math.sin(direction)*size*.46,h+(cap?.11*size:0),Math.cos(direction)*size*.46)
    p.rotation.set(.32+rand()*.09,direction,0,'YXZ')
    template.add(p)
   }
  }
 }
 {const v=new T.Vector3();template.updateMatrixWorld(true);for(const p of template.children){if(p.material!==snow||p.position.y>6.6||p.scale.z<.55)continue;const g=p.geometry.attributes.position;let top=null;for(let i=0;i<g.count;i++){v.fromBufferAttribute(g,i);if(v.z<.1||v.z>.75)continue;v.applyMatrix4(p.matrixWorld);if(!top||v.y>top.y)top=v.clone()}if(top)boughs.push(top.toArray())}}
 batch(template);return {template,boughs}
}
function plant(scene,trees,height,template,boughs){
 // Planted in patches along the slope so whole patches outside the view cost nothing.
 const patches=new Map();trees.forEach((s,i)=>{s[4]=i*1.3;s[5]=boughs;const k=trees.length>40?Math.floor(s[0]/40)+','+Math.floor(s[1]/30):0;patches.get(k)?.push(s)||patches.set(k,[s])})
 for(const sites of patches.values())for(const part of template.children){
  const group=new T.InstancedMesh(part.geometry,part.material,sites.length)
  sites.forEach(([x,z,h,,turn],i)=>{
   const o=new T.Object3D()
   o.position.set(x,height(x,z)-.35,z)
   o.rotation.y=turn
   o.scale.setScalar(h/9)
   o.updateMatrix()
   group.setMatrixAt(i,o.matrix)
  })
  group.castShadow=group.receiveShadow=true
  scene.add(group)
 }
}




// Swept, drooping branches with an irregular outline and upturned tips.
function bough(cap){
 const vertices=[],faces=[],tips=[]
 const radii=LITE?[.07,.90,.80,.45,.015]:[.07,.78,.96,.69,.56,.29,.015],sides=LITE?4:6 // phones: fewer corners
 for(let j=0;j<radii.length;j++){
  const u=j/(radii.length-1)
  for(let i=0;i<sides;i++){
   const a=i*2*Math.PI/sides
   const w=radii[j]*(cap?.89:1)
   vertices.push(Math.cos(a)*w+.055*Math.sin(j*2),Math.sin(a)*w+(u*u*u-.46*u)*(cap?2.4:1.2),2*u-1)
   tips.push(Math.cos(a),u)
   if(j){
    const p=j*sides+i,q=j*sides+(i+1)%sides
    faces.push(p-sides,q-sides,p,p,q-sides,q)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('tip',new T.Float32BufferAttribute(tips,2))
 geo.setIndex(faces)
 geo.computeVertexNormals()
 return geo
}

