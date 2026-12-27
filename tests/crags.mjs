import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Matrix4} from '../docs/three.module.min.js'
import {crags} from '../docs/crags.js'
import {mountainTerrain} from '../docs/jilyTerrain.js'
import {roadAt} from '../docs/jily.js'
import {bermamytLine} from '../docs/bermamyt-road.js'

test('Rock detail is bounded, anchored to the terrain and clear of the mountain road',()=>{
 const data=readFileSync(new URL('../docs/jily-relief.bin',import.meta.url))
 const {surface,geometry}=mountainTerrain(Uint8Array.from(data).buffer)
 const view=new PerspectiveCamera(),scene=new Scene()
 const update=crags(scene,surface),mesh=scene.children[0]
 const before=geometry.attributes.position.array.slice()
 const [x,z]=bermamytLine.at(-1)
 view.position.set(x,surface(x,z)+80,z)
 update(view,'summer')
 assert.ok(mesh.visible&&mesh.count>0&&mesh.count<=850)
 const m=new Matrix4()
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,m)
  const [u,y,v]=m.elements.slice(12,15)
  assert.ok(m.elements.every(Number.isFinite))
  assert.ok(Math.abs(y+.18-surface(u,v))<.001)
  assert.ok(!roadAt(u,v,18,true))
 }
 assert.deepEqual(geometry.attributes.position.array,before)
 view.position.y+=1100
 update(view,'summer')
 assert.equal(mesh.visible,false)
 view.position.set(0,0,0)
 update(view,'summer')
 assert.equal(mesh.visible,false)
})
