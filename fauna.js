// Who lives where. The same animals move between the valley, the forest trails and the hills.
import {beast,KINDS} from './wildlife.js'
import {rabbit} from './bunny.js'
export function fauna(scene,{hop,field,spray,sun,shade,ground,open,trees,seen,rabbitMark}){
 const mark=(K,x,z,a,size)=>{const s=Math.sin(a),c=Math.cos(a);if(!K.mass)return
  if(K.hoof){const [w,l]=K.hoof;for(const q of [-1,1])field.press(x-s*l*.35*size+c*q*w*.62*size,z-c*l*.35*size-s*q*w*.62*size,x+s*l*.55*size+c*q*w*.34*size,z+c*l*.55*size-s*q*w*.34*size,w*.62*size,w*.42*size,K.mass,{edge:.012,rim:.028,pile:.5,cap:.03})}
  else field.press(x-s*.008,z-c*.008,x+s*.012,z+c*.012,.021,.018,K.mass,{edge:.012,rim:.018,pile:.4,cap:.012})}
 const make=(kind,extra={})=>beast(scene,kind,{ground,open,mark,spray,sun,field,trees,seen,...extra})
 const buck=make('deer',{seed:3}),doe=make('deer',{seed:8,hidden:['antlers'],size:.88,leader:buck}),elk=make('elk',{seed:21}),moose=make('moose',{seed:34}),fox=make('fox',{seed:55}),red=make('squirrel',{seed:89})
 const beasts=[buck,doe,elk,moose,fox,red]
 const common={ground,open:hop,mark:rabbitMark,spray,shade,sun},bunny=rabbit(scene,common),friend=rabbit(scene,{...common,seed:41,size:.86}),hare=rabbit(scene,{...common,seed:77,size:1.28,hare:true}),rabbits=[bunny,friend,hare]
 // Each area lists homes: [x, z, how far they wander]. One of several is drawn for each visit.
 let homes={},area=-1,visit=0;const active=new Set()
 function settle(list){homes=list}
 function enter(i){
  if(i===area&&visit)return;area=i;visit++;active.clear();const here=homes[i]?.(visit)||{}
  for(const [name,b] of Object.entries({buck,doe,elk,moose,fox,red})){const h=here[name];if(h){const at=free(h[0],h[1],KINDS[b.data.kind].room);b.settle(i,[h[0],h[1]],h[2]);b.data.guide=h[4]?{...h[4],i:0,on:false}:null;b.place(...at,h[3])}else b.leave()}
  for(const [name,b] of Object.entries({bunny,friend,hare})){const h=here[name];if(h){active.add(b);b.data.home=i?[h[0],h[1]]:[0,0];b.place(...free(h[0],h[1],.3));if(name!=='bunny')b.data.angle=visit}}
 }
 function free(x,z,r){for(let d=0;d<14;d+=.7)for(let a=0;a<6.28;a+=.7){const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(open(u,v,r))return [u,v]}return [x,z]}
 function update(dt,t,x,z,v){const p={x,z,v};for(const b of beasts)b.update(dt,t,p);for(const b of rabbits)b.update(dt,t,x,z,v,active.has(b))}
 return {beasts,rabbits,blocks:(u,v,x,z)=>beasts.some(b=>b.blocks(u,v)&&Math.hypot(b.data.x-u,b.data.z-v)<Math.hypot(b.data.x-x,b.data.z-z)),buck,doe,elk,moose,fox,red,bunny,friend,hare,settle,enter,update,ready:Promise.all([...beasts,...rabbits].map(b=>b.ready)),startle(x,z){for(const b of beasts)b.startle(x,z);for(const b of rabbits)if(active.has(b))b.startle(x,z)},
  // Everything that can be looked at or photographed right now.
  subjects(){const out=[];for(const b of beasts)if(b.data.present&&b.wrap.visible)out.push({name:b.data.name,key:b.data.kind,x:b.data.x,z:b.data.z,y:b.wrap.position.y+b.data.tall*b.wrap.scale.x*.72,size:b.data.tall*b.wrap.scale.x});for(const b of rabbits)if(active.has(b)&&b.wrap.visible)out.push({name:b===hare?'Snowshoe hare':'Cottontail rabbit',key:b===hare?'hare':'rabbit',x:b.data.x,z:b.data.z,y:b.wrap.position.y+.14*b.wrap.scale.x,size:.25});return out}}
}
