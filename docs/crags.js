import * as T from './three.module.min.js'
import {roadAt} from './jily.js?v=35'

const {cos,sin,hypot,floor,fround,PI}=Math
const {smoothstep}=T.MathUtils

// Broken beds of rock. Different widths, inclinations and offsets break
// up the outline; repeated vertices keep the discontinuities at the joints.
export function outcrop(){
 const points=[],colors=[]
 const rim=[1,.85,.97,.77,1,.94,.76]
 const levels=[[-.84,.92,0],[-.13,1,.04],[.14,.83,-.08],[.43,.62,-.19]]
 const rings=levels.map(([y,r,offset],j)=>rim.map((w,i)=>{
  const a=2*PI*i/rim.length
  return [r*w*cos(a)+offset,y+.08*sin(i*2.4+j*.61),r*w*sin(a)]
 }))
 function face(a,b,c,shade){
  points.push(...a,...b,...c)
  for(let i=0;i<3;i++)colors.push(shade,shade,shade)
 }
 for(let i=0;i<rim.length;i++){
  const next=(i+1)%rim.length
  for(let j=1;j<rings.length;j++){
   const a=rings[j-1][i],b=rings[j-1][next],c=rings[j][next],d=rings[j][i]
   const shade=[.69,.83,.63,.95][j]+.045*cos(i*3.1)
   face(a,c,b,shade);face(a,d,c,shade)
  }
  face(rings[3][i],[.03,.51,.04],rings[3][next],1.08)
  face(rings[0][i],rings[0][next],[0,-.89,0],.55)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

function noise(i,j){
 const n=sin(i*12.9898+j*78.233)*43758.5453
 return n-floor(n)
}

function nearRoad(x,z){
 // Road sections are indexed in 100 m cells. A sample near the cell
 // boundary can also overlap a shoulder in the adjacent cell.
 const u=x-floor(x/100)*100,v=z-floor(z/100)*100
 const dx=u<18?-18:u>82?18:0,dz=v<18?-18:v>82?18:0
 return roadAt(x,z,18,true)||dx&&roadAt(x+dx,z,18,true)||
  dz&&roadAt(x,z+dz,18,true)||dx&&dz&&roadAt(x+dx,z+dz,18,true)
}

// Visual detail only. Keep the measured mesh, especially its seams and
// road grades, as the sole surface used by all movement and height queries.
export function crags(scene,height,compact=false){
 const spacing=compact?34:23,radius=compact?450:680,capacity=compact?220:850
 const mesh=new T.InstancedMesh(outcrop(),new T.MeshLambertMaterial({vertexColors:true}),capacity)
 mesh.name='Скальные выходы'
 mesh.count=0
 mesh.visible=false
 mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const block=new T.Object3D(),normal=new T.Vector3(),up=new T.Vector3(0,1,0)
 const stone=new T.Color(),snow=new T.Color('#dbe3e6')
 let lastX=Infinity,lastZ=Infinity,lastSeason
 return (camera,season)=>{
  const {x,y,z}=camera.position
  // In town use only the surveyed cliffs. High views use the original DEM.
  if((x> -12000&&z<7000)||y-height(x,z)>radius){
   mesh.visible=false
   return
  }
  mesh.visible=true
  if(lastSeason===season&&hypot(x-lastX,z-lastZ)<spacing*2.5)return
  lastX=x;lastZ=z;lastSeason=season
  mesh.count=0
  const minX=floor((x-radius)/spacing),maxX=floor((x+radius)/spacing)
  const minZ=floor((z-radius)/spacing),maxZ=floor((z+radius)/spacing)
  for(let i=minX;i<=maxX;i++)for(let j=minZ;j<=maxZ;j++){
   const seed=noise(i,j)
   const u=fround(spacing*(i+.15+.7*seed)),v=fround(spacing*(j+.15+.7*noise(j,i)))
   const distance=hypot(u-x,v-z)
   if(distance>=radius||seed<.32||mesh.count===capacity)continue
   const h=height(u,v)
   if(!Number.isFinite(h)||h<360)continue
   const dx=(height(u+8,v)-height(u-8,v))/16
   const dz=(height(u,v+8)-height(u,v-8))/16
   const slope=hypot(dx,dz)
   if(!(slope>.56&&slope<3.2)||nearRoad(u,v))continue
   // Sparse, broken ribs instead of a uniform cover of loose stones.
   const band=sin(u*.017+v*.011+h*.065)+.54*cos(v*.026-u*.022)
   if(band<-.25&&slope<1.1)continue
   const scale=(1-smoothstep(distance,radius*.68,radius))*(.65+.35*smoothstep(slope,.56,1.2))
   if(scale<.12)continue
   const width=scale*(3.2+5.3*seed),depth=width*(.41+.39*noise(i+31,j))
   const snowline=season==='winter'?1050:season==='spring'?2050:2760
   stone.set(h>1850?'#716d6a':'#897962').multiplyScalar(.8+.31*noise(i,j+12))
   stone.lerp(snow,smoothstep(h+band*160,snowline,snowline+660)*.74)
   normal.set(-dx,1,-dz).normalize()
   block.quaternion.setFromUnitVectors(up,normal)
   block.rotateY(Math.atan2(dx,dz)+.64*(seed-.5))
   block.position.set(u,h-.18,v)
   block.scale.set(width,depth*.94,depth)
   block.updateMatrix()
   mesh.setMatrixAt(mesh.count,block.matrix)
   mesh.setColorAt(mesh.count++,stone)
  }
  mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
}
