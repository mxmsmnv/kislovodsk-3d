import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../docs/three.module.min.js'
import {facadeRelief} from '../docs/facade-relief.js'

test('Street details follow the window grid on both footprint windings',()=>{
 const camera=new T.PerspectiveCamera(55,1,.1,5000)
 const on={houses:true,private:true,apart:true,public:true,other:true,hotel:true,spa:true}
 for(const reverse of [true,false]){
  const scene=new T.Scene(),detail=facadeRelief(scene)
  const points=[[0,0],[12,0],[12,10],[0,10]].map(([x,z])=>new T.Vector2(x,z))
  if(reverse)points.reverse()
  for(let j=0;j<4;j++)detail.add(0,'private',points,j,0,8,2,3)
  camera.position.set(6,4,20)
  camera.lookAt(6,4,5)
  detail.update(camera,on)
  const [frames,eaves,bases,drains]=scene.children
  assert.equal(frames.count,6)
  assert.equal(eaves.count,1)
  assert.equal(bases.count,1)
  assert.equal(drains.count,1)
  const matrix=new T.Matrix4(),centres=[]
  for(let i=0;i<frames.count;i++){
   frames.getMatrixAt(i,matrix)
   assert.ok(matrix.determinant()>0)
   assert.ok(matrix.elements[10]>0)
   centres.push(matrix.elements.slice(12,15).join())
  }
  assert.deepEqual(centres.sort(),['2,2,10','2,6,10','6,2,10','6,6,10','10,2,10','10,6,10'].sort())
  eaves.getMatrixAt(0,matrix)
  assert.deepEqual(matrix.elements.slice(12,15),[6,8,10])
  bases.getMatrixAt(0,matrix)
  assert.deepEqual(matrix.elements.slice(12,15),[6,0,10])
  drains.getMatrixAt(0,matrix)
  assert.ok(Math.abs(matrix.elements[12]-.23)<.001)
  assert.equal(matrix.elements[5],8)
  assert.ok(matrix.elements[10]>0)
  detail.update(camera,{...on,private:false})
  assert.ok(scene.children.every(mesh=>mesh.count===0))
  camera.position.z=115
  detail.update(camera,on)
  assert.equal(frames.count,6)
  assert.equal(bases.count+drains.count,0)
  camera.position.z=500
  detail.update(camera,on)
  assert.ok(scene.children.every(mesh=>mesh.count===0))
 }
})

test('Close detail stays within the mobile budget and leaves narrow window bays clear',()=>{
 const scene=new T.Scene(),detail=facadeRelief(scene,true)
 const camera=new T.PerspectiveCamera(55,1,.1,5000)
 const on={houses:true,private:true}
 const points=[[0,0],[6,0],[6,4],[0,4]].map(([x,z])=>new T.Vector2(x,z))
 camera.position.set(3,3,22)
 camera.lookAt(3,3,4)
 detail.add(0,'private',points,2,0,6,2,3)
 detail.update(camera,on)
 const [frames,,bases,drains]=scene.children
 assert.equal(frames.count,6)
 assert.equal(bases.count,1)
 assert.equal(drains.count,0)
 for(let i=1;i<=40;i++)detail.add(i,'private',points,2,0,6,2,2)
 camera.position.z++
 detail.update(camera,on)
 assert.equal(bases.count,36)
 assert.equal(drains.count,35)
 assert.ok(scene.children.every(mesh=>mesh.count<=mesh.instanceMatrix.count))
})

