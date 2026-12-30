// Inside the chalet: one warm room with a stone fireplace, a bed, armchairs, a table and a kitchen
// where hot chocolate can be made step by step, carried about and drunk by the fire.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {batch,batching} from './models.js'
import {pose,flat,vec,track} from './acts.js'
const {sin,cos,PI,abs,hypot,min,max,atan2}=Math,{clamp,lerp,smoothstep,damp}=T.MathUtils
const OX=2200
export const CABIN={id:'cabin',name:'Cosy cabin',top:'Cosy cabin',ox:OX,w:20,z0:-10,z1:10,cell:1,start:[OX,9999],drop:0,half:0,finish:9999,fog:.0004,indoor:true,kicks:[],cx:()=>OX,box:[OX-4.25,OX+4.25,-3.05,3.3]}
const W=4.6,D=3.4,TOP=2.85,WIN=[1.02,2.04]
export function* furnish(group,{surface,flake}){
 let s0=91;const rnd=()=>(s0=s0*16807%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd()
 const room=new T.Group(),still=new T.Group();room.position.set(OX,0,0);group.add(room);room.add(still)
 const plain=(c,r=.8,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),grain=(r,g,b)=>{const m=timber.clone();m.color.setRGB(r,g,b);return m}
 const timber=surface('weathered_brown_planks',1,.7);timber.map.repeat.set(1,1);const logs=grain(1.55,1.12,.76),boards=grain(1.75,1.18,.74),dark=grain(.80,.52,.36),pale=grain(2.3,1.75,1.18)
 const iron=plain(0x1d1e20,.55,.5),brass=plain(0xc79a4b,.32,.85),cream=plain(0xf0e6d2,.75),china=plain(0xf7f3ea,.22),sage=plain(0x7f9784,.72),red=plain(0xa93a2e,.85)
 const put=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,to=still)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz,'YXZ');a.castShadow=a.receiveShadow=true;to.add(a);return a}
 // Wood grain always runs along the longest side, and no two pieces share the same bit of plank.
 function plank(w,h,d,round=.008){const g=round?new RoundedBoxGeometry(w,h,d,2,min(round,w*.45,h*.45,d*.45)):new T.BoxGeometry(w,h,d),p=g.attributes.position,uv=g.attributes.uv,s=[w,h,d],k=s.indexOf(max(...s)),[a,b]=[0,1,2].filter(i=>i!==k),u0=rnd(),v0=rnd();for(let i=0;i<p.count;i++)uv.setXY(i,u0+p.getComponent(i,k)*.42,v0+(p.getComponent(i,a)+p.getComponent(i,b))*.42);return g.index?g.toNonIndexed():g}
 function log(l,r=.13){const g=new T.CylinderGeometry(r,r,l,14,6).rotateZ(PI/2),p=g.attributes.position,uv=g.attributes.uv,u0=rnd(),v0=rnd();for(let i=0;i<p.count;i++){const x=p.getX(i),k=1+.05*sin(x*2.1+u0*9)+.03*sin(x*5+v0*7);p.setY(i,p.getY(i)*k);p.setZ(i,p.getZ(i)*k);uv.setXY(i,u0+x*.42,v0+atan2(p.getY(i),p.getZ(i))*r*.42)}g.computeVertexNormals();return g}
 const paint=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 const cloth=(c,w,h)=>{const d=c.getImageData(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,k=.86+.10*((x>>1)+(y>>1)&1)+.10*rnd();for(let a=0;a<3;a++)d.data[i+a]*=k}c.putImageData(d,0,0)}
 yield
 // ---- shell ----
 for(let i=0,x=-W;x<W;i++,x+=.19){if(i%4===3)yield;for(let z=-D,l;z<D;z+=l){l=min(R(1.6,2.8),D-z);if(l<.05)break;const b=put(plank(.186,.04,l-.004,.004),boards,x+.095,-.02,z+l/2);b.castShadow=false}}
 const open={south:[[-3.2,-1.6],[1.6,3.2]],east:[[-1.1,.5]],west:[[.35,1.75]],north:[]}
 for(let i=0,y=.115;y<TOP+.1;i++,y+=.232){const cut=y>WIN[0]-.05&&y<WIN[1]+.05
  const run=(len,holes,set)=>{let a=-len;const parts=[];if(cut)for(const [u,v] of holes){parts.push([a,u]);a=v}parts.push([a,len]);for(const [u,v] of parts)set((u+v)/2,v-u)}
  run(W+.25,open.south,(c,l)=>put(log(l),logs,c,y,D+.09));run(W+.25,open.north,(c,l)=>put(log(l),logs,c,y,-D-.09))
  run(D+.25,open.east,(c,l)=>put(log(l),logs,W+.09,y+.02,c,0,PI/2));run(D+.25,open.west,(c,l)=>put(log(l),logs,-W-.09,y+.02,c,0,PI/2))}
 for(let x=-W;x<W;x+=.24)put(plank(.236,.04,D*2+.4,.004),pale,x+.12,TOP+.12,0).receiveShadow=true
 for(const z of [-2.2,-.1,2])put(plank(W*2,.20,.17,.02),dark,0,TOP+.0,z);put(plank(.20,.22,D*2,.02),dark,0,TOP+.05,0)
 for(const x of [-W+.02,W-.02])put(plank(.05,.11,D*2,.01),dark,x-Math.sign(x)*.05,.055,0);for(const z of [-D+.02,D-.02])put(plank(W*2,.11,.05,.01),dark,0,.055,z-Math.sign(z)*.05)
 yield
 // ---- windows: a painted view of the snowy valley, frosted at the corners ----
 const view=paint(512,340,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8fb6dc');g.addColorStop(.55,'#e9f0f6');g.addColorStop(1,'#f6f8fb');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#c3d2e2';c.beginPath();c.moveTo(0,190);for(let x=0;x<=w;x+=32)c.lineTo(x,150-40*abs(sin(x*.013+1))-20*sin(x*.05));c.lineTo(w,h);c.lineTo(0,h);c.fill();for(let k=0;k<26;k++){const x=(k*197)%w,b=215+(k*53)%50,s=60+(k*31)%70;for(let i=0;i<6;i++){c.fillStyle=i%2?'#eef4fa':'#3b5b57';c.beginPath();const y=b-s*i/6.5,q=s*.27*(1-i/7);c.moveTo(x-q,y);c.lineTo(x,y-s*.34);c.lineTo(x+q,y);c.fill()}}c.fillStyle='#f3f7fb';c.beginPath();c.moveTo(0,250);c.quadraticCurveTo(w*.4,215,w,255);c.lineTo(w,h);c.lineTo(0,h);c.fill();for(const [x,y] of [[0,0],[w,0],[0,h],[w,h]]){const f=c.createRadialGradient(x,y,10,x,y,190);f.addColorStop(0,'#ffffffdd');f.addColorStop(1,'#ffffff00');c.fillStyle=f;c.fillRect(0,0,w,h)}})
 const pane=new T.MeshBasicMaterial({map:view,fog:false,name:'pane'}),fabric=new T.MeshStandardMaterial({map:paint(256,256,(c,w,h)=>{c.fillStyle='#b8402f';c.fillRect(0,0,w,h);c.fillStyle='#8d2b22';for(let i=0;i<8;i++){c.fillRect(i*32,0,12,h);c.globalAlpha=.6;c.fillRect(0,i*32,w,12);c.globalAlpha=1}c.fillStyle='#f1e2c4';for(let i=0;i<8;i++){c.fillRect(i*32+20,0,2,h);c.fillRect(0,i*32+20,w,2)}cloth(c,w,h)}),roughness:.95,side:T.DoubleSide})
 function drape(w,h){const g=new T.PlaneGeometry(w,h,26,6),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.035*sin(p.getX(i)/w*34)*(.6+.4*(.5-p.getY(i)/h)));g.computeVertexNormals();return g}
 function windowAt(x,z,ry,w){const g=new T.Group();g.position.set(x,(WIN[0]+WIN[1])/2,z);g.rotation.y=ry;room.add(g);const h=WIN[1]-WIN[0]+.1,add=(a,m,px,py,pz)=>put(a,m,px,py,pz,0,0,0,g),glass=add(new T.PlaneGeometry(w*1.25,h*1.3),pane,0,0,-.42);glass.castShadow=glass.receiveShadow=false
  for(const s of [-1,1]){add(plank(.10,h+.16,.30),pale,s*(w/2+.02),0,-.08);add(drape(.34,h+.22),fabric,s*(w/2-.02),-.02,.17)}add(plank(w+.22,.10,.30),pale,0,h/2+.03,-.08);add(plank(w+.36,.06,.40),pale,0,-h/2-.02,0);add(plank(.045,h,.05),pale,0,0,-.10);add(plank(w,.045,.05),pale,0,.02,-.10);const rod=add(new T.CylinderGeometry(.014,.014,w+.5,10).rotateZ(PI/2),iron,0,h/2+.13,.17);rod.castShadow=false;const valance=add(drape(w+.34,.24),fabric,0,h/2+.02,.19);valance.castShadow=false;batch(g)}
 windowAt(-2.4,D+.06,PI,1.6);windowAt(2.4,D+.06,PI,1.6);windowAt(W+.06,-.3,-PI/2,1.6);windowAt(-W-.06,1.05,PI/2,1.4)
 yield
 // ---- door ----
 // Hinged on the right, seen from inside.
 const leaf=new T.Group(),hang=new T.Group();leaf.position.set(.51,0,D-.10);hang.position.copy(leaf.position).negate();leaf.add(hang);room.add(leaf)
 for(let i=0;i<5;i++)put(plank(.196,2.02,.07),dark,-.40+i*.2,1.03,D-.07,0,0,0,hang);for(const y of [.42,1.62])put(plank(.98,.13,.05),dark,0,y,D-.125,0,0,0,hang);for(const s of [-1,1])put(plank(.13,2.2,.16),pale,s*.58,1.1,D-.05);put(plank(1.42,.15,.18),pale,0,2.2,D-.05);
 put(new T.SphereGeometry(.036,16,12),brass,.38,1.02,D-.15,0,0,0,hang);put(new T.TorusGeometry(.20,.055,10,30),plain(0x2f5a3a,.95),0,1.58,D-.13,0,0,0,hang);for(let i=0;i<9;i++)put(new T.SphereGeometry(.018,10,8),red,.2*cos(i*.7),1.58+.2*sin(i*.7),D-.185,0,0,0,hang);batch(hang)
 put(new RoundedBoxGeometry(1.0,.018,.6,2,.008),plain(0x6b5a41,1),0,.006,D-.62).castShadow=false
 // Coat pegs, where the backpack hangs while you are indoors.
 put(plank(1.3,.12,.035),pale,-1.38,1.42,D-.075);const pegs=[];for(let i=0;i<4;i++){put(new T.CylinderGeometry(.013,.016,.10,10).rotateX(PI/2-.3),dark,-1.86+i*.32,1.42,D-.13);pegs.push(-1.86+i*.32)}
 {const scarf=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-1.60,.85],[-1.585,1.25],[-1.54,1.45],[-1.50,1.25],[-1.49,.72]].map(([x,y])=>new T.Vector3(x,y,D-.17))),30,.035,10).scale(1,1,1),fabric);scarf.castShadow=true;still.add(scarf)}
 yield
 // ---- fireplace ----
 const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.93}),rock=(w,h,d,x,y,z)=>{const g=new RoundedBoxGeometry(w,h,d,3,min(w,h,d)*.30),p=g.attributes.position,c=[],k=R(.62,1.05),hue=new T.Color().setHSL(R(.06,.11),R(.05,.16),.42*k),o=rnd()*9;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),e=p.getZ(i),n=.012*sin(a*31+o)+.010*sin(b*37+o*2+a*9);p.setXYZ(i,a*(1+n),b*(1+n),e+n*1.4);const q=.90+.10*sin(a*60+b*47+o)+.08*rnd();c.push(hue.r*q,hue.g*q,hue.b*q)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.deleteAttribute('uv');g.computeVertexNormals();put(g,stone,x,y,z)}
 const soot=plain(0x15110f,1);put(new T.BoxGeometry(1.12,1.0,.06),soot,0,.5,-3.30);for(const s of [-1,1])put(new T.BoxGeometry(.06,1.0,.55),soot,s*.56,.5,-3.05);put(new T.BoxGeometry(1.2,.05,.55),soot,0,1.0,-3.05);const mortar=plain(0x4a4642,1);for(const s of [-1,1])put(new T.BoxGeometry(.46,2.9,.50),mortar,s*.80,1.45,-3.10);put(new T.BoxGeometry(2.0,1.9,.50),mortar,0,1.96,-3.10)
 for(let y=.02;y<2.86;){yield;const h=R(.15,.25);for(let x=-1.04;x<1.0;){const w=min(R(.20,.42),1.04-x);if(w<.09)break;const c=x+w/2;if(!(y<.95&&abs(c)<.56+w*.35))rock(w-.012,h-.012,.16,c,y+h/2,-2.86+R(-.012,.02));x+=w}for(const s of [-1,1])for(let z=-3.34;z<-2.9;z+=.24)rock(.12,h-.012,.23,s*1.03,y+h/2,z+.10);y+=h}
 for(let x=-1.2;x<1.2;x+=.40)rock(.39,.12,.66,x+.2,.04,-2.62);put(plank(2.35,.13,.36,.02),pale,0,1.30,-2.80);for(const s of [-1,1])put(plank(.12,.20,.24,.02),pale,s*.86,1.15,-2.78)
 // Logs on an iron grate, with live flame.
 const fire=new T.Group();fire.position.set(0,.13,-3.04);room.add(fire);const char=new T.MeshStandardMaterial({color:0x2a1a12,roughness:1,emissive:0xff4a12,emissiveIntensity:.5}),fuel=[];for(const [x,y,z,r,l] of [[0,.10,.08,.05,.62],[.02,.10,-.08,.055,.58],[-.03,.19,0,.048,.52]]){const m=put(log(l,r),char,x,y,z,0,(y>.15?.22:-.06),.03,fire);m.castShadow=false}for(let i=0;i<7;i++)put(new T.BoxGeometry(.014,.014,.34),iron,-.27+i*.09,.035,0,0,0,0,fire)
 for(let i=0;i<4;i++){const m=put(log(.48,.05),char,-.02+.03*i,.26+.03*i,.02,0,.3-i*.4,.05,fire);m.visible=false;fuel.push(m)}
 const flameTime={value:0},blaze={value:1},flame=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uTime:flameTime,uBlaze:blaze},vertexShader:'varying vec2 v;varying float s;void main(){v=uv;s=modelMatrix[0].x*7.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;varying float s;uniform float uTime,uBlaze;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float t=uTime;vec2 p=v;p.x+=(n(vec2(p.y*2.4-t*1.5,s))-.5)*.42*p.y;float a=n(vec2(p.x*6.+s,p.y*3.4-t*2.6))*.62+n(vec2(p.x*13.+s,p.y*7.-t*4.4))*.38;float edge=1.-abs(p.x*2.-1.);float body=edge*1.5-p.y*(1.75-.45*uBlaze)+a*.95-.42;float k=smoothstep(.0,.55,body)*smoothstep(0.,.07,v.y);vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.62,.16),smoothstep(.25,.9,body));c=mix(c,vec3(1.,.92,.62),smoothstep(.85,1.35,body));${LITE?'gl_FragColor=vec4(c*k*1.05,k);':'gl_FragColor=vec4(pow(c,vec3(2.2))*k*3.4,k);'}}`})
 for(const [ry,x,z,w,h] of [[0,0,.05,.74,.66],[.75,-.05,-.02,.62,.58],[-.75,.06,0,.62,.60],[PI/2,0,0,.40,.50]]){const f=put(new T.PlaneGeometry(w,h).translate(0,h/2,0),flame,x,.08,z,0,ry,0,fire);f.castShadow=f.receiveShadow=false;f.renderOrder=3}
 yield
 // ---- mantel things ----
 put(new T.CylinderGeometry(.10,.10,.05,30).rotateX(PI/2),brass,0,1.50,-2.80);put(new T.CylinderGeometry(.085,.085,.055,30).rotateX(PI/2),new T.MeshStandardMaterial({map:paint(128,128,c=>{c.fillStyle='#fbf6ea';c.fillRect(0,0,128,128);c.strokeStyle='#2a2623';c.lineWidth=4;for(let i=0;i<12;i++){const a=i*PI/6;c.beginPath();c.moveTo(64+48*cos(a),64+48*sin(a));c.lineTo(64+56*cos(a),64+56*sin(a));c.stroke()}c.lineWidth=6;c.beginPath();c.moveTo(64,64);c.lineTo(64,28);c.moveTo(64,64);c.lineTo(88,74);c.stroke()}),roughness:.4}),0,1.50,-2.80,0,-PI/2*0);put(new T.BoxGeometry(.14,.05,.07),brass,0,1.385,-2.80)
 const wax=plain(0xf4ead2,.5),flick=[],glow=new T.MeshBasicMaterial({color:0xffd27a});const candle=(x,y,z,h)=>{put(new T.CylinderGeometry(.026,.028,h,16),wax,x,y+h/2,z);const f=put(new T.SphereGeometry(.011,10,10).scale(1,2.2,1),glow,x,y+h+.026,z,0,0,0,room);f.castShadow=false;flick.push(f)}
 candle(-.62,1.365,-2.80,.16);candle(-.50,1.365,-2.76,.10);candle(.62,1.365,-2.80,.13)
 const cone=plain(0x5d4330,.95);for(const x of [.34,.44,-.3])for(let i=0;i<5;i++)put(new T.ConeGeometry(.034*(1-i*.16),.03,9),cone,x,1.38+i*.018,-2.74);const bough=plain(0x2d5236,.95);for(let i=0;i<46;i++)put(new T.ConeGeometry(.018,.16,5),bough,-1.05+i*.047,1.245+.02*sin(i*2),-2.60,1.9+.5*sin(i*5),i*1.7,.3*sin(i*3))
 const bulbs=[0xffd37a,0xff7a5c,0x8fd0ff,0x9fe08a].map(c=>new T.MeshBasicMaterial({color:c}));for(let i=0;i<14;i++)put(new T.SphereGeometry(.013,8,8),bulbs[i%4],-1.02+i*.157,1.215+.015*sin(i*2),-2.565).castShadow=false
 yield
 // ---- rug and armchairs by the fire ----
 const rugMap=paint(512,340,(c,w,h)=>{const s=['#8f2f28','#e9dcc0','#2f4f63','#e9dcc0','#8f2f28','#c98a3c','#2f4f63'];c.fillStyle='#8f2f28';c.fillRect(0,0,w,h);s.forEach((q,i)=>{c.strokeStyle=q;c.lineWidth=13;c.strokeRect(10+i*17,10+i*17,w-20-i*34,h-20-i*34)});c.fillStyle='#e9dcc0';for(let x=150;x<w-130;x+=44)for(const y of [150,190]){c.beginPath();c.moveTo(x,y-15);c.lineTo(x+16,y);c.lineTo(x,y+15);c.lineTo(x-16,y);c.fill()}cloth(c,w,h)}),rug=put(new RoundedBoxGeometry(2.5,.022,1.55,2,.01),plain(0x7a2a25,1),0,.010,-1.45);put(new T.PlaneGeometry(2.48,1.53).rotateX(-PI/2),new T.MeshStandardMaterial({map:rugMap,roughness:1}),0,.0225,-1.45).castShadow=false;rug.castShadow=false;for(let i=0;i<50;i++)for(const s of [-1,1])put(new T.BoxGeometry(.07,.006,.010),cream,s*1.28,.006,-2.19+i*.03).castShadow=false
 const plush=new T.MeshStandardMaterial({map:paint(256,256,(c,w,h)=>{c.fillStyle='#46685e';c.fillRect(0,0,w,h);cloth(c,w,h)}),roughness:1}),woven=new T.MeshStandardMaterial({map:paint(256,256,(c,w,h)=>{for(let y=0;y<h;y+=16){c.fillStyle=['#e8dcc4','#c5694a','#e8dcc4','#5d7f8c'][y/16%4];c.fillRect(0,y,w,16)}cloth(c,w,h)}),roughness:1})
 const soft=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,4,r)
 function armchair(x,z,ry){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;room.add(g);const a=(q,m,...p)=>put(q,m,...p,g),b=(q,m,px,py,pz,rx=0)=>put(q,m,px,py,pz,rx,0,0,g);void a;b(soft(.80,.24,.72,.05),plush,0,.23,0);b(soft(.54,.15,.60,.06),plush,0,.36,.05);b(soft(.78,.70,.20,.08),plush,0,.66,-.32,-.16);b(soft(.52,.48,.13,.06),plush,0,.64,-.20,-.16);for(const s of [-1,1]){b(soft(.17,.36,.72,.075),plush,s*.36,.42,.02);for(const e of [-1,1])b(new T.CylinderGeometry(.026,.018,.13,10),dark,s*.32,.065,e*.28)}b(soft(.34,.32,.10,.05),woven,.04,.60,-.10,-.24);batch(g)}
 armchair(-1.35,-1.35,2.55);armchair(1.35,-1.35,-2.55)
 yield
 // ---- bed in the corner ----
 const bx=-3.85,bz=-2.12;for(const s of [-1,1]){put(plank(.07,.24,2.12,.02),pale,bx+s*.60,.36,bz);for(const e of [-1,1])put(new T.CylinderGeometry(.045,.045,e<0?1.18:.78,16),pale,bx+s*.60,e<0?.59:.39,bz+e*1.08)}for(let i=0;i<5;i++)put(plank(1.16,.10,.035,.012),pale,bx,.52+i*.125,bz-1.08);for(let i=0;i<2;i++)put(plank(1.16,.10,.035,.012),pale,bx,.52+i*.125,bz+1.08)
 const linen=plain(0xf3eee3,.95);put(soft(1.13,.20,2.06,.06),linen,bx,.43,bz)
 const quilt=paint(512,640,(c,w,h)=>{const q=['#b4493a','#e8d8b8','#4d7184','#d9a04c','#f0e6d2','#5c7f62','#8a3b3b','#a9c0c9'];const n=64;for(let y=0;y<h;y+=n)for(let x=0;x<w;x+=n){const k=(x/n*3+y/n*5)%8;c.fillStyle=q[k];c.fillRect(x,y,n,n);c.fillStyle=q[(k+3)%8];c.beginPath();if((x+y)/n%2){c.moveTo(x,y);c.lineTo(x+n,y);c.lineTo(x,y+n)}else{c.moveTo(x+n/2,y+6);c.lineTo(x+n-6,y+n/2);c.lineTo(x+n/2,y+n-6);c.lineTo(x+6,y+n/2)}c.fill();c.strokeStyle='#fff8';c.setLineDash([5,4]);c.strokeRect(x+4,y+4,n-8,n-8)}cloth(c,w,h)})
 {const g=new T.PlaneGeometry(1.62,1.52,40,40).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),y=.555+.010*sin(x*16)*sin(z*15);const over=max(0,abs(x)-.56);if(over>0){y-=over*.98;x=Math.sign(x)*(.585+.018*sin(z*22)*min(1,over*6))}p.setXYZ(i,x,y,z)}g.computeVertexNormals();put(g,new T.MeshStandardMaterial({map:quilt,roughness:1,side:T.DoubleSide}),bx,0,bz+.27)}
 put(soft(.86,.15,.42,.07),linen,bx,.59,bz-.78,.16);put(soft(1.14,.05,.22,.022),linen,bx,.565,bz-.50)
 // Teddy, tucked in beside the pillow.
 {const fur=plain(0x9a6a3c,1),t=new T.Group();t.position.set(bx-.36,.60,bz-.42);t.rotation.set(-.35,.35,0);room.add(t);const b=(r,x,y,z,sx=1,sy=1,sz=1,m=fur)=>put(new T.SphereGeometry(r,18,14).scale(sx,sy,sz),m,x,y,z,0,0,0,t);b(.085,0,.07,0,1,1.1,.9);b(.068,0,.205,.01);for(const s of [-1,1]){b(.026,s*.052,.258,0,1,1,.6);b(.034,s*.09,.10,.03,.8,1.5,.8);b(.040,s*.055,.005,.07,.8,.8,1.5);b(.0085,s*.026,.222,.072,1,1,1,iron)}b(.030,0,.190,.062,1,.8,.8,plain(0xd8b083,1));b(.010,0,.202,.088,1,.8,.8,iron);batch(t)}
 put(plank(.44,.03,.38),pale,-2.92,.50,-3.10);for(const s of [-1,1])for(const e of [-1,1])put(plank(.035,.50,.035),pale,-2.92+s*.18,.25,-3.10+e*.15);put(plank(.38,.12,.34),pale,-2.92,.42,-3.10);const shadeMat=new T.MeshStandardMaterial({color:0xffe2b0,emissive:0xffb860,emissiveIntensity:.75,side:T.DoubleSide,roughness:1});put(new T.CylinderGeometry(.045,.07,.16,18),sage,-2.92,.595,-3.12);put(new T.CylinderGeometry(.085,.14,.17,26,1,true),shadeMat,-2.92,.76,-3.12)
 yield
 // ---- table and chairs ----
 const tx=2.42,tz=2.02;put(new T.CylinderGeometry(.60,.60,.045,44),pale,tx,.60,tz);{const g=still.children.at(-1).geometry,p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)*.42,p.getZ(i)*.42+p.getY(i))}put(new T.CylinderGeometry(.06,.09,.56,16),pale,tx,.30,tz);for(let i=0;i<4;i++)put(plank(.34,.06,.07),pale,tx+.17*cos(i*PI/2+.6),.04,tz+.17*sin(i*PI/2+.6),0,-(i*PI/2+.6))
 function chair(x,z,ry){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;room.add(g);const b=(q,m,px,py,pz,rx=0)=>put(q,m,px,py,pz,rx,0,0,g);b(plank(.40,.035,.38,.014),pale,0,.375,0);for(const s of [-1,1]){b(plank(.036,.37,.036),pale,s*.17,.185,.16);b(plank(.036,.80,.036),pale,s*.17,.40,-.17)}for(let i=0;i<3;i++)b(plank(.33,.07,.022),pale,0,.52+i*.11,-.17);b(soft(.36,.045,.34,.02),woven,0,.41,.01);batch(g)}
 chair(tx-.86,tz,PI/2);chair(tx+.86,tz,-PI/2)
 put(new T.CylinderGeometry(.13,.10,.02,30),china,tx+.05,.633,tz-.12);const biscuit=plain(0xb9783a,.95),chip=plain(0x3a2013,.8);for(let i=0;i<6;i++){const a=i*1.05,x=tx+.05+(i<5?.062*cos(a):0),y=.652+(i<5?0:.016),z=tz-.12+(i<5?.062*sin(a):0);put(new T.CylinderGeometry(.036,.038,.013,18),biscuit,x,y,z,.05*sin(i),0,.05);for(let k=0;k<5;k++)put(new T.SphereGeometry(.0052,6,5),chip,x+.022*cos(k*1.3+i),y+.008,z+.022*sin(k*1.3+i))}
 candle(tx-.22,.622,tz+.12,.11);put(new T.CylinderGeometry(.05,.05,.012,20),brass,tx-.22,.629,tz+.12)
 yield
 // ---- kitchen along the east wall ----
 const kx=4.24,worktop=.80;for(const [z0,z1] of [[-3.32,-.72],[.02,1.62]]){put(plank(.62,.70,z1-z0,.01),sage,kx,.41,(z0+z1)/2);put(plank(.68,.05,z1-z0+.02,.012),pale,kx-.01,worktop-.025,(z0+z1)/2);put(plank(.56,.10,z1-z0,.004),dark,kx,.05,(z0+z1)/2);const n=Math.round((z1-z0)/.44),w=(z1-z0)/n;for(let i=0;i<n;i++){const z=z0+w*(i+.5);put(new RoundedBoxGeometry(.024,.42,w-.03,2,.008),sage,kx-.318,.35,z);put(new RoundedBoxGeometry(.020,.32,w-.13,2,.006),plain(0x8ea693,.72),kx-.324,.35,z);put(new RoundedBoxGeometry(.024,.13,w-.03,2,.008),sage,kx-.318,.665,z);for(const y of [.55,.665])put(new T.SphereGeometry(.013,12,10),brass,kx-.342,y,z)}}
 // The range: cast iron, with a window onto its own small fire.
 put(new RoundedBoxGeometry(.64,.74,.70,3,.02),iron,kx,.40,-.35);put(new RoundedBoxGeometry(.68,.035,.74,2,.012),iron,kx-.01,worktop-.018,-.35);const ember=new T.MeshBasicMaterial({color:0xff8a35});put(new T.BoxGeometry(.01,.12,.30),ember,kx-.322,.48,-.35).castShadow=false;for(let i=0;i<5;i++)put(new T.BoxGeometry(.012,.13,.012),iron,kx-.33,.48,-.47+i*.06);put(new T.CylinderGeometry(.011,.011,.5,10).rotateX(PI/2),brass,kx-.355,.64,-.35);for(const [x,z] of [[-.12,-.18],[-.12,.17],[.16,-.18],[.16,.17]])put(new T.CylinderGeometry(.10,.10,.010,26),plain(0x2c2d30,.6,.4),kx+x,worktop+.004,-.35+z);put(new T.CylinderGeometry(.065,.065,2.2,18),iron,kx+.22,1.9,-.62)
 // Sink, shelf, jars, mugs and hanging pans.
 put(new RoundedBoxGeometry(.46,.10,.52,3,.03),china,kx-.02,worktop-.015,-1.62);put(new RoundedBoxGeometry(.36,.02,.42,2,.01),plain(0xd4d2ca,.3),kx-.02,worktop+.038,-1.62);const tap=new T.CatmullRomCurve3([[.24,0],[.24,.24],[.16,.31],[.06,.26]].map(([x,y])=>new T.Vector3(kx+x,worktop+y,-1.62)));put(new T.TubeGeometry(tap,20,.013,10),brass)
 for(const y of [1.36,1.72]){put(plank(.24,.03,1.30),pale,W-.16,y,-2.35);for(const s of [-1,1])put(plank(.20,.03,.03),dark,W-.15,y-.03,-2.35+s*.55)}
 const label=(text,color)=>new T.MeshStandardMaterial({roughness:.8,map:paint(256,128,(c,w,h)=>{c.fillStyle=color;c.fillRect(0,0,w,h);c.strokeStyle='#5b4327';c.lineWidth=6;c.strokeRect(8,8,w-16,h-16);c.fillStyle='#3d2a18';c.font='bold 44px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h/2+2)})})
 const glassy=new T.MeshPhysicalMaterial({color:0xe9f3f3,roughness:.06,transparent:true,opacity:.26,depthWrite:false}),cocoaTin=plain(0x8c3d2b,.4,.3)
 function jar(x,z,y,r,h,fill,name,g=still){const c=new T.Group();c.position.set(x,y,z);room.add(c);const b=(q,m,px,py,pz)=>put(q,m,px,py,pz,0,0,0,c);if(fill)b(new T.CylinderGeometry(r*.9,r*.9,h*.7,22),fill,0,h*.36,0);const s=b(new T.CylinderGeometry(r,r,h,26,1,false),fill?glassy:cocoaTin,0,h/2,0);if(fill)s.castShadow=false;b(new T.CylinderGeometry(r*1.04,r*1.04,h*.13,26),fill?pale:brass,0,h*1.05,0);if(name){const l=b(new T.CylinderGeometry(r*1.015,r*1.015,h*.42,20,1,true,-PI/2-.85,1.7),label(name,'#f4e7c8'),0,h*.48,0);l.castShadow=false}void g;return c}
 const puffWhite=plain(0xfdf8f4,.9);jar(4.40,.42,worktop,.062,.17,null,'COCOA');jar(4.20,.60,worktop,.070,.19,puffWhite,'MALLOWS');jar(4.42,1.30,worktop,.055,.2,plain(0xc89a5a,1),'OATS');jar(4.42,1.46,worktop,.055,.16,plain(0xe9dfca,1),'SUGAR');jar(W-.17,-2.75,1.375,.05,.15,plain(0x7a4a28,1));jar(W-.17,-2.60,1.375,.05,.13,plain(0xb0382c,1));jar(W-.17,-2.45,1.375,.05,.16,plain(0xd9b04a,1))
 const cup=(m,s=1)=>{const g=new T.Group(),p=[[0,.004],[.028,0],[.034,.004],[.039,.03],[.040,.085],[.0385,.088],[.036,.084],[.034,.03],[.028,.010],[0,.008]].map(([x,y])=>new T.Vector2(x*s,y*s));const b=(q,...a)=>put(q,m,...a,0,0,0,g);b(new T.LatheGeometry(p,34),0,0,0);b(new T.TorusGeometry(.021*s,.0062*s,10,22,PI*1.25).rotateZ(-PI*.62),.041*s,.046*s,0);return g}
 const glaze=[plain(0xb8432f,.25),plain(0x41677a,.25),plain(0xe0a84a,.25),china];for(let i=0;i<5;i++){const c=cup(glaze[i%4]);c.position.set(W-.17,1.735,-2.80+i*.22);c.rotation.y=2.4+i*.5;room.add(c)}for(let i=0;i<4;i++)put(new T.CylinderGeometry(.09,.06,.014,28),china,W-.17,1.385+i*.012,-2.12)
 put(new T.CylinderGeometry(.010,.010,1.1,8).rotateX(PI/2),iron,W-.10,2.35,.95);for(let i=0;i<3;i++){const r=.10-.018*i,z=.62+i*.30;put(new T.CylinderGeometry(r,r*.92,.05,26).rotateZ(PI/2),plain(0xb5673a,.28,.85),W-.13,2.02+r*.1,z);put(new T.BoxGeometry(.012,.24,.024),iron,W-.12,2.02+r+.10,z)}
 for(const x of [3.05]){put(new T.CylinderGeometry(.006,.006,.75,6),iron,x,2.50,-.3);put(new T.ConeGeometry(.20,.16,30,1,true),new T.MeshStandardMaterial({color:0x3e5a52,roughness:.45,side:T.DoubleSide}),x,2.10,-.3);const b=put(new T.SphereGeometry(.045,16,12),new T.MeshBasicMaterial({color:0xffe6b8}),x,2.05,-.3);b.castShadow=false}
 yield
 // ---- a small decorated tree, books and pictures ----
 yield;const fir=[plain(0x23493a,1),plain(0x2f5a45,1)];put(new T.CylinderGeometry(.03,.04,.3,10),dark,-3.75,.22,2.35);put(new T.CylinderGeometry(.17,.13,.20,20),plain(0x8a5a32,.95),-3.75,.10,2.35);for(let i=0;i<330;i++){if(i%60===59)yield;const u=i/330,h=.32+u*1.28,r=(1-u)*.52+.02,a=i*2.4,l=r*R(.75,1.05);put(new T.ConeGeometry(.034+.03*(1-u),l,5,1).translate(0,l/2,0).rotateZ(-PI/2-.30+.25*u),fir[i%2],-3.75,h,2.35,0,a,0)}for(let i=0;i<34;i++){const u=(i+.5)/34,h=.42+u*1.12,r=((1-u)*.52+.02)*.86,a=i*2.05;const m=i%3===0?[red,brass,china][i%9/3|0]:bulbs[i%4];put(new T.SphereGeometry(i%3?.013:.030,14,12),m,-3.75+r*cos(a),h-r*.20,2.35+r*sin(a)).castShadow=i%3===0}
 {const s=new T.Shape();for(let i=0;i<10;i++){const a=i*PI/5+PI/2,r=i%2?.030:.075;s[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))}put(new T.ExtrudeGeometry(s,{depth:.016,bevelSize:.004,bevelThickness:.004}),brass,-3.75,1.68,2.34)}
 const gifts=[[-3.35,.09,2.72,.24,.18,.20,0x3f6f86],[-3.98,.07,2.86,.20,.14,.26,0xb4402f],[-3.3,.06,2.3,.18,.12,.16,0x4c7a56]];for(const [x,y,z,w,h,d,c] of gifts){put(new RoundedBoxGeometry(w,h,d,2,.006),plain(c,.6),x,y,z,0,x*3);put(new T.BoxGeometry(w*1.01,h*1.01,.022),brass,x,y,z,0,x*3);put(new T.BoxGeometry(.022,h*1.01,d*1.01),brass,x,y,z,0,x*3)}
 for(const s of [-1,1])put(plank(.30,1.75,.03),pale,-W+.20,.875,-.35+s*.42);for(let i=0;i<5;i++)put(plank(.30,.028,.84),pale,-W+.20,.10+i*.40,-.35);const covers=[0x7c2f2a,0x2f4e63,0x49694c,0xb98634,0x5b3d61,0xc9bfa6,0x874d2b].map(c=>plain(c,.75));for(let i=0;i<4;i++)for(let z=-.74,k=0;z<.02-(i%2)*.14;k++){const w=R(.022,.045),h=R(.19,.29);put(new T.BoxGeometry(R(.15,.20),h,w),covers[(k*3+i)%7],-W+.21,.115+i*.40+h/2,z+w/2,0,0,0);z+=w+.002}
 const picture=(x,y,z,ry,w,h,draw)=>{put(plank(w+.09,h+.09,.03),pale,x,y,z,0,ry);const m=put(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:paint(384,Math.round(384*h/w),draw),roughness:.7}),x+sin(ry)*.018,y,z+cos(ry)*.018,0,ry);m.castShadow=false};const land=(sky,snow)=>(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,sky);g.addColorStop(1,'#f6e3c8');c.fillStyle=g;c.fillRect(0,0,w,h);for(let k=0;k<3;k++){c.fillStyle=['#8fa6bb','#6d8a92',snow][k];c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=8)c.lineTo(x,h*(.45+k*.17)-h*.12*abs(sin(x*.012*(k+1)+k*2))*(3-k)/2);c.lineTo(w,h);c.fill()}for(let i=0;i<9;i++){const x=(i*71)%w,y=h*(.80+.12*sin(i)),s=h*.2;c.fillStyle='#2f4a42';c.beginPath();c.moveTo(x-s*.25,y);c.lineTo(x,y-s);c.lineTo(x+s*.25,y);c.fill()}}
 picture(-1.9,1.72,-D+.06,0,.62,.44,land('#6c8fb5','#f1f5f9'));picture(2.0,1.74,-D+.06,0,.46,.56,land('#c58a6a','#fdf3ea'));yield* batching(still)
 yield
 // ---- light ----
 const hearth=new T.PointLight(0xff8a3c,10,9,1.7);hearth.position.set(0,.62,-2.45);const lamp=new T.PointLight(0xffd3a0,5.5,7,1.8);lamp.position.set(3.0,1.95,-.3);const bedside=new T.PointLight(0xffb86a,1.6,4,1.8);bedside.position.set(-2.9,.92,-2.95);const table=new T.PointLight(0xffc27a,2.0,5,1.8);table.position.set(-.6,2.1,1.2);room.add(hearth,lamp,bedside,table)
 yield
 // ---- things for making hot chocolate ----
 const props=new T.Group();room.add(props);const mv=(g)=>{props.add(g);return g},pan=mv(new T.Group()),copper=new T.MeshStandardMaterial({color:0xc4713f,roughness:.26,metalness:.85,side:T.DoubleSide});put(new T.LatheGeometry([[0,0],[.085,0],[.092,.01],[.094,.095],[.098,.098]].map(p=>new T.Vector2(...p)),36),copper,0,0,0,0,0,0,pan);put(new T.CylinderGeometry(.0105,.0125,.20,12).rotateZ(PI/2),dark,-.19,.078,0,0,0,.12,pan)
 const milk=new T.MeshStandardMaterial({color:0xfdf9f0,roughness:.25}),drink=new T.MeshStandardMaterial({color:0x6a3a20,roughness:.22}),inPan=put(new T.CircleGeometry(.088,30).rotateX(-PI/2),milk,0,.02,0,0,0,0,pan);inPan.castShadow=false
 const jug=mv(new T.Group());put(new T.LatheGeometry([[0,0],[.042,0],[.056,.04],[.052,.10],[.036,.15],[.042,.175],[.039,.175],[.033,.15]].map(p=>new T.Vector2(...p)),30),china,0,0,0,0,0,0,jug);put(new T.TorusGeometry(.036,.0075,10,24,PI*1.1).rotateZ(PI*.45),china,-.048,.10,0,0,0,0,jug)
 const spoon=mv(new T.Group());put(new T.CylinderGeometry(.0065,.0075,.24,10),pale,0,.13,0,0,0,0,spoon);put(new T.SphereGeometry(.022,16,12).scale(1,1.4,.45),pale,0,.0,0,0,0,0,spoon)
 const mug=mv(cup(plain(0xb8432f,.24),1.12)),inMug=put(new T.CircleGeometry(.0385,28).rotateX(-PI/2),drink,0,.02,0,0,0,0,mug);inMug.castShadow=false;const mallows=[];for(let i=0;i<4;i++){const m=put(new T.CylinderGeometry(.0105,.0105,.015,14),puffWhite,.016*cos(i*1.7),.09,.016*sin(i*1.7),.5*sin(i),i,.4*cos(i),mug);m.visible=false;mallows.push(m)}
 const stream=put(new T.CylinderGeometry(.005,.0035,1,8).translate(0,-.5,0),milk,0,0,0,0,0,0,props);stream.visible=false;stream.castShadow=false
 const wisps=[];for(let i=0;i<9;i++){const s=new T.Sprite(new T.SpriteMaterial({map:flake,color:0xffffff,transparent:true,opacity:0,depthWrite:false}));s.userData.k=i/9;room.add(s);wisps.push(s)}
 const HOME={pan:[4.05,worktop+.01,-.18],jug:[4.22,worktop,.20],spoon:[4.02,worktop+.012,.42],mug:[3.99,worktop,.20]}
 yield
 // ---- where you cannot walk ----
 const rects=[[-1.2,1.2,-3.4,-2.55],[-4.6,-3.15,-3.4,-.95],[-3.15,-2.68,-3.4,-2.88],[3.84,4.6,-3.4,1.7],[-4.6,-4.2,-.82,.12]],rounds=[[-1.35,-1.35,.42],[1.35,-1.35,.42],[tx,tz,.56],[tx-.86,tz,.20],[tx+.86,tz,.20],[-3.75,2.35,.50],[-3.3,2.6,.22]]
 const solid=(x,z)=>{x-=OX;return rects.some(([a,b,c,d])=>x>a-.17&&x<b+.17&&z>c-.17&&z<d+.17)||rounds.some(([a,b,r])=>hypot(a-x,b-z)<r+.16)}

 yield
 // ---- what you can do ----
 const chairSit=pose({hips:[-8],spine:[6],chest:[4],neck:[2],head:[2],thigh:[-80,0,5],shin:[84],foot:[2],upperarm:[-22,0,4],forearm:[-34]},{pos:[0,-.215,-.02],free:1}),deep=pose({hips:[-20],spine:[8],chest:[4],neck:[6],head:[8],thigh:[-74,0,6],shin:[78],foot:[6],upperarm:[-14,0,-6],forearm:[-30]},{pos:[0,-.165,-.10],free:1}),sleep=flat(9,4,{neck:[12],head:[10]});sleep.pos=[0,-.075,-.42];sleep.free=[1];sleep.lie=[0]
 const cook=pose({hips:[5],spine:[10],chest:[8],neck:[4],head:[8]},{pos:[0,-.004,.0]})
 const spots=[
  {id:'cook',x:3.58,z:.02,face:-PI/2,r:.75},
  {id:'fire',x:0,z:-2.20,face:0,r:.55,text:'put a log on the fire'},
  {id:'sit',x:-1.35,z:-1.35,out:[-.96,-.76],see:[.45,-.20,2.1],face:2.55-PI,r:1.0,pose:deep,text:'sit by the fire'},{id:'sit',x:1.35,z:-1.35,out:[.96,-.76],see:[-.45,-.20,2.1],face:PI-2.55,r:1.0,pose:deep,text:'sit by the fire'},
  {id:'sit',x:tx-.86,z:tz,out:[tx-1.0,tz-.55],see:[PI+.35,-.22,1.9],face:-PI/2,r:.75,pose:chairSit,text:'sit at the table'},{id:'sit',x:tx+.86,z:tz,out:[tx+1.0,tz-.55],see:[PI-.35,-.22,1.9],face:PI/2,r:.75,pose:chairSit,text:'sit at the table'},
  {id:'bed',x:-3.85,z:-2.05,out:[-2.85,-1.75],see:[.85,-.50,1.9],face:PI,r:.85,pose:sleep,text:'lie down for a rest'}]
 // Sitting down: turn round, reach back, lower, settle. Bed: sit on the edge, swing the legs up, lie back.
 const back=pose({hips:[26],spine:[16],chest:[6],neck:[-6],head:[-12],thigh:[-48,0,5],shin:[60],foot:[-14],upperarm:[34,0,6],forearm:[-8]},{pos:[0,-.10,-.05]})
 const lean=(p,k)=>{const q=structuredClone(p);q.hips[0]+=20*k;q.thighL[0]-=12*k;q.thighR[0]-=12*k;q.spine[0]+=6*k;q.head[0]-=8*k;q.pos=[p.pos[0],p.pos[1]+.02*k,p.pos[2]+.05*k];return q}
 const lower=p=>track([[0,pose({},{free:0})],[.42,{...back,free:[0]}],[.92,lean(p,1)],[1.35,p]]),CHAIR=1.35,BED=3.2
 const edgeSit=pose({hips:[-2],spine:[10],chest:[6],neck:[2],head:[4],thigh:[-80,0,5],shin:[76],foot:[10],upperarm:[18,0,14],forearm:[-6]},{pos:[0,-.065,-.02],free:1})
 const pivot=pose({hips:[-24,0,-5],spine:[18],chest:[12],neck:[4],head:[6],thighL:[-92,0,3],shinL:[62],thighR:[-78,0,6],shinR:[34],foot:[8],upperarm:[42,0,16],forearm:[-4]},{pos:[0,-.055,-.02],free:1})
 const longSit=pose({hips:[-34],spine:[20],chest:[12],neck:[8],head:[10],thigh:[-58,0,4],shin:[14],foot:[14],upperarm:[44,0,10],forearm:[-14]},{pos:[0,-.07,-.12],free:1})
 const toBed=track([[0,pose({},{free:0})],[.42,{...back,free:[0]}],[.95,lean(edgeSit,.8)],[1.35,edgeSit],[1.95,pivot],[2.45,longSit],[BED,sleep]]),bedWay=vec([0,-2.90,-2.02,-PI/2],[.42,-2.98,-2.08,-PI/2],[.95,-3.36,-2.20,-PI/2],[1.35,-3.38,-2.22,-PI/2],[1.95,-3.66,-2.36,-PI*.86],[2.45,-3.83,-2.32,-PI],[BED,-3.85,-2.05,-PI])
 for(const p of spots)if(p.pose&&p.id==='sit')p.down=lower(p.pose)
 const steps=[{text:'warm some milk',time:3.0},{text:'stir in the cocoa',time:4.0},{text:'pour it into your mug',time:3.0},{text:'add marshmallows',time:2.6}]
 let T0=0,walk=0,step=0,doing=null,clock=0,seat=null,w=0,holding=false,sips=0,sipping=0,level=0,steam=0,logTime=0,cups=0,at=null,armed=0,out=null,watch=0
 const v=(x,y,z)=>new T.Vector3(x,y,z),idle={p:v(0,0,0),w:0,f:v(0,0,1),n:v(0,1,0)},F=new T.Vector3(),L=new T.Vector3(),U=new T.Vector3(0,1,0)
 function rest(){pan.position.set(...HOME.pan);pan.rotation.set(0,0,0);jug.position.set(...HOME.jug);jug.rotation.set(0,1.2,0);spoon.position.set(...HOME.spoon);spoon.rotation.set(1.5,.4,0);if(!holding){mug.position.set(...HOME.mug);mug.rotation.set(0,1.9,0)}stream.visible=false}
 function brew(){step=0;level=0;holding=false;sips=0;mallows.forEach(m=>m.visible=false);inMug.visible=false;inPan.visible=false;milk.color.set(0xfdf9f0);rest()}
 brew()
 const nearest=(x,z)=>{let b=null,s=9;for(const p of spots){const [a,c]=p.id==='cook'||p.id==='fire'?[p.x,p.z]:p.out||[p.x,p.z],d=min(hypot(a-x,c-z),hypot(p.x-x,p.z-z))/p.r;if(d<1&&d<s){s=d;b=p}}return b}
 function hint(x,z){if(doing||sipping>0||seat&&w<.95)return null;if(holding&&sips<4&&(seat||!spots.some(p=>p.id!=='cook'&&p===nearest(x-OX,z))))return sips?'have another sip':'drink your hot chocolate';if(seat)return null;const p=nearest(x-OX,z);if(!p)return null;if(p.id==='cook')return holding?null:steps[step].text;return p.id==='fire'&&logTime>0?null:p.text}
 function use(x,z,toast){
  if(doing||sipping>0)return true;const p=seat?null:nearest(x-OX,z)
  if(holding&&(seat||!p||p.id==='cook')){if(sips<4){sipping=.001;return true}return true}
  if(!p)return false
  if(p.id==='cook'){doing=p;clock=0;armed=0}else if(p.id==='fire'){if(logTime>0)return true;doing=p;clock=0;armed=0}else{seat=p;w=0;T0=0;walk=0;at=null;out=null}
  void toast;return true
 }
 // Returns the same instructions as the snow play: movement lock, pose, hands, facing.
 function update(dt,t,s,toast){
  const {a,f,rig}=s,x=s.x-OX,z=s.z,res={slow:holding?.72:.9};let act=null,face=null;const g=rig?.angle??0;F.set(-sin(g),0,-cos(g));L.set(-cos(g),0,sin(g));const local=(l,u,q)=>v(s.x,0,s.z).addScaledVector(L,l).addScaledVector(U,u).addScaledVector(F,q),hold=(p,f,n,k=1)=>({p,w:k,f,n})
  const inRoom=p=>v(p.x+OX,p.y,p.z)
  // walk to the spot first
  if(doing){const d=hypot(doing.x-x,doing.z-z);res.lock=true;face=doing.face;if(!armed){res.vx=clamp((doing.x-x)*5,-1.3,1.3);res.vz=clamp((doing.z-z)*5,-1.3,1.3);clock+=dt;if(d<.05||clock>1.6){armed=1;clock=0}}else{res.vx=(doing.x-x)*4;res.vz=(doing.z-z)*4;clock+=dt}}
  if(doing?.id==='fire'&&armed){const u=clock/2.2,k=smoothstep(u,0,.25)*(1-smoothstep(u,.75,1));act={pose:pose({hips:[26],spine:[20],chest:[12],head:[-10],thigh:[-60,0,8],shin:[80],foot:[-22]},{pos:[0,-.19,-.07]}),w:k,hands:{}};const q=v(OX,.30+.22*(1-smoothstep(u,.35,.6)),-2.52-.28*smoothstep(u,.35,.6));for(const [h,e] of [['L',-1],['R',1]])act.hands[h]=hold(q.clone().add(v(e*.13,0,0)),v(-e*.5,-.3,-.8),v(-e,0,0),k);const m=fuel[0];m.visible=true;const p=q.clone().sub(v(OX,.13,-3.04));m.position.lerp(p,u<.62?1:0);if(u>.62)m.position.lerp(v(-.02,.24,.04),1-Math.exp(-14*dt));if(u>=1){doing=null;logTime=26;toast('The fire crackles up nice and warm')}}
  if(doing?.id==='cook')res.view={yaw:-PI/2+.62,pitch:-.46,distance:1.05,forward:.30}
  if(seat&&!out){watch+=dt;if(watch<2.6)res.view={yaw:seat.see[0],pitch:seat.see[1],distance:seat.see[2],forward:0}}else watch=0
  if(doing?.id==='cook'&&armed){const S=steps[step],u=clamp(clock/S.time,0,1),k=smoothstep(u,0,.12)*(1-smoothstep(u,.90,1));act={pose:cook,w:k,hands:{}};const down=v(.35,-.9,0).normalize();rest()
   if(step===0){const lift=smoothstep(u,.12,.30)*(1-smoothstep(u,.80,.92)),tip=smoothstep(u,.32,.42)*(1-smoothstep(u,.70,.78)),p=v(...HOME.jug).lerp(v(4.03,worktop+.20,-.05),lift);jug.position.copy(p);jug.rotation.set(-1.75*tip,1.2+.37*lift,0,'YXZ');jug.rotation.order='YXZ';const spout=v(4.04,worktop+.24,-.155);stream.visible=tip>.8;stream.material=milk;stream.position.copy(spout);stream.scale.set(1.2,.20,1.2);inPan.visible=u>.38;inPan.position.y=.012+.050*smoothstep(u,.36,.75);act.hands.R=hold(inRoom(jug.position).add(v(-.05,.09,.02)),v(.8,-.2,-.3),v(.2,0,-1),k);act.hands.L=hold(v(OX+3.84,worktop+.08,-.18),v(.9,-.2,.2),v(0,-1,0),k*.9)}
   if(step===1){const a=clock*5.2,mixing=smoothstep(u,.22,.32)*(1-smoothstep(u,.86,.94)),p=v(...HOME.spoon).lerp(v(HOME.pan[0]+.045*cos(a),worktop+.03,HOME.pan[2]+.045*sin(a)),mixing);spoon.position.copy(p);spoon.rotation.set(lerp(1.5,.28*sin(a),mixing),lerp(.4,0,mixing),lerp(0,.35+.12*cos(a),mixing));inPan.visible=true;milk.color.set(0xfdf9f0).lerp(new T.Color(0x6a3a20),smoothstep(u,.30,.80));if(u>.12&&u<.24)stream.visible=false;const top=v(0,.24,0).applyEuler(spoon.rotation).add(spoon.position);act.hands.R=hold(inRoom(top),v(.5,-.8,-.2),v(.3,0,-1),k);act.hands.L=hold(v(OX+3.84,worktop+.09,-.18),v(.9,-.2,.2),v(0,-1,0),k*.9)}
   if(step===2){const lift=smoothstep(u,.12,.32)*(1-smoothstep(u,.80,.93)),tip=smoothstep(u,.34,.44)*(1-smoothstep(u,.72,.79));pan.position.set(...HOME.pan).lerp(v(4.00,worktop+.17,.055),lift);pan.rotation.set(1.02*tip,0,0);stream.visible=tip>.85;stream.material=drink;stream.position.set(3.995,worktop+.155,.185);stream.scale.set(1.3,.12,1.3);milk.color.set(0x6a3a20);inPan.visible=u<.70;inPan.position.y=.062-.045*smoothstep(u,.44,.70);inMug.visible=u>.42;level=smoothstep(u,.42,.74);act.hands.L=hold(inRoom(pan.position).add(v(-.23,.09,0)),v(.8,-.3,.3),v(0,-1,.2),k);act.hands.R=hold(v(OX+3.93,worktop+.05,.27),v(.8,-.1,-.4),v(.1,0,-1),k*.8)}
   if(step===3){const q=u*4.4-.3,n=Math.floor(q),r=q-n,dip=smoothstep(r,.0,.35)*(1-smoothstep(r,.55,.95));const p=v(4.16,worktop+.20,.52).lerp(v(3.98,worktop+.17,.22),smoothstep(r,.30,.62)*(1-smoothstep(r,.85,1)));void dip;for(let i=0;i<4;i++){const m=mallows[i],d=clamp((q-i-.62)/.22,0,1);if(q>i+.62){m.visible=true;m.position.y=lerp(.21,.083,d*d)}}act.hands.R=hold(inRoom(p),v(.5,-.75,-.2),v(0,-.3,-1),k)}
   if(u>=1){step++;doing=null;rest();if(step===4){holding=true;sips=0;toast('Hot chocolate with marshmallows! Take it to the fire')}}}
  // ---- sitting and lying ----
  if(seat){
   const bed=seat.id==='bed',long=bed?BED:CHAIR,start=bed?[-2.90,-2.02]:seat.out;res.lock=true;res.vx=res.vz=0
   if((a||f)&&w>.9&&!sipping&&!out)out=true
   if(!at){// Walk over to the right spot first.
    const dx=start[0]-x,dz=start[1]-z,d=hypot(dx,dz);walk+=dt;if(d<.07||walk>1.5)at=[x,z];else{const k=min(1.35,d*7)/d;res.vx=dx*k;res.vz=dz*k}
   }
   if(at){
    T0=clamp(T0+(out?-1.12:1)*dt,0,long);w=T0/long;const ease=1-smoothstep(T0,0,.42);let px,pz
    if(bed){[px,pz,face]=bedWay(T0)}else{const e=smoothstep(T0,.36,.98);px=lerp(start[0],seat.x,e);pz=lerp(start[1],seat.z,e);face=seat.face}
    if(!out){px=lerp(px,at[0],ease);pz=lerp(pz,at[1],ease)}res.to=[OX+px,pz]
    const P=bed?toBed(T0):seat.down(T0);act={pose:P,w:smoothstep(T0,0,.22),free:clamp(P.free[0],0,1),hands:{},lie:bed?smoothstep(T0,2.45,BED)*.99:0}
    if(out&&T0<=0){seat=null;at=out=null;act=null}
   }}
  // ---- the mug in your hands ----
  if(holding){let k=0;if(sipping>0){sipping+=dt;const u=sipping/2.6;k=smoothstep(u,.0,.30)*(1-smoothstep(u,.72,1));if(u>=1){sipping=0;sips++;if(sips>=4){cups++;brew();toast(cups>1?`Yum! That was cup number ${cups}`:'All gone. Yum! You can make another')}}}
   if(holding){const high=seat?.id==='sit'?-.20:seat?.id==='bed'?.02:0,p=local(.0,lerp(.80,.985,k)+high,lerp(.20,.155,k)+(seat?.id==='sit'?-.02:0));if(seat?.id==='bed')p.copy(v(OX+seat.x,.86+.05*k,seat.z-.72+(-.12)*k));act??={hands:{}};act.hands??={};act.w??=0;for(const [h,q] of [['L',1],['R',-1]]){const side=L.clone().multiplyScalar(q);act.hands[h]=hold(p.clone().addScaledVector(side,.052).add(v(0,.045,0)),F.clone().multiplyScalar(.75).addScaledVector(side,-.45).add(v(0,.25,0)),side.clone().negate(),1)}
    if(k>0){act.add={head:[-9*k,0,0],neck:[-5*k,0,0],chest:[-2*k,0,0]};act.addW=1}
    mug.position.copy(p).sub(v(OX,0,0));mug.quaternion.setFromAxisAngle(U,g+PI/2);mug.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(L,-(.85+.12*sips)*k*(seat?.id==='bed'?0:1)))}}
  level=holding?damp(level,1-sips*.24-(sipping>1.2?.24*clamp((sipping-1.2)/.8,0,1):0),8,dt):level;if(inMug.visible)inMug.position.y=.018+.066*level;inMug.scale.setScalar(.80+.22*level);if(holding)mallows.forEach((m,i)=>{m.visible=i<4-sips;m.position.y=inMug.position.y+.004})
  // ---- fire, candles and steam ----
  logTime=max(0,logTime-dt);if(logTime<=0&&fuel[0].visible&&doing?.id!=='fire')fuel[0].visible=false;const hot=logTime>0?1:0;blaze.value=damp(blaze.value,hot?1.9:1,2,dt);flameTime.value+=dt;const n=.84+.10*sin(t*.011)+.07*sin(t*.027+1)+.05*sin(t*.043);hearth.intensity=(8+3*(blaze.value-1))*n;hearth.position.x=.04*sin(t*.013);char.emissiveIntensity=.10+.16*n;flick.forEach((m,i)=>m.scale.y=1+.16*sin(t*.012+i*2)+.08*sin(t*.031+i))
  const warm=doing?.id==='cook'||step>0;steam=damp(steam,warm||holding?1:0,1.5,dt);const src=holding?mug.position:step>=3?mug.position:pan.position;wisps.forEach((s,i)=>{const k=(s.userData.k+t*.00034)%1;s.position.set(src.x+.018*sin(i*2.1+t*.0011+k*4),src.y+.09+k*.24,src.z+.018*cos(i*1.7+t*.0013+k*3));s.scale.setScalar(.035+.09*k);s.material.opacity=.17*steam*sin(PI*k)})
  if(act){act.hands??={};act.w??=0;for(const h of ['L','R'])act.hands[h]??=idle}
  res.act=act;res.face=face;return res
 }
 return {leaf,solid,hint,use,update,peg:[OX+pegs[1]-.0,1.05,D-.30],reset(){doing=seat=at=out=null;sipping=w=0;brew()},spots,get state(){return {step,holding,sips,seat:seat?.id||null,w,doing:doing?.id||null,cups,burning:logTime>0}}}
}
