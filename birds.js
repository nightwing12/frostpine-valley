// Small winter birds that flit between boughs, posts and the snow, a flock passing over now and then,
// and one snowy owl that watches you, turns its head, and glides off if you come too near.
// Every bird is built feather by feather: overlapping rows over a body form, with separate coverts,
// secondaries, primaries and tail feathers, all drawn from one small painted sheet of feather shapes.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const {sin,cos,PI,abs,hypot,atan2,min,max,sqrt,floor}=Math,{clamp,damp,lerp}=T.MathUtils,smoothstep=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},ang=a=>atan2(sin(a),cos(a))
const lin=c=>new T.Color(c),mixc=(a,b,k)=>a.clone().lerp(b,clamp(k,0,1)),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
let s1=733;const jit=()=>(s1=s1*16807%2147483647)/2147483647-.5

// ---- the feather sheet: eight shapes, base at the bottom, tip at the top ----
const BODY=0,FLIGHT=1,EDGED=2,FLECK=3,BARRED=4,JAY=5,DOWN=6,CRESCENT=7
function sheet(){
 const w=128,h=256,c={width:w*4,height:h*2},d={data:new Uint8Array(w*4*h*2*4)},fr=x=>x-floor(x),hash=n=>fr(sin(n*127.1)*43758.5)
 for(let q=0;q<8;q++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const v=(j+.5)/h,x=((i+.5)/w-.5)*2,a=abs(x)          // v: 0 at the base, 1 at the tip
  const long=q===FLIGHT||q===BARRED||q===JAY,barb=v*(long?64:40)-a*(long?9:8),line=hash(floor(barb*2)+(x>0?500:0)+q*77),split=hash(floor(barb*.55)+(x>0?90:0)+q*31)
  // Outline: narrow quill, full vane, rounded or loose tip.
  let wide=long?min(1,.35+v*3)*sqrt(max(0,1-Math.pow(max(0,v-.80)/.20,2.6))):q===DOWN?min(1,.4+v*2)*sqrt(max(0,1-Math.pow(v,3))):min(1,.45+v*1.9)*sqrt(max(0,1-Math.pow(max(0,v-.45)/.55,2.2)))
  const loose=q===BODY||q===FLECK?.20:q===DOWN?.42:q===CRESCENT?.13:.05;wide*=.97-loose*line*smoothstep(v,.25,.9)-(split>.93?.14:0);const edge=smoothstep(wide-a,0,.07)
  let tone=.86+.14*sin(barb*PI*2)*(long?.7:.55)+.10*(line-.5);tone*=.88+.12*smoothstep(v,.05,.55);const shaft=smoothstep(a,.045,.012)*(1-v*.8)
  let r=tone,g=tone,b=tone;const dark=(m,cr=.17,cg=.15,cb=.14)=>{r=lerp(r,cr*tone,m);g=lerp(g,cg*tone,m);b=lerp(b,cb*tone,m)}
  if(long)r*=(q===BARRED?.97:1)-.10*smoothstep(-x,-.1,.5),g*=1-.10*smoothstep(-x,-.1,.5),b*=1-.10*smoothstep(-x,-.1,.5)
  if(q===EDGED){const e=smoothstep(wide-a,.30,.14)*.9+smoothstep(v,.88,.95);dark(1-min(1,e),.26,.27,.29)}
  const wob=.02*sin(x*7)+.012*line;if(q===FLECK)dark(.92*smoothstep(abs(v+a*.10+wob-.80),.075,.045)*smoothstep(a,.66,.50));if(q===CRESCENT){dark(.95*smoothstep(abs(v+a*a*.16+wob-.78),.085,.055)*smoothstep(a,.86,.74));dark(.85*smoothstep(abs(v+a*a*.12+wob-.50),.055,.035)*smoothstep(a,.70,.55))}
  if(q===BARRED)for(const m of [.30,.48,.66,.84])dark(.90*smoothstep(abs(v+a*.05+wob-m),.036,.020)*smoothstep(a,.80,.62))
  if(q===JAY){for(const m of [.16,.29,.42,.55,.68,.80])dark(.95*smoothstep(abs(v+wob*.6-m),.022,.012),.03,.04,.06);const t=smoothstep(v,.885,.905);r=lerp(r,1.0,0);if(t>0){r=lerp(r,1,t);g=lerp(g,1,t);b=lerp(b,1,t)}}
  if(!long)dark(shaft*.10);else dark(shaft*.35);const o=((1-(q>>2))*h+j)*c.width+(q&3)*w+i,to=n=>255*Math.pow(clamp(n,0,1),1/2.2);d.data.set([to(r),to(g),to(b),255*edge],o*4)}
 const t=new T.DataTexture(d.data,c.width,c.height);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;t.anisotropy=8;return t
}
let plume=null;const plumage=()=>plume??=new T.MeshStandardMaterial({map:sheet(),vertexColors:true,alphaTest:.38,alphaToCoverage:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,side:T.DoubleSide,roughness:.82,envMapIntensity:.9})
const horn=(c,r=.38)=>new T.MeshStandardMaterial({color:c,roughness:r}),gloss=new T.MeshPhysicalMaterial({color:0x0b0705,roughness:.05,clearcoat:1,envMapIntensity:1.8})
// Collects single feathers into one mesh.
function quilt(){
 const P=[],N=[],U=[],C=[],I=[],s=V(),n=V(),p=V(),d=V(),q=new T.Quaternion()
 return {
  // root, direction it points, outward normal, length, width; cup rounds it over the body and lift raises the tip.
  add(root,dir,out,len,wide,kind,color,{lift=.10,cup=.30,tip=color,curl=0,fine=false,soft=0}={}){
   d.copy(dir).normalize();n.copy(out).addScaledVector(d,-out.dot(d)).normalize();q.setFromAxisAngle(n,jit()*.13);d.applyQuaternion(q);s.crossVectors(n,d);const nv=fine?5:LITE?2:3,nu=2,o=P.length/3,cx=(kind&3)/4,cy=kind>>2?0:.5,tone=1+jit()*(soft?.07:.12)
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const v=j/nv,x=i/nu*2-1;p.copy(root).addScaledVector(d,v*len).addScaledVector(s,x*wide*.5).addScaledVector(n,lift*len*v-cup*wide*.5*x*x-curl*len*v*v);P.push(p.x,p.y,p.z);const m=V().copy(n).addScaledVector(s,x*cup*1.1).addScaledVector(d,-lift*.6+curl*v*1.6).normalize().lerp(out,soft).normalize();N.push(m.x,m.y,m.z);U.push(cx+(.012+(i/nu)*.976)*.25,cy+(.006+v*.988)*.5);const k=mixc(color,tip,v).multiplyScalar(tone);C.push(k.r,k.g,k.b)}
   for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i,b=a+nu+1;I.push(a,b,a+1,a+1,b,b+1)}
  },
  done(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g}}
}
// A form along a path of [y,z] with [half width, half height]. at(u,a): point, normal and the direction towards the start (the tail).
function form(path,radii){
 const c=new T.CatmullRomCurve3(path.map(([y,z])=>V(0,y,z))),r=new T.CatmullRomCurve3(radii.map(([a,b])=>V(a,b,0))),upright=abs(path.at(-1)[0]-path[0][0])>abs(path.at(-1)[1]-path[0][1]),p=V(),t=V(),q=V(),n=V()
 const point=(u,a,o)=>{u=clamp(u,0,1);c.getPoint(u,p);c.getTangent(u,t);r.getPoint(u,q);n.set(0,t.z,-t.y);if(upright?n.z>0:n.y<0)n.negate();return o.copy(p).addScaledVector(n,cos(a)*max(.0003,q.y)).add(V(sin(a)*max(.0003,q.x),0,0))}
 const at=(u,a)=>{const e=.012,P=point(u,a,V()),A=point(u-e,a,V()),B=point(u+e,a,V()),L=point(u,a-.05,V()),R=point(u,a+.05,V()),back=A.sub(B).normalize(),N=V().crossVectors(back,R.sub(L)).normalize();c.getPoint(clamp(u,0,1),p);if(N.dot(V().copy(P).sub(p))<0)N.negate();return {p:P,n:N,back}}
 const size=u=>{r.getPoint(clamp(u,0,1),q);return (q.x+q.y)/2},length=c.getLength()
 // Plain skin just under the feathers so no light shows between them.
 const skin=(paint,shrink=.93,nu=22,nv=20)=>{const P=[],C=[],I=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const s=at(i/nu,j/nv*2*PI);c.getPoint(i/nu,p);const w=s.p.clone().sub(p).multiplyScalar(shrink).add(p),k=paint(s.p,s.n,i/nu);P.push(w.x,w.y,w.z);C.push(k.r*.72,k.g*.72,k.b*.72)}for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;I.push(a,b,a+1,a+1,b,b+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}
 // Rows of overlapping feathers from the tail towards the head.
 const cover=(Q,{from=0,to=1,len,wide,paint,kind=()=>BODY,dir=null,lift=.10,overlap=2.4,skip=null,soft=.8})=>{const rows=Math.ceil(length*(to-from)*overlap/len);for(let i=0;i<rows;i++){const u=from+(to-from)*(i+.5)/rows,m=max(5,Math.round(2*PI*size(u)*1.55/wide));for(let j=0;j<m;j++){const s=at(clamp(u+jit()*.7*(to-from)/rows,.01,.995),(j+(i&1)*.5+jit()*.35)/m*2*PI);if(skip?.(s.p,s.n))continue;const k=paint(s.p,s.n,u);Q.add(s.p.clone().addScaledVector(s.n,-len*.05),dir?.(s)||s.back,s.n,len*(1+jit()*.2),wide*(1+jit()*.15),kind(s.p,s.n,u),k,{lift,soft})}}}
 return {at,skin,cover,size}
}
const skinMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}),mirror=g=>{const m=g.clone().applyMatrix4(new T.Matrix4().makeScale(-1,1,1)),i=m.index.array;for(let k=0;k<i.length;k+=3){const a=i[k+1];i[k+1]=i[k+2];i[k+2]=a}return m}
const solid=(pts,r,seg=8)=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(...p))),g=new T.TubeGeometry(c,seg,1,7,false),p=g.attributes.position,q=V(),o=V();for(let i=0;i<=seg;i++){c.getPointAt(i/seg,o);const k=r(i/seg);for(let j=0;j<=7;j++){const n=i*8+j;q.fromBufferAttribute(p,n).sub(o).multiplyScalar(k).add(o);p.setXYZ(n,q.x,q.y,q.z)}}g.computeVertexNormals();return g}
// Scaly leg and a gripping foot with curved claws.
function foot(s,x,top,z,size,color,claw){const skin=[],nails=[],y=size*.13;skin.push(solid([[x*.8,top,z-.25*size],[x,top*.45,z-.30*size],[x,y*1.2,z]],u=>size*(.105-.02*sin(u*PI)),10));for(const [a,l] of [[-.42,.80],[0,1],[.42,.82],[PI,.72]]){const dx=sin(a)*s*(a===PI?1:1),dz=cos(a),e=(q,h)=>[x+dx*size*q,h,z+dz*size*q];skin.push(solid([e(0,y),e(l*.35,y*1.5),e(l*.72,y*.95),e(l*.95,y*.85)],u=>size*(.085-.022*u+.010*sin(u*22)),10));nails.push(solid([e(l*.92,y*.95),e(l*1.10,y*1.1),e(l*1.24,0)],u=>size*.050*(1-u*.93),6))}const g=new T.Group();g.add(new T.Mesh(mergeGeometries(skin),horn(color,.62)),new T.Mesh(mergeGeometries(nails),horn(claw,.3)));return g}

