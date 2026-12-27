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
  const [frames,eaves]=scene.children
  assert.equal(frames.count,6)
  assert.equal(eaves.count,1)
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
  detail.update(camera,{...on,private:false})
  assert.equal(frames.count+eaves.count,0)
  camera.position.z=500
  detail.update(camera,on)
  assert.equal(frames.count+eaves.count,0)
 }
})
