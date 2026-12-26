// Южная группа теплиц у Зеленогорской. Контуры взяты из city.json.
// По спутниковому виду восстановлены ряды секций и поперечные стыки.
export const greenhouseIds=new Set([364,400])

export function greenhouse(art,height,footprint){
 const [x,z,u,v,w,t,a,b]=footprint
 const length=Math.hypot(u-x,v-z),depth=Math.hypot(a-x,b-z)
 const angle=Math.atan2(v-z,u-x)
 const y=Math.max(height(x,z),height(u,v),height(w,t),height(a,b))
 const base=Math.min(height(x,z),height(u,v),height(w,t),height(a,b))
 const frame=art.place((x+w)/2,y,(z+t)/2,angle)
 art.level('other',980)
 frame.box(0,(base-y+2.8)/2,0,length,2.8+y-base,depth,'#536b69')
 const rows=Math.round(length/4.5),pitch=length/rows
 for(let i=0;i<rows;i++){
  const offset=-length/2+(i+.5)*pitch
  for(const side of [-1,1]){
   frame.box(offset+side*pitch/4,3.22,0,pitch*.52,.16,depth,
    side<0?'#355251':'#476765',0,-side*.32)
  }
  frame.box(offset,3.64,0,.14,.12,depth,'#879891')
 }
 for(const offset of [-depth/2,0,depth/2])
  frame.box(0,3.65,offset,length,.16,.34,'#a1ada5')
 art.level('land')
}
