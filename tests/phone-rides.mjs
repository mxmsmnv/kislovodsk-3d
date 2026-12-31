import test from 'node:test'
import assert from 'node:assert/strict'
import {phoneDetail} from '../docs/special-rides.js'

const triangles=body=>{
 let sum=0
 body.traverse(o=>{if(o.isMesh)sum+=(o.geometry.index??o.geometry.attributes.position).count/3*(o.isInstancedMesh?o.count:1)})
 return sum
}
for(const id of ['monster','razor','vespa','taxi406','fell','ember'])test('A phone gets a light '+id,async()=>{
 const {body}=(await import('../docs/'+id+'.js'))[id](phoneDetail)
 const n=triangles(body)
 console.log(id,Math.round(n/1000)+'k')
 assert.ok(n<800000,n+' triangles')
})