const SMALL={
 cardinal:{name:'Red cardinal',size:1.12,pitch:.62,crest:.031,bill:[.0074,.0078,.0135],beak:0xd9573a,leg:0x6b4a42,back:'#8e3126',breast:'#cf2f1c',belly:'#c5331f',cap:'#c42d1b',cheek:'#d2311d',throat:'#15100f',wing:'#8c3a2e',edge:'#b04434',tail:'#93352a',tailLen:.078,wingKind:FLIGHT,covert:BODY,tailKind:FLIGHT,plump:1.08,
  face:(p,q)=>hypot(p.x*1.05,(p.y-.0-.0)*1.0-(-.001))<.0125&&p.z>.0115||p.y<-.006&&p.z>.004?lin('#120d0c'):q},
 chickadee:{name:'Chickadee',size:.80,pitch:.40,head:1.24,bill:[.0032,.0032,.0100],beak:0x211e1d,leg:0x5b646c,back:'#8b897c',breast:'#efebe2',belly:'#dcbf92',cap:'#100e0d',cheek:'#f6f4ee',wing:'#dcdedd',edge:'#ffffff',tail:'#aab0b4',tailLen:.056,wingKind:EDGED,covert:EDGED,tailKind:FLIGHT,plump:1.10,
  face:(p,q)=>p.y>.0052+max(0,-p.z)*.10||p.y<-.0045+.20*max(0,p.z)&&p.z>-.006&&abs(p.x)<.0135+p.z*.1?lin('#100e0d'):q},
 jay:{name:'Blue jay',size:1.30,pitch:.60,crest:.017,bill:[.0048,.0054,.0165],beak:0x1b1b1e,leg:0x35363a,back:'#6d83b4',breast:'#c9cbd0',belly:'#e4e4e4',cap:'#4f78c0',cheek:'#dde3ea',wing:'#4f9be6',edge:'#ffffff',tail:'#4c97e2',tailLen:.086,wingKind:JAY,covert:JAY,tailKind:JAY,plump:.98,
  face:(p,q)=>{if(p.y>.0065-.10*max(0,p.z))return p.z>.013?lin('#16181f'):q;const eye=abs(p.y-.003-.0)<.0016&&p.z>.004,collar=abs(p.z+.0105-.35*p.y)<.0030;return eye||collar?lin('#14161d'):q}},
 bunting:{name:'Snow bunting',size:.98,pitch:.26,bill:[.0040,.0040,.0088],beak:0x2a2523,leg:0x1f1c1b,back:'#86694f',breast:'#f7f5f1',belly:'#fbfaf8',cap:'#ead9c2',cheek:'#f4ece0',wing:'#f4f2ee',edge:'#ffffff',tail:'#6a625c',tailLen:.050,wingKind:EDGED,covert:FLIGHT,tailKind:EDGED,plump:1.02,face:(p,q)=>hypot(p.y-.001,p.z+.002)<.005&&p.y<.004?lin('#cfae83'):q}}
