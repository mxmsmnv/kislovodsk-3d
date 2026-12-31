import * as T from './three.module.min.js'
import {icon} from './tour-ui.js?v=21324'
import {copyView} from './share.js?v=21323'
import {local} from './guide-layer.js?v=21324'
import {position} from './jeep-routes.js?v=1'
import {dayRoutes} from './day-routes.js?v=21324'
import {placeFacts} from './place-facts.js?v=1'
import {parseHours,openState,isHoliday,moscowClock,clockText} from './opening-hours.js?v=1'
import {language,t} from './language.js?v=21323'

const {min,max,round,ceil,hypot}=Math
// Plans for a day: the start in minutes, how long to stay at each stop and
// what to do there. Lines between the stops come from tools/bake-walks.mjs.
export const dayPlans={
 short:{start:620,title:['Кисловодск за три часа','Kislovodsk in three hours','三小时游基斯洛沃茨克','Üç saatte Kislovodsk'],
  about:['Главное в центре и Нижнем парке, пешком от вокзала.','The highlights of the centre and the Lower Park, on foot from the station.','从火车站步行，游览市中心和下公园的精华。','Gardan yürüyerek merkezin ve Aşağı Park’ın en güzel yerleri.'],
  stops:[
   [5,'Отсюда начинается Курортный бульвар.','Kurortny Boulevard starts here.','疗养大道从这里开始。','Kurortny Bulvarı buradan başlar.'],
   [10,'Рассмотрите фасад и афишу концертов.','See the façade and the concert posters.','欣赏建筑立面，看看音乐会海报。','Cepheye ve konser afişlerine bakın.'],
   [15,'Обойдите здание и рассмотрите резной камень.','Walk round the building and look at the carved stone.','绕建筑一周，细看石雕。','Binanın çevresini dolaşıp taş oymaları inceleyin.'],
   [30,'Попробуйте нарзан и посмотрите на источник под куполом.','Taste the Narzan and see the spring under the dome.','品尝纳尔赞矿泉水，看看穹顶下的泉眼。','Narzanı tadın, kubbenin altındaki kaynağı görün.'],
   [10,'Памятник поэту и Пещера Демона рядом.','The poet’s monument, with the Demon’s Cave beside it.','诗人纪念碑，旁边是恶魔洞。','Şairin anıtı, yanında Şeytan Mağarası.'],
   [15,'Сфотографируйтесь у сегодняшней даты.','Take a photo with today’s date.','与今天的日期合影。','Bugünün tarihiyle fotoğraf çektirin.'],
   [15,'Отдохните у воды.','Take a rest by the water.','在水边休息一下。','Suyun kenarında dinlenin.'],
   [40,'Дом и сад художника. Часы работы уточните заранее.','The painter’s house and garden. Check the opening hours first.','画家的故居与花园。请提前确认开放时间。','Ressamın evi ve bahçesi. Saatleri önceden doğrulayın.']]},
 kids:{start:660,title:['С детьми','With children','亲子一日','Çocuklarla'],
  about:['Короткие переходы, фонтаны и фигуры зверей в парке.','Short walks, fountains and animal sculptures in the park.','路程不长，有喷泉和公园里的动物雕塑。','Kısa yürüyüşler, çeşmeler ve parktaki hayvan heykelleri.'],
  stops:[
   [45,'Начните с необычных комнат. Часы уточните заранее.','Start with the curious rooms. Check the hours first.','从奇妙的展厅开始。请提前确认时间。','İlginç odalarla başlayın. Saatleri önceden doğrulayın.'],
   [20,'Посмотрите на город сверху, если колесо работает.','See the town from above if the wheel is running.','如果摩天轮开放，可俯瞰全城。','Dönme dolap çalışıyorsa kente yukarıdan bakın.'],
   [20,'Передышка у воды.','A break by the water.','在水边歇一歇。','Su kenarında mola.'],
   [10,'Найдите всех лягушек.','Find all the frogs.','找出所有的青蛙。','Bütün kurbağaları bulun.'],
   [15,'Пусть дети прочитают сегодняшнюю дату.','Let the children read today’s date.','让孩子读出今天的日期。','Çocuklar bugünün tarihini okusun.'],
   [10,'Павлин в парке.','A peacock in the park.','公园里的孔雀。','Parktaki tavus kuşu.'],
   [10,'Фигуры медвежат у дорожки.','Bear cubs beside the path.','小路旁的小熊雕塑。','Yol kenarındaki ayı yavruları.'],
   [20,'Завершите прогулку у водопада.','Finish by the waterfall.','在瀑布旁结束行程。','Geziyi şelalenin yanında bitirin.']]},
 rain:{start:600,title:['В дождь','On a rainy day','雨天行程','Yağmurlu günde'],
  about:['Музеи и галерея под крышей. Переходы короче 20 минут.','Museums and the gallery, all under a roof, less than 20 minutes apart.','室内的博物馆和长廊，彼此步行不到 20 分钟。','Müzeler ve galeri. Aralarındaki yürüyüş 20 dakikadan kısa.'],
  stops:[
   [55,'Витражи, лепнина и концертный зал.','Stained glass, moulded ceilings and the concert room.','彩色玻璃、石膏天花板和音乐厅。','Vitraylar, alçı tavanlar ve konser salonu.'],
   [40,'Музей о писателе, который родился в Кисловодске.','A museum about the writer, who was born in Kislovodsk.','介绍出生于基斯洛沃茨克的作家。','Kislovodsk doğumlu yazarın müzesi.'],
   [30,'Согрейтесь стаканом тёплого нарзана.','Warm up with a glass of warm Narzan.','喝一杯温热的矿泉水暖暖身子。','Bir bardak ılık Narzanla ısının.'],
   [60,'История города от крепости до курорта.','The town’s story, from fortress to resort.','从要塞到疗养地的城市历史。','Kaleden kaplıca kentine şehrin tarihi.'],
   [45,'Картины в доме художника. Часы работы уточните заранее.','Paintings in the artist’s own house. Check the hours first.','画家故居中的画作。请提前确认时间。','Ressamın evindeki tablolar. Saatleri önceden doğrulayın.']]},
 full:{start:480,title:['Весь день в парке','A full day in the park','公园全日游','Parkta tam gün'],
  about:['От утреннего нарзана до канатной дороги. Есть подъёмы, наденьте удобную обувь.','From a morning glass of Narzan to the cable car. There are climbs, so wear good shoes.','从清晨的矿泉水到缆车。途中有上坡，请穿舒适的鞋。','Sabah Narzanından teleferiğe. Yokuşlar var, rahat ayakkabı giyin.'],
  stops:[
   [30,'Утренний стакан нарзана.','A morning glass of Narzan.','清晨来一杯矿泉水。','Sabah bir bardak Narzan.'],
   [10,'Вход в курортный парк.','The entrance to the resort park.','疗养公园的入口。','Kaplıca parkının girişi.'],
   [15,'Клумба с сегодняшней датой.','The flower bed with today’s date.','标有今天日期的花坛。','Bugünün tarihini gösteren çiçek yatağı.'],
   [20,'Поднимайтесь не спеша, наверху открывается вид.','Climb slowly, the view opens at the top.','慢慢登上去，顶部视野开阔。','Yavaş çıkın, yukarıda manzara açılır.'],
   [25,'Скалы из красного песчаника.','Cliffs of red sandstone.','红色砂岩峭壁。','Kırmızı kumtaşı kayalıklar.'],
   [30,'Привал с видом на горы.','A rest with a mountain view.','在此休息，欣赏山景。','Dağ manzaralı mola.'],
   [40,'Летом здесь цветут розы.','Roses bloom here in summer.','夏季这里玫瑰盛开。','Yazın burada güller açar.'],
   [90,'Поднимитесь к верхней станции. Часы и погоду уточните заранее.','Ride to the upper station. Check the hours and the weather first.','乘缆车到上站。请提前确认时间和天气。','Üst istasyona çıkın. Saatleri ve havayı önceden kontrol edin.']]},
 evening:{start:975,title:['Вечерний Кисловодск','An evening in Kislovodsk','基斯洛沃茨克之夜','Kislovodsk’ta akşam'],
  about:['Музей, стакан нарзана, бульвар и концерт.','A museum, a glass of Narzan, the boulevard and a concert.','博物馆、矿泉水、林荫大道和音乐会。','Müze, bir bardak Narzan, bulvar ve konser.'],
  stops:[
   [60,'Успейте в музей до закрытия.','Catch the museum before it closes.','赶在闭馆前参观。','Kapanmadan müzeyi gezin.'],
   [25,'Вечерние часы работы галереи.','The gallery’s evening hours.','长廊的晚间开放时段。','Galerinin akşam saatleri.'],
   [15,'Площадь у галереи, начало бульвара.','The square by the gallery, where the boulevard begins.','长廊旁的广场，大道由此开始。','Galerinin yanındaki meydan, bulvarın başı.'],
   [10,'Рассмотрите фасад при вечернем свете.','See the façade in the evening light.','在夜色灯光下欣赏建筑。','Cepheyi akşam ışığında görün.'],
   [20,'Посидите у фонтана. Зимой он не работает.','Sit by the fountain. It is off in winter.','在喷泉旁坐一坐。冬季不开放。','Çeşmenin yanında oturun. Kışın çalışmaz.'],
   [90,'Концерт. Программу и билеты уточните заранее.','A concert. Check the programme and tickets first.','听一场音乐会。请提前查询节目与票务。','Konser. Program ve biletleri önceden kontrol edin.']]}
}
export const dayIds=Object.keys(dayPlans)

