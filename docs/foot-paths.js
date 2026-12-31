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
 function join(a,b,rate){
  const length=hypot(a.x-b.x,a.z-b.z)
  if(!length)return
  a.edges.push({to:b,cost:length*rate});b.edges.push({to:a,cost:length*rate})
 }
 function line(points,rate){
  for(let i=2;i<points.length;i+=2){
   const [x,z,u,v]=points.slice(i-2,i+2)
   if(footShut(x,z)||footShut(u,v))continue
   const a=node(x,z),b=node(u,v)
   join(a,b,rate);segments.push([a,b,rate])
  }
 }
 for(const [,,points] of paths)line(points,1)
 // A street is walked where no path runs beside it.
 for(const [width,,points] of roads)line(points,width<=3.5?1:1.5)
 for(const points of [...footLinks,...extra])line(points,1)
 for(const n of nodes.values())put(n.x,n.z,n)
 for(const a of nodes.values())for(const b of around(a.x,a.z))if(a!==b&&(a.x<b.x||a.x===b.x&&a.z<b.z)&&hypot(a.x-b.x,a.z-b.z)<5)join(a,b,1.5)
 // A path that ends just short of another one continues onto it.
 cells.clear()
 for(const s of segments){
  const [a,b]=s,n=ceil(hypot(a.x-b.x,a.z-b.z)/size)+1
  for(let i=0;i<=n;i++)put(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,s)
 }
 for(const n of [...nodes.values()]){
  if(n.edges.length!==1)continue
  let best=12,found
  for(const [a,b,rate] of around(n.x,n.z)){
   if(a===n||b===n)continue
   const dx=b.x-a.x,dz=b.z-a.z,t=max(0,min(1,((n.x-a.x)*dx+(n.z-a.z)*dz)/(dx*dx+dz*dz))),x=a.x+t*dx,z=a.z+t*dz,gap=hypot(x-n.x,z-n.z)
   if(gap<best){best=gap;found={a,b,rate,x,z}}
  }
  if(!found)continue
  const middle={x:found.x,z:found.z,edges:[]}
  join(middle,found.a,found.rate);join(middle,found.b,found.rate);join(n,middle,1)
 }
 const left=new Set(nodes.values())
 let town=new Set()
 for(const start of left){
  const set=new Set([start])
  for(const a of set){left.delete(a);for(const e of a.edges)set.add(e.to)}
  if(set.size>town.size)town=set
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
  routes(from,targets){
   const cost=new Map([[from,0]]),back=new Map(),done=new Set(),rest=new Set(targets),queue=heap()
   queue.push(0,from)
   while(queue.size&&rest.size){
    const [c,n]=queue.pop()
    if(done.has(n))continue
    done.add(n);rest.delete(n)
    for(const e of n.edges){
     const next=c+e.cost
     if(next<(cost.get(e.to)??Infinity)){cost.set(e.to,next);back.set(e.to,n);queue.push(next,e.to)}
    }
   }
   return targets.map(to=>{
    const points=[]
    for(let n=to;n;n=back.get(n))points.unshift([n.x,n.z])
    const length=points.reduce((s,p,i)=>i?s+hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]):0,0)
    return {points,length}
   })
  }
 }
}
