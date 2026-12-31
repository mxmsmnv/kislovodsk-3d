// Offline conversion of VALID avatars (MIT, © 2022 Tiffany Do, see NOTICE.md)
// for the map. Usage, on macOS with cwebp installed:
//   node tools/bake-people.mjs <folder with *.fbx> <work folder> docs/people-assets
// Each avatar of about 50 000 triangles becomes one vertex buffer with a near
// and a far index list, 22 joints and a single small texture. Animation is
// not stored: people-motion.js builds it from the joint positions.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {inflateSync,gzipSync} from 'node:zlib'

const [,,input,work,output]=process.argv
export const joints='Hips Spine Spine1 Spine2 Neck Head LeftShoulder LeftArm LeftForeArm LeftHand RightShoulder RightArm RightForeArm RightHand LeftUpLeg LeftLeg LeftFoot LeftToeBase RightUpLeg RightLeg RightFoot RightToeBase'.split(' ')
// Files are numbered in this order. The first six are women.
const order='White_F_1_Casual White_F_2_Casual MENA_F_2_Casual Asian_F_2_Casual White_F_3_Casual Hispanic_F_1_Casual White_M_1_Casual White_M_3_Casual Black_M_1_Casual White_M_3_Busi MENA_M_2_Casual White_M_2_Casual Asian_M_3_Casual'.split(' ')
const size=512,strip=64,near=4800,far=850

// Binary FBX reader, limited to what these files contain.
function parse(file){
 const b=fs.readFileSync(file),wide=b.readUInt32LE(23)>=7500
 let o=27
 const int=()=>{const r=wide?Number(b.readBigUInt64LE(o)):b.readUInt32LE(o);o+=wide?8:4;return r}
 function property(){
  const t=String.fromCharCode(b[o++]),at=o
  if(t==='Y'){o+=2;return b.readInt16LE(at)}
  if(t==='C')return b[o++]
  if(t==='I'){o+=4;return b.readInt32LE(at)}
  if(t==='F'){o+=4;return b.readFloatLE(at)}
  if(t==='D'){o+=8;return b.readDoubleLE(at)}
  if(t==='L'){o+=8;return Number(b.readBigInt64LE(at))}
  const n=b.readUInt32LE(o);o+=4
  if(t==='S'||t==='R'){const s=b.subarray(o,o+n);o+=n;return t==='S'?s.toString():s}
  const packed=b.readUInt32LE(o),length=b.readUInt32LE(o+4);o+=8
  let d=b.subarray(o,o+length);o+=length
  if(packed)d=inflateSync(d)
  const a=d.buffer.slice(d.byteOffset,d.byteOffset+n*{f:4,d:8,l:8,i:4,b:1}[t])
  return t==='l'?Array.from(new BigInt64Array(a),Number):new ({f:Float32Array,d:Float64Array,i:Int32Array,b:Uint8Array}[t])(a)
 }
 function node(){
  const end=int(),count=int();int()
  const l=b[o++],name=b.toString('latin1',o,o+l);o+=l
  if(!end)return null
  const n={name,p:[],c:[]}
  for(let i=0;i<count;i++)n.p.push(property())
  while(o<end){const k=node();if(!k)break;n.c.push(k)}
  o=end
  return n
 }
 const root=[]
 while(o<b.length-200){const n=node();if(!n)break;root.push(n)}
 return root
}
const get=(n,k)=>n.c.find(c=>c.name===k)
const label=n=>n.p[1].split('\0')[0]

function pixels(source,w,h,name){
 const file=path.join(work,name+'.bmp')
 execFileSync('sips',['-s','format','bmp','-z',String(h),String(w),source,'--out',file],{stdio:'ignore'})
 const b=fs.readFileSync(file),start=b.readUInt32LE(10),bits=b.readUInt16LE(28)/8,rows=b.readInt32LE(22)
 const row=Math.ceil(w*bits/4)*4,out=new Uint8Array(w*h*3)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=start+(rows>0?h-1-y:y)*row+x*bits,q=(y*w+x)*3
  out[q]=b[p+2];out[q+1]=b[p+1];out[q+2]=b[p]
 }
 return out
}

