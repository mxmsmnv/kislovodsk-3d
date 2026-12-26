import {t} from './language.js?v=10'
import {datum} from './flight-control.js?v=3'

export function diagnostic(toggle,panel,read){
 const storageKey='plaza.city.debug.v1'
 const copy=panel.querySelector('button'),id=panel.querySelector('strong'),out=panel.querySelector('output')
 const device=navigator.userAgentData?.platform||navigator.platform
 const browser=navigator.userAgent.match(/(?:Edg|Firefox|Chrome|Version)\/\d+/)?.[0].replace('Version','Safari')||'Web'
 const version=new URL(document.querySelector('script[src*="scene.js"]').src).searchParams.get('v')
 let next=0,copyTimer
 function update(time,copying=false){
  if(panel.hidden||!copying&&time<next)return
  next=time+200
  const {position:{x,y,z},mode,yaw,pitch,speed,url,fps}=read()
  const gps=(43.9-z/111120).toFixed(5)+', '+(42.72+x/80340).toFixed(5)
  const code=[x,z,y,yaw*100].map(v=>Math.round(v).toString(36)).join('.').toUpperCase()
  id.textContent='K3D '+version+' · '+code
  out.textContent=[
   'GPS ≈ '+gps,
   mode+' · '+Math.round(y+datum)+' m · '+Math.round(speed)+' km/h · '+Math.round(fps)+' FPS',
   device+' · '+browser+' · '+innerWidth+'×'+innerHeight+' @'+Number(devicePixelRatio.toFixed(2))
  ].join('\n')
  if(copying)return [id.textContent,out.textContent,new Date().toISOString(),
   'XYZ '+[x,y,z].map(v=>v.toFixed(2)).join(', ')+' · yaw '+yaw.toFixed(3)+' · pitch '+pitch.toFixed(3),url].join('\n')
 }
 copy.onclick=async()=>{
  const data=update(performance.now(),true)
  try{
   await navigator.clipboard.writeText(data)
   copy.textContent='✓'
   clearTimeout(copyTimer)
   copyTimer=setTimeout(()=>copy.textContent='⧉',1400)
  }catch{window.prompt(t('Скопировать данные'),data)}
 }
 try{toggle.checked=localStorage.getItem(storageKey)==='1'}catch{}
 toggle.onchange=()=>{
  panel.hidden=!toggle.checked
  next=0
  try{localStorage.setItem(storageKey,Number(toggle.checked))}catch{}
 }
 panel.hidden=!toggle.checked
 return update
}
