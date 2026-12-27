// Isolated UI for the game. No network, fixed host or local directory required.
;(()=>{
const {types,sub,colors,glyphs,samples,take,prompt,catalog,parse,excerpt}=Deck
const dialog=$('studio'),shelf=$('shelf'),bar=$('round'),pin=$('pinned')
const modes={
 free:['自由组合','自己搭配题目，随时换卡。','cards'],
 prompt:['命题创作','给自己出一道限时创作题。','spark'],
 chain:['灵感接龙','从一张开始，写到转折时再抽一张。','chain'],
 remix:['旧故事改造','复制当前白板，加入一个新变量。','shuffle']
}
const poolLabels={mine:'个人仓库',sample:'示例牌组',both:'混合抽取'}
let mine=[],pool='sample',mode='free',counts=[1,1,0,1,0,0],filter='',minutes=0,swaps=-1,goal=0
let search='',kind=-1,origin='mine',lastClock='',ready=false,notice='',dirty=false
const cards=key=>key==='sample'?samples:key==='mine'?mine:mine.concat(samples)
const all=()=>cards('both')
const myHand=()=>b.game?b.notes.filter(n=>n.source&&n.roundId===b.game.id):[]
const tagged=(n,g=b.game)=>g&&n.roundId===g.id
const act=(par,label,fn,id='',cls='')=>button(par,id,label,fn,cls,true)
const div=(par,cls='',txt)=>make('div',cls,par,txt)
const tip=(par,txt)=>div(par,'hint',txt)
const shut=()=>dialog.close()
function open(cls=''){
 pop.hidden=true;dialog.className=cls;dialog.replaceChildren()
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 return dialog
}
function heading(par,text,close=shut){
 const row=div(par,'row')
 make('h2','',row,text);button(row,'close','关闭',close)
 return row
}
function pick(par,items,value,fn,label){
 const el=make('select','',par)
 el.setAttribute('aria-label',label)
 for(const [id,text] of items){
  const opt=make('option','',el,text);opt.value=id
 }
 el.value=value;el.onchange=()=>fn(el.value);return el
}
function textField(par,label,value='',multi=false){
 const inp=make(multi?'textarea':'input','',par)
 inp.setAttribute('aria-label',label);inp.placeholder=label;inp.value=value;return inp
}
function smallMark(par,k,label){
 const item=div(par,'mark')
 item.style.setProperty('--tint',paper[colors[k]])
 item.innerHTML=icon(glyphs[k],16);make('span','',item,label||types[k]);return item
}
function download(file,data,type){
 const a=make('a','',document.body)
 a.href=URL.createObjectURL(new Blob([data],{type}));a.download=file
 a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function closeShelf(){shelf.hidden=true}
function notify(msg){
 notice=msg
 if(!shelf.hidden)showShelf()
 else if(dialog.open)tip(dialog,msg)
 else toast(msg)
}
async function persist(list,replace=false){
 await catalog(store=>{
  if(replace)store.clear()
  for(const card of list)store.put(card)
 })
}
async function ingest(files){
 const input=[],folderImport=files.some(f=>f.webkitRelativePath)
 let skipped=0
 try{
  for(const f of files){
   const name=f.webkitRelativePath||f.name
   if(!/\.md$/i.test(name))continue
   if(f.size>1024*1024){skipped++;continue}
   const c=parse(name,await f.text())
   if(!c)continue
   if(!folderImport&&c.k===5){
    const prev=mine.find(m=>m.raw===c.raw||m.title===c.title)
    if(prev)Object.assign(c,{k:prev.k,sub:prev.sub,path:prev.path})
   }
   input.push(c)
  }
  if(!input.length)return notify('没有可导入的 Markdown 卡片。首页、模板和分类索引会跳过。')
  const {next,changed}=Deck.merge(mine,input),added=next.length-mine.length
  await persist(changed);mine=next;pool=origin='mine';kind=-1;search='';dirty=false
  notify('已读取 '+input.length+' 张，新增 '+added+' 张。'+(skipped?'跳过 '+skipped+' 个超过 1 MB 的文件。':''))
 }catch{notify('导入失败，请检查文件读取权限及浏览器存储空间。')}
}
for(const id of ['folder','markdown'])$(id).onchange=e=>{
 const files=Array.from(e.target.files);e.target.value='';if(files.length)ingest(files)
}
function showShelf(){
 shut();pop.hidden=true
 if(shelf.hidden)setTool('select')
 shelf.hidden=false;shelf.replaceChildren()
 heading(shelf,'灵感仓库',closeShelf)
 const buttons=div(shelf,'imports')
 act(buttons,'导入文件夹',()=>$('folder').click(),'upload','soft')
 act(buttons,'选取 MD',()=>$('markdown').click(),'more')
 tip(shelf,notice||'选择仓库根目录。搬家或修改后重新导入即可，原文件不会被修改。')
 const controls=div(shelf,'filters')
 pick(controls,[['mine','个人 · '+mine.length],['sample','示例 · '+samples.length],['both','全部']],origin,v=>{origin=v;showShelf()},'卡片来源')
 pick(controls,[[-1,'全部分类'],...types.map((s,i)=>[i,s])],kind,v=>{kind=+v;showShelf()},'浏览分类')
 const q=textField(shelf,'搜索卡名、正文或标签',search);q.type='search'
 const list=div(shelf,'entries')
 function results(){
  list.replaceChildren()
  const found=cards(origin).filter(c=>(kind<0||kind===c.k)&&(c.title+c.sub+c.raw).toLowerCase().includes(search.trim().toLowerCase()))
  if(!found.length){
   const empty=div(list,'empty')
   empty.innerHTML=icon('shelf',36)
   make('h3','',empty,!mine.length&&origin==='mine'?'从你的第一张卡开始':'没有匹配的卡片')
   tip(empty,!mine.length&&origin==='mine'?'导入 Obsidian 仓库，或在白板选中便签，点「收录」。':'换个关键词或分类试试。')
   if(!mine.length&&origin==='mine')act(empty,'浏览示例牌组',()=>{origin='sample';search='';kind=-1;showShelf()},'cards','soft')
  }
  let cursor=0
  function more(){
   for(const c of found.slice(cursor,cursor+50)){
    const item=div(list,'entry');item.draggable=true
    item.ondragstart=e=>{e.dataTransfer.setData('application/x-inspiration',c.id);e.dataTransfer.effectAllowed='copy'}
    const head=div(item,'row')
    smallMark(head,c.k,c.sub||types[c.k])
    if(c.demo)make('span','micro',head,'示例')
    button(head,'more','放到白板',()=>addFromShelf(c))
    const body=make('button','preview',item);body.type='button'
    make('b','',body,c.title);make('span','',body,c.text.slice(0,140)||'查看原文')
    body.onclick=()=>detail(c)
   }
   cursor+=50
   if(cursor<found.length){const next=act(list,'显示更多',()=>{next.remove();more()})}
  }
  more()
 }
 q.oninput=()=>{search=q.value;results()};results()
 const foot=div(shelf,'row shelf-foot')
 act(foot,'创作游戏',()=>setup(),'cards','soft')
 act(foot,'备份与迁移',backupDialog,'export')
}
canvas.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('application/x-inspiration'))e.preventDefault()})
canvas.addEventListener('drop',e=>{
 const c=all().find(c=>c.id===e.dataTransfer.getData('application/x-inspiration'))
 if(c){e.preventDefault();addFromShelf(c,pt(e.clientX,e.clientY))}
})
function detail(c,n){
 const root=open('details')
 heading(root,c.title||'无标题卡片')
 smallMark(root,c.k,(c.demo?'示例 · ':'')+types[c.k]+(c.sub?' / '+c.sub:''))
 make('pre','',root,c.raw||c.text)
 if(n&&!c.raw)tip(root,'这是随白板保存的摘录。导入原仓库后即可查看完整内容。')
 const foot=make('footer','',root)
 if(!c.demo&&mine.includes(c)){
  act(foot,'管理',()=>manage(c))
  act(foot,'导出 MD',()=>downloadMD(c),'export')
 }
 if(!n)act(foot,'放到白板',()=>{shut();addFromShelf(c)},'more','primary')
 else act(foot,'返回白板',shut,'','primary')
}
function categories(par,k,folder,onChange){
 const row=div(par,'filters')
 pick(row,types.map((t,i)=>[i,t]),k,v=>{k=+v;folder=sub[k][0];draw();onChange(k,folder)},'收录分类')
 function draw(){
  row.querySelectorAll('select')[1]?.remove()
  pick(row,[['','分类根目录'],...sub[k].map(t=>[t,t])],folder,v=>{folder=v;onChange(k,folder)},'子分类')
 }
 draw()
}
function manage(c){
 const root=open('details');heading(root,'管理卡片')
 make('h3','',root,c.title)
 let k=c.k,folder=c.sub
 categories(root,k,folder,(a,f)=>{k=a;folder=f})
 tip(root,'只调整本浏览器的题库，磁盘文件和已经抽到的便签会保留。')
 const foot=make('footer','',root)
 act(foot,'移出题库',()=>{
  if(confirm('从浏览器题库移除「'+c.title+'」？'))update(true)
 },'del','danger')
 async function update(remove){
  const next=mine.filter(x=>x!==c)
  if(!remove)next.push({...c,k,sub:folder})
  try{await persist(next,true);mine=next;notice='';showShelf()}catch{toast('保存失败')}
 }
 act(foot,'保存分类',()=>update(false),'tick','primary')
}
const mdName=c=>'灵感卡片-'+c.title.replace(/[<>:"/\\|?*]/g,'_').slice(0,90)+'.md'
function downloadMD(c){
 download(mdName(c),c.raw,'text/markdown;charset=utf-8')
}
function collect(){
 const notes=b.notes.filter(n=>selected.has(n)),ids=new Set(notes.map(n=>n.id))
 const lines=b.lines.filter(l=>selected.has(l)||ids.has(l.from)&&ids.has(l.to))
 const name=id=>b.notes.find(n=>n.id===id)?.title||notes.find(n=>n.id===id)?.text.slice(0,20)||'未命名'
 const links=lines.map(l=>[l.from||l.to?name(l.from)+(l.arrow?' → ':' — ')+name(l.to):'',...l.labels.map(x=>x.text)].filter(Boolean).join(' · ')).filter(Boolean)
 const single=notes.length===1
 const body=notes.map(n=>[!single&&n.title?'## '+n.title:'',n.text].filter(Boolean).join('\n\n')).join('\n\n')
 const root=open('details');heading(root,'收录灵感')
 const t=textField(root,'卡片标题',single?notes[0].title:'');t.maxLength=150
 const text=textField(root,'想留下的内容',[body,links.length?'## 关联\n\n'+links.map(s=>'- '+s).join('\n'):''].filter(Boolean).join('\n\n'),true)
 let k=notes[0]?.source?.k??0,folder=notes[0]?.source?.sub||sub[k][0]
 categories(root,k,folder,(a,f)=>{k=a;folder=f})
 const msg=tip(root,'保存到当前浏览器的个人题库。导出时可选择仓库目录，部分浏览器会直接下载 MD。')
 const foot=make('footer','',root)
 async function storeCard(saveFile){
  const title=t.value.trim()
  if(!title){msg.textContent='请先给卡片起个名字。';t.focus();return}
  const date=new Date(),stamp=[date.getFullYear(),date.getMonth()+1,date.getDate()].map(v=>String(v).padStart(2,'0')).join('.')
  const raw='# '+title+'\n\n'+stamp+' · #灵感'+(folder?' #'+folder:'')+'\n\n'+text.value.trim()+'\n'
  const c={id:uid(),k,sub:folder,title,text:excerpt(raw),raw,path:[types[k],folder,'灵感卡片-'+title+'.md'].filter(Boolean).join('/')}
  let handle=null
  if(saveFile&&window.showSaveFilePicker){
   try{
    handle=await window.showSaveFilePicker({suggestedName:mdName(c),types:[{description:'Markdown',accept:{'text/markdown':['.md']}}]})
   }catch(err){if(err.name==='AbortError')return}
  }
  if(saveFile){
   if(handle){
    try{
     const stream=await handle.createWritable()
     await stream.write(c.raw);await stream.close()
    }catch{downloadMD(c)}
   }else downloadMD(c)
  }
  if(mine.some(x=>x.raw===raw)){shut();toast('个人题库已有这张卡');return}
  try{await persist([c])}catch{msg.textContent=saveFile?'已导出 MD，浏览器保存失败。':'浏览器保存失败，请下载 MD 留存。';return}
  mine.push(c);pool=origin='mine';search='';kind=-1;dirty=false;notice=''
  shut();if(!shelf.hidden)showShelf()
  toast('已收录到个人题库 · '+types[k]+(folder?' / '+folder:''))
 }
 act(foot,'只收录',()=>storeCard(false))
 act(foot,'收录并导出 MD',()=>storeCard(true),'export','primary')
}

const artwork=`<svg viewBox="0 0 218 124" aria-hidden="true" class="deal-art">
<g stroke="#302556" stroke-width="2" stroke-linejoin="round">
<g transform="translate(49 34) rotate(-19 33 43)"><rect width="66" height="91" rx="8" fill="#ffc7ae"/><path d="M12 75 29 46l8 12 8-30 12 47z" fill="#ff896a"/><circle cx="20" cy="24" r="9" fill="#fff7dd"/></g>
<g transform="translate(111 22) rotate(17 33 43)"><rect width="66" height="91" rx="8" fill="#ffdf78"/><path d="M36 26a18 18 0 1 0 14 24q-25 6-14-24" fill="#fff7e2"/></g>
<g transform="translate(80 12) rotate(-5 33 43)"><rect width="66" height="91" rx="8" fill="#7255ef"/><rect x="6" y="6" width="54" height="79" rx="4" stroke="#b9aaff" stroke-width="1" fill="none"/><path d="M33 18Q35 41 54 45 35 49 33 73 30 50 12 45 30 42 33 18Z" fill="#fff8e0"/><path d="m44 28 5-7m-28 40-5 7" stroke="#fff8e0"/></g>
<path d="M28 9q0 13 12 14-12 0-12 14-2-14-13-14 11-1 13-14ZM194 60q0 10 10 11-10 1-10 11-1-10-10-11 9-1 10-11Z" fill="#ffce59"/>
<path d="m182 14-6 9m10 8 11-3M13 66l8 4" stroke-linecap="round"/></g></svg>`
function setup(next=mode,force=false){
 closeShelf();mode=next
 if(b.game&&!force)return playMenu()
 if(!mine.length)pool='sample'
 const root=open('setup')
 const hero=div(root,'hero')
 hero.innerHTML='<h2>创作游戏</h2><p>抽几张卡，写一个故事。</p>'+artwork
 button(hero,'close','关闭',shut)
 const content=div(root,'setup-body'),left=div(content,'modes')
 for(const [key,[title,desc,glyph]] of Object.entries(modes)){
  const btn=make('button',key===mode?'selected-mode':'',left)
  btn.type='button';btn.setAttribute('aria-pressed',key===mode);btn.setAttribute('aria-label',title)
  btn.innerHTML=icon(glyph,22)
  const copy=div(btn);make('b','',copy,title);make('span','',copy,desc)
  btn.onclick=()=>setup(key,true)
 }
 const right=div(content,'options'),row=div(right,'row')
 make('b','',row,'题库')
 const picker=pick(row,Object.entries(poolLabels).map(([k,label])=>[k,label+' · '+cards(k).length]),pool,v=>{pool=v;dirty=false;filter='';setup(mode,true)},'选择题库')
 picker.options[0].disabled=!mine.length
 const available=cards(pool)
 if(mode!=='free')tip(right,mode==='prompt'?'用上几张、写多久、能换几次，由你决定。':modes[mode][1])
 const limit=[0,1,2,3,4,5].map(k=>available.filter(c=>c.k===k).length)
 if(!dirty){
  counts=limit.map((v,k)=>v&&[0,1,3].includes(k)?1:0)
  if(!counts.some(Boolean))counts[limit.findIndex(Boolean)]=1
 }
 const bottom=div(root,'setup-foot')
 act(bottom,'灵感仓库',showShelf,'shelf','soft')
 const summary=div(bottom,'summary')
 const start=act(bottom,'开始抽卡',startGame,'cards','primary')
 const total=()=>counts.reduce((s,x)=>s+x,0)
 function update(){
  const n=mode==='free'?total():mode==='prompt'?Math.min(5,available.length):1
  summary.textContent='新白板 · '+n+' 张'
  start.disabled=!n||n>30
  if(n>30)summary.textContent='单次最多 30 张'
 }
 if(mode==='free'){
  const list=div(right,'quantities')
  limit.forEach((v,k)=>{
   if(!v&&k===5)return
   const row=div(list,'row')
   smallMark(row,k);make('span','micro',row,v+' 张')
   const minus=button(row,'less','减少'+types[k],()=>adjust(-1))
   const num=make('b','num',row)
   const plus=button(row,'more','增加'+types[k],()=>adjust(1))
   function adjust(d){
    if(d)dirty=true
    counts[k]=clamp(counts[k]+d,0,Math.min(30,v))
    num.textContent=counts[k];minus.disabled=!counts[k];plus.disabled=counts[k]>=v||counts[k]>=30;update()
   }
   adjust(0)
  })
 }else if(mode==='prompt'){
  const stack=div(right,'rules')
  tip(stack,'优先抽两张人物，世界观、叙事和思想各一张。缺少的类别由其他卡补足。')
  for(const [name,values,value,fn] of [
   ['至少用上',Array.from({length:Math.min(5,available.length)},(_,i)=>[i+1,i+1+' 张']),Math.min(goal||5,available.length),v=>goal=+v],
   ['创作时限',[[0,'不限'],[5,'5 分钟'],[10,'10 分钟'],[15,'15 分钟'],[30,'30 分钟'],[60,'60 分钟']],minutes,v=>minutes=+v],
   ['换卡次数',[[-1,'不限'],[0,'不换卡'],[1,'1 次'],[2,'2 次'],[3,'3 次'],[5,'5 次']],swaps,v=>swaps=+v]
  ]){
   const r=div(stack,'row',name)
   pick(r,values,value,fn,name)
  }
 }else{
  const list=[['','全部分类'],...types.flatMap((t,k)=>limit[k]?[[String(k),t],...sub[k].filter(s=>available.some(c=>c.k===k&&c.sub===s)).map(s=>[s,'　'+s])]:[])]
  if(!list.some(([v])=>v===filter))filter=''
  const r=div(right,'row category-row',mode==='chain'?'接龙范围':'变量范围')
  pick(r,list,filter,v=>filter=v,'抽卡范围')
  if(mode==='remix'){
   const base=div(right,'base-board')
   make('b','',base,'原故事 · '+b.name)
   tip(base,'使用当前白板的副本。也可以先从左上角切换白板，或导入 JSON 存档。')
   act(base,'导入白板存档',()=>{shut();openFile()},'upload','soft')
  }else tip(right,'每次只发一张，不重复。你来决定故事在哪一刻转弯。')
 }
 update()
}
function eligible(g){
 return cards(g.pool).filter(c=>g.allowed.includes(c.k)&&(!g.filter||String(c.k)===g.filter||c.sub===g.filter))
}
function startGame(){
 const free=mode==='free',test=mode==='prompt'
 const g={id:uid(),mode,pool,allowed:types.map((_,k)=>k).filter(k=>!free||counts[k]),filter:free||test?'':filter,
  remaining:test?swaps:-1,target:test?Math.min(goal||5,cards(pool).length):0,deadline:test&&minutes?Date.now()+minutes*60000:0}
 const deck=eligible(g)
 if(mode==='remix'){
  const used=new Set(b.notes.filter(n=>n.source).map(n=>original(n)?.id||n.source.id))
  const fresh=deck.filter(c=>!used.has(c.id))
  if(fresh.length)deck.splice(0,deck.length,...fresh)
 }
 const draw=free?counts.flatMap((n,k)=>take(deck.filter(c=>c.k===k),n)):test?prompt(deck):take(deck,1)
 if(!draw.length)return
 const next=mode==='remix'?readBoard(archive(b)):blank('')
 next.name=mode==='remix'?b.name.slice(0,72)+' · 改造':modes[mode][0]+' · '+String(library.length).padStart(2,'0')
 if(mode==='remix')for(const n of next.notes){n.locked=n.used=false;n.roundId=''}
 next.game=g
 shut();closeShelf();library.push(next);switchBoard(next)
 insert(draw,null,true,true)
}
function assign(n,c,round){
 Object.assign(n,{source:{id:c.id,k:c.k,sub:c.sub,demo:!!c.demo},title:c.title,text:c.text,
   c:colors[c.k],roundId:round?b.game.id:'',used:false,locked:false})
 return n
}
function insert(draw,point,round,initial=false){
 const before=snapshot(),cols=Math.min(draw.length,innerWidth<620?2:draw.length<=4?2:Math.ceil(Math.sqrt(draw.length*1.45)))
 const start=b.notes.length?Math.max(...b.notes.map(n=>n.x+n.w))+64:0
 const y=b.notes.length?Math.min(...b.notes.map(n=>n.y)):0
 let append={x:start,y}
 if(draw.length===1&&!point&&b.notes.length&&round&&!initial){
  const group=myHand()
  if(group.length>=2){
   const left=Math.min(...group.map(n=>n.x)),top=Math.min(...group.map(n=>n.y))
   const width=innerWidth<620?2:3
   for(let cell=0;cell<1000;cell++){
    const x=left+cell%width*284,y=top+Math.floor(cell/width)*242
    if(!b.notes.some(n=>n.x<x+265&&n.x+n.w>x-19&&n.y<y+219&&n.y+n.h>y-19)){
     append={x,y};break
    }
   }
  }
 }
 const items=draw.map((c,i)=>assign({id:uid(),x:point?point.x-121:append.x+i%cols*284,y:point?point.y-99:append.y+Math.floor(i/cols)*242,r:0,art:''},c,round))
 b.notes.push(...items);setTool('select')
 if(!point){fit();renderInk()}
 if(initial)save();else commit(before)
 for(const el of Array.from($('notes').children).slice(-items.length))el.classList.add('dealt')
}
function addFromShelf(c,p){
 if(innerWidth<=880)closeShelf()
 insert([c],p,false)
 if(!p)toast('已放到白板 · '+c.title)
}
function original(n){
 const match=all().find(c=>c.id===n.source.id)
 if(match||n.source.demo)return match
 const matches=mine.filter(c=>c.title===n.title&&c.text===n.text)
 return matches.length===1?matches[0]:null
}
function remaining(){
 const ids=new Set(b.notes.filter(n=>n.source&&(tagged(n)||b.game.mode==='remix')).map(n=>original(n)?.id||n.source.id))
 return eligible(b.game).filter(c=>!ids.has(c.id))
}
function drawOne(){
 const [c]=take(remaining(),1)
 if(c)insert([c],null,true)
 else toast('这个范围的卡都抽完了，可以导入更多卡，或继续自由写作。')
}
function replace(list){
 const g=b.game
 let stock=remaining(),count=0
 const old=snapshot()
 for(const n of list){
  if(n.locked||n.used||g.remaining===0||!tagged(n))continue
  const [c]=take(stock.filter(c=>g.mode!=='free'||c.k===n.source.k),1)
  if(!c)continue
  stock=stock.filter(x=>x!==c)
  assign(n,c,true);count++;if(g.remaining>0)g.remaining--
 }
 if(count){render();commit(old);toast('已换 '+count+' 张，位置和连线已保留')}
 else toast('没有可换的卡，已锁定或用上的卡会保留。')
}
function leave(){
 shut()
 change(()=>{for(const n of myHand()){n.roundId='';n.locked=n.used=false}delete b.game})
 toast('已转为普通白板，卡片和连线都在。')
}
function playMenu(){
 const g=b.game
 if(!g)return setup()
 const root=open('details')
 heading(root,modes[g.mode][0])
 const hand=myHand()
 tip(root,poolLabels[g.pool]+' · 已抽 '+hand.length+' 张'+(g.remaining>=0?' · 剩余 '+g.remaining+' 次换卡':''))
 tip(root,'选中卡片可标为「用上了」或锁定。编辑卡片会自动锁定，换卡时保留位置和连线。')
 const group=div(root,'play-options')
 act(group,'再抽一张',()=>{shut();drawOne()},'cards','soft')
 const swap=act(group,'换掉未锁定的卡',()=>{shut();replace(hand)},'shuffle')
 swap.disabled=g.remaining===0||!hand.some(n=>!n.locked&&!n.used)
 act(group,'打开灵感仓库',showShelf,'shelf')
 act(group,'另开一局',()=>{shut();setup(mode,true)},'more')
 const foot=make('footer','',root)
 act(foot,'结束游戏，保留白板',leave,'tick','primary')
}
function clock(){
 const g=b.game,el=$('clock')
 if(!g?.deadline||!el)return
 const left=Math.max(0,Math.ceil((g.deadline-Date.now())/1000))
 el.textContent=left?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'时间到'
 if(!left&&lastClock!==g.id){lastClock=g.id;toast('时间到。可以继续写，或结束游戏保留白板。')}
}
function refresh(){
 const g=b.game
 bar.hidden=!g;bar.replaceChildren()
 if(g){
  const hand=myHand(),used=hand.filter(n=>n.used).length
  act(bar,modes[g.mode][0],playMenu,modes[g.mode][2],'game-name')
  const progress=div(bar,'progress',g.target?(used>=g.target?'已达成 ':'已用 ')+used+'/'+g.target:hand.length+' 张')
  if(g.target&&used>=g.target)progress.classList.add('met')
  if(g.deadline){div(bar,'clock').id='clock';clock()}
  make('i','',bar)
  act(bar,g.mode==='chain'?'下一张':'再抽',drawOne,'cards','soft')
  if(g.mode!=='chain')act(bar,'换一批'+(g.remaining>=0?' '+g.remaining:''),()=>replace(hand),'shuffle','swap-all').disabled=g.remaining===0
  act(bar,'结束',leave,'','finish')
 }
 const n=b.notes.find(n=>n.id===b.pin)
 pin.hidden=!n;pin.replaceChildren()
 if(n){
  const row=div(pin,'row')
  row.innerHTML=icon('pin',16);make('b','',row,n.title||'主题便签')
  button(row,'close','取消固定',()=>change(()=>delete b.pin))
  if(n.text)make('p','',pin,n.text)
 }
 $('game').innerHTML=icon('cards',22)+'<span>'+(g?'本局':'创作游戏')+'</span>'
}
function decorate(el,n){
 el.classList.add('from-deck')
 const top=div(el,'card-caption')
 const s=n.source
 top.innerHTML=icon(glyphs[s.k],17)
 make('span','',top,s.sub||types[s.k])
 if(s.demo)make('span','demo-label',top,'示例')
 if(tagged(n)&&n.used)make('b','',top,'已用')
 if(tagged(n)&&n.locked)top.insertAdjacentHTML('beforeend',icon('lock',15))
}
function actions(){
 if(!selected.size)return
 if(sel&&sel.source){
  const n=sel
  if(tagged(n)){
   act(ctx,n.used?'已用上':'用上了',()=>change(()=>n.used=!n.used),'tick',n.used?'active':'')
   button(ctx,'lock',n.locked?'解锁':'锁定',()=>change(()=>n.locked=!n.locked),n.locked?'active':'')
   act(ctx,'换卡',()=>replace([n]),'shuffle').disabled=n.locked||n.used||b.game.remaining===0
  }
  act(ctx,'原文',()=>detail(original(n)||{...n.source,title:n.title,text:n.text},n),'story')
 }
 if(sel&&!sel.pts)button(ctx,'pin',b.pin===sel.id?'取消固定':'固定在视口',()=>change(()=>{if(b.pin===sel.id)delete b.pin;else b.pin=sel.id}),b.pin===sel.id?'active':'')
 act(ctx,'收录',collect,'shelf')
}

function backupDialog(){
 pop.hidden=true
 const root=open('details')
 heading(root,'备份与迁移')
 make('h3','',root,library.length+' 块白板 · '+mine.length+' 张个人卡片')
 tip(root,'完整备份包含个人卡片原文、所有白板与游戏进度，文件为明文，请自己保管。分享单块白板请用「导出白板存档」。')
 tip(root,'导入备份会追加独立白板，保留本机题库。仓库搬家只需重新选择文件夹。')
 const foot=make('footer','',root)
 act(foot,'导入备份',()=>$('restore').click(),'upload')
 act(foot,'下载完整备份',()=>{
  download('灵感白板-完整备份-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({format:'linggan-backup',version:1,cards:mine,boards:library,current:b.id}),'application/json')
  shut()
 },'export','primary').disabled=!ready
}
$('restore').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  const data=JSON.parse(await file.text())
  const {extra,copies,active}=Deck.restore(data,mine,library)
  if(!confirm('追加 '+copies.length+' 块白板和 '+extra.length+' 张个人卡片？已有白板不会被覆盖。'))return
  const dest=copies[active]||copies[0]
  await persist(extra);mine.push(...extra);library.push(...copies)
  if(mine.length)pool='mine'
  dirty=false;notice='';shut();closeShelf();switchBoard(dest)
  if($('saved').textContent!=='未保存')toast('备份已导入')
 }catch{tip(dialog,'无法读取完整备份，请核对文件和浏览器存储空间。')}
}
function backupMenu(par){
 act(par,'备份与迁移',backupDialog,'shelf')
}
window.studioUI={refresh,decorate,actions,closeShelf,collect,backupMenu}
$('game').onclick=()=>b.game?playMenu():setup()
$('game').title='创作游戏'
const shelfBtn=button(document.querySelector('header'),'shelf','灵感仓库',()=>shelf.hidden?showShelf():closeShelf(),'panel',true)
shelfBtn.id='shelfBtn';$('game').before(shelfBtn)
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shut()
})
setInterval(clock,1000)
render();refresh();fit()
catalog().then(list=>{
 mine=list;ready=true
 if(mine.length&&!dialog.open)pool='mine'
 if(!shelf.hidden)showShelf()
}).catch(()=>{notice='题库持久存储不可用，请改用普通浏览器窗口。'})
})()

