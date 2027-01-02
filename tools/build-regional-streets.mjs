// node tools/build-regional-streets.mjs <north-caucasus.osm.pbf>
// Улицы городов и посёлков вокруг Кисловодска из выгрузки Geofabrik (ODbL).
// 1. Убирает из kmv-network.js участки, уже проложенные обзорами трассы и вокзалов.
// 2. Собирает недостающие улицы в regional-streets.bin.
// 3. Сдвигает с проезжей части дома и деревья региональных слоёв.
// Повторный запуск на тех же данных ничего не меняет.
import {readFileSync,writeFileSync,openSync,readSync,statSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
const at=name=>new URL('../docs/'+name,import.meta.url)
const load=name=>import(at(name))
const {hypot,floor,ceil,max,min,round,abs,cos,sin,PI}=Math
const source=process.argv[2]
if(!source)throw Error('Укажите файл north-caucasus.osm.pbf')

const street=/^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)(_link)?$/
// How far the streets of a settlement reach from its centre, in metres.
const reach={city:7500,town:4500,village:3000,hamlet:900}
function readStreets(file){
 const fd=openSync(file),size=statSync(file).size,text=new TextDecoder()
 const varint=(b,s)=>{let r=0,m=1,c;do{c=b[s.p++];r+=(c&127)*m;m*=128}while(c&128);return r}
 const signed=n=>n%2?-(n+1)/2:n/2
 function* fields(b){
  const s={p:0}
  while(s.p<b.length){
   const tag=varint(b,s),kind=tag&7
   if(kind===0)yield [tag>>>3,varint(b,s)]
   else if(kind===2){const n=varint(b,s);yield [tag>>>3,b.subarray(s.p,s.p+n)];s.p+=n}
   else s.p+=kind===5?4:8
  }
 }
 const packed=b=>{const s={p:0},o=[];while(s.p<b.length)o.push(varint(b,s));return o}
 const read=(n,p)=>{const b=Buffer.alloc(n);readSync(fd,b,0,n,p);return b}
 const nodes=new Map(),ways=[],places=[]
 for(let pos=0;pos<size;){
  const length=read(4,pos).readUInt32BE()
  const head=Object.fromEntries(fields(read(length,pos+4))),body=read(head[3],pos+4+length)
  pos+=4+length+head[3]
  if(text.decode(head[1])!=='OSMData')continue
  let raw
  for(const [f,v] of fields(body)){if(f===1)raw=v;if(f===3)raw=inflateSync(v)}
  const strings=[],groups=[];let grain=100,south=0,west=0
  for(const [f,v] of fields(raw)){
   if(f===1)for(const [,s] of fields(v))strings.push(s)
   if(f===2)groups.push(v)
   if(f===17)grain=v
   if(f===19)south=v
   if(f===20)west=v
  }
  const word=i=>text.decode(strings[i])
  for(const group of groups)for(const [f,v] of fields(group)){
   if(f===2){
    const row=Object.fromEntries(fields(v)),ids=packed(row[1]),lat=packed(row[8]),lon=packed(row[9])
    const marks=packed(row[10]??[])
    let id=0,y=0,x=0,m=0
    for(let i=0;i<ids.length;i++){
     id+=signed(ids[i]);y+=signed(lat[i]);x+=signed(lon[i])
     const a=(west+grain*x)*1e-9,b=(south+grain*y)*1e-9
     const inside=a>41.1&&a<43.3&&b>43.2&&b<44.35
     if(inside)nodes.set(id,[(a-42.72)*80340,(43.9-b)*111120])
     let place,name
     while(marks[m]){
      const key=word(marks[m++]),value=marks[m++]
      if(key==='place')place=word(value)
      if(key==='name')name=word(value)
     }
     m++
     if(inside&&name&&reach[place])places.push([name,...nodes.get(id),reach[place]])
    }
   }else if(f===3){
    const row=Object.fromEntries(fields(v)),values=packed(row[3]??[]),tags={}
    packed(row[2]??[]).forEach((k,i)=>tags[word(k)]=word(values[i]))
    if(!street.test(tags.highway)||tags.area==='yes'||tags.tunnel==='yes')continue
    let id=0
    ways.push([row[1],tags,packed(row[8]).map(n=>id+=signed(n))])
   }
  }
 }
 return {places,ways:ways.map(([id,tags,refs])=>[id,tags,refs.map(r=>nodes.get(r)).filter(Boolean)]).filter(w=>w[2].length>1)}
}

