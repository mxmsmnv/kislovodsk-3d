import {local} from './guide-layer.js?v=21329'

// The visitor's own day: places to choose from, the order of the visit and the
// link. The drawer itself is in day-plans.js.
export const ownLimit=12
export const themes=[
 [['Нарзан и ванны','Narzan and baths','纳尔赞与浴场','Narzan ve hamamlar'],[['p0',30],['mainBaths',15],['oct',15],['spring',10],['p18',10]]],
 [['Парк и виды','Park and views','公园与景观','Park ve manzara'],[['p1',10],['p13',15],['p7',10],['p12',10],['p2',15],['p9',25],['s21',15],['p10',40],['p3',30],['p11',40],['s25',10],['pineView',20]]],
 [['Музеи','Museums','博物馆','Müzeler'],[['p4',50],['s120',45],['p8',60],['s121',50],['bl',60],['s82',45]]],
 [['Дачи и особняки','Villas','别墅与老宅','Köşkler'],[['s91',10],['s99',10],['s97',10],['s98',10],['s96',10],['s95',10],['s80',15],['s65',10],['s102',10]]],
 [['С детьми','With children','亲子','Çocuklarla'],[['kids',15],['frogs',10],['ferris',20],['s8',10],['s10',10],['s79',10],['p17',120]]],
 [['Старое озеро','The Old Lake','老湖','Eski Göl'],[['lake',40],['s114',15],['baba',10],['s132',15],['lakeRopes',60],['lakeScience',25]]],
 [['Храмы','Places of worship','宗教场所','İbadet yerleri'],[['p15',20],['nicholasChapel',10],['panteleimon',15],['luke',15],['mosque',15],['vardan',15]]],
 [['Вечером','In the evening','夜晚','Akşam'],[['pyatachok',15],['music',20],['p14',30],['musicShell',10]]]
].map(([title,places])=>({title,places}))
const usual=new Map(themes.flatMap(t=>t.places))
// A hotel is where the day starts, no time is spent there.
export const usualStay=(code,kind)=>usual.get(code)??(kind==='hotel'||kind==='spa'?0:20)

export const onFoot=(metres,climb=0)=>metres?Math.max(1,Math.ceil(metres/67+Math.max(0,climb)/10)):0
// The park is for walking. A taxi is worth it after fifty minutes on foot and
// only when it saves a quarter of an hour, the walks to and from it included.
// walk: minutes on foot all the way, out and home: minutes to the street and
// from it, drive: metres by car. lost: what a ride weighs beside its minutes.
export const longWalk=50
export function leg(walk,out,drive,home){
 if(walk<=longWalk||drive==null)return {minutes:walk,ride:false,lost:0}
 const minutes=out+Math.round(drive/420)+6+home
 return minutes+15>walk?{minutes:walk,ride:false,lost:0}:{minutes,ride:true,lost:25}
}
// The order that takes the least time and finds the places open.
// ways[i][j] is a leg, stays[i] minutes, penalty(i,at,leave) minutes lost.
// first keeps that place at the start.
export function bestOrder(ways,stays,start,penalty,first=-1){
 const n=stays.length,size=1<<n,cost=new Float64Array(size*n).fill(Infinity),clock=new Float64Array(size*n),from=new Int8Array(size*n).fill(-1)
 for(let i=0;i<n;i++){
  if(first>=0&&i!==first)continue
  const k=(1<<i)*n+i
  clock[k]=start+stays[i];cost[k]=stays[i]+penalty(i,start,clock[k])
 }
 for(let mask=1;mask<size;mask++)for(let i=0;i<n;i++){
  const k=mask*n+i
  if(cost[k]===Infinity)continue
  for(let j=0;j<n;j++){
   if(mask&1<<j)continue
   const at=clock[k]+ways[i][j].minutes,leave=at+stays[j],next=(mask|1<<j)*n+j
   const total=cost[k]+ways[i][j].minutes+(ways[i][j].lost??0)+stays[j]+penalty(j,at,leave)
   if(total<cost[next]){cost[next]=total;clock[next]=leave;from[next]=i}
  }
 }
 let last=0,mask=size-1
 for(let i=1;i<n;i++)if(cost[mask*n+i]<cost[mask*n+last])last=i
 const order=[]
 while(last>=0){order.unshift(last);const back=from[mask*n+last];mask&=~(1<<last);last=back}
 return order
}

