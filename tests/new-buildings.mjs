import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newBuildings,foundAddresses,addNewBuildings} from '../docs/new-buildings.js'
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
console.log('Новые здания, этажность и адреса проверены')