export function dayRoute(id){
 if(!Object.hasOwn(dayRoutes,id))return null
 const {line,stops}=dayRoutes[id],points=[],lengths=[0]
 for(let i=0;i<line.length;i+=2)points.push([line[i],line[i+1]])
 for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
 return {id,points,lengths,length:lengths.at(-1),stops:stops.map(([code,index,x,z])=>({code,index,x,z,distance:lengths[index]}))}
}
// An unhurried 4 km/h and a minute more for every ten metres of climb.
export function walkMinutes(route,from,to,height){
 let climb=0
 if(height){
  let last=height(...position(route,from))
  for(let s=from+25;s<to+25;s+=25){const h=height(...position(route,min(s,to)));climb+=max(0,h-last);last=h}
 }
 return max(1,ceil((to-from)/67+climb/10))
}
// {at,leave,walk,metres} for every stop, minutes from midnight.
export function timetable(id,start,height){
 const route=dayRoute(id)
 let clock=start
 return route.stops.map((stop,i)=>{
  const from=i?route.stops[i-1].distance:0,metres=stop.distance-from
  const walk=i?walkMinutes(route,from,stop.distance,height):0
  const at=clock+walk,leave=at+dayPlans[id].stops[i][0]
  clock=leave
  return {code:stop.code,at,leave,walk,metres}
 })
}
export const shiftDay=(clock,n)=>{
 const date=new Date(Date.UTC(clock.year??new Date(Date.now()+3*36e5).getUTCFullYear(),clock.month-1,clock.date+n))
 return {year:date.getUTCFullYear(),month:date.getUTCMonth()+1,date:date.getUTCDate(),day:(date.getUTCDay()+6)%7}
}
// Will the place be open for the visit? null: the source does not say.
export function visitState(facts,day,at,leave){
 const week=parseHours(facts?.hours)
 if(!week)return null
 const state=openState(week,{...day,minute:at%1440})
 if(state.state==='always')return {state:'open'}
 if(state.state==='open'){
  const until=state.until||1440
  return until<leave?{state:'short',until}:{state:'open',until}
 }
 if(state.state==='closed')return state.day===day.day&&state.from!==undefined?{state:'closed',from:state.from}:{state:'closed'}
 return state.state==='holiday'?{state:'holiday'}:null
}
export function readDay(value){
 const [name,id,start,extra]=String(value).split('.')
 if(name!=='day'||extra!=null||!Object.hasOwn(dayPlans,id)||!/^\d{0,4}$/.test(start??''))return null
 return {id,start:start?max(360,min(1200,Number(start))):dayPlans[id].start}
}

