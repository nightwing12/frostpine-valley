// Re-encodes the source scans for download: assets/full (computers) and assets/lite (phones).
// Only needed after a texture in assets/ changes:  node textures.cjs
// Also paints the distant fir pictures, which would take many seconds at every start.
const {chromium}=require('playwright'),fs=require('node:fs')
;(async()=>{const b=await chromium.launch({channel:'msedge'}),p=await b.newPage(),names=fs.readdirSync('assets').filter(n=>n.endsWith('.jpg'))
 const firs=await p.evaluate(async starts=>{const out=[];let seed;const {sin}=Math,rand=()=>(seed=seed*16807%2147483647)/2147483647
  for(const start of starts){seed=start;const canvas=new OffscreenCanvas(1024,1024),c=canvas.getContext('2d',{willReadFrequently:true})
function line(x,y,X,Y,w,color){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
c.lineCap='round';line(512,40,512,1024,13,'#362d29')
for(let i=0;i<340;i++){
let y=950-i*2.7,s=(rand()<.5?1:-1),len=(.15+rand()*.85)*(38+y*.19),dy=len*(.16+rand()*.45)
let light=rand(),shade=light>.68?'#f4f8ff':light>.33?'#c5d5e3':'#93aabe'
line(512,y,512+s*len,y+dy,5,'#203737')
for(let j=0;j<len;j+=2){
let x=512+s*j,Y=y+dy*sin(j/len*1.6),l=(len-j)*.24+9
for(let k=0;k<6;k++)line(x,Y,x+s*rand()*l,Y+l*(rand()*1.35-.48),2,rand()<.6?'#162e30':'#345054')
if(rand()<.8)line(x,Y-4,x+s*l*.47,Y-rand()*l*.42-4,3+rand()*l*.28,shade)
}
}
   const urls=[];for(const size of [1024,512]){const o=new OffscreenCanvas(size,size),d=o.getContext('2d');d.imageSmoothingQuality='high';d.drawImage(canvas,0,0,size,size);const f=new Uint8Array(await (await o.convertToBlob({type:'image/webp',quality:.82})).arrayBuffer());let s='';for(let i=0;i<f.length;i+=8192)s+=String.fromCharCode(...f.subarray(i,i+8192));urls.push(btoa(s))}
   out.push({urls,seed})}
  return out},[817195012, 1661095971, 1498670967, 1193228578])
 for(const [kind,big] of [['full',2048],['lite',1024]]){fs.mkdirSync('assets/'+kind,{recursive:true});let total=0
  for(const n of names){const normal=/nor/i.test(n),rough=/rough/i.test(n),size=rough||n.includes('planks')?big/2:big
   const out=await p.evaluate(async([src,size,q])=>{const im=await createImageBitmap(await (await fetch(src)).blob(),{colorSpaceConversion:'none',resizeWidth:size,resizeHeight:size,resizeQuality:'high'}),c=new OffscreenCanvas(size,size);c.getContext('2d').drawImage(im,0,0);const f=new Uint8Array(await (await c.convertToBlob({type:'image/webp',quality:q})).arrayBuffer());let s='';for(let i=0;i<f.length;i+=8192)s+=String.fromCharCode(...f.subarray(i,i+8192));return btoa(s)},['data:image/jpeg;base64,'+fs.readFileSync('assets/'+n).toString('base64'),size,normal?.86:.78])
   const f=Buffer.from(out,'base64');total+=f.length;fs.writeFileSync('assets/'+kind+'/'+n.replace('.jpg','.webp'),f)}
  firs.forEach((f,i)=>{const d=Buffer.from(f.urls[+(kind==='lite')],'base64');total+=d.length;fs.writeFileSync('assets/'+kind+'/fir'+i+'.webp',d)})
  console.log(kind,(total/1e6).toFixed(2)+' MB')}
 console.log('FIR_SEEDS for main.js',firs.map(f=>f.seed).join())
 await b.close()})()
