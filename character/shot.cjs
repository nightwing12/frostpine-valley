// node character/shot.cjs outDir "name|query" ... : screenshots of preview.html, rendered side by side in parallel
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{const [out,...views]=process.argv.slice(2),b=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
await Promise.all(views.map(async v=>{const [n,q]=v.split('|'),p=await b.newPage({viewport:{width:560,height:720}});p.on('pageerror',e=>console.log(n,String(e)));p.on('console',m=>{if(m.type()==='error')console.log(n,m.text())})
await p.goto(pathToFileURL(path.join(__dirname,'preview.html')).href+'?still&'+q);await p.waitForFunction('window.ready',null,{timeout:30000});await p.waitForTimeout(700);await p.screenshot({path:path.join(out,n+'.png')})}))
await b.close()})()
