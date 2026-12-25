import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resortTerrain} from '../docs/resort-terrain.js'
import {resortLakes} from '../docs/resort-data.js'
import {elbrusTerrain,valleyRibbon} from '../docs/elbrus.js'
import {elbrusBounds,registerElbrus} from '../docs/elbrus-places.js'
import {valleyPaths} from '../docs/elbrus-sites.js'
import {registerJily} from '../docs/jily.js'
import {registerResortFeatures} from '../docs/resort-features.js'

const bytes=name=>Uint8Array.from(readFileSync(new URL('../docs/'+name,import.meta.url))).buffer
const resort=resortTerrain(bytes('resort-relief.bin'))
const elbrus=elbrusTerrain(bytes('elbrus-height.bin'))

test('Kara-Kyol shoreline stays below the water surface',()=>{
 for(const [name,level,outline] of resortLakes){
  for(const [x,z] of outline)assert.ok(resort.surface(x,z,true)+880<level,name)
 }
})

test('Baksan paths terminate at the survey boundary with finite geometry',()=>{
 let reachedEdge=false
 for(const [kind,line] of valleyPaths){
  const geometry=valleyRibbon(line,elbrus.surface,kind==='river'?8:4,kind==='river')
  if(!geometry)continue
  const pos=geometry.getAttribute('position')
  assert.ok(pos.array.every(Number.isFinite))
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i)
   assert.ok(Number.isFinite(elbrus.surface(x,z)))
   if(x===elbrusBounds.east)reachedEdge=true
  }
 }
 assert.ok(reachedEdge)
})

test('Valley landmarks are indexed in both views and have surveyed heights',()=>{
 const atlas={keys:new Map(),index:new Map(),records:[]},places=[]
 registerJily(places,atlas)
 registerElbrus(places,atlas)
 const start=places.length
 registerResortFeatures(places,atlas,true,true)
 const flat=[]
 registerResortFeatures(flat,null,true,true)
 assert.ok(flat.length>0)
 for(const [i,[name,x,z]] of flat.entries()){
  const rec=atlas.index.get(start+i)
  assert.equal(rec.n,name)
  assert.equal(atlas.keys.get(rec.code),rec)
  const terrain=rec.code.startsWith('elbrus-')?elbrus:resort
  assert.ok(Number.isFinite(terrain.surface(x,z,true)),name)
 }
 assert.match(atlas.keys.get('dombay-4275').description,/1,9 км/)
})
