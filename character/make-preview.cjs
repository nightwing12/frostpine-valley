const fs=require('node:fs'),path=require('node:path')
process.chdir(path.join(__dirname,'..'))
require('esbuild').buildSync({entryPoints:['character/viewer.js'],bundle:true,minify:true,outfile:'character/preview.js'})
fs.writeFileSync('character/preview-data.js','const CHARACTER_GLB="'+fs.readFileSync(process.argv[2]||'assets/child.glb').toString('base64')+'"')
