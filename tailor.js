// Loft horizontal sections [height, half-width, half-depth, depth offset, side offset].
// The exponent controls the transition from a round to a box-like cross section.
import * as T from 'three'
export function tailor(fabric){
 const bends=[]
 function loft(parent,color,rows,power=.8,wrinkle=0,joint=null){
  const positions=[],indices=[],n=32
  const shape=v=>Math.sign(v)*Math.abs(v)**power
  rows.forEach(([y,w,d,z=0,x=0],j)=>{
   for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n
    const scale=1+wrinkle*(Math.sin(7*a+19*y)+.65*Math.sin(11*a-37*y))
    positions.push(x+w*shape(Math.cos(a))*scale,y,z+d*shape(Math.sin(a))*scale)
    if(j){
     const p=j*n+i,q=j*n+(i+1)%n
     indices.push(p-n,p,q,q,q-n,p-n)
    }
   }
  })
  const last=(rows.length-1)*n
  for(let i=1;i<n-1;i++)indices.push(0,i,i+1,last,last+i+1,last+i)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,fabric(color))
  mesh.receiveShadow=true
  parent.add(mesh)
  if(joint){
   mesh.userData.flex=true
   const pos=g.attributes.position,base=pos.array.slice(),pivot=joint.position.y
   const weights=positions.filter((_,i)=>i%3===1).map(y=>1-T.MathUtils.smoothstep(y,pivot-.068,pivot+.068))
   mesh.frustumCulled=false
   bends.push(()=>{
    const angle=joint.rotation.x
    for(let i=0;i<weights.length;i+=n){
     const a=angle*weights[i],c=Math.cos(a),s=Math.sin(a)
     for(let k=i;k<i+n;k++){
      const y=base[k*3+1]-pivot,z=base[k*3+2]
      pos.setY(k,pivot+y*c-z*s)
      pos.setZ(k,y*s+z*c)
     }
    }
    pos.needsUpdate=true
    g.computeVertexNormals()
   })
  }
  return mesh
 }
 return {loft,flex:()=>bends.forEach(bend=>bend())}
}
