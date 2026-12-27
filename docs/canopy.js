import {reliefNoise} from './relief-noise.js?v=206'
import {foliage,crownMesh} from './foliage.js?v=206'
// Species mix follows the national park's published flora. These are
// illustrative communities, not individual tree identifications.
// https://kispark.ru/upload/iblock/28a/28abb40935b91074a3b8be5347f8b304.pdf
import * as T from './three.module.min.js'
const {cos,sin,PI,abs,pow}=Math
const tau=2*PI
const deciduous=kind=>kind==='birch'||kind==='ash'||kind==='beech'
const leaf={
 spruce:0x31664b,fir:0x315c53,pine:0x516d37,thuja:0x406636,
 beech:0x567538,ash:0x75964c,birch:0x80a345
}
const radius={spruce:.225,fir:.23,pine:.265,thuja:.158,beech:.42,ash:.38,birch:.29}
const tall={spruce:1.08,fir:1.14,pine:1.17,thuja:.84,beech:1,ash:1,birch:1.1}
export const species=Object.keys(leaf)
export function speciesAt(x,z,seed){
 const dx=x-2890,dz=z-1603
 if(dx> -10&&dx<150&&abs(dz-dx*.51)<9)return 'thuja'
 // Pine Grove, Pine Hill and the outer pine forest from places.json.
 if((x-483)**2+(z-275)**2<98**2||(x-220)**2+(z-805)**2<151**2||
    (x-3016)**2+(z-2361)**2<334**2)return seed%6?'pine':'fir'
 const park=x> -310&&x<3150&&z> -125&&z<2450
 const t=seed%20
 if(t<(park?5:3))return 'spruce'
 if(t<(park?8:4))return 'fir'
 if(t<(park?10:5))return 'pine'
 if(t===10)return 'thuja'
 if(t>17)return 'birch'
 return seed%2?'beech':'ash'
}

