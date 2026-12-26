import {ikarusModel} from './ikarus.js?v=2'
import {services} from './serviceVehicles.js?v=5'

// Dimensions are taken from the traffic fleet. Limits are game settings in km/h.
export const cars=[
 ['Нива ВАЗ-2121',120,1.31,['niva',3.74,1.58,1.57],'horn-niva'],
 ['ВАЗ-2101',120,1.12,['VAZ-2101',4.07,1.36,1.65],'horn-lada'],
 ['Волга ГАЗ-24',140,1.19,['GAZ-24',4.735,1.49,1.8],'horn-volga'],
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
 const version=key==='GAZ-24'?14:key==='niva'||key==='GAZ-66'?13:12
 return {label,limit,eye,spec,horn,key,length,height,width,file,version}
})

export const garageByKey=new Map(cars.map(car=>[car.key,car]))
