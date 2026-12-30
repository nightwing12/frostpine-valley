// The time of day and the weather. Each has a few numbers for the light; the game glides from one set to the next, and
// everything that is lit reads the shared values in look.js, so nothing has to be rebuilt.
import * as T from 'three'
import {GLOBAL,SUN_DIR} from './look.js'
const L=(...v)=>v,mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
const HOURS={
 day:{icon:'☀️',haze:L(.397,.578,.838),glow:L(1,.66,.34),sun:L(1,.716,.456),power:5.6,up:L(.456,.631,1),down:L(.456,.521,.645),fill:1,bounce:.86,exposure:.84,lit:L(1,1,1),sunset:0,night:0,floor:L(.456,.552,.701)},
 sunset:{icon:'🌇',haze:L(.62,.36,.36),glow:L(1.5,.56,.18),sun:L(1,.47,.23),power:4.3,up:L(.40,.38,.86),down:L(.62,.36,.38),fill:.95,bounce:.95,exposure:.94,lit:L(.80,.50,.46),sunset:1,night:0,floor:L(.50,.34,.40)},
 night:{icon:'🌙',haze:L(.026,.046,.105),glow:L(.045,.07,.12),sun:L(.36,.52,1),power:1.05,up:L(.07,.13,.34),down:L(.045,.075,.17),fill:.95,bounce:.95,exposure:1.22,lit:L(.060,.098,.19),sunset:0,night:1,floor:L(.030,.045,.085)}}
const SKIES={
 clear:{icon:'🌤️',flakes:.30,fall:1,wind:.12,thick:1,cloud:0,fill:0,name:'Clear'},
 snow:{icon:'🌨️',flakes:.68,fall:1.05,wind:.35,thick:2.3,cloud:.72,fill:1/260,name:'Snowing'},
 flurries:{icon:'❄️',flakes:1,fall:1.7,wind:2.4,thick:5.2,cloud:1,fill:1/80,name:'Flurries'},
 fog:{icon:'🌫️',flakes:.10,fall:.6,wind:.05,thick:9.5,cloud:.85,fill:0,name:'Fog'}}
const TIMES=Object.keys(HOURS),WEATHERS=Object.keys(SKIES),KEY='frostpine-sky'
export function hours({renderer,scene,skyMaterial,dome}){
 let time='day',weather='clear';try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');if(HOURS[s.time])time=s.time;if(SKIES[s.weather])weather=s.weather}catch{}
 const flatten=()=>({...HOURS[time],...SKIES[weather]}),now=flatten();let aim=flatten(),moving=false,bakedAt=null,env=null
 const room=new T.Scene(),ground=new T.Mesh(new T.CircleGeometry(300,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial());ground.position.y=-2;room.add(new T.Mesh(dome,skyMaterial(false)),ground);const pm=new T.PMREMGenerator(renderer)
 function spread(){
  const o=now.cloud,grey=k=>{const l=(k[0]*.3+k[1]*.6+k[2]*.1);return mix(k,[l*.97,l*1.02,l*1.10],o*.75)},set=(u,v)=>u.value.set(...v)
  set(GLOBAL.uHaze,grey(now.haze).map(v=>v*(1+o*.25*(1-now.night))));set(GLOBAL.uAirGlow,now.glow.map(v=>v*(1-o*.92)));set(GLOBAL.uLit,grey(now.lit).map(v=>v*(1-.20*o)));GLOBAL.uThick.value=now.thick;GLOBAL.uMood.value.set(now.sunset,now.night,o)
  ground.material.color.setRGB(...grey(now.floor))
 }
 // Reflections and soft light come from the sky itself, painted again whenever it has changed enough to notice.
 function bake(){const old=env;env=pm.fromScene(room,.02,.1,400);scene.environment=env.texture;old?.dispose();bakedAt={...now}}
 const api={now,times:TIMES,weathers:WEATHERS,get time(){return time},get weather(){return weather},get label(){return [HOURS[time].icon,time[0].toUpperCase()+time.slice(1),SKIES[weather].icon,SKIES[weather].name]},
  set(t,w,instant=false){if(HOURS[t])time=t;if(SKIES[w])weather=w;aim=flatten();moving=true;try{localStorage.setItem(KEY,JSON.stringify({time,weather}))}catch{}if(instant){Object.assign(now,flatten());moving=false;spread();bake()}},
  nextTime(){api.set(TIMES[(TIMES.indexOf(time)+1)%TIMES.length])},nextWeather(){api.set(null,WEATHERS[(WEATHERS.indexOf(weather)+1)%WEATHERS.length])},
  // Light on the scene from here, outside; the chalet has its own (main.js, daylight).
  get sun(){return {color:mix(now.sun,[.62,.70,.86],now.cloud*.7*(1-now.night)),power:now.power*(1-.80*now.cloud)}},get fill(){return now.fill*(1+.45*now.cloud*(1-now.night))},
  update(dt){
   if(!moving)return false;const k=1-Math.exp(-dt*.9);let left=0;for(const n in now){const a=now[n],b=aim[n];if(typeof b==='number'){now[n]+=(b-a)*k;left+=Math.abs(b-now[n])}else if(Array.isArray(b)){now[n]=mix(a,b,k);left+=Math.abs(b[0]-now[n][0])}else now[n]=b}
   if(left<.02){for(const n in now)now[n]=Array.isArray(aim[n])?[...aim[n]]:aim[n];moving=false}
   spread();const d=Math.abs(now.night-bakedAt.night)+Math.abs(now.sunset-bakedAt.sunset)+Math.abs(now.cloud-bakedAt.cloud);if(d>.22||!moving)bake();return true
  }}
 spread();bake();return api
}
export {SUN_DIR}
