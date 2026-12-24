const fs=require('node:fs')
const esbuild=require('esbuild')
// Two bundles from the same source: game.js for computers, game.lite.js with smaller textures for phones.
// Everything is embedded, so index.html keeps working from file:// with no server.
for(const [out,kind] of [['game.js','full'],['game.lite.js','lite']]){
 const dir='assets/'+kind+'/',maps=Object.fromEntries(fs.readdirSync(dir).map(n=>[n.replace('.webp',''),'data:image/webp;base64,'+fs.readFileSync(dir+n).toString('base64')]))
 const {outputFiles:[bundle]}=esbuild.buildSync({entryPoints:['main.js'],bundle:true,minify:true,write:false,outfile:out,loader:{'.gz':'binary'},define:{MATERIALS:JSON.stringify(maps),LITE:String(kind==='lite')}})
 // Swap the finished file in, retrying while a browser still has the old one mapped.
 fs.writeFileSync(out+'.tmp',bundle.contents)
 for(let i=0;;i++)try{fs.renameSync(out+'.tmp',out);break}catch(e){if(i>39)throw e;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,250)}
}
