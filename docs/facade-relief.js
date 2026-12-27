import * as T from './three.module.min.js'

// The wall atlas is still the fallback at distance. A single instance covers
// a whole window, including its reveal, trim, mullion and projecting sill.
function profile(build){
 const box=new T.BoxGeometry()
 const position=[],normal=[],color=[],index=[]
 const vertices=box.attributes.position,faces=box.attributes.normal
 function strip(x,y,z,w,h,d,tint){
  const shade=new T.Color(tint)
  // The back face is flush with the wall and is never visible.
  for(let side=0;side<5;side++){
   const start=position.length/3
   for(let j=0;j<4;j++){
    const i=side*4+j
    position.push(x+w*vertices.getX(i),y+h*vertices.getY(i),z+d*vertices.getZ(i))
    normal.push(faces.getX(i),faces.getY(i),faces.getZ(i))
    color.push(shade.r,shade.g,shade.b)
   }
   index.push(start,start+2,start+1,start+2,start+3,start+1)
  }
 }
 build(strip)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setIndex(index)
 return g
}

function windowFrame(strip){
 // Each window occupies a 64 × 64 cell. Atlas rows run down from the top.
 const trim='#e5e2d7'
 for(const side of [-1,1]){
  strip(side*19/64,2/64,.043,2/64,36/64,.086,trim)
 }
 strip(0,21/64,.041,40/64,2/64,.082,trim)
 strip(0,3.5/64,.031,2/64,29/64,.062,trim)
 strip(0,-15/64,.06,44/64,4/64,.12,'#c8c1b2')
 strip(0,-14/64,.098,46/64,2/64,.196,'#ede7da')
}

function cornice(strip){
 strip(0,-.17,.053,1,.17,.106,'#cac0ac')
 strip(0,-.06,.109,1,.12,.218,'#ece4d4')
}

const cellSize=96
const cell=(x,z)=>Math.floor(x/cellSize)*4096+Math.floor(z/cellSize)

export function facadeRelief(scene,compact=false){
 const cells=new Map()
 const material=new T.MeshLambertMaterial({vertexColors:true})
 function batch(build,capacity){
  const mesh=new T.InstancedMesh(profile(build),material,capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  mesh.frustumCulled=false
  mesh.receiveShadow=true
  scene.add(mesh)
  return mesh
 }
 const frames=batch(windowFrame,compact?360:1080)
 const eaves=batch(cornice,compact?150:400)
 const radius=compact?160:260,windowRange=compact?98:155
 const frustum=new T.Frustum(),projection=new T.Matrix4(),last=new T.Matrix4()
 const sphere=new T.Sphere(),matrix=new T.Matrix4(),walls=[]
 let previous=-1,building=-1,side=1

 function add(id,kind,points,edge,base,top,floors,bays){
  if(!bays||floors<1||kind==='other'&&floors<2)return
  if(id!==building){
   building=id
   side=T.ShapeUtils.area(points)>0?-1:1
  }
  const p=points[edge],q=points[(edge+1)%points.length]
  const x=(p.x+q.x)/2,z=(p.y+q.y)/2,length=p.distanceTo(q)
  const dx=side*(q.x-p.x)/length,dz=side*(q.y-p.y)/length
  const key=cell(x,z)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push({x,z,dx,dz,length,base,top,floors,bays,kind})
 }

 function place(mesh,wall,x,y,z,width,height){
  const {dx,dz}=wall
  matrix.set(dx*width,0,-dz,x,0,height,0,y,dz*width,0,dx,z,0,0,0,1)
  mesh.setMatrixAt(mesh.count++,matrix)
 }

 function update(camera,on){
  camera.updateMatrixWorld()
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const mask=on.houses?Number(on.private)+2*on.apart+4*on.public+8*on.other+16*on.hotel+32*on.spa:0
  if(previous===mask&&last.equals(projection))return
  previous=mask
  last.copy(projection)
  frames.count=eaves.count=0
  if(!mask)return
  walls.length=0
  frustum.setFromProjectionMatrix(projection)
  const eye=camera.position
  for(let x=eye.x-radius;x<=eye.x+radius+cellSize;x+=cellSize){
   for(let z=eye.z-radius;z<=eye.z+radius+cellSize;z+=cellSize){
    const group=cells.get(cell(x,z))
    if(!group)continue
    for(const wall of group){
     if(!on[wall.kind])continue
     const {x,z,dx,dz,base,top,length}=wall
     // Only the exposed face of the wall needs trim.
     if((eye.z-z)*dx-(eye.x-x)*dz<-.25)continue
     sphere.center.set(x,(base+top)/2,z)
     sphere.radius=Math.hypot(length,top-base)*.5+.3
     const distance=eye.distanceTo(sphere.center)-sphere.radius
     if(distance>radius||!frustum.intersectsSphere(sphere))continue
     wall.distance=distance
     walls.push(wall)
    }
   }
  }
  walls.sort((a,b)=>a.distance-b.distance)
  for(const wall of walls){
   const {x,z,dx,dz,base,top,length,floors,bays,distance}=wall
   if(eaves.count>=eaves.instanceMatrix.count)break
   place(eaves,wall,x,top,z,length+.2,1)
   if(distance>windowRange)continue
   const width=length/bays,height=(top-base)/floors
   for(let j=0;j<bays;j++){
    const offset=(j+.5-bays/2)*width
    for(let i=0;i<floors;i++){
     if(frames.count>=frames.instanceMatrix.count)break
     const y=base+(i+.5)*height
     sphere.center.set(x+offset*dx,y,z+offset*dz)
     sphere.radius=Math.hypot(width,height)*.5
     if(eye.distanceTo(sphere.center)>windowRange||!frustum.intersectsSphere(sphere))continue
     place(frames,wall,sphere.center.x,y,sphere.center.z,width,height)
    }
   }
  }
  for(const mesh of [frames,eaves])if(mesh.count){
   mesh.instanceMatrix.clearUpdateRanges()
   mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 return {add,update}
}
