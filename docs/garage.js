import {t,speedLimit} from './language.js?v=11'
import {driverPlates} from './vehicle-details.js?v=378'
import * as T from './three.module.min.js'
import {readAsset} from './asset-store.js?v=20'
import {carGeometry} from './vehicles.js?v=379'
import {traveller} from './travellers.js?v=375'
import {animateVehicleWheels,bindVehicleWheels} from './vehicle-wheels.js?v=370'
import {articulateIkarus,bindIkarusWheels,ikarusModel,paintIkarus} from './ikarus.js?v=2'
import {services} from './serviceVehicles.js?v=5'

// Dimensions are taken from the traffic fleet. Limits are game settings in km/h.
export const cars=[
 ['Нива ВАЗ-2121',120,1.31,['niva',3.74,1.58,1.57],'horn-niva'],
 ['ВАЗ-2101',120,1.12,['VAZ-2101',4.07,1.36,1.65],'horn-lada'],
 ['Волга ГАЗ-3110',140,1.16,['Volga-3110',4.87,1.42,1.8],'horn-volga'],
 ['BMW X5',180,1.32,['BMW_X5_2020_e0cb9b7d5f',4.32,1.55,2.02],'horn-bmw'],
 ['Dodge Challenger',200,1.07,['Dodge_CHALLENGER_2018_25a0a63d9c',4.66,1.39,2.02],'horn-dodge'],
 ['Lamborghini Huracán',240,.91,['Lamborghini_HURACAN_2021_196187b593',4.14,1.09,2.02],'horn-lambo'],
 ['УАЗ-452',100,1.8,['UAZ-452',4.37,2.34,1.93],'horn-uaz'],
 ['ГАЗель NEXT',100,1.96,services.bus,'horn-gazelle'],
 ['ГАЗ-66',80,1.94,['GAZ-66',5.806,2.55,2.34],'horn-gazelle'],
 ['Икарус-280',80,2.12,ikarusModel,'horn-ikarus']
].map(([label,limit,eye,spec,horn])=>{
 const [key,length,height,width]=spec
 const file=key==='Ikarus-280'?'yard/Ikarus-280':key==='minibus'?'GAZelle-Next':key==='niva'?'Niva-Sport':key
 return {label,limit,eye,spec,horn,key,length,height,width,file}
})

export function drivingModel(car,bytes){
 if(car.key==='niva'&&!bytes){
  const model=traveller('niva')
  driverPlates(model.body,car)
  return model
 }
 const bus=car.key==='Ikarus-280',geometry=carGeometry(bytes)
 if(bus)paintIkarus(geometry)
 const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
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
 let path=0,angle=0
 return {body,paint,animate(dt,turn,phase,slope,travel){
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
    const bytes=await readAsset(new URL('./cars/'+car.file+'.glb?v='+(car.key==='niva'||car.key==='GAZ-66'?13:12),import.meta.url))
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
