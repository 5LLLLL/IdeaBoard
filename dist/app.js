const $=id=>document.getElementById(id)
const canvas=$('canvas'),ctx=$('context'),pop=$('pop'),modal=$('modal')
const key='linggan-v1'
let library,current,b,historyBack=[],future=[],sel=null,tool='select',draft=null
let view={x:0,y:0,z:1},space=false,drag=null,pointers=new Map(),countdown,readError=false
let selected=new Set()
const box=document.createElement('div'),rubber=document.createElement('div')
box.id='marquee';rubber.id='rubber';box.hidden=rubber.hidden=true
canvas.append(box,rubber)
const prefs={line:{bind:true,arrow:true,color:0},pen:{bind:false,arrow:false,color:0}}
const zero={x:0,y:0}
function toast(msg){
 clearTimeout(countdown);$('toast').textContent=msg;$('toast').hidden=false
 countdown=setTimeout(()=>$('toast').hidden=true,2700)
}
try{
 const db=JSON.parse(localStorage.getItem(key))
 if(db?.boards?.length){library=db.boards;current=db.current}
}catch{readError=true}
if(!library)library=[example(innerWidth<650&&innerHeight>innerWidth*1.15)]
b=library.find(x=>x.id===current)||library[0]
function save(){
 window.studioUI?.refresh()
 $('undo').disabled=!historyBack.length;$('redo').disabled=!future.length
 $('title').textContent=b.name;document.title=b.name+' · 灵感白板'
 try{
  if(readError)throw Error()
  localStorage.setItem(key,JSON.stringify({boards:library,current:b.id}))
  $('saved').innerHTML=icon('cloud',19)+'已保存到本机'
 }catch{
  $('saved').textContent='未保存'
  toast('本机保存失败，请及时导出存档')
 }
}
const snapshot=()=>JSON.stringify(b)
function commit(old){
 if(old&&old!==snapshot()){
  historyBack.push(old);future=[]
  if(historyBack.length>60)historyBack.shift()
 }
 save()
}
function step(back=true){
 const src=back?historyBack:future
 if(!src.length||drag)return
 ;(back?future:historyBack).push(snapshot())
 const i=library.indexOf(b)
 library[i]=b=JSON.parse(src.pop())
 setTool('select');save()
}
function switchBoard(board){
 b=board;historyBack=[];future=[];setTool('select');fit();save()
}
function make(tag,cls,parent,txt){
 const el=document.createElement(tag);el.className=cls
 if(txt!=null)el.textContent=txt
 parent.append(el);return el
}
function button(parent,id,label,fn,cls='',show=false){
 const btn=make('button',cls,parent)
 btn.type='button';btn.setAttribute('aria-label',label)
 btn.innerHTML=id?icon(id,20):''
 if(show)make('span','',btn,label)
 btn.title=label;btn.onclick=fn;return btn
}
function pt(x,y){return {x:(x-view.x)/view.z,y:(y-view.y)/view.z}}
function screen(p){return {x:p.x*view.z+view.x,y:p.y*view.z+view.y}}
function transform(){
 $('world').style.transform='translate('+view.x+'px,'+view.y+'px) scale('+view.z+')'
 const s=22*view.z*(view.z<.55?2:1)
 canvas.style.backgroundSize=s+'px '+s+'px';canvas.style.backgroundPosition=(view.x-s/2)+'px '+(view.y-s/2)+'px'
 $('scale').textContent=Math.round(view.z*100)+'%';position()
}
function zoom(z,x=innerWidth/2,y=innerHeight/2){
 const p=pt(x,y);view.z=clamp(z,.08,4);view.x=x-p.x*view.z;view.y=y-p.y*view.z
 transform()
}
function fit(){
 const mob=innerWidth<881
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity
 function include(x,y){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 for(const n of b.notes){include(n.x-12,n.y-12);include(n.x+n.w+12,n.y+n.h+12)}
 for(const l of b.lines){for(const p of l.pts)include(p.x,p.y)}
 if(!isFinite(minX)){minX=minY=maxX=maxY=0}
 const extra=b.game?74:0,side=innerWidth>880&&!$('shelf').hidden?356:0
 const w=innerWidth-side-(mob?46:126),h=innerHeight-extra-(mob?235:225)
 view.z=clamp(Math.min(w/(maxX-minX||1),Math.max(105,h)/(maxY-minY||1)),.08,1)
 view.x=(innerWidth+side)/2-(minX+maxX)*view.z/2;view.y=(innerHeight+extra)/2-(mob?27:9)-(minY+maxY)*view.z/2
 transform()
}
function place(el,p){el.style.left=p.x+'px';el.style.top=p.y+'px'}
function renderNotes(){
 $('notes').replaceChildren()
 for(const n of b.notes){
  const el=make('article','note '+(n.art||'')+(n.plain?' plain':'')+(selected.has(n)?' selected':''),$('notes'))
  place(el,n);el.dataset.note=n.id;el.style.transform='rotate('+n.r+'deg)';el.style.setProperty('--paper',paper[n.c])
  if(n.art){
    el.innerHTML=drawing(n.art)+(accents[n.art]?'<svg class="accent" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none">'+accents[n.art]+'</svg>':'')
  }
  if(n.source)window.studioUI?.decorate(el,n)
  if(n.title)make('h3','',el,n.title)
  if(n.text)make('p','',el,n.text)
  n.w=el.offsetWidth;n.h=el.offsetHeight
 }
}
function renderInk(){
 let svg=''
 $('labels').replaceChildren()
 for(const l of draft?[...b.lines,draft]:b.lines){
  const active=selected.has(l),color=active?'#7056ed':pens[l.color],path=linePath(l.pts)
  svg+='<g data-line="'+l.id+'" fill="none" stroke="'+color+'" stroke-width="2.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/>'
  if(active)svg+='<path stroke-width="'+(9/view.z)+'" opacity=".16" d="'+path+'"/>'
  if(l.arrow)svg+='<path d="'+tip(l.pts)+'"/>'
  svg+='<path class="hit" stroke-width="'+Math.max(16,18/view.z)+'" d="'+path+'"/>'
  if(active&&sel===l&&tool==='select')for(const side of ['from','to']){
   const p=side==='from'?l.pts[0]:l.pts.at(-1)
   svg+='<circle data-side="'+side+'" cx="'+p.x+'" cy="'+p.y+'" r="'+(7/view.z)+'" fill="'+(l[side]?'#7056ed':'white')+'" style="cursor:crosshair"/>'
  }
  svg+='</g>'
  l.labels.forEach((q,j)=>{
    const el=make('div','label',$('labels'),q.text)
    el.dataset.line=l.id;el.dataset.index=j;place(el,along(l.pts,q.t))
    el.style.color=color
  })
 }
 $('ink').innerHTML=svg
}
function render(){renderNotes();renderInk();context()}
function setTool(t,preserve=false){
 const keep=preserve&&['multi','select'].includes(tool)&&['multi','select'].includes(t)
 tool=t;pop.hidden=true;box.hidden=rubber.hidden=true
 if(!keep){sel=null;selected.clear()}
 canvas.dataset.mode=t
 for(const btn of $('tools').querySelectorAll('button')){
  btn.classList.toggle('active',btn.dataset.tool===tool)
  btn.setAttribute('aria-pressed',btn.dataset.tool===tool)
 }
 canvas.className=tool==='hand'?'hand':tool==='select'?'':'draw'
 render()
}
function choose(items){
 selected=new Set(items);sel=selected.size===1?[...selected][0]:null
 render()
}
function select(item){choose(item?[item]:[])}
function allItems(){return [...b.notes,...b.lines]}
function selectAll(){
 if(!['select','multi'].includes(tool))setTool('select')
 choose(allItems())
}
function toggle(item){
 const next=new Set(selected)
 if(!next.delete(item))next.add(item)
 choose(next)
}
function startGroup(g){
 g.kind='group'
 g.parts=movingParts(b,selected)
}
function marquee(g,s,p){
 const r={x:Math.min(g.p.x,p.x),y:Math.min(g.p.y,p.y),w:Math.abs(p.x-g.p.x),h:Math.abs(p.y-g.p.y)}
 box.hidden=false
 place(box,{x:Math.min(g.s.x,s.x),y:Math.min(g.s.y,s.y)})
 box.style.width=Math.abs(s.x-g.s.x)+'px';box.style.height=Math.abs(s.y-g.s.y)+'px'
 const next=new Set(g.base)
 for(const n of b.notes)if(noteInRect(n,r))next.add(n)
 for(const l of b.lines)if(l.pts.some((q,i)=>i&&crosses(l.pts[i-1],q,r)))next.add(l)
 if(next.size!==selected.size||[...next].some(item=>!selected.has(item)))choose(next)
}
function eraseSegment(a,c){
 const kept=b.lines.filter(l=>!strokeHit(l,a,c,11/view.z+1.325))
 if(kept.length!==b.lines.length){b.lines=kept;renderInk()}
}
function showRubber(e){
 rubber.hidden=tool!=='erase'||space||drag?.kind==='pinch'||drag?.kind==='pan'
 if(!rubber.hidden)place(rubber,coords(e))
}
canvas.onpointerleave=()=>{rubber.hidden=true}
canvas.onpointerenter=showRubber
function position(){
 if(ctx.hidden)return
 if(innerWidth<=880){
  place(ctx,{x:(innerWidth-ctx.offsetWidth)/2,y:$('tools').getBoundingClientRect().top-ctx.offsetHeight-10})
  return
 }
 let x=innerWidth/2,y=innerHeight-$('tools').offsetHeight-ctx.offsetHeight-38
 if(sel&&tool!=='multi'){
   const p=screen(sel.pts?along(sel.pts,.5):{x:sel.x+sel.w/2,y:sel.y})
   if(sel.pts)p.y=Math.min(p.y,screen(sel.pts[0]).y,screen(sel.pts.at(-1)).y)
   x=p.x;y=p.y-ctx.offsetHeight-25
   if(y<(b.game?150:80))y=sel.pts?Math.max(screen(sel.pts[0]).y,screen(sel.pts.at(-1)).y)+24:p.y+sel.h*view.z+20
 }
 place(ctx,{x:clamp(x-ctx.offsetWidth/2,8,innerWidth-ctx.offsetWidth-8),y:clamp(y,70,innerHeight-ctx.offsetHeight-88)})
}
function change(fn){
 const old=snapshot();fn();render();commit(old)
}
function palette(colors,index,fn){
 for(const [j,c] of colors.entries()){
   const btn=button(ctx,null,(colors===paper?['柠檬黄','蜜桃橙','丁香紫','天空蓝','薄荷绿','樱花粉','白色']:['墨黑','紫色','朱红','绿色','蓝色'])[j],()=>fn(j),'swatch'+(index===j?' on':''))
   make('b','',btn).style.background=c
 }
}
function context(){
 ctx.replaceChildren()
 if(tool==='multi'||selected.size>1){
  ctx.hidden=false
  make('span','count',ctx,'已选 '+selected.size+' 项')
  make('i','',ctx)
  button(ctx,null,'全选',selectAll,'',true).disabled=!allItems().length
  window.studioUI?.actions()
  button(ctx,'copy','复制',copyNote,'',true).disabled=!selected.size
  button(ctx,'del','删除',removeSelected,'del',true).disabled=!selected.size
  button(ctx,'close','取消选择',()=>{select(null);setTool('select')})
  position();return
 }
 ctx.hidden=!sel&&!prefs[tool]
 if(ctx.hidden)return
 const sep=()=>make('i','',ctx)
 if(sel&&!sel.pts){
  button(ctx,'pen','编辑',()=>editNote(sel), '',true);sep()
  window.studioUI?.actions()
  if(!sel.plain){palette(paper,sel.c,j=>change(()=>sel.c=j));sep()}
  button(ctx,'copy','复制',copyNote)
 }else{
  const l=sel||prefs[tool]
  const update=fn=>sel?change(fn):(fn(),context())
  if(sel){button(ctx,'label','批注',()=>editLabel(l), '',true);sep()}
  button(ctx,l.bind?'bind':'free',l.bind?'绑定':'自由',()=>update(()=>{
    l.bind=!l.bind
    if(!sel)return
    if(!l.bind){l.from=l.to=null;toast('已解除绑定，线条固定在画布上')}
    else{snap(l);if(!l.from&&!l.to)toast('拖动线条端点到便签上即可绑定')}
  }),l.bind?'active':'',true)
  button(ctx,l.arrow?'arrow':'less',l.arrow?'箭头':'无向',()=>update(()=>l.arrow=!l.arrow),l.arrow?'active':'',true)
  sep();palette(pens,l.color,j=>update(()=>l.color=j))
 }
 if(sel){sep();button(ctx,'del','删除',removeSelected,'del')}
 position()
}
function removeSelected(){
 if(!selected.size)return
 const old=snapshot(),removed=new Set([...selected].filter(n=>!n.pts).map(n=>n.id))
 b.notes=b.notes.filter(n=>!selected.has(n))
 b.lines=b.lines.filter(l=>!selected.has(l))
 for(const l of b.lines)for(const k of ['from','to'])if(removed.has(l[k]))l[k]=null
 select(null);commit(old)
}
function copyNote(){
 if(!selected.size)return
 const old=snapshot()
 choose(duplicateParts(b,selected))
 commit(old)
}
function ask(title,fields,submit,action='完成'){
 pop.hidden=true;$('heading').textContent=title;$('body').replaceChildren()
 $('ok').textContent=action;$('cancel').hidden=!submit
 const inputs=[]
 if(typeof fields==='string')$('body').innerHTML=fields
 else for(const [placeholder,val,limit,multi] of fields){
  const input=make(multi?'textarea':'input','',$('body'))
  input.maxLength=limit;input.placeholder=placeholder;input.value=val;input.setAttribute('aria-label',placeholder)
  inputs.push(input)
 }
 $('form').onsubmit=e=>{
  e.preventDefault()
  if(!submit||submit(...inputs.map(i=>i.value.trim()))!==false)modal.close()
 }
 modal.showModal()
 if(inputs.length){inputs[0].focus();inputs[0].select()}
}
function editNote(n=null,p=null,plain=false){
 plain=n?n.plain:plain
 const fields=plain?[]:[['便签标题（可选）',n?.title||'',150]]
 fields.push([plain?'输入文字':'写下你的想法…',n?.text||'',6000,true])
 ask(plain?'文字':n?'编辑便签':'新建便签',fields,(title,text)=>{
  if(plain){text=title;title=''}
  if(!title&&!text){$('body').querySelector('textarea').focus();return false}
  const old=snapshot()
  if(n){
    const prev={...n}
    if(n.source&&b.game&&n.roundId===b.game.id&&(n.title!==title||n.text!==text))n.locked=true
    n.title=title;n.text=text;renderNotes()
    for(const l of b.lines){
     function shift(k,q){
      if(l[k]!==n.id)return zero
      const a=local(prev,q),z=local(n,{x:n.x+(a.x-prev.x)*n.w/prev.w,y:n.y+(a.y-prev.y)*n.h/prev.h},true)
      return {x:z.x-q.x,y:z.y-q.y}
     }
     if(l.from===n.id||l.to===n.id)l.pts=warp(l.pts,shift('from',l.pts[0]),shift('to',l.pts.at(-1)))
    }
  }else{
    n={id:uid(),x:p.x,y:p.y,r:0,title,text,plain,c:0,art:''};b.notes.push(n)
    renderNotes();n.x-=n.w/2;n.y-=n.h/2
  }
  setTool('select');select(n);commit(old)
 })
}
let labelT=.5
function editLabel(l,index){
 const q=l.labels[index]
 ask('线条批注',[['输入批注'+(q?'，清空可删除':''),q?.text||'',500,true]],text=>{
  change(()=>{
   if(q){if(!text)l.labels.splice(index,1);else q.text=text}
   else if(text)l.labels.push({text,t:clamp(labelT,.03,.97)})
  })
 })
}
function nearby(p){
 for(let j=b.notes.length-1;j>=0;j--)if(touchNote(b.notes[j],p,16/view.z))return b.notes[j]
}
function snap(l,side){
 for(const k of side?[side]:['from','to']){
  const pts=l.pts,first=k==='from',i=first?0:pts.length-1
  const n=l.bind&&nearby(pts[i])
  l[k]=n?n.id:null
  if(!n)continue
  const step=first?1:-1
  let j=i
  while(pts[j+step]&&touchNote(n,pts[j+step]))j+=step
  const p=border(n,pts[j],pts[j+step]||pts[first?pts.length-1:0])
  if(first)pts.splice(0,Math.min(pts.length-1,j+1),p)
  else pts.splice(Math.max(j,1),pts.length,p)
 }
}
// If a moved card covers the line leading to its anchor, move the anchor to the visible edge.
function exposeEnds(l){
 for(const side of ['from','to']){
  const n=b.notes.find(x=>x.id===l[side])
  if(!n)continue
  const pts=l.pts,first=side==='from'
  const end=first?0:pts.length-1,step=first?1:-1
  let j=end
  while(pts[j+step]&&dist(pts[j],pts[end])<12)j+=step
  if(!touchNote(n,mix(pts[end],pts[j],Math.min(1,10/(dist(pts[end],pts[j])||1))),-1))continue
  while(pts[j]&&touchNote(n,pts[j]))j+=step
  if(!pts[j])continue
  let inside=pts[j-step],outside=pts[j]
  for(let k=0;k<14;k++){
   const q=mix(inside,outside,.5)
   if(touchNote(n,q))inside=q
   else outside=q
  }
  if(first)pts.splice(0,j,outside)
  else pts.splice(j+1,pts.length,outside)
 }
}
function markNote(n){
 for(const el of $('notes').children)el.classList.toggle('target',el.dataset.note===n?.id)
}
function coords(e){return {x:e.clientX,y:e.clientY}}
function pinch(){
 const [a,c]=[...pointers.values()],center=mix(a,c,.5)
 return {center,len:Math.max(1,dist(a,c))}
}
function cancelDrag(){
 box.hidden=rubber.hidden=true
 if(drag?.old){const i=library.indexOf(b);b=library[i]=JSON.parse(drag.old);sel=null;selected.clear()}
 draft=drag=null;canvas.classList.remove('moving');render()
}
let lastTap=null
canvas.onpointerdown=e=>{
 if(e.button===2||modal.open||$('studio').open)return
 e.preventDefault();pop.hidden=true;canvas.setPointerCapture(e.pointerId)
 const s=coords(e),p=pt(s.x,s.y)
 pointers.set(e.pointerId,s)
 if(pointers.size>1){
   cancelDrag()
   const pair=pinch()
   drag={kind:'pinch',z:view.z,p:pt(pair.center.x,pair.center.y),len:pair.len}
   return
 }
 const el=e.target.closest('[data-note],[data-line]'),d=el?.dataset
 const item=d?.note?b.notes.find(n=>n.id===d.note):d?.line?b.lines.find(l=>l.id===d.line):null
 const pan=space||tool==='hand'||e.button===1
 drag={kind:'pan',id:e.pointerId,s,p,view:{...view},item,moved:false}
 if(pan){canvas.classList.add('moving');return}
 if(tool==='note'||tool==='text'){drag.kind=tool;return}
 if(tool==='erase'){
  drag.kind='erase';drag.old=snapshot();drag.last=p
  showRubber(e);eraseSegment(p,p);return
 }
 if(prefs[tool]){
   drag.kind='draw'
   draft={...prefs[tool],id:uid(),pts:[p,p],from:null,to:null,labels:[]}
   if(draft.bind)markNote(nearby(p))
   return
 }
 const additive=e.shiftKey||e.ctrlKey||e.metaKey
 if(!item&&(tool==='multi'||additive)){
  drag.kind='box';drag.base=additive?[...selected]:[]
  return
 }
 if(!item){select(null);drag.blank=true;return}
 if(tool==='multi'||additive||(selected.size>1&&selected.has(item))){
  drag.old=snapshot()
  const included=selected.has(item)
  if(!included)choose([...selected,item])
  drag.toggleOnTap=included&&(tool==='multi'||additive)
  startGroup(drag);return
 }
 drag.old=snapshot()
 const side=e.target.dataset.side
 if(item.pts){
  drag.kind=side?'endpoint':d.index!==undefined?'label':'stroke'
  drag.side=side;drag.index=Number(d.index);drag.pts=item.pts.slice()
  labelT=closest(item.pts,p)
  drag.curt=labelT
 }else{
  drag.kind='noteMove';drag.x=item.x;drag.y=item.y
  drag.linked=b.lines.filter(l=>l.from===item.id||l.to===item.id).map(l=>[l,l.pts])
 }
 select(item)
}
canvas.onpointermove=e=>{
 if(tool==='erase')showRubber(e)
 if(!pointers.has(e.pointerId)||!drag)return
 const s=coords(e);pointers.set(e.pointerId,s)
 const g=drag
 if(g.kind==='pinch'){
  if(pointers.size<2)return
  const pair=pinch()
  view.z=clamp(g.z*pair.len/g.len,.08,4)
  view.x=pair.center.x-g.p.x*view.z;view.y=pair.center.y-g.p.y*view.z
  transform();return
 }
 if(e.pointerId!==g.id)return
 if(g.kind==='erase'){
  for(const sample of [...(e.getCoalescedEvents?.()||[]),e]){
   const p=pt(sample.clientX,sample.clientY)
   eraseSegment(g.last,p);g.last=p
  }
  return
 }
 if(!g.moved&&dist(s,g.s)<3)return
 g.moved=true
 const p=pt(s.x,s.y),delta={x:p.x-g.p.x,y:p.y-g.p.y},n=g.item
 switch(g.kind){
 case 'box':marquee(g,s,p);break
 case 'group':
  translateParts(g.parts,delta)
  for(const node of $('notes').children){
   if(node.classList.contains('selected'))place(node,b.notes.find(n=>n.id===node.dataset.note))
  }
  renderInk();break
 case 'pan':
  canvas.classList.add('moving')
  view.x=g.view.x+s.x-g.s.x;view.y=g.view.y+s.y-g.s.y;transform();break
 case 'noteMove':
  if(!g.top){
   g.top=true;b.notes.splice(b.notes.indexOf(n),1);b.notes.push(n)
   $('notes').append($('notes').querySelector('.selected'))
  }
  n.x=g.x+delta.x;n.y=g.y+delta.y;place($('notes').lastElementChild,n)
  for(const [l,pts] of g.linked)l.pts=warp(pts,l.from===n.id?delta:zero,l.to===n.id?delta:zero)
  renderInk();position();break
 case 'label':
  n.labels[g.index].t=closest(n.pts,p);renderInk();break
 case 'stroke':
  if(!n.from&&!n.to){n.pts=warp(g.pts,delta,delta);renderInk();position()}
  break
 case 'endpoint':
  n[g.side]=null
  n.pts=warp(g.pts,g.side==='from'?delta:zero,g.side==='to'?delta:zero)
  if(n.bind)markNote(nearby(p))
  renderInk();position();break
 case 'draw':
  if(tool==='line')draft.pts[1]=p
  else if(dist(p,draft.pts.at(-1))*view.z>1.6)draft.pts.push(p)
  if(draft.bind)markNote(nearby(p))
  renderInk();break
 }
}
canvas.onpointerup=e=>{
 if(!pointers.has(e.pointerId))return
 const g=drag
 if(g&&dist(coords(e),g.s||coords(e))>3)canvas.onpointermove(e)
 pointers.delete(e.pointerId)
 if(!g)return
 if(g.kind==='pinch'){if(!pointers.size){drag=null;renderInk()}return}
 if(e.pointerId!==g.id)return
 drag=null;canvas.classList.remove('moving');markNote()
 const p=pt(e.clientX,e.clientY)
 const doubleTap=!g.moved&&lastTap&&Date.now()-lastTap.time<390&&dist(lastTap.s,g.s)<14&&g.item===lastTap.item
 lastTap=g.moved||doubleTap?null:{s:g.s,time:Date.now(),item:g.item}
 if(g.kind==='erase'){
  eraseSegment(g.last,p)
  if(e.pointerType!=='mouse')rubber.hidden=true
  if(g.old!==snapshot())commit(g.old)
  lastTap=null;return
 }
 if(g.kind==='box'){
  box.hidden=true
  if(!g.moved)select(null)
  lastTap=null;return
 }
 if(g.kind==='group'){
  if(g.moved){
   for(const {l,start,end} of g.parts.links)if(start!==end)exposeEnds(l)
   renderInk();commit(g.old)
  }else if(g.toggleOnTap)toggle(g.item)
  lastTap=null;return
 }
 if(g.kind==='draw'){
   const l=draft;draft=null
   if(!g.moved){renderInk();return}
   const old=snapshot()
   if(l.bind)snap(l)
   if(lengths(l.pts).at(-1)*view.z>4){b.lines.push(l);commit(old)}
   renderInk();return
 }
 if(g.kind==='endpoint'&&g.moved){snap(g.item,g.side);exposeEnds(g.item);renderInk()}
 if(g.kind==='noteMove'&&g.moved){
  for(const [l] of g.linked)exposeEnds(l)
  renderInk()
 }
 if(g.old&&g.moved)commit(g.old)
 if(g.moved)return
 if(g.kind==='note'||g.kind==='text'||(g.blank&&doubleTap))editNote(null,p,g.kind==='text')
 else if(g.kind==='noteMove'&&doubleTap)editNote(g.item)
 else if(g.kind==='label')editLabel(g.item,g.index)
 else if(g.kind==='stroke'&&doubleTap)editLabel(g.item)
}
canvas.onpointercancel=()=>{pointers.clear();cancelDrag()}
canvas.oncontextmenu=e=>{
 e.preventDefault()
 const el=e.target.closest('[data-note]')
 const n=el&&b.notes.find(x=>x.id===el.dataset.note)
 if(n&&!drag){if(!selected.has(n))select(n);window.studioUI?.collect()}
}
canvas.addEventListener('wheel',e=>{
 e.preventDefault();if(drag)return
 if(e.shiftKey){view.x-=e.deltaY;transform();return}
 zoom(view.z*Math.exp(-e.deltaY*(e.ctrlKey?.008:.0015)),e.clientX,e.clientY);renderInk()
},{passive:false})
function popup(right=false){
 const same=pop.classList.contains('right')===right
 if(!pop.hidden&&same){pop.hidden=true;return false}
 pop.classList.toggle('right',right);pop.replaceChildren();pop.hidden=false
 return true
}
function nameBoard(fresh){
 ask(fresh?'新建白板':'重命名白板',[['白板名称',fresh?'未命名白板':b.name,80]],name=>{
   if(!name)return false
   if(fresh){const next=blank(name);library.push(next);switchBoard(next)}
   else change(()=>b.name=name)
 },fresh?'创建':'完成')
}
function boardMenu(){
 if(!popup())return
 button(pop,'more','新建白板',()=>nameBoard(true),'',true)
 button(pop,'upload','导入存档',openFile,'',true)
 make('hr','',pop);make('small','',pop,'本机白板')
 for(const x of library){
  button(pop,x===b?'tick':'board',x.name,()=>switchBoard(x),x===b?'chosen':'',true)
 }
 make('hr','',pop)
 button(pop,'pen','重命名当前白板',()=>nameBoard(false),'',true)
 button(pop,'del','删除当前白板',()=>ask('删除当前白板？','<p>删除后无法撤销。你可以先导出存档备份。</p>',()=>{
  library.splice(library.indexOf(b),1)
  if(!library.length)library.push(blank('未命名白板'))
  switchBoard(library[0])
 },'删除'),'',true)
}
function openFile(){pop.hidden=true;$('file').click()}
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 try{
  if(f.size>30*1024*1024){toast('文件太大，请选择 30 MB 以内的存档');return}
  const next=readBoard(await f.text())
  if(library.some(x=>x.name===next.name))next.name=next.name.slice(0,74)+'（导入）'
  library.push(next);switchBoard(next)
  if($('saved').textContent!=='未保存')toast('已导入为独立白板')
 }catch{toast('无法读取存档，请选择白板导出的 JSON 文件')}
}
function exportBoard(){
 pop.hidden=true
 const a=document.createElement('a')
 const url=URL.createObjectURL(new Blob([archive(b)],{type:'application/json'}))
 a.href=url;a.download=b.name.replace(/[<>:"/\\|?*]/g,'_')+'.json'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function exportMenu(){
 if(!popup(true))return
 button(pop,'export','导出白板存档',exportBoard,'',true)
 button(pop,'upload','导入存档',openFile,'',true)
 window.studioUI?.backupMenu(pop)
 make('hr','',pop);make('small','',pop,'JSON 存档可分享给他人，导入后可以继续编辑。')
}
function help(){
 ask('白板使用指南',`<p><b>创作游戏</b>　从个人仓库、示例牌组或混合题库开局。点牌可换卡、锁定、标记用上、查看原文或固定主题。点「结束」后，卡片、连线和文字都保留。</p>
 <p><b>灵感仓库</b>　导入文件夹，或单独选择 Markdown。再次导入可更新题库。选中便签或框选一组想法，点「收录」保留卡片和关联批注。</p>
 <p><b>迁移</b>　换设备、域名或移动单文件版之前，在「导出 → 备份与迁移」下载完整备份，随后在新位置导入。</p>
 <p><b>添加想法</b>　双击空白处新建便签，双击便签可修改。手机上也可以选便签工具后轻点画布。</p>
 <p><b>移动与缩放</b>　拖动便签调整位置。拖动空白处平移，滚轮或双指捏合缩放。按 F 查看全图。</p>
 <p><b>多选</b>　点底栏的多选工具（M），逐项点选或从空白处拖框。再点一次可取消单项。拖动选中项可一起移动，也可以批量复制、删除。电脑上还可以在选择模式下按住 Shift 点选或框选，Ctrl / ⌘ + A 全选。</p>
 <p><b>橡皮擦</b>　按住滑动可连续擦掉碰到的整条线和对应批注，不会擦掉便签。一次撤销可恢复整笔擦除。</p>
 <p><b>画线</b>　画笔可自由绘制。连线工具画直线。开启绑定后，从便签拖到另一张便签即可连接。关闭绑定可固定笔迹。点击箭头按钮切换方向样式。</p>
 <p><b>修改连线</b>　用选择工具点中线条，拖动端点重新连接。在想写字的位置双击线条添加批注，拖动批注调整位置，点它可修改或清空。</p>
 <p><b>保存与分享</b>　仅保存于本机当前浏览器。点击左上角切换或新建白板。右上角可导出和导入 JSON 存档，换设备或清除浏览器数据前请备份。</p>`,null,'知道了')
}
const toolList=[['select','选择','V'],['multi','多选','M'],['hand','抓手','H'],['note','便签','N'],['pen','画笔','P'],['line','连线','L'],['text','文字','T'],['erase','橡皮擦','E']]
for(const [id,name,shortcut] of toolList){
 if(id==='note'||id==='erase')make('i','',$('tools'))
 const btn=button($('tools'),id,name,()=>{
  setTool(id,true)
  if(id==='note'||id==='text')toast('点击画布放置'+name)
  if(id==='multi')toast('点选多项或从空白处框选，拖动选中项一起移动')
  if(id==='erase')toast('按住滑动擦除线条，便签会保留')
 })
 btn.dataset.tool=id;btn.dataset.tip=name+'  '+shortcut;btn.removeAttribute('title');btn.innerHTML=icon(id,23)
}
for(const [id,fn] of Object.entries({undo:()=>step(),redo:()=>step(false),less:()=>zoom(view.z/1.2),more:()=>zoom(view.z*1.2),scale:()=>zoom(1),fit,help,close:()=>modal.close(),cancel:()=>modal.close(),export:exportMenu,boards:boardMenu})){
 const btn=$(id);btn.onclick=()=>{fn();if(['fit','scale','more','less'].includes(id))renderInk()}
 if(btn.title)btn.setAttribute('aria-label',btn.title)
 if(id==='boards'){btn.insertAdjacentHTML('beforeend',icon('down',16));continue}
 if(id==='export'){btn.innerHTML=icon('export',19)+'导出';continue}
 if(!btn.textContent)btn.innerHTML=icon(id,id==='help'?23:20)
}
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#pop,#export,#boards'))pop.hidden=true
})
window.onkeydown=e=>{
 if($('studio').open||e.target.closest('#shelf input,#shelf select,#shelf textarea'))return
 if(modal.open){
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter')$('form').requestSubmit()
  return
 }
 if(e.key==='Escape'&&!$('shelf').hidden){window.studioUI.closeShelf();return}
 if(e.key==='Escape'){pointers.clear();cancelDrag();setTool('select');return}
 if(drag)return
 const k=e.key.toLowerCase()
 if(e.ctrlKey||e.metaKey){
  if(k==='a'){e.preventDefault();selectAll();return}
  if(['z','y','d','s'].includes(k)){
   e.preventDefault()
   if(k==='s')exportBoard()
   else if(k==='d')copyNote()
   else step(k==='z'&&!e.shiftKey)
  }
  return
 }
 if(e.key===' '){e.preventDefault();space=true;canvas.classList.add('hand');return}
 if(['Delete','Backspace'].includes(e.key))removeSelected()
 if(k==='f'){fit();renderInk()}
 const choice=toolList.find(t=>t[2].toLowerCase()===k)
 if(choice)setTool(choice[0],true)
}
window.onkeyup=e=>{if(e.key===' '){space=false;if(tool!=='hand')canvas.classList.remove('hand')}}
window.onblur=()=>{space=false;if(drag){pointers.clear();cancelDrag()}}
window.onresize=()=>{if(!modal.open&&!drag){fit();renderInk()}}
setTool('select');fit();renderInk();save()
