import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from '../docs/three.module.min.js'
import {breathe,drain,spread} from '../docs/breath.js'
import {clearance,clearanceSteps} from '../docs/clearance.js'
import {citySurface,citySurfaceSteps} from '../docs/city-surface.js'

const busy=ms=>{const end=performance.now()+ms;while(performance.now()<end);}

test('long work is cut into short tasks and keeps its result',async()=>{
 function* work(){for(let i=0;i<60;i++){busy(8);yield}return 'готово'}
 let ticks=0
 const timer=setInterval(()=>ticks++,1)
 assert.equal(await spread(work()),'готово')
 clearInterval(timer)
 assert.ok(ticks>=2,'the page got '+ticks+' turns')
 assert.equal(drain(work()),'готово')
})

test('a short stretch goes on without a pause',async()=>{
 await breathe()
 busy(40)
 const rest=breathe()
 assert.ok(rest instanceof Promise)
 await rest
 assert.equal(breathe(),undefined)
})

test('an error inside the steps reaches the caller',async()=>{
 function* broken(){yield;throw Error('сбой')}
 await assert.rejects(spread(broken()),/сбой/)
})

test('the map built in steps equals the map built at once',async()=>{
 const height=(x,z)=>Math.sin(x/90)*12+Math.cos(z/70)*9
 const a=citySurface(height),b=await spread(citySurfaceSteps(height))
 assert.deepEqual(a.attributes.position.array,b.attributes.position.array)
 assert.deepEqual(a.index.array,b.index.array)
 const scene=new T.Scene(),houses=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),900)
 const m=new T.Matrix4()
 for(let i=0;i<900;i++){
  m.makeRotationY(i).scale(new T.Vector3(9,4+i%7,12)).setPosition(i%30*17-250,3,Math.floor(i/30)*17-250)
  houses.setMatrixAt(i,m);houses.setColorAt(i,new T.Color())
 }
 scene.add(houses)
 const rest=[[],{site:new T.Group()},new T.Mesh(new T.BoxGeometry()),height]
 const once=clearance(scene,...rest),steps=await spread(clearanceSteps(scene,...rest))
 for(let x=-280;x<280;x+=3)for(let z=-280;z<280;z+=7)assert.equal(once.support(x,z),steps.support(x,z))
})
