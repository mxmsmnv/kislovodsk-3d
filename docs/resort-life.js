import * as T from './three.module.min.js'
import {loadCharacter,hikerModel} from './characters.js?v=2'
import {traveller} from './travellers.js?v=270'
import {gathering} from './seasonal-details.js?v=7'
import {offset} from './dombay-lifts.js?v=6'
import {roadAt} from './jily.js?v=35'
import {resortLakes} from './resort-data.js?v=4'
import {resortRivers} from './resort-roads.js?v=4'
import {carriageway} from './crosswalks.js?v=9'
import {groundWalls} from './ground-walls.js?v=216'

const timber='#71452d',metal='#363d46',warm='#fff4c5'
const {hypot,cos,sin,PI}=Math

function terrace(art,station){
 const {x,z,angle,y,line,end}=station
 const f=art.place(x,y,z,angle)
 art.level('public',1250)
 const upper=end&&line.id!=='D1'
 for(const side of [-1,1]){
  const v=side*9.85
  f.box(-1,-.16,v,18,.32,3.7,timber)
  for(let k=-9;k<8;k++){
   f.box(k+.5,-.014,v,.97,.035,3.68,k%2?'#caa481':'#b69d79')
   if(k%3===0)f.box(k,.54,side*11.63,.1,1.08,.1,metal)
  }
  f.box(-1,1.08,side*11.63,18,.09,.12,timber)
  f.box(-1,.54,side*11.63,18,.07,.07,metal)
  for(const u of [-8,6]){
   f.cyl(u,1.65,side*11.44,.12,3.3,metal)
   f.cyl(u,3.28,side*11.44,.4,.35,warm,2)
   f.cyl(u,3.47,side*11.44,.48,.09,metal)
  }
  if(!upper){
   for(let i=0;i<6;i++){
    const u=-5+i*.48
    f.box(u,.94,side*10.85,.14,1.84,.08,['#d13129','#f0c450','#42929d'][i%3],0,0,0,side*.22)
   }
   f.box(-3.8,.6,side*10.91,3,.13,.4,timber)
  }
 }
 if(upper){
  for(const u of [-5,3]){
   const bench=f.frame(u,0,-10.4)
   bench.box(0,.46,0,2.2,.09,.54,timber)
   bench.box(0,.74,.25,2.2,.42,.07,timber)
   for(const side of [-1,1])bench.box(side*.84,.23,0,.08,.46,.48,metal)
  }
 }
 if(!line.region&&end&&line.id!=='D3'){
  // Terrace service windows and tables on the first and second landings.
  const shop=f.frame(-5,0,-6.25,PI)
  shop.box(0,1.45,0,5.8,2.9,2.4,timber)
  shop.box(0,1.62,1.23,4.9,1.34,.12,'#47585f',0,0,2)
  shop.box(0,.98,1.4,5.26,.15,.62,'#bea279')
  shop.sign(0,2.65,1.31,4.65,.53,line.id==='D1'?'ШАШЛЫК · ЧАЙ':'КАФЕ · МЕЧТА',warm,'#833e2c')
  for(const u of [1,5]){
   f.cyl(u,.39,-6.65,.12,.78,metal)
   f.cyl(u,.79,-6.65,1.3,.1,timber)
   for(const side of [-1,1])f.box(u+side*.9,.42,-6.65,.44,.84,.45,'#936538')
  }
 }
}

