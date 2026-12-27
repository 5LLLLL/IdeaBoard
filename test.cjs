// Run with node test.cjs. Optionally pass the path of a Markdown vault for a read-only scan.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=file=>fs.readFileSync(path.join(__dirname,'dist',file),'utf8')
const script=['art.js','board.js','deck.js'].map(src).join('\n;\n')
const {Deck,readBoard,archive,example}=vm.runInNewContext(script+'\n;({Deck,readBoard,archive,example})')
for(const file of ['app.js','studio.js'])new vm.Script(src(file))
const cards=Deck.samples
assert.equal(cards.length,30)
for(let i=0;i<100;i++){
 const set=Deck.prompt(cards)
 assert.equal(new Set(set.map(c=>c.id)).size,5)
 assert.equal(set.filter(c=>c.k===1).length,2)
 assert.equal(Deck.prompt(cards.slice(0,1)).length,1)
 assert.equal(Deck.take([],1).length,0)
}
for(const name of ['旧库/00-首页.md','旧库/模板/主题便签.md','新库/02 人物设计/人物设计.md','库/.obsidian/demo.md','其他.txt'])
 assert.equal(Deck.parse(name,'# 说明'),null)
const raw='# 空座\n\n2026.12.27 · #表现手法\n\n**让同一个座位出现三次。**\n\n## 细节\n\n一把伞。'
const c=Deck.parse('旧库/04 叙事设计/表现手法/空座.md',raw)
assert.equal(c.k,3)
assert.equal(c.text,'让同一个座位出现三次。')
assert(!c.path.includes('旧库'))
let mine=[c]
for(const [name,body] of [['新库/04 叙事设计/表现手法/空座.md',raw],['整理后的目录/其他/空座新名.md',raw],['第三次搬家/笔记/不同文件名.md',raw+'\n第二把伞。']]){
 mine=Deck.merge(mine,[Deck.parse(name,body)]).next
 assert.equal(mine.length,1);assert.equal(mine[0].id,c.id);assert.equal(mine[0].k,3)
}
const twin=Deck.merge([],['a','b'].map(s=>Deck.parse('库/'+s+'/空座.md','# 空座\n'+s))).next
assert.equal(Deck.merge(twin,twin).next.length,2)
const old=example()
const board=readBoard(archive(old))
assert.equal(board.lines.length,4);assert.equal(board.notes.length,5)
assert.notEqual(board.id,old.id)
const n=board.notes[0]
board.pin=n.id
board.game={id:'round',mode:'prompt',pool:'both',remaining:1,target:3,deadline:123456,allowed:[0,1,2,3,4,5],filter:''}
Object.assign(n,{source:{id:c.id,k:3,sub:c.sub},roundId:'round',used:true,locked:true,title:c.title,text:c.text})
const json=archive(board)
assert(!json.includes('一把伞。'));assert(!json.includes('.md'))
const fixture={format:'linggan-backup',version:1,cards:mine,boards:[old,board],current:board.id}
const {extra,copies,active}=Deck.restore(JSON.parse(JSON.stringify(fixture)),[],[])
assert.equal(active,1);assert.equal(extra.length,1)
const copy=copies[active]
assert.equal(copy.notes[0].source.id,extra[0].id)
assert.equal(copy.notes[0].id,copy.pin)
assert.equal(copy.notes[0].roundId,copy.game.id)
assert(copy.notes[0].used&&copy.notes[0].locked)
assert.equal(copy.lines[0].to,copy.pin)
assert.equal(Deck.restore(fixture,extra,copies).extra.length,0)
assert.throws(()=>Deck.restore({...fixture,cards:[{...c,k:88}]},[],[]))
console.log('PASS: deck, vault moves, duplicate names, legacy board, game state, backup remapping and validation')
if(process.argv[2]){
 const root=process.argv[2],found=[]
 function walk(dir){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
   const p=path.join(dir,e.name)
   if(e.isDirectory()&&!e.name.startsWith('.'))walk(p)
   else if(e.isFile()&&/\.md$/i.test(p)){
    const name=path.relative(root,p).split(path.sep).join('/')
    const m=Deck.parse('A/'+name,fs.readFileSync(p,'utf8'))
    if(m)found.push(m)
   }
  }
 }
 walk(root)
 const again=Deck.merge(found,found.map(c=>Deck.parse('B/'+c.path,c.raw))).next
 assert.equal(again.length,found.length)
 console.log('Vault check:',found.length,'cards,',again.length,'after reimport.')
}
