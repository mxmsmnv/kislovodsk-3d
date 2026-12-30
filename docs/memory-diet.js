// The city keeps about 20 000 static meshes. Once a buffer is on the GPU its
// JavaScript copy is only needed by the rare code that reads it again, so the
// copy is dropped and read back on demand.
const COPY_READ_BUFFER=0x8F36
const targets={index:[0x8893,0x8895],vertex:[0x8892,0x8894]}

export function slimBuffers(gl,{delay=5000,now=()=>performance.now()}={}){
 const waiting=new Map(),seen=new WeakSet()
 const stats={released:0,bytes:0,restored:0}

 function release(attribute,buffer){
  const array=attribute.array
  const {constructor:Type,byteOffset,length,byteLength}=array
  // Some modules keep the typed array itself. While they hold it, hand the
  // very same memory back, so their pending edits are never lost.
  const memory=new WeakRef(array.buffer)
  function restore(){
   const alive=memory.deref()
   let copy
   if(alive)copy=new Type(alive,byteOffset,length)
   else{
    copy=new Type(length)
    gl.bindBuffer(COPY_READ_BUFFER,buffer)
    gl.getBufferSubData(COPY_READ_BUFFER,0,copy)
    gl.bindBuffer(COPY_READ_BUFFER,null)
   }
   plain(copy)
   stats.restored++;stats.released--;stats.bytes-=byteLength
   return copy
  }
  function plain(value){
   Object.defineProperty(attribute,'array',{value,writable:true,configurable:true,enumerable:true})
  }
  Object.defineProperty(attribute,'array',{get:restore,set:plain,configurable:true,enumerable:true})
  stats.released++;stats.bytes+=byteLength
 }

 function watch(attribute,kind){
  // Dynamic buffers are rewritten all the time. Interleaved ones share data.
  if(!attribute?.isBufferAttribute||attribute.usage!==0x88E4||seen.has(attribute))return
  seen.add(attribute)
  const uploaded=attribute.onUploadCallback
  let uploads=0
  attribute.onUploadCallback=function(){
   uploaded.call(this)
   // A second upload means the data does change after all.
   if(uploads++){waiting.delete(attribute);return}
   waiting.set(attribute,{at:now(),version:attribute.version,buffer:gl.getParameter(targets[kind][1])})
  }
 }

 // Three.js deletes the GPU buffer on dispose. Registered before the first
 // render, this listener runs earlier and saves the data for a later reuse.
 function recall(attributes){
  for(const attribute of attributes){
   if(!attribute)continue
   waiting.delete(attribute)
   void attribute.array
  }
 }

 function add(root){
  root.traverse(object=>{
   const {geometry}=object
   if(object.isInstancedMesh&&!seen.has(object)){
    seen.add(object)
    watch(object.instanceMatrix,'vertex');watch(object.instanceColor,'vertex')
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
 }
 return {add,sweep,stats}
}

// A painted canvas is needed only until its texture reaches the GPU.
export function dropCanvas(texture){
 texture.onUpdate=()=>{texture.image.width=texture.image.height=0}
}
