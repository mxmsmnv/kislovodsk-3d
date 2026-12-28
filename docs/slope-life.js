import * as T from './three.module.min.js'
import {inHighlands,inGum,roadAt} from './jily.js?v=35'
import {inElbrus} from './elbrus-places.js?v=4'
import {hillsideFir,hillsideFirMaterial,resortPlantBlocked} from './resort-life.js?v=12'
import {gardenCrown,gardenMaterial} from './garden-crowns.js?v=6'

// A single mask of bent, tapered blades serves all three crossing sprays.
// Vary the direction and brightness within the clump, including its base.
function grassMask(){
 const size=128,rgba=new Uint8Array(size*size*4)
 // Transparent texels still contribute to the colour of the mipmaps.
 for(let i=0;i<rgba.length;i+=4)rgba[i]=rgba[i+1]=rgba[i+2]=171
 for(let i=0;i<52;i++){
  const root=24+(i*37)%80
  const length=46+(i*23)%75
  const lean=(root-64)*.56+14*Math.sin(i*2.7)
  const light=.66+.18*Math.sin(i*3.7)
  for(let y=0;y<length;y++){
   const t=y/length,x=root+lean*t*t
   const width=(1.4+.45*Math.cos(i*1.7))*(1-.91*t)
   const emergence=T.MathUtils.smoothstep(y,3,16+(i*7)%10)
   for(let u=Math.floor(x-width);u<=x+width;u++){
    if(u<0||u>=size)continue
    const k=(y*size+u)*4
    const shade=Math.min(255,255*(light+.28*t+.15*(1-emergence)))
    rgba[k]=rgba[k+1]=rgba[k+2]=shade
    rgba[k+3]=Math.max(rgba[k+3],255*emergence*Math.min(1,width+.5-Math.abs(u-x)))
   }
  }
 }
 const map=new T.DataTexture(rgba,size,size)
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.needsUpdate=true
 return map
}

function grassSprays(){
 const points=[],uv=[],indices=[]
 for(let i=0;i<3;i++){
  const angle=i*Math.PI/3,dx=Math.cos(angle),dz=Math.sin(angle)
  const base=points.length/3
  for(const t of [0,1])for(const side of [-.5,.5]){
   const bend=t*(i===1?-.29:.21)
   points.push(dx*side-dz*bend,t*(1-i*.09)-.1,dz*side+dx*bend)
   uv.push(side+.5,t)
  }
  indices.push(base,base+2,base+1,base+1,base+2,base+3)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return geometry
}

function meadow(capacity,reach,clock){
 const material=new T.MeshLambertMaterial({map:grassMask(),side:T.DoubleSide,alphaTest:.23})
 material.onBeforeCompile=shader=>{
  shader.uniforms.meadowTime=clock
  shader.uniforms.meadowReach={value:reach}
  shader.vertexShader='uniform float meadowTime,meadowReach;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 root=instanceMatrix[3].xyz;
   float fade=1.-smoothstep(.74*meadowReach,meadowReach,distance(root,cameraPosition));
   float tip=max(position.y,0.);
   float breeze=sin(meadowTime*1.55+root.x*.18+root.z*.13);
   transformed.xz+=vec2(.048,.026)*breeze*tip*tip;
   transformed.y*=fade;
  `)
  // Thin blades are lit from the sky on both faces. A flat card's
  // geometric normal alone makes the reverse side read as a black strip.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   vec3 skyward=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));
   normal=normalize(normal*faceDirection*.32+skyward);
  `)
 }
 const mesh=new T.InstancedMesh(grassSprays(),material,capacity)
 mesh.name='Горные луга'
 mesh.receiveShadow=true
 return mesh
}

