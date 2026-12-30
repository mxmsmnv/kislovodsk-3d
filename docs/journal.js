// A short diary of what the map was doing. It stays on this device and
// survives a reload, so the next start can tell why the last one ended.
// Nothing is sent anywhere, except to a computer in the same home network
// that serves the map itself through tools/live-journal.mjs.
const key='kislovodsk.journal',tabKey='kislovodsk.journal.tab'
const kept=12,limit=120

export function homeAddress(host){
 return host==='localhost'||/^127\.|^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\.|\.local$/.test(host)
}
// Why did the previous run of this tab end?
export function ending(run){
 if(!run)return null
 if(run.end==='left')return 'left'
 if(run.end==='graphics')return 'graphics'
 if(run.hidden)return 'background'
 return run.ready?'closed':'loading'
}
const words={
 left:'страницу закрыли или обновили',
 graphics:'сбой видеокарты, карта перезагрузилась сама',
 background:'браузер выгрузил вкладку в фоне',
 closed:'браузер закрыл вкладку во время работы, скорее всего не хватило памяти',
 loading:'браузер закрыл вкладку во время загрузки, скорее всего не хватило памяти'
}

export function openJournal({storage,tab,now=()=>Date.now(),device='',send}={}){
 // Each run has its own record, so a beat never rewrites the whole archive.
 let ids=[],previous=null
 function load(id){try{return JSON.parse(storage.getItem(key+'.'+id))}catch{return null}}
 try{ids=JSON.parse(storage.getItem(key))??[]}catch{}
 if(!Array.isArray(ids))ids=[]
 try{const id=tab.getItem(tabKey);if(ids.includes(id))previous=load(id)}catch{}
 const start=now(),run={id:start.toString(36)+Math.random().toString(36).slice(2,6),at:start,device,ready:false,hidden:false,end:null,beat:null,events:[]}
 try{tab.setItem(tabKey,run.id)}catch{}
 try{for(const id of ids.slice(0,1-kept))storage.removeItem(key+'.'+id)}catch{}
 ids=[...ids.slice(1-kept),run.id]
 try{storage.setItem(key,JSON.stringify(ids))}catch{}
 function save(){try{storage.setItem(key+'.'+run.id,JSON.stringify(run))}catch{}}
 function note(text){
  const event=[now()-start,String(text).slice(0,300)]
  run.events.push(event)
  // Keep the beginning: it describes the device and the load.
  if(run.events.length>limit)run.events.splice(20,1)
  save()
  send?.({id:run.id,at:start+event[0],text:event[1]})
 }
 const reason=ending(previous),recent=!!previous&&start-(previous.at+(previous.beat?.[0]??0))<600000
 note('Старт · '+device)
 if(reason)note('Прошлый запуск: '+words[reason]+(previous.beat?' · перед этим: '+previous.beat[1]:''))
 return {
  note,
  // The tab was killed while in use a moment ago: start lighter this time.
  killed:recent&&(reason==='closed'||reason==='loading'),
  ready(text=''){run.ready=true;note('Карта готова'+(text&&' · '+text))},
  // The latest state replaces the one before it, to keep the diary short.
  beat(text){
   run.beat=[now()-start,text]
   save()
   send?.({id:run.id,at:now(),text,beat:true})
  },
  hidden(value){run.hidden=value;note(value?'Вкладка скрыта':'Вкладка снова на экране')},
  end(why){if(run.end!=='graphics')run.end=why;save()},
  resume(){run.end=null;save()},
  text(){
   const time=ms=>(ms/1000).toFixed(1).padStart(7)+' с  '
   return ids.map(id=>id===run.id?run:load(id)).filter(Boolean).map(run=>[
    '— '+new Date(run.at).toISOString(),
    ...run.events.map(([ms,text])=>time(ms)+text),
    ...(run.beat?[time(run.beat[0])+'последнее состояние: '+run.beat[1]]:[])
   ].join('\n')).join('\n')
  }
 }
}

export function pageJournal(enabled){
 if(!enabled){
  const none=()=>{}
  return {note:none,ready:none,beat:none,hidden:none,end:none,resume:none,text:()=>'',killed:false}
 }
 const agent=navigator.userAgent
 const system=agent.match(/iPhone OS [\d_]+|CPU OS [\d_]+|Android [\d.]+|Mac OS X [\d_]+|Windows NT [\d.]+/)?.[0].replaceAll('_','.')??navigator.platform
 const browser=agent.match(/(?:CriOS|FxiOS|EdgiOS|Edg|Firefox|Chrome|Version)\/[\d.]+/)?.[0]??''
 const version=new URL(import.meta.url).searchParams.get('v')??''
 const device=[system,browser,innerWidth+'×'+innerHeight+' @'+Number(devicePixelRatio.toFixed(2)),
  navigator.hardwareConcurrency?navigator.hardwareConcurrency+' ядер':'',navigator.deviceMemory?navigator.deviceMemory+' ГБ':'','v'+version].filter(Boolean).join(' · ')
 let send
 if(homeAddress(location.hostname)&&new URLSearchParams(location.search).has('live')){
  const url=new URL('journal',location.origin+'/')
  send=entry=>{try{navigator.sendBeacon(url,JSON.stringify(entry))}catch{}}
 }
 let storage,tab
 try{storage=localStorage;tab=sessionStorage}catch{}
 const journal=openJournal({storage,tab,device,send})
 window.addEventListener('error',e=>journal.note('Ошибка: '+(e.message||e.target?.src||'файл не загрузился')+(e.filename?' · '+e.filename.split('/').pop()+':'+e.lineno:'')))
 window.addEventListener('unhandledrejection',e=>journal.note('Ошибка: '+(e.reason?.message??e.reason)))
 document.addEventListener('visibilitychange',()=>journal.hidden(document.hidden))
 window.addEventListener('pagehide',()=>journal.end('left'))
 window.addEventListener('pageshow',e=>{if(e.persisted)journal.resume()})
 return journal
}

// One text file: through the share sheet on a phone, as a download elsewhere.
export async function shareJournal(text){
 const name='kislovodsk-journal-'+new Date().toISOString().slice(0,16).replace(/[T:]/g,'-')+'.txt'
 const file=new File([text],name,{type:'text/plain'})
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return}
  catch(error){if(error.name==='AbortError')return}
 }
 const link=document.createElement('a')
 link.href=URL.createObjectURL(file);link.download=name
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
