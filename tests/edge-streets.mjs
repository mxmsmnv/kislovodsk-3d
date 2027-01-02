import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {edgeStreets,edgeMesh,cityEdge} from '../docs/edge-streets.js'

const roads=JSON.parse(readFileSync(new URL('../docs/map.json',import.meta.url))).r
const pieces=edgeStreets(roads)

test('улицы Подкумка нарисованы между городом и трассой',()=>{
 for(const id of [855,2028,2030,860,861]){
  const [,,line]=roads[id]
  const keys=new Set(pieces.map(p=>p.slice(0,4).join()))
  let found=0
  for(let i=2;i<line.length;i+=2)if(keys.has(line.slice(i-2,i+2).join()))found++
  assert.ok(found>0,roads[id][1]+' '+id)
 }
 // Железнодорожная и Солнечная уже есть в съёмке трассы.
 for(const id of [844,858]){
  const line=roads[id][2],own=new Set()
  for(let i=2;i<line.length;i+=2)own.add(line.slice(i-2,i+2).join())
  assert.ok(!pieces.some(p=>own.has(p.slice(0,4).join())),roads[id][1])
 }
 for(const [x,z,u,v] of pieces)assert.ok(cityEdge(x,z)&&cityEdge(u,v))
})

test('полоса лежит на поверхности по всей ширине и смотрит вверх',()=>{
 const slope=(x,z)=>.12*x-.07*z
 const mesh=edgeMesh(pieces,slope),{position,normal}=mesh.geometry.attributes
 for(let i=0;i<position.count;i++){
  const lift=position.getY(i)-slope(position.getX(i),position.getZ(i))
  assert.ok(lift>-.3&&lift<.2)
 }
 const {index}=mesh.geometry
 const at=i=>[position.getX(index.getX(i)),position.getZ(index.getX(i))]
 let up=0
 for(let i=0;i<index.count;i+=3){
  const [a,b,c]=[at(i),at(i+1),at(i+2)]
  if((b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])>0)up++
 }
 assert.equal(up,index.count/3)
 assert.ok(normal.count===position.count&&position.count<60000)
})
