// The camera and film. The scene is drawn in linear light with room for real brightness, then: contact shading in
// corners and under things, a soft glow round bright light, sun shafts between the trees, a shallow focus while
// looking closer, and one filmic grade. Costly parts switch themselves off on slower devices (see main.js, tune).
import * as T from 'three'
import {SUN_DIR,FILM} from './look.js'
const VERT='void main(){gl_Position=vec4(position.xy,1.,1.);}'
const HEAD='precision highp float;precision highp sampler2D;uniform vec2 uSize;out vec4 o;\n'
const DEPTH=`uniform sampler2D uDepth;uniform vec2 uClip;uniform vec2 uLens;
 float far(vec2 u){float d=texture(uDepth,u).r*2.-1.;return 2.*uClip.x*uClip.y/(uClip.y+uClip.x-d*(uClip.y-uClip.x));}
 vec3 at(vec2 u){float z=far(u);return vec3((u*2.-1.)*uLens*z,-z);}
 float dither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`
export function film(renderer){
 // Phones: straight to the screen, with the browser's own antialiasing. Each surface develops its own light (look.js),
 // which costs next to nothing; the passes below would take longer than the whole scene.
 if(LITE){renderer.toneMapping=T.CustomToneMapping;return {level:0,exposure:1,warm:0,render(scene,cam){renderer.toneMappingExposure=this.exposure;renderer.render(scene,cam)}}}
 const gl=renderer.getContext(),hdr=!!(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')),type=hdr?T.HalfFloatType:T.UnsignedByteType
 const target=(o={})=>new T.WebGLRenderTarget(4,4,{type,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,...o})
 const main=target({depthBuffer:true,stencilBuffer:true,samples:Math.min(4,gl.getParameter(gl.MAX_SAMPLES))});main.depthTexture=new T.DepthTexture(4,4,T.UnsignedInt248Type,undefined,undefined,undefined,T.NearestFilter,T.NearestFilter,undefined,T.DepthStencilFormat)
 const LEVELS=LITE?4:5,down=Array.from({length:LEVELS},()=>target()),glow=Array.from({length:LEVELS-1},()=>target()),ao=target({type:T.UnsignedByteType}),proof=target({type:T.UnsignedByteType}),shafts=target()
 const flat=new T.OrthographicCamera(-1,1,1,-1,0,1),tri=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)));tri.frustumCulled=false
 const stage=new T.Scene();stage.add(tri)
 const shared={uDepth:{value:main.depthTexture},uClip:{value:new T.Vector2()},uLens:{value:new T.Vector2()}}
 const pass=(frag,uniforms={},extra={})=>new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:VERT,fragmentShader:HEAD+frag,uniforms:{uSize:{value:new T.Vector2()},...uniforms},depthTest:false,depthWrite:false,toneMapped:false,...extra})
 const shrink=pass(`uniform sampler2D uFrom;uniform float uFirst;void main(){vec2 u=gl_FragCoord.xy/uSize,e=.5/uSize;vec3 a=max(texture(uFrom,u).rgb,0.),s=a*4.;float w=4.;
   for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;vec3 c=max(texture(uFrom,u+q*e).rgb,0.);s+=c*2.;w+=2.;c=max(texture(uFrom,u+(i<2?vec2(q.x*2.,0.):vec2(0.,q.x*2.))*e).rgb,0.);s+=c;w+=1.;}
   s/=w;if(uFirst>.5){if(!(dot(s,vec3(1.))<1e4))s=vec3(0.);s=min(s,vec3(14.));}o=vec4(s,1.);}`,{uFrom:{value:null},uFirst:{value:0}})
 const grow=pass(`uniform sampler2D uFrom,uBase;uniform float uWide;void main(){vec2 u=gl_FragCoord.xy/uSize,e=1./uSize;vec3 s=texture(uFrom,u).rgb*4.;
   for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;s+=texture(uFrom,u+q*e).rgb+texture(uFrom,u+(i<2?vec2(q.x,0.):vec2(0.,q.x))*e).rgb*2.;}
   o=vec4(mix(texture(uBase,u).rgb,s/16.,uWide),1.);}`,{uFrom:{value:null},uBase:{value:null},uWide:{value:.62}})
 // Contact shading: how much of the half-dome above each point is hidden by what stands close by.
 const corners=pass(DEPTH+`void main(){vec2 u=gl_FragCoord.xy/uSize;float z=far(u);if(z>55.){o=vec4(1.);return;}
   vec3 p=at(u),dx=at(u+vec2(1.,0.)/uSize)-p,dx2=p-at(u-vec2(1.,0.)/uSize),dy=at(u+vec2(0.,1.)/uSize)-p,dy2=p-at(u-vec2(0.,1.)/uSize);
   vec3 n=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
   float R=mix(.38,1.3,smoothstep(2.,25.,z)),a=dither(gl_FragCoord.xy)*6.283,s=0.;vec2 k=R/(z*uLens*2.);k=min(k,vec2(.16));
   for(int i=0;i<10;i++){float f=(float(i)+.5)/10.;a+=2.39996;vec3 d=at(u+vec2(cos(a),sin(a))*sqrt(f)*k)-p;float l=dot(d,d);s+=max(0.,dot(d,n)-.012*z*.35-.006)/(l+.02)*smoothstep(R*R*1.6,R*R*.2,l)*sqrt(l+.02);}
   o=vec4(vec3(mix(clamp(1.-s*.24,0.,1.),1.,smoothstep(30.,55.,z))),1.);}`,shared)
 const rays=pass(DEPTH+`uniform vec2 uSun;uniform sampler2D uFrom;const int N=${LITE?14:28};void main(){vec2 u=gl_FragCoord.xy/uSize,s=(uSun-u)*.85/float(N);float j=dither(gl_FragCoord.xy),w=1.,t=0.;vec3 c=vec3(0.);u+=s*j;
   for(int i=0;i<N;i++){vec2 q=clamp(u,0.,1.);float open=step(.99995,texture(uDepth,q).r)+smoothstep(380.,600.,far(q));c+=min(texture(uFrom,q).rgb,vec3(4.))*min(open,1.)*w;t+=w;w*=.955;u+=s;}
   o=vec4(c/t,1.);}`,{...shared,uSun:{value:new T.Vector2()},uFrom:{value:null}})
 const print=pass(DEPTH+`uniform sampler2D uFrom,uGlow,uSoft,uSofter,uAo,uRays;uniform float uExposure,uBloom,uShade,uShaft,uFocus,uBlur,uTime,uWarm;uniform vec2 uAoSize;${FILM}
   void main(){vec2 u=gl_FragCoord.xy/uSize;float z=far(u);vec3 c=max(texture(uFrom,u).rgb,0.);
    if(!(dot(c,vec3(1.))<1e5))c=vec3(1.);
    // A touch of local sharpness, which matters most when the picture is drawn smaller than the screen.
    {vec2 e=1./uSize;vec3 n=(texture(uFrom,u+vec2(e.x,0.)).rgb+texture(uFrom,u-vec2(e.x,0.)).rgb+texture(uFrom,u+vec2(0.,e.y)).rgb+texture(uFrom,u-vec2(0.,e.y)).rgb)*.25;vec3 d=c-n;c+=clamp(d*.28,-.06,.06);}
    if(uShade>0.){float s=0.,w=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=u+(vec2(i,j)-1.5)/uAoSize;float k=exp(-abs(far(q)-z)*4./(.4+z*.12));s+=texture(uAo,q).r*k;w+=k;}float a=mix(1.,s/max(w,1e-4),uShade);c*=mix(vec3(a*a*.75+a*.25,a*a*.6+a*.4,a),vec3(1.),smoothstep(1.,2.5,c.r));}
    if(uBlur>0.){float k=uBlur*clamp(abs(1./max(z,.2)-1./uFocus)*uFocus*1.3-.10,0.,1.);c=mix(c,mix(texture(uSoft,u).rgb,texture(uSofter,u).rgb,smoothstep(.35,1.,k)),smoothstep(0.,.35,k));}
    c=mix(c,texture(uGlow,u).rgb,uBloom);
    if(uShaft>0.)c+=texture(uRays,u).rgb*vec3(1.,.80,.55)*uShaft;
    c=develop(c*uExposure);
    float l=dot(c,vec3(.2126,.7152,.0722));c+=vec3(.018,.002,-.026)*uWarm*(1.-l)*smoothstep(0.,.15,l);
    vec2 v=(u-.5)*vec2(min(1.25,uSize.x/uSize.y*.75),1.);c*=1.-.34*smoothstep(.12,.78,dot(v,v)*1.6);
    c=clamp(c,0.,1.);c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
    o=vec4(c,1.);}`,
  {...shared,uFrom:{value:main.texture},uGlow:{value:null},uSoft:{value:down[0].texture},uSofter:{value:down[1].texture},uAo:{value:ao.texture},uRays:{value:shafts.texture},uAoSize:{value:new T.Vector2(1,1)},uExposure:{value:1},uBloom:{value:.055},uShade:{value:1},uShaft:{value:0},uFocus:{value:10},uBlur:{value:0},uTime:{value:0},uWarm:{value:0}})
 // Bright snow behind a dark sleeve defeats ordinary antialiasing, which averages before the film curve. This smooths
 // the finished picture along such edges, and adds the grain.
 const smooth=pass(`uniform sampler2D uFrom;uniform float uTime;float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
  void main(){vec2 u=gl_FragCoord.xy/uSize,e=1./uSize;vec3 m=texture(uFrom,u).rgb;float M=luma(m),a=luma(texture(uFrom,u-e).rgb),b=luma(texture(uFrom,u+vec2(e.x,-e.y)).rgb),c=luma(texture(uFrom,u+vec2(-e.x,e.y)).rgb),d=luma(texture(uFrom,u+e).rgb),lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));vec3 r=m;
   if(hi-lo>max(.045,hi*.10)){vec2 q=vec2((c+d)-(a+b),(a+c)-(b+d));float k=1./(min(abs(q.x),abs(q.y))+max((a+b+c+d)*.03125,.0078));q=clamp(q*k,-8.,8.)*e;
    vec3 A=.5*(texture(uFrom,u-q/6.).rgb+texture(uFrom,u+q/6.).rgb),B=A*.5+.25*(texture(uFrom,u-q*.5).rgb+texture(uFrom,u+q*.5).rgb);float l=luma(B);r=l<lo||l>hi?A:B;}
   float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(.06711056,.00583715))));r+=(g-.5)*(.011*(1.-luma(r))+1./255.);o=vec4(r,1.);}`,{uFrom:{value:proof.texture},uTime:{value:0}})
 const size=new T.Vector2(),sun=new T.Vector3(),look=new T.Vector3();let w=0,h=0
 function fit(){renderer.getDrawingBufferSize(size);if(size.x===w&&size.y===h)return;w=size.x;h=size.y;main.setSize(w,h);proof.setSize(w,h);const half=n=>[Math.max(2,Math.ceil(w/n)),Math.max(2,Math.ceil(h/n))]
  down.forEach((t,i)=>t.setSize(...half(2<<i)));glow.forEach((t,i)=>t.setSize(...half(2<<i)));ao.setSize(...half(2));shafts.setSize(...half(4))}
 function draw(material,to){tri.material=material;material.uniforms.uSize.value.set(to?to.width:w,to?to.height:h);renderer.setRenderTarget(to);renderer.render(stage,flat)}
 const api={level:LITE?1:2,exposure:1,warm:0,sunny:1,night:0,
  render(scene,cam,{focus=10,blur=0,time=0,indoors=false}={}){
   fit();const auto=renderer.autoClear;renderer.setRenderTarget(main);renderer.render(scene,cam)
   const p=cam.projectionMatrix.elements;shared.uClip.value.set(cam.near,cam.far);shared.uLens.value.set(1/p[0],1/p[5]);const u=print.uniforms
   shrink.uniforms.uFirst.value=1;let from=main.texture;for(const t of down){shrink.uniforms.uFrom.value=from;draw(shrink,t);from=t.texture;shrink.uniforms.uFirst.value=0}
   for(let i=LEVELS-2;i>=0;i--){grow.uniforms.uFrom.value=from;grow.uniforms.uBase.value=down[i].texture;draw(grow,glow[i]);from=glow[i].texture}
   u.uGlow.value=from
   const shade=api.level>1;if(shade)draw(corners,ao);u.uShade.value=shade?1:0;u.uAoSize.value.set(ao.width,ao.height)
   // Shafts fade as the sun leaves the picture.
   let shaft=0;if(api.level>0&&!indoors&&api.sunny>.05){cam.getWorldDirection(look);const facing=look.dot(SUN_DIR);if(facing>.15){sun.copy(SUN_DIR).multiplyScalar(500).add(cam.position).project(cam);const out=Math.max(Math.abs(sun.x),Math.abs(sun.y));shaft=.34*api.sunny*T.MathUtils.smoothstep(facing,.15,.7)*(1-T.MathUtils.smoothstep(out,1,2.1));if(shaft>.004){rays.uniforms.uSun.value.set(sun.x*.5+.5,sun.y*.5+.5);rays.uniforms.uFrom.value=down[0].texture;draw(rays,shafts)}else shaft=0}}
   u.uShaft.value=shaft;u.uExposure.value=api.exposure;u.uBloom.value=.055+.05*api.night;u.uBlur.value=blur;u.uFocus.value=focus;u.uTime.value=time;u.uWarm.value=api.warm
   draw(print,proof);smooth.uniforms.uTime.value=time;draw(smooth,null);renderer.autoClear=auto
  }}
 return api
}
