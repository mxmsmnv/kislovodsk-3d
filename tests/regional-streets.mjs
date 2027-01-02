import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readStreets,streetLabels} from '../docs/street-data.js'
import {stations,streetGeometry,regionalStreets} from '../docs/regional-streets.js'
import {kmvNetwork} from '../docs/kmv-network.js'
import {stationRoads} from '../docs/rail-data.js'
import {airportLine,airportBranches} from '../docs/airport-data.js'
import {inAirport,raised} from '../docs/airport.js'
import {driveNetwork} from '../docs/drive-routing.js'
import {inMap,clampMap} from '../docs/jily.js'

const file=readFileSync(new URL('../docs/regional-streets.bin',import.meta.url))
const streets=readStreets(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
const {hypot,abs,floor}=Math
assert.ok(streets.length>7000)
for(const {width,points,name} of streets){
 assert.ok(width>=3.5&&width<=6.5)
 assert.ok(points.length>1&&points.flat().every(Number.isFinite))
 assert.equal(typeof name,'string')
}
const towns=new Map()
for(const {name} of streets)if(name.includes(' · ')){const t=name.split(' · ')[0];towns.set(t,(towns.get(t)??0)+1)}
for(const town of ['Ессентуки','Пятигорск','Железноводск','Лермонтов','Минеральные Воды','Иноземцево','Суворовская','Учкекен','Теберда','Архыз','Карачаевск'])assert.ok(towns.get(town)>20,town)
assert.equal(streetLabels(streets)[0][2].length,streets[0].points.length*2)

// No layer may draw a carriageway that another layer already has.
const cells=new Map()
function put(points,owner){
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],l=hypot(u-x,v-z)
  if(!l)continue
  const keys=new Set()
  for(let s=0;s<=l+12;s+=12){const t=Math.min(1,s/l);keys.add(floor((x+(u-x)*t)/25)*65536+floor((z+(v-z)*t)/25))}
  for(const k of keys){if(!cells.has(k))cells.set(k,[]);cells.get(k).push([x,z,(u-x)/l,(v-z)/l,l,owner])}
 }
}
function covered(points,limit){
 let sum=0
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],l=hypot(u-x,v-z)
  if(!l)continue
  const a=(x+u)/2,b=(z+v)/2,dx=(u-x)/l,dz=(v-z)/l
  let near=false
  for(let i=-1;i<2&&!near;i++)for(let j=-1;j<2&&!near;j++)for(const [p,q,ex,ez,length] of cells.get((floor(a/25)+i)*65536+floor(b/25)+j)??[]){
   if(abs(dx*ex+dz*ez)<.94)continue
   const t=Math.max(0,Math.min(length,(a-p)*ex+(b-q)*ez))
   if(hypot(a-p-t*ex,b-q-t*ez)<limit){near=true;break}
  }
  if(near)sum+=l
 }
 return sum
}
for(const axis of [airportLine,...airportBranches.map(r=>r[3]),...stationRoads.map(r=>r[2])])put(axis)
let twice=0
for(const row of kmvNetwork)if(!row[4])twice+=covered(row[5],2)
assert.ok(twice<1500,'дважды нарисовано '+twice)
for(const row of kmvNetwork)put(row[5])
twice=0
for(const s of streets)twice+=covered(s.points,2)
assert.ok(twice<3000,'улицы поверх дорог '+twice)

// Blocks of the region stand clear of the centre lines.
for(const s of streets)put(s.points)
{
 const bytes=readFileSync(new URL('../docs/kmv-objects.bin',import.meta.url)),data=new Uint16Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
 let blocked=0
 for(let i=0;i<data.length;i+=5){
  const x=-7320+2*data[i],z=-46100+2*data[i+1]
  for(const [p,q,ex,ez,l] of cells.get(floor(x/25)*65536+floor(z/25))??[]){
   const t=Math.max(0,Math.min(l,(x-p)*ex+(z-q)*ez))
   if(hypot(x-p-t*ex,z-q-t*ez)<2){blocked++;break}
  }
 }
 assert.ok(blocked<5,'на осях дорог '+blocked)
}

// A ribbon keeps its width through a bend and lies just above the ground.
const bend=stations([[0,0],[40,0],[40,40]])
assert.ok(bend.length>=11&&bend.every(p=>hypot(p[2],p[3])<1.7))
const slope=(x,z)=>x*.1-z*.05
const geometry=streetGeometry([{width:5,loose:false,points:[[0,0],[40,0],[40,40]]}],slope)
const p=geometry.attributes.position,n=geometry.attributes.normal
for(let i=0;i<p.count;i++){
 const lift=p.getY(i)-slope(p.getX(i),p.getZ(i))
 assert.ok(i%4===1||i%4===2?lift>.1&&lift<.2:lift<0)
}
assert.ok(n.getY(1)>.9)
assert.equal(streetGeometry([{width:5,points:[[0,0],[9,0]]}],()=>undefined),null)

// One block at a time, freed when the camera leaves.
const added=new Set(),scene={add(){}}
const layer=regionalStreets(scene,[{width:5,loose:false,name:'А',points:[[0,0],[100,0]]},{width:5,loose:true,name:'Б',points:[[30000,0],[30100,0]]}],()=>7,()=>{},{radius:3000})
layer.update({x:0,y:100,z:0})
await new Promise(r=>setTimeout(r,20))
assert.equal(layer.group.children.length,1)
layer.update({x:30000,y:100,z:0})
await new Promise(r=>setTimeout(r,20))
assert.equal(layer.group.children.length,1)
assert.equal(layer.at(50,1).name,'А')
assert.ok(layer.at(50,1).y>7)
assert.equal(layer.at(50,4),undefined)
assert.equal(layer.nearest(50,80,100).name,'А')
assert.equal(layer.nearest(50,80,20),undefined)

// A grade below the relief rises to it, a viaduct stays as surveyed.
assert.ok(raised([[0,0,880],[40,0,880]],6,()=>3).every(q=>q[2]===883))
const deck=[[0,0,900],[40,0,900]]
assert.equal(raised(deck,6,()=>3),deck)

// The planner joins a street to the older road it meets.
{
 const main=[6,'Дорога',[0,0,50,0,100,0]],lane=[5,'Улица',[70.5,1.5,70.5,80],false,true]
 const route=driveNetwork([],[main,lane]).plan({x:2,z:0},{x:70.5,z:78})
 assert.ok(route&&Math.abs(route.length-147)<4,String(route?.length))
 assert.ok(!driveNetwork([],[main,[5,'Улица',[70.5,9,70.5,80],false,true]]).plan({x:2,z:0},{x:70.5,z:78})?.turns.some(t=>t.name==='Улица'))
}

// Suvorovskaya belongs to the map.
assert.ok(inAirport(-3600,-30600)&&inMap(-3600,-30600))
assert.deepEqual(clampMap(-9000,-30600),[-7200,-30600])
assert.ok(!inAirport(-3600,-8000))
