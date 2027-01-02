// Streets of the towns and villages around Kislovodsk that the corridor
// surveys leave out. OpenStreetMap contributors, ODbL. The file holds plan
// positions in half metres, built by tools/build-regional-streets.mjs.
export function readStreets(bytes){
 const head=new Int32Array(bytes,0,3),[count,total,size]=head
 const rows=new Int32Array(bytes,12,count*3),start=12+count*12
 const delta=new Int16Array(bytes,start,total*2)
 const names=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,start+total*4,size)))
 const streets=[]
 let k=0
 for(let i=0;i<count;i++){
  const code=rows[i*3],length=delta[k]
  let x=rows[i*3+1],z=rows[i*3+2]
  const points=[[x/2,z/2]]
  k+=2
  for(let j=1;j<length;j++,k+=2){x+=delta[k];z+=delta[k+1];points.push([x/2,z/2])}
  streets.push({width:(code&127)/10,loose:!!(code&128),name:names[code>>8],points})
 }
 return streets
}
export const loadStreets=read=>read(new URL('./regional-streets.bin?v=1',import.meta.url)).then(readStreets).catch(()=>[])
export const streetLabels=streets=>streets.map(({width,name,points})=>[width,name,points.flat(),false,true])
