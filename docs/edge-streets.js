import * as T from './three.module.min.js'
import {airportAt,inAirport} from './airport.js?v=21329'

// North of -7300 the moving street texture gives way to the airport road.
// Its own terrain starts at -9000, so the streets of Podkumok between the two
// are draped over the visible city surface.
export const cityEdge=(x,z)=>z> -9000&&x<8000
// Gravel streets from the 2025 panoramas, map.json road numbers.
const gravel=new Set([858,2030])
// Field tracks that road-paint.js does not pave either.
const tracks=new Set([195,1358])
// Солнечная in the regional survey, by OSM way.
const regionalGravel=new Set([331189502,1215901215])
export const looseRoad=id=>regionalGravel.has(id)

// The regional survey already draws some of these streets a few metres aside.
function drawn(name,x,z,u,v){
 const a=(x+u)/2,b=(z+v)/2
 if(airportAt(a,b))return true
 const hit=airportAt(a,b,8)
 if(!hit||(hit.name||'')!==(name||''))return false
 const along=Math.abs((u-x)*hit.dx+(v-z)*hit.dz)
 return along>.94*Math.hypot(u-x,v-z)*Math.hypot(hit.dx,hit.dz)
}

// Call before the city streets join the contact index of the airport road.
export function edgeStreets(roads){
 const pieces=[]
 for(const [id,[width,name,line]] of roads.entries()){
  // The highway carriageways belong to the corridor.
  if(width<3||width>=6||tracks.has(id))continue
  const fresh=[]
  let total=0,doubled=0
  for(let i=2;i<line.length;i+=2){
   const [x,z,u,v]=line.slice(i-2,i+2),length=Math.hypot(u-x,v-z)
   if(!inAirport(x,z)&&!inAirport(u,v)||!cityEdge(x,z)||!cityEdge(u,v))continue
   total+=length
   if(drawn(name,x,z,u,v))doubled+=length
   else fresh.push([x,z,u,v,width,gravel.has(id)])
  }
  if(doubled<.8*total)pieces.push(...fresh)
 }
 return pieces
}

export function edgeMesh(pieces,surface){
 const position=[],shade=[],index=[]
 const asphalt=new T.Color('#56585a'),stone=new T.Color('#b5a98f'),side=new T.Color('#9f9379'),lane=new T.Color('#a9a59b')
 for(const [x,z,u,v,width,loose] of pieces){
  const length=Math.hypot(u-x,v-z)
  if(length<.1)continue
  const dx=(u-x)/length,dz=(v-z)/length,w=width/2
  // Lap the joints so that bends leave no wedge of grass.
  const lap=Math.min(.9,w*.3),steps=Math.max(1,Math.ceil((length+2*lap)/5))
  const top=loose?stone:width<4?lane:asphalt
  const rows=[[-w-.5,-.25,side],[-w,.16,top],[0,.17,top],[w,.16,top],[w+.5,-.25,side]]
  for(let i=0;i<=steps;i++){
   const s=-lap+(length+2*lap)*i/steps,base=position.length/3
   for(const [j,[d,lift,color]] of rows.entries()){
    const a=x+dx*s-dz*d,b=z+dz*s+dx*d
    position.push(a,surface(a,b)+lift,b)
    shade.push(color.r,color.g,color.b)
    if(i&&j){
     const p=base+j,q=p-rows.length
     index.push(q-1,q,p-1,q,p,p-1)
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
 g.setIndex(index);g.computeVertexNormals()
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 mesh.name='Улицы Подкумка'
 return mesh
}
