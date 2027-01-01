import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {surveyedHouses} from '../docs/surveyed-houses.js'
import {registryHouses} from '../docs/registry-houses.js'
import {districtStyles,registryStyle} from '../docs/district-fronts.js'
import {newBuildings,newFacades,foundAddresses,addNewBuildings} from '../docs/new-buildings.js'
import {applyBuildingCoverage} from '../docs/building-coverage.js'
import {nearestHouses} from '../docs/house-addresses.js'
import {houseLabel} from '../docs/locality.js'

const read=name=>JSON.parse(readFileSync(new URL('../docs/'+name+'.json',import.meta.url)))
const city=read('city').b,flat=read('map').b,base=read('house-addresses').base
const registry=read('registry-floors'),outlines=read('building-coverage')
const count=city.length
assert.equal(new Set(newBuildings.map(([id])=>id)).size,newBuildings.length)
for(const [id,kind,floors,,ring] of newBuildings){
 assert.ok(['private','apart','public','other'].includes(kind),id)
 assert.ok(Number.isInteger(floors)&&floors>0&&floors<20,id)
 assert.deepEqual(ring.slice(0,2),ring.slice(-2),id)
 assert.ok(ring.length>=8&&ring.every(Number.isFinite),id)
}
// Новый дом не стоит внутри прежнего.
const inside=(x,z,ring)=>{
 let hit=false
 for(let j=2;j<ring.length;j+=2){
  const [a,b,c,d]=ring.slice(j-2,j+2)
  if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))hit=!hit
 }
 return hit
}
for(const [id,,,,ring] of newBuildings){
 let x=0,z=0
 for(let i=0;i<ring.length-2;i+=2){x+=ring[i];z+=ring[i+1]}
 x/=ring.length/2-1;z/=ring.length/2-1
 if(inside(x,z,ring))assert.ok(!city.some(row=>inside(x,z,row[5])),id)
}
// Этажность реестра: только дома без точных данных, номера по возрастанию.
const before=structuredClone(city)
assert.ok(registry.every(([id,floors],i)=>city[id][3]==='?'&&base[id]&&floors>0&&floors<20&&(!i||id>registry[i-1][0])))
const coverage={registry,estimates:[],outlines}
applyBuildingCoverage(city,coverage,{},new Map())
applyBuildingCoverage(flat,coverage)
for(const [id,floors] of registry){
 assert.equal(city[id][2],floors)
 assert.equal(city[id][3],'registry')
 assert.equal(flat[id][0],city[id][1])
 assert.deepEqual(city[id][5],before[id][5])
}
// Прежние номера зданий и мест сохраняются, новые добавлены в конец.
const names=[...base],flatNames=[...base],places=[['Первое место',0,0,'sight']],flatPlaces=structuredClone(places)
addNewBuildings(city,places,names,false,outlines.length)
addNewBuildings(flat,flatPlaces,flatNames,true,outlines.length)
assert.equal(city.length,count+outlines.length+newBuildings.length)
assert.equal(flat.length,city.length)
assert.deepEqual(places,flatPlaces)
assert.equal(places[0][0],'Первое место')
for(const [id,name] of foundAddresses){
 assert.equal(base[id],'')
 assert.equal(names[id],name)
 assert.equal(places.filter(([n])=>n===name).length,1)
}
// Постройка без номера подписана ближайшим домом, далёкая остаётся с улицей.
const ring=[0,0,10,0,10,10,0,10,0,0],shed=ring.map((v,i)=>i%2?v:v+30)
const near=nearestHouses([[ring],[shed]],id=>['улица Чкалова 14',''][id])
assert.match(houseLabel(-1,'',shed,[],near),/^Рядом · улица Чкалова 14 · 43[.]\d+, 42[.]\d+$/)
assert.equal(near(400,400),'')
// Отделка по реестру не трогает дома с собственными фасадами.
const own=new Set(districtStyles.keys())
for(const [id,edge,doors,style] of registryHouses){
 assert.ok(!own.has(id)&&edge>=0&&edge<before[id][5].length/2-1&&doors>0&&doors<13,id)
 assert.ok(style==='panel'||style==='brick')
 assert.equal(registryStyle(id,1e6,true),undefined)
 assert.equal(registryStyle(id,1e6).doors,doors)
}
// Сверенные фасады дополняют реестр и ссылаются на существующие стены.
const rows=new Set(registryHouses.map(([id])=>id))
for(const [key,{edge,also=[],style='brick'}] of Object.entries(surveyedHouses)){
 const walls=before[key][5].length/2-1,all=[edge??0,...also]
 assert.ok(rows.has(+key),key)
 assert.ok(all.every(i=>i>=0&&i<walls)&&new Set(all).size===all.length,key)
 assert.ok(['brick','panel','ribbon'].includes(style),key)
 assert.equal(registryStyle(+key,1e6).wall,surveyedHouses[key].wall)
}
// У этих домов фасады нарисованы в модулях улиц, второй слой окон не нужен.
for(const id of [255,256,1649,2392,2593,2718,2725,3469,17499])assert.ok(!rows.has(id),String(id))
// Высота этих домов задана готовым фасадом, например пять этажей на Чкалова 17.
for(const id of [179,255,1591,2626,2727,3262,3269,3523,4075,5320,7983,15665,17584])assert.ok(!registry.some(([i])=>i===id),String(id))
const first=city.length-newBuildings.length
for(const key of Object.keys(newFacades)){
 const i=newBuildings.findIndex(([id])=>id===key)
 assert.ok(i>=0,key)
 assert.ok(registryStyle(first+i,first,true).edge<newBuildings[i][4].length/2-1,key)
}
console.log('Новые здания, этажность и адреса проверены')