// Local y is height, x/z use crown radius. All branches, trunk and
// foliage of a species share one geometry and one instanced draw per LOD.
export function canopyGeometry(kind,detailed){
 const smooth=[],pos=[],rgb=[],bark=kind==='pine'?0x89553a:kind==='birch'?0xe2ddc7:kind==='beech'?0x766961:0x6c4b32
 const base=new T.Color(leaf[kind]),wood=new T.Color(bark)
 let seed=713+37*species.indexOf(kind)
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function face(a,b,c,tint,shade){
  pos.push(...a,...b,...c)
  for(let i=0;i<3;i++)rgb.push(tint.r*shade,tint.g*shade,tint.b*shade)
 }
 // Local rings follow the bough, including nearly horizontal twigs.
 function stem(a,b,w,d,n=6,color=wood){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
  const yaw=Math.atan2(dz,dx),tilt=Math.atan2(Math.hypot(dx,dz),dy)
  const co=cos(yaw),si=sin(yaw),rise=cos(tilt),slope=sin(tilt)
  const point=(p,r,t)=>{
   const x=r*cos(t),z=r*sin(t)
   return [p[0]+x*rise*co-z*si,p[1]-x*slope,p[2]+x*rise*si+z*co]
  }
  for(let i=0;i<n;i++){
   const u=i*tau/n,v=(i+1)*tau/n
   const p=point(a,w,u),q=point(a,w,v),r=point(b,d,u),s=point(b,d,v)
   const shade=.72+.47*random()
   face(p,r,q,color,shade);face(q,r,s,color,shade*1.05)
  }
 }
 // Tapered needle sprays. Main boughs droop below their attachment
 // point, while the newest growth at the tips turns back up to the light.
 function spray(a,b,w,depth,tint){
  const angle=Math.atan2(b[2]-a[2],b[0]-a[0])
  const x=a[0]*.52+b[0]*.48,y=a[1]*.52+b[1]*.48,z=a[2]*.52+b[2]*.48
  const ring=[[x,y+depth,z],[x-sin(angle)*w,y,z+cos(angle)*w],[x,y-depth*.72,z],[x+sin(angle)*w,y,z-cos(angle)*w]]
  for(let j=0;j<4;j++){
   const p=ring[j],q=ring[(j+1)%4],s=(j===0||j===3?1.14:.61)*tint
   face(a,q,p,base,s*.78);face(b,p,q,base,s)
  }
 }
 function cluster(x,y,z,r,h,color,count,rows){
  const from=pos.length
  let prev
  for(let j=0;j<=rows;j++){
   const u=PI*j/rows,ring=[]
   for(let i=0;i<count;i++){
    const a=tau*(i+.31*j)/count
    const scallop=detailed?.12*sin(a*3+j*.48)+.08*cos(5*a-j*.72):0
    const w=r*sin(u)*(.84+random()*.32+scallop)
    ring.push([x+w*cos(a),y-h*cos(u)+.18*h*sin(u)*(random()-.5),z+w*sin(a)])
   }
   if(prev)for(let i=0;i<count;i++){
    const k=(i+1)%count,s=color*(.51+.77*j/rows)*(.84+.26*random())
    if(j>1)face(prev[i],ring[i],prev[k],base,s*.88)
    if(j<rows)face(prev[k],ring[i],ring[k],base,s)
   }
   prev=ring
  }
  smooth.push([from,pos.length,x,y,z,r,h])
 }
 const origin=[0,-.06,0]
 let woodCount=0
 if(kind==='spruce'||kind==='fir'){
  const fir=kind==='fir'
  stem(origin,[0,.15,0],.106,.071,detailed?8:5)
  stem([0,.15,0],[0,1,0],.071,.005,detailed?8:5)
  const tiers=detailed?11:5
  for(let i=0;i<tiers;i++){
   const f=i/tiers,level=(fir?.19:.225)+f*(fir?.81:.775)
   const count=detailed?(i<7?9:6):5
   const spread=pow(1-f,fir?.68:.88)
   for(let j=0;j<count;j++){
    const a=tau*j/count+i*2.4+.13*random(),r=spread*(.84+.17*random())
    const y=level-.011*random(),drop=(fir?.045:.108)*spread
    const pt=(t,l=0,b=0)=>[r*t*cos(a)-l*sin(a),y-drop*t+b,r*t*sin(a)+l*cos(a)]
    const light=.74+f*.42+.26*random()
    spray(pt(0,0,.03),pt(1),r*(detailed?.4:.78),detailed?.061:.126,light)
    if(detailed){
     for(let k=0;k<3;k++)for(const side of [-1,1]){
      const u=.14+k*.224,v=(.28-.045*k)*r*side
      spray(pt(u,0,.009),pt(u+.31,v,(fir?.018:-.032)*spread),r*.133,.026,light*(1+.11*k))
     }
     spray(pt(.64),pt(1.03,0,.034),r*.096,.021,light*1.28)
    }
   }
  }
  cluster(0,.949,0,.108,.059,1.1,5,3)
 }else if(kind==='thuja'){
  stem(origin,[0,.09,0],.119,.076)
  stem([0,.09,0],[0,.55,0],.076,.018)
  cluster(0,.476,0,.87,.451,.82,9,6)
  const count=detailed?15:6
  for(let i=0;i<count;i++){
   const a=i*2.4,r=.65-i*.44/count
   cluster(r*cos(a),.32+i*.41/count,r*sin(a),.39,.26+.06*random(),.77+.39*random(),detailed?7:4,detailed?5:3)
  }
  cluster(0,.75,0,.44,.25,1.23,6,4)
 }else{
  const pine=kind==='pine',birch=kind==='birch'
  const trunk=y=>[.075*y+.032*sin(y*10),y,-.047*y+.025*sin(y*8)]
  const levels=detailed?8:3
  for(let i=0;i<levels;i++){
   const a=i/levels,b=(i+1)/levels
   stem(i?trunk(a*.89):origin,trunk(b*.89),.064-.053*a,.064-.053*b,detailed?8:5)
  }
  if(detailed){
   for(let i=0;i<5;i++){
    const a=i*2.4
    stem([0,.078,0],[.17*cos(a),-.023,.17*sin(a)],.043,.008,5)
   }
   if(birch)for(let i=0;i<10;i++){
    const y=(i+.24)*.05
    stem(trunk(y),trunk(y+.004),.069-.055*y,.069-.055*y,7,new T.Color(0x574b42))
   }
  }
  const count=detailed?10:6,limbs=[]
  for(let i=0;i<count;i++){
   const f=i/count,a=i*2.4+.34*random(),r=(.62+.12*random())*(1-.56*f)
   const x=r*cos(a),z=r*sin(a),y=(pine?.62:birch?.47:.51)+(pine?.31:.4)*f
   const start=trunk(y-(pine?.12:.26))
   const joint=[x*.39,y-(pine?.068:.11),z*.39],tip=[x,y,z]
   stem(start,joint,.034,.021,detailed?5:4)
   stem(joint,tip,.022,.007,detailed?4:3)
   const light=.74+.27*f+.32*random(),leaves=[]
   for(let j=0;j<(detailed?4:0);j++){
    const t=j*1.57+a,drop=birch?.13:pine?.048:.085
    const u=x+.27*cos(t),v=y+(random()-.48)*drop*2,w=z+.27*sin(t)
    const fork=[x*.78,y-(pine?.068:.11)*.36,z*.78]
    stem(fork,[u,v,w],.012,.004,4)
    if(!pine){
     const end=[u+.11*cos(t),v+(birch?-.14:.08),w+.11*sin(t)]
     stem([u,v,w],end,.005,.001,3)
    }
    leaves.push([u,v,w])
   }
   limbs.push({x,y,z,f,leaves,light})
  }
  woodCount=pos.length/3
  for(const {x,y,z,f,leaves,light} of limbs){
   cluster(x,y,z,.397-.081*f,pine?.103:.17,light,detailed?8:5,detailed?5:3)
   if(detailed)for(const [u,v,w] of leaves){
    cluster(u,v,w,.198,pine?.066:birch?.145:.112,light*1.12,5,3)
    // Small asymmetric sprays break the smooth outline of each crown.
    const t=Math.atan2(w,u)
    const skew=sin(t)*.09
    spray([u,v,w],[u+.255*cos(t),v+skew,w+.255*sin(t)],.144,.064,light*1.14)
   }
  }
  cluster(0,.847,0,.49,.159,1.09,detailed?8:6,detailed?4:3)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geometry.computeVertexNormals()
 if(deciduous(kind))geometry.userData.woodCount=woodCount
 const normals=geometry.attributes.normal
 for(const [a,b,x,y,z,r,h] of smooth)for(let i=a;i<b;i+=3){
  const nx=(pos[i]-x)/r,ny=(pos[i+1]-y)/h*.64,nz=(pos[i+2]-z)/r
  const len=Math.hypot(nx,ny,nz)||1
  normals.setXYZ(i/3,nx/len,ny/len,nz/len)
 }
 return geometry
}

// The same six distant triangles show bare branches in winter. Paint the
// silhouette once per deciduous species, only when that season is selected.
function winterCrown(kind){
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=384
 const g=canvas.getContext('2d')
 const birch=kind==='birch'
 g.strokeStyle=birch?'#dacfc1':'#8a755e'
 g.lineCap='round'
 function limb(x,y,u,v,width){
  g.lineWidth=width
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 limb(128,384,124,198,8)
 limb(124,198,130,31,4)
 for(let i=0;i<14;i++){
  const f=i/14,side=i%2?-1:1
  const x=124+6*f,y=279-228*f,reach=side*(89-58*f)
  const u=x+reach*.5,v=y-36
  limb(x,y,u,v,4.6-2*f)
  limb(u,v,x+reach,v-32,2.8)
  for(let j=0;j<4;j++){
   const t=j*.23,px=u+t*reach*.5,py=v-32*t
   const q=px+side*(9+j*3),r=py-26-8*sin(i+j)
   limb(px,py,q,r,2)
   limb(q,r,q-9*side,r-12,1.5)
   limb(q,r,q+7*side,r+(birch?14:-18),1.5)
  }
 }
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 return texture
}

export function canopyMaterial(){
 const material=new T.MeshLambertMaterial({vertexColors:true})
 material.onBeforeCompile=s=>{
  s.uniforms.sprigs={value:reliefNoise()}
  s.fragmentShader='uniform sampler2D sprigs;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 twig=groundPos.xz+groundPos.y*vec2(.65,-.79);
   float spots=texture2D(sprigs,twig/4.7).r;
   float mass=texture2D(sprigs,twig/18.).r;
   float grain=clamp(.97+1.35*(spots-.5)+.95*(mass-.5),.54,1.52);
   // Fine bark striations stay vertical even on shaded trunks.
   float bark=1.-smoothstep(.0,.045,diffuseColor.g-diffuseColor.r);
   float closeBark=bark*(1.-smoothstep(10.,48.,length(vViewPosition)));
   if(closeBark>.01){
    vec2 wood=groundPos.xz+groundPos.y*vec2(.025,-.033);
    float fissure=texture2D(sprigs,wood*.12).r;
    grain*=mix(1.,.72+.53*smoothstep(.33,.61,fissure),closeBark);
   }
   float foliageMask=smoothstep(.01,.06,diffuseColor.g-diffuseColor.r);
   if(foliageMask>.01&&length(vViewPosition)<84.){
    // Break up the silhouette of the small leaf sprays, fading to solid
    // clumps at distance so the crown does not shimmer during movement.
    float detail=1.-smoothstep(22.,84.,length(vViewPosition));
    float leaves=texture2D(sprigs,twig*1.6).r;
    if(leaves<.31*detail*foliageMask)discard;
    grain*=1.+detail*foliageMask*(leaves-.5)*1.65;
   }
   outgoingLight*=grain;
   #include <opaque_fragment>`)
 }
 return material
}

export function canopyBatches(batch,mobile,leafMaterial=foliage){
 const meshes=[],speciesMeshes=new Map(),seasonal=[]
 const material=canopyMaterial()
 for(const kind of species){
  const near=batch(canopyGeometry(kind,true),material,mobile?144:336)
  const medium=batch(canopyGeometry(kind,false),material,2400)
  near.name=kind;medium.name=kind+' · средний план'
  const distant=batch(crownMesh(kind),leafMaterial(kind,938+species.indexOf(kind)),10000)
  distant.name=kind+' · дальний план'
  meshes.push(near,medium,distant);speciesMeshes.set(kind,[near,medium,distant])
  // Preserve the existing distant colour by moving the species tint from
  // instance colours to the material. Winter bark can then stay neutral.
  distant.material.color.set(leaf[kind])
  if(deciduous(kind))seasonal.push({kind,near,medium,distant,summer:distant.material.map})
 }
 for(const mesh of meshes)mesh.castShadow=mesh.receiveShadow=true
 function draw(put,obstacles,x,y,z,kind,seed,h,range,real){
  h*=tall[kind]
  const w=radius[kind]*h,angle=seed*2.4
  obstacles.crown(x,z,w*1.34,y+h*1.13)
  const [near,medium,distant]=speciesMeshes.get(kind)
  const mesh=range<(mobile?46:68)**2&&near.count<near.instanceMatrix.count?near:medium
  if(range<(mobile?96:138)**2&&mesh.count<mesh.instanceMatrix.count){
   const tint=new T.Color(real?0xfffcea:0xd9ffff).multiplyScalar(.84+(seed%8)*.054)
   put(mesh,x,y,z,w,h,w,tint,angle)
  }else{
   const tint=new T.Color(0xffffff).multiplyScalar(1.75+(seed%13)*.065)
   put(distant,x,y,z,w,h,w,tint,angle)
  }
 }
 let winter=false
 function setWinter(next){
  if(winter===next)return
  winter=next
  for(const layer of seasonal){
   for(const mesh of [layer.near,layer.medium]){
    const geo=mesh.geometry
    geo.setDrawRange(0,winter?geo.userData.woodCount:geo.attributes.position.count)
   }
   const mat=layer.distant.material
   mat.color.set(winter?0xaaaaaa:leaf[layer.kind])
   if(layer.summer){
    if(winter)layer.bare??=winterCrown(layer.kind)
    mat.map=winter?layer.bare:layer.summer
   }
  }
 }
 return {meshes,draw,setWinter}
}
