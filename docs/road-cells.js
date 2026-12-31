// The roads of the airport and the mountains fill thousands of 100 m cells,
// although a visitor of the city never drives there. Sort a road into cells
// only when somebody asks about its surroundings.
const block=40
export function roadCells(stride){
 const cells=new Map(),waiting=new Map(),open=new Set()
 const blockOf=(a,b)=>Math.floor(a/block)*4096+Math.floor(b/block)
 // The points of a road are read when its block opens. `make` builds one record.
 function place(road,only){
  const {points,margin,make}=road
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i]
   let record
   const a1=Math.floor((Math.max(x,u)+margin)/100),b0=Math.floor((Math.min(z,v)-margin)/100),b1=Math.floor((Math.max(z,v)+margin)/100)
   for(let a=Math.floor((Math.min(x,u)-margin)/100);a<=a1;a++)for(let b=b0;b<=b1;b++){
    if(blockOf(a,b)!==only)continue
    record??=make(points[i-1],points[i])
    if(!record)break
    const k=a*stride+b,list=cells.get(k)
    if(list)list.push(record)
    else cells.set(k,[record])
   }
  }
 }
 return {
  add(points,margin,make){
   const road={points,margin,make},blocks=new Set()
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],size=block*100
    for(let a=Math.floor((Math.min(x,u)-margin)/size);a<=Math.floor((Math.max(x,u)+margin)/size);a++)
     for(let b=Math.floor((Math.min(z,v)-margin)/size);b<=Math.floor((Math.max(z,v)+margin)/size);b++)blocks.add(a*4096+b)
   }
   for(const key of blocks){
    if(open.has(key))place(road,key)
    else if(waiting.has(key))waiting.get(key).push(road)
    else waiting.set(key,[road])
   }
  },
  at(x,z){
   const a=Math.floor(x/100),b=Math.floor(z/100),key=blockOf(a,b),roads=waiting.get(key)
   if(roads){
    waiting.delete(key);open.add(key)
    for(const road of roads)place(road,key)
   }
   return cells.get(a*stride+b)
  }
 }
}
