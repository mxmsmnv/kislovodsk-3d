import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {register} from '../docs/catalog.js'
import {footNetwork,footShut} from '../docs/foot-paths.js'

globalThis.localStorage??={getItem:()=>null,setItem(){}}
const {themes,bestOrder,leg,ownLimit,ownLink,readItems,readOwn}=await import('../docs/own-day.js')
const read=file=>JSON.parse(readFileSync(new URL('../docs/'+file,import.meta.url)))
const atlas=register(read('city.json'),read('places.json')),map=read('map.json'),foot=footNetwork(map.p,map.r)
const at=code=>{const r=atlas.keys.get(code);return foot.near(r.x,r.z)}

test('каждое предложенное место есть на карте и рядом с дорожкой',()=>{
 const seen=new Set()
 for(const {title,places} of themes){
  assert.ok(title.length===4&&title.every(Boolean))
  for(const [code,stay] of places){
   const r=atlas.keys.get(code),n=at(code)
   assert.ok(r&&n,code);assert.ok(Math.hypot(n.x-r.x,n.z-r.z)<100,code)
   assert.ok(stay>=10&&stay<=120&&!seen.has(code),code);seen.add(code)
  }
 }
})
test('путь идёт без скачков, в обе стороны одинаков и обходит закрытые проходы',()=>{
 for(const [a,b,low,high] of [['p5','p0',560,700],['p1','p10',1700,2500],['p8','p12',420,620]]){
  const [there]=foot.routes(at(a),[at(b)]),[back]=foot.routes(at(b),[at(a)])
  assert.ok(there.length>low&&there.length<high,a+' '+there.length)
  assert.ok(Math.abs(there.length-back.length)<1)
  assert.ok(there.points.every(p=>!footShut(...p)))
  for(let i=1;i<there.points.length;i++)assert.ok(Math.hypot(there.points[i][0]-there.points[i-1][0],there.points[i][1]-there.points[i-1][1])<200)
 }
})
const row=(...x)=>x.map(a=>x.map(b=>leg(Math.abs(a-b)*67)))
test('порядок короткий, помнит начало и часы работы',()=>{
 const free=()=>0
 const line=bestOrder(row(0,20,10,30),[5,5,5,5],600,free)
 assert.ok(['0,2,1,3','3,1,2,0'].includes(line.join()))
 assert.equal(bestOrder(row(0,20,10,30),[5,5,5,5],600,free,1)[0],1)
 // The first place opens at 11:00, so it is left for later.
 assert.deepEqual(bestOrder(row(0,10,20),[10,20,20],600,(i,from)=>i===0&&from<640?150:0),[2,1,0])
 assert.deepEqual(bestOrder(row(0),[10],600,free),[0])
 const many=bestOrder(row(...Array.from({length:ownLimit},(_,i)=>i*5%11+i/10)),Array(ownLimit).fill(10),600,free)
 assert.equal(new Set(many).size,ownLimit)
})
test('дальний переход становится поездкой',()=>{
 assert.deepEqual(leg(0),{minutes:0,ride:false});assert.equal(leg(670).minutes,10);assert.ok(leg(670,30).minutes>10)
 assert.ok(!leg(3300).ride);assert.ok(leg(3400).ride);assert.ok(leg(6000).minutes<25)
})
test('ссылка возвращает тот же день, чужие значения отклоняются',()=>{
 const items=[['p0',30],['p4',50],['s120',0]]
 assert.deepEqual(readOwn(ownLink({items,first:null},600)),{items,first:null,start:600})
 const fixed=readOwn(ownLink({items,first:'p4'},615))
 assert.equal(fixed.first,'p4');assert.equal(fixed.items.length,3)
 assert.equal(readOwn('day.my.10.p0~30').start,360)
 for(const bad of ['day.my.600.','day.my.600.p0','day.my.600.p0~30_p0~20','day.my.600.p0~999','day.my.600.p0~30~1','day.my.x.p0~30','day.my.600.<b>~3','day.short.600',null,'day.my.600.'+Array.from({length:13},(_,i)=>'s'+i+'~10').join('_')])assert.equal(readOwn(bad),null,String(bad))
 assert.equal(readItems([['p0','30']]),null);assert.equal(readItems({}),null)
})
