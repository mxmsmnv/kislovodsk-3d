import test from 'node:test'
import assert from 'node:assert/strict'
import {roadCells} from '../docs/road-cells.js'
import {shadowLimit} from '../docs/tiles.js'

test('Roads sorted on demand match a full index, in the same order',()=>{
 let seed=5
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 const full=new Map(),lazy=roadCells(2048),ask=[]
 const put=(points,margin)=>{
  lazy.add(points,margin,(from,to)=>[from,to].join())
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i]
   for(let a=Math.floor((Math.min(x,u)-margin)/100);a<=Math.floor((Math.max(x,u)+margin)/100);a++)
    for(let b=Math.floor((Math.min(z,v)-margin)/100);b<=Math.floor((Math.max(z,v)+margin)/100);b++){
     const k=a+','+b
     if(!full.has(k))full.set(k,[])
     full.get(k).push([points[i-1],points[i]].join())
    }
  }
 }
 const road=()=>{
  let x=rnd()*30000-15000,z=rnd()*30000-15000
  return Array.from({length:40},()=>[x+=rnd()*600-300,z+=rnd()*600-300])
 }
 for(let i=0;i<30;i++)put(road(),i%2?66:8)
 for(let i=0;i<3000;i++)ask.push([rnd()*30000-15000,rnd()*30000-15000])
 for(const k of full.keys())ask.push(k.split(',').map(v=>v*100+50))
 const check=()=>{for(const [x,z] of ask)assert.deepEqual(lazy.at(x,z)??[],full.get(Math.floor(x/100)+','+Math.floor(z/100))??[])}
 check()
 // A road that arrives after its surroundings have been opened.
 put(road(),8);put(road(),66)
 check()
})

test('Details smaller than the shadow map can show are left out of it only',()=>{
 const mesh={count:4}
 shadowLimit(mesh,Float32Array.of(9,1,.2,.05))
 for(const [radius,count] of [[1850,1],[300,2],[180,3]]){
  mesh.onBeforeShadow(null,mesh,null,{left:-radius,right:radius})
  assert.equal(mesh.count,count)
  mesh.onAfterShadow()
  assert.equal(mesh.count,4)
 }
})
