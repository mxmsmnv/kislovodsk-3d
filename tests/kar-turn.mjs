import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roadGrade} from '../docs/jily.js'
import {maraLine,maraStreets} from '../docs/mara-data.js'
import {maraTerrain} from '../docs/mara-terrain.js'
import {vehicleSurface} from '../docs/walkTraffic.js'

const bytes=readFileSync(new URL('../docs/mara-relief.bin',import.meta.url))
const {surface}=maraTerrain(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
const ground=(x,z)=>roadGrade(x,z,surface(x,z,true))
const roads=[maraLine.slice(4270,4500),...maraStreets.filter(([name])=>name==='А-155'||name==='A-155').map(([, ,line])=>line)]
for(const line of roads){
 for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i]
  const length=Math.hypot(u-x,v-z)
  const dx=(u-x)/length,dz=(v-z)/length
  for(const lane of [-1.55,1.55]){
   let prev
   for(let d=0;d<=length;d+=.18){
    const pose=vehicleSurface(ground,x+dx*d+dz*lane,z+dz*d-dx*lane,dx,dz,4,1.8)
    assert.ok(Number.isFinite(pose.y))
    if(prev){
     assert.ok(Math.abs(pose.y-prev.y)<.15,'Sudden lift at '+x+', '+z)
     assert.ok(Math.abs(pose.slope-prev.slope)<.05,'Sudden change of pitch at '+x+', '+z)
    }
    prev=pose
   }
  }
 }
}