// day.my.<start>.<place>~<minutes>_<place>~<minutes>[.f]
// f: the first place of the list is where the day starts.
export function ownLink({items,first},start){
 const list=first?[...items].sort((a,b)=>Number(b[0]===first)-Number(a[0]===first)):items
 return 'day.my.'+start+'.'+list.map(([code,stay])=>code+'~'+stay).join('_')+(first?'.f':'')
}
export function readItems(list){
 if(!Array.isArray(list)||!list.length||list.length>ownLimit)return null
 const seen=new Set()
 for(const item of list){
  if(!Array.isArray(item))return null
  const [code,stay]=item
  if(typeof code!=='string'||!/^[\w-]{1,40}$/.test(code)||seen.has(code)||!Number.isInteger(stay)||stay<0||stay>240)return null
  seen.add(code)
 }
 return list.map(([code,stay])=>[code,stay])
}
export function readOwn(value){
 const match=/^day\.my\.(\d{1,4})\.([\w~-]+)(\.f)?$/.exec(String(value))
 if(!match)return null
 const items=readItems(match[2].split('_').map(s=>{const [code,stay,extra]=s.split('~');return [code,extra==null&&/^\d{1,3}$/.test(stay??'')?Number(stay):NaN]}))
 return items&&{items,first:match[3]?items[0][0]:null,start:Math.max(360,Math.min(1200,Number(match[1])))}
}
const key='kislovodsk.day'
export function storedDay(){
 try{
  const value=JSON.parse(localStorage.getItem(key)||'null'),items=readItems(value?.items)
  if(items)return {items,first:items.some(i=>i[0]===value.first)?value.first:null}
 }catch{}
 return {items:[],first:null}
}
export function storeDay(day){try{localStorage.setItem(key,JSON.stringify(day))}catch{}}

// The screen where places are ticked.
export function placePicker({records,known,name,has,toggle,done,summary,length,control,el,icon}){
 const column=local(0,1,2,3)
 let theme=0,query=''
 const normal=s=>s.toLocaleLowerCase().replaceAll('ё','е')
 return function draw(body){
  const input=el('input');input.type='search';input.value=query
  input.placeholder=local('Найти место или санаторий','Find a place or a hotel','搜索地点或疗养院','Yer veya otel ara');input.setAttribute('aria-label',input.placeholder)
  const chips=el('div','dayChips'),rows=el('div','dayPicks'),ready=control('',done);ready.className='dayReady'
  function row(code,stay){
   const b=control('',()=>{
    if(toggle(code)===false){ready.textContent=local('Не больше '+ownLimit+' мест за день','No more than '+ownLimit+' places a day','每天最多 '+ownLimit+' 个地点','Günde en fazla '+ownLimit+' yer');return}
    mark();sync()
   })
   const box=el('i'),mark=()=>{b.setAttribute('aria-pressed',String(has(code)));box.replaceChildren();if(has(code))box.textContent='✓'}
   b.append(box,el('strong','',name(code)),...(stay?[el('small','','≈ '+length(stay))]:[]))
   mark();return b
  }
  function sync(){const text=summary();ready.disabled=!text;ready.textContent=text||local('Отметьте хотя бы одно место','Tick at least one place','请至少选择一个地点','En az bir yer işaretleyin')}
  function fill(){
   const words=normal(query).split(/\s+/).filter(Boolean)
   chips.hidden=!!words.length
   for(const [i,b] of [...chips.children].entries())b.setAttribute('aria-pressed',String(i===theme))
   if(!words.length){rows.replaceChildren(...themes[theme].places.filter(([code])=>known(code)).map(([code,stay])=>row(code,stay)));return}
   const found=records().filter(r=>{const text=normal(name(r.code)+' '+r.n+' '+(r.alias||''));return words.every(w=>text.includes(w))}).slice(0,20)
   rows.replaceChildren(...(found.length?found.map(r=>row(r.code,usualStay(r.code,r.k))):[el('p','dayNote',local('В пешей части города такого места нет.','No such place in the walkable part of the town.','城区步行范围内没有该地点。','Kentin yürünebilir kısmında böyle bir yer yok.'))]))
  }
  for(const [i,t] of themes.entries())chips.append(control(t.title[column],()=>{theme=i;fill()}))
  input.oninput=()=>{query=input.value;fill()}
  fill();sync()
  body.append(input,chips,rows,ready)
 }
}
