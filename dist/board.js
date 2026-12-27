const paper=['#ffec96','#ffd3c1','#dfd5ff','#c9e6ff','#c4efda','#ffcddd','#ffffff']
const pens=['#34343d','#7154e8','#ea6657','#258a72','#3480c8']
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2)
const blank=name=>({id:uid(),name,notes:[],lines:[]})
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
function example(portrait=false){
 const b=blank('夏日故事构思')
 function card(x,y,r,c,art,title,text){
  b.notes.push({id:art,x,y,r,c,art,title,text})
 }
 card(-475,-250,-4,1,'town','海边小镇','蝉鸣、咸湿的海风，还有\n开到很晚的便利店。')
 card(243,-259,4,2,'mail','匿名的明信片','没有落款，只有一行字：\n「还记得那个夏天吗？」')
 card(-450,65,3,3,'train','一张旧车票','日期是十年前的今天，\n终点站已经废弃了。')
 card(226,58,-3,4,'leaf','重逢的约定','日落之前，在灯塔下\n等一个人。')
 card(-134,-110,-1,0,'sea','夏日来信','一封迟到了十年的信')
 function curve(from,to,label,t,...v){
  const [a,k,c,d]=[0,2,4,6].map(i=>({x:v[i],y:v[i+1]})), pts=[]
  for(let i=0;i<=48;i++){
    const t=i/48,s=mix(k,c,t)
    pts.push(mix(mix(mix(a,k,t),s,t),mix(s,mix(c,d,t),t),t))
  }
  b.lines.push({id:uid(),from,to,pts,arrow:true,bind:true,color:0,labels:[{text:label,t}]})
 }
 if(portrait){
  const positions=[[-252,-426],[20,-419],[-249,213],[19,220]]
  positions.forEach(([x,y],j)=>Object.assign(b.notes[j],{x,y}))
  curve('sea','town','故事背景',.54,-94,-110,-105,-183,-167,-172,-172,-229)
  curve('mail','sea','引子',.48,164,-224,163,-170,101,-177,93,-115)
  curve('train','sea','线索',.5,-151,210,-146,168,-87,169,-90,121)
  curve('sea','leaf','结局',.5,91,115,100,166,166,160,164,215)
  return b
 }
 curve('sea','town','故事背景',.53,-105,-109,-135,-196,-188,-177,-244,-165)
 curve('mail','sea','引子',.52,243,-161,186,-154,152,-174,110,-112)
 curve('train','sea','线索',.45,-216,148,-145,165,-190,81,-136,75)
 curve('sea','leaf','结局',.54,93,112,130,198,172,150,226,144)
 return b
}
function lengths(pts){
 const ar=[0]
 for(let i=1;i<pts.length;i++)ar.push(ar[i-1]+dist(pts[i-1],pts[i]))
 return ar
}
function along(pts,t){
 const ar=lengths(pts),len=t*ar.at(-1)
 const i=ar.findIndex((n,i)=>i&&n>=len)
 return i<1?pts[0]:mix(pts[i-1],pts[i],(len-ar[i-1])/(ar[i]-ar[i-1]||1))
}
function closest(pts,p){
 const ar=lengths(pts)
 let best=Infinity,t=0
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],s=ar[i]-ar[i-1]
  const u=clamp(((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/(s*s||1),0,1)
  const d=dist(mix(a,b,u),p)
  if(d<best){best=d;t=(ar[i-1]+u*s)/(ar.at(-1)||1)}
 }
 return t
}
// Interpolate endpoint displacement by arc length so a hand-drawn curve retains its bends.
function warp(pts,start,end){
 const ar=lengths(pts)
 return pts.map((p,i)=>{
  const t=ar[i]/(ar.at(-1)||1)
  return {x:p.x+start.x*(1-t)+end.x*t,y:p.y+start.y*(1-t)+end.y*t}
 })
}
function local(n,p,inverse=false){
 const a=n.r*Math.PI/180*(inverse?1:-1),x=n.x+n.w/2,y=n.y+n.h/2
 return {x:x+(p.x-x)*Math.cos(a)-(p.y-y)*Math.sin(a),y:y+(p.x-x)*Math.sin(a)+(p.y-y)*Math.cos(a)}
}
function touchNote(n,p,pad=0){
 const q=local(n,p)
 return q.x>=n.x-pad&&q.x<=n.x+n.w+pad&&q.y>=n.y-pad&&q.y<=n.y+n.h+pad
}
function border(n,p,towards){
 const q=local(n,p),cx=n.x+n.w/2,cy=n.y+n.h/2
 const aim=touchNote(n,p,-16)?local(n,towards):q
 const dx=aim.x-cx,dy=aim.y-cy
 const s=1/Math.max(Math.abs(dx)/(n.w/2+2),Math.abs(dy)/(n.h/2+2),.00001)
 return local(n,{x:cx+dx*s,y:cy+dy*s},true)
}
function linePath(pts){
 let path='M'+pts[0].x+' '+pts[0].y
 for(let i=1;i<pts.length-1;i++){
   const p=pts[i],m=mix(p,pts[i+1],.5)
   path+='Q'+p.x+' '+p.y+' '+m.x+' '+m.y
 }
 return path+'L'+pts.at(-1).x+' '+pts.at(-1).y
}
function tip(pts){
 const b=pts.at(-1)
 let i=pts.length-2
 while(i>0&&dist(pts[i],b)<13)i--
 const a=Math.atan2(b.y-pts[i].y,b.x-pts[i].x)
 const wing=t=>(b.x-14*Math.cos(a+t))+' '+(b.y-14*Math.sin(a+t))
 return 'M'+wing(.5)+'L'+b.x+' '+b.y+'L'+wing(-.5)
}
function archive(b){return JSON.stringify({format:'linggan-board',version:1,board:b})}
function readBoard(raw){
 const data=JSON.parse(raw)
 function check(ok){if(!ok)throw Error('存档内容不完整或格式不受支持')}
 function str(v,max=6000){check(typeof v==='string'&&v.length<=max);return v}
 function num(v,lo=-1e8,hi=1e8){check(Number.isFinite(v)&&v>=lo&&v<=hi);return v}
 const src=data.board
 check(data.format==='linggan-board'&&data.version===1&&src&&Array.isArray(src.notes)&&Array.isArray(src.lines))
 const b=blank(str(src.name,80)),ids=new Map()
 function color(v,list){check(Number.isInteger(v)&&list[v]);return v}
 for(const n of src.notes){
  check(!ids.has(str(n.id,100)))
  const id=uid()
  ids.set(n.id,id)
  b.notes.push({id,x:num(n.x),y:num(n.y),r:num(n.r,-360,360),art:typeof n.art==='string'&&Object.hasOwn(drawings,n.art)?n.art:'',plain:!!n.plain,title:str(n.title,150),text:str(n.text),c:color(n.c,paper)})
  if(n.source){
   const z=n.source
   check(Number.isInteger(z.k))
   Object.assign(b.notes.at(-1),{source:{id:str(z.id,100),k:num(z.k,0,5),sub:str(z.sub||'',80),demo:!!z.demo},
    roundId:str(n.roundId||'',100),used:!!n.used,locked:!!n.locked})
  }
 }
 if(src.pin&&ids.has(src.pin))b.pin=ids.get(src.pin)
 if(src.game){
  const g=src.game
  check(['free','prompt','chain','remix'].includes(g.mode)&&['mine','sample','both'].includes(g.pool))
  b.game={mode:g.mode,pool:g.pool,id:str(g.id,100),remaining:num(g.remaining,-1,999),target:num(g.target,0,999),deadline:num(g.deadline,0,1e14),
   allowed:Array.isArray(g.allowed)?g.allowed.map(k=>num(k,0,5)):[0,1,2,3,4,5],filter:str(g.filter||'',100)}
 }
 for(const l of src.lines){
  check(Array.isArray(l.pts)&&l.pts.length>1&&Array.isArray(l.labels))
  const pts=l.pts.map(p=>({x:num(p.x),y:num(p.y)}))
  const labels=l.labels.map(q=>({text:str(q.text,500),t:num(q.t,0,1)}))
  b.lines.push({id:uid(),from:ids.get(l.from)||null,to:ids.get(l.to)||null,bind:!!l.bind,arrow:!!l.arrow,color:color(l.color,pens),pts,labels})
 }
 return b
}