const shapes={}
function smallShape(kind){
 if(shapes[kind])return shapes[kind];const S=SMALL[kind],c=k=>lin(S[k]),f=S.plump,back=V(0,0,-1)
 const trunk=form([[.004,-.046],[.001,-.032],[-.003,-.010],[.000,.012],[.011,.030],[.022,.041],[.031,.047]],[[.006,.006],[.0185*f,.018*f],[.0295*f,.0285*f],[.0318*f,.0305*f],[.0268*f,.0262*f],[.0205,.0200],[.0140,.0140]])
 const paint=(p,n)=>{let q=mixc(c('back'),c('breast'),smoothstep(-n.y+max(0,abs(n.x)-.6)*.35,-.10,.18));q=mixc(q,c('belly'),smoothstep(-p.z,-.012,.022)*smoothstep(-n.y,-.05,.25));if(kind==='chickadee')q=mixc(q,c('belly'),smoothstep(abs(n.x),.45,.8)*smoothstep(-n.y,-.2,.1)*.9);if(kind==='chickadee'&&p.z>.030&&p.y>.0215&&n.y<.3&&abs(p.x)<.013)q=lin('#100e0d');if(kind==='jay')q=mixc(q,lin('#191b22'),smoothstep(abs(p.z-.0335+max(0,n.y)*.012),.0030,.0016)*smoothstep(-n.y,-.9,-.3));return q}
 const Q=quilt(),fine=LITE?1.35:1;trunk.cover(Q,{from:.05,to:.99,len:.0150,wide:.0062*fine,paint,kind:()=>DOWN,lift:.03,overlap:2.6});const body=Q.done(),under=trunk.skin(paint,.95)
 const skull=form([[.000,-.0185],[.0025,-.012],[.0030,.000],[.0005,.0110],[-.0010,.0180]],[[.0100,.0110],[.0172,.0172],[.0190,.0182],[.0146,.0134],[.0062,.0066]]),EY=V(.0166,.0040,.0062)
 const face=(p,n)=>{let q=mixc(c('cheek'),c('cap'),smoothstep(p.y,.002,.008));return S.face(p,q)}
 const H=quilt(),near=p=>hypot(abs(p.x)-EY.x,p.y-EY.y,p.z-EY.z);skull.cover(H,{from:.02,to:.93,len:.0072,wide:.0034*fine,paint:face,kind:()=>DOWN,lift:.02,overlap:2.7,skip:(p)=>near(p)<.0036})
 // The crest is swept back to one point.
 if(S.crest)for(let i=0;i<64;i++){const u=i/63,x=jit()*.013,z=.011-u*.021,b=V(x,.0155-abs(x)*.35+(.5-abs(u-.5))*.004,z),d=V(jit()*.003,.0165+S.crest*(kind==='cardinal'?.74:.42),-.019-u*.004).sub(b),l=d.length();H.add(b,d.normalize(),V(x*70,.75,.6-u*1.3),l*(.86+.10*((i*7)%5)/4),.0066,BODY,c('cap'),{lift:.02,cup:.5})}
 // Folded wing: long primaries, secondaries stacked above them, then two rows of coverts and the shoulder.
 const W=quilt(),d=V(-.05,.03,-1).normalize(),up=V(-.52,.85,0).normalize(),out=V(.86,.50,.10).normalize(),A=V(.0318*f,.0010,.0210),place=(s,t,o)=>A.clone().addScaledVector(d,s).addScaledVector(up,t).addScaledVector(out,o-t*t*9-7*Math.pow(max(0,s-.004),2)),wc=c('wing'),ec=c('edge'),black=lin('#1c1a19')
 const white=kind==='bunting',far=kind==='jay'?lin('#5f9fe0'):kind==='bunting'?lin('#5a524c'):wc;for(let i=0;i<6;i++)W.add(place(.018+i*.0022,.0015+i*.0010,-.0040+i*.0004),d.clone().addScaledVector(up,-.05+i*.018),out,.060+i*.0035,.0092,white?FLIGHT:S.wingKind===JAY?FLIGHT:S.wingKind,far,{lift:-.10,curl:.14,cup:.22,fine:true})
 for(let i=0;i<8;i++)W.add(place(.014-i*.0010,.0035+i*.0024,-.0020+i*.0005),d.clone().addScaledVector(up,.015*i-.06),out,.050-i*.0022,.0098,white?(i>4?EDGED:BODY):S.wingKind,white?(i>4?ec:ec):wc,{lift:-.06,curl:.12,cup:.25,fine:true})
 for(let i=0;i<9;i++)W.add(place(.004-i*.0006,.0000+i*.0024,.0012+i*.0002),d.clone().addScaledVector(up,.03),out,.0225,.0088,white?BODY:S.covert,white?ec:kind==='cardinal'?mixc(wc,ec,.5):wc,{lift:.03,cup:.35})
 for(let r=0;r<3;r++)for(let i=0;i<8;i++)W.add(place(-.007-r*.005,.0005+i*.0025+r*.0006,.0022+r*.0002),d,out,.0150,.0084,BODY,kind==='jay'?c('back'):kind==='chickadee'?lin('#8d9194'):white?(r?c('back'):ec):kind==='cardinal'?c('cap').multiplyScalar(.80):wc,{lift:.04,cup:.4})
 const fold=W.done()
 const R=quilt(),tc=c('tail');for(let i=0;i<10;i++){const x=(i-4.5)/4.5,k=abs(x);R.add(V(x*.0050,.0060-k*.0020+(i%2)*.0004,-.040),V(x*.085,-.02,-1),V(x*.30,1,0),S.tailLen*(1-.06*k*k),.0100,k>.7&&(kind==='chickadee'||kind==='jay')?(kind==='jay'?JAY:EDGED):S.tailKind,tc,{lift:0,cup:.16,fine:true})}const tail=R.done()
 // Open wing for flight, in two parts that bend at the wrist.
 const open=quilt(),hand=quilt(),wk=S.wingKind===JAY?JAY:FLIGHT,lift=V(0,1,0),fw=kind==='chickadee'?lin('#8f9498'):white?ec:wc
 for(let i=0;i<8;i++)open.add(V(.002+i*.0066,-.0005*i,-.002),V(.05+i*.02,0,-1),lift,.045,.0115,wk,fw,{lift:0,cup:.12,fine:true});for(let r=0;r<3;r++)for(let i=0;i<10;i++)open.add(V(.001+i*.0055,.0014+r*.0010,.004+r*.0045),V(.05,0,-1),lift,.0200-r*.003,.0088,r?BODY:S.covert===JAY?JAY:BODY,kind==='jay'&&r?c('back'):kind==='cardinal'?c('cap').multiplyScalar(.85):fw,{lift:.02,cup:.3})
 for(let i=0;i<9;i++){const a=.12+i*.135;hand.add(V(.001+i*.0030,.0004*i,.001),V(sin(a),0,-cos(a)),lift,.048+.018*sin((i+1)/9*PI*.62),.0105,FLIGHT,white?black:fw,{lift:0,cup:.12,fine:true})}for(let r=0;r<2;r++)for(let i=0;i<7;i++)hand.add(V(.001+i*.0044,.0016+r*.001,.004+r*.004),V(.35+i*.08,0,-1),lift,.0175,.0085,BODY,kind==='cardinal'?c('cap').multiplyScalar(.85):white?ec:fw,{lift:.02,cup:.3})
 const w1=open.done(),w2=hand.done();return shapes[kind]={S,body,under,head:H.done(),scalp:skull.skin(face,.955),folds:[fold,mirror(fold)],tail,w1:[w1,mirror(w1)],w2:[w2,mirror(w2)],EY}
}
const feather=g=>{const m=new T.Mesh(g,plumage());m.receiveShadow=true;return m}
function smallBird(kind){
 const G=smallShape(kind),{S,EY}=G,wrap=new T.Group(),torso=new T.Group(),head=new T.Group(),tail=feather(G.tail);wrap.add(torso);torso.position.y=.041;torso.add(new T.Mesh(G.under,skinMat),feather(G.body),head,tail);head.position.set(0,.0315,.0455);head.scale.setScalar(S.head||1.12);head.add(new T.Mesh(G.scalp,skinMat),feather(G.head))
 // Bill in two halves with a dark gape between them.
 const [bw,bh,bl]=S.bill,bill=(s,l,h)=>{const g=solid([[0,s*h*.10,.0120],[0,s*h*.12,.0170],[0,s*h*.02-.0004,.0170+l*.55],[0,-h*.14,.0170+l]],u=>1,14),p=g.attributes.position;for(let i=0;i<=14;i++){const u=i/14,k=Math.pow(max(0,1-Math.pow(u,1.7)),.75);for(let j=0;j<8;j++){const n=i*8+j,a=j/7*2*PI;const cy=lerp(s*h*.12,-h*.16,u*u);p.setXYZ(n,cos(a)*bw*.5*k,cy+(s*sin(a)>0?sin(a)*h*.52:sin(a)*h*.06)*k-.0008,.0125+u*(l+.0045))}}g.computeVertexNormals();return g},bm=horn(S.beak,.34);head.add(new T.Mesh(bill(1,bl,bh),bm),new T.Mesh(bill(-1,bl*.93,bh*.72),bm))
 for(const s of [-1,1]){const e=new T.Mesh(new T.SphereGeometry(.00295,18,14),gloss);e.position.set(s*(EY.x-.0010),EY.y,EY.z);const ring=new T.Mesh(new T.TorusGeometry(.0028,.00045,8,20),horn(0x16110f,.7));ring.position.set(s*(EY.x+.0003),EY.y,EY.z);ring.rotation.y=s*1.18;head.add(e,ring)}
 const legs=new T.Group();for(const s of [-1,1]){legs.add(foot(s,s*.0095,.026,.004,.0125,S.leg,0x1d1816));const t=quilt(),q=lin(S.belly);for(let i=0;i<14;i++){const a=i/14*2*PI;t.add(V(s*.0095+.0045*cos(a),.028-(i%2)*.004,.001+.0045*sin(a)),V(-cos(a)*.18,-1,-sin(a)*.18),V(cos(a),.1,sin(a)),.0125,.0065,BODY,q,{lift:.0,cup:.4})}legs.add(feather(t.done()))}wrap.add(legs)
 const folds=G.folds.map(g=>{const m=feather(g);torso.add(m);return m}),wings=[1,-1].map((s,i)=>{const a=new T.Group(),b=new T.Group();a.position.set(s*.018,.014,.020);a.add(feather(G.w1[i]),b);b.position.x=s*.053;b.add(feather(G.w2[i]));torso.add(a);return [a,b,s]})
 wrap.scale.setScalar(S.size*1.15);return {wrap,torso,head,tail,legs,folds,wings,name:S.name,kind,tall:.10,speed:5.6,pitch:S.pitch,ride:.041}
}
function snowyOwl(){
 const white=lin('#f6f5f2'),cream=lin('#efece4'),wrap=new T.Group(),torso=new T.Group(),head=new T.Group();wrap.add(torso);torso.position.y=.02
 const trunk=form([[.035,-.095],[.075,-.066],[.150,-.024],[.235,.004],[.310,.010],[.372,.011],[.430,.014]],[[.034,.034],[.080,.074],[.116,.104],[.122,.108],[.106,.098],[.092,.088],[.070,.066]]),paint=(p,n)=>mixc(white,cream,.4*smoothstep(-n.y,.1,.8)),fine=LITE?1.4:1
 // Backs are strongly marked, the flanks lightly, and the breast and throat stay white.
 const mark=(p,n)=>{const back=smoothstep(-n.z,-.35,.35);if(p.y>.30&&n.z>-.2||n.z>.35)return DOWN;const r=jit()+.5;return back>r*.85+.10?CRESCENT:n.z>.0&&p.y<.29&&r<.55?FLECK:r<.25?FLECK:BODY}
 const Q=quilt();trunk.cover(Q,{from:.03,to:.985,len:.046,wide:.025*fine,paint,kind:mark,lift:.03,overlap:2.5});torso.add(new T.Mesh(trunk.skin(paint,.95),skinMat),feather(Q.done()))
 const skull=form([[-.080,.002],[-.046,.006],[-.006,.010],[.036,.006],[.066,.000],[.084,-.004]],[[.082,.078],[.0935,.087],[.0955,.088],[.082,.077],[.052,.050],[.014,.014]]),EY=V(.0325,.0040,.0885),ed=p=>hypot(abs(p.x)-EY.x,p.y-EY.y)
 const disc=(p,n)=>n.z>.30&&p.y<.046&&p.y>-.060,H=quilt();head.position.set(0,.432,.016)
 skull.cover(H,{from:.04,to:.985,len:.0230,wide:.0115*fine,paint:(p)=>white,lift:.03,overlap:2.7,kind:(p,n)=>disc(p,n)?DOWN:p.y>.030||n.z<-.1?(jit()+.5<(p.y>.03?.62:.40)?FLECK:BODY):BODY,skip:p=>p.z>.05&&ed(p)<.0135,
  dir:s=>{if(!disc(s.p,s.n)||s.p.z<.05)return null;const e=V(Math.sign(s.p.x||1)*EY.x,EY.y,EY.z),d=s.p.clone().sub(e);d.addScaledVector(s.n,-d.dot(s.n));return d.lengthSq()>1e-6?d.normalize():null}})
 // A fine ring of short feathers round each eye, dark at the inner corner, and bristles over the bill.
 for(const s of [-1,1]){for(let r=0;r<2;r++)for(let i=0;i<22;i++){const a=i/22*2*PI,x=cos(a),y=sin(a);H.add(V(s*EY.x+x*(.0135+r*.004),EY.y+y*(.0125+r*.004),EY.z-.0015-r*.003-.010*max(0,s*x)),V(x,y,-.30-.35*max(0,s*x)),V(x*.25,y*.2,1),.016+r*.004,.0085,DOWN,s*x<-.55&&y>-.7?lin('#8b857c'):white,{lift:.05,cup:.3})}
  for(let i=0;i<9;i++)H.add(V(s*(.006+.0015*(i%3)),.010-i*.0040,.0955+.0008*i),V(s*(.42-.03*i),-.75,.42),V(s*.6,.1,1),.024,.0075,DOWN,cream,{lift:.0,cup:.3})}
 torso.add(head);head.add(new T.Mesh(skull.skin(()=>white,.955,18,22),skinMat),feather(H.done()));const lids=[],rim=horn(0x14100e,.6),skinLid=new T.MeshStandardMaterial({color:0xcfc8bd,roughness:.9})
 const iris=new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=128;const k=c.getContext('2d'),g=k.createRadialGradient(64,64,6,64,64,62);g.addColorStop(0,'#050404');g.addColorStop(.40,'#070504');g.addColorStop(.45,'#7a4c06');g.addColorStop(.62,'#e2a00f');g.addColorStop(.86,'#f0b91c');g.addColorStop(1,'#5a3a08');k.fillStyle=g;k.fillRect(0,0,128,128);k.globalAlpha=.28;for(let i=0;i<70;i++){const a=i*.0898;k.strokeStyle=i%2?'#fff0a0':'#8a5a08';k.beginPath();k.moveTo(64+28*cos(a),64+28*sin(a));k.lineTo(64+56*cos(a),64+56*sin(a));k.stroke()}return c})());iris.colorSpace=T.SRGBColorSpace
 for(const s of [-1,1]){const e=new T.Group();e.position.set(s*EY.x,EY.y,EY.z-.0075);e.rotation.y=s*.24;const R=.0128,ball=new T.Mesh(new T.SphereGeometry(R,28,20),new T.MeshPhysicalMaterial({map:iris,roughness:.06,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5}));{const p=ball.geometry.attributes.position,uv=ball.geometry.attributes.uv;for(let i=0;i<p.count;i++)p.getZ(i)>0?uv.setXY(i,.5+p.getX(i)/R*.5,.5+p.getY(i)/R*.5):uv.setXY(i,.99,.5)}
  const lid=new T.Mesh(new T.SphereGeometry(R*1.07,26,12,0,2*PI,0,PI*.5),skinLid),lower=new T.Mesh(new T.SphereGeometry(R*1.05,26,8,0,2*PI,PI*.72,PI*.28),skinLid),ring=new T.Mesh(new T.TorusGeometry(R*.93,.0017,8,30),rim);ring.position.z=.0050;lid.rotation.x=.12;e.add(ball,lid,lower,ring);lids.push(lid);head.add(e)}
 const beak=solid([[0,.004,.090],[0,-.006,.106],[0,-.020,.109],[0,-.034,.100]],u=>.0088*Math.pow(1-u*.97,.6),14);head.add(new T.Mesh(beak,horn(0x121010,.28)))
 const legs=new T.Group();wrap.add(legs);for(const s of [-1,1]){const t=quilt(),x=s*.050,z=.012;for(let r=0;r<5;r++)for(let i=0;i<13;i++){const a=i/13*2*PI,q=.034-r*.002;t.add(V(x+q*cos(a),.085-r*.017,z-.018+q*sin(a)),V(cos(a)*.12,-1,sin(a)*.12),V(cos(a),.1,sin(a)),.040,.021,DOWN,white,{lift:.03,cup:.4})}
  for(const a of [-.42,.02,.46])for(let i=0;i<13;i++){const q=i/13,b=(i%3-1)*1.0,px=x+sin(a)*(.012+q*.036),pz=z+cos(a)*(.012+q*.036);t.add(V(px+cos(a)*b*.006,.015-abs(b)*.005,pz-sin(a)*b*.006),V(sin(a),-.12,cos(a)),V(b*.8,1,0),.021,.0125,DOWN,white,{lift:.06,cup:.5})}
  legs.add(feather(t.done()));const claws=[-.42,.02,.46].map(a=>solid([[x+sin(a)*.058,.012,z+cos(a)*.058],[x+sin(a)*.070,.011,z+cos(a)*.070],[x+sin(a)*.077,-.004,z+cos(a)*.077]],u=>.0040*(1-u*.94),8));legs.add(new T.Mesh(mergeGeometries(claws),horn(0x0e0c0b,.25)))}
 // Folded wing, laid along the flank from the shoulder to beyond the tail.
 const W=quilt(),A=V(.104,.318,.026),d=V(-.13,-.80,-.46).normalize(),out=V(.93,.06,-.10).normalize(),up=V().crossVectors(out,d).normalize();if(up.z>0)up.negate();const place=(s,t,o)=>A.clone().addScaledVector(d,s).addScaledVector(up,t).addScaledVector(out,o-.55*t*t*4-.5*Math.pow(max(0,s-.12),2)),n=t=>out.clone().addScaledVector(up,t*4.5).normalize()
 for(let i=0;i<8;i++)W.add(place(.150+i*.008,.000+i*.004,-.004+i*.0006),d.clone().addScaledVector(up,.02+i*.012),n(.02),.190+i*.008,.034,BARRED,white,{lift:0,cup:.16,fine:true})
 for(let i=0;i<10;i++)W.add(place(.115-i*.004,.004+i*.0085,.001+i*.0008),d.clone().addScaledVector(up,.012*i-.02),n(.02+i*.007),.165-i*.006,.036,BARRED,white,{lift:0,cup:.2,fine:true})
 for(let r=0;r<6;r++)for(let i=0;i<10;i++)W.add(place(.092-r*.024,-.010+i*.0105+(r%2)*.005,.004+r*.0009),d,n(i*.009),.062-r*.004,.030,CRESCENT,white,{lift:.03,cup:.32});const fold=W.done(),folds=[fold,mirror(fold)].map(g=>{const m=feather(g);torso.add(m);return m})
 const R=quilt();for(let i=0;i<11;i++){const x=(i-5)/5;R.add(V(x*.030,.062-abs(x)*.004,-.090),V(x*.17,-.74,-.66),V(x*.3,.66,-.75),.165-.012*x*x,.034,BARRED,white,{lift:0,cup:.14,fine:true})}const tail=feather(R.done());torso.add(tail)
 const inner=quilt(),outer=quilt(),lift=V(0,1,0);for(let i=0;i<12;i++)inner.add(V(.004+i*.0275,-.001*i,-.02),V(.02+i*.014,0,-1),lift,.205,.043,BARRED,white,{lift:0,cup:.10,curl:.05,fine:true});for(let r=0;r<4;r++)for(let i=0;i<14;i++)inner.add(V(.002+i*.024+(r%2)*.01,.004+r*.004,.012+r*.022),V(.04,0,-1),lift,.078-r*.008,.034,r<3?CRESCENT:FLECK,white,{lift:.02,cup:.28})
 for(let i=0;i<11;i++){const a=.14+i*.125;outer.add(V(.004+i*.0185,.0012*i,-.006),V(sin(a),0,-cos(a)),lift,.215+.075*sin((i+2)/12*PI*.72),.042,BARRED,white,{lift:0,cup:.10,curl:.04,fine:true})}for(let r=0;r<4;r++)for(let i=0;i<10;i++)outer.add(V(.002+i*.0215*(1-r*.06),.004+r*.004,.012+r*.018),V(.25+i*.07,0,-1),lift,.072-r*.008,.033,r<3?CRESCENT:FLECK,white,{lift:.02,cup:.28})
 const g1=inner.done(),g2=outer.done(),pair=[[g1,g2],[mirror(g1),mirror(g2)]],wings=[1,-1].map((s,i)=>{const a=new T.Group(),b=new T.Group();a.position.set(s*.080,.295,-.012);a.add(feather(pair[i][0]),b);b.position.x=s*.325;b.add(feather(pair[i][1]));torso.add(a);return [a,b,s]})
 return {wrap,torso,head,tail,legs,folds,wings,lids,name:'Snowy owl',kind:'owl',tall:.55,speed:6.4,owl:true,pitch:0,ride:.02}
}

