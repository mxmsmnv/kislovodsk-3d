// Walking routes between any two places of the town, found in the browser.
// The network is put together from the footpaths and streets of the map on the
// first request, it is not needed until a visitor makes a day of their own.
const {hypot,floor,ceil,min,max}=Math

// Joins missing in the data: Solzhenitsyn Street to Shalyapin Street, and the
// upper gate of the Old Lake to the lane with the aeroplane.
export const footLinks=[[347,-93,374,-48],[-2029,-1428,-1961,-1431]]
// The underpass by the station and the arch over a pavement have no floor on
// the map, and a wall stands across the way up to the Kirov monument.
export const footClosed=[[20,-150,60,-135],[-10,-252,12,-230],[-64,-113,-57,-100]]
export const footShut=(x,z)=>footClosed.some(([l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b)

// A taxi stops in a named street. The wide alleys of the park, the terrenkurs
// and the pedestrian streets (up to five metres in the data) are not for cars.
export const isStreet=(width,name)=>width>5&&/улица|проспект|переулок|площадь|шоссе|проезд|тупик/i.test(name)

function heap(){
 const list=[]
 return {
  get size(){return list.length},
  push(cost,node){
   let i=list.push([cost,node])-1
   while(i){const k=(i-1)>>1;if(list[k][0]<=list[i][0])break;[list[i],list[k]]=[list[k],list[i]];i=k}
  },
  pop(){
   const top=list[0],tail=list.pop()
   if(list.length){
    let i=0;list[0]=tail
    for(;;){
     let k=2*i+1
     if(k>=list.length)break
     if(k+1<list.length&&list[k+1][0]<list[k][0])k++
     if(list[k][0]>=list[i][0])break
     ;[list[i],list[k]]=[list[k],list[i]];i=k
    }
   }
   return top
  }
 }
}
// paths and roads as in map.json: [width, name, [x,z,x,z…]].
export function footNetwork(paths,roads,extra=[]){
 const nodes=new Map(),size=30,cells=new Map(),segments=[]
 const cell=(x,z)=>floor(x/size)*100003+floor(z/size)
 const put=(x,z,item)=>{const k=cell(x,z);if(!cells.has(k))cells.set(k,new Set());cells.get(k).add(item)}
 function around(x,z){
  const out=[]
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=cells.get(cell(x+i*size,z+j*size));if(c)out.push(...c)}
  return out
 }
 function node(x,z){
  const key=x+','+z
  if(!nodes.has(key))nodes.set(key,{x,z,edges:[]})
  return nodes.get(key)
 }
 function join(a,b,rate,drive=0){
  const length=hypot(a.x-b.x,a.z-b.z)
  if(!length)return
  a.edges.push({to:b,cost:length*rate,drive:length*drive});b.edges.push({to:a,cost:length*rate,drive:length*drive})
 }
 function line(points,rate,drive=0){
  for(let i=2;i<points.length;i+=2){
   const [x,z,u,v]=points.slice(i-2,i+2)
   if(footShut(x,z)||footShut(u,v))continue
   const a=node(x,z),b=node(u,v)
   join(a,b,rate,drive);segments.push([a,b,rate,drive])
   if(drive)a.road=b.road=true
   if(drive===1)a.street=b.street=true
  }
 }
 for(const [,,points] of paths)line(points,1)
 // A street is walked where no path runs beside it.
 // Nameless roads join the streets, a car takes them unwillingly.
 for(const [width,name,points] of roads)line(points,width<=3.5?1:1.5,isStreet(width,name)?1:width>5&&!name?3:0)
 for(const points of [...footLinks,...extra])line(points,1)
 for(const n of nodes.values())put(n.x,n.z,n)
 for(const a of nodes.values())for(const b of around(a.x,a.z))if(a!==b&&(a.x<b.x||a.x===b.x&&a.z<b.z)&&hypot(a.x-b.x,a.z-b.z)<5)join(a,b,1.5,a.road&&b.road?1:0)
 // A path that ends just short of another one continues onto it.
 cells.clear()
 for(const s of segments){
  const [a,b]=s,n=ceil(hypot(a.x-b.x,a.z-b.z)/size)+1
  for(let i=0;i<=n;i++)put(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,s)
 }
 for(const n of [...nodes.values()]){
  if(n.edges.length!==1)continue
  let best=12,found
  for(const [a,b,rate,drive] of around(n.x,n.z)){
   if(a===n||b===n)continue
   const dx=b.x-a.x,dz=b.z-a.z,t=max(0,min(1,((n.x-a.x)*dx+(n.z-a.z)*dz)/(dx*dx+dz*dz))),x=a.x+t*dx,z=a.z+t*dz,gap=hypot(x-n.x,z-n.z)
   if(gap<best){best=gap;found={a,b,rate,drive,x,z}}
  }
  if(!found)continue
  const middle={x:found.x,z:found.z,edges:[]}
  join(middle,found.a,found.rate,found.drive);join(middle,found.b,found.rate,found.drive);join(n,middle,1,n.road&&found.drive?1:0)
 }
 const left=new Set(nodes.values())
 let town=new Set()
 for(const start of left){
  const set=new Set([start])
  for(const a of set){left.delete(a);for(const e of a.edges)set.add(e.to)}
  if(set.size>town.size)town=set
 }
 let traffic=new Set()
 const cars=new Set([...town].filter(n=>n.street))
 while(cars.size){
  const [start]=cars,set=new Set([start])
  for(const a of set){cars.delete(a);for(const e of a.edges)if(e.drive)set.add(e.to)}
  if(set.size>traffic.size)traffic=set
 }
 function trace(to,back){
  const points=[]
  for(let n=to;n;n=back.get(n))points.unshift([n.x,n.z])
  return {to,points,length:points.reduce((s,p,i)=>i?s+hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]):0,0)}
 }
 function search(from,enough,price){
  const cost=new Map([[from,0]]),back=new Map(),done=new Set(),queue=heap()
  queue.push(0,from)
  while(queue.size){
   const [c,n]=queue.pop()
   if(done.has(n))continue
   done.add(n)
   if(enough(n))return {back,done,last:n}
   for(const e of n.edges){
    if(!e[price])continue
    const next=c+e[price]
    if(next<(cost.get(e.to)??Infinity)){cost.set(e.to,next);back.set(e.to,n);queue.push(next,e.to)}
   }
  }
  return {back,done,last:null}
 }
 return {
  size:town.size,
  // The closest point of the network, or nothing when the place is far from it.
  near(x,z,limit=400){
   let best=null,gap=limit
   for(const n of town){const d=hypot(n.x-x,n.z-z);if(d<gap){gap=d;best=n}}
   return best
  },
  // Shortest ways from one point to the listed ones, as lines of [x,z].
  // By car along the streets, null where it cannot get.
  routes(from,targets,car=false){
   const rest=new Set(targets),{back,done}=search(from,n=>{rest.delete(n);return !rest.size},car?'drive':'cost')
   return targets.map(to=>done.has(to)?trace(to,back):null)
  },
  // The way on foot to the closest street where a taxi can stop.
  stand(from){
   const {back,last}=search(from,n=>n.street&&traffic.has(n),'cost')
   const way=last&&trace(last,back)
   // Park paths often pass a street without a joint in the data.
   let gap=120,kerb=null
   for(const n of traffic){const d=n.street?hypot(n.x-from.x,n.z-from.z):Infinity;if(d<gap){gap=d;kerb=n}}
   return kerb&&(!way||way.length>gap*2)?{to:kerb,points:[[from.x,from.z],[kerb.x,kerb.z]],length:gap*1.3}:way
  }
 }
}
