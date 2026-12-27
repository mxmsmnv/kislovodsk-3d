import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../docs/three.module.min.js'
import {canopyGeometry,canopyBatches,species} from '../docs/canopy.js'

test('Twig faces share the leaf pattern on both sides and stay outside winter wood',()=>{
 for(const kind of species){
  const geometry=canopyGeometry(kind,true)
  const {position,leafUV}=geometry.attributes
  assert.equal(leafUV.count,position.count)
  let sheets=0
  for(let i=0;i<leafUV.count;i+=3){
   if(leafUV.getY(i)===0)continue
   assert.ok(i>= (geometry.userData.woodCount??0))
   for(let j=0;j<3;j++){
    const front=i+j,back=i+5-j
    assert.equal(leafUV.getX(front),leafUV.getX(back))
    assert.equal(leafUV.getY(front),leafUV.getY(back))
    assert.ok(leafUV.getY(front)>0&&leafUV.getY(front)<1)
    assert.ok(leafUV.getY(front)>.5===['pine','fir','spruce'].includes(kind))
    assert.ok(new T.Vector3().fromBufferAttribute(position,front).equals(new T.Vector3().fromBufferAttribute(position,back)))
   }
   sheets++
   i+=3
  }
  if(kind!=='thuja')assert.ok(sheets>0)
 }
})

test('Winter hides the deciduous canopy and summer restores the full geometry',()=>{
 const batch=(g,m,n)=>new T.InstancedMesh(g,m,n)
 const {meshes,setWinter}=canopyBatches(batch,false,()=>new T.MeshLambertMaterial())
 const crowns=meshes.filter(m=>m.geometry.attributes.leafUV)
 setWinter(true)
 for(const {geometry:g} of crowns)assert.equal(g.drawRange.count,g.userData.woodCount??Infinity)
 setWinter(false)
 for(const {geometry:g} of crowns)assert.equal(g.drawRange.count,g.userData.woodCount?g.attributes.position.count:Infinity)
})
