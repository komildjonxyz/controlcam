'use strict';
const $=id=>document.getElementById(id), v=$('video')
const {pending,tableName:T,guests,surfaces,Engine,limits,stages,signals,centers,names,labels,tint}=Hall
const muse='https://d2ol7oe51mr4n9.cloudfront.net/user_3MVSb02Vd9ER08XQLSZpkQ0vc0Y/48c2a4d6-7ee6-4817-93f7-6ed70db9ee66.mp4'
const asTime=x=>x==null?'—':Math.floor(Math.abs(x)/60).toString().padStart(2,'0')+':'+String(Math.floor(Math.abs(x)%60)).padStart(2,'0')
const zoneNames={bar:'Umumiy bar',own:'O‘z hududida',away:'Tashqarida',lost:'Ko‘rinmayapti'}
const palette=['#20dbbc','#ab91ff','#ffbd53']
const get=(key,def)=>{try{return JSON.parse(localStorage.getItem('zal4.'+key))??def}catch{return def}}
const put=(key,val)=>{try{localStorage.setItem('zal4.'+key,JSON.stringify(val))}catch{}}
const scenario=[[0,5,10,15,20,30,40,50,60,61,70,80,90],[0,6,18,30,102,169,244,340,373,374,701,727,737]]
function clock(s){
 let j=scenario[0].findLastIndex(x=>x<=s)
 const [x,y]=scenario
 if(j>=x.length-1)return y.at(-1)
 return y[j]+(s-x[j])*(y[j+1]-y[j])/(x[j+1]-x[j])
}
const demo=[[0,0,'seat',2],[0,1,'seat',2],[0,4,'seat',1],[0,6,'seat',2],[0,7,'seat',1],[18,3,'seat',2],[30,5,'seat',1],[102,3,'visit'],[102,3,'order'],[169,5,'visit'],[169,5,'order'],[244,3,'tea'],[340,7,'seat',0],[373,5,'tea'],[701,5,'meal'],[727,3,'meal']]
const mode=()=>$('mode').value
const winter=()=>mode()==='winter'
const minutes=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
const elapsedTime=n=>minutes(Math.floor(Math.abs(n)))
const countdown=n=>n<0?'+'+elapsedTime(n):minutes(Math.ceil(n))
const stamp=n=>n<0?asTime(n)+' oldin':asTime(n)
const readOnly=()=>winter()||mode()==='scenario'
// Only the teaching replay assumes arrival times before the recording.
const priorWait=[61,12,0,0,95,0,36,5]
const serviceDemo=[[16,0,'order'],[40,4,'visit'],[40,4,'order'],[50,1,'order'],[65,6,'order']]

