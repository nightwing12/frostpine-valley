// Finds a way for somebody large: a grid search around whatever is solid, pulled straight where nothing is in the way.
const {hypot,floor,ceil,min,max,abs,sign}=Math
export const clearLine=(ax,az,bx,bz,r,solid)=>{const d=hypot(bx-ax,bz-az),n=max(1,ceil(d/.22));for(let i=1;i<=n;i++)if(solid(ax+(bx-ax)*i/n,az+(bz-az)*i/n,r))return false;return true}
// The nearest spot to (x, z) with room for radius r.
export function freeSpot(x,z,r,solid,far=4){if(!solid(x,z,r))return [x,z];for(let d=.25;d<=far;d+=.25)for(let k=0;k<16;k++){const a=k*.3927+d,u=x+Math.sin(a)*d,v=z+Math.cos(a)*d;if(!solid(u,v,r))return [u,v]}return null}
export function route(ax,az,bx,bz,r,solid,rough=null){
 if(clearLine(ax,az,bx,bz,r,solid))return [[bx,bz]]
 const C=.36,M=5.5,x0=min(ax,bx)-M,z0=min(az,bz)-M,W=min(120,ceil((max(ax,bx)+M-x0)/C)),H=min(120,ceil((max(az,bz)+M-z0)/C)),at=(x,z)=>max(0,min(W-1,floor((x-x0)/C)))+max(0,min(H-1,floor((z-z0)/C)))*W,X=k=>x0+(k%W+.5)*C,Z=k=>z0+(floor(k/W)+.5)*C
 const cost=new Float32Array(W*H).fill(1e9),from=new Int32Array(W*H).fill(-1),kind=new Uint8Array(W*H),heap=[],goal=at(bx,bz),start=at(ax,az)
 // kind: 0 unknown, 1 open, 2 solid. A start that is already squeezed may step out of it.
 const state=k=>kind[k]||(kind[k]=solid(X(k),Z(k),r)&&hypot(X(k)-ax,Z(k)-az)>.6&&k!==goal?2:1),guess=k=>hypot(X(k)-bx,Z(k)-bz)
 const push=(k,f)=>{let i=heap.push([f,k])-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=f)break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){let a=i*2+1;if(a>=heap.length)break;if(a+1<heap.length&&heap[a+1][0]<heap[a][0])a++;if(heap[i][0]<=heap[a][0])break;[heap[i],heap[a]]=[heap[a],heap[i]];i=a}}return top}
 cost[start]=0;push(start,guess(start));let best=start,near=guess(start),n=0
 while(heap.length&&n++<6000){const [f,k]=pop();if(k===goal){best=k;break}const g=guess(k);if(g<near){near=g;best=k}if(f>cost[k]+g+1e-4)continue;const i=k%W,j=floor(k/W)
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const u=i+di,v=j+dj;if(u<0||v<0||u>=W||v>=H)continue;const m=v*W+u;if(state(m)===2||di&&dj&&(state(j*W+u)===2||state(v*W+i)===2))continue;const c=cost[k]+(di&&dj?1.414:1)*C*(rough?rough(X(m),Z(m)):1);if(c<cost[m]-1e-4){cost[m]=c;from[m]=k;push(m,c+guess(m))}}}
 if(best===start)return null
 const raw=[];for(let k=best;k!==start&&k>=0;k=from[k])raw.push([X(k),Z(k)]);raw.reverse();if(best===goal)raw.push([bx,bz])
 const out=[];let x=ax,z=az;for(let i=0;i<raw.length;){let j=raw.length-1;while(j>i&&!clearLine(x,z,...raw[j],r,solid))j--;out.push(raw[j]);[x,z]=raw[j];i=j+1}return out}