export function dayGuide({atlas,displayName,height,fit,focus,refresh,closeMenus,visit,yieldTo}){
 const column=['ru','en','zh','tr'].indexOf(language)
 const button=document.querySelector('#daysButton'),panel=document.querySelector('#dayMenu'),bar=document.querySelector('#dayBar')
 const [header,body]=panel.children,[title,close]=header.children
 const heading=local('Подборки на день','Plans for a day','一日行程','Günlük planlar')
 const name=code=>displayName(atlas.keys.get(code).n)
 const facts=code=>{const r=atlas.keys.get(code);return placeFacts(code,r.n,r.x,r.z)}
 const metres=n=>n<1000?max(10,round(n/10)*10)+' '+local('м','m','米','m'):(n/1000).toLocaleString(language,{maximumFractionDigits:1})+' '+local('км','km','公里','km')
 const length=n=>{
  const h=Math.floor(n/60),m=n%60
  return [h?h+' '+local('ч','h','小时','sa'):'',m?m+' '+local('мин','min','分钟','dk'):''].filter(Boolean).join(' ')
 }
 const ids=dayIds.filter(id=>dayRoute(id)?.stops.every(s=>atlas.keys.has(s.code)))
 let plan=null,start=0,offset=0,trace=null
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
 const control=(label,fn)=>{const b=el('button','',label);b.type='button';b.onclick=fn;return b}
 title.textContent=heading
 icon(button,'day',heading)
 button.hidden=!ids.length
 close.setAttribute('aria-label',t('Закрыть'))

 function list(){
  plan=null;clear()
  title.textContent=heading
  body.replaceChildren(...ids.map(id=>{
   const table=timetable(id,dayPlans[id].start,height),route=dayRoute(id)
   const card=control('',()=>choose(id));card.className='walkCard'
   card.append(el('strong','',dayPlans[id].title[column]),el('span','',dayPlans[id].about[column]),
    el('small','','≈ '+length(5*round((table.at(-1).leave-dayPlans[id].start)/5))+' · '+metres(route.length)+' · '+route.stops.length+' '+local(route.stops.length>4?'мест':'места','places','个地点','yer')))
   return card
  }))
  body.scrollTop=0
 }
 function choose(id,from=dayPlans[id].start){plan=id;start=from;clear();draw();body.scrollTop=0}
 const dayLabel=n=>{
  if(n<2)return n?local('Завтра','Tomorrow','明天','Yarın'):local('Сегодня','Today','今天','Bugün')
  const d=shiftDay(moscowClock(),n)
  return new Intl.DateTimeFormat(language,{weekday:'long',day:'numeric',month:'short',timeZone:'UTC'}).format(Date.UTC(d.year,d.month-1,d.date))
 }
 function status(v){
  if(!v||v.state==='holiday')return null
  const time=v.from!==undefined?clockText(v.from):v.until!==undefined?clockText(v.until):''
  const text=v.state==='open'?local('Будет открыто','Will be open','届时开放','Açık olacak')
   :v.state==='short'?local('Закроется в '+time,'Closes at '+time,time+' 关门','Kapanış '+time)
   :v.from!==undefined?local('Откроется в '+time,'Opens at '+time,time+' 开门','Açılış '+time):local('В этот день закрыто','Closed that day','当天休息','O gün kapalı')
  const line=el('span','placeStatus',text)
  line.dataset.state=v.state==='open'?'open':v.state==='short'?'holiday':'closed'
  return line
 }
 function draw(){
  const {title:names,about,stops}=dayPlans[plan],day=shiftDay(moscowClock(),offset),table=timetable(plan,start,height)
  title.textContent=names[column]
  const back=control('',()=>{list();focus()});icon(back,'back',local('Все подборки','All plans','全部行程','Tüm planlar'),true);back.className='dayBack'
  const when=el('div','dayWhen'),days=el('select'),earlier=control('−',()=>shift(-30)),clock=el('output','',clockText(start)),later=control('+',()=>shift(30))
  days.setAttribute('aria-label',local('День','Day','日期','Gün'))
  for(let i=0;i<7;i++){const o=el('option','',dayLabel(i));o.value=i;days.append(o)}
  days.value=offset
  days.onchange=()=>{offset=Number(days.value);draw();body.querySelector('select').focus()}
  earlier.setAttribute('aria-label',local('Начать раньше','Start earlier','提前出发','Daha erken başla'))
  later.setAttribute('aria-label',local('Начать позже','Start later','推迟出发','Daha geç başla'))
  earlier.disabled=start<=360;later.disabled=start>=1200
  when.append(days,earlier,clock,later)
  const rows=el('ol','dayStops')
  for(const [i,row] of table.entries()){
   if(i)rows.append(el('li','dayWalk',local('Пешком ','Walk ','步行 ','Yürüyüş ')+metres(row.metres)+' · '+row.walk+' '+local('мин','min','分钟','dk')))
   const item=el('li'),b=control('',()=>visit(row.code)),head=el('strong','',i+1+'. '+name(row.code))
   b.append(el('time','',clockText(row.at)),head,el('span','',stops[i][1+column]),el('small','',length(stops[i][0])))
   const line=status(visitState(facts(row.code),day,row.at,row.leave));if(line)b.append(line)
   item.append(b);rows.append(item)
  }
  const show=control('',()=>{if(trace){clear();draw();focus()}else onMap()}),share=control('',()=>{
   const url=new URL(location.href);url.searchParams.delete('embed');url.hash='tour=day.'+plan+'.'+start;copyView(share,url)
  })
  icon(show,trace?'close':'map',trace?local('Убрать с карты','Remove from the map','从地图移除','Haritadan kaldır'):local('Показать на карте','Show on the map','在地图上显示','Haritada göster'),true);show.className='dayShow'
  icon(share,'copy',local('Скопировать ссылку','Copy link','复制链接','Bağlantıyı kopyala'))
  const actions=el('div','guideActions');actions.append(show,share)
  body.replaceChildren(back,el('p','',about[column]),when,...(isHoliday(day)?[el('p','dayNote',local('Праздничный день: часы работы могут отличаться.','Public holiday: opening hours may differ.','节假日：开放时间可能有变。','Resmî tatil: çalışma saatleri değişebilir.'))]:[]),
   actions,rows,el('p','dayNote',local('Конец около ','Ends about ','约结束于 ','Yaklaşık bitiş ')+clockText(table.at(-1).leave)+local('. Время пути примерное.','. Walking times are approximate.','。步行时间为估算。','. Yürüyüş süreleri yaklaşıktır.')))
 }
 function shift(n){
  const at=body.scrollTop
  start=max(360,min(1200,start+n));draw();body.scrollTop=at
  body.querySelector(n<0?'.dayWhen button':'.dayWhen button:last-child').focus()
 }

 // The line and the numbered stops, drawn over the map.
 function onMap(){
  yieldTo()
  clear()
  const route=dayRoute(plan),layer=el('div');layer.id='dayTrace'
  layer.innerHTML='<svg><polyline/><polyline/></svg>'
  const pins=route.stops.map((s,i)=>{const b=el('b','',i+1);b.title=name(s.code);layer.append(b);return b})
  document.body.append(layer)
  trace={route,layer,pins,key:'',samples:route.points.filter((p,i)=>i%ceil(route.points.length/500)===0||i===route.points.length-1)}
  bar.replaceChildren(el('strong','',dayPlans[plan].title[column]))
  const back=control(local('Список','List','列表','Liste'),()=>{panel.hidden=false;button.setAttribute('aria-expanded','true');draw()}),off=control('',()=>{clear();focus()})
  icon(off,'close',local('Убрать с карты','Remove from the map','从地图移除','Haritadan kaldır'))
  bar.append(back,off);bar.hidden=false
  closeMenus()
  // A phone has no room for the list beside the map.
  if(innerWidth<760){panel.hidden=true;button.setAttribute('aria-expanded','false')}
  if(!panel.hidden)draw()
  fit(route.points,bar.offsetHeight+30,120)
  refresh();focus()
 }
 function clear(){trace?.layer.remove();trace=null;bar.hidden=true}
 const vector=new T.Vector3()
 function drawTrace(cam,quiet){
  if(!trace)return
  trace.layer.hidden=bar.hidden=!!quiet
  if(quiet)return
  const key=[...cam.matrixWorld.elements,...cam.projectionMatrix.elements,innerWidth,innerHeight].join()
  if(key===trace.key)return
  trace.key=key
  const project=(x,z)=>{vector.set(x,height(x,z)+1,z).project(cam);return [round((1+vector.x)*innerWidth/2),round((1-vector.y)*innerHeight/2),vector.z<1]}
  // Drop the part behind the viewer, it would cross the whole screen.
  const line=trace.samples.map(p=>project(...p)).filter(p=>p[2]).map(p=>p[0]+','+p[1]).join(' ')
  for(const p of trace.layer.querySelectorAll('polyline'))p.setAttribute('points',line)
  for(const [i,s] of trace.route.stops.entries()){
   const [x,y,front]=project(...trace.route.points[s.index])
   trace.pins[i].hidden=!front
   trace.pins[i].style.transform='translate('+x+'px,'+y+'px)'
  }
 }
 function open(){
  closeMenus()
  if(plan)draw();else list()
  panel.hidden=false
  button.setAttribute('aria-expanded','true')
 }
 function dismiss(){panel.hidden=true;button.setAttribute('aria-expanded','false');focus()}
 button.onclick=()=>panel.hidden?open():dismiss()
 close.onclick=dismiss
 return {draw:drawTrace,clear,dismiss,
  openLink(value){
   const found=readDay(value)
   if(!found||!ids.includes(found.id))return false
   choose(found.id,found.start);panel.hidden=false;button.setAttribute('aria-expanded','true')
   onMap()
   return true
  },
  get visible(){return !panel.hidden},
  get active(){return !!trace}
 }
}
