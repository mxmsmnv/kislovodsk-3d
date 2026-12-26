import {t,speedLimit} from './language.js?v=11'
import {installOptics} from './vehicle-optics.js?v=4'
import {driverPlates} from './vehicle-details.js?v=381'
import * as T from './three.module.min.js'
import {readAsset} from './asset-store.js?v=20'
import {carGeometry} from './vehicles.js?v=384'
import {traveller} from './travellers.js?v=379'
import {animateVehicleWheels,bindVehicleWheels} from './vehicle-wheels.js?v=370'
import {articulateIkarus,bindIkarusWheels,paintIkarus} from './ikarus.js?v=2'
import {cars} from './garage-cars.js?v=3'
import {garageTrim} from './garage-trim.js?v=1'
export {cars}

export function drivingModel(car,bytes){
 if(car.key==='niva'&&!bytes){
  const model=traveller('niva')
  driverPlates(model.body,car)
  return model
 }
 const bus=car.key==='Ikarus-280',geometry=carGeometry(bytes)
 if(bus)paintIkarus(geometry)
 const detailed=!!geometry.attributes.lampPart
 const spec=detailed?car.detail.spec:car.spec
 const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 if(geometry.userData.image&&typeof document!=='undefined'){
  const url=URL.createObjectURL(new Blob([geometry.userData.image]))
  paint.map=new T.TextureLoader().load(url,()=>URL.revokeObjectURL(url),undefined,()=>URL.revokeObjectURL(url))
  paint.map.flipY=false
  paint.map.colorSpace=T.SRGBColorSpace
  paint.map.anisotropy=4
  delete geometry.userData.image
 }
 const body=new T.Group(),mesh=new T.InstancedMesh(geometry,paint,1)
 // Traffic is authored facing +Z with unit length. Player models face -Z.
 mesh.rotation.y=Math.PI
 mesh.scale.setScalar(spec[1])
 body.add(mesh)
 garageTrim(car,body)
 const rearPlate=driverPlates(body,{...car,spec},geometry)
 const wheels=bus?bindIkarusWheels(geometry):bindVehicleWheels(geometry,spec)
 function attribute(name){
  const a=new T.InstancedBufferAttribute(new Float32Array(1),1)
  geometry.setAttribute(name,a)
  return value=>{a.setX(0,value);a.needsUpdate=true}
 }
 const spin=wheels.some(Boolean)?attribute('wheelTravel'):null
 if(spin)animateVehicleWheels(paint)
 // Only the front axle steers. Keep its pivot at each tyre centre,
 // not at the centre of the car or the edge of the fender.
 const steer=spin?attribute('steering'):null
 if(steer){
  const {wheelPivot,position}=geometry.attributes
  let lo=Infinity,hi=-Infinity
  for(let i=0;i<position.count;i++)if(wheelPivot.getZ(i)&&wheelPivot.getY(i)>0){
   const x=Math.abs(position.getX(i))
   lo=Math.min(lo,x);hi=Math.max(hi,x)
  }
  const center=(lo+hi)/2
  const compile=paint.onBeforeCompile,key=paint.customProgramCacheKey()
  paint.onBeforeCompile=shader=>{
   compile.call(paint,shader)
   shader.uniforms.halfTrack={value:center}
   shader.vertexShader='attribute float steering; uniform float halfTrack;\n'+shader.vertexShader
    .replace('#include <defaultnormal_vertex>',`
     float steerAngle=wheelPivot.z>0.&&wheelPivot.y>0.?steering:0.;
     float cs=cos(steerAngle),sn=sin(steerAngle);
     mat2 steeringTurn=mat2(cs,-sn,sn,cs);
     objectNormal.xz=steeringTurn*objectNormal.xz;
     #include <defaultnormal_vertex>`)
    .replace('#include <project_vertex>',`
     vec2 hub=vec2(sign(position.x)*halfTrack,wheelPivot.y);
     transformed.xz=hub+steeringTurn*(transformed.xz-hub);
     #include <project_vertex>`)
  }
  paint.customProgramCacheKey=()=>key+'-front-steering'
 }
 const bend=bus?attribute('rearAngle'):null
 if(bus)articulateIkarus(paint)
 const signals=installOptics(mesh,spec)
 let path=0,angle=0
 return {body,paint,signals,animate(dt,turn,phase,slope,travel){
  path+=travel;spin?.(path)
  steer?.(turn*.39)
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
  image.src=new URL('./cars/previews/'+car.key+'.webp?v=2',import.meta.url)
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
    let bytes
    if(car.detail&&typeof DecompressionStream!=='undefined'){
     const response=await fetch(new URL('./cars/'+car.detail.file+'?v=2',import.meta.url))
     if(!response.ok)throw Error(response.status)
     const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
     bytes=await new Response(stream).arrayBuffer()
    }else bytes=await readAsset(new URL('./cars/'+car.file+'.glb?v='+car.version,import.meta.url))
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
