// Сторож загрузки. Обычный маленький скрипт, он работает, даже когда один из
// сотен модулей карты не дошёл и scene.js не запустился.
// Обрыв: до трёх повторов с паузой, затем сообщение и кнопки.
// Тишина: через полминуты без новых файлов те же кнопки, загрузка продолжается.
;(function(root){
 const key='kislovodsk.reload',pauses=[1000,3000,8000],life=600000,quiet=6,beat=5000
 const words={
  ru:['Связь прервалась. Пробуем ещё раз…','Нет интернета. Продолжим, когда связь появится.','Карта не загрузилась. Проверьте интернет.','Загрузка идёт дольше обычного.','Повторить','Плоская карта'],
  en:['Connection lost. Trying again…','You are offline. Loading will resume when you reconnect.','The map did not load. Check your connection.','Loading is taking longer than usual.','Retry','Flat map'],
  zh:['连接中断，正在重试…','当前离线，恢复连接后将继续加载。','地图未能加载，请检查网络。','加载时间比平时长。','重试','平面地图'],
  tr:['Bağlantı koptu. Yeniden deneniyor…','Çevrimdışısınız. Bağlantı gelince devam edecek.','Harita yüklenemedi. Bağlantınızı kontrol edin.','Yükleme normalden uzun sürüyor.','Tekrar dene','Düz harita']
 }
 // Повторы старше десяти минут не считаются.
 function nextPause(saved,now){
  const count=saved&&now-saved.at<life?saved.count:0
  return count<pauses.length?{count:count+1,wait:pauses[count]}:null
 }
 const network=e=>/fetch|load failed|network|\.(?:json|bin|js|gz|glb)\b/i.test(String(e?.message))
 if(typeof module==='object'&&module?.exports){module.exports={nextPause,network,words};return}
 const {document,location,navigator}=root
 const read=()=>{try{return JSON.parse(sessionStorage.getItem(key))}catch{return null}}
 const code=(document.cookie.match(/kislovodsk_language=(\w+)/)?.[1]||(navigator.language||'ru').slice(0,2)).toLowerCase()
 const say=words[code]||words.ru
 let started=false,busy=false,timer
 function show(text,choices){
  const box=document.querySelector('#cityLoad #status')
  if(!box)return
  box.hidden=false;box.dataset.guard='';box.textContent=text
  if(!choices)return
  const retry=document.createElement('button'),flat=document.createElement('a')
  retry.textContent=say[4]
  retry.onclick=()=>{forget();location.reload()}
  flat.textContent=say[5];flat.href='flat.html'
  box.append(' ',retry,' ',flat)
 }
 function hide(){
  const box=document.querySelector('#cityLoad #status')
  if(box&&'guard' in box.dataset){box.hidden=true;box.textContent='';delete box.dataset.guard}
 }
 function forget(){try{sessionStorage.removeItem(key)}catch{}}
 // Возвращает false, если повторы кончились и решать должен человек.
 function again(){
  if(busy)return true
  const next=nextPause(read(),Date.now())
  // Без памяти вкладки счётчик не сохранится, и повторы стали бы бесконечными.
  try{if(next)sessionStorage.setItem(key,JSON.stringify({count:next.count,at:Date.now()}))}catch{return false}
  if(!next)return false
  busy=true;clearInterval(timer)
  const go=async()=>{
   // Страница из кэша может быть старше модулей, которые просит.
   const limit=new AbortController(),stop=setTimeout(()=>limit.abort(),5000)
   try{await fetch(location.pathname,{cache:'reload',signal:limit.signal})}catch{}
   clearTimeout(stop);location.reload()
  }
  if(navigator.onLine===false){show(say[1],true);root.addEventListener('online',go,{once:true})}
  else{show(say[0]);setTimeout(go,next.wait)}
  return true
 }
 function fail(){if(!started&&!again()){clearInterval(timer);busy=true;show(say[2],true)}}
 // Ошибка загрузки модуля приходит на сам тег, ошибка связывания — на окно.
 root.addEventListener('error',event=>{
  if(started)return
  const tag=event.target
  if(tag===root||tag?.tagName==='SCRIPT'&&tag.type==='module')fail()
 },true)
 let mark='',silent=0
 timer=setInterval(()=>{
  const loader=document.querySelector('#cityLoad')
  if(!loader||loader.classList.contains('complete')){clearInterval(timer);hide();forget();return}
  if(document.hidden)return
  const now=performance.getEntriesByType('resource').length+':'+document.querySelector('#loadCount')?.getAttribute('aria-valuenow')
  if(now!==mark){mark=now;silent=0;hide()}
  else if(++silent===quiet)show(say[3],true)
 },beat)
 root.mapLoading={
  attempt:read()?.count||0,
  started(){started=true},
  again:e=>network(e)&&again(),
  stop(){clearInterval(timer);hide()}
 }
})(globalThis)
