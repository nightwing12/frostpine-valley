// Weathered rock: smooth, chiselled shapes whose strata, cracks, grain and settled snow are worked out per pixel.
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
const {sin,cos,hypot}=Math
// Rounds the shading off, keeping the shape.
export function smooth(g){for(const k of ['uv','normal'])if(g.attributes[k])g.deleteAttribute(k);g=mergeVertices(g,1e-3);g.computeVertexNormals();return g}
// A boulder split along a few planes, the way frost breaks them.
export function chisel(g,r,seed,{cuts=11,depth=.80,noise=null}={}){
 const p=g.attributes.position,N=[];for(let i=0;i<cuts;i++){const y=1-2*(i+.5)/cuts,s=Math.sqrt(1-y*y),a=i*2.4+seed*3.1+.5*sin(seed*7+i*5);N.push([cos(a)*s,y,sin(a)*s,depth+.16*(.5+.5*sin(seed*13+i*9.7))])}
 for(let i=0;i<p.count;i++){let x=p.getX(i)/r,y=p.getY(i)/r,z=p.getZ(i)/r;const l=hypot(x,y,z)||1;let k=1.04;for(const [a,b,c,d] of N){const q=(x*a+y*b+z*c)/l;if(q>.05)k=Math.min(k,d/q)}k/=l;if(noise)k*=1+noise(x,y,z);p.setXYZ(i,x*r*k,y*r*k,z*r*k)}return g}
const NOISE=`varying vec3 vRock;
float rh(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1)),f.x),f.y),f.z);}
vec3 rbump(vec3 v,vec3 n,float h,float face){vec3 a=dFdx(v),b=dFdy(v),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1)*face;vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g);}`
// snow: how readily it settles (0 none). ground: a trodden floor instead of a rock face.
export function weathered(m,{snow=1,ground=false,scale=1}={}){
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRock;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRock=position;\n#ifdef USE_INSTANCING\nvRock=(instanceMatrix*vec4(position,1.)).xyz;\n#endif')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec3 p=vRock*${scale.toFixed(2)};float px=length(fwidth(p)),near=1.-smoothstep(.02,.09,px),mid=1.-smoothstep(.08,.35,px);
  float big=rn(p*1.1+3.),fine=rn(p*15.),grit=${LITE?'fine':'rn(p*46.)'};
  ${ground?`float peb=rn(p*vec3(9.,1.,9.)),pack=smoothstep(.40,.72,rn(p*vec3(1.3,1.,1.3))*.72+peb*.28),edge=smoothstep(3.2,4.5,length(p.xz)+big*.7-.35);pack=max(pack*.55,edge);
  float h=(peb*.030*near+fine*.010+grit*.004*near)*mid;normal=rbump(-vViewPosition,normal,h,faceDirection);
  diffuseColor.rgb*=.72+.36*fine+.25*(peb-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.68,.76)*(.86+.2*fine),pack);`
  :`vec3 t=vec3(p.x+.18*p.y,p.y*.94-.22*p.x+.12*p.z,p.z);float w1=rn(p*3.3),rough_=rn(p*6.3+11.),layer=t.y*2.7+big*1.7+w1*.55,ledge=fract(layer),step_=ledge*(1.-smoothstep(.86,1.,ledge)),lines=smoothstep(.0,.10,ledge)*(1.-.6*smoothstep(.88,1.,ledge));
  float split=abs(rn(t*vec3(1.7,.55,1.7)+9.)-.5),there=smoothstep(.45,.62,rn(p*1.7+60.)),crack=1.-there*(1.-smoothstep(.004,.020+px*.6,split));
  float chips=${LITE?'0.':'abs(rn(p*vec3(9.,13.,9.)+5.)-.5)'},h=(.040*step_*(.35+.65*w1)+.070*rough_+.110*w1+.022*crack+.030*chips)*mid+(.013*fine+.0040*grit)*near;
  vec3 base=normal;normal=rbump(-vViewPosition,normal,h,faceDirection);
  float hollow=mix(1.,.50+.28*lines+.22*min(1.,crack),mid);
  diffuseColor.rgb*=1.3*hollow*(.80+.30*rough_+.18*(fine-.5)*near)*mix(vec3(1.),mix(vec3(1.10,1.02,.92),vec3(.90,.98,1.06),big),.8);
  float moss=smoothstep(.60,.74,rn(p*2.3+40.))*smoothstep(.35,.65,fine)*${(.35*snow).toFixed(2)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.170,.105),moss);
  ${snow?`vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float lie=dot(base,up)*.75+dot(normal,up)*.35+(big-.5)*.45+(rough_-.5)*.22,white=smoothstep(.60,.74,lie*${snow.toFixed(2)});
  normal=normalize(mix(normal,base,white*.82));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.18,1.25,1.34),white);roughnessFactor=mix(roughnessFactor,.88,white);`:`roughnessFactor*=.80+.25*rough_;`}`}}`)}
 m.customProgramCacheKey=()=>'stone'+snow+ground+scale;return m}
