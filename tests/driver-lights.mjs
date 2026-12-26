import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../docs/three.module.min.js'
import {cars,drivingModel} from '../docs/garage.js'
import {driverLights} from '../docs/driver-lights.js'

test('All cars have paired headlamps and brake lights, including the cabin view',()=>{
 const scene=new T.Scene(),buttons=[{},{}].map(button=>Object.assign(button,{
  setAttribute(name,value){this[name]=value},getAttribute(name){return this[name]}
 }))
 const lights=driverLights(scene,buttons,()=>{},()=>{})
 const rig=scene.children[0]
 const active=()=>rig.children.filter(item=>item.visible&&item.isMesh)
 const beams=()=>rig.children.filter(item=>item.visible&&item.isSpotLight)
 for(const car of cars){
  const b=readFileSync(new URL('../docs/cars/'+car.file+'.glb',import.meta.url))
  const model=drivingModel(car,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))
  lights.select(car,model)
  lights.update(1,false)
  assert.equal(beams().length,2,car.key)
  assert.equal(active().length,4,car.key)
  assert.ok(active().every(lamp=>Math.abs(lamp.position.x)<car.width*.53))
  const tail=active().at(-1).material.color.r
  lights.update(1,true)
  assert.ok(active().at(-1).material.color.r>tail)
  model.body.visible=false
  lights.update(1,false)
  assert.equal(active().length,0)
  assert.equal(beams().length,2)
  model.body.visible=true
  buttons[1].onclick()
  lights.update(1,true)
  assert.equal(beams().length,0)
  assert.equal(active().length,2)
  assert.equal(lights.choice,false)
  lights.restore(true)
  lights.update(0,false)
  assert.equal(beams().length,2)
  assert.ok(buttons.every(b=>b['aria-pressed']==='true'))
 }
 lights.select(null,null)
 assert.ok(buttons.every(b=>b.hidden))
 assert.equal(rig.visible,false)
})
