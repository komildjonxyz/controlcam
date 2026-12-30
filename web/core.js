'use strict'
const Hall=(()=>{
const names=['Akmal','Nodir'],limits={order:120,tea:180,meal:600,bar:120}
const labels={visit:'Birinchi tashrif',order:'Buyurtma',tea:'Choy',meal:'Taom',bar:'Bar'}
const centers=[[223,443],[458,269],[502,392],[471,592],[774,235],[954,197],[973,344],[975,551]]
const tableName=i=>(i+1)+'-stol'
const guests=n=>n?['','Bir','Ikki','Uch','To‘rt','Besh','Olti'][n]+' mijoz':'Bo‘sh'
// Table edges and service zones use the same 1280x720 camera coordinates.
const surfaces=[
 [[144,421],[300,392],[331,461],[139,487]],
 [[382,255],[451,239],[518,269],[443,292]],
 [[415,384],[510,349],[589,389],[486,427]],
 [[364,577],[489,532],[576,601],[443,655]],
 [[716,236],[785,219],[847,238],[777,260]],
 [[896,192],[955,180],[1017,200],[963,213]],
 [[877,343],[956,311],[1059,341],[976,384]],
 [[860,542],[956,485],[1086,544],[990,611]]
]
const polygons={
 bar:[[245,169],[668,87],[775,112],[806,167],[595,221],[526,237],[456,227],[377,243],[276,275]],
 A:[[276,275],[377,243],[456,227],[526,237],[595,221],[650,720],[90,720],[80,394]],
 B:[[595,221],[806,167],[1114,141],[1280,316],[1226,720],[650,720]]
}
function barHitsTable(bar){
 const cross=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x)
 const edges=poly=>poly.map((a,i)=>[a,poly[(i+1)%poly.length]])
 return surfaces.some(t=>t.some(p=>inside(p,bar))||bar.some(p=>inside(p,t))||
  edges(bar).some(([a,b])=>edges(t).some(([c,d])=>cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)))
}
function inside([x,y],vs){
 let ok=false
 for(let i=0,j=vs.length-1;i<vs.length;j=i++){
  const [a,b]=vs[i],[c,d]=vs[j]
  if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)ok=!ok
 }
 return ok
}
function zone(p,i,m=polygons){
 if(!p)return 'lost'
 if(inside(p,m.bar))return 'bar'
 return inside(p,m[i?'B':'A'])?'own':'away'
}
const blank=id=>({id,owner:id<4?0:1,count:0,at:null,visit:null,order:null,tea:null,meal:null,by:{},sources:{}})
function stages(t,now){
 if(!t.count)return []
 let keys=t.at==null?[]:['order']
 if(t.order!=null)keys.push('tea','meal')
 return keys.map(key=>{
  let end=t[key],elapsed=(end??now)-(key==='order'?t.at:t.order),limit=limits[key]
  return {key,elapsed,limit,done:end!=null,late:Math.max(0,elapsed-limit),ratio:Math.min(1,elapsed/limit),remaining:limit-elapsed}
 })
}
function pending(t,now){
 return stages(t,now).filter(s=>!s.done).sort((a,b)=>a.remaining-b.remaining)[0]
}
function kpi(e,staff){
 let onTime=0,lateMinutes=0,waiting=0
 for(const table of [...e.history,...e.tables]){
  for(const stage of stages(table,table.end??e.time)){
   const responsible=stage.done?(table.by[stage.key]??table.owner):table.owner
   if(responsible!==staff)continue
   if(stage.done&&!stage.late)onTime++
   if(stage.late>0){
    lateMinutes+=Math.floor(stage.late/60)
    if(!stage.done)waiting++
   }
  }
 }
 return {onTime,lateMinutes,waiting,score:onTime-lateMinutes}
}
function tint(t,now){
 if(!t.count)return '#378aff'
 const p=Math.min(.95,pending(t,now)?.ratio??0)
 const c=[[35,198,137],[35,198,137],[255,198,51],[247,72,67]]
 const i=p<.5?0:p<.8?1:2,k=i===0?0:i===1?(p-.5)/.3:(p-.8)/.15
 return 'rgb('+c[i].map((n,j)=>Math.round(n+(c[i+1][j]-n)*k)).join(',')+')'
}
class Engine{
 constructor(map=polygons){
  this.map=map;this.tables=centers.map((_,i)=>blank(i));this.history=[];this.log=[];this.time=0
  this.staff=names.map(()=>({zone:'lost',since:0,total:{bar:0,away:0,lost:0,own:0},p:null,over:0}))
  this.candidates=centers.map(()=>({}));this.lastSample=null;this.hints=[]
 }
 tick(t){
  if(t<this.time)throw new Error('Vaqt teskari')
  for(const w of this.staff){
   w.total[w.zone]+=t-this.time
   if(w.zone==='bar' && t-w.since>limits.bar && !w.flag){
    w.over++;w.flag=true;this.log.push({time:w.since+limits.bar,id:-1,key:'bar',who:this.staff.indexOf(w)})
   }
  }
  this.time=t
 }
 positions(t,points){
  this.tick(t)
  this.staff.forEach((w,i)=>{
   const next=zone(points[i],i,this.map)
   if(w.zone!==next){w.zone=next;w.since=t;w.flag=false}
   w.p=points[i]
  })
 }
 event(time,id,key,value,who=id<4?0:1,src='operator'){
  this.tick(time)
  let a=this.tables[id]
  if(key==='seat'){
   if(value===a.count)return false
   if(src==='Operator')this.candidates[id]={hold:time+8}
   if(!value){
    this.history.push({...a,end:time})
    this.tables[id]=blank(id);this.candidates[id]={hold:src==='Operator'?time+8:time}
    this.hints=this.hints.filter(h=>h.id!==id)
   }else{
    if(!a.count)a.at=src==='initial'?null:time
    a.count=value
   }
  }else{
   if(!a.count||!['visit','order','tea','meal'].includes(key)||a[key]!=null)return false
   if(['tea','meal'].includes(key)&&a.order===null)return false
   if(key==='order'&&a.visit===null){a.visit=time;a.by.visit=who;a.sources.visit=src}
   a[key]=time;a.by[key]=who;a.sources[key]=src
   this.hints=this.hints.filter(h=>h.id!==id||h.key!==key)
  }
  this.log.push({time,id,key,value,who,src});return true
 }
 suggest(id,key,who){
  if(!this.hints.some(h=>h.id===id&&h.key===key))this.hints.push({id,key,who,time:this.time})
 }
 sample(r,scriptedTable=-1){
  if(this.lastSample!=null&&r.t-this.lastSample>2)this.positions(Math.max(this.time,this.lastSample+.5),[null,null])
  this.positions(r.t,r.p);this.lastSample=r.t
  this.tables.forEach((a,i)=>{
   let m=this.candidates[i]
   if(m.count!==r.c[i]){m.count=r.c[i];m.since=r.t}
   const close=r.p.map((p,j)=>p&&this.staff[j].zone!=='bar'
    ?Math.hypot(p[0]-centers[i][0],(p[1]-centers[i][1]-45)*1.05):Infinity)
    .reduce((best,d,j,arr)=>d<(best<0?(i===5?121:151):arr[best])?j:best,-1)
   if(!(m.hold>r.t)&&a.count!==m.count&&r.t-m.since>=(m.count?(i===2?3.25:1.25):3.5)&&!(close>=0&&a.count>m.count)){
    this.event(r.t,i,'seat',m.count,a.owner,r.t<2?'initial':'YOLO')
    a=this.tables[i];m=this.candidates[i];if(a.at!=null&&a.count&&m.count>0&&a.at===r.t){a.at=m.since;this.log.at(-1).time=a.at}
   }
   if(!a.count||i===scriptedTable)return
   if(close>=0){
    if(m.near!==close||r.t-m.last>1){m.near=close;m.start=r.t;m.ref=m.clear}
    m.last=r.t
    if(r.t-m.start>=1.25&&a.visit===null){this.event(r.t,i,'visit',null,close,'YOLO');a.visit=Math.max(m.start,a.at??0);this.log.at(-1).time=a.visit}
    if(a.at!=null&&a.order===null&&r.t-m.start>=2.25)this.suggest(i,'order',close)
   }else{
    const s=r.s?.[i]
    if(m.near!=null&&a.order!=null&&m.ref&&s&&r.t-m.last>=.6&&r.t-m.last<3){
     if(s[1]-m.ref[1]>.04&&a.meal===null)this.suggest(i,'meal',m.near)
     else if(s[0]-m.ref[0]>.035&&a.tea===null)this.suggest(i,'tea',m.near)
    }
    if(m.last==null||r.t-m.last>=3){m.near=null;m.clear=s}
   }
  })
 }
}
function signals(e,i){
 const w=e.staff[i],res=[]
 if(w.zone==='bar'&&e.time-w.since>=96)res.push([e.time-w.since>120?'red':'yellow','Bar',120-(e.time-w.since)])
 if(w.zone==='away')res.push(['yellow','Boshqa hudud',e.time-w.since])
 if(w.zone==='lost')res.push(['muted','Ko‘rinmayapti',e.time-w.since])
 for(const a of e.tables.filter(x=>x.owner===i))for(const d of stages(a,e.time)){
  if(!d.done&&d.ratio>=.8)res.push([d.late?'red':'yellow',tableName(a.id)+' · '+labels[d.key],d.remaining,true])
 }
 return res
}
return {pending,tableName,guests,surfaces,barHitsTable,names,limits,labels,centers,polygons,zone,stages,tint,Engine,signals,kpi}
})()
if(typeof module!=='undefined')module.exports=Hall