function wildflower(){
 const points=[],colors=[],indices=[]
 function vertex(x,y,z,color){
  points.push(x,y,z)
  colors.push(...color)
  return points.length/3-1
 }
 const stalk=[.08,.48,.08],petal=[1,1,.92],heart=[1,.65,.07]
 const center=vertex(.04,.86,0,heart)
 // Two crossed stem strips. The bottom extends below the ground plane.
 for(const [x,z] of [[.03,0],[0,.03]]){
  const a=vertex(-x,-.09,-z,stalk),b=vertex(x,-.09,z,stalk)
  const c=vertex(.04-x*.5,.86,-z*.5,stalk),d=vertex(.04+x*.5,.86,z*.5,stalk)
  indices.push(a,b,c,c,b,d)
 }
 for(let i=0;i<5;i++){
  const angle=i*Math.PI*.4,dx=Math.cos(angle),dz=Math.sin(angle)
  const tip=vertex(.04+.48*dx,.97+.03*Math.sin(i*3),.48*dz,petal)
  const a=vertex(.04+.29*dx-.18*dz,.92,.29*dz+.18*dx,petal)
  const b=vertex(.04+.29*dx+.18*dz,.92,.29*dz-.18*dx,petal)
  indices.push(center,a,b,a,tip,b)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return geometry
}

// Reuse the same local population as the camera moves. The seed comes
// from the terrain cell, so returning to it restores the same vegetation.
export function slopeLife(scene,height,mobile,treeNearby){
 const side=mobile?13:19,capacity=side*side
 const object=new T.Object3D(),tint=new T.Color()
 const fir=hillsideFir()
 const trees=new T.InstancedMesh(fir,hillsideFirMaterial(),capacity)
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
 const shrubs=new T.InstancedMesh(gardenCrown(1).translate(0,.12,0),gardenMaterial(),capacity*3)
 shrubs.name='Горные кустарники'
 shrubs.receiveShadow=true
 const flowers=new T.InstancedMesh(wildflower(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),capacity*4)
 flowers.name='Горные цветы'
 const clock={value:0},reach=mobile?94:154
 const grass=meadow(mobile?1150:3400,reach,clock)
 const layers=[trees,shrubs,flowers]
 for(const mesh of [...layers,grass]){
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.count=0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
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
 function update(mesh){
  mesh.visible=mesh.count>0
  for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
   if(!attr||!mesh.count)continue
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,mesh.count*attr.itemSize)
   attr.needsUpdate=true
  }
 }
 const blocked=(x,z)=>roadAt(x,z,8,true)||resortPlantBlocked(x,z)
 const step=mobile?5.5:5.2,range=reach+12
 const extent=Math.ceil(range/step)
 // The visible window moves in 12 m increments. Reuse the overlapping
 // cells, including empty ones, instead of testing the same slopes again.
 let cells=new Map()
 function tuft(a,b){
  const seed=Math.imul(a,7717)^Math.imul(b,491)
  const u=step*(a+.43*Math.sin(seed*1.7)),v=step*(b+.43*Math.cos(seed*2.1))
  const cover=.48*Math.sin(u*.27+Math.cos(v*.14))+.32*Math.cos(v*.19-u*.08)+.2*Math.sin(seed)
  if(cover<-.37||blocked(u,v))return null
  const h=height(u,v)
  if(!Number.isFinite(h)||h>1520)return null
  const dx=height(u+1,v)-h,dz=height(u,v+1)-h
  if(!Number.isFinite(dx+dz)||Math.hypot(dx,dz)>.69)return null
  const size=.68+.26*Math.sin(seed*3.2)+.22*cover
  return {seed,u,v,cover,h,size}
 }
 let meadowKey=''
 function growGrass(x,y,z,season,altitude){
  const visible=season!=='winter'&&altitude<reach
  grass.visible=visible&&grass.count>0
  if(!visible)return
  const i=Math.round(x/12),j=Math.round(z/12),k=Math.round(y/12)
  const key=i+','+j+','+k+season
  if(key===meadowKey)return
  meadowKey=key
  grass.count=0
  const active=new Map()
  const spring=season==='spring',fall=season==='fall'
  const first=Math.floor(i*12/step),second=Math.floor(j*12/step)
  for(let a=first-extent;a<=first+extent;a++){
   for(let b=second-extent;b<=second+extent;b++){
    const cell=a*65536+b
    const item=cells.has(cell)?cells.get(cell):tuft(a,b)
    active.set(cell,item)
    if(!item)continue
    const {seed,u,v,cover,h,size}=item
    const distance=(u-i*12)**2+(v-j*12)**2
    if(distance+(h-k*12)**2>range*range)continue
    const shade=fall?(cover>0?'#c3a05d':'#968047'):spring?'#94bf51':cover>.3?'#9eab51':'#768f43'
    put(grass,u,h,v,2.6*size,.57*size,shade,seed*2.4)
    // A smaller neighbouring tuft breaks up the grid in the foreground.
    if(distance<28**2){
     const px=u+1.43*Math.sin(seed),pz=v+1.43*Math.cos(seed)
     const level=height(px,pz)
     if(Math.abs(level-h)<.55&&!blocked(px,pz))put(grass,px,level,pz,1.54*size,.38*size,shade,seed)
    }
   }
  }
  cells=active
  update(grass)
 }
 let last=''
 return (cam,season,enabled,time=0)=>{
  const {x,z,y}=cam.position
  const local=enabled&&(inHighlands(x,z)||inGum(x,z)||inElbrus(x,z))
  const altitude=local?y-height(x,z):Infinity
  const visible=altitude<1150
  for(const mesh of layers)mesh.visible=visible&&mesh.count>0
  grass.visible=false
  if(!visible)return
  clock.value=time
  growGrass(x,y,z,season,altitude)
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
    if(h<1230&&cover>.5&&!treeNearby?.(u,v)){
     const green=fall&&seed%3===0?'#f3c68d':winter?'#ffffff':'#dce6d6'
     put(trees,u,h,v,12*size,11.4*size,green,seed*2.4)
    }else{
     const color=winter?'#8a9687':fall?'#a87035':'#70833c'
     put(shrubs,u,h,v,2.7*size,1.55*size,color,seed*2.4)
     for(const side of [-1,1]){
      const px=u+side*4.8*Math.sin(seed),pz=v+side*4.8*Math.cos(seed)
      const level=height(px,pz)
      if(Math.abs(level-h)<1.5&&!blocked(px,pz)){
       const scale=size*(.52+.25*Math.sin(seed+side))
       put(shrubs,px,level,pz,2.8*scale,1.7*scale,color,seed*1.4+side)
      }
     }
     if(!winter&&!fall&&Math.hypot(u-x,v-z)<250){
      for(let k=0;k<4;k++){
       const s=u+Math.sin(seed+k)*1.7,t=v+Math.cos(seed+k)*1.7
       const y=height(s,t)
       if(Number.isFinite(y)&&!blocked(s,t))put(flowers,s,y,t,.18,.28+.08*Math.sin(seed+k),k%2?'#ffcd39':'#df96b2',seed+k)
      }
     }
    }
   }
  }
  for(const mesh of layers)update(mesh)
 }
}
