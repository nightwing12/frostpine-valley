// Every sound is made here, so there is nothing to download. Snow and wood are clusters of small tuned knocks rather
// than hiss, the wind is mostly silence, and animals have voices that come from where they stand. It starts with the
// first touch or key, as browsers require, and stays quiet while the page is hidden.
const {random,exp,sin,PI,min,max,abs}=Math,R=(a,b)=>a+(b-a)*random()
const KEY='frostpine-sound'
export function soundscape(){
 let ctx=null,out=null,far=null,on=true,beds=null,crunch=[],creak=[],scrape=[],knock=[],pops=[],gust=0,gustTo=.3,gustIn=3,crackleIn=1
 try{on=localStorage.getItem(KEY)!=='off'}catch{}
 const make=(seconds,fill)=>{const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*seconds),ctx.sampleRate),d=b.getChannelData(0);fill(d,ctx.sampleRate);let m=0;for(const v of d)m=max(m,abs(v));if(m)for(let i=0;i<d.length;i++)d[i]*=.8/m;return b}
 // Snow giving way: a run of tiny damped knocks, each with a pitch, bunched while the weight comes on.
 const breaking=(count,length,low,high,start=1.6)=>make(length,(d,rate)=>{for(let g=0;g<count;g++){const t=length*.8*random()**start,f=low*(high/low)**random(),n=rate*R(.0015,.0055),a=R(.2,1)*exp(-t*5.5),i0=t*rate|0,ph=random()*6;for(let i=0;i<n*6&&i0+i<d.length;i++)d[i0+i]+=sin(ph+2*PI*f*i/rate)*a*exp(-i/n)*min(1,i/12)}
  let l=0;for(let i=0;i<d.length;i++){l+=(d[i]-l)*.42;d[i]=l*min(1,(d.length-i)/(rate*.03))}})
 const damped=(f,decay,wood)=>make(.22,(d,r)=>{for(let i=0;i<d.length;i++){const t=i/r;d[i]=(sin(2*PI*f*t)+.45*sin(2*PI*f*2.71*t)*exp(-t*40)*wood)*exp(-t*decay)*min(1,i/20)}})
 function start(){
  if(ctx)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();out=ctx.createGain();out.gain.value=0
  const squeeze=ctx.createDynamicsCompressor(),soft=ctx.createBiquadFilter();squeeze.threshold.value=-14;soft.type='lowpass';soft.frequency.value=6500;out.connect(soft).connect(squeeze).connect(ctx.destination)
  // Distant sounds come back once or twice from the hills.
  far=ctx.createGain();const echo=ctx.createDelay(1),back=ctx.createGain(),dull=ctx.createBiquadFilter(),wet=ctx.createGain();echo.delayTime.value=.31;back.gain.value=.30;dull.type='lowpass';dull.frequency.value=1500;wet.gain.value=.34;far.connect(out);far.connect(echo);echo.connect(dull).connect(back).connect(echo);dull.connect(wet).connect(out)
  crunch=Array.from({length:7},()=>breaking(46,.24,260,1500));creak=Array.from({length:4},()=>breaking(60,.36,170,800,1.2));scrape=Array.from({length:3},()=>breaking(34,.16,700,2300));knock=[92,104,118].map(f=>damped(f,30,1));pops=[520,760,1050,1400].map(f=>damped(f,95,.6))
  // Brown noise only: all rumble and air, no hiss.
  const air=make(7,(d,r)=>{let a=0;for(let i=0;i<d.length;i++){a=.985*a+(random()*2-1)*.1;d[i]=a}const n=r|0;for(let i=0;i<n;i++){const k=i/n;d[i]=d[i]*k+d[d.length-n+i]*(1-k)}})
  const bed=f=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),c=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=air;s.loop=true;s.loopEnd=6;b.type=c.type='lowpass';b.frequency.value=c.frequency.value=f;b.Q.value=c.Q.value=.4;g.gain.value=0;s.connect(b).connect(c).connect(g).connect(out);s.start(0,random()*5);return {g:g.gain,to(v,q){for(const n of [b,c])n.frequency.setTargetAtTime(v,ctx.currentTime,q)}}}
  beds={wind:bed(260),rush:bed(300),slide:bed(700),fire:bed(130)};level()
 }
 const level=()=>{if(ctx){out.gain.setTargetAtTime(on&&!document.hidden?.75:0,ctx.currentTime,.25);if(!document.hidden&&ctx.state!=='running')ctx.resume?.().catch(()=>{})}}
 const wake=()=>{start();level()};for(const e of ['pointerup','keydown','touchend'])addEventListener(e,wake,{passive:true});document.addEventListener('visibilitychange',level)
 const pick=a=>a[random()*a.length|0],pan=v=>{const p=ctx.createStereoPanner?.();if(p)p.pan.value=max(-1,min(1,v));return p}
 function play(buffer,volume,rate=1,side=0,cut=0,to=out){if(!ctx||!on||!buffer)return;const s=ctx.createBufferSource(),g=ctx.createGain(),p=pan(side);s.buffer=buffer;s.playbackRate.value=rate;g.gain.value=volume;let n=s;if(cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;n=n.connect(f)}n=n.connect(g);if(p)n=n.connect(p);n.connect(to);s.start()}
 // A voice: pitch and loudness follow [time, Hz, level] points; "throat" are the resonances of the animal's muzzle.
 function voice(points,{wave='sawtooth',throat=null,volume=.1,side=0,shake=0,breath=0,dark=2600}={}){
  const t0=ctx.currentTime+.03,end=t0+points.at(-1)[0],o=ctx.createOscillator(),g=ctx.createGain(),v=ctx.createGain(),p=pan(side),cut=ctx.createBiquadFilter();o.type=wave;cut.type='lowpass';cut.frequency.value=dark;v.gain.value=volume;g.gain.setValueAtTime(0,t0)
  points.forEach(([t,f,a],i)=>{if(i)o.frequency.exponentialRampToValueAtTime(f,t0+t);else o.frequency.setValueAtTime(f,t0+t);g.gain.linearRampToValueAtTime(a,t0+t+.004)});g.gain.linearRampToValueAtTime(0,end+.05)
  if(shake){const l=ctx.createOscillator(),m=ctx.createGain();l.frequency.value=shake;m.gain.value=points[0][1]*.045;l.connect(m).connect(o.frequency);l.start(t0);l.stop(end+.1)}
  if(breath){const s=ctx.createBufferSource(),b=ctx.createGain(),f=ctx.createBiquadFilter();s.buffer=pick(creak);s.playbackRate.value=1.4;b.gain.value=breath;f.type='bandpass';f.frequency.value=700;s.connect(f).connect(b).connect(g);s.start(t0)}
  o.connect(g);if(throat)for(const [f,q,a] of throat){const b=ctx.createBiquadFilter(),k=ctx.createGain();b.type='bandpass';b.frequency.value=f;b.Q.value=q;k.gain.value=a;g.connect(b).connect(k).connect(cut)}else g.connect(cut)
  let n=cut.connect(v);if(p)n=n.connect(p);n.connect(far);o.start(t0);o.stop(end+.1)
 }
 const later=(ms,f)=>setTimeout(()=>{if(on&&ctx)f()},ms),whistle=(points,volume,side,shake)=>voice(points,{wave:'sine',volume,side,shake,dark:6000})
 const CALLS={
  // Deer blow through the nose when something bothers them, and otherwise bleat very softly.
  deer(v,s,alarm){if(alarm){for(const d of [0,330])later(d,()=>{play(pick(creak),v*1.1,1.9,s,1300,far);voice([[0,210,0],[.03,190,.6],[.16,120,0]],{volume:v*.35,side:s,throat:[[480,3,1]]})})}else voice([[0,330,0],[.06,390,.7],[.25,350,.8],[.42,270,0]],{volume:v*.34,side:s,shake:17,throat:[[620,4,1],[1250,5,.5]]})},
  // An elk bugle climbs in steps to a long clear note, then falls away into grunts.
  elk(v,s,alarm){if(alarm)return voice([[0,900,0],[.03,1150,1],[.12,640,.7],[.22,420,0]],{wave:'triangle',volume:v*.7,side:s});whistle([[0,330,0],[.18,430,.5],[.42,660,.8],[.62,980,.9],[.85,1320,1],[1.75,1360,.95],[2.05,900,.5],[2.35,420,0]],v*.42,s,6);voice([[0,165,0],[.2,215,.5],[.7,330,.35],[1.6,340,.25],[2.2,200,0]],{volume:v*.20,side:s,throat:[[520,3,1]]});for(const d of [2650,3000])later(d,()=>voice([[0,190,0],[.04,170,1],[.17,120,0]],{volume:v*.4,side:s,throat:[[380,3,1]]}))},
  moose(v,s,alarm){const n=alarm?1:2+random()*2|0;for(let i=0;i<n;i++)later(i*1050,()=>voice([[0,118,0],[.07,132,.9],[.22,112,1],[.40,88,0]],{volume:v*.95,side:s,breath:.25,throat:[[300,3,1],[620,4,.5]]}))},
  // A young dog: a short rising yap that breaks downwards, with a little breath in it.
  dog(v,s){const k=R(.94,1.08);voice([[0,250*k,0],[.018,560*k,1],[.055,500*k,.95],[.11,300*k,.35],[.15,190*k,0]],{volume:v*1.05,side:s,throat:[[620,1.6,1],[1250,2.6,.8],[2600,4,.22]],breath:.35})},
  // Very large and very gentle: a low, questioning hum; when happy, a chuckle from deep inside.
  yeti(v,s,happy){const throat=[[260,1.6,1],[620,2.4,.55],[1100,3,.18]];if(happy)for(let i=0;i<5;i++)later(i*R(135,165),()=>voice([[0,120-i*4,0],[.03,165-i*6,1],[.11,105-i*3,0]],{volume:v*1.5,side:s,throat,breath:.3,dark:1500}));else voice([[0,92,0],[.12,108,.8],[.45,98,.9],[.8,142,.8],[1.05,170,0]],{volume:v*1.4,side:s,shake:5,throat,breath:.25,dark:1300})},
  fox(v,s){const n=2+random()*2|0;for(let i=0;i<n;i++)later(i*R(330,390),()=>voice([[0,430,0],[.03,760,1],[.09,820,.8],[.17,480,0]],{volume:v*.62,side:s,throat:[[900,2.5,1],[1700,4,.45]]}))},
  squirrel(v,s,alarm){const n=alarm?16:9;for(let i=0;i<n;i++)later(i*(68+i*3),()=>voice([[0,1500,0],[.008,2050,1],[.035,1250,0]],{wave:'triangle',volume:v*.34,side:s,dark:4200}))},
  // Rabbits hardly ever make a sound, but thump the ground when they are worried.
  rabbit(v,s,alarm){if(alarm)for(const d of [0,240])later(d,()=>play(knock[0],v*1.3,.75,s,400))},
  hare(v,s,alarm){CALLS.rabbit(v,s,alarm)},
  owl(v,s){for(const [d,l] of [[0,.20],[340,.14],[600,.42],[1240,.38]])later(d,()=>voice([[0,300,0],[.05,335,1],[l*.7,325,.8],[l,290,0]],{wave:'sine',volume:v*.75,side:s,shake:7}))},
  chickadee(v,s){if(random()<.55){whistle([[0,2950,0],[.03,3000,1],[.34,2900,0]],v*.16,s);later(430,()=>whistle([[0,2540,0],[.03,2560,1],[.40,2500,0]],v*.16,s))}else{whistle([[0,3500,0],[.02,3300,.8],[.07,3000,0]],v*.12,s);for(let i=0;i<4;i++)later(130+i*105,()=>voice([[0,1750,0],[.01,1850,1],[.075,1650,0]],{wave:'triangle',volume:v*.12,side:s,shake:60,dark:4500}))}},
  cardinal(v,s){const n=4+random()*4|0;for(let i=0;i<n;i++)later(i*215,()=>whistle([[0,2900,0],[.03,2750,1],[.13,1750,.8],[.17,1700,0]],v*.17,s))},
  jay(v,s){for(let i=0;i<2;i++)later(i*300,()=>voice([[0,1250,0],[.02,1500,1],[.20,1150,0]],{volume:v*.20,side:s,shake:45,throat:[[1500,2,1],[2600,4,.4]],dark:3600}))},
  bunting(v,s){for(let i=0;i<4;i++)later(i*115,()=>whistle([[0,2700+R(-200,300),0],[.02,3100,1],[.09,2500,0]],v*.10,s))}}
 return {
  step(surface,effort=1){const s=R(-.12,.12),r=R(.86,1.12);if(surface==='ice'){play(pick(scrape),.055*effort,1.2*r,s,2200)}else if(surface==='wood')play(pick(knock),.30*effort,r,s,900);else if(surface==='deep')play(pick(creak),.30*effort,.8*r,s,1100);else play(pick(crunch),.24*effort,r,s,2300)},
  land(hit){play(pick(creak),.30+.35*hit,.6,0,900);play(pick(knock),.55*hit,.5,0,260)},
  smash(f){play(pick(creak),.55+.25*f,.55,0,1000);play(pick(knock),.8*f,.5,0,240);for(let i=0;i<9;i++)later(70+i*85+random()*50,()=>play(pick(random()<.5?crunch:creak),R(.08,.30)*(1-i/10),R(.55,1.1),R(-.5,.5),1800))},
  shutter(){play(pops[2],.22,1.1);later(75,()=>play(pops[1],.18,1.1))},
  // An animal at this distance (metres) and side (-1 left, 1 right).
  tick(go){if(ctx&&on)voice([[0,go?1320:880,0],[.005,go?1320:880,1],[go?.35:.14,go?1320:880,0]],{wave:'sine',volume:.09,dark:6000})},
  knock(){play(pick(knock),.9,1.25,0,1400);if(ctx&&on)voice([[0,1760,0],[.005,1760,1],[.25,1760,0]],{wave:'sine',volume:.06,dark:7000})},
  carve(v){play(pick(creak),.22*v,1.5,0,2400)},
  chime(){if(ctx&&on)[[0,1568],[110,2093],[220,2637],[360,3136]].forEach(([w,f])=>later(w,()=>voice([[0,f,0],[.006,f,1],[.12,f,.35],[.7,f,0]],{wave:'sine',volume:.075,dark:9000})))},
  whistle(){if(ctx&&on){whistle([[0,1150,0],[.05,1300,1],[.24,1750,1],[.30,1780,0]],.10,0,0);later(390,()=>whistle([[0,1750,0],[.04,1800,1],[.20,1250,.9],[.30,1180,0]],.10,0,0))}},
  call(kind,distance,side,alarm=false){if(!ctx||!on||!CALLS[kind])return;const v=1/(1+(distance/9)**1.4);if(v>.02)CALLS[kind](v,side*.85,alarm)},
  crunch(distance){for(let i=0;i<4;i++)later(i*R(110,150),()=>play(pick(creak),.34/(1+distance/6),R(1.5,1.9),0,3200))},
  stomp(distance){const v=1/(1+distance/6);play(pick(creak),.42*v,.55,0,520);play(pick(knock),.16*v,.42,0,190)},
  hooves(distance,side,heavy){const v=1/(1+distance/7);if(ctx&&v>.08)play(pick(creak),.20*v*heavy,R(.7,.9),side*.8,700)},
  toggle(){on=!on;try{localStorage.setItem(KEY,on?'on':'off')}catch{}wake();return on},
  get on(){return on},
  update(dt,{speed,ride,air,ice,indoors,carve,blow=0}){
   if(!ctx||!beds)return;const now=ctx.currentTime,to=(p,v,k=.15)=>p.setTargetAtTime(v,now,k)
   // A breath of wind now and then, with real quiet in between.
   if((gustIn-=dt)<0){gustTo=random()<.45?0:R(.25,1);gustIn=R(4,10)}gust+=(gustTo-gust)*min(1,dt*.35)
   const fast=ride?min(1,speed/24):0
   const w=Math.min(1,gust+blow*.3);to(beds.wind.g,(.05+.20*w+.10*blow*(.6+.4*gust))*(indoors?.22:1));beds.wind.to(150+170*w+60*blow,.8)
   to(beds.rush.g,fast**1.5*.55);beds.rush.to(200+420*fast,.3);to(beds.slide.g,ride&&!air?.05+.13*fast+.12*abs(carve||0)*min(1,speed/9):ice&&speed>.4?.03*min(1,speed/3):0,.07);beds.slide.to(350+450*fast,.3);to(beds.fire.g,indoors?.30:0,.5)
   if(indoors&&(crackleIn-=dt)<0){crackleIn=random()<.3?R(.04,.12):R(.25,1.5);play(pick(pops),.02+.13*random()**2,R(.6,1.5),R(-.2,.2),2600)}
  }}
}
