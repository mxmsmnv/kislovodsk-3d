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

test('Root collars remain connected and embedded on steep ground at both tree LODs',()=>{
 for(const kind of species){
  for(const detailed of [true,false]){
   const geometry=canopyGeometry(kind,detailed)
   const {position,leafUV}=geometry.attributes
   const basal=[],trunk=[]
   const limit=geometry.userData.woodCount??position.count
   for(let i=0;i<limit;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    if(y<0){
     assert.equal(leafUV.getY(i),0)
     basal.push(y+.42*Math.hypot(x,z))
    }
    if(Math.abs(y-.082)<.00001)trunk.push([x,z])
   }
   assert.ok(basal.length>0&&basal.every(y=>y<0),kind)
   if(detailed){
    const rim=new Map()
    for(const [x,z] of trunk){
     const key=[Math.round(x*1e5),Math.round(z*1e5)].join(',')
     rim.set(key,(rim.get(key)??0)+1)
    }
    assert.equal(rim.size,12)
    assert.ok([...rim.values()].every(n=>n===6))
   }
  }
 }
})
