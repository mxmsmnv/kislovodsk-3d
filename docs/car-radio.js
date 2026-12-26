import {language,t} from './language.js?v=10'

const channels={
 caucasus:['Кавказ','Caucasus','高加索','Kafkasya'],
 trance:['Транс','Trance','迷幻舞曲','Trance'],
 classic:['Классика','Classical','古典音乐','Klasik'],
 chanson:['Шансон','Russian chanson','俄语香颂','Rus şansonu'],
 pop:['Поп','Pop','流行音乐','Pop'],
 jazz:['Джаз','Jazz','爵士','Caz'],
 rock:['Рок','Rock','摇滚','Rock'],
 house:['Дип-хаус','Deep house','深度浩室','Deep house'],
 chill:['Чиллаут','Chillout','放松音乐','Chillout']
}
const presets={niva:'caucasus','GAZ-66':'caucasus','UAZ-452':'caucasus','VAZ-2101':'chanson','Volga-3110':'chanson',
 'Ikarus-280':'chanson',minibus:'pop',BMW:'classic',Dodge:'pop',Lamborghini:'trance'}
const column=['ru','en','zh','tr'].indexOf(language)
const keys=Object.keys(channels)

export function carRadio(panel,sound,focus){
 const find=selector=>panel.querySelector(selector)
 const list=find('[data-stations]'),toggle=find('[data-radio]'),now=find('[data-now]')
 const power=find('[data-power]'),waves=panel.querySelectorAll('.waves i')
 let current=0,paused=false
 function close(){
  list.hidden=true
  toggle.setAttribute('aria-expanded','false')
  focus()
 }
 const buttons=keys.map((id,i)=>{
  const button=document.createElement('button')
  button.type='button'
  button.dataset.channel=id
  button.textContent=channels[id][column]
  button.onclick=()=>{paused=false;tune(i);close()}
  find('[data-channels]').append(button)
  return button
 })
 function tune(index){
  current=(index+keys.length)%keys.length
  const id=keys[current],title=channels[id][column]
  now.textContent=title
  power.textContent=paused?'▶':'Ⅱ'
  power.setAttribute('aria-label',t(paused?'Включить':'Пауза'))
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===current)))
  sound.radio(id,muted=>{
   toggle.setAttribute('aria-label',t('Радио')+' · '+title+(muted?' · '+t('Звук выключен'):''))
   panel.classList.toggle('playing',!muted&&!paused)
  },paused)
 }
 toggle.onclick=()=>{
  if(!list.hidden){close();return}
  toggle.setAttribute('aria-expanded','true')
  list.hidden=false
  buttons[current].focus({preventScroll:true})
 }
 find('[data-close-radio]').onclick=close
 for(const [selector,step] of [['[data-prev]',-1],['[data-next]',1]]){
  find(selector).onclick=()=>{paused=false;tune(current+step);focus()}
 }
 power.onclick=()=>{paused=!paused;tune(current);focus()}
 return {
  setVisible(show,car){
   panel.hidden=!show
   list.hidden=true
   toggle.setAttribute('aria-expanded','false')
   paused=false
   if(show)tune(keys.indexOf(presets[car.key.split('_')[0]]??'pop'))
   else sound.radio(null)
  },
  update(){
   const levels=sound.radioLevels()
   for(let i=0;i<waves.length;i++)waves[i].style.transform='scaleY('+(levels?.[i]??.18)+')'
  },
  escape(){
   if(list.hidden)return false
   close()
   return true
  }
 }
}
