// A small storm lantern that the child carries after dark. Its light is one of the two shared lamps in look.js.
import * as T from 'three'
import {GLOBAL} from './look.js'
export function lantern(scene){
 const g=new T.Group(),iron=new T.MeshStandardMaterial({color:0x7a2620,roughness:.42,metalness:.55}),dark=new T.MeshStandardMaterial({color:0x2a2624,roughness:.5,metalness:.6}),glass=new T.MeshBasicMaterial({transparent:true,opacity:.34,depthWrite:false}),flame=new T.MeshBasicMaterial();glass.color.setRGB(2.4,1.25,.45);flame.color.setRGB(9,4.4,1.2)
 const add=(geo,m,y)=>{const a=new T.Mesh(geo,m);a.position.y=y;a.receiveShadow=true;g.add(a);return a}
 add(new T.CylinderGeometry(.036,.042,.026,20),iron,-.185);add(new T.CylinderGeometry(.030,.030,.010,20),dark,-.167);const pane=add(new T.SphereGeometry(.034,18,14).scale(1,1.15,1),glass,-.127);pane.renderOrder=2
 const fire=add(new T.SphereGeometry(.0105,10,10).scale(1,2,1),flame,-.137);add(new T.CylinderGeometry(.018,.031,.022,20),iron,-.080);add(new T.CylinderGeometry(.012,.018,.014,16),dark,-.062)
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,b=add(new T.CylinderGeometry(.0018,.0018,.092,6),dark,-.127);b.position.x=Math.cos(a)*.035;b.position.z=Math.sin(a)*.035}
 const ring=add(new T.TorusGeometry(.030,.0022,8,24,Math.PI),dark,-.062);ring.scale.y=1.75
 g.visible=false;scene.add(g);let level=0,swing=0,speed=0;const old=new T.Vector3()
 return {group:g,get level(){return level},
  // palm: where the hand is, or null when it is busy; the light then comes from about the belt.
  update(dt,t,{want,palm,x,y,z,yaw}){
   level=T.MathUtils.damp(level,want?1:0,2.2,dt);if(level<.004){level=0;g.visible=false;GLOBAL.uLampA.value.w=0;return}
   const flicker=1+.05*Math.sin(t*.011)+.035*Math.sin(t*.027+1)+.02*Math.sin(t*.061);g.visible=!!palm&&level>.15
   if(palm){const v=Math.hypot(palm.x-old.x,palm.z-old.z)/Math.max(dt,.001);speed+=(-swing*70-speed*4.5+Math.min(v,6)*3*Math.sin(t*.008))*dt;swing+=speed*dt;swing=T.MathUtils.clamp(swing,-.5,.5);g.position.copy(palm);g.rotation.set(swing,yaw,swing*.4);old.copy(palm);GLOBAL.uLampA.value.set(palm.x,palm.y-.12,palm.z,3.1*level*flicker)}
   else GLOBAL.uLampA.value.set(x,y+.72,z,3.1*level*flicker);fire.scale.y=.8+.3*flicker*Math.random()
  }}
}
