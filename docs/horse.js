import * as T from './three.module.min.js'
import {mountainRoutes} from './jily.js?v=35'
import {t,distance} from './language.js?v=11'

// These are playable bridle paths in the simulation. Each follows a surveyed
// ridge, with a lateral offset that keeps the horse off the carriageway.
const trails=[
 ['bermamyt','Подъём на Бермамыт',1810,2025,35],
 ['gum','Луга Гум-Баши',6200,6500,-25],
 ['jily','Над долиной Хасаута',1545,1760,35]
]
const {clamp,smoothstep}=T.MathUtils
const {hypot,sin,cos,atan2}=Math

export function horseTrails(terrains){
 const routes=[]
 for(const [key,name,first,last,offset] of trails){
  const terrain=terrains[key]
  if(!terrain)continue
  const road=mountainRoutes.find(r=>r.prefix===key+'-').points
  const points=[]
  for(let i=first;i<=last;i+=4){
   const [x,z]=road[i],a=road[i-4],b=road[i+4]
   const dx=b[0]-a[0],dz=b[1]-a[1],d=hypot(dx,dz)
   if(d)points.push([x+offset*dz/d,z-offset*dx/d])
  }
  const parts=[]
  let length=0
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],size=hypot(b[0]-a[0],b[1]-a[1])
   if(size>0){parts.push({a,b,start:length,size});length+=size}
  }
  function at(metres,side=0){
   const s=clamp(metres,0,length)
   const {a,b,start,size}=parts.find(p=>s<=p.start+p.size)??parts.at(-1)
   const f=(s-start)/size
   const dx=b[0]-a[0],dz=b[1]-a[1]
   const x=a[0]+dx*f,z=a[1]+dz*f
   if(!side)return [x,z]
   // The averaged tangent keeps the two edges joined around bends.
   const left=at(s-4),right=at(s+4)
   const u=right[0]-left[0],v=right[1]-left[1],d=hypot(u,v)
   return [x+side*v/d,z-side*u/d]
  }
  function pose(metres,side,sign){
   const [x,z]=at(metres,side)
   const a=at(metres-5),b=at(metres+5)
   return {X:x,Z:z,yaw:atan2(sign*(a[0]-b[0]),sign*(a[1]-b[1]))}
  }
  routes.push({name,key,length,at,pose,points,ground:(x,z)=>terrain.surface(x,z,true)})
 }
 return routes
}

// A narrow, terrain-following strip and trail posts are visible only on the
// active route. The guide and the minimap share the same centre line.
export function drawTrail(scene,route){
 const group=new T.Group(),pos=[],index=[]
 const count=Math.ceil(route.length/2),colors=[]
 const color=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const soil=new T.Color(0xa39170)
 const geometry=new T.BufferGeometry()
 for(let i=0;i<=count;i++){
  const s=i*route.length/count
  for(const side of [-1.2,0,1.2]){
   const [x,z]=route.at(s,side*(1+.12*sin(s*.17)+.09*cos(s*.77)))
   pos.push(x,route.ground(x,z)+.11,z)
   const shade=.94+.07*sin(s*.23)+.08*cos(s*1.54+side)
   colors.push(soil.r*shade,soil.g*shade,soil.b*shade)
  }
  const k=i*3
  if(i)index.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2)
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(index);geometry.computeVertexNormals()
 group.add(new T.Mesh(geometry,color))
 const posts=Math.ceil(route.length/120)+1
 const post=new T.InstancedMesh(new T.BoxGeometry(.14,1.05,.14),new T.MeshLambertMaterial({color:0x664932}),posts)
 const mark=new T.InstancedMesh(new T.BoxGeometry(.16,.27,.16),new T.MeshLambertMaterial({color:0xffc336}),posts)
 const matrix=new T.Matrix4()
 for(let i=0;i<posts;i++){
  const [x,z]=route.at(i*route.length/(posts-1),-2.9)
  const y=route.ground(x,z)
  post.setMatrixAt(i,matrix.makeTranslation(x,y+.49,z))
  mark.setMatrixAt(i,matrix.makeTranslation(x,y+.85,z))
 }
 group.add(post,mark)
 const tufts=new T.InstancedMesh(new T.ConeGeometry(.32,.8,5),new T.MeshLambertMaterial(),count*2)
 const stones=new T.InstancedMesh(new T.DodecahedronGeometry(.5),new T.MeshLambertMaterial(),Math.ceil(count/5))
 const clump=new T.Object3D(),green=new T.Color(),rock=new T.Color()
 for(let i=0;i<count;i++){
  const s=i*route.length/count
  for(const k of [-1,1]){
   const [x,z]=route.at(s,k*(2.2+8*(.5+.5*sin(i*2.41+k))))
   const h=.16+.44*(.5+.5*sin(i*1.31+k))
   clump.position.set(x,route.ground(x,z)+h*.22,z)
   clump.scale.set(.65+h,h*1.25,.65+h)
   clump.rotation.set(.2*sin(i),i,.14*cos(i))
   clump.updateMatrix()
   const j=i*2+(k+1)/2
   tufts.setMatrixAt(j,clump.matrix)
   tufts.setColorAt(j,green.set([0x7c873a,0x8b9657,0x667037,0x98a060][j%4]))
  }
  if(i%5===0){
   const [x,z]=route.at(s,(i%2?1:-1)*(4+5*sin(i*.29)**2))
   clump.position.set(x,route.ground(x,z)+.14,z)
   clump.scale.set(1+sin(i*.8)**2,.52,1.3)
   clump.updateMatrix()
   stones.setMatrixAt(i/5,clump.matrix)
   stones.setColorAt(i/5,rock.set(i%2?0x948675:0x766e62))
  }
 }
 group.add(tufts,stones)
 scene.add(group)
 return ()=>{
  scene.remove(group)
  for(const mesh of group.children){
   mesh.geometry.dispose();mesh.material.dispose()
   if(mesh.isInstancedMesh)mesh.dispose()
  }
 }
}

