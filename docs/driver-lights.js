import * as T from './three.module.min.js'
import {lampPositions} from './vehicles.js?v=380'
import {language} from './language.js?v=11'
const title={ru:'Фары',en:'Headlights',zh:'车灯',tr:'Farlar'}[language]

// The vehicle mesh faces -Z, while the shared fleet geometry faces +Z.
// Place lamps on the actual body surface rather than the bounding box.
function fittings(car,model){
 const mesh=model.body.children.find(m=>m.isInstancedMesh&&m.geometry.index)
 const result=mesh?lampPositions(mesh.geometry,car.spec):[]
 for(const front of [true,false]){
  if(result.some(lamp=>lamp.front===front))continue
  for(const side of [-1,1])result.push({
   front,x:side*car.width*.34,y:Math.min(.95,car.height*(front?.39:.47)),
   z:(front?1:-1)*car.length*.5
  })
 }
 return result
}

export function driverLights(scene,buttons,refresh,save){
 const rig=new T.Group()
 rig.name='Фары автомобиля'
 const glass=new T.BoxGeometry(.23,.11,.035)
 const white=new T.MeshBasicMaterial({color:0xfff7cd})
 const red=new T.MeshBasicMaterial({color:0xff2517})
 const lens=[]
 const beams=[]
 for(let i=0;i<4;i++){
  const light=new T.Mesh(glass,i<2?white:red)
  rig.add(light)
  lens.push(light)
 }
 for(let i=0;i<2;i++){
  const light=new T.SpotLight(0xffefd2,0,52,.32,.66,1.7)
  rig.add(light,light.target)
  beams.push(light)
 }
 rig.visible=false
 scene.add(rig)
 let body,manual=null,enabled=false
 function toggle(){
  if(!body)return
  manual=!enabled
  refresh()
  save()
 }
 for(const button of buttons){
  button.onclick=toggle
  button.title=title
  button.setAttribute('aria-label',title+(button.id?' · L':''))
 }
 return {
  get choice(){return manual},
  restore(value){manual=typeof value==='boolean'?value:null},
  select(car,model){
   manual=null
   body=model?.body
   rig.visible=false
   for(const button of buttons)button.hidden=!body
   if(!body)return
   const points=fittings(car,model)
   for(const front of [true,false]){
    const pair=points.filter(p=>p.front===front)
    for(let i=0;i<2;i++){
     const p=pair[i]??pair[0]
     const light=lens[i+(front?0:2)]
     light.position.set(-p.x,p.y,-p.z+(front?-.025:.025))
     if(front){
      const beam=beams[i]
      beam.position.copy(light.position)
      beam.target.position.set(-p.x*.8,p.y-.73,-p.z-16)
     }
    }
   }
  },
  update(night,braking){
   if(!body)return
   enabled=manual??night>.26
   rig.visible=enabled||braking
   rig.position.copy(body.position)
   rig.quaternion.copy(body.quaternion)
   for(const b of buttons)if(b.getAttribute('aria-pressed')!==String(enabled))b.setAttribute('aria-pressed',String(enabled))
   for(const beam of beams){
    beam.visible=enabled
    beam.intensity=enabled?85+night*280:0
   }
   for(let i=0;i<4;i++)lens[i].visible=body.visible&&(i<2?enabled:enabled||braking)
   red.color.setHex(braking?0xff291b:0xb7080a).multiplyScalar(braking?2.7:.8)
  }
 }
}