// Half-edge collapse with quadrics. Vertices are only removed, never moved,
// so every level of detail can share one vertex buffer.
function simplify(v,tris,goals){
 const n=v.length,alive=tris.map(()=>true),at=Array.from({length:n},()=>new Set())
 // v: {p,uv,key}. Positions shared by several UV wedges collapse together.
 const spot=[],spots=new Map(),wedges=[]
 for(const [i,a] of v.entries()){
  if(!spots.has(a.key)){spots.set(a.key,wedges.length);wedges.push([])}
  spot[i]=spots.get(a.key);wedges[spot[i]].push(i)
 }
 const m=wedges.length,Q=Array.from({length:m},()=>new Float64Array(10)),pos=wedges.map(w=>v[w[0]].p)
 const plane=(q,a,b,c,d,w)=>{q[0]+=w*a*a;q[1]+=w*a*b;q[2]+=w*a*c;q[3]+=w*a*d;q[4]+=w*b*b;q[5]+=w*b*c;q[6]+=w*b*d;q[7]+=w*c*c;q[8]+=w*c*d;q[9]+=w*d*d}
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],fans=Array.from({length:m},()=>new Set())
 const edges=new Map()
 for(const [t,f] of tris.entries()){
  const s=f.map(i=>spot[i]),[a,b,c]=s.map(i=>pos[i]),nn=cross(sub(b,a),sub(c,a)),l=Math.hypot(...nn)
  for(const i of s)fans[i].add(t)
  if(!l)continue
  const w=l*Math.max(...f.map(i=>v[i].weight)),u=nn.map(x=>x/l)
  for(const i of s)plane(Q[i],...u,-dot(u,a),w)
  for(let k=0;k<3;k++){
   const i=f[k],j=f[(k+1)%3],key=spot[i]<spot[j]?spot[i]+','+spot[j]:spot[j]+','+spot[i],pair=spot[i]<spot[j]?i+','+j:j+','+i
   if(!edges.has(key))edges.set(key,{a:spot[i],b:spot[j],pairs:new Set(),count:0,u})
   const e=edges.get(key);e.pairs.add(pair);e.count++
  }
 }
 // Open borders and UV seams get a wall so that outlines stay in place.
 for(const e of edges.values())if(e.count===1||e.pairs.size>1){
  const d=sub(pos[e.b],pos[e.a]),w=cross(d,e.u),l=Math.hypot(...w);if(!l)continue
  const u=w.map(x=>x/l),k=(e.count===1?8:1.5)*dot(d,d)
  for(const i of [e.a,e.b])plane(Q[i],...u,-dot(u,pos[e.a]),k)
 }
 const error=(q,p)=>{const [x,y,z]=p;return q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9]}
 const gone=new Uint8Array(m),stamp=new Uint32Array(m),heap=[]
 const push=h=>{let i=heap.push(h)-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=h[0])break;heap[i]=heap[p];i=p}heap[i]=h}
 const pop=()=>{const r=heap[0],h=heap.pop();if(!heap.length)return r;let i=0;for(;;){let k=2*i+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[k][0]>=h[0])break;heap[i]=heap[k];i=k}heap[i]=h;return r}
 const neighbours=a=>{const r=new Set();for(const t of fans[a])for(const i of tris[t])r.add(spot[i]);r.delete(a);return r}
 const price=(a,b)=>{const q=Q[a].map((x,i)=>x+Q[b][i]),d=sub(pos[a],pos[b]);return Math.max(0,error(q,pos[b]))+1e-9*dot(d,d)}
 const offer=a=>{for(const b of neighbours(a))push([price(a,b),a,b,stamp[a],stamp[b]])}
 for(let i=0;i<m;i++)offer(i)
 let count=tris.length
 const levels=[],step=goals.slice()
 while(heap.length&&step.length){
  if(count<=step[0]){levels.push(tris.filter((_,t)=>alive[t]).map(f=>f.slice()));step.shift();continue}
  const [,a,b,sa,sb]=pop()
  if(gone[a]||gone[b]||stamp[a]!==sa||stamp[b]!==sb)continue
  const common=[...fans[a]].filter(t=>fans[b].has(t));if(!common.length)continue
  // Each remaining wedge of a needs a partner on b across the shared edge.
  const map=new Map()
  for(const t of common){const f=tris[t];map.set(f.find(i=>spot[i]===a),f.find(i=>spot[i]===b))}
  let ok=true
  const rest=[...fans[a]].filter(t=>!fans[b].has(t))
  for(const t of rest){
   const f=tris[t],i=f.find(i=>spot[i]===a);if(!map.has(i)){ok=false;break}
   const c=f.map(i=>pos[spot[i]]),d=f.map(i=>spot[i]===a?pos[b]:pos[spot[i]])
   const x=cross(sub(c[1],c[0]),sub(c[2],c[0])),y=cross(sub(d[1],d[0]),sub(d[2],d[0]))
   if(dot(x,y)<.25*Math.hypot(...x)*Math.hypot(...y)){ok=false;break}
  }
  if(!ok)continue
  const shared=[...neighbours(a)].filter(i=>neighbours(b).has(i)).length;if(shared>2)continue
  for(const t of common){alive[t]=false;count--;for(const i of tris[t])fans[spot[i]].delete(t)}
  for(const t of rest){tris[t]=tris[t].map(i=>spot[i]===a?map.get(i):i);fans[b].add(t)}
  fans[a].clear();gone[a]=1;Q[b]=Q[a].map((x,i)=>x+Q[b][i])
  stamp[b]++
  for(const i of neighbours(b))push([price(i,b),i,b,stamp[i],stamp[b]])
  offer(b)
 }
 while(levels.length<goals.length)levels.push(tris.filter((_,t)=>alive[t]).map(f=>f.slice()))
 return levels
}