test('Plinths follow a change of grade while the drains stay vertical and reach the surface',()=>{
 const scene=new T.Scene()
 const ground=(x,z)=>-.5+Math.abs(x-6)*.1+(z-10)*.1
 const detail=facadeRelief(scene,false,ground)
 const camera=new T.PerspectiveCamera(55,1,.1,5000)
 const points=[[0,0],[12,0],[12,10],[0,10]].map(([x,z])=>new T.Vector2(x,z))
 detail.add(0,'private',points,2,0,8,2,3)
 camera.position.set(6,4,20)
 camera.lookAt(6,4,5)
 detail.update(camera,{houses:true,private:true})
 const [frames,,bases,drains]=scene.children
 assert.equal(frames.count,6)
 assert.equal(bases.count,2)
 const m=new T.Matrix4()
 for(let i=0;i<bases.count;i++){
  bases.getMatrixAt(i,m)
  for(const edge of [-.5,.5]){
   const p=new T.Vector3(edge,0,.08).applyMatrix4(m)
   assert.ok(Math.abs(p.y-ground(p.x,p.z))<.001)
  }
 }
 drains.getMatrixAt(0,m)
 assert.ok(Math.abs(m.elements[13]-ground(.23,10.15))<.001)
 assert.ok(Math.abs(m.elements[13]+m.elements[5]-8)<.001)
 assert.equal(m.elements[1],0)
})

test('No foundation or downpipe projects into a road or under a passage',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.1,5000)
 const points=[[0,0],[12,0],[12,10],[0,10]].map(([x,z])=>new T.Vector2(x,z))
 const detail=facadeRelief(scene,false,()=>0,(x,z)=>x>2&&x<4&&z>10.08)
 for(const id of [0,1655,3572])detail.add(id,'private',points,2,0,8,2,3)
 detail.add(2684,'private',[...points,points[0],points[2],points[3]],5,0,8,2,3)
 camera.position.set(6,4,20)
 camera.lookAt(6,4,5)
 detail.update(camera,{houses:true,private:true})
 assert.deepEqual(scene.children.map(mesh=>mesh.count),[6,1,0,0,0,0,0,0,0])
})

test('Only unoccupied apartment fronts receive projecting balconies above street level',()=>{
 const camera=new T.PerspectiveCamera(65,1,.1,500)
 camera.position.set(12,9,50)
 camera.lookAt(12,8,10)
 const points=[[0,0],[24,0],[24,10],[0,10]].map(p=>new T.Vector2(...p))
 const on={houses:true,apart:true}
 for(const occupied of [true,false]){
  const scene=new T.Scene(),detail=facadeRelief(scene)
  detail.add(0,'apart',points,2,0,16,5,7)
  if(occupied){
   const panel=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1)
   panel.userData.staticCity=true
   panel.setMatrixAt(0,new T.Matrix4().makeScale(4,2,1.3).setPosition(12,7,10.7))
   scene.add(panel)
  }
  detail.reserveFronts()
  detail.update(camera,on)
  const balconies=scene.children[4]
  assert.equal(balconies.count,occupied?0:8)
  if(occupied)assert.equal(scene.children[5].count+scene.children[6].count,0)
  const transform=new T.Matrix4()
  for(let i=0;i<balconies.count;i++){
   balconies.getMatrixAt(i,transform)
   assert.ok(transform.elements[13]>=3.2)
   assert.ok(transform.elements[10]>0)
  }
  detail.update(camera,{...on,apart:false})
  assert.equal(balconies.count,0)
 }
})

test('Tilting sashes and glazed sections stay within existing bay and floor clearances',()=>{
 for(const compact of [false,true]){
  const scene=new T.Scene(),detail=facadeRelief(scene,compact)
  const camera=new T.PerspectiveCamera(65,1,.1,500)
  const points=[[0,0],[24,0],[24,10],[0,10]].map(p=>new T.Vector2(...p))
  const on={houses:true,apart:true}
  detail.add(0,'apart',points,2,0,16,5,7)
  detail.reserveFronts()
  camera.position.set(12,9,32)
  camera.lookAt(12,8,10)
  detail.update(camera,on)
  const [,,,,balconies,sashes,glass]=scene.children
  assert.ok(sashes.count>0&&glass.count>0&&glass.count<balconies.count)
  const m=new T.Matrix4(),point=new T.Vector3()
  for(const mesh of [sashes,glass]){
   mesh.getMatrixAt(0,m)
   const p=mesh.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i).applyMatrix4(m)
    assert.ok(point.z>10&&point.z<11.16)
    assert.ok(point.y>3.2&&point.y<16)
    assert.ok(Math.abs(point.x-m.elements[12])<24/14)
   }
  }
  const sum=scene.children.reduce((n,mesh)=>n+mesh.instanceMatrix.count*mesh.geometry.index.count/3,0)
  assert.ok(sum<=(compact?45500:139000))
  camera.position.z=126
  detail.update(camera,on)
  assert.equal(sashes.count+glass.count,0)
 }
})