// A single mesh per tree. Stagger the tips between tiers and expose the
// darker branch undersides. The trunk reaches into the hillside.
export function hillsideFir(){
 const points=[],colours=[],indices=[]
 function point(x,y,z,tint){
  const index=points.length/3
  points.push(x,y,z)
  new T.Color(tint).toArray(colours,colours.length)
  return index
 }
 // Four trunk faces leave room for six individual boughs per whorl.
 for(const [y,r,tint] of [[-.08,.016,'#564536'],[.48,.009,'#75614b']]){
  for(let i=0;i<4;i++){
   const angle=i*PI/2
   point(r*cos(angle),y,r*sin(angle),tint)
  }
 }
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  indices.push(i,i+4,j,j,i+4,j+4)
 }
 // The crown is closed above and below. Recesses between the hanging
 // tips give each bough a separate outline from the air and from below.
 const tiers=[[.23,.20,.49],[.42,.16,.67],[.60,.12,.84],[.77,.071,1]]
 for(const [base,radius,top] of tiers){
  const turn=base*7.3
  const underside=point(0,base+.10,0,'#1d372d')
  const start=points.length/3
  for(let i=0;i<6;i++){
   const angle=turn+i*PI/3
   const reach=radius*(1+.15*sin(i*2.3+turn*3))
   const drop=.044*sin(i*3.7+turn)
   point(reach*cos(angle),base-drop,reach*sin(angle),'#3a654c')
   const gap=angle+.52+.09*cos(i+turn)
   const inset=radius*(.57+.10*cos(i*2.6+turn))
   point(inset*cos(gap),base+.072,inset*sin(gap),'#294938')
  }
  const leader=point(.012*cos(turn),top,.012*sin(turn),'#658459')
  for(let i=0;i<12;i++){
   const a=start+i,b=start+(i+1)%12
   indices.push(a,leader,b,a,b,underside)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return geometry
}

// Keep the vegetation on the banks and lower slopes. The ridges above
// the tree line get exposed stone, with the same height lookup as the terrain.
function hillside(art,height,x,z,radius,count,rocks,water){
 art.level(rocks?'land':'trees',2400)
 for(let n=0;n<count;n++){
  const a=n*2.39996,r=radius*Math.sqrt((n+.5)/count)
  const u=x+cos(a)*r,v=z+sin(a)*r
  const y=height(u,v)
  if(!Number.isFinite(y)||roadAt(u,v,12,true)||water(u,v)||(!rocks&&y>1230))continue
  const f=art.place(u,y,v,a)
  const size=.7+.32*sin(n*13.24)
  if(rocks){
   f.part('stone',0,0,0,size*4,size*2.4,size*3,n%3?'#737476':'#86847f')
   continue
  }
  const slope=hypot(height(u+2,v)-height(u-2,v),height(u,v+2)-height(u,v-2))/4
  if(r<110||!Number.isFinite(slope)||slope>1.15)continue
  const h=7+size*9,spread=.86+.21*sin(n*3.46)
  f.part('hillsideFir',0,0,0,h*spread,h,h*(1.9-spread),n%3?'#ebf3ef':'#d9e2dc',0,0,0,.04*sin(n))
 }
}

export function resortLife(art,road,height,stations){
 art.geometry('hillsideFir',hillsideFir())
 const lake=groundWalls([],resortLakes.map(([, ,ring])=>[...ring.flat(),...ring[0]]),undefined,5).footprint
 // Reserve the river strip and its two-metre banks for the full width
 // of each channel, including bends between the original samples.
 const river=carriageway({r:resortRivers.map(([name,width,axis])=>[width,name,axis])},2)
 const water=(x,z)=>lake(x,z)||river(x,z)
 for(const station of stations){
  terrace(art,station)
  if(station.level>2200)hillside(art,height,station.x,station.z,180,85,true,water)
 }
 for(const [x,z] of [[-115649,37454],[-87867,67643],[-78455,51432],[-123580,39536],[-124484,38737]]){
  hillside(art,height,x,z,560,390,false,water)
 }
 const group=new T.Group()
 group.name='Гости горных курортов'
 road.add(group)
 const people=[],games=new Map()
 let tourist,requested=false
 const paths=stations.map(s=>({...s,along:3,side:6.54,span:3.4}))
 paths.push({x:-115649,z:37454,y:height(-115649,37454),angle:1.34,along:0,side:6.3,span:5})
 paths.push({x:-78454,z:51569,y:height(-78454,51569),angle:0,along:0,side:3.5,span:4})
 let last=0
 return (time,cam,enabled,day,season)=>{
  const dt=Math.min(.1,time-last)
  last=time
  group.visible=enabled&&day>.08
  if(!group.visible)return
  let count=0,nearest=null,distance=90
  if(!requested&&typeof Image!=='undefined'&&paths.some(p=>hypot(p.x-cam.position.x,p.z-cam.position.z)<250)){
   requested=true
   loadCharacter('hiker').then(asset=>{
    if(!asset)return
    tourist=asset
    for(const person of people)group.remove(person.body)
    people.length=0
   })
  }
  for(const game of games.values())game.group.visible=false
  for(const path of paths){
   const d=hypot(cam.position.x-path.x,cam.position.z-path.z)
   if(d>165)continue
   if(path.line&&d<distance){nearest=path;distance=d}
   for(let i=0;i<5;i++){
    if(count>=12)break
    if(!people[count]){
     const actor=tourist?hikerModel(tourist):traveller('walk',undefined,count)
     actor.body.scale.setScalar(.92+count%3*.045)
     group.add(actor.body)
     people.push(actor)
    }
    const person=people[count++]
    const phase=time*.24+i*1.75
    const walking=i<3
    const along=walking?path.along+sin(phase)*path.span:1.2+i*.85
    const side=i===0?-path.side:path.side+(i%2)*.52
    const p=offset(path,along,side)
    person.body.visible=true
    person.body.position.set(p.x,path.line?path.y:height(p.x,p.z),p.z)
    person.body.rotation.y=-path.angle+(walking?cos(phase)>0?-PI/2:PI/2:0)
    person.animate(dt,0,walking?time*5+i:0,0,walking?Math.abs(cos(phase))*path.span*.24*dt:0,3)
   }
  }
  for(let i=count;i<people.length;i++)people[i].body.visible=false
  if(nearest&&day>.34&&(season==='winter'||season==='summer')){
   if(!games.has(season)){
    const game=gathering(season==='winter')
    games.set(season,game)
    group.add(game.group)
   }
   const game=games.get(season)
   const p=offset(nearest,1,9.45)
   game.group.visible=true
   game.group.position.set(p.x,nearest.y+.02,p.z)
   game.group.rotation.y=-nearest.angle
   game.animate(time)
  }
 }
}
