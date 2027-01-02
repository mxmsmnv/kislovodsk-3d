// node tools/realign-roads.mjs
// Переносит оси дорог, сверенные со спутниковым снимком, в docs/map.json
// (рисунок улиц) и docs/city.json (линии движения машин).
// road-realign.json: номер дороги → [прежняя линия, новая линия], а с буквой b —
// контур дома из city.json, который стоял на полотне. Нужен после
// обновления данных из основного проекта: уже исправленные дороги пропускает,
// а изменённые там линии не трогает и называет. Затем пересоберите
// build-frontages, build-conflicts, bake-drives и bake-walks.
import {readFileSync,writeFileSync} from 'node:fs'
const at=name=>new URL('../docs/'+name,import.meta.url)
const fixes=Object.entries(JSON.parse(readFileSync(new URL('road-realign.json',import.meta.url))))
const roads=readFileSync(at('map.json'),'utf8'),city=readFileSync(at('city.json'),'utf8')
const list=JSON.parse(roads).r
let map=roads,lines=city,done=0
for(const [id,[from,to]] of fixes){
 if(id[0]==='b'){
  const old=JSON.stringify(from)
  if(lines.split(old).length===2){lines=lines.replace(old,JSON.stringify(to));done++}
  else if(!lines.includes(JSON.stringify(to)))console.log('пропущен дом',id)
  continue
 }
 const a=JSON.stringify(from),b=JSON.stringify(to),now=JSON.stringify(list[id]?.[2])
 if(now!==a&&now!==b||now===a&&map.split(a).length!==2){console.log('пропущена',id);continue}
 if(now===a){map=map.replace(a,b);done++}
 // В city.json есть только дороги с движением.
 if(lines.split(a).length===2){lines=lines.replace(a,b);done++}
}
if(map!==roads)writeFileSync(at('map.json'),map)
if(lines!==city)writeFileSync(at('city.json'),lines)
console.log('перенесено',done)
