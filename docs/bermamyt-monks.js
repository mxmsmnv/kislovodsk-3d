import * as T from './three.module.min.js'

// The paired pinnacles and the broken bed behind them are modelled in metres.
// Profiles follow the exposed beds in the Plantarium photos of Bermamyt.
const {sin,cos,PI}=Math
const pillars=[
 {
  x:-23097,z:20858,angle:.36,seed:1,width:3.75,depth:3.2,
  // Elevation, relative width and offset of the stepped crest.
  beds:[
   [-10,1.18,0],[-.6,1.13,0],[1.8,1.02,.2],[2.1,1.06,.2],
   [3.2,.84,.3],[4.8,.79,.26],[5.1,.94,.3],[6.4,.87,.3],
   [6.7,.77,.47],[7.8,.82,.45],[9.3,.69,.51],[9.65,.81,.55],
   [10.6,.73,.56],[11.1,.66,.74],[12.2,.7,.71],[12.6,.74,.65],
   [13.6,.69,.7],[14.1,.76,.65],[14.95,.72,.7],[15.4,.69,.71],
   [16.1,.63,.78],[16.5,.81,.85],[17.1,.75,1],[17.55,.67,1.04],
   [18.2,.61,1.14],[19.3,.57,1.37],[19.8,.69,1.35],[20.7,.62,1.52],
   [21.6,.53,1.41],[22.3,.57,1.55],[22.9,.41,1.47],[23.2,.3,1.43]
  ]
 },
 {
  x:-23089,z:20865,angle:-.38,seed:2,width:2.85,depth:2.65,
  beds:[
   [-7,1.22,0],[-.8,1.14,0],[.6,1.03,.12],[1.1,.91,.21],
   [2.2,.9,.11],[2.6,.8,.14],[3.2,.7,.16],[3.5,.82,.16],
   [4.8,.79,.07],[5.4,.72,-.12],[6.3,.65,-.21],[7.2,.69,-.33],
   [8.4,.69,-.47],[9.6,.62,-.52],[10.3,.56,-.51],[10.65,.75,-.49],
   [11.4,.71,-.38],[11.85,.64,-.21],[12.55,.61,-.09],[13.2,.69,-.04],
   [13.45,.52,.04],[14.1,.48,.07]
  ]
 },
 {
  x:-23073,z:20865,angle:.09,seed:3,width:9.6,depth:8.5,
  beds:[
   [-12,1.15,0],[-1,1.06,0],[.4,.98,.12],[1.8,.91,.21],
   [2,.96,.34],[2.9,.87,.52],[3.3,.85,.53],[4,.76,.47],
   [4.5,.8,.45],[5.65,.72,.37],[6.4,.75,.9],[7.1,.79,1.24],
   [7.5,.78,1.3],[8.4,.69,1.42],[9.1,.62,1.8],[9.6,.65,2.05]
  ]
 }
]

function formation({seed,width,depth,beds}){
 const positions=[],colors=[],sides=24
 // Persistent vertical joints are deep enough to remain visible at a distance.
 const outline=Array.from({length:sides},(_,k)=>{
  const a=2*PI*k/sides
  const fracture=(k+seed*3)%7===0
  const radius=1+.11*sin(a*3+seed)+.07*cos(5*a-seed)-.11*fracture
  return {x:cos(a)*radius,z:sin(a)*radius,fracture}
 })
 const ring=(h,scale,offset,shade)=>outline.map(({x,z,fracture},k)=>{
  const ripple=.04*sin(2*k+seed+h*.7)+.06*cos(1.1*k+h*.4)
  const r=scale*(1+ripple)
  const y=h+.19*x-.14*z+.09*sin(k*1.3+h*.3)
  const tone=shade*(fracture?.62:1)*(.97+.1*cos(k*2.2+seed))
  return [offset+x*width*r,y,z*depth*r,tone]
 })
 const rings=[]
 for(const [i,[height,radius,offset]] of beds.entries()){
  const shade=.94+.1*sin(i*3.12+seed)
  if(i>1){
   // Cut back under each projecting slab, with a narrow dark seam.
   const recess=Math.min(.06,radius*.1)
   rings.push(ring(height-.17,radius-recess,offset,shade*.78))
  }
  rings.push(ring(height,radius,offset,shade))
 }
 const face=(a,b,c)=>{
  for(const [x,y,z,tone] of [a,b,c]){
   positions.push(x,y,z)
   colors.push(tone,tone*.94,tone*.88)
  }
 }
 const [height,,offset]=beds.at(-1)
 const tip=[offset,height+.12,0,1.03],foot=[0,beds[0][0]-.5,0,.5]
 for(let k=0;k<sides;k++){
  const next=(k+1)%sides
  for(let j=1;j<rings.length;j++){
   const low=rings[j-1],high=rings[j]
   face(low[k],high[k],high[next])
   face(low[k],high[next],low[next])
  }
  face(rings.at(-1)[k],tip,rings.at(-1)[next])
  face(rings[0][next],foot,rings[0][k])
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 return geometry
}

export function buildMonks(art,terrain){
 for(const pillar of pillars){
  const {seed,x,z,angle}=pillar
  const name='outcropMonks'+seed
  art.geometry(name,formation(pillar))
  const base=terrain.surface(x,z,true)
  art.place(x,base,z,angle).part(name,0,0,0,1,1,1,seed===3?'#9b8974':'#ad9882')
 }
}
