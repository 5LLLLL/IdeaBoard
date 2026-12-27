// Deck and catalog logic. Only selected card excerpts go into a board archive.
const Deck = (() => {
 const types=['故事内容','人物设计','世界观设定','叙事设计','思想与表达','未分类']
 const sub=[['场景与意象','情节与事件','情绪与氛围','人物关系'],['角色设计','角色属性思考'],['独立设定','世界观构想'],['表现手法','交互设计','叙事结构'],['思考','语言','主题'],['未分类']]
 const colors=[1,2,3,4,0,5]
 const glyphs=['story','person','orbit','film','spark','note']
 const prompts=[
 [
 [0,'天台放映厅','夏天最后一场露天电影，银幕背面也坐着一个人。'],
 [1,'失物招领','毕业前一天，广播里念出了一个早已改掉的名字。'],
 [2,'雨停的瞬间','屋檐下挤满了人。雨停后，谁也没有先走。'],
 [3,'替你赴约','两个从未谋面的人，分别替自己的朋友来道歉。'],
 [1,'借来的暑假','旅行归来，行李箱里多出了一整本用自己的字迹写成的日记。'],
 [0,'河床上的白线','每年枯水期，河底都会露出一座旧操场。今天有人重新描了跑道。']
 ],[
 [0,'只拍背影的摄影师','她不愿让任何人为了镜头，特意露出一个笑容。'],
 [0,'补票员','他记得每一位乘客的目的地，却总是坐过自己的站。'],
 [1,'过分守信','一句早已被对方忘记的玩笑，成了这个人坚持至今的习惯。'],
 [0,'临时家长','一个刚刚成年的哥哥，第一次在家长会上听见了弟弟对自己的评价。'],
 [1,'不擅长告别','每次临走前，总要在对方家里落下一件小东西。'],
 [0,'替人写信的人','她擅长模仿任何人的口吻。今天有人请她写一封给她自己的信。']
 ],[
 [0,'记忆寄存处','只要不领取寄存的记忆，就可以重新经历一次初次见面。'],
 [1,'追着日落的城','城市沿着铁轨向西移动。只有检修工见过这里的夜晚。'],
 [0,'退潮的声音','海浪每天都会把一段没人听见的悄悄话送回岸上。'],
 [0,'门牌号','搬家时带走旧门牌，就能在新家打开一扇通往过去的门。'],
 [1,'借光','小镇的人把白昼装进瓶子。入冬后，每户只能分到十分钟的晴天。'],
 [0,'名字的重量','每次喊出一个人的名字，口袋里都会多一粒沙。']
 ],[
 [0,'反复出现的空座','拍三次同一个座位。只改变旁边的人替它留了什么。'],
 [1,'迟到的选项','玩家第一次只能沉默。很久以后，在另一个场景里，迟来的回答才出现。'],
 [2,'两份证词','让两个人描述同一件事。所有细节都吻合，只有他们说的季节不同。'],
 [0,'画外的夏天','窗外的风景始终不入镜。用声音和角色的反应让人感到季节变化。'],
 [1,'被划掉的台词','玩家可以擦掉一句已经说出的话，但对方的表情会保留下来。'],
 [2,'从归还开始','先让观众看到一样东西被归还，最后才揭晓当初是谁借给了谁。']
 ],[
 [2,'准时离开','答应过陪一个人走到最后，谁来决定哪里算最后？'],
 [2,'愿望的保质期','如果过去的梦想终于实现，今天的自己有义务高兴吗？'],
 [1,'明天见','「我知道你明天不来。可我今天只会说这三个字。」'],
 [0,'善意的代价','替别人保守秘密时，哪一刻起自己也成了说谎的人？'],
 [2,'被需要','当你教会对方独自生活，自己还愿意留下来吗？'],
 [1,'错过末班车','「走慢一点吧，反正我们已经赶不上了。」']
 ]]
 const samples=prompts.flatMap((group,k)=>group.map(([j,title,text],i)=>({
  id:'demo-'+k+'-'+i,k,sub:sub[k][j],title,text,raw:text,demo:true
 })))
 function excerpt(raw){
  const lines=raw.replace(/^---\s*\n[\s\S]*?\n---(?:\n|$)/,'').replace(/<!--[\s\S]*?-->/g,'').split('\n')
  const clean=s=>s.replace(/^\s*>\s?/,'').replace(/[*_`]/g,'').replace(/\[\[([^\]]+)\]\]/g,'$1').trim()
  const main=lines.find(s=>/^\s*\*\*.+\*\*\s*$/.test(s))
  return (main?clean(main):lines.filter(s=>!/^\s*(?:#|\d{4}[.\/-]\d{1,2}[.\/-]\d{1,2}|\||---|~~~|```)/.test(s)).map(clean).filter(Boolean).join('\n')).slice(0,6000)
 }
 function parse(path,raw){
  const parts=path.split('/'),name=parts.pop().replace(/\.md$/i,'')
  if(!/\.md$/i.test(path)||parts.some(p=>/^\.|^(?:模板|templates?)$/i.test(p))||/^(?:00[- ]?)?首页$|模板$/.test(name)||types.includes(name)||!raw.trim())return null
  raw=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  const categories=parts.map(p=>p.replace(/^\d+[ ._-]*/,''))
  let k=types.findIndex(t=>categories.includes(t))
  if(k<0)k=sub.findIndex(group=>group.some(s=>categories.includes(s)||raw.includes('#'+s)))
  if(k<0)k=5
  const title=(raw.match(/^#[ \t]+(.+)$/m)?.[1]||name.replace(/^灵感卡片[-_ ]/, '')).trim().slice(0,150)
  const folder=sub[k].find(s=>categories.includes(s)||raw.includes('#'+s))||''
  const root=categories.indexOf(types[k])
  return {id:uid(),k,sub:folder,title,text:excerpt(raw),raw,path:parts.slice(root<0?1:root).concat(name+'.md').join('/')}
 }
 function take(pool,n,random=Math.random){
  const copy=pool.slice(),out=[]
  while(copy.length&&out.length<n)out.push(copy.splice(Math.floor(random()*copy.length),1)[0])
  return out
 }
 // A random prompt can use a small or uneven personal collection.
 function prompt(cards){
  const picks=[]
  for(const [k,n] of [[1,2],[2,1],[3,1],[4,1]])picks.push(...take(cards.filter(c=>c.k===k),n))
  return picks.concat(take(cards.filter(c=>!picks.includes(c)),5-picks.length))
 }
 function catalog(action){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('linggan-catalog',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('cards',{keyPath:'id'})
   req.onerror=()=>reject(req.error)
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('cards',action?'readwrite':'readonly'),s=tx.objectStore('cards')
    let read
    if(action)action(s)
    else read=s.getAll()
    tx.oncomplete=()=>{db.close();resolve(read?.result)}
    tx.onabort=()=>{db.close();reject(tx.error)}
   }
  })
 }
function pathKey(path){
 return path.replaceAll('\\','/').split('/').filter(Boolean).map(p=>p.replace(/^\d+[ ._-]*/,'')).join('/')
}
// Match moves first by unchanged contents, then by logical path, finally by unique title.
// Never remove unmatched notes when importing a partial selection.
function merge(mine,incoming){
 const next=mine.slice(),used=new Set(),changed=[]
 const indexes=[new Map(),new Map(),new Map()]
 const keys=c=>[c.raw,pathKey(c.path),c.title]
 const titles=new Set(),duplicate=new Set()
 for(const c of incoming){if(titles.has(c.title))duplicate.add(c.title);titles.add(c.title)}
 for(const [i,c] of mine.entries())keys(c).forEach((k,j)=>{
  const ix=indexes[j];ix.set(k,ix.has(k)?-1:i)
 })
 for(const c of incoming){
  let i=keys(c).map((k,j)=>j===2&&duplicate.has(k)?-1:indexes[j].get(k)).find(i=>i>=0&&!used.has(i))
  if(i===undefined)i=next.length
  used.add(i)
  if(next[i]&&c.k===5&&next[i].k!==5){c.k=next[i].k;c.sub=next[i].sub}
  const id=next[i]?.id||c.id
  next[i]={...c,id};changed.push(next[i])
 }
 return {next,changed}
}
function restore(data,mine,library){
  if(data.format!=='linggan-backup'||data.version!==1||!Array.isArray(data.cards)||!Array.isArray(data.boards)||!data.boards.length)throw Error()
  const ids=new Map(),extra=[]
  for(const c of data.cards){
   if(!c||!Number.isInteger(c.k)||c.k<0||c.k>5||
    !['raw','id','title','sub','path'].every(k=>typeof c[k]==='string')||c.title.length>150||c.sub.length>80||c.id.length>100)throw Error()
   const existing=mine.find(m=>m.raw===c.raw&&m.title===c.title)
   const id=existing?.id||uid()
   ids.set(c.id,id)
   if(!existing)extra.push({id,k:c.k,sub:c.sub,title:c.title,raw:c.raw,text:excerpt(c.raw),path:c.path})
  }
  const copies=data.boards.map(src=>{
   const copy=readBoard(archive(src))
   for(const n of copy.notes)if(n.source&&ids.has(n.source.id))n.source.id=ids.get(n.source.id)
   if(library.some(x=>x.name===copy.name))copy.name=copy.name.slice(0,74)+'（备份）'
   return copy
  })
  return {extra,copies,active:data.boards.findIndex(x=>x.id===data.current)}
}
 return {types,sub,colors,glyphs,samples,parse,take,prompt,catalog,excerpt,merge,restore}
})()
