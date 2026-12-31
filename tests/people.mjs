import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {castSize,decodePerson,personAsset,women} from '../docs/people-models.js'
import {clipNames} from '../docs/people-motion.js'

const file=(i,e)=>new URL('../docs/people-assets/'+String(i).padStart(2,'0')+e,import.meta.url)
const cast=Array.from({length:castSize},(_,i)=>{
 const b=gunzipSync(readFileSync(file(i+1,'.bin.gz')))
 return decodePerson(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))
})
// Applies one stored pose to the mesh, the way the shader does.
function skin(asset,clip,frame){
 const {position,joints,weights}=asset.attributes,m=asset.poses.image.data,row=(asset.clips[clip].start+frame)*22*16,out=[]
 for(let i=0;i<position.count;i++){
  const p=[0,0,0],[x,y,z]=[position.getX(i),position.getY(i),position.getZ(i)]
  for(let k=0;k<4;k++){
   const w=weights.array[i*4+k]/255;if(!w)continue
   const o=row+joints.array[i*4+k]*16
   for(let c=0;c<3;c++)p[c]+=w*(m[o+c]*x+m[o+4+c]*y+m[o+8+c]*z+m[o+12+c])
  }
  out.push(p)
 }
 return out
}
test('every person is light, complete and has a texture',()=>{
 let bytes=0
 for(const [i,p] of cast.entries()){
  assert.ok(existsSync(file(i+1,'.webp')));bytes+=readFileSync(file(i+1,'.webp')).length+readFileSync(file(i+1,'.bin.gz')).length
  assert.ok(p.near.length<=4900*3&&p.far.length<=900*3)
  assert.ok(p.info.height>1.65&&p.info.height<1.9)
  assert.equal(p.info.name.includes('_F_'),i<women)
 }
 assert.ok(bytes<1.6e6,String(bytes))
})
test('feet meet the ground, planted feet do not slide and loops close',()=>{
 for(const [i,p] of cast.entries()){
  const t=performance.now(),asset=personAsset(p,i<women),spent=performance.now()-t
  assert.ok(spent<250,'poses '+spent)
  assert.ok(asset.poses.image.data.every(Number.isFinite))
  for(const clip of clipNames)assert.ok(asset.clips[clip],clip)
  for(const clip of ['walk','idle','lead','kidWalk'])for(let f=0;f<asset.clips[clip].count;f+=3){
   const low=Math.min(...skin(asset,clip,f).map(q=>q[1]))
   assert.ok(low>-.045&&low<.035,p.info.name+' '+clip+f+' '+low.toFixed(3))
  }
  const m=asset.poses.image.data,{start,count}=asset.clips.walk,rest=p.info.rest[16]
  const ankle=f=>{const o=(start+f%count)*22*16+16*16;return [0,1,2].map(c=>m[o+c]*rest[0]+m[o+4+c]*rest[1]+m[o+8+c]*rest[2]+m[o+12+c])}
  // Mid-stance: the ankle moves back by exactly the distance walked.
  for(let f=3;f<8;f++)assert.ok(Math.abs(ankle(f)[2]-ankle(f+1)[2]-asset.stride/count)<.012,p.info.name+' '+f)
  for(let f=0;f<count;f++)assert.ok(Math.hypot(...ankle(f).map((x,c)=>x-ankle(f+1)[c]))<.22)
 }
})