const parents={Thumb:'Hand',Middle:'Hand',Ring:'Hand',Pinky:'Hand',Index:'Hand',Finger:'Hand',ToeEnd:'ToeBase',Eye:'Head',HeadEnd:'Head'}
function joint(name){
 if(joints.includes(name))return joints.indexOf(name)
 const side=name.startsWith('Left')?'Left':'Right'
 for(const k in parents)if(name.includes(k))return joints.indexOf(parents[k]==='Head'?'Head':side+parents[k])
 return 0
}
export function bake(file){
 const name=path.basename(file,'.fbx'),root=parse(file),O=root.find(n=>n.name==='Objects').c
 const links=root.find(n=>n.name==='Connections').c.map(c=>[c.p[1],c.p[2]]),byId=new Map(O.map(o=>[o.p[0],o]))
 const children=id=>links.filter(l=>l[1]===id).map(l=>byId.get(l[0])).filter(Boolean)
 for(const v of O.filter(o=>o.name==='Video')){
  const q=get(v,'Content')?.p[0];if(!q?.length)continue
  const s=label(v),kind=/nm|normal/i.test(s)?'':/wig|hair/i.test(s)?'hair':'body'
  if(kind)fs.writeFileSync(path.join(work,name+'-'+kind+'.jpg'),q)
 }
 const rest={},verts=[],tris=[],seen=new Map()
 for(const g of O.filter(o=>o.name==='Geometry'&&o.p[2]==='Mesh')){
  const part=label(g);if(/Teeth|gland/.test(part))continue
  const hair=/wig/.test(part),P=get(g,'Vertices').p[0],I=get(g,'PolygonVertexIndex').p[0]
  const lu=get(g,'LayerElementUV'),U=get(lu,'UV').p[0],UI=get(lu,'UVIndex')?.p[0]
  const ln=get(g,'LayerElementNormal'),N=get(ln,'Normals').p[0],NI=get(ln,'NormalsIndex')?.p[0],byPoint=/Vert/.test(get(ln,'MappingInformationType').p[0])&&!/Polygon/.test(get(ln,'MappingInformationType').p[0])
  const W=Array.from({length:P.length/3},()=>new Map())
  for(const skin of children(g.p[0]).filter(o=>o.p[2]==='Skin'))for(const c of children(skin.p[0]).filter(o=>o.p[2]==='Cluster')){
   const bone=children(c.p[0]).find(o=>o.name==='Model'),who=label(bone),k=joint(who),m=get(c,'TransformLink').p[0]
   rest[who]??=[m[12],m[13],m[14]]
   const ix=get(c,'Indexes')?.p[0]??[],w=get(c,'Weights')?.p[0]??[]
   for(let i=0;i<ix.length;i++){const a=W[ix[i]];a.set(k,(a.get(k)??0)+w[i]);const f=a.fingers??=[];if(/Hand(Thumb|Index|Middle|Ring|Pinky)[1-3]/.test(who))f.push([who,w[i]])}
  }
  const corner=(k,vi)=>{
   const u=UI?UI[k]:k,q=byPoint?vi:k,nn=NI?NI[q]:q
   const p=[P[vi*3],P[vi*3+1],P[vi*3+2]],uv=[U[u*2],U[u*2+1]]
   const id=part+vi+'|'+uv.map(x=>x.toFixed(5))
   if(!seen.has(id)){
    seen.set(id,verts.length)
    const w=[...W[vi]].sort((a,b)=>b[1]-a[1]).slice(0,4),t=w.reduce((s,x)=>s+x[1],0)||1
    verts.push({p,uv,hair,key:part+p.map(x=>x.toFixed(4)),n:[N[nn*3],N[nn*3+1],N[nn*3+2]],w:w.length?w.map(([k,x])=>[k,x/t]):[[5,1]],fingers:W[vi].fingers??[],weight:1})
   }
   return seen.get(id)
  }
  for(let s=0,k=0;k<I.length;k++)if(I[k]<0){
   const c=[];for(let j=s;j<=k;j++)c.push(corner(j,I[j]<0?~I[j]:I[j]))
   for(let j=2;j<c.length;j++)if(new Set([c[0],c[j-1],c[j]].map(i=>verts[i].key)).size===3)tris.push([c[0],c[j-1],c[j]])
   s=k+1
  }
 }
 // Relax the fingers: the source stands in a T-pose with flat palms.
 for(const v of verts)if(v.fingers.length){
  const [who]=v.fingers.sort((a,b)=>b[1]-a[1])[0],m=who.match(/(Left|Right)Hand(\w+)(\d)/),left=m[1]==='Left'
  if(m[2]==='Thumb')continue
  for(let k=+m[3];k>=1;k--){
   const c=rest[m[1]+'Hand'+m[2]+k];if(!c)continue
   const a=(left?-1:1)*(.2+.09*k),s=Math.sin(a),o=Math.cos(a),x=v.p[0]-c[0],y=v.p[1]-c[1]
   v.p[0]=c[0]+x*o-y*s;v.p[1]=c[1]+x*s+y*o
   const [nx,ny]=v.n;v.n[0]=nx*o-ny*s;v.n[1]=nx*s+ny*o
  }
 }
 let low=Infinity,high=-Infinity;for(const v of verts){low=Math.min(low,v.p[1]);high=Math.max(high,v.p[1])}
 const metre=high-low>10?.01:1,fit=q=>[q[0]*metre,(q[1]-low)*metre,q[2]*metre]
 for(const v of verts){v.p=fit(v.p);const k=v.w[0][0];v.weight=v.hair?.8:k===5?(v.p[2]>.05?14:2):k===9||k===13?1.6:1}
 const H=(high-low)*metre
 // One texture: the body above, a strip of the tiled hair below.
 const picture=new Uint8Array(size*(size+strip)*3),body=pixels(path.join(work,name+'-body.jpg'),size,size,name)
 picture.set(body)
 const hairFile=path.join(work,name+'-hair.jpg')
 if(fs.existsSync(hairFile)){
  const h=pixels(hairFile,size,size,name)
  for(let y=0;y<strip;y++)for(let x=0;x<size;x++)for(let c=0;c<3;c++)picture[((size+y)*size+x)*3+c]=h[((y*8+4)*size+x)*3+c]
 }
 const texel=([u,v])=>{const x=Math.min(size-1,Math.max(0,u*size|0)),y=Math.min(size-1,Math.max(0,(1-v)*size|0)),q=(y*size+x)*3;return [...body.subarray(q,q+3)]}
 const forehead=texel([.325,.72])
 const tone=c=>{const s=c[0]+c[1]+c[2]+1;return [c[0]/s,c[1]/s]},skin=tone(forehead)
 const bare=v=>{const c=texel(v.uv),t=tone(c);return Math.hypot(t[0]-skin[0],t[1]-skin[1])<.055&&c[0]+c[1]+c[2]>.45*(forehead[0]+forehead[1]+forehead[2])}
 // 0 keep, 1 top, 2 trousers, 3 bare arms (sleeves in winter), 5 bare legs
 for(const v of verts){
  const k=v.w[0][0]
  v.dress=v.hair||k===4||k===5?0:bare(v)?([7,8,11,12].includes(k)?3:[14,15,16,18,19,20].includes(k)&&v.p[1]>.09?5:0):v.p[1]>.565*H||[6,7,8,10,11,12].includes(k)?1:[16,17,20,21].includes(k)&&v.p[1]<.1?0:2
  if(k===9||k===13)v.dress=0
 }
 // The alpha channel marks the top, so that it can be dyed with a clean edge.
 const mean=(low,high,ok)=>{const s=[0,0,0];let n=0;for(const v of verts)if(!v.hair&&v.p[1]>low*H&&v.p[1]<high*H&&ok(v)&&!bare(v)){texel(v.uv).forEach((x,i)=>s[i]+=x);n++}return s.map(x=>x/(n||1))}
 const chest=mean(.66,.76,v=>v.w[0][0]===3||v.w[0][0]===2),knee=mean(.33,.46,v=>[14,15,18,19].includes(v.w[0][0]))
 const mask=new Uint8Array(size*size),gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 for(const f of tris){
  const t=f.map(i=>verts[i]);if(t.some(v=>v.hair))continue
  const q=t.map(v=>[v.uv[0]*size-.5,(1-v.uv[1])*size-.5]),[a,b,c]=q,area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(!area)continue
  for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));y<=Math.min(size-1,Math.ceil(Math.max(a[1],b[1],c[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));x<=Math.min(size-1,Math.ceil(Math.max(a[0],b[0],c[0])));x++){
   const u=((b[0]-x)*(c[1]-y)-(b[1]-y)*(c[0]-x))/area,v=((c[0]-x)*(a[1]-y)-(c[1]-y)*(a[0]-x))/area,w=1-u-v
   if(Math.min(u,v,w)<-.02)continue
   const h=(u*t[0].p[1]+v*t[1].p[1]+w*t[2].p[1])/H,k=t[u>v?u>w?0:2:v>w?1:2].w[0][0],o=y*size+x,colour=[...body.subarray(o*3,o*3+3)],s=tone(colour)
   const naked=Math.hypot(s[0]-skin[0],s[1]-skin[1])<.05&&colour[0]+colour[1]+colour[2]>.4*(forehead[0]+forehead[1]+forehead[2])
   const arm=[7,8,11,12].includes(k),dress=name==='White_F_3_Casual'
   const top=!/Busi/.test(name)&&!naked&&(!arm||gap(colour,chest)<gap(colour,forehead))&&![5,9,13,16,17,20,21].includes(k)&&(k!==4||gap(colour,chest)<60)&&(h>.62||dress&&h>.3||h>.47&&![9,13].includes(k)&&gap(colour,chest)<gap(colour,knee)||[7,8,11,12].includes(k))
   mask[o]=top?2:1
  }
 }
 for(let pass=0;pass<6;pass++){const old=mask.slice();for(let i=size;i<mask.length-size;i++)if(!old[i])mask[i]=old[i-1]||old[i+1]||old[i-size]||old[i+size]}
 const pam=path.join(work,name+'.pam'),rgba=new Uint8Array(size*(size+strip)*4)
 for(let i=0;i<size*(size+strip);i++){rgba.set(picture.subarray(i*3,i*3+3),i*4);rgba[i*4+3]=mask[i]===2?128:255}
 fs.writeFileSync(pam,Buffer.concat([Buffer.from(`P7\nWIDTH ${size}\nHEIGHT ${size+strip}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n`),rgba]))
 const total=tris.length,[a,b]=simplify(verts,tris,[near,far])
 const seat=new Map(),use=i=>{if(!seat.has(i))seat.set(i,seat.size);return seat.get(i)}
 const farIndex=b.flat().map(use),nearIndex=a.flat().map(use),list=[...seat.keys()].map(i=>verts[i]),count=list.length
 const colour=k=>{const s=[0,0,0];let c=0;for(const v of list)if(v.dress===k){texel(v.uv).forEach((x,i)=>s[i]+=x);c++}return s.map(x=>Math.round(x/(c||1)))}
 const info={name,vertices:count,near:nearIndex.length,far:farIndex.length,height:+H.toFixed(3),top:colour(1),legs:colour(2),
  rest:joints.map(k=>{if(!rest[k])throw Error(name+' '+k);return fit(rest[k]).map(x=>+x.toFixed(4))})}
 const pos=new Int16Array(count*4),nor=new Int8Array(count*4),uv=new Uint16Array(count*2),jo=new Uint8Array(count*4),we=new Uint8Array(count*4)
 const T=size/(size+strip)
 for(const [i,v] of list.entries()){
  for(let c=0;c<3;c++)pos[i*4+c]=Math.round(v.p[c]*12000)
  const l=Math.hypot(...v.n)||1;for(let c=0;c<3;c++)nor[i*4+c]=Math.round(v.n[c]/l*127)
  nor[i*4+3]=v.dress
  const wrap=x=>x-Math.floor(x)
  uv[i*2]=Math.round(Math.min(1,Math.max(0,v.hair?wrap(v.uv[0]):v.uv[0]))*65535)
  uv[i*2+1]=Math.round((v.hair?T+(1-T)*(.06+.88*(1-wrap(v.uv[1]*.999))):Math.min(1,Math.max(0,1-v.uv[1]))*T)*65535)
  let left=255
  for(let c=v.w.length-1;c>=0;c--){jo[i*4+c]=v.w[c][0];we[i*4+c]=c?Math.round(v.w[c][1]*255):left;left-=we[i*4+c]}
 }
 const number=String(order.indexOf(name)+1).padStart(2,'0')
 const head=Buffer.from(JSON.stringify(info)),prefix=Buffer.alloc(4);prefix.writeUInt32LE(head.length)
 const chunks=[pos,nor,uv,jo,we,new Uint16Array(nearIndex),new Uint16Array(farIndex)]
 const data=Buffer.concat([prefix,head,Buffer.alloc((4-head.length%4)%4),...chunks.flatMap(c=>[Buffer.from(c.buffer),Buffer.alloc((4-c.byteLength%4)%4)])])
 fs.writeFileSync(path.join(output,number+'.bin.gz'),gzipSync(data,{level:9}))
 execFileSync('cwebp',['-quiet','-q','82','-m','6','-exact',pam,'-o',path.join(output,number+'.webp')])
 console.log(name,total,'→',nearIndex.length/3,farIndex.length/3,'вершин',count,'рост',info.height,'одежда',[0,1,2,3,5].map(k=>list.filter(v=>v.dress===k).length).join('/'))
}
if(input){
 fs.mkdirSync(work,{recursive:true});fs.mkdirSync(output,{recursive:true})
 for(const f of fs.readdirSync(input).filter(f=>order.includes(f.replace('.fbx',''))))bake(path.join(input,f))
}
