const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'../web',f),'utf8')
const elements={}
for(const [,id] of read('index.html').matchAll(/id="([^"]+)"/g)){
 elements[id]={id,checked:true,hidden:false,value:'',showModal(){},close(){this.onclose?.()}}
}
const video=elements.video
Object.assign(video,{currentTime:0,paused:true,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},load(){}})
elements.mode.value='winter';elements.speed.value='1'
const mem=new Map(),localStorage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
const sandbox={console,document:{getElementById:k=>elements[k],addEventListener(){}},localStorage,assert,structuredClone,
 timeMs:0,setInterval:fn=>{sandbox.step=fn;return 1},clearInterval:()=>{sandbox.step=null},performance:{now:()=>sandbox.timeMs}}
vm.runInNewContext(['core.js','tracks.js','review.js','app.js'].map(read).join('\n;\n')+`
assert.equal(v.paused,false)
assert($('map').innerHTML.includes('0:59s'))
for(const {t} of tracks){
 v.currentTime=t;sync()
 for(const a of e.tables)if(a.count)assert(pending(a,t),T(a.id)+' '+t)
 assert(!$('map').innerHTML.match(/undefined|NaN/))
 if(t>=26&&t<40){
  const late='0:'+String(Math.floor(t-25)).padStart(2,'0')
  assert($('map').innerHTML.includes('+'+late+'s'))
  assert($('exampleText').textContent.includes(late+' kechikyapti'))
  assert($('waiters').innerHTML.includes(late+' kech'))
 }
}
$('mode').value='muse';change()
assert.equal(e.tables[4].at,null)
for(const id of ['map','waiters','cards','log']){
 const markup=$(id).innerHTML
 assert(markup.includes('1-stol')&&markup.includes('Ikki mijoz'),id)
 assert(!/T[1-8]| k[.]| kishi/.test(markup),id)
}
assert.equal(($('map').innerHTML.match(/class="desk"/g)||[]).length,8)
assert.equal(guests(3),'Uch mijoz')
assert.equal(guests(4),'To‘rt mijoz')
assert.equal(tracks.length,360);assert.equal(reviewed.filter(r=>r.p.every(Boolean)).length,360)
assert.equal(e.tables.filter(t=>t.count).length,5)
assert.equal(e.tables.reduce((n,t)=>n+t.count,0),8)
for(const t of [13,45,46,80,5,90,18]){
 v.currentTime=t;sync()
 assert.equal(e.time,t)
 for(const w of e.staff)assert(Math.abs(Object.values(w.total).reduce((s,x)=>s+x,0)-t)<.001)
}
detail(3);assert(e.hints.some(h=>h.id===3&&h.key==='order'))
$('dcontent').onclick({target:{dataset:{key:'order'}}});assert(e.tables[3].order!==null)
$('undo').onclick();assert.equal(e.tables[3].order,null)
$('mode').value='scenario';change()
for(const t of [0,5,10,30,60,61,80,90,0]){
 v.currentTime=t;sync()
 if(t===61){assert.equal(e.staff[0].over,1);assert.equal(e.time-e.staff[0].since,129)}
 if(t===80){assert.equal(stages(e.tables[3],e.time)[2].late,25);assert.equal(stages(e.tables[5],e.time)[1].late,24)}
}
$('mode').value='muse';change();v.onerror();$('speed').value='2';$('speed').onchange()
$('play').onclick();timeMs=1000;step();assert.equal(e.time,2)
$('play').onclick();timeMs=3000;assert.equal(step,null);assert.equal(e.time,2)
$('seek').value=65;$('seek').oninput();assert.equal(e.time,65)
$('mode').value='winter';change()
assert.equal(countdown(58.9),'0:59')
assert.equal(countdown(58),'0:58')
assert.equal(pending(e.tables[0],0).remaining,59)
assert.equal(e.tables.filter(a=>pending(a,0)).length,5)
for(const t of [0,1,19,24,25,26,39,40,60,21]){
 v.currentTime=t;sync()
 const a=e.tables[4],d=pending(a,t)
 assert.equal(d.remaining,t<40?25-t:220-t)
 assert.equal(a.visit,t<40?null:40)
 if(t>=19&&t<40)assert.equal(tint(a,t),'rgb(247,72,67)')
 if(t===40){assert.equal(a.visit-a.at,135);assert.equal(stages(a,t)[0].late,15)}
 if(t===26)assert($('map').innerHTML.includes('+0:01'))
 if(t===1)assert($('map').innerHTML.includes('0:58'))
}
$('jump').onclick();assert.equal(e.time,21)
$('mode').value='scenario';change();assert(!backup);assert.equal(e.time,0)
`,sandbox)
console.log('OK: timeline, offline 2x, pause, seek, mode, hints, undo, bar and service limits')
