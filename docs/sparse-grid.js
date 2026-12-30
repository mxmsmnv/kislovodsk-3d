// Heights on a sparse grid of 32 by 32 cells. While the scene is stamped each
// tile is a full array. pack() keeps only the occupied cells, bit for bit.
function bits(v){
 v-=v>>>1&0x55555555
 v=(v&0x33333333)+(v>>>2&0x33333333)
 return Math.imul(v+(v>>>4)&0x0f0f0f0f,0x01010101)>>>24
}

export function sparseGrid(){
 const tiles=new Map()
 let index,masks,starts,values
 return {
  raise(key,cell,y){
   let tile=tiles.get(key)
   if(!tile){tile=new Float32Array(1024).fill(-Infinity);tiles.set(key,tile)}
   if(tile[cell]<y)tile[cell]=y
  },
  // Undefined outside the stamped tiles, -Infinity in their empty cells.
  get(key,cell){
   if(!index)return tiles.get(key)?.[cell]
   const tile=index.get(key)
   if(tile===undefined)return
   const word=tile+(cell>>5),mask=masks[word],bit=cell&31
   if(!(mask>>>bit&1))return -Infinity
   return values[starts[word]+bits(mask&(1<<bit)-1)]
  },
  pack(){
   let count=0,n=0,word=0
   for(const tile of tiles.values())for(let i=0;i<1024;i++)if(tile[i]!==-Infinity)count++
   index=new Map();masks=new Uint32Array(tiles.size*32);starts=new Uint32Array(tiles.size*32)
   values=new Float32Array(count)
   for(const [key,tile] of tiles){
    index.set(key,word)
    for(let i=0;i<1024;i+=32,word++){
     starts[word]=n
     let mask=0
     for(let bit=0;bit<32;bit++)if(tile[i+bit]!==-Infinity){mask|=1<<bit;values[n++]=tile[i+bit]}
     masks[word]=mask
    }
    tiles.delete(key)
   }
  },
  clear(){tiles.clear();index=masks=starts=values=undefined},
  get bytes(){return index?masks.byteLength+starts.byteLength+values.byteLength:tiles.size*4096}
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
