// Supplemental data is separate from the indexed OSM records and from
// the manually placed blocks. Both views use the same outlines and heights.
export async function loadBuildingCoverage(){
 const get=async file=>{
  const response=await fetch(new URL(file+(file==='registry-floors.json'?'?v=2':'?v=1'),import.meta.url))
  if(!response.ok)throw Error(file)
  return response.json()
 }
 try{
  const [outlines,estimates,registry]=await Promise.all([
   get('building-coverage.json'),get('building-heights.json'),get('registry-floors.json')
  ])
  return {outlines,estimates,registry}
 }catch(error){
  console.warn('Дополнительные контуры недоступны',error)
  return {outlines:[],estimates:[],registry:[]}
 }
}

export function applyBuildingCoverage(buildings,coverage,roofs,facades){
 const height=floors=>floors===1?3.7:6.8
 const flat=!roofs
 // Этажность многоквартирных домов из реестра ГИС ЖКХ точнее прочих оценок.
 for(const [id,floors] of coverage.registry||[]){
  const row=buildings[id]
  if(!row||facades?.has(id))continue
  const tall=floors<3?height(floors):Math.round((floors*3.05+.65)*10)/10
  if(flat)row[0]=tall
  else if(row[3]==='?'){
   row[0]=row[0]==='other'||floors>3&&row[0]==='private'?'apart':row[0]
   row[1]=tall
   row[2]=floors
   row[3]='registry'
  }
 }
 for(const [id,floors] of coverage.estimates){
  const row=buildings[id]
  if(!row||facades?.has(id))continue
  if(flat){
   // The flat map stores a single default height for unmeasured buildings.
   if(row[0]===6)row[0]=height(floors)
  }else if(row[3]==='?'&&(row[0]==='private'||row[0]==='other')&&row[1]===height(row[2])){
   row[1]=height(floors)
   row[2]=floors
   row[3]='estimate'
  }
 }
 for(const [floors,outline,tint] of coverage.outlines){
  if(flat)buildings.push([height(floors),outline])
  else{
   if(tint)roofs[buildings.length]=tint
   buildings.push(['other',height(floors),floors,'ms','',outline])
  }
 }
}
