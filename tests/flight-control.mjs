import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {drone} from '../docs/drone.js'
import {altitude,ceiling,datum,enterFlight} from '../docs/flight-control.js'
import {elbrusTerrain} from '../docs/elbrus.js'
import {summit} from '../docs/elbrus-places.js'

const {surface}=elbrusTerrain(readFileSync(new URL('../docs/elbrus-height.bin',import.meta.url)).buffer)
const floor=(x,z)=>surface(x,z)+8

function craft(plane,x,z,y,yaw=0){
 const cruise={x,z,y,lens:1}
 const state={cruise,yaw,pitch:.32,dist:1200}
 const camera={read:()=>state,write:v=>Object.assign(state,v)}
 const pilot={lean:1,kph:plane?1200:300}
 const attitude={nose:0,bank:0}
 const flight=drone({camera,pilot,attitude,surface,floor})
 enterFlight(cruise,floor,plane)
 const step=(input={})=>flight.move({dt:.05,forward:.05,turn:0,right:0,lift:0,velocity:[0,1],target:[0,1],cruising:plane,...input})
 return {state,cruise,step,attitude}
}

test('Altimeter separates sea level from the actual height under the aircraft',()=>{
 const [x,z]=summit
 assert.deepEqual(altitude({x,z,y:6000-datum},surface),{sea:6000,agl:358})
 assert.deepEqual(altitude({x,z,y:ceiling-datum},surface),{sea:8000,agl:2358})
})
test('The ceiling applies to saved flights and sustained climbs, without preventing descent',()=>{
 for(const plane of [true,false]){
  const {cruise,step}=craft(plane,...summit,42000000)
  assert.equal(cruise.y+datum,ceiling)
  for(let i=0;i<50;i++)step({forward:0,lift:.05})
  assert.equal(cruise.y+datum,ceiling)
  for(let i=0;i<20;i++)step({forward:0,lift:-.05})
  assert.ok(cruise.y+datum<ceiling)
  assert.ok(cruise.y+datum>=ceiling-(plane?85:24))
 }
})
test('Low approaches bank around the ridge without an altitude jump or terrain penetration',()=>{
 for(const plane of [true,false]){
  const {cruise,step,state}=craft(plane,-22620,62500,4400)
  let steered=false
  for(let i=0;i<420;i++){
   step()
   assert.ok(cruise.y>=floor(cruise.x,cruise.z))
   assert.equal(cruise.y,4400)
   if(Math.abs(state.yaw)>.1)steered=true
  }
  assert.ok(steered)
  assert.ok(Math.abs(cruise.x+22620)>100)
 }
})
test('A high pass stays on course and a hover cannot descend into the summit',()=>{
 const {cruise,step,state}=craft(true,-22620,62500,5400)
 for(let i=0;i<200;i++)step()
 assert.ok(cruise.z<60840)
 assert.equal(cruise.y,5400)
 assert.equal(state.yaw,0)
 const heli=craft(false,...summit,0)
 for(let i=0;i<120;i++)heli.step({forward:0,lift:-.05})
 assert.ok(heli.cruise.y>=surface(...summit)+12)
 assert.deepEqual([heli.cruise.x,heli.cruise.z],summit)
})

test('One second of vertical input travels the same distance at different frame rates',()=>{
 for(const plane of [true,false]){
  const results=[]
  for(const hz of [20,30,60,120]){
   const {cruise,step}=craft(plane,-22620,62500,5600)
   for(let i=0;i<hz;i++)step({dt:1/hz,forward:0,lift:1/hz})
   results.push(cruise.y-5600)
  }
  assert.ok(Math.min(...results)>(plane?45:12))
  assert.ok(Math.max(...results)-Math.min(...results)<.01)
 }
})