class Lines{
 cells=new Map()
 add(points,owner){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],length=hypot(b[0]-a[0],b[1]-a[1])
   if(!length)continue
   const edge={a,b,length,owner},keys=new Set()
   for(let s=0;s<=length+12;s+=12){
    const t=min(1,s/length)
    keys.add(floor((a[0]+(b[0]-a[0])*t)/25)*65536+floor((a[1]+(b[1]-a[1])*t)/25))
   }
   for(const k of keys){const list=this.cells.get(k);if(list)list.push(edge);else this.cells.set(k,[edge])}
  }
 }
 near(x,z,limit,accept){
  let best
  const n=ceil(limit/25),u=floor(x/25),v=floor(z/25)
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const e of this.cells.get((u+i)*65536+v+j)??[]){
   if(accept&&!accept(e))continue
   const dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1]
   const t=max(0,min(1,((x-e.a[0])*dx+(z-e.a[1])*dz)/e.length**2))
   const d=hypot(x-e.a[0]-t*dx,z-e.a[1]-t*dz)
   if(d<=limit&&(!best||d<best.d))best={d,e}
  }
  return best
 }
}
const length=p=>p.reduce((s,q,i)=>i?s+hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0,0)
// The stretches of an axis that no parallel carriageway covers yet.
function uncovered(axis,lines,limit,inside=()=>true){
 const out=[]
 let run
 for(let i=1;i<axis.length;i++){
  const a=axis[i-1],b=axis[i],l=hypot(b[0]-a[0],b[1]-a[1])
  if(!l)continue
  const n=ceil(l/12)
  let hits=0
  for(let j=0;j<n;j++){
   const t=(j+.5)/n
   if(lines.near(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,limit,e=>
    abs((b[0]-a[0])*(e.b[0]-e.a[0])+(b[1]-a[1])*(e.b[1]-e.a[1]))/l/e.length>.94))hits++
  }
  if(hits>n/2||!inside(...a)||!inside(...b)){run=null;continue}
  if(run)run.push(b)
  else out.push(run=[a,b])
 }
 return out
}
// Corners within the error go, crossings with other streets stay.
function simplify(points,error){
 const fixed=[...points.keys()].filter(i=>!i||i===points.length-1||crossings.has(points[i]))
 const keep=new Set(fixed),stack=fixed.slice(1).map((b,i)=>[fixed[i],b])
 while(stack.length){
  const [a,b]=stack.pop(),[x,z]=points[a],dx=points[b][0]-x,dz=points[b][1]-z,l=dx*dx+dz*dz
  let worst=error,split
  for(let i=a+1;i<b;i++){
   const u=points[i][0]-x,v=points[i][1]-z,t=l?max(0,min(1,(u*dx+v*dz)/l)):0,d=hypot(u-t*dx,v-t*dz)
   if(d>worst){worst=d;split=i}
  }
  if(split){keep.add(split);stack.push([a,split],[split,b])}
 }
 return points.filter((_,i)=>keep.has(i))
}

const [air,kmv,rail,mara,resort,khasaut,gum,jily,elbrus]=await Promise.all(['airport-data.js','kmv-network.js','rail-data.js','mara-data.js','resort-data.js','khasaut-data.js','gum-road.js','jily.js','airport-rural.js'].map(load))
const {inMap,inHighlands}=jily,{roadsideHouses,roadsideTrees}=elbrus
const pairs=p=>p.length&&!Array.isArray(p[0])?Array.from({length:p.length/2},(_,i)=>[p[2*i],p[2*i+1]]):p

