// Shell fur shared by every animal: each layer keeps only the strands still growing at that height.
// Everything that differs is a uniform, so all layers of all animals share one compiled shader.
import * as T from 'three'
export function coat(h,{wind,length=.03,strands=560,snow=0,sleek=0}){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,envMapIntensity:.9})
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uWind:wind,uLayer:{value:h},uCoat:{value:new T.Vector4(length,strands,snow,sleek)}})
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;varying float vFur;uniform vec3 uWind;uniform vec4 uCoat;uniform float uLayer;').replace('#include <color_vertex>','vColor=color;vRest=position;vFur=color.a;').replace('#include <begin_vertex>',`vec3 transformed=position;{float L=color.a*uCoat.x,h=uLayer;vec3 comb=vec3(0.,-.42,-.80);comb-=normal*dot(comb,normal);transformed+=normal*L*h*(1.-.30*h)*(1.-.45*uCoat.w)+comb*L*h*(h*.78+uCoat.w*.55)+uWind*L*h*h;}`)
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vRest;varying float vFur;uniform float uLayer;uniform vec4 uCoat;
   float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
   float strands(vec3 p,float h){vec3 i=floor(p),f=fract(p);float best=0.;for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int c=0;c<2;c++){vec3 o=vec3(a,b,c)-step(f,vec3(.5));vec3 k=i+o;vec3 j=vec3(h31(k),h31(k+17.),h31(k+41.));float len=.45+.55*h31(k+7.);float d=length(f-o-.2-.6*j);best=max(best,(1.-smoothstep(0.,mix(.62,.20,h/len),d))*step(h,len));}return best;}
   float soft(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
   .replace('#include <color_fragment>',`{float h=uLayer;
    // Sleek coats lie along the body: strands stretch with the lie of the hair and gather in soft clumps.
    vec3 lie=vec3(0.,-.465,-.885),q=vRest*uCoat.y;q-=lie*dot(q,lie)*.80*uCoat.w;float tuft=mix(1.,mix(.72,1.32,soft(q*.11)),uCoat.w);
    if(h>0.&&(vFur<.05||strands(q,h*tuft)<.32))discard;
    float fleck=soft(q*.536),patchy=soft(q*.125);
    vec3 hue=mix(vColor.rgb,vec3(.80,.81,.83),uCoat.z*smoothstep(.035,.09,dot(vColor.rgb,vec3(.333))));
    vec3 tip=mix(hue*mix(.62,.80,uCoat.w),hue*mix(1.35,1.18,uCoat.w),smoothstep(.25,.75,fleck));tip=mix(tip,hue*.42,smoothstep(.86,1.,h)*step(.55,fleck)*mix(.6,.3,uCoat.w)*(1.-uCoat.z));
    diffuseColor.rgb*=mix(hue,tip,clamp(vFur*2.,0.,1.)*.85)*(.86+.28*patchy)*mix(vFur>.05?mix(.42,.60,uCoat.w):1.,1.08,pow(h,.7));}`)
   .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.)*.30*uCoat.w;\n#include <opaque_fragment>')
 };m.customProgramCacheKey=()=>'fur';return m
}
// Moving shadow for an animal: the same skinned mesh, slid down the sun's rays onto the real ground.
// The stencil lets each pixel darken once, however many legs overlap there.
export const SHADOW=4
export function groundShadow(field,sun,lift=.035){
 const m=new T.ShadowMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,fog:false,toneMapped:false,stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc,stencilZPass:T.ReplaceStencilOp})
 const ray=sun.clone().normalize().multiplyScalar(1/sun.clone().normalize().y),{uGround,uOrigin,uGrid}=field.uniforms
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uGround,uOrigin,uGrid,uRay:{value:ray},uLift:{value:lift}});s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
  uniform sampler2D uGround;uniform vec2 uOrigin;uniform vec4 uGrid;uniform vec3 uRay;uniform float uLift;
  float node(ivec2 p){return texelFetch(uGround,clamp(p,ivec2(0),ivec2(int(uGrid.y),int(uGrid.w))),0).x;}
  float land(vec2 w){vec2 g=(w-uOrigin)*uGrid.x;ivec2 i=ivec2(floor(g));vec2 k=fract(g);return mix(mix(node(i),node(i+ivec2(1,0)),k.x),mix(node(i+ivec2(0,1)),node(i+ivec2(1,1)),k.x),k.y);}`)
  .replace('#include <project_vertex>',`vec4 wp=modelMatrix*vec4(transformed,1.);float fall=wp.y-land(wp.xz);for(int i=0;i<4;i++){vec3 q=wp.xyz-uRay*fall;fall+=q.y-land(q.xz);}wp.xyz-=uRay*max(fall,0.);wp.y+=uLift;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`).replace('#include <worldpos_vertex>','vec4 worldPosition=wp;')
  // Where a tree already shades the snow there is no sun left to block.
  s.fragmentShader=s.fragmentShader.replace(/gl_FragColor *= *vec4\([^;]*;/,`gl_FragColor=vec4(mix(vec3(1.),${LITE?'vec3(.62,.70,.83)':'vec3(.36,.45,.64)'},getShadowMask()),1.);`).replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','').replace('#include <fog_fragment>','')}
 m.customProgramCacheKey=()=>'groundshadow';return m
}
