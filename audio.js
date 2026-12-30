// Every sound is made here, from filtered noise and a few tones, so there is nothing to download. It starts with
// the first touch or key, as browsers require, and stays quiet while the page is hidden.
const {random,exp,sin,PI,min,max}=Math
const KEY='frostpine-sound'
export function soundscape(){
 let ctx=null,out=null,on=true,beds=null,crunch=[],scrape=[],knock=[],birdIn=4,owlIn=40,crackleIn=1,gust=0,gustTo=.4,gustIn=0,inside=false
 try{on=localStorage.getItem(KEY)!=='off'}catch{}
 const make=(seconds,fill)=>{const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*seconds),ctx.sampleRate);fill(b.getChannelData(0),ctx.sampleRate);return b}
 // Packed snow under a boot: a cluster of tiny breaking grains, thick at first and thinning as the foot settles.
 const grains=(count,length,tone)=>make(length,(d,rate)=>{for(let g=0;g<count;g++){const t=length*.86*random()**1.7,n=rate*(.0012+.0045*random()),a=(.25+.75*random())*exp(-t*7),i0=t*rate|0;let l=0;for(let i=0;i<n*5&&i0+i<d.length;i++){l+=((random()*2-1)-l)*tone;d[i0+i]+=l*a*exp(-i/n)*min(1,i/20)}}})
 function start(){
  if(ctx)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();out=ctx.createGain();out.gain.value=0
  const squeeze=ctx.createDynamicsCompressor();squeeze.threshold.value=-16;out.connect(squeeze).connect(ctx.destination)
  crunch=Array.from({length:6},()=>grains(95,.30,.55));scrape=Array.from({length:3},()=>grains(150,.22,.85));knock=Array.from({length:3},()=>make(.16,(d,r)=>{const f=95+40*random();for(let i=0;i<d.length;i++){const t=i/r;d[i]=(sin(2*PI*f*t)*.8+(random()*2-1)*.35*exp(-t*90))*exp(-t*34)}}))
  const air=make(6,(d,r)=>{let a=0,b=0,c=0;for(let i=0;i<d.length;i++){const w=random()*2-1;a=.997*a+w*.03;b=.963*b+w*.08;c=.57*c+w*.3;d[i]=(a+b+c)*.42}const n=r*.5|0;for(let i=0;i<n;i++){const k=i/n;d[i]=d[i]*k+d[d.length-n+i]*(1-k)}})
  const bed=(type,f,q)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=air;s.loop=true;s.loopEnd=5.5;s.playbackRate.value=.9+random()*.2;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(out);s.start(0,random()*5);return {g:g.gain,f:b.frequency}}
  beds={wind:bed('bandpass',420,.55),pines:bed('bandpass',1500,.45),rush:bed('lowpass',900,.3),slide:bed('highpass',2600,.4),fire:bed('lowpass',210,.7)};level()
 }
 const level=()=>{if(ctx){out.gain.setTargetAtTime(on&&!document.hidden?.9:0,ctx.currentTime,.25);if(!document.hidden&&ctx.state!=='running')ctx.resume?.().catch(()=>{})}}
 const wake=()=>{start();level()};for(const e of ['pointerup','keydown','touchend'])addEventListener(e,wake,{passive:true});document.addEventListener('visibilitychange',level)
 const pick=a=>a[random()*a.length|0]
 function play(buffer,volume,rate=1,pan=0,cut=0){if(!ctx||!on)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buffer;s.playbackRate.value=rate;g.gain.value=volume;let n=s;if(cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;n=n.connect(f)}n=n.connect(g);if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;n=n.connect(p)}n.connect(out);s.start()}
 // One or two notes that bend, for birds and the owl.
 function note(t,f0,f1,length,volume,pan,wobble=0){const o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner?.();o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+length);if(wobble){const l=ctx.createOscillator(),m=ctx.createGain();l.frequency.value=wobble;m.gain.value=f0*.05;l.connect(m).connect(o.frequency);l.start(t);l.stop(t+length+.1)}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+min(.02,length*.3));g.gain.exponentialRampToValueAtTime(.0001,t+length);let n=o.connect(g);if(p){p.pan.value=pan;n=n.connect(p)}n.connect(out);o.start(t);o.stop(t+length+.05)}
 function bird(){const t=ctx.currentTime+.05,pan=random()*1.6-.8,v=.010+.022*random(),k=random()*4|0
  if(k===0){note(t,3900,3650,.34,v,pan);note(t+.42,3300,3150,.42,v,pan)}                         // chickadee, "fee-bee"
  else if(k===1)for(let i=0;i<5+random()*4;i++)note(t+i*.17,4300,2300,.13,v,pan)                  // cardinal, falling whistles
  else if(k===2)for(let i=0;i<3;i++)note(t+i*.09,5200+i*200,4700,.055,v*.8,pan)
  else for(let i=0;i<7;i++)note(t+i*.075,4600+500*sin(i*2.1),4200,.06,v*.6,pan,38)}
 const owl=()=>{const t=ctx.currentTime+.05,pan=random()*1.4-.7;for(const [d,l] of [[0,.22],[.36,.16],[.62,.42],[1.25,.36]])note(t+d,372,340,l,.035,pan)}
 return {
  step(surface,effort=1){const pan=random()*.24-.12,r=.88+random()*.26;if(surface==='ice')play(pick(scrape),.20*effort,1.35*r,pan);else if(surface==='wood')play(pick(knock),.38*effort,r,pan,1400);else if(surface==='deep')play(pick(crunch),.62*effort,.68*r,pan,2600);else play(pick(crunch),.46*effort,r,pan,5200)},
  land(hit){play(pick(crunch),.5+.6*hit,.5,0,1500);play(pick(knock),.5*hit,.55,0,300)},
  puff(v=.4){play(pick(crunch),v,.8,0,2400)},
  shutter(){play(pick(scrape),.25,2.6);setTimeout(()=>play(pick(scrape),.2,2.1),70)},
  toggle(){on=!on;try{localStorage.setItem(KEY,on?'on':'off')}catch{}wake();return on},
  get on(){return on},
  update(dt,{speed,ride,air,ice,indoors,carve,wild}){
   if(!ctx||!beds)return;const now=ctx.currentTime,to=(p,v,k=.12)=>p.setTargetAtTime(v,now,k)
   if((gustIn-=dt)<0){gustIn=2+random()*5;gustTo=.18+random()*.82}gust+=(gustTo-gust)*min(1,dt*.5)
   const fast=ride?min(1,speed/24):0,hush=indoors?.10:1
   to(beds.wind.g,(.07+.13*gust)*hush+.06*fast);to(beds.wind.f,260+340*gust+260*fast,.4);to(beds.pines.g,.012+.050*gust*gust*hush*(indoors?0:1))
   to(beds.rush.g,fast*fast*.55);to(beds.rush.f,350+1900*fast);to(beds.slide.g,ride&&!air?.02+.085*fast+.05*Math.abs(carve||0)*min(1,speed/9):ice&&speed>.4?.012*min(1,speed/3):0,.05);to(beds.fire.g,indoors?.42:0,.4)
   if(indoors&&(crackleIn-=dt)<0){crackleIn=.05+random()**3*1.3;play(pick(scrape),.05+.22*random()**3,.9+random()*1.6,random()*.4-.2)}
   if(!indoors&&!ride&&wild){if((birdIn-=dt)<0){birdIn=5+random()*15;if(on)bird()}if((owlIn-=dt)<0){owlIn=55+random()*90;if(on)owl()}}
  }}
}
