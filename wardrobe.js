// The clothes rail: colours for each child and for Scout's collar, kept in this browser. Some have to be earned.
const C={
 jacket:['#9a2149','#b8461c','#c98a1b','#2f7a4c','#1f6f9c','#4a3f94','#c9507f','#2b2f3a','#d9dee2'],
 trousers:['#373349','#22344a','#4a3b30','#2c4a3b','#5a2436','#7b8794','#20222a'],
 warm:['#2b8c8f','#d08a2a','#a8283c','#4e8a3a','#3b57a8','#8a4c9c','#ece6da','#30343e'],
 boots:['#5c4030','#4b3a30','#2c2a2e','#8a5a34','#7c2433','#365468','#d8cfc0'],
 pack:['#244d5c','#37503c','#8c3a22','#5a3f7a','#b0862c','#2a2c34'],
 hair:['#e7bb6f','#b5803f','#8a4a24','#5a3823','#2b1d16','#141214','#c2542a','#d9d4cc'],
 skin:['#ffffff','#f0d8c6','#d4b096','#ad8a72','#82675a','#5e4b44'],
 collar:['#bd1a1a','#1d5fae','#2c8a4a','#d9871c','#8a3fa8','#22242a']}
export const EARNED=[{at:3,row:'jacket',color:'#1fae9a',name:'Northern lights jacket'},{at:6,row:'warm',color:'#e8b83a',name:'Golden scarf and hat'},{at:9,row:'jacket',color:'#d8b04a',name:'Golden jacket'},{at:12,row:'hair',color:'#d05a9a',name:'Pink hair'},{at:15,row:'collar',color:'#f0c040',name:'Golden collar for Scout'}]
const ROWS=[['jacket','Jacket'],['trousers','Trousers'],['warm','Hat, scarf, mittens'],['boots','Boots'],['pack','Backpack'],['hair','Hair'],['skin','Skin'],['collar','Scout’s collar']]
const FIRST={girl:{jacket:'#9a2149',trousers:'#373349',boots:'#5c4030',pack:'#244d5c',skin:'#ffffff'},boy:{jacket:'#b8461c',trousers:'#22344a',boots:'#4b3a30',pack:'#37503c',skin:'#ffffff'}}
export function wardrobe({count,changed,who}){
 let worn={girl:{},boy:{},collar:null},open=false,shown=''
 try{const s=JSON.parse(localStorage.getItem('frostpine-outfit'));if(s)worn={...worn,...s}}catch{}
 const panel=document.createElement('div');panel.id='wardrobe';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Clothes');document.body.append(panel);for(const n of ['pointerdown','pointermove','wheel'])panel.addEventListener(n,e=>e.stopPropagation())
 const save=()=>{try{localStorage.setItem('frostpine-outfit',JSON.stringify(worn))}catch{}}
 const now=row=>row==='collar'?worn.collar||C.collar[0]:worn[who()][row]||FIRST[who()][row]||null
 function put(row,color){if(row==='collar')worn.collar=color;else worn[who()]={...worn[who()],[row]:color};save();changed();draw()}
 function draw(){
  panel.replaceChildren();const head=document.createElement('h2');head.textContent='Clothes';const done=document.createElement('button');done.textContent='Done';done.className='done';done.onclick=()=>show(false);panel.append(head,done)
  for(const [row,name] of ROWS){const line=document.createElement('div'),label=document.createElement('p');label.textContent=name;line.append(label);const list=document.createElement('div');list.className='swatches';line.append(list)
   for(const color of [...C[row],...EARNED.filter(e=>e.row===row)]){const prize=typeof color==='object'?color:null,c=prize?.color||color,b=document.createElement('button'),shut=prize&&count()<prize.at;b.type='button';b.style.setProperty('--c',row==='skin'?skinShown(c):c);b.setAttribute('aria-label',`${name}: ${prize?.name||c}`);b.setAttribute('aria-pressed',String(now(row)===c));if(prize)b.classList.add('prize')
    if(shut){b.textContent='🔒';b.disabled=true;b.title=`Find ${prize.at} ornaments`}else b.onclick=()=>put(row,c);list.append(b)}panel.append(line)}
  const wait=EARNED.find(e=>count()<e.at),foot=document.createElement('small');foot.textContent=wait?`Find ${wait.at-count()} more ornament${wait.at-count()===1?'':'s'} for the ${wait.name.charAt(0).toLowerCase()+wait.name.slice(1)}`:'You have earned every colour!';panel.append(foot);shown=who()
 }
 const skinShown=c=>{const n=parseInt(c.slice(1),16),k=[232,184,158];return '#'+[16,8,0].map((s,i)=>Math.round((n>>s&255)/255*k[i]).toString(16).padStart(2,'0')).join('')}
 function show(v){if(v===open)return;open=v;panel.hidden=!v;document.body.classList.toggle('dressing',v);if(v)draw()}
 // Colours by material name, as the explorer wants them.
 function outfit(name){const w=worn[name],o={};if(w.jacket)o.shell=w.jacket;if(w.trousers)o.trouser=w.trousers;if(w.warm)Object.assign(o,{knit:w.warm,fleece:w.warm,glove:w.warm,plush:w.warm});if(w.boots)o.boot=w.boots;if(w.pack)o.pack=w.pack;return {colors:o,hair:w.hair||null,skin:w.skin||'#ffffff'}}
 return {outfit,show,put,get open(){return open},get collar(){return worn.collar||C.collar[0]},refresh(){if(open)draw()},get shown(){return shown},rows:C}
}
