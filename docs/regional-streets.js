import * as T from './three.module.min.js'
import {roadCells} from './road-cells.js?v=1'
import {onPhone} from './memory-diet.js?v=21329'

// Ribbons of the streets in street-data.js, draped over the visible ground.
const step=8,lift=.13,cell=1200
// Even stations along an axis, each with the direction across the street.
export function stations(points){
 const line=[]
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/step))
  for(let j=i===1?0:1;j<=n;j++)line.push([x+(u-x)*j/n,z+(v-z)*j/n])
 }
 return line.map(([x,z],i)=>{
  const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)]
  let dx=b[0]-a[0],dz=b[1]-a[1]
  const length=Math.hypot(dx,dz)||1
  dx/=length;dz/=length
  // Keep the full width through a bend.
  const c=i?[x-a[0],z-a[1]]:[dx,dz],turn=Math.abs(c[0]*dx+c[1]*dz)/(Math.hypot(...c)||1)
  const k=1/Math.max(.6,turn)
  return [x,z,-dz*k,dx*k]
 })
}
const asphalt=new T.Color('#58595b'),gravel=new T.Color('#b5a98f'),edge=new T.Color('#9f9379')
export function streetGeometry(pieces,ground){
 const position=[],shade=[],index=[]
 for(const {width,loose,points} of pieces){
  const w=width/2,top=loose?gravel:asphalt
  const rows=[[-w-.6,-.35,edge],[-w,lift,top],[w,lift,top],[w+.6,-.35,edge]]
  let joined=false
  for(const [x,z,nx,nz] of stations(points)){
   const level=rows.map(([d])=>ground(x+nx*d,z+nz*d))
   if(!level.every(Number.isFinite)){joined=false;continue}
   const base=position.length/3
   for(const [j,[d,y,color]] of rows.entries()){
    position.push(x+nx*d,level[j]+y,z+nz*d)
    shade.push(color.r,color.g,color.b)
    if(joined&&j){const p=base+j,q=p-4;index.push(q-1,q,p-1,q,p,p-1)}
   }
   joined=true
  }
 }
 if(!index.length)return null
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(shade,3))
 geometry.setIndex(index)
 geometry.computeVertexNormals()
 return geometry
}

// The ribbons follow the visible ground. Only the blocks around the camera
// exist on the graphics card, and one block is built at a time.
export function regionalStreets(scene,streets,ground,refresh,{radius=onPhone()?2600:5200}={}){
 const blocks=new Map(),contacts=roadCells(4096)
 for(const street of streets){
  const {points,width,name}=street
  let key,run
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i]
   const next=Math.floor((x+u)/2/cell)+','+Math.floor((z+v)/2/cell)
   if(next!==key){
    key=next
    run={...street,points:[points[i-1]]}
    if(!blocks.has(key))blocks.set(key,{x:(Math.floor((x+u)/2/cell)+.5)*cell,z:(Math.floor((z+v)/2/cell)+.5)*cell,pieces:[]})
    blocks.get(key).pieces.push(run)
   }
   run.points.push(points[i])
  }
  contacts.add(points,8,([x,z],[u,v])=>({x,z,dx:u-x,dz:v-z,length:(u-x)**2+(v-z)**2,width,name}))
 }
 const list=[...blocks.values()],group=new T.Group()
 const material=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4})
 group.name='Улицы городов и посёлков'
 scene.add(group)
 let waiting
 function measure(s,x,z){
  const t=s.length?Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/s.length)):0
  const a=s.x+s.dx*t,b=s.z+s.dz*t
  return {x:a,z:b,dx:s.dx,dz:s.dz,width:s.width,name:s.name,edge:Math.hypot(x-a,z-b)-s.width/2}
 }
 return {
  group,
  // The street under a wheel, with its surface height.
  at(x,z,extra=0){
   let hit
   for(const s of contacts.at(x,z)??[]){
    const m=measure(s,x,z)
    if(m.edge<=extra&&(!hit||m.edge<hit.edge))hit=m
   }
   if(hit)hit.y=ground(x,z)+lift
   return hit
  },
  nearest(x,z,limit){
   let hit
   for(const {points,width,name} of streets)for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[u,v]=points[i]
    if(Math.min(a,u)>x+limit||Math.max(a,u)<x-limit||Math.min(b,v)>z+limit||Math.max(b,v)<z-limit)continue
    const m=measure({x:a,z:b,dx:u-a,dz:v-b,length:(u-a)**2+(v-b)**2,width,name},x,z)
    if(m.edge<limit&&m.dx**2+m.dz**2>0&&(!hit||m.edge<hit.edge))hit=m
   }
   return hit
  },
  update(eye){
   let next,best=radius
   for(const block of list){
    const d=Math.hypot(block.x-eye.x,block.z-eye.z,Math.max(0,eye.y-(block.y??eye.y)))-cell*.7
    if(block.mesh){
     block.mesh.visible=d<radius
     if(d>radius+1500){
      group.remove(block.mesh);block.mesh.geometry.dispose();block.mesh=null
     }
    }else if(!block.empty&&d<best){best=d;next=block}
   }
   if(!next||waiting)return
   waiting=setTimeout(()=>{
    waiting=null
    next.y=ground(next.x,next.z)
    const geometry=streetGeometry(next.pieces,ground)
    if(!geometry){next.empty=true;refresh();return}
    next.mesh=new T.Mesh(geometry,material)
    next.mesh.name=group.name
    next.mesh.matrixAutoUpdate=false
    group.add(next.mesh)
    refresh()
   },0)
  }
 }
}
