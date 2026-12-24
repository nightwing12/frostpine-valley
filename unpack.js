// Models are stored gzipped inside the bundle; every supported browser can inflate them itself.
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
export async function model(bytes){
 const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 return new Promise((done,fail)=>new GLTFLoader().parse(data,'',done,fail))
}
