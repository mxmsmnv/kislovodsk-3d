import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {register} from '../docs/catalog.js'
import {placeFacts} from '../docs/place-facts.js'
import {parseHours} from '../docs/opening-hours.js'

const store=new Map()
globalThis.localStorage??={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
const {dayIds,dayPlans,dayRoute,readDay,shiftDay,timetable,visitState,walkMinutes}=await import('../docs/day-plans.js')
const read=file=>JSON.parse(readFileSync(new URL('../docs/'+file,import.meta.url)))
const atlas=register(read('city.json'),read('places.json'))
const facts=code=>{const r=atlas.keys.get(code);return placeFacts(code,r.n,r.x,r.z)}
// Среда, 3 февраля 2027 года: обычный рабочий день.
const wednesday={year:2027,month:2,date:3,day:2}

test('у каждого места есть запись, время и подпись на четырёх языках',()=>{
 for(const id of dayIds){
  const plan=dayPlans[id],route=dayRoute(id)
  assert.equal(plan.stops.length,route.stops.length,id)
  for(const list of [plan.title,plan.about])assert.ok(list.length===4&&list.every(Boolean),id)
  for(const [i,[minutes,...text]] of plan.stops.entries()){
   assert.ok(atlas.keys.has(route.stops[i].code),route.stops[i].code)
   assert.ok(minutes>=5&&minutes<=120)
   assert.ok(text.length===4&&text.every(Boolean),id+' '+i)
  }
 }
})
test('маршрут доходит до каждого места без скачков',()=>{
 for(const id of dayIds){
  const {points,stops,length}=dayRoute(id)
  assert.ok(length>1000&&length<4500,id+' '+length)
  for(const s of stops)assert.ok(Math.hypot(points[s.index][0]-s.x,points[s.index][1]-s.z)<90,id+' '+s.code)
  for(let i=1;i<points.length;i++)assert.ok(Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1])<200)
 }
})
test('в обычный день при обычном начале ни одно место с известными часами не закрыто',()=>{
 for(const id of dayIds){
  let known=0
  for(const row of timetable(id,dayPlans[id].start)){
   const state=visitState(facts(row.code),wednesday,row.at,row.leave)
   if(!state)continue
   known++
   assert.equal(state.state,'open',id+' '+row.code+' '+row.at)
  }
  if(id!=='kids')assert.ok(known,id)
 }
})
test('расписание идёт по порядку, подъём удлиняет путь',()=>{
 const rows=timetable('short',600)
 for(let i=1;i<rows.length;i++)assert.equal(rows[i].at,rows[i-1].leave+rows[i].walk)
 const last=rows.at(-1).leave-600
 assert.ok(last>150&&last<=185,String(last))
 const route=dayRoute('full')
 assert.ok(walkMinutes(route,0,1000,x=>x/10)>walkMinutes(route,0,1000))
})
test('закрытое место, перерыв и праздник различаются',()=>{
 const museum={hours:'Mo off; Tu-Su 11:00-18:00'},hall={hours:'07:00-09:00,11:00-14:00'}
 assert.deepEqual(visitState(museum,wednesday,600,640),{state:'closed',from:660})
 assert.deepEqual(visitState(museum,{...wednesday,day:0},700,740),{state:'closed'})
 assert.deepEqual(visitState(museum,wednesday,1060,1100),{state:'short',until:1080})
 assert.deepEqual(visitState(hall,wednesday,560,590),{state:'closed',from:660})
 assert.deepEqual(visitState(museum,{month:1,date:5,day:1},700,740),{state:'holiday'})
 assert.equal(visitState({},wednesday,700,740),null)
 assert.ok(parseHours(museum.hours))
 assert.deepEqual(shiftDay({year:2026,month:12,date:31,day:3},1),{year:2027,month:1,date:1,day:4})
})
test('ссылка открывает подборку, чужие значения отклоняются',()=>{
 assert.deepEqual(readDay('day.rain.660'),{id:'rain',start:660})
 assert.equal(readDay('day.rain').start,dayPlans.rain.start)
 assert.equal(readDay('day.rain.9999').start,1200)
 for(const bad of ['day.none','walk.park','day.rain.x','day.rain.600.1','day.constructor',null])assert.equal(readDay(bad),null)
})
