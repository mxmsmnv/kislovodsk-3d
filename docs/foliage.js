import * as T from './three.module.min.js'

// The three planes share a projection in summer and winter.
// Units are fractions of the tree's height and crown radius.
const halfWidth=1.25
const crownHeight=kind=>kind==='thuja'?1:kind==='fir'||kind==='spruce'?1.01:1.04
const pixelX=x=>(1+x/halfWidth)*128
const pixelY=(kind,y)=>(1-y/crownHeight(kind))*384

// Painted at startup. Brightness encodes branch occlusion and sunlit tips.
// The same alpha cutout is used by the directional shadow pass.
export function foliage(kind,seed){
 const c=document.createElement('canvas')
 c.width=256;c.height=384
 const g=c.getContext('2d')
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const fir=kind==='fir'||kind==='spruce',pine=kind==='pine',spire=kind==='thuja'
 const birch=kind==='birch'
 function limb(x,y,u,v,r){
  g.strokeStyle=birch?'#eee8df':'#8a725d'
  g.lineWidth=r;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 function tuft(x,y,w,h,tone){
  for(let k=0;k<37;k++){
   const a=rand()*6.283,d=Math.sqrt(rand()),dx=Math.cos(a)*d,dy=Math.sin(a)*d
   const l=Math.round(Math.min(255,Math.max(45,tone+rand()*55-45*dy-20*dx)))
   g.fillStyle='rgb('+l+','+l+','+l+')'
   const r=.10+rand()*.23
   g.beginPath();g.ellipse(x+dx*w,y+dy*h,w*r,h*r,0,0,6.284);g.fill()
   for(let j=0;j<4;j++)g.fillRect(x+dx*w+(rand()-.5)*w*.67,y+dy*h+(rand()-.5)*h*.67,2+rand()*2,2+rand()*2)
  }
 }
 const trunk=birch?7:pine?8:10
 limb(128,384,129,pixelY(kind,.91),trunk)
 limb(129,pixelY(kind,.91),128,pixelY(kind,.99),2)
 if(fir||spire){
  // Follow the same tiers, taper and descending boughs as the 3D models.
  const spruce=kind==='spruce'
  for(let i=0;i<11;i++){
   const u=i/11
   const y=spire?.14+.76*u:spruce?.225+.775*u:.19+.81*u
   const spread=spire?Math.sin(.53+u*2.51)**.48:(1-u)**(spruce?.88:.68)
   for(const side of [-1,1]){
    const len=spread*(.8+rand()*.23)
    const drop=spread*(spire?-.04:spruce?.108:.045)
    for(let j=0;j<7;j++){
     const t=j/6
     const x=side*len*t
     const width=spire?22:7+10*spread
     const depth=spire?34:10+16*spread
     tuft(pixelX(x),pixelY(kind,y-drop*t),width,depth,98+u*41+t*31)
    }
   }
  }
  tuft(128,pixelY(kind,.956),spire?22:10,18,148)
 }else{
  // Both the height of the first branch and the tip's curvature matter
  // when a flat pine crown turns into the rounded shape of a deciduous one.
  for(let i=0;i<29;i++){
   const u=i/29,a=i*2.4,r=.72*(1-.56*u)
   const x=Math.cos(a)*r
   const y=(pine?.62:birch?.47:.51)+(pine?.31:.4)*u
   const spread=pine?.48:.53
   limb(128,pixelY(kind,y-(pine?.12:.26)),pixelX(x),pixelY(kind,y),3)
   for(let j=0;j<6;j++){
    const dx=(rand()-.5)*spread*1.2,dy=(rand()-.5)*(pine?.08:.21)
    const width=20+rand()*10
    const depth=pine?19:birch?36:31
    tuft(pixelX(x+dx),pixelY(kind,y+dy),width,depth,109+u*49+dy*105+rand()*25)
   }
  }
  tuft(128,pixelY(kind,.89),40,pine?36:52,153)
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshLambertMaterial({map:tex,alphaTest:.36,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= faceDirection;')
 }
 return mat
}

// Lean the three crowns apart so the tree also has volume from above.
// Six triangles per tree. A two-sided card has one shared lighting normal.
export function crownMesh(kind){
 const pos=[],uv=[],norm=[],ids=[]
 // A shared foot prevents the three cards from drawing displaced trunks.
 const lean=kind==='thuja'?.34:.46
 const top=crownHeight(kind)
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3,x=Math.cos(a),z=Math.sin(a),k=pos.length/3
  for(const y of [0,1])for(const s of [-1,1]){
   const offset=y*lean
   pos.push(x*s*halfWidth-z*offset,y*top,z*s*halfWidth+x*offset);uv.push((s+1)/2,y)
   norm.push(s*x-z*.45,.16+.52*y,s*z+x*.45)
  }
  ids.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 const g=new T.BufferGeometry()
 for(const [name,v,n] of [['position',pos,3],['uv',uv,2],['normal',norm,3]])g.setAttribute(name,new T.Float32BufferAttribute(v,n))
 g.setIndex(ids)
 return g
}
