import * as T from './three.module.min.js'
import {outcrop} from './crags.js?v=16'
import {roadAt} from './jily.js?v=37'

// Local axes along the crest and down the southwest face of the plateau.
const x0=-22283,z0=21934,angle=.77
const c=Math.cos(angle),s=Math.sin(angle)
const point=(u,v)=>[x0+c*u-s*v,z0+s*u+c*v]
const {sin,cos}=Math

// Distance below the crest, forward projection and shade. The upper beds
// break into thin plates, the lower ones into ledges above the scree.
const beds=[
 [0,0,1.07],[.45,.22,1.03],[.65,.13,.78],[.84,-.2,.66],
 [1.22,.26,1.01],[1.64,.18,.92],[1.81,-.09,.69],[2.01,.07,.84],
 [2.6,.17,1],[2.92,-.24,.65],[3.15,-.04,.83],[3.78,.14,.98],
 [4.18,.28,1.03],[4.42,-.13,.64],[4.64,-.26,.73],[5.32,.15,.96],
 [5.76,.2,1.02],[6.05,-.15,.69],[6.48,.22,.95],[7.1,.16,.9],
 [7.52,-.2,.72],[8.35,.23,1],[8.69,.33,.97],[9.16,-.18,.68],
 [10.4,.06,.94],[11.3,.35,1],[11.8,-.29,.71],[12.8,.17,.89],
 [14.5,.42,1.01],[15.2,-.19,.72],[16.4,.25,.94],[18.1,.27,.91],
 [18.7,-.21,.66],[19.6,.23,.87],[21.8,.42,.96],[22.4,-.22,.69],
 [24.8,.05,.92],[27.6,.21,.98],[29,-.3,.73],[32,.18,.92],
 [34.5,.28,.98],[35.6,-.38,.68],[39,.15,.91],[43,.3,.98],
 [44,-.35,.73],[48,.18,.91],[51,.23,.97],[52,-.19,.7],[58,.05,.85]
]

function face(terrain,base){
 const position=[],colors=[]
 const ground=(u,v)=>terrain.surface(...point(u,v),true)-base
 const add=(a,b,d)=>{
  if(a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2]||
     b[0]===d[0]&&b[1]===d[1]&&b[2]===d[2]||
     a[0]===d[0]&&a[1]===d[1]&&a[2]===d[2])return
  for(const p of [a,b,d]){
   position.push(p[0],p[1],p[2])
   colors.push(p[3],p[3]*.98,p[3]*.96)
  }
 }
 // Each joint has a recessed face, with the bedding continuing across it.
 // At the ends of the wall the beds disappear into the sloping shoulders.
 const cuts=[-37,-30,-26,-19,-16,-12,-5,-2.4,2.4,6,13,16,24,29,37]
 const columns=[]
 for(let k=1;k<cuts.length;k++){
  const a=cuts[k-1],b=cuts[k],n=Math.ceil((b-a)/.78)
  for(let j=0;j<=n;j++){
   const u=a+(b-a)*j/n
   const joint=j===0||j===n
   const breakage=joint?.62+.31*sin(k*3):0
   const crown=ground(u,-.8)
   const shoulder=T.MathUtils.smoothstep(Math.abs(u),18,37)
   const top=crown+(Math.abs(u)<2.5?-.4:.29+.12*sin(3*u))-shoulder*1.1
   const inset=shoulder*3.4+breakage
   const offset=.13*sin(u*1.8)+.17*cos(u*.86)+.09*sin(u*4.6)
   const run=1.15+.48*sin(k*4.7)+offset-inset
   const height=top-.31
   const dip=.22+.035*sin(k*5.9)+.015*cos(u*.2)
   const line=[ [u,ground(u,-2.4)-.45,-2.4,.72],
    [u,top-.1,-1.1,1.04],[u,top,run-.3,1.12] ]
   for(const [drop,lip,shade] of beds){
    const crack=sin(u*.63+drop*.19)*.15+sin(drop*.56+k)*.13+.23*sin(u*2.75+drop*1.38)
    const side=run+lip*(.72+.46*sin(k+drop))+(dip+.08*T.MathUtils.smoothstep(drop,12,41))*drop+crack
    const y=height-drop+.12*sin(u*.43+drop*.28)+.095*sin(u*2.4+drop*.81)
    const color=shade*(.96+.1*sin(k+drop*.75)+.06*cos(u*3))*(joint?.76:1)
    line.push([u,y,side,color])
   }
   line.push([u,height-64,6,.52])
   columns.push(line)
  }
 }
 for(let i=1;i<columns.length;i++){
  const left=columns[i-1],right=columns[i]
  for(let j=1;j<left.length;j++){
   const a=left[j-1],b=right[j-1],d=left[j],e=right[j]
   add(a,d,b)
   add(b,d,e)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

export function buildRim(art,terrain){
 const base=terrain.surface(x0,z0,true)
 const frame=art.place(x0,base,z0,angle)
 art.geometry('outcropBermamytRim',face(terrain,base))
 frame.part('outcropBermamytRim',0,0,0,1,1,1,'#b39a7e')
 // Broken blocks at the foot of the escarpment, then smaller chips on the
 // upper lip. Skip the approach and the deck's supports.
 const shapes=['outcropRimSlab','outcropRimCrest','outcropRimStep']
 shapes.forEach((key,i)=>art.geometry(key,outcrop(i)))
 const shades=['#b2a38d','#8c7c68','#a99a82','#c2b49b']
 for(let i=0;i<260;i++){
  const u=sin(i*2.31)*52
  const v=13+36*(.5+.5*cos(i*3.74))**2
  const [x,z]=point(u,v)
  const w=.35+1.35*(.5+.5*cos(i*4.86))**3
  const y=terrain.surface(x,z,true)
  if(!Number.isFinite(y)||roadAt(x,z,3+w,true))continue
  const slab=art.place(x,y-.1,z,angle+sin(i*5.8)*.57)
  slab.part(shapes[i%3],0,0,0,w,w*.76,w*.84,shades[i%4],0,0,0,-.56)
 }
 for(let i=0;i<90;i++){
  const u=sin(i*2.31)*21
  const v=-2.5-4*(.5+.5*cos(i*4.19))
  const [x,z]=point(u,v)
  if(Math.abs(u)<2.7||roadAt(x,z,2.2,true))continue
  const w=.13+.52*(.5+.5*sin(i*2.8))**2
  art.place(x,terrain.surface(x,z,true),z,angle+sin(i)*.4)
   .part(shapes[i%3],0,0,0,w,w*.72,w*.54,shades[i%4])
 }
}
