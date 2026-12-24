// Real-GPU screenshots of the game with a controlled clock.
// node character/ingame.cjs outDir "name|query|js run per 1/60 frame (i = frame)|frames|WxH|strip:first,every,count,cropW,cropH"
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{const [out,...views]=process.argv.slice(2),b=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
const seen=new Set()
const one=async v=>{const [n,q,js='',frames='60',size,strip]=v.split('¦'),[w,h]=(size||'900x600').split('x').map(Number),p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log(n,String(e)));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver/.test(m.text()))seen.has(n+m.text())||(seen.add(n+m.text()),console.log(n,m.text().slice(0,1500)))})
await p.addInitScript(()=>{window.requestAnimationFrame=cb=>{window.nextFrame=cb;return 1};performance.now=()=>window.clock||0;window.clock=0})
await p.goto(pathToFileURL(path.join(__dirname,'..','index.html')).href+'?debug&'+q);await p.waitForFunction('window.frostpine',null,{timeout:60000});await p.evaluate('frostpine.ready')
const run=(a,z)=>p.evaluate(([js,a,z])=>{const f=new Function('i','g',js);window.log??=[];for(let i=a;i<z;i++){const k=f(i,frostpine);if(k!==undefined)log.push(k);clock+=1000/60;const go=nextFrame;go(clock)}return log},[js,a,z])
let r;if(strip){const [first,every,count,cw,ch]=strip.split(':').pop().split(',').map(Number),shots=[];await p.addStyleTag({content:'header,footer,button,#picker,#hint{display:none!important}'});let at=0;for(let k=0;k<count;k++){r=await run(at,at=first+k*every);shots.push((await p.screenshot({clip:{x:(w-cw)/2,y:(h-ch)/2,width:cw,height:ch}})).toString('base64'))}
const m=await b.newPage({viewport:{width:cw*Math.min(count,6),height:ch*Math.ceil(count/6)}});await m.setContent('<body style="margin:0;display:flex;flex-wrap:wrap">'+shots.map(s=>`<img src="data:image/png;base64,${s}">`).join(''));await m.waitForTimeout(150);await m.screenshot({path:path.join(out,n+'.png')});await m.close()}
else{r=await run(0,+frames);await p.screenshot({path:path.join(out,n+'.png')})}
if(r.length)console.log(n,JSON.stringify(r));await p.close()}
for(let i=0;i<views.length;i+=2)await Promise.all(views.slice(i,i+2).map(one));await b.close()})()