// Liang–Barsky segment clipping also catches lines crossing the box with both ends outside.
function crosses(a,c,r){
 let lo=0,hi=1
 for(const k of ['x','y']){
  const min=r[k],max=min+(k==='x'?r.w:r.h),delta=c[k]-a[k]
  if(!delta){if(a[k]<min||a[k]>max)return false;continue}
  const u=(min-a[k])/delta,v=(max-a[k])/delta
  lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))
  if(lo>hi)return false
 }
 return true
}
function noteInRect(n,r){
 const vertices=[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>local(n,{x:n.x+x*n.w,y:n.y+y*n.h},true))
 return touchNote(n,r)||vertices.some((p,i)=>crosses(p,vertices[(i+1)%4],r))
}
function segmentDistance(p,a,c){
 const x=c.x-a.x,y=c.y-a.y
 return dist(p,mix(a,c,clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1)))
}
function swept(a,c,p,q,r){
 if(Math.max(a.x,c.x)+r<Math.min(p.x,q.x)||Math.min(a.x,c.x)-r>Math.max(p.x,q.x)||
    Math.max(a.y,c.y)+r<Math.min(p.y,q.y)||Math.min(a.y,c.y)-r>Math.max(p.y,q.y))return false
 const orient=(u,v,w)=>(v.x-u.x)*(w.y-u.y)-(v.y-u.y)*(w.x-u.x)
 if(orient(a,c,p)*orient(a,c,q)<0&&orient(p,q,a)*orient(p,q,c)<0)return true
 return segmentDistance(a,p,q)<=r||segmentDistance(c,p,q)<=r||
        segmentDistance(p,a,c)<=r||segmentDistance(q,a,c)<=r
}
function strokeHit(l,a,c,r){
 if(l.pts.some((p,i)=>i&&swept(a,c,l.pts[i-1],p,r)))return true
 if(!l.arrow)return false
 const end=l.pts.at(-1),wings=tip(l.pts).slice(1).split('L')
 return [wings[0],wings[2]].some(str=>{
  const [x,y]=str.split(' ').map(Number)
  return swept(a,c,end,{x,y},r)
 })
}
function movingParts(board,items){
 const notes=board.notes.filter(n=>items.has(n)).map(n=>({n,x:n.x,y:n.y}))
 const ids=new Set(notes.map(o=>o.n.id)),links=[]
 for(const l of board.lines){
  const start=ids.has(l.from)||(!l.from&&items.has(l))
  const end=ids.has(l.to)||(!l.to&&items.has(l))
  if(start||end)links.push({l,pts:l.pts,start,end})
 }
 return {notes,links}
}
function translateParts(parts,d){
 for(const {n,x,y} of parts.notes){n.x=x+d.x;n.y=y+d.y}
 const still={x:0,y:0}
 for(const {l,pts,start,end} of parts.links){
  l.pts=start&&end?pts.map(p=>({x:p.x+d.x,y:p.y+d.y})):warp(pts,start?d:still,end?d:still)
 }
}
function duplicateParts(board,items){
 const copies=[],ids=new Map()
 for(const n of board.notes.filter(n=>items.has(n))){
  const copy={...n,id:uid(),x:n.x+35,y:n.y+35}
  if(copy.source){copy.roundId='';copy.used=copy.locked=false}
  ids.set(n.id,copy.id);board.notes.push(copy);copies.push(copy)
 }
 for(const l of board.lines.slice()){
  if(!items.has(l)&&!(ids.has(l.from)&&ids.has(l.to)))continue
  const copy={...l,id:uid(),from:ids.get(l.from)||null,to:ids.get(l.to)||null,
   pts:l.pts.map(p=>({x:p.x+35,y:p.y+35})),labels:l.labels.map(q=>({...q}))}
  board.lines.push(copy);copies.push(copy)
 }
 return copies
}
