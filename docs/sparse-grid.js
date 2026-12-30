// Heights on a sparse grid of 32 by 32 cells. While the scene is stamped a
// tile holds rows of 32 cells, allocated when first touched. pack() keeps
// only the occupied cells, bit for bit.
function bits(v){
 v-=v>>>1&0x55555555
 v=(v&0x33333333)+(v>>>2&0x33333333)
 return Math.imul(v+(v>>>4)&0x0f0f0f0f,0x01010101)>>>24
}

const page=1<<16
export function sparseGrid(){
 // Row numbers start at one: zero marks an empty row.
 const tiles=new Map()
 let rows=[],heights=[],tileCount=0,rowCount=1
 let index,masks,starts,values
 const rowAt=slot=>rows[slot>>>16][slot&page-1]
 function reset(){tiles.clear();rows=[];heights=[];tileCount=0;rowCount=1}
 return {
  raise(key,cell,y){
   let tile=tiles.get(key)
   if(tile===undefined){
    tile=tileCount++*32
    if(tile>>>16===rows.length)rows.push(new Uint32Array(page))
    tiles.set(key,tile)
   }
   const slot=tile+(cell>>5)
   let row=rowAt(slot)
   if(!row){
    row=rowCount++
    rows[slot>>>16][slot&page-1]=row
    while(row*32>>>16>=heights.length)heights.push(new Float32Array(page).fill(-Infinity))
   }
   const at=row*32+(cell&31),part=heights[at>>>16],i=at&page-1
   if(part[i]<y)part[i]=y
  },
  // Undefined outside the stamped tiles, -Infinity in their empty cells.
  get(key,cell){
   if(!index){
    const tile=tiles.get(key)
    if(tile===undefined)return
    const row=rowAt(tile+(cell>>5))
    if(!row)return -Infinity
    const at=row*32+(cell&31)
    return heights[at>>>16][at&page-1]
   }
   const tile=index.get(key)
   if(tile===undefined)return
   const word=tile+(cell>>5),mask=masks[word],bit=cell&31
   if(!(mask>>>bit&1))return -Infinity
   return values[starts[word]+bits(mask&(1<<bit)-1)]
  },
  pack(){
   let count=0,n=0
   for(const part of heights)for(let i=0;i<page;i++)if(part[i]!==-Infinity)count++
   index=new Map(tiles);masks=new Uint32Array(tiles.size*32);starts=new Uint32Array(tiles.size*32)
   values=new Float32Array(count)
   for(let word=0;word<masks.length;word++){
    starts[word]=n
    const row=rowAt(word)
    if(!row)continue
    const part=heights[row*32>>>16],at=row*32&page-1
    let mask=0
    for(let bit=0;bit<32;bit++)if(part[at+bit]!==-Infinity){mask|=1<<bit;values[n++]=part[at+bit]}
    masks[word]=mask
   }
   reset()
  },
  clear(){reset();index=masks=starts=values=undefined},
  get bytes(){return index?masks.byteLength+starts.byteLength+values.byteLength:(rows.length+heights.length)*page*4}
 }
}

// Replaces the lists of a bucket map by numbers, in place. Bucket b then owns
// items[starts[b]] up to items[starts[b+1]], in the original order.
export function flattenBuckets(map){
 let total=0,bucket=0,n=0
 for(const list of map.values())total+=list.length
 const starts=new Uint32Array(map.size+1),items=new Uint32Array(total)
 for(const [key,list] of map){
  for(let i=0;i<list.length;i++)items[n++]=list[i]
  map.set(key,bucket)
  starts[++bucket]=n
 }
 return {starts,items}
}