test('An entrance moves to the usable face when the street side is too steep',()=>{
 for(const reverse of [true,false]){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.1,500)
  const ground=(x,z)=>z<0?-.8:-.1+.02*(z-10)
  const detail=facadeRelief(scene,false,ground,(x,z)=>z< -3)
  const points=[[0,0],[24,0],[24,10],[0,10]].map(p=>new T.Vector2(...p))
  if(reverse)points.reverse()
  for(let i=0;i<4;i++)detail.add(0,'apart',points,i,0,16,5,i%2?3:7)
  detail.reserveFronts()
  camera.position.set(12,6,32)
  camera.lookAt(12,6,10)
  const on={houses:true,apart:true}
  detail.update(camera,on)
  const [frames,,,,balconies,,,doors,stairs]=scene.children
  assert.equal(doors.count,1)
  assert.equal(stairs.count,1)
  assert.equal(frames.count,34)
  const matrix=new T.Matrix4()
  doors.getMatrixAt(0,matrix)
  const [x,y,z]=matrix.elements.slice(12,15)
  assert.equal(x,12)
  assert.equal(z,10)
  assert.equal(matrix.elements[10],1)
  const vertices=doors.geometry.attributes.position
  for(let i=0;i<vertices.count;i++){
   const p=new T.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(matrix)
   assert.ok(p.y<3.2&&p.z>=10&&p.z<11.2&&Math.abs(p.x-12)<1.17)
  }
  stairs.getMatrixAt(0,matrix)
  assert.ok(Math.abs(y-matrix.elements[5]-ground(x,z+.1))<.001)
  assert.ok(y-matrix.elements[5]/2>ground(x,z+1.36))
  for(const mesh of [frames,balconies])for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix)
   if(matrix.elements[12]===x)assert.ok(matrix.elements[13]>3.2)
  }
  camera.position.z=-22
  camera.lookAt(12,6,0)
  detail.update(camera,on)
  assert.equal(doors.count+stairs.count,0)
  assert.equal(frames.count,35)
 }
})

test('Entrances wait for the road index and avoid the outer step, steep slopes and existing doorways',()=>{
 const camera=new T.PerspectiveCamera(65,1,.1,500)
 camera.position.set(12,6,32)
 camera.lookAt(12,6,10)
 const points=[[0,0],[24,0],[24,10],[0,10]].map(p=>new T.Vector2(...p))
 const on={houses:true,apart:true}
 for(const reason of ['road','slope','existing','clear']){
  const scene=new T.Scene()
  let ready=false
  const detail=facadeRelief(scene,false,x=>reason==='slope'?(x-12)*.2:0,
   (x,z)=>ready?reason==='road'&&x>13&&z>11.2:undefined)
  detail.add(0,'apart',points,2,0,16,5,7)
  if(reason==='existing'){
   const panel=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1)
   panel.userData.staticCity=true
   panel.setMatrixAt(0,new T.Matrix4().makeScale(2,2,.32).setPosition(12,1,10.16))
   scene.add(panel)
  }
  detail.reserveFronts()
  detail.update(camera,on)
  const [frames,,bases,,,,,doors,stairs]=scene.children
  assert.equal(doors.count+stairs.count,0)
  ready=true
  detail.update(camera,on)
  const count=reason==='clear'?1:0
  assert.equal(doors.count,count)
  assert.equal(stairs.count,count)
  assert.equal(frames.count,35-count)
  assert.ok(bases.count>=1)
 }
})