// Station approaches that lie under the A-157 itself.
{
 const highway=new Lines
 highway.add(air.airportLine,{})
 const text=readFileSync(at('rail-data.js'),'utf8'),start=text.indexOf('export const stationRoads=[')
 const blocks=text.slice(start).split(/\n(?= \[")/),roads=rail.stationRoads
 if(blocks.length!==roads.length+1)throw Error('Формат stationRoads изменился')
 const under=new Set(roads.filter(([name,,p])=>!name&&!uncovered(p,highway,3).some(q=>length(q)>6)))
 const kept=blocks.filter((_,i)=>!i||!under.has(roads[i-1]))
 if(under.size){
  writeFileSync(at('rail-data.js'),text.slice(0,start)+kept.join('\n')+(under.has(roads.at(-1))?'\n]\n':''))
  rail.stationRoads.splice(0,roads.length,...roads.filter(r=>!under.has(r)))
 }
 console.log('под трассой',under.size)
}
// 1. The corridor surveys keep their graded heights, the later network yields.
const older=new Lines
for(const axis of [air.airportLine,...air.airportBranches.map(r=>r[3]),...rail.stationRoads.map(r=>r[2])])older.add(axis,{})
const network=[]
for(const row of kmv.kmvNetwork){
 const rest=uncovered(row[5],older,3)
 if(row[4]){
  if(rest.reduce((s,p)=>s+length(p),0)>30)network.push(row)
  continue
 }
 for(const points of rest)if(rest.length===1&&points.length===row[5].length||length(points)>=6)network.push([...row.slice(0,5),points])
}
const head=readFileSync(at('kmv-network.js'),'utf8').split('\n').slice(0,2).join('\n')
writeFileSync(at('kmv-network.js'),head+'\nexport const kmvNetwork=[\n'+network.map(r=>' '+JSON.stringify(r)).join(',\n')+'\n]\n')
console.log('сеть КМВ',kmv.kmvNetwork.length,'→',network.length)

// 2. The streets that no layer draws.
const drawn=new Lines,width=Symbol()
const put=(points,w)=>drawn.add(pairs(points),{w})
put(air.airportLine,7.6)
for(const [,w,,p] of air.airportBranches)put(p,w)
for(const [,w,p] of rail.stationRoads)put(p,w)
for(const r of network)put(r[5],r[1])
for(const [,w,p] of [...mara.maraStreets,...resort.resortStreets])put(p,w)
for(const p of [mara.maraLine,resort.dombayLine,resort.arkhyzLine,gum.gumLine])put(p,6.8)
for(const [w,,p] of [jily.road,jily.plateauRoad,jily.honeyRoad,jily.khasautRoad,...jily.khasautStreets])put(p,w)
// The city map uses its own scale along the X axis.
for(const [w,,line] of JSON.parse(readFileSync(at('map.json'))).r){
 const p=pairs(line)
 if(p.some(([x,z])=>x>6820||z< -7300||x< -7800))put(p.map(([x,z])=>[x*80340/80200,z]),w)
}
const plain=(x,z)=>x>=-7300&&x<=44740&&z>=-46080&&z<=-2100&&(z<=-9000||x>=8000)
const hills=(x,z)=>x< -12020&&inMap(x,z)&&!inHighlands(x,z)
const survey=readStreets(source),crossings=new Set
{
 const seen=new Set
 for(const [,,points] of survey.ways)for(const p of points)seen.has(p)?crossings.add(p):seen.add(p)
}
const names=[],nameIds=new Map(),streets=[]
const word=name=>{
 if(!nameIds.has(name)){nameIds.set(name,names.length);names.push(name)}
 return nameIds.get(name)
}
word('')
function settlement([x,z]){
 let best=1,name=''
 for(const [n,u,v,r] of survey.places){const d=hypot(x-u,z-v)/r;if(d<best){best=d;name=n}}
 return name
}
// The second pass closes the short gaps left beside parallel carriageways.
for(const [limit,shortest] of [[5,15],[3.2,3]]){
 const found=[]
 for(const [,tags,points] of survey.ways){
  const main=/primary|secondary|tertiary|trunk|motorway/.test(tags.highway)
  const w=main?6.5:tags.highway==='living_street'?4:+tags.lanes===1?3.5:tags.name?5:4.5
  const loose=/unpaved|ground|gravel|dirt|compacted|sand|earth|mud|grass/.test(tags.surface??'')
  for(const inside of [plain,hills])for(const run of uncovered(points,drawn,limit,inside)){
   if(length(run)<shortest)continue
   const line=simplify(run,.5),town=tags.name?settlement(line[line.length>>1]):''
   found.push([w,loose,word((town?town+' · ':'')+(tags.name??'')),line.map(p=>[round(p[0]*2),round(p[1]*2)])])
  }
 }
 console.log('проход',limit,found.length,round(found.reduce((s,r)=>s+length(r[3])/2000,0)),'км')
 for(const r of found){streets.push(r);drawn.add(r[3].map(([x,z])=>[x/2,z/2]),{w:r[0]})}
}
// Header, streets [width, loose, name, count, first point], points, names in UTF-8.
const total=streets.reduce((s,r)=>s+r[3].length,0),label=Buffer.from(JSON.stringify(names))
const info=new Int32Array(3+streets.length*3),delta=new Int16Array(total*2)
info.set([streets.length,total,label.length])
let cursor=0
for(const [i,[w,loose,name,line]] of streets.entries()){
 info.set([round(w*10)|loose<<7|name<<8,line[0][0],line[0][1]],3+i*3)
 let [x,z]=line[0]
 for(const [j,[u,v]] of line.entries()){
  const a=j?u-x:line.length,b=j?v-z:0
  if(abs(a)>32767||abs(b)>32767)throw Error('Длинный отрезок')
  delta[cursor++]=a;delta[cursor++]=b
  x=u;z=v
 }
}
writeFileSync(at('regional-streets.bin'),Buffer.concat([Buffer.from(info.buffer),Buffer.from(delta.buffer),label]))
console.log('улицы',streets.length,'точек',total,'км',round(streets.reduce((s,r)=>s+length(r[3])/2000,0)),'имён',names.length)

// 3. Houses and trees leave the carriageways.
const rails=new Lines
for(const axis of [rail.railNorth,rail.railSouth,...rail.railYard.map(r=>r[1])])rails.add(axis,{})
function clearance(x,z,w,d,a){
 const c=cos(a),s=sin(a)
 let gap=9
 const nu=max(2,ceil(w/5)),nv=max(2,ceil(d/5))
 for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
  const u=(i/nu-.5)*w,v=(j/nv-.5)*d,p=x+u*c-v*s,q=z+u*s+v*c
  const hit=drawn.near(p,q,14)
  if(hit)gap=min(gap,hit.d-hit.e.owner.w/2)
  if(rails.near(p,q,4))gap=min(gap,-1)
 }
 return gap
}
function neighbours(rows){
 const cells=new Map(),key=(x,z)=>floor(x/40)*65536+floor(z/40)
 const add=r=>{const k=key(r[0],r[1]);if(!cells.has(k))cells.set(k,new Set);cells.get(k).add(r)}
 rows.forEach(add)
 return {add,remove:r=>cells.get(key(r[0],r[1])).delete(r),
  crowded(x,z,w,d,self){
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(const r of cells.get(key(x+i*40,z+j*40))??[]){
    if(r!==self&&hypot(r[0]-x,r[1]-z)<(min(w,d)+min(r[2],r[3]))/2+.5)return true
   }
   return false
  }}
}
// [x, z, width, depth, angle] → a free spot within 24 m, or nothing.
function relocate(row,near,grain){
 const [x,z,w,d,a]=row
 for(let r=grain;r<=24;r+=grain){
  let best
  for(let k=0;k<24;k++){
   const u=round((x+r*cos(k*PI/12))/grain)*grain,v=round((z+r*sin(k*PI/12))/grain)*grain
   if(near.crowded(u,v,w,d,row))continue
   const gap=clearance(u,v,w,d,a)
   if(gap>=.6&&(!best||gap>best[2]))best=[u,v,gap]
  }
  if(best)return best
 }
}
const counts=[]
function clearHouses(file,rows){
 let text=readFileSync(at(file),'utf8'),moved=0,left=0
 const near=neighbours(rows)
 for(const row of rows){
  if(clearance(...row)>=-.3)continue
  const spot=relocate(row,near,1)
  const old='['+row[0]+','+row[1]+','
  if(!spot||text.split(old).length!==2){left++;continue}
  text=text.replace(old,'['+spot[0]+','+spot[1]+',')
  near.remove(row);near.add([spot[0],spot[1],...row.slice(2)]);moved++
 }
 if(moved)writeFileSync(at(file),text)
 counts.push(file+': сдвинуто '+moved+', осталось '+left)
}
clearHouses('rail-data.js',rail.railHouses)
clearHouses('airport-rural.js',roadsideHouses)
clearHouses('mara-data.js',mara.maraHouses)
clearHouses('resort-data.js',resort.resortHouses)
{
 const bytes=readFileSync(at('kmv-objects.bin')),data=new Uint16Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
 const x0=-7320,z0=-46100,out=[],rows=[]
 for(let i=0;i<data.length;i+=5){
  const w=data[i+2],house=data[i+4]===4
  rows.push([x0+2*data[i],z0+2*data[i+1],w,house?w*.72:w,0,data[i+3],data[i+4]])
 }
 const near=neighbours(rows.filter(r=>r[6]===4))
 let moved=0,small=0,gone=0
 for(const row of rows){
  const house=row[6]===4
  if(house?clearance(...row)>=-.3:!(t=>t&&t.d<t.e.owner.w/2+.8)(drawn.near(row[0],row[1],8))){out.push(row);continue}
  let spot,next=row
  if(house){
   for(const k of [1,.8,.62]){
    next=[row[0],row[1],max(6,round(row[2]*k)),max(6,round(row[2]*k))*.72,0,row[5],4]
    spot=clearance(...next)>=0?next:relocate(next,near,2)
    if(spot){if(k<1)small++;break}
   }
  }else for(let r=2;r<=12&&!spot;r+=2)for(let k=0;k<12&&!spot;k++){
   const x=x0+2*round((row[0]-x0+r*cos(k*PI/6))/2),z=z0+2*round((row[1]-z0+r*sin(k*PI/6))/2)
   const hit=drawn.near(x,z,8)
   if(!hit||hit.d>hit.e.owner.w/2+1.2)spot=[x,z]
  }
  if(!spot){gone++;if(house)near.remove(row);continue}
  const placed=[spot[0],spot[1],...next.slice(2)]
  if(house){near.remove(row);near.add(placed)}
  out.push(placed);moved++
 }
 const packed=new Uint16Array(out.length*5)
 out.forEach(([x,z,w,,,h,kind],i)=>packed.set([round((x-x0)/2),round((z-z0)/2),w,h,kind],i*5))
 writeFileSync(at('kmv-objects.bin'),Buffer.from(packed.buffer))
 counts.push('kmv-objects.bin: сдвинуто '+moved+', из них уменьшено '+small+', убрано '+gone)
}
console.log(counts.join('\n'))
