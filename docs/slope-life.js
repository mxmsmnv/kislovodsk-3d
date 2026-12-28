import * as T from './three.module.min.js'
import {inHighlands,inGum,roadAt} from './jily.js?v=35'
import {inElbrus} from './elbrus-places.js?v=4'
import {hillsideFir,resortPlantBlocked} from './resort-life.js?v=11'

// Reuse the same local population as the camera moves. The seed comes
// from the terrain cell, so returning to it restores the same vegetation.
export function slopeLife(scene,height,mobile){
 const side=mobile?13:19,capacity=side*side
 const object=new T.Object3D(),tint=new T.Color()
 const fir=hillsideFir()
 const trees=new T.InstancedMesh(fir,new T.MeshLambertMaterial({vertexColors:true}),capacity)
 trees.name='Горные ели · склоны'
 // Only the upper faces collect snow. Keep the exposed bark and shaded
 // undersides intact when the season changes without moving the trees.
 const {color,normal,position}=fir.attributes
 const summer=color.array.slice(),snow=new T.Color('#e0e9e8')
 let snowCover=false
 function setSnow(winter){
  if(snowCover===winter)return
  snowCover=winter
  color.array.set(summer)
  if(winter)for(let i=0;i<color.count;i++){
   if(position.getY(i)<.28||normal.getY(i)<.3)continue
   tint.fromBufferAttribute(color,i).lerp(snow,.85*normal.getY(i))
   color.setXYZ(i,tint.r,tint.g,tint.b)
  }
  color.needsUpdate=true
 }
 const shrubs=new T.InstancedMesh(new T.IcosahedronGeometry(.5,0),new T.MeshLambertMaterial(),capacity)
 const flowers=new T.InstancedMesh(new T.IcosahedronGeometry(.5,0),new T.MeshLambertMaterial(),capacity*4)
 const layers=[trees,shrubs,flowers]
 for(const mesh of layers){
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.count=0
  scene.add(mesh)
 }
 function put(mesh,x,y,z,w,h,color,angle=0){
  object.position.set(x,y,z)
  object.scale.set(w,h,w)
  object.rotation.y=angle
  object.updateMatrix()
  mesh.setMatrixAt(mesh.count,object.matrix)
  mesh.setColorAt(mesh.count++,tint.set(color))
 }
 let last=''
 return (cam,season,enabled)=>{
  const {x,z,y}=cam.position
  const visible=enabled&&(inHighlands(x,z)||inGum(x,z)||inElbrus(x,z))&&y-height(x,z)<1150
  for(const mesh of layers)mesh.visible=visible&&mesh.count>0
  if(!visible)return
  const i=Math.round(x/75),j=Math.round(z/75)
  const key=i+','+j+season
  if(key===last)return
  last=key
  for(const mesh of layers)mesh.count=0
  const winter=season==='winter',fall=season==='fall'
  setSnow(winter)
  for(let a=i-side/2+.5;a<i+side/2;a++){
   for(let b=j-side/2+.5;b<j+side/2;b++){
    const seed=Math.imul(a,7717)^Math.imul(b,491)
    const u=a*75+29*Math.sin(seed*23),v=b*75+29*Math.cos(seed*7)
    if(roadAt(u,v,24,true)||resortPlantBlocked(u,v))continue
    const h=height(u,v)
    if(!Number.isFinite(h)||h>1520)continue
    const dx=height(u+3,v)-height(u-3,v),dz=height(u,v+3)-height(u,v-3)
    if(!Number.isFinite(dx+dz)||Math.hypot(dx,dz)>5.4)continue
    const cover=Math.sin(u*.009+Math.cos(v*.023))+Math.cos(v*.012)
    const size=.55+.45*Math.abs(Math.sin(seed))
    if(h<1230&&cover>.5){
     const green=fall&&seed%3===0?'#f3c68d':winter?'#ffffff':'#dce6d6'
     put(trees,u,h,v,12*size,11.4*size,green,seed*2.4)
    }else{
     put(shrubs,u,h+.31,v,2.2*size,1.2*size,winter?'#cbdbdd':fall?'#a87035':'#70833c')
     if(!winter&&!fall&&Math.hypot(u-x,v-z)<250){
      for(let k=0;k<4;k++){
       const s=u+Math.sin(seed+k)*1.7,t=v+Math.cos(seed+k)*1.7
       const y=height(s,t)
       if(Number.isFinite(y))put(flowers,s,y+.19,t,.22,.36,k%2?'#ffcd39':'#df96b2')
      }
     }
    }
   }
  }
  for(const mesh of layers){
   mesh.visible=mesh.count>0
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
}
