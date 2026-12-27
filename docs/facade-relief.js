import * as T from './three.module.min.js'

// The wall atlas is still the fallback at distance. A single instance covers
// a whole window, including its reveal, trim, mullion and projecting sill.
function profile(build){
 const box=new T.BoxGeometry()
 const position=[],normal=[],color=[],index=[]
 const vertices=box.attributes.position,faces=box.attributes.normal
 const normalVector=new T.Vector3()
 function strip(x,y,z,w,h,d,tint,fall=0){
  const shade=new T.Color(tint)
  // The back face is flush with the wall and is never visible.
  for(let side=0;side<5;side++){
   const start=position.length/3
   for(let j=0;j<4;j++){
    const i=side*4+j
    const depth=vertices.getZ(i)
    position.push(x+w*vertices.getX(i),y+h*vertices.getY(i)-depth*fall,z+d*depth)
    normalVector.fromBufferAttribute(faces,i)
    normalVector.z+=normalVector.y*fall/d
    normal.push(...normalVector.normalize())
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
  strip(side*19/64,2/64,.045,2/64,36/64,.09,trim)
  strip(side*17.5/64,3/64,.027,1/64,32/64,.054,'#a9a299')
 }
 strip(0,21/64,.05,40/64,2/64,.1,trim)
 strip(0,3.5/64,.031,2/64,29/64,.062,trim)
 strip(0,-15/64,.06,44/64,4/64,.12,'#c8c1b2')
 // The sill falls towards the street and has a thin folded edge.
 strip(0,-14/64,.098,46/64,1.5/64,.196,'#ede7da',.012)
 strip(0,-15/64,.19,46/64,1.5/64,.012,'#c7bcab')
}

function cornice(strip){
 strip(0,-.17,.053,1,.17,.106,'#cac0ac')
 strip(0,-.06,.109,1,.12,.218,'#ece4d4')
}

function plinth(strip){
 // Carry the band below the facade datum to overlap the foundation.
 strip(0,-.13,.038,1,.66,.076,'#9e978c')
 strip(0,.22,.052,1,.06,.104,'#c6bcb0',.028)
}

function downpipe(){
 // A six-sided pipe with a wider socket under the gutter and a flared outlet.
 // Heights are fractions of the wall height. The diameter stays in metres.
 const section=[[0,.064],[.022,.058],[.028,.048],[.95,.048],[.95,.061],[.99,.061]]
 const points=[],indices=[]
 for(const [y,r] of section){
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3
   points.push(r*Math.cos(a),y,.15+r*Math.sin(a))
  }
 }
 for(let k=1;k<section.length;k++){
  for(let i=0;i<6;i++){
   const a=(k-1)*6+i,b=(k-1)*6+(i+1)%6
   indices.push(a,a+6,b,b,a+6,b+6)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 const tint=new T.Color('#7d8384')
 const colors=[]
 for(let i=0;i<points.length;i+=3)colors.push(tint.r,tint.g,tint.b)
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}

const cellSize=96
const cell=(x,z)=>Math.floor(x/cellSize)*4096+Math.floor(z/cellSize)
const layers=['private','apart','public','other','hotel','spa']

export function facadeRelief(scene,compact=false,ground,road){
 const cells=new Map()
 const material=new T.MeshLambertMaterial({vertexColors:true})
 function batch(geometry,capacity){
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  mesh.frustumCulled=false
  mesh.receiveShadow=true
  scene.add(mesh)
  return mesh
 }
 const frames=batch(profile(windowFrame),compact?360:1080)
 const eaves=batch(profile(cornice),compact?150:400)
 const bases=batch(profile(plinth),compact?36:104)
 const drains=batch(downpipe(),compact?36:104)
 const meshes=[frames,eaves,bases,drains]
 const streetRange=compact?42:72
 const radius=compact?160:260,windowRange=compact?98:155
 const frustum=new T.Frustum(),projection=new T.Matrix4(),last=new T.Matrix4()
 const sphere=new T.Sphere(),matrix=new T.Matrix4(),walls=[]
 let previous=-1,building=-1,side=1

 function add(id,kind,points,edge,base,top,floors,bays){
  // The city mesh cuts openings through these buildings. A trim across
  // the entire edge would close a passage under the upper floors.
  if(id===1655||id===3572||id===2684&&edge>=5&&edge<=11&&edge!==8)return
  if(!bays||floors<1||kind==='other'&&floors<2)return
  if(id!==building){
   building=id
   side=T.ShapeUtils.area(points)>0?-1:1
  }
  const p=points[edge],q=points[(edge+1)%points.length]
  const x=(p.x+q.x)/2,z=(p.y+q.y)/2,length=p.distanceTo(q)
  if(!length)return
  const dx=side*(q.x-p.x)/length,dz=side*(q.y-p.y)/length
  const key=cell(x,z)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push({x,z,dx,dz,length,base,top,floors,bays,kind})
 }

 function place(mesh,wall,x,y,z,width,height,rise=0){
  const {dx,dz}=wall
  matrix.set(dx*width,0,-dz,x,rise,height,0,y,dz*width,0,dx,z,0,0,0,1)
  mesh.setMatrixAt(mesh.count++,matrix)
 }

 // Sample the actual triangulated surface only when an edge first comes
 // into view. The same samples can be reused throughout the walk.
 function foundation(wall){
  const {x,z,dx,dz,length,base,top,floors}=wall
  const count=Math.ceil(length),step=length/count
  const samples=[]
  // Never cover the bottom of the first window on the uphill side.
  const limit=base+(top-base)*.15/floors-.26
  for(let i=0;i<=count;i++){
   const offset=i*step-length/2
   const u=x+offset*dx,v=z+offset*dz
   // The carriageway index already includes a shoulder. Test the outer
   // face as well, including the outlet of the pipe, not just the centre.
   if(road?.(u,v)||road?.(u-.22*dz,v+.22*dx))return []
   const grade=ground?ground(u-.08*dz,v+.08*dx):base
   if(!Number.isFinite(grade))return []
   samples.push(Math.min(grade,limit))
  }
  // Keep one strip on a straight grade. Break it at changes of slope so
  // the cap follows the ground and the lower edge stays embedded.
  const strips=[]
  let start=0
  function addStrip(end){
   strips.push({
    offset:(start+end)*step/2-length/2,
    width:(end-start)*step,
    y:(samples[start]+samples[end])/2,
    rise:samples[end]-samples[start]
   })
   start=end
  }
  for(let end=2;end<=count;end++){
   const pitch=(samples[end]-samples[start])/(end-start)
   for(let i=start+1;i<end;i++){
    if(Math.abs(samples[i]-samples[start]-pitch*(i-start))<=.07)continue
    addStrip(end-1)
    break
   }
  }
  addStrip(count)
  return strips
 }

 function update(camera,on){
  camera.updateMatrixWorld()
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  let mask=0
  if(on.houses)for(let i=0;i<layers.length;i++)if(on[layers[i]])mask|=1<<i
  if(previous===mask&&last.equals(projection))return
  previous=mask
  last.copy(projection)
  for(const mesh of meshes)mesh.count=0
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
   if(distance<=streetRange&&bases.count<bases.instanceMatrix.count){
    wall.foundation??=foundation(wall)
    for(const {offset,width,y,rise} of wall.foundation){
     if(bases.count===bases.instanceMatrix.count)break
     place(bases,wall,x+dx*offset,y,z+dz*offset,width,1,rise)
    }
    // Keep the pipe inside the space between the corner and the first jamb.
    if(wall.foundation.length&&length/bays>=2.6&&top-base<=15){
     const offset=.23-length/2,u=x+dx*offset,v=z+dz*offset
     const y=ground?ground(u-.15*dz,v+.15*dx):base
     if(Number.isFinite(y)&&top-y>.3)place(drains,wall,u,y,v,1,top-y)
    }
   }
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
  for(const mesh of meshes)if(mesh.count){
   mesh.instanceMatrix.clearUpdateRanges()
   mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 return {add,update}
}