export function birds(scene,{seen,player}){
 let s0=4711;const rand=()=>(s0=s0*16807%2147483647)/2147483647,all=[],kinds=LITE?['cardinal','chickadee','jay','chickadee']:['cardinal','chickadee','jay','chickadee','cardinal','chickadee','bunting'],flock=[];let spots=[],seats=[],passing=18,bearing=0,clock=0
 const add=b=>{b.wrap.visible=false;b.wrap.userData.explorer=true;b.wrap.rotation.order=b.torso.rotation.order='YXZ';b.p=new T.Vector3();b.v=new T.Vector3(0,0,1);b.state='away';b.clock=0;b.until=1;b.yaw=0;b.flap=0;b.seed=rand()*10;b.look=0;b.closest=99;scene.add(b.wrap);return b}
 for(const k of kinds)all.push(add(smallBird(k)));const owl=add(snowyOwl());for(let i=0;i<(LITE?4:7);i++)flock.push(add(smallBird('bunting')))
 const from=new T.Vector3(),to=new T.Vector3(),m1=new T.Vector3()
 function fly(b,q){b.a=b.p.clone();b.b=new T.Vector3(...q);b.spot=q;const d=b.a.distanceTo(b.b);b.time=max(.7,d/b.speed+.35);b.m=b.a.clone().lerp(b.b,.32);b.n=b.a.clone().lerp(b.b,.72);const rise=b.owl?-.6+d*.02:min(2.4,.5+d*.09),side=(rand()-.5)*d*.25;b.m.y+=rise+max(0,b.b.y-b.a.y)*.2;b.n.y+=rise*.9+max(0,b.a.y-b.b.y)*.1;if(b.owl)b.n.y=min(b.n.y,b.b.y-.25+d*.01);const l=hypot(b.b.x-b.a.x,b.b.z-b.a.z)||1,nx=(b.b.z-b.a.z)/l,nz=-(b.b.x-b.a.x)/l;b.m.x+=nx*side;b.m.z+=nz*side;b.n.x+=nx*side*.6;b.n.z+=nz*side*.6;b.state='fly';b.clock=0}
 const taken=q=>all.some(b=>b.spot===q)||owl.spot===q
 function choose(b,list,px,pz,lo,hi,low){let best=null,score=-1e9;for(let i=0;i<40;i++){const q=list[Math.floor(rand()*list.length)];if(!q||q===b.spot||taken(q))continue;const d=hypot(q[0]-px,q[2]-pz),s=-max(0,lo-d)*4-max(0,d-hi)*1.2-low*max(0,q[1]-player().y-2.4)*.9+rand()*3-(b.owl?0:hypot(q[0]-b.p.x,q[2]-b.p.z)*.08);if(s>score){score=s;best=q}}return best}
 function land(b,q){b.spot=q;b.p.set(...q);b.state='perch';b.clock=0;b.until=3+rand()*8}
 function enter(list,posts,x,z,d=null){spots=list;seats=posts;passing=12+rand()*20;const along=b=>{if(!d||b.state==='away'||hypot(b.p.x+d.x-x,b.p.z+d.z-z)>26)return false;for(const v of [b.p,b.a,b.b,b.m,b.n])v?.add(d);if(b.spot)b.spot=[b.spot[0]+d.x,b.spot[1]+d.y,b.spot[2]+d.z];b.wrap.position.add(d);return true},lo=d?18:5,stay=new Set([...flock,...all,owl].filter(along));for(const b of flock)if(!stay.has(b)){b.state='away';b.wrap.visible=false}for(const b of [...all,owl])if(!stay.has(b)){b.state='away';b.spot=null;b.wrap.visible=false}for(const b of all)if(!stay.has(b)){const q=choose(b,spots,x,z,lo,lo+11,1);if(q)land(b,q)}const near=[...seats].sort((a,b)=>hypot(a[0]-x,a[2]-z)-hypot(b[0]-x,b[2]-z)),q=!stay.has(owl)&&near.find(q=>hypot(q[0]-x,q[2]-z)>(d?18:7));if(q){land(owl,q);owl.yaw=atan2(x-q[0],z-q[2])+.5}owl.closest=99}
 function pose(b,dt,t,px,pz,py){
  const near=hypot(px-b.p.x,pz-b.p.z),flying=b.state==='fly'||b.state==='pass';let pitch=0,roll=0,beat=0,open=flying?1:0
  if(flying){const sp=b.v.length()||1,yaw=atan2(b.v.x,b.v.z),d=ang(yaw-b.yaw);b.yaw+=d*min(1,dt*9);roll=clamp(-d*2.2,-.6,.6);pitch=-Math.asin(clamp(b.v.y/sp,-1,1))
   const u=b.state==='fly'?b.clock/b.time:.5;if(b.owl){const glide=smoothstep(u,.30,.45)*(1-smoothstep(u,.90,.96));b.flap+=dt*2*PI*lerp(3.1,.35,glide);beat=lerp(.72,.10,glide)*sin(b.flap)+.10}else{const burst=sin(t*.0072+b.seed)>-.55||u<.2||u>.85;b.flap+=dt*2*PI*(burst?13:.01);beat=burst?1.0*sin(b.flap):.25;open=burst?1:.35;b.lift=damp(b.lift||0,burst?.05:-.05,5,dt)}
   if(u>.86)pitch-=(u-.86)/.14*.9
  }else{
   if(b.owl){const to=atan2(px-b.p.x,pz-b.p.z),rel=ang(to-b.yaw),want=near<17?clamp(rel,-2.35,2.35):1.5*sin(t*.00019+1)*smoothstep(sin(t*.00041),-.4,.4);b.look=damp(b.look,want,near<17?3.2:1.6,dt);if(near<17&&abs(rel)>2.3)b.yaw+=clamp(rel,-1,1)*dt*.9;b.tilt=damp(b.tilt||0,near<9?.30*sin(t*.0006):0,2,dt)}
   else{b.turn=(b.turn||0)-dt;if(b.turn<0){b.turn=.25+rand()*1.3;b.want=(rand()-.5)*2.2;b.peck=b.ground&&rand()<.5?.35:0;if(rand()<.30&&b.ground)b.hop=.22}if(b.hop>0){b.hop-=dt;b.p.x+=sin(b.yaw)*dt*.35;b.p.z+=cos(b.yaw)*dt*.35;if(b.floor)b.p.y=b.floor(b.p.x,b.p.z)}else b.hop=0;b.look=damp(b.look,b.want||0,16,dt);b.peck=max(0,(b.peck||0)-dt);if(rand()<dt*.35)b.yaw+=(rand()-.5)*1.6}
  }
  b.open=damp(b.open||0,open,flying?14:11,dt);const o=b.open,up=b.pitch;b.wrap.position.copy(b.p);if(b.lift&&flying)b.wrap.position.y+=b.lift;if(b.hop>0)b.wrap.position.y+=.03*sin(PI*b.hop/.22)
  b.wrap.rotation.set(0,b.yaw,0);const lie=b.owl?lerp(0,1.32,o):lerp(-up,.04,o);b.torso.rotation.set(lie+pitch*o+(b.peck>0?.75*sin(PI*b.peck/.35):0),0,roll*o);if(b.owl)b.torso.position.set(0,lerp(b.ride,.06,o),0)
  if(b.owl){b.head.rotation.set(-lie*.86+(1-o)*clamp((b.p.y+.45-py)/max(2,near),-.4,.7)*.8,b.look*(1-o),(b.tilt||0)*(1-o),'YXZ');const blink=smoothstep(sin(t*.0009+b.seed),.994,.998);for(const l of b.lids)l.rotation.x=lerp(-.42,1.35,blink)}
  else b.head.rotation.set(up*(1-o)*.94-pitch*o*.6,b.look*(1-o),0,'YXZ')
  b.legs.visible=o<.6;for(const f of b.folds)f.visible=o<.45;b.tail.rotation.x=b.owl?lerp(0,-.45,o):lerp(b.kind==='jay'||b.kind==='cardinal'?-.10:.12,0,o);for(const [w,h,s] of b.wings){w.visible=o>=.3;w.scale.setScalar(max(.2,o));if(b.owl){w.rotation.set(-1.32*1,0,s*(beat*.9));h.rotation.set(0,0,s*(beat*.55+.35*cos(b.flap)*.5))}else{w.rotation.set(0,s*(1-o)*.9,s*beat);h.rotation.set(0,s*(1-o)*.8,s*(beat*.4-.3*cos(b.flap)))}}
  b.wrap.visible=seen(b.p.x,b.p.y+.1,b.p.z,b.owl?1:.25)&&(b.owl||seen.range(b.p.x,b.p.y,b.p.z)<46)
 }
 function update(dt,t){
  if(dt<=0||!spots.length)return;const {x:px,z:pz,y:py,v}=player();clock+=dt
  for(const b of [...all,owl]){
   if(b.state==='away')continue;b.clock+=dt;const near=hypot(px-b.p.x,pz-b.p.z),d3=hypot(near,max(0,b.p.y-py-1));if(b.state==='perch')b.closest=min(b.closest,d3)
   if(b.state==='perch'){
    const shy=b.owl?(v>2.4?6.5:4.2):(v>2.4?4.2:2.5);if(b.owl){if(d3<shy||near>46&&b.clock>4){const q=choose(b,seats,px,pz,12,24,0);if(q)fly(b,q)}}
    else if(d3<shy||b.clock>b.until||near>34){if(near>40){const q=choose(b,spots,px,pz,22,30,0);if(q&&!seen(q[0],q[1],q[2],1)&&!b.wrap.visible){b.p.set(...q);b.spot=q}}const q=choose(b,spots,px,pz,6,17,1);if(q)fly(b,q);else b.until=b.clock+2}
   }
   if(b.state==='fly'){let u=min(1,b.clock/b.time);const e=u*u*(1.6-.6*u)*.35+u*.65-.0,k=1-e;from.copy(b.p);b.p.set(0,0,0).addScaledVector(b.a,k*k*k).addScaledVector(b.m,3*k*k*e).addScaledVector(b.n,3*k*e*e).addScaledVector(b.b,e*e*e);if(u>=1){b.p.copy(b.b);land(b,b.spot);b.ground=!!b.spot[3];b.floor=b.spot[3]}else b.v.lerp(m1.copy(b.p).sub(from).divideScalar(dt),min(1,dt*12))}
   pose(b,dt,t,px,pz,py)
  }
  // Now and then a small flock crosses overhead.
  passing-=dt;if(passing<0&&flock[0].state==='away'){passing=38+rand()*35;bearing=rand()*6.283;const sx=px-sin(bearing)*42+cos(bearing)*8,sz=pz-cos(bearing)*42-sin(bearing)*8;flock.forEach((b,i)=>{b.p.set(sx+(rand()-.5)*5-sin(bearing)*i,py+6+rand()*2.4,sz+(rand()-.5)*5-cos(bearing)*i);b.yaw=bearing;b.state='pass';b.clock=0;b.v.set(sin(bearing)*8,0,cos(bearing)*8)})}
  for(const b of flock)if(b.state==='pass'){b.clock+=dt;const w=bearing+.35*sin(b.clock*.5+.2*b.seed);b.v.set(sin(w)*8.4,.7*sin(b.clock*2.2+b.seed),cos(w)*8.4);b.p.addScaledVector(b.v,dt);if(b.clock>11){b.state='away';b.wrap.visible=false}else pose(b,dt,t,px,pz,py)}
 }
 return {all,owl,flock,enter,update,pass(){passing=0},subjects(){return [...all,owl,...flock].filter(b=>b.state!=='away'&&b.wrap.visible).map(b=>({name:b.name,key:b.kind,x:b.p.x,z:b.p.z,y:b.p.y+b.tall*(b.owl?.72:.6),size:b.owl?.6:.14,small:!b.owl}))},startle(x,z){for(const b of all)if(b.state==='perch'&&hypot(b.p.x-x,b.p.z-z)<4)b.until=0}}
}
