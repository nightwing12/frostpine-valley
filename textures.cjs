// Re-encodes the source scans for download: assets/full (computers) and assets/lite (phones).
// Only needed after a texture in assets/ changes:  node textures.cjs
const {chromium}=require('playwright'),fs=require('node:fs')
;(async()=>{const b=await chromium.launch({channel:'msedge'}),p=await b.newPage(),names=fs.readdirSync('assets').filter(n=>n.endsWith('.jpg'))
 for(const [kind,big] of [['full',2048],['lite',1024]]){fs.mkdirSync('assets/'+kind,{recursive:true});let total=0
  for(const n of names){const normal=/nor/i.test(n),rough=/rough/i.test(n),size=rough||n.includes('planks')?big/2:big
   const out=await p.evaluate(async([src,size,q])=>{const im=await createImageBitmap(await (await fetch(src)).blob(),{colorSpaceConversion:'none',resizeWidth:size,resizeHeight:size,resizeQuality:'high'}),c=new OffscreenCanvas(size,size);c.getContext('2d').drawImage(im,0,0);const f=new Uint8Array(await (await c.convertToBlob({type:'image/webp',quality:q})).arrayBuffer());let s='';for(let i=0;i<f.length;i+=8192)s+=String.fromCharCode(...f.subarray(i,i+8192));return btoa(s)},['data:image/jpeg;base64,'+fs.readFileSync('assets/'+n).toString('base64'),size,normal?.86:.78])
   const f=Buffer.from(out,'base64');total+=f.length;fs.writeFileSync('assets/'+kind+'/'+n.replace('.jpg','.webp'),f)}
  console.log(kind,(total/1e6).toFixed(2)+' MB')}
 await b.close()})()