export function horseRide({camera,pilot}){
 let route,along,side,sign,clock,stage,coat,turnFrom,auto=false
 const duration=1.65
 const position=()=>route.pose(along,side,sign)
 const update=()=>camera.write({...camera.read(),...position(),dist:60,pitch:0})
 const mount=()=>stage==='mount'?smoothstep(clock,0,duration):stage==='dismount'?1-smoothstep(clock,0,duration):1
 return {
  ground:true,
  prepare(trail,choice){
   route=trail;coat=choice
   along=side=clock=0;sign=1;stage='mount';auto=false
  },
  snapshot(){
   if(!route||stage==='done')return null
   // A reload during a turn settles facing the new direction.
   return {trail:route.key,coat,along,side,sign:stage==='turn'?-sign:sign}
  },
  resume(data,routes){
   const trail=routes.find(r=>r.key===data?.trail)
   if(!trail||![0,1,2].includes(data.coat)||![-1,1].includes(data.sign))return false
   if(!Number.isFinite(data.along)||data.along<0||data.along>trail.length||
      !Number.isFinite(data.side)||Math.abs(data.side)>2)return false
   route=trail;coat=data.coat
   along=data.along;side=data.side;sign=data.sign
   stage='ride';clock=0;auto=false
   return true
  },
  enter(){update()},
  get route(){return route},
  get coat(){return coat},
  get mount(){return stage==='done'?0:mount()},
  get stage(){return stage},
  get along(){return along},
  get auto(){return auto},
  toggleAuto(){
   if(stage==='ride'&&this.remaining>0)auto=!auto
  },
  get remaining(){return sign>0?route.length-along:along},
  onFoot(x,z){
   if(!route||stage!=='done')return false
   // Keep walking within the surveyed strip after dismounting.
   return route.points.some((p,i)=>{
    if(!i)return false
    const a=route.points[i-1],dx=p[0]-a[0],dz=p[1]-a[1]
    const f=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1)
    return hypot(x-a[0]-f*dx,z-a[1]-f*dz)<4.5
   })
  },
  get landing(){
   const {X,Z,yaw}=position()
   return {X:X-.84*cos(yaw),Z:Z+.84*sin(yaw),yaw}
  },
  reverse(){
   if(stage!=='ride')return
   turnFrom=camera.read().yaw
   stage='turn';clock=0;auto=false
  },
  dismount(){
   if(stage!=='ride')return
   stage='dismount';clock=0;auto=false
  },
  tick(dt){
   if(stage==='ride'&&auto){
    this.move({forward:dt,turn:0,dt})
    if(this.remaining===0)auto=false
    return true
   }
   if(stage==='ride'||stage==='done')return false
   clock+=dt
   if(stage==='turn'){
    camera.write({...camera.read(),yaw:turnFrom+Math.PI*smoothstep(clock,0,1.15)})
    if(clock>=1.15){sign*=-1;stage='ride';update()}
   }else if(clock>=duration)stage=stage==='mount'?'ride':'done'
   return true
  },
  move({forward,turn,dt,target}){
   if(stage!=='ride'||!dt)return
   if(target?.[1]<0){auto=false;return}
   if(auto&&target)forward=0
   const advance=Math.max(0,forward)*pilot.kph/3.6
   const next=clamp(along+sign*advance,0,route.length)
   const shift=clamp(turn*2.8,-1.75*dt,1.75*dt)
   side=clamp(side+sign*shift,-2,2)
   along=next
   update()
  }
 }
}

export function horsePanel(routes,start){
 const dialog=document.querySelector('#horseBriefing')
 const form=dialog.querySelector('form'),list=form.elements.trail
 const check=form.elements.confirm,button=form.querySelector('[type=submit]')
 const update=()=>{button.disabled=!check.checked||!list.value}
 form.onchange=update
 form.onsubmit=e=>{
  e.preventDefault()
  if(button.disabled)return
  const trail=routes.find(r=>r.key===list.value)
  if(!trail)return
  dialog.close()
  start(trail,Number(form.elements.coat.value))
 }
 dialog.querySelector('[data-close]').onclick=()=>dialog.close()
 return (x,z)=>{
  if(!routes.length){alert(t('Тропы недоступны'));return}
  form.reset()
  let nearest=Infinity
  list.replaceChildren()
  for(const route of routes){
   const [u,v]=route.at(0)
   list.add(new Option(t(route.name)+' · '+distance(route.length/1000,'км'),route.key))
   const d=hypot(x-u,z-v)
   if(d<nearest){nearest=d;list.value=route.key}
  }
  update()
  dialog.showModal()
 }
}
