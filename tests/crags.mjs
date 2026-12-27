import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Matrix4,Vector3} from '../docs/three.module.min.js'
import {crags,outcrop} from '../docs/crags.js'
import {mountainTerrain} from '../docs/jilyTerrain.js'
import {roadAt} from '../docs/jily.js'
import {bermamytLine} from '../docs/bermamyt-road.js'

test('The broken profiles are distinct, repeatable and closed along every seam',()=>{
 const first=outcrop()
 assert.deepEqual(first.attributes.position.array,outcrop().attributes.position.array)
 for(const seed of [0,1,2]){
  const {position,normal,color}=outcrop(seed).attributes
  if(seed)assert.notDeepEqual(position.array,first.attributes.position.array)
  assert.ok(position.count<=300)
  assert.ok(position.array.every(Number.isFinite)&&color.array.every(Number.isFinite))
  const edges=new Map()
  for(let i=0;i<position.count;i+=3){
   assert.ok(new Vector3().fromBufferAttribute(normal,i).length()>.99)
   const vertices=[0,1,2].map(j=>new Vector3().fromBufferAttribute(position,i+j).toArray().join(','))
   for(let j=0;j<3;j++){
    const a=vertices[j],b=vertices[(j+1)%3]
    const key=a<b?a+'|'+b:b+'|'+a
    edges.set(key,(edges.get(key)??0)+(a<b?1:-1))
   }
  }
  assert.ok([...edges.values()].every(v=>v===0))
 }
})

test('Rock detail is bounded, anchored to the terrain and clear of the mountain road',()=>{
 const data=readFileSync(new URL('../docs/jily-relief.bin',import.meta.url))
 const {surface,geometry}=mountainTerrain(Uint8Array.from(data).buffer)
 const view=new PerspectiveCamera(),scene=new Scene()
 const update=crags(scene,surface)
 const before=geometry.attributes.position.array.slice()
 const [x,z]=bermamytLine.at(-1)
 view.position.set(x,surface(x,z)+80,z)
 update(view,'summer')
 const m=new Matrix4(),point=new Vector3()
 const meshes=scene.children
 assert.ok(meshes.every(mesh=>mesh.visible&&mesh.count>0))
 assert.ok(meshes.reduce((n,mesh)=>n+mesh.count,0)<=850)
 for(const mesh of meshes)for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,m)
  const [u,y,v]=m.elements.slice(12,15)
  assert.ok(m.elements.every(Number.isFinite))
  assert.ok(Math.abs(y+.18-surface(u,v))<.001)
  assert.ok(!roadAt(u,v,18,true))
  // The base must intersect the sampled slope, including across DEM seams.
  const p=mesh.geometry.attributes.position
  let below=false,above=false
  for(let j=0;j<p.count;j++){
   point.fromBufferAttribute(p,j).applyMatrix4(m)
   const gap=point.y-surface(point.x,point.z)
   below||=gap<0
   above||=gap>0
   assert.ok(Math.hypot(point.x-u,point.z-v)<12)
  }
  assert.ok(below&&above)
 }
 assert.deepEqual(geometry.attributes.position.array,before)
 view.position.y+=1100
 update(view,'summer')
 assert.ok(meshes.every(mesh=>!mesh.visible))
 view.position.set(0,0,0)
 update(view,'summer')
 assert.ok(meshes.every(mesh=>!mesh.visible))
})

test('Three profiles share a single desktop or mobile budget on long slopes',()=>{
 const view=new PerspectiveCamera()
 view.position.set(-42000,2100,35000)
 for(const compact of [true,false]){
  const scene=new Scene()
  const update=crags(scene,(x,z)=>2000+1.4*(x+42000),compact)
  update(view,'summer')
  const count=scene.children.reduce((n,mesh)=>n+mesh.count,0)
  assert.equal(count,compact?220:850)
  const versions=scene.children.map(mesh=>mesh.instanceMatrix.version)
  update(view,'summer')
  assert.deepEqual(scene.children.map(mesh=>mesh.instanceMatrix.version),versions)
  update(view,'winter')
  assert.ok(scene.children.every((mesh,i)=>mesh.instanceMatrix.version>versions[i]))
 }
})