let map=get('mapV2',Hall.polygons),e=new Engine(map),latest,manual=[],flips=[],editing,drag,socket,lastLive=0,wasPlaying=false
let liveRows=[],selected=3,backup=false,offset=0,interval=null,mark=0
function replay(s){
 const sim=mode()==='scenario',now=sim?clock(s):s
 const rows=mode()==='live'?liveRows:reviewed
 e=new Engine(map);latest=null
 if(mode()==='muse'||winter())tracks[0].c.forEach((n,i)=>{
  if(!n)return
  e.event(0,i,'seat',n,undefined,'initial')
  if(winter()){
   e.tables[i].at=-priorWait[i]
   Object.assign(e.log.at(-1),{time:-priorWait[i],src:'Demo'})
  }
 })
 let acts=manual.map(d=>[...d])
 if(winter())acts.push(...serviceDemo.map(([t,i,k])=>[t,i,k,null,i<4?0:1,'Demo']))
 if(sim)acts.push(...demo.map(d=>[d[0],d[1],d[2],d[3],d[1]<4?0:1,d[0]?'Ssenariy':'initial']))
 acts.sort((x,y)=>x[0]-y[0])
 const apply=t=>{while(acts.length&&acts[0][0]<=t)e.event(...acts.shift())}
 if(sim){
  const A=[320,460],B=[945,380],bar=[510,210]
  for(const [t,x,y] of [[0,A,B],[110,bar,B],[145,A,B],[170,A,bar],[225,A,B],[245,bar,B],[340,bar,B],[382,A,B],[455,A,A],[487,A,B]]){
   if(t>now)break;apply(t);e.positions(t,[x,y])
  }
 }
 if(!sim)for(const r of rows){
  if(r.t>now)break
  apply(r.t)
  const sw=flips.filter(x=>x<=r.t).length%2
  latest=sw?{...r,p:[r.p[1],r.p[0]],review:r.review?.slice().reverse()}:r
  e.sample(latest,winter()?4:-1)
 }
 apply(now)
 
 e.tick(now)
}
const points=poly=>poly.map(p=>p.join(',')).join(' ')
function polygons(m){
 return ['A','B','bar'].map((key,i)=>{
  const bar=key==='bar'
  return `<polygon points="${points(m[key])}" stroke="${palette[i]}" stroke-width="${bar?3:2}" stroke-linejoin="round" stroke-dasharray="${bar?'none':'9 7'}" fill="${palette[i]}" fill-opacity="${bar ? .19 : .055}"/>`
 }).join('')
}
function badge(x,y,label,c,width=118){
 return '<g transform="translate('+x+' '+y+')"><rect x="'+(-width/2)+'" y="-18" width="'+width+'" height="36" rx="10" fill="#0d192c" fill-opacity=".91" stroke="'+c+'" stroke-width="2"/><text fill="white" text-anchor="middle" y="7">'+label+'</text></g>'
}
// The caption sits just below the front edge so the tabletop stays visible.
const captions=[[228,498],[449,304],[501,435],[462,661],[764,278],[970,221],[975,391],[977,618]]
function overlay(){
 let s=''
 const occupied=[]
 if($('zones').checked){
  s+=polygons(map)
  for(const [i,x,y] of [[0,185,677],[1,1156,677],[2,518,157]]){
   s+=badge(x,y,[...names,'BAR · 2 daq'][i],palette[i],i===2?154:125)
   occupied.push([x,y,80,19])
  }
 }
 if($('boxes').checked&&latest&&!backup)for(const [x,y,r,b,c] of latest.box)s+='<rect x="'+x+'" y="'+y+'" width="'+(r-x)+'" height="'+(b-y)+'" fill="none" stroke="'+(c?'#ffdf54':'white')+'" stroke-width="2"/>'
 if($('tables').checked)for(const a of e.tables){
  const [x,y]=captions[a.id],c=tint(a,e.time)
  const d=pending(a,e.time)
  const time=d?countdown(d.remaining)+'s':!a.count?'Bo‘sh':a.at==null&&a.order==null?'—':'✓'
  const desc=!a.count?'':guests(a.count)+(d?' · '+(d.late?'kech':labels[d.key].toLowerCase()):'')
  const w=a.count?95:71,h=a.count?34:21
  occupied.push([x,y,w,h])
  s+=`<g data-id="${a.id}" class="desk" aria-label="${T(a.id)}, ${guests(a.count)}, ${time}">
   <polygon points="${points(surfaces[a.id])}" fill="${c}" fill-opacity=".49" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/>
   <g transform="translate(${x} ${y})">
    <rect x="${-w}" y="${-h}" width="${w*2}" height="${h*2}" rx="12" fill="#0a2425" fill-opacity=".95" stroke="${c}" stroke-width="2.5"/>
    <text x="${-w+12}" y="${a.count?-6:7}" fill="#fff">${T(a.id)}</text>
    <text class="timer" text-anchor="end" x="${w-12}" y="${a.count?-5:7}" fill="${a.count?c:'#9dcbff'}">${time}</text>
    ${a.count?`<text class="count" text-anchor="middle" fill="#f4f8f6" y="19">${desc}</text>`:''}
    ${d?`<rect x="${-w+12}" y="28" rx="2" width="${(w*2-24)*(1-d.ratio)}" height="3" fill="${c}"/>`:''}
   </g></g>`
 }
 if(mode()!=='scenario')e.staff.forEach((w,i)=>{
  if(!w.p)return
  const [px,py]=w.p
  const candidates=[[0,24],[0,-36],[78,8],[-78,8],[0,78],[0,-90],[146,0],[-146,0],[110,-75],[-110,-75]]
  const spots=candidates.map(([dx,dy])=>[Math.min(1215,Math.max(65,px+dx)),Math.min(696,Math.max(22,py+dy))])
  const [x,y]=spots.find(([x,y])=>occupied.every(([u,v,a,b])=>Math.abs(x-u)>a+60||Math.abs(y-v)>b+21))||spots[0]
  occupied.push([x,y,56,18])
  s+=`<g pointer-events="none"><path d="M${px} ${py} L${x} ${y}" stroke="${palette[i]}" stroke-width="2"/><circle cx="${px}" cy="${py}" r="5" fill="${palette[i]}" stroke="#102235" stroke-width="2"/>${badge(x,y,names[i]+(latest?.review?.[i]?' ≈':'*'),palette[i],112)}</g>`
 })
 $('map').innerHTML=s
}
const waitLabel=d=>d.late>0?elapsedTime(d.late)+' kech':d.done?'Vaqtida':countdown(d.remaining)+' qoldi'
function waiter(w,i){
 const sim=mode()==='scenario'
 const own=e.tables.filter(a=>a.owner===i)
 const rows=own.concat(e.history.filter(a=>a.owner===i)).flatMap(a=>stages(a,a.end??e.time))
 const finished=rows.filter(d=>d.done)
 const latePast=finished.filter(d=>d.late)
 const visited=own.filter(a=>a.by.visit===i).length
 const measured=own.filter(a=>a.at!=null&&(a.visit!=null||e.time-a.at>limits.order))
 const timely=measured.filter(a=>a.by.visit===i&&a.visit-a.at<=limits.order).length
 const stats=signals(e,i).filter(s=>/stol/.test(s[1]))
 const score=Hall.kpi(e,i)
 if(latePast.length)stats.push(['red',latePast.length+' xizmat kechikkan',-Math.max(...latePast.map(d=>d.late))])
 return '<article class="waiter-card" style="--tone:'+palette[i]+'"><div class="person"><div class="portrait '+(i?'b':'')+'"></div><div><h3>'+names[i]+' <span aria-hidden="true">👨‍🍳</span></h3><div class="sub">'+(i?'O‘ng':'Chap')+' hudud · '+visited+' tashrif</div></div><span class="tag">Ofitsiant</span></div>'+
 '<div class="mini">'+own.map(a=>'<button data-id="'+a.id+'" style="--c:'+tint(a,e.time)+'"><b>'+T(a.id)+'</b><span>'+(pending(a,e.time)?countdown(pending(a,e.time).remaining):guests(a.count))+'</span></button>').join('')+'</div>'+
 '<div class="kpi"><div class="kpi-title"><span>⭐ Xizmat KPI</span><strong class="'+(score.score<0?'negative':'')+'">'+(score.score>0?'+':'')+score.score+' <small>ball</small></strong></div><div class="kpi-breakdown"><div>✅ Vaqtida <b>+'+score.onTime+'</b><small>'+score.onTime+' ta xizmat</small></div><div>⏰ Kechikish <b>−'+score.lateMinutes+'</b><small>'+score.lateMinutes+' to‘liq daqiqa</small></div></div><p>Vaqtida xizmat +1 · Har to‘liq kechikkan daqiqa −1'+(score.waiting?' · '+score.waiting+' ta xizmat kechikmoqda':'')+'</p></div>'+
 (stats.map(([c,key,v,isTable])=>'<div class="signal '+c+'">'+key+'<b>'+(v<0?elapsedTime(v):isTable||key==='Bar'?countdown(v):asTime(v))+(v<0?' kech':isTable||key==='Bar'?' qoldi':'')+'</b></div>').join('')||'<div class="signal">Faol ogohlantirish yo‘q</div>')+'</article>'
}
function table(a){
 const d=pending(a,e.time)
 const status=!a.count?'Mijoz kutilmoqda':a.at===null&&a.order===null?'Kelish vaqti noma’lum':d?labels[d.key]+' · '+waitLabel(d):'Xizmat tugadi'
 return '<button class="card" data-id="'+a.id+'" style="--c:'+tint(a,e.time)+'"><div class="row"><h3>'+T(a.id)+'</h3><b>'+guests(a.count)+'</b></div><div class="owner">'+names[a.owner]+'</div>'+
 ['visit','order','tea','meal'].map(k=>{
 const start=k==='visit'||k==='order'?a.at:a.order, dur=a[k]!=null&&start!=null?a[k]-start:null
 const diff=dur-(limits[k]??Infinity),extra=diff>0?' (+'+asTime(diff)+')':''
 return '<div class="row sub"><span>'+labels[k]+'</span><b class="'+(diff>0?'late':'')+'">'+(a[k]===null?'—':dur===null?'✓':asTime(dur)+extra)+'</b></div>'
 }).join('')+'<div class="status '+(d?.late?'late':'')+'">'+status+'<div class="track"><div style="width:'+100*(d?.ratio??0)+'%"></div></div></div></button>'
}
function line(r){
 return '<div class="row"><b>'+stamp(r.time)+'</b><span>'+(r.id<0?'Barda 2 daqiqadan oshdi':T(r.id)+' · '+(r.key==='seat'?r.value?guests(r.value):'Bo‘shadi':labels[r.key]))+'</span><span>'+names[r.who]+' · '+(r.src==='initial'?'Dastlabki':r.src||'Signal')+'</span></div>'
}
function render(){
 const sim=mode()==='scenario',live=mode()==='live'
 let busy=e.tables.filter(a=>a.count).length
 $('stats').innerHTML=[[busy+'/8','Band stol'],[8-busy,'Bo‘sh stol'],[e.tables.reduce((s,a)=>s+a.count,0),'Mijoz'],[e.tables.concat(e.history).flatMap(a=>stages(a,a.end??e.time)).filter(d=>d.late).length+e.staff.reduce((s,w)=>s+w.over,0),'Kechikish']].map(([n,l])=>'<div class="'+(l==='Kechikish'&&n?'danger':'')+'"><strong>'+n+'</strong>'+l+'</div>').join('')
 $('clock').textContent=(sim?'SSENARIY · 13:':live?'JONLI · ':winter()?'DEMO · ':'MUSE · ')+asTime(e.time)+(live?'':'  ·  '+v.playbackRate+'×')
 $('duration').textContent=live?asTime(e.time):asTime(current())+' / 01:30'
 $('source').textContent=sim?'SINOV  /  SSENARIY SOATI':live?'JONLI  /  '+(latest?.model||'KAMERA')+' · '+(latest?.device||''):winter()?'KAMERA 01   /   LibreYOLO26 · DEMO':'KAMERA 01   /   LibreYOLO26 · VIDEO'
 $('waiters').innerHTML=e.staff.map(waiter).join('')
 $('cards').innerHTML=e.tables.map(table).join('')
 $('log').innerHTML=e.log.slice().sort((a,b)=>b.time-a.time).slice(0,60).map(line).join('')||'Hodisalar kutilmoqda'
 $('example').hidden=!winter()
 if(winter()){
  const elapsed=Math.floor(e.time)
  const text=elapsed<25?'Mijoz video boshlanishidan 1:35 oldin kelgan. Buyurtmaga '+countdown(25-e.time)+' qoldi.':
   elapsed===25?'Buyurtma olish uchun ajratilgan 2 daqiqa tugadi.':
   elapsed<40?'Mijoz '+elapsedTime(95+elapsed)+' kutdi. Ofitsiant '+elapsedTime(elapsed-25)+' kechikyapti.':
   'Mijoz 2 daqiqa 15 soniya kutdi. Buyurtma 15 soniya kech olindi.'
  $('exampleText').textContent=text
  $('example').className=elapsed<25?'due':elapsed<40?'overdue':'served'
 }
 $('hint').innerHTML=winter()?'Demo uchun kelish va xizmat vaqtlari taxminan belgilangan. Taymer navbatdagi xizmatgacha qolgan vaqtni ko‘rsatadi. + belgisi kechikishni bildiradi.':sim?'SINOV · Vaqt va hodisalar sun’iy. Ular fondagi Muse harakatlariga moslashtirilmagan. Bar va xizmat vaqtlarini sinash uchun video vaqtini oldinga suring.':
 (live?'':'≈ Videoda qo‘lda belgilangan yoki qo‘shni kadrlardan hisoblangan joy. ')+'* Ismlar harakatga qarab taxmin qilinadi. Xizmatni tasdiqlash uchun stolni tanlang. '+e.hints.map(h=>'<button data-id="'+h.id+'">'+T(h.id)+' · '+labels[h.key]+'? '+asTime(h.time)+'</button>').join('')
 $('undo').disabled=!manual.length
 $('swap').disabled=readOnly()
 overlay()
}
function warn(s=''){$('warning').hidden=!s;$('warning').textContent=s}
function sync(){
 // currentTime is already measured in source seconds. Multiplying by playbackRate here would double count.
 const now=mode()==='live'?lastLive:current()
 replay(now);$('seek').value=now;render()
}
function remember(){
 if(mode()!=='live')put(mode(),{manual,flips})
}
// A clock for inspecting saved detections even when the MP4 is unavailable.
function current(){return backup?offset:v.currentTime}
function advance(){
 const now=performance.now()
 offset=Math.min(90,offset+(now-mark)*v.playbackRate/1000)
 mark=now
 if(offset>=90)stopClock()
 sync()
}
function stopClock(){
 clearInterval(interval);interval=null;$('play').textContent='▶'
}
function play(){
 if(!backup){v.play().catch(()=>{if(v.error&&mode()!=='live')fallback()});return}
 if(interval!==null)return
 if(offset>=90)offset=0
 mark=performance.now();interval=setInterval(advance,100);$('play').textContent='Ⅱ'
}
function fallback(){
 if(mode()==='live'||backup)return
 offset=Number.isFinite(v.currentTime)?Math.min(90,v.currentTime):0
 backup=true;v.pause();v.hidden=true
 warn('Video yuklanmadi. Statik rasm ustida '+(mode()==='scenario'?'sinov ssenariysi':'saqlangan tahlil')+' ko‘rsatiladi.')
 sync()
}
function change(){
 stopClock();backup=false;offset=0
 const live=mode()==='live',sim=mode()==='scenario'
 if(socket){socket.onclose=socket.onmessage=null;socket.close();socket=null}
 v.pause();warn();v.hidden=live;$('live').hidden=!live
 for(const id of ['seek','play','speed'])$(id).disabled=live
 const saved=live||readOnly()?{}:get(mode(),{})
 manual=saved.manual||[];flips=saved.flips||[];liveRows=[];lastLive=0
 if(live){
  if(!/^https?:$/.test(location.protocol)){warn('Jonli tahlil uchun Restoran.command faylini oching.');sync();return}
  socket=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/camera')
  warn('Kamera bilan bog‘lanmoqda…')
  socket.onmessage=ev=>{
   const r=JSON.parse(ev.data);if(r.error){warn(r.error);return}
   warn();$('live').src='data:image/jpeg;base64,'+r.jpg;delete r.jpg
   lastLive=r.t;liveRows.push(r)
   latest=r;e.sample(flips.length%2?{...r,p:[r.p[1],r.p[0]]}:r);render()
  }
  socket.onclose=()=>{if($('warning').hidden)warn('Kamera oqimi to‘xtadi. Manbani qayta tanlang.')}
 }else{
   v.src=typeof location!=='undefined' && /^https?:$/.test(location.protocol)?'/sample.mp4':muse
   v.playbackRate=Number($('speed').value)
   v.load();v.currentTime=0
 }
 sync()
}
v.onerror=fallback
v.onloadeddata=()=>{if(mode()==='live'||backup)return;warn();v.playbackRate=+$('speed').value;sync()}
$('play').onclick=()=>{if(backup?interval===null:v.paused)play();else if(backup)stopClock();else v.pause()}
v.onplay=()=>{$('play').textContent='Ⅱ'}
v.onpause=()=>{$('play').textContent='▶';if(mode()!=='live')sync()}
v.ontimeupdate=v.onseeked=()=>{if(mode()!=='live')sync()}
$('jump').onclick=()=>{
 $('tables').checked=true
 if(backup){offset=21;mark=performance.now()}else v.currentTime=21
 sync();play()
}
$('mode').onchange=change;$('speed').onchange=()=>{if(interval!==null)advance();v.playbackRate=+$('speed').value;sync()}
$('seek').oninput=()=>{const t=+$('seek').value;if(backup){offset=t;mark=performance.now()}else v.currentTime=t;sync()}
for(const key of ['tables','boxes','zones'])$(key).onchange=overlay
$('swap').onclick=()=>{flips.push(e.time);remember();sync()}
$('undo').onclick=()=>{manual.pop();remember();sync()}
function pause(){wasPlaying=backup?interval!==null:!v.paused;if(backup)stopClock();else v.pause()}
function resume(){if(wasPlaying)play();wasPlaying=false}
function detail(i){
 selected=i;const a=e.tables[i]
 $('dtitle').textContent=T(i)+' · '+names[a.owner]
 let text='<p>'+guests(a.count)+' · '+(a.at==null?'Kelish vaqti aniqlanmagan':a.at<0?'Video boshlanishidan '+stamp(a.at)+' kelgan':'O‘tirgan vaqt '+asTime(a.at))+'</p>'
 const next=pending(a,e.time)
 if(next)text+='<p class="detailTime">'+labels[next.key]+' · '+elapsedTime(next.elapsed)+' kutdi · '+waitLabel(next)+'</p>'
 text+=['visit','order','tea','meal'].map(k=>'<div class="row"><b>'+labels[k]+'</b><span>'+(a[k]==null?'—':asTime(a[k])+' · '+names[a.by[k]]+' · '+a.sources[k])+'</span></div>').join('')
 if(!readOnly()){
  text+='<hr><p>Mijozlar soni</p>'+[0,1,2,3,4,5,6].map(j=>'<button data-count="'+j+'" '+(j===a.count?'disabled':'')+'>'+guests(j)+'</button>').join('')
  if(a.count){
   const suggested=e.hints.find(h=>h.id===i)?.who??a.owner
   text+='<p>Xizmat qilgan ofitsiant &nbsp; <select id="who">'+names.map((n,j)=>'<option value="'+j+'" '+(suggested===j?'selected':'')+'>'+n+'</option>').join('')+'</select></p>'
   for(const k of ['visit','order','tea','meal']){
    const hint=e.hints.find(h=>h.id===i&&h.key===k)
    if(a[k]==null&&(!['tea','meal'].includes(k)||a.order!=null))text+='<button class="event" data-key="'+k+'">'+labels[k]+(hint?' · '+asTime(hint.time):' · hozir')+'</button>'
   }
  }
 }
 $('dcontent').innerHTML=text
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-id]')
 if(el){pause();detail(+el.dataset.id);$('detail').showModal()}
})
$('detail').onclose=resume
$('dcontent').onclick=ev=>{
 const {count,key}=ev.target.dataset
 if(count==null&&!key)return
 const i=selected,who=Number($('who')?.value??e.tables[i].owner)
 const h=e.hints.find(d=>d.key===key&&d.id===i)
 const at=h?Math.max(h.time,e.tables[i].order??0):e.time
 manual.push([at,i,key||'seat',key?null:+count,who,'Operator'])
 remember();sync();detail(i)
}
$('csv').onclick=()=>{
 const rows=[['stol','masul','mehmon','kelish_s','tashrif_s','buyurtma_s','choy_s','taom_s','bosqich','xodim','sarflandi_s','kechikish_s','manba']]
 for(const t of [...e.history,...e.tables]){
  const list=stages(t,t.end??e.time)
  for(const d of list.length?list:[{}])rows.push([T(t.id),names[t.owner],t.count,t.at,t.visit,t.order,t.tea,t.meal,d.key,names[t.by[d.key]],d.elapsed,d.late,t.sources[d.key]])
 }
 rows.push([],['xodim','oz_hudud_s','tashqarida_s','bar_s','noma_lum_s','bar_oshishi'])
 e.staff.forEach((w,i)=>rows.push([names[i],w.total.own,w.total.away,w.total.bar,w.total.lost,w.over]))
 rows.push([],['vaqt_s','hodisa','stol','xodim','qiymat','manba'])
 for(const l of e.log.slice().sort((a,b)=>a.time-b.time))rows.push([l.time,l.key,l.id<0?'':T(l.id),names[l.who],l.value,l.src||'Signal'])
 const a=document.createElement('a');a.download='zal-'+mode()+'.csv';a.href=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.join(',')).join('\r\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function drawEdit(){
 $('shape').innerHTML=polygons(editing)+surfaces.map(t=>'<polygon points="'+points(t)+'" fill="#378aff" fill-opacity=".32" stroke="#badeff" stroke-width="2"/>').join('')+Object.entries(editing).map(([k,list])=>list.map(([x,y],i)=>'<circle data-k="'+k+'" data-i="'+i+'" cx="'+x+'" cy="'+y+'" r="13" fill="white" stroke="#0d2234" stroke-width="4"/>').join('')).join('')
}
$('settings').onclick=()=>{pause();$('boundaryNote').hidden=true;editing=structuredClone(map);drawEdit();$('editor').showModal()}
$('shape').onpointerdown=ev=>{if(ev.target.dataset.k){drag={...ev.target.dataset};$('shape').setPointerCapture(ev.pointerId)}}
$('shape').onpointermove=ev=>{
 if(!drag)return
 let r=$('shape').getBoundingClientRect()
 const old=editing[drag.k][drag.i]
 const point=[Math.round(Math.min(1280,Math.max(0,1280*(ev.clientX-r.left)/r.width))),Math.round(Math.min(720,Math.max(0,720*(ev.clientY-r.top)/r.height)))]
 const trial=structuredClone(editing)
 for(const poly of Object.values(trial))for(let i=0;i<poly.length;i++)if(poly[i][0]===old[0]&&poly[i][1]===old[1])poly[i]=point
 const blocked=Hall.barHitsTable(trial.bar)
 $('boundaryNote').hidden=!blocked
 if(blocked)return
 editing=trial
 drawEdit()
}
$('shape').onpointerup=$('shape').onpointercancel=()=>drag=null
$('reset').onclick=()=>{$('boundaryNote').hidden=true;editing=structuredClone(Hall.polygons);drawEdit()}
$('save').onclick=()=>{map=editing;put('mapV2',map);sync();$('editor').close()}
$('editor').onclose=resume
change()
if(winter())play()
