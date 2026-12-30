// The city keeps about 20 000 static meshes. Once a buffer is on the GPU its
// JavaScript copy is only needed by the rare code that reads it again, so the
// copy is dropped and read back on demand.
const COPY_READ_BUFFER=0x8F36
const targets={index:[0x8893,0x8895],vertex:[0x8892,0x8894]}

// Most instances only turn and scale around the vertical axis, so half of the
// sixteen matrix columns repeat one value. Keep the others, bit for bit.
export function packMatrices(array){
 const count=array.length/16,first=array.slice(0,16),varying=[]
 const bits=new Uint32Array(array.buffer,array.byteOffset,array.length)
 for(let c=0;c<16;c++)for(let i=c+16;i<bits.length;i+=16)if(bits[i]!==bits[c]){varying.push(c);break}
 if(varying.length>12)return null
 const data=new Float32Array(count*varying.length)
 let n=0
 for(let i=0;i<array.length;i+=16)for(const c of varying)data[n++]=array[i+c]
 return {
  byteLength:data.byteLength,
  unpack(target){
   let n=0
   for(let i=0;i<target.length;i+=16){
    target.set(first,i)
    for(let k=0;k<varying.length;k++)target[i+varying[k]]=data[n++]
   }
   return target
  }
 }
}

export function slimBuffers(gl,{delay=5000,now=()=>performance.now()}={}){
 const waiting=new Map(),unseen=new Map(),seen=new WeakSet()
 const stats={released:0,bytes:0,restored:0}

 function release(attribute,buffer,packed){
  const array=attribute.array
  const {constructor:Type,byteOffset,length,byteLength}=array
  // Some modules keep the typed array itself. While they hold it, hand the
  // very same memory back, so their pending edits are never lost.
  const memory=new WeakRef(array.buffer),saved=byteLength-(packed?.byteLength??0)
  function restore(){
   const alive=memory.deref()
   let copy
   if(alive)copy=new Type(alive,byteOffset,length)
   else{
    copy=new Type(length)
    if(packed)packed.unpack(copy)
    else{
     gl.bindBuffer(COPY_READ_BUFFER,buffer)
     gl.getBufferSubData(COPY_READ_BUFFER,0,copy)
     gl.bindBuffer(COPY_READ_BUFFER,null)
    }
   }
   plain(copy)
   stats.restored++;stats.released--;stats.bytes-=saved
   return copy
  }
  function plain(value){
   Object.defineProperty(attribute,'array',{value,writable:true,configurable:true,enumerable:true})
  }
  Object.defineProperty(attribute,'array',{get:restore,set:plain,configurable:true,enumerable:true})
  stats.released++;stats.bytes+=saved
 }

 function watch(attribute,kind){
  // Dynamic buffers are rewritten all the time. Interleaved ones share data.
  if(!attribute?.isBufferAttribute||attribute.usage!==0x88E4||seen.has(attribute))return
  seen.add(attribute)
  const uploaded=attribute.onUploadCallback
  let uploads=0
  if(kind==='matrix')unseen.set(attribute,{at:now(),version:attribute.version})
  attribute.onUploadCallback=function(){
   unseen.delete(attribute)
   uploaded.call(this)
   // A second upload means the data does change after all.
   if(uploads++){waiting.delete(attribute);return}
   waiting.set(attribute,{at:now(),version:attribute.version,buffer:gl.getParameter(targets[kind==='index'?'index':'vertex'][1])})
  }
 }

 // Three.js deletes the GPU buffer on dispose. Registered before the first
 // render, this listener runs earlier and saves the data for a later reuse.
 function recall(attributes){
  for(const attribute of attributes){
   if(!attribute)continue
   waiting.delete(attribute);unseen.delete(attribute)
   void attribute.array
  }
 }

 function add(root){
  root.traverse(object=>{
   const {geometry}=object
   if(object.isInstancedMesh&&!seen.has(object)){
    seen.add(object)
    watch(object.instanceMatrix,'matrix');watch(object.instanceColor,'vertex')
    object.addEventListener('dispose',()=>recall([object.instanceMatrix,object.instanceColor]))
   }
   if(!geometry||seen.has(geometry))return
   seen.add(geometry)
   for(const attribute of Object.values(geometry.attributes))watch(attribute,'vertex')
   watch(geometry.index,'index')
   geometry.addEventListener('dispose',()=>recall([...Object.values(geometry.attributes),geometry.index]))
  })
 }

 function sweep(){
  if(gl.isContextLost())return
  const t=now()
  for(const [attribute,{at,version,buffer}] of waiting){
   if(t-at<delay)continue
   waiting.delete(attribute)
   if(attribute.version===version)release(attribute,buffer)
  }
  // Objects that have not come into view yet. A few at a time.
  let budget=2e6
  for(const [attribute,{at,version}] of unseen){
   if(t-at<2*delay)continue
   if(budget<0)break
   unseen.delete(attribute)
   if(attribute.version!==version||attribute.array.length<512||attribute.array.constructor!==Float32Array)continue
   budget-=attribute.array.length
   const packed=packMatrices(attribute.array)
   if(packed)release(attribute,null,packed)
  }
 }
 return {add,sweep,stats}
}

// A painted canvas is needed only until its texture reaches the GPU.
export function dropCanvas(texture){
 texture.onUpdate=()=>{texture.image.width=texture.image.height=0}
}

// WebGL reads a zero length as "up to the end of the array", so an empty
// update range would send the whole buffer.
export function skipEmptyUploads(gl){
 const send=gl.bufferSubData
 gl.bufferSubData=function(...args){
  if(args.length===5&&args[4]===0)return
  return send.apply(this,args)
 }
}
