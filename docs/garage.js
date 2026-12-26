import {t,speedLimit} from './language.js?v=11'
import {installOptics} from './vehicle-optics.js?v=3'
import {driverPlates} from './vehicle-details.js?v=380'
import * as T from './three.module.min.js'
import {readAsset} from './asset-store.js?v=20'
import {carGeometry} from './vehicles.js?v=383'
import {traveller} from './travellers.js?v=379'
import {animateVehicleWheels,bindVehicleWheels} from './vehicle-wheels.js?v=370'
import {articulateIkarus,bindIkarusWheels,paintIkarus} from './ikarus.js?v=2'
import {cars} from './garage-cars.js?v=2'
export {cars}

export function drivingModel(car,bytes){
 if(car.key==='niva'&&!bytes){
  const model=traveller('niva')
  driverPlates(model.body,car)
  return model
 }
 const bus=car.key==='Ikarus-280',geometry=carGeometry(bytes)
 if(bus)paintIkarus(geometry)
 const paint=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:48,specular:0x393939})
 const body=new T.Group(),mesh=new T.InstancedMesh(geometry,paint,1)
 // Traffic is authored facing +Z with unit length. Player models face -Z.
 mesh.rotation.y=Math.PI
 mesh.scale.setScalar(car.length)
 body.add(mesh)
 const rearPlate=driverPlates(body,car,geometry)
 const wheels=bus?bindIkarusWheels(geometry):bindVehicleWheels(geometry,car.spec)
 function attribute(name){
  const a=new T.InstancedBufferAttribute(new Float32Array(1),1)
  geometry.setAttribute(name,a)
  return value=>{a.setX(0,value);a.needsUpdate=true}
 }
 const spin=wheels.some(Boolean)?attribute('wheelTravel'):null
 if(spin)animateVehicleWheels(paint)
 const bend=bus?attribute('rearAngle'):null
 if(bus)articulateIkarus(paint)
 const signals=installOptics(mesh,car.spec)
 let path=0,angle=0
 return {body,paint,signals,animate(dt,turn,phase,slope,travel){
  path+=travel;spin?.(path)
  if(bend){
   angle+=(-turn*Math.min(.68,Math.abs(travel)/Math.max(.001,dt)*.09)-angle)*(1-Math.exp(-dt*3))
   bend(angle)
   rearPlate?.(angle)
  }
 }}
}

export function garage($){
 const grid=$('#carGrid'),models=new Map()
 let selected=cars[0]
 const buttons=cars.map(car=>{
  const b=document.createElement('button'),image=document.createElement('img')
  image.width=360;image.height=180;image.alt=''
  image.src=new URL('./cars/previews/'+car.key+'.webp',import.meta.url)
  const name=document.createElement('span'),info=document.createElement('small')
  name.textContent=t(car.label);info.textContent=speedLimit(car.limit)
  b.append(image,name,info);b.type='button'
  b.dataset.car=car.key;b.setAttribute('aria-pressed','false')
  grid.append(b)
  async function load(){
   if(models.has(car)||b.dataset.loading)return
   b.dataset.loading='true';b.disabled=true
   info.textContent=t('Загрузка…')
   try{
    const bytes=await readAsset(new URL('./cars/'+car.file+'.glb?v='+car.version,import.meta.url))
    models.set(car,drivingModel(car,bytes));info.textContent=speedLimit(car.limit)
   }catch(error){
    info.textContent=t('Загрузить ещё раз');console.warn(car.label,error)
   }finally{delete b.dataset.loading;b.disabled=false}
  }
  return {b,load}
 })
 return {
  async select(car){
   const button=buttons[cars.indexOf(car)]
   if(!button)return false
   await button.load()
   if(!models.has(car))return false
   selected=car
   return true
  },
  get car(){return selected},
  get model(){return models.get(selected)},
  choose(key){return this.select(cars.find(car=>car.key===key))},
  mark(active){
   $('#chooseCar').setAttribute('aria-pressed',String(active))
   $('#carLabel').textContent=t(active?selected.label:'Автомобиль')
   buttons.forEach(({b},i)=>b.setAttribute('aria-pressed',String(active&&cars[i]===selected)))
  }
 }
}
