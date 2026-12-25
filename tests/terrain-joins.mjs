import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {clampMap,inMap} from '../docs/jily.js'
import {mountainTerrain} from '../docs/jilyTerrain.js'
import {maraTerrain} from '../docs/mara-terrain.js'
import {resortTerrain} from '../docs/resort-terrain.js'
import {gumTerrain} from '../docs/gum.js'
import {elbrusTerrain} from '../docs/elbrus.js'
import {joinSurveys} from '../docs/terrain-joins.js'
import {dombayStops} from '../docs/resort-roads.js'
import {dombayLine} from '../docs/resort-data.js'

test('A saved view in the Teberda valley stays in its own survey',()=>{
 for(const [index,,,,,point] of dombayStops){
  const [x,z]=point??dombayLine[index]
  assert.ok(inMap(x,z))
  assert.deepEqual(clampMap(x,z),[x,z])
 }
 assert.deepEqual(clampMap(-65094,14365),[-65094,14365])
})

test('Shared DEM edges are joined in metres, with no change at the summits',()=>{
 const load=name=>Uint8Array.from(readFileSync(new URL('../docs/'+name+'.bin',import.meta.url))).buffer
 const highlands=mountainTerrain(load('jily-relief'))
 const elbrus=elbrusTerrain(load('elbrus-height'))
 const gum=gumTerrain(load('gum-relief'))
 const mara=maraTerrain(load('mara-relief'))
 const resorts=resortTerrain(load('resort-relief'))
 const peak=elbrus.surface(-22620,60840)
 const road=mara.surface(-65094,14365,true)
 joinSurveys({highlands,elbrus,gum,mara,resorts})
 assert.equal(elbrus.surface(-22620,60840),peak)
 assert.equal(mara.surface(-65094,14365,true),road)
 for(const [first,second,start,end,z,limit] of [
  [mara,resorts,-70000,-56000,7000,.1],[mara,resorts,-70000,-56000,18000,.1],
  [gum,highlands,-32120,-12000,18000,60],[highlands,elbrus,-32120,-2360,54000,60]
 ]){
  for(let x=start;x<=end;x+=20){
   const a=first.surface(x,z,true),b=second.surface(x,z,true)
   assert.ok(Number.isFinite(a)&&Number.isFinite(b),'Missing height at '+x+', '+z)
   assert.ok(Math.abs(a-b)<limit,'Terrain seam at '+x+', '+z)
  }
 }
})
