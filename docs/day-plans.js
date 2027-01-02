import * as T from './three.module.min.js'
import {icon} from './tour-ui.js?v=21324'
import {copyView} from './share.js?v=21323'
import {local} from './guide-layer.js?v=21329'
import {position} from './jeep-routes.js?v=21329'
import {dayRoutes} from './day-routes.js?v=21325'
import {dayDrives} from './day-drives.js?v=21341'
import {ownLimit,usualStay,leg,longWalk,onFoot,bestOrder,ownLink,readOwn,storedDay,storeDay,placePicker} from './own-day.js?v=21329'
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
   [90,'Концерт. Программу и билеты уточните заранее.','A concert. Check the programme and tickets first.','听一场音乐会。请提前查询节目与票务。','Konser. Program ve biletleri önceden kontrol edin.']]},
 villas:{start:580,title:['Дачи и особняки','Villas and mansions','别墅与老宅','Köşkler ve konaklar'],
  about:['Нарядные фасады старого Кисловодска. Многие дома можно посмотреть только снаружи.','The ornate façades of old Kislovodsk. Many houses can only be seen from outside.','基斯洛沃茨克老城的华美建筑。许多房屋只能从外面参观。','Eski Kislovodsk’un süslü cepheleri. Evlerin çoğu yalnızca dışarıdan görülebilir.'],
  stops:[
   [10,'Начните с бывшей железнодорожной гостиницы.','Begin with the former railway hotel.','从昔日的铁路酒店开始。','Eski demiryolu otelinden başlayın.'],
   [10,'Обойдите виллу и рассмотрите детали.','Walk round the villa and look at the details.','绕别墅一周，欣赏细节。','Villanın çevresini dolaşıp ayrıntılara bakın.'],
   [50,'Единственная дача на маршруте, где открыт музей. Зайдите внутрь.','The one villa on this walk with a museum. Go inside.','本线路中唯一设有博物馆的别墅，请入内参观。','Bu yürüyüşte müzesi olan tek köşk. İçeri girin.'],
   [10,'Рассмотрите фасад с улицы.','See the façade from the street.','从街上欣赏建筑立面。','Cepheyi sokaktan izleyin.'],
   [15,'Самая дальняя точка прогулки, отсюда поворачиваем обратно.','The farthest point of the walk, where it turns back.','步行的最远点，从这里折返。','Yürüyüşün en uzak noktası, buradan geri dönülür.'],
   [10,'Сравните дом с соседними дачами.','Compare the house with its neighbours.','与邻近的别墅比较一下。','Evi komşu köşklerle karşılaştırın.'],
   [10,'Сфотографируйте дом с другой стороны улицы.','Take a photo from across the street.','从街对面拍张照片。','Karşı kaldırımdan fotoğraf çekin.'],
   [10,'Последний особняк стоит рядом.','The last mansion stands close by.','最后一座老宅就在旁边。','Son konak hemen yakında.']]},
 lake:{start:660,title:['Вокруг Старого озера','Around the Old Lake','漫步老湖','Eski Göl çevresinde'],
  about:['Парк, самолёт, верёвочный городок и берег. От центра сюда лучше приехать.','A park, an aeroplane, a rope course and the shore. It is best to drive here from the centre.','公园、飞机、绳索乐园和湖岸。建议从市中心乘车前往。','Park, uçak, ip parkuru ve göl kıyısı. Merkezden araçla gelmek daha iyi.'],
  stops:[
   [15,'Начните с тени и аллей.','Begin among the shady paths.','从林荫小路开始。','Gölgeli yollardan başlayın.'],
   [10,'Сказочная фигура понравится детям.','Children will like the fairy-tale figure.','孩子们会喜欢这个童话人物。','Çocuklar bu masal kahramanını sever.'],
   [40,'Перекусите. Часы работы уточните заранее.','Have a bite. Check the opening hours first.','吃点东西。请提前确认营业时间。','Bir şeyler atıştırın. Saatleri önceden doğrulayın.'],
   [15,'Настоящий МиГ-15 можно обойти кругом.','Walk all the way round a real MiG-15.','可以绕着真正的米格-15走一圈。','Gerçek bir MiG-15’in çevresini dolaşın.'],
   [60,'Пройдите трассу по силам. Сезон и часы уточните заранее.','Choose a course to suit you. Check the season and hours first.','选择适合自己的路线。请提前确认季节和时间。','Size uygun parkuru seçin. Sezonu ve saatleri önceden doğrulayın.'],
   [20,'Площадка у воды для разминки.','An outdoor gym by the water.','湖边的健身场地。','Su kenarında spor alanı.'],
   [25,'Научные приборы под открытым небом.','Science exhibits in the open air.','露天科学装置。','Açık havada bilim düzenekleri.']]},
 rocks:{drive:true,start:600,title:['Скалы рядом с городом','Rocks near the town','城郊奇岩','Kentin yakınındaki kayalar'],
  about:['Гора Кольцо, пещеры и Замок коварства за полдня.','Ring Mountain, caves and the Castle of Treachery in half a day.','半天游览指环山、洞穴和诡计城堡。','Halka Dağı, mağaralar ve Hile Kalesi yarım günde.'],
  note:['К пещерам от дороги надо пройти около 400 м.','The caves are about 400 m on foot from the road.','从公路步行约 400 米可达洞穴。','Mağaralar yoldan yaklaşık 400 m yürüyüş uzaklığında.'],
  stops:[[0,'Старт от вокзала. Можно выехать и от гостиницы.','Start at the station, or straight from your hotel.','从火车站出发，也可从酒店出发。','Gardan ya da doğrudan otelinizden yola çıkın.'],
   [60,'Скала со сквозной аркой. Лермонтов описал её в «Герое нашего времени».','A rock with a natural arch, described by Lermontov in “A Hero of Our Time”.','带天然石拱的山岩，莱蒙托夫在《当代英雄》中描写过它。','Doğal kemerli kaya. Lermontov onu “Zamanımızın Bir Kahramanı”nda anlatır.'],
   [60,'Возьмите фонарик и удобную обувь.','Bring a torch and good shoes.','请带手电筒，穿舒适的鞋。','El feneri ve rahat ayakkabı alın.'],
   [45,'Скала над Аликоновкой, о которой рассказывают легенду.','A rock above the Alikonovka with a legend of its own.','阿利科诺夫卡河上方的山岩，流传着一段传说。','Alikonovka üzerinde, efsanesi olan bir kaya.'],
   [45,'Завершите поездку у воды.','End the trip by the water.','在湖边结束行程。','Geziyi su kenarında bitirin.']]},
 honey:{drive:true,start:570,jeep:'honey.0-4',title:['К Медовым водопадам','To the Honey Waterfalls','前往蜂蜜瀑布','Bal Şelaleleri’ne'],
  about:['Короткая поездка в ущелье Аликоновки. Хватит половины дня.','A short trip to the Alikonovka gorge. Half a day is enough.','前往阿利科诺夫卡峡谷的短途旅行，半天足够。','Alikonovka vadisine kısa bir gezi. Yarım gün yeter.'],
  note:['Вход и парковку уточните заранее.','Check the entrance and parking before you go.','请提前确认入园和停车信息。','Giriş ve otopark bilgilerini önceden kontrol edin.'],
  stops:[[0,'Старт от вокзала. Можно выехать и от гостиницы.','Start at the station, or straight from your hotel.','从火车站出发，也可从酒店出发。','Gardan ya da doğrudan otelinizden yola çıkın.'],
   [10,'Остановитесь только там, где это безопасно, и посмотрите на ущелье.','Stop only where it is safe and look into the gorge.','请在安全处停车，欣赏峡谷。','Yalnızca güvenli yerde durup vadiye bakın.'],
   [120,'Пять водопадов, самый высокий падает с 18 метров.','Five waterfalls, the highest drops 18 metres.','五座瀑布，最高的落差为 18 米。','Beş şelale, en yükseği 18 metreden dökülür.']]},
 dawn:{drive:true,sun:true,start:300,jeep:'bermamyt.0-5',title:['Рассвет на Бермамыте','Sunrise on Bermamyt','贝尔马梅特日出','Bermamıt’ta gün doğumu'],
  about:['Выезд ночью, чтобы встретить солнце напротив Эльбруса. Время считается по дате.','Leave at night to meet the sun opposite Elbrus. The time follows the date.','夜间出发，在厄尔布鲁士山对面迎接日出。时间随日期计算。','Elbrus’un karşısında güneşi karşılamak için gece yola çıkın. Saat tarihe göre hesaplanır.'],
  note:['На плато ведёт грунтовая дорога. Нужен внедорожник, зимой и после дождя проезда может не быть. Возьмите тёплую одежду и не подходите к краю обрыва.','A dirt road leads to the plateau. You need an off-road vehicle, and in winter or after rain it may be impassable. Bring warm clothes and keep away from the cliff edge.','通往高原的是土路，需要越野车；冬季或雨后可能无法通行。请带保暖衣物，远离悬崖边缘。','Platoya toprak yol çıkar. Arazi aracı gerekir, kışın ve yağmurdan sonra geçilemeyebilir. Kalın giyinin ve uçurumun kenarına yaklaşmayın.'],
  stops:[[0,'Старт от вокзала. Можно выехать и от гостиницы.','Start at the station, or straight from your hotel.','从火车站出发，也可从酒店出发。','Gardan ya da doğrudan otelinizden yola çıkın.'],
   [120,'В ясное утро солнце освещает обе вершины Эльбруса.','On a clear morning the sun lights both summits of Elbrus.','晴朗的早晨，阳光照亮厄尔布鲁士的双峰。','Açık bir sabahta güneş Elbrus’un iki zirvesini de aydınlatır.'],
   [20,'Ещё один вид на горы по пути домой.','One more mountain view on the way home.','返程途中再赏一次山景。','Dönüş yolunda bir dağ manzarası daha.']]},
 jily:{drive:true,start:420,jeep:'jily.0-2-3-7',title:['Джилы-Су, подножие Эльбруса','Dzhily-Su, at the foot of Elbrus','厄尔布鲁士山麓吉雷苏','Elbrus’un eteğinde Cılı-Su'],
  about:['Большой день в горах: обсерватории, нарзаны и водопады.','A long day in the mountains: observatories, mineral springs and waterfalls.','山中漫长的一天：天文台、矿泉和瀑布。','Dağlarda uzun bir gün: gözlemevleri, maden suları ve şelaleler.'],
  note:['Дорога высокогорная. Зимой и в непогоду узнайте, открыт ли проезд. Заправьтесь в городе.','This is a high mountain road. In winter or bad weather find out whether it is open. Fill up in town.','这是高山公路。冬季或恶劣天气请先确认是否通行，并在城里加满油。','Yüksek dağ yolu. Kışın ve kötü havada açık olup olmadığını öğrenin. Yakıtı kentte alın.'],
  stops:[[0,'Старт от вокзала. Можно выехать и от гостиницы.','Start at the station, or straight from your hotel.','从火车站出发，也可从酒店出发。','Gardan ya da doğrudan otelinizden yola çıkın.'],
   [20,'Первый большой вид на Эльбрус.','The first grand view of Elbrus.','第一次远眺厄尔布鲁士山。','Elbrus’un ilk büyük manzarası.'],
   [50,'Источники в долине реки Хасаут.','Springs in the valley of the Khasaut.','哈绍特河谷中的矿泉。','Hasaut vadisindeki kaynaklar.'],
   [180,'Пройдитесь к водопадам Каракая-Су и Эмир.','Walk to the Karakaya-Su and Emir waterfalls.','步行前往卡拉卡亚苏和埃米尔瀑布。','Karakaya-Su ve Emir şelalelerine yürüyün.']]},
 pass:{drive:true,start:510,jeep:'teberda.0-3-5-7',title:['Гум-Баши и Сырные пещеры','Gum-Bashi and the Cheese Caves','古姆巴希山口与奶酪洞','Gum-Başı ve Peynir Mağaraları'],
  about:['Серпантин через перевал, необычные скалы и Карачаевск.','A winding road over the pass, curious rocks and Karachayevsk.','翻越山口的盘山路、奇特的岩石和卡拉恰耶夫斯克。','Geçidi aşan virajlı yol, ilginç kayalar ve Karaçayevsk.'],
  note:['Дорога идёт через перевал выше 2000 м. Зимой проверьте погоду и шины.','The road crosses a pass above 2,000 m. In winter check the weather and your tyres.','公路翻越海拔 2000 米以上的山口。冬季请注意天气和轮胎。','Yol 2000 m’nin üzerindeki bir geçitten geçer. Kışın havayı ve lastikleri kontrol edin.'],
  stops:[[0,'Старт от вокзала. Можно выехать и от гостиницы.','Start at the station, or straight from your hotel.','从火车站出发，也可从酒店出发。','Gardan ya da doğrudan otelinizden yola çıkın.'],
   [20,'В ясный день отсюда виден Эльбрус.','On a clear day you can see Elbrus from here.','晴天可从这里看到厄尔布鲁士山。','Açık havada buradan Elbrus görünür.'],
   [60,'Ветер и дожди выточили в песчанике выемки, похожие на дырки в сыре.','Wind and rain carved hollows in the sandstone like holes in cheese.','风雨在砂岩上蚀出奶酪般的孔洞。','Rüzgâr ve yağmur kumtaşında peynir delikleri gibi oyuklar açmış.'],
   [45,'Скульптура «Горянка» и обед перед дорогой назад.','The “Highland Woman” statue, and lunch before the way back.','观赏“山地女子”雕像，返程前用午餐。','“Dağlı Kadın” heykeli ve dönüşten önce öğle yemeği.']]},
 dombay:{drive:true,start:360,jeep:'dombay.0-3-11-14',title:['Домбай за один день','Dombay in a day','东拜一日游','Bir günde Dombay'],
  about:['Самая дальняя поездка: перевал, озеро Кара-Кёль и канатная дорога.','The longest trip: the pass, Lake Kara-Kyol and the cable car.','最远的行程：山口、卡拉湖和缆车。','En uzun gezi: geçit, Kara-Göl ve teleferik.'],
  note:['За рулём придётся провести больше шести часов. Если есть время, останьтесь на ночь.','Expect more than six hours at the wheel. Stay the night if you can.','驾车时间超过六小时，如有时间建议过夜。','Direksiyonda altı saatten fazla geçer. Vaktiniz varsa geceyi orada geçirin.'],
  stops:[[0,'Старт от вокзала. Можно выехать и от гостиницы.','Start at the station, or straight from your hotel.','从火车站出发，也可从酒店出发。','Gardan ya da doğrudan otelinizden yola çıkın.'],
   [15,'Короткая остановка с видом на горы.','A short stop with a mountain view.','短暂停留，欣赏山景。','Dağ manzaralı kısa mola.'],
   [30,'Озеро ледникового происхождения в Теберде.','A lake in Teberda left by a glacier.','捷别尔达的冰川湖。','Teberda’da buzuldan kalma göl.'],
   [240,'Поднимитесь на канатной дороге и посмотрите на гостиницу «Тарелка». Работу подъёмников уточните заранее.','Take the cable car and see the Futuro “saucer” hotel. Check the lifts before you go.','乘缆车上山，看看“飞碟”酒店。请提前确认缆车运营。','Teleferikle çıkın, “Uçan Daire” otelini görün. Teleferiğin çalıştığını önceden doğrulayın.']]}
}
export const dayIds=Object.keys(dayPlans)

export function dayRoute(id){
 const source=Object.hasOwn(dayRoutes,id)?dayRoutes:Object.hasOwn(dayDrives,id)?dayDrives:null
 if(!source)return null
 const {line,stops,back}=source[id],points=[],lengths=[0]
 for(let i=0;i<line.length;i+=2)points.push([line[i],line[i+1]])
 for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
 return {id,points,lengths,length:lengths.at(-1),back,stops:stops.map(([code,index,x,z,metres,minutes])=>({code,index,x,z,metres,minutes,distance:lengths[index]}))}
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
export const timetable=(id,start,height)=>schedule(dayRoute(id),dayPlans[id].stops.map(s=>s[0]),start,height)
export function schedule(route,stays,start,height){
 let clock=start
 return route.stops.map((stop,i)=>{
  const from=i?route.stops[i-1].distance:0,metres=stop.metres??stop.distance-from
  const walk=stop.minutes??(i?walkMinutes(route,from,stop.distance,height):0)
  const at=clock+walk,leave=at+stays[i]
  clock=leave
  return {code:stop.code,at,leave,walk,metres,ride:stop.ride}
 })
}
export const shiftDay=(clock,n)=>{
 const date=new Date(Date.UTC(clock.year??new Date(Date.now()+3*36e5).getUTCFullYear(),clock.month-1,clock.date+n))
 return {year:date.getUTCFullYear(),month:date.getUTCMonth()+1,date:date.getUTCDate(),day:(date.getUTCDay()+6)%7}
}
// Sunrise over Bermamyt in minutes of Moscow time, within a few minutes.
export function sunrise({year,month,date}){
 const rad=Math.PI/180,days=(Date.UTC(year,month-1,date,9)-Date.UTC(2000,0,1,12))/864e5
 const g=(357.529+.98560028*days)*rad,q=280.459+.98564736*days
 const l=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*rad,tilt=23.439*rad
 const turn=Math.atan2(Math.cos(tilt)*Math.sin(l),Math.cos(l))/rad,down=Math.asin(Math.sin(tilt)*Math.sin(l))
 const equation=4*(((q-turn)%360+540)%360-180),lat=43.69*rad
 const half=Math.acos((Math.sin(-.833*rad)-Math.sin(lat)*Math.sin(down))/(Math.cos(lat)*Math.cos(down)))/rad
 return round(720+180-4*42.44-equation-4*half)
}
// Trips to meet the sun leave in time to be there forty minutes early.
export function usualStart(id,day){
 const plan=dayPlans[id]
 return plan.sun?Math.floor((sunrise(day)-40-dayRoute(id).stops[1].minutes)/10)*10:plan.start
}
export const earliest=id=>dayPlans[id].drive?0:360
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
 return {id,start:start?max(earliest(id),min(1200,Number(start))):null}
}

export function dayGuide({atlas,displayName,height,fit,focus,refresh,closeMenus,visit,ride,yieldTo,network}){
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
 let plan=null,start=0,moved=false,offset=0,trace=null
 // The visitor's own day and a day somebody sent by a link.
 const mine=storedDay(),days={my:mine,shared:null}
 let foot=null,ways=new Map(),built=null,found=null,picking=false,ownStart=600
 const isOwn=id=>id==='my'||id==='shared'
 const inTown=r=>r?.code&&r.code!=='ikarus'&&Math.abs(r.x)<3600&&Math.abs(r.z)<3300
 const walkable=()=>atlas.records.filter(r=>inTown(r)&&!atlas.hidden.has(r.i))
 // A few places are out of the search as duplicates but keep their code.
 const place=code=>{const r=atlas.keys.get(code);return inTown(r)?r:null}
 mine.items=mine.items.filter(([code])=>place(code))
 function doors(code){
  if(!ways.has(code)){foot??=network();const r=place(code);ways.set(code,r&&foot.near(r.x,r.z))}
  return ways.get(code)
 }
 // The own day in the same shape as the ready ones: {route,stops}.
 function ownPlan(id){
  const {items,first}=days[id],day=today(),key=JSON.stringify([id,items,first,start,day])
  if(built?.key===key)return built
  const at=items.map(([code])=>doors(code)),rise=(a,b)=>max(0,height(b.x,b.z)-height(a.x,a.z))
  const stays=items.map(i=>i[1]),known=items.map(([code])=>facts(code)),seen=new Map()
  const codes=items.map(i=>i[0]).join()
  if(found?.codes!==codes){
   const lines=at.map(a=>foot.routes(a,at)),walks=lines.map((row,i)=>row.map((way,j)=>onFoot(way.length,rise(at[i],at[j]))))
   // Streets are searched only when some of the walks are long.
   const far=walks.some(row=>row.some(n=>n>longWalk)),stands=far?at.map(a=>foot.stand(a)):[]
   const drives=far?stands.map(s=>s&&foot.routes(s.to,stands.map(q=>q?.to??s.to),true)):[]
   const legs=walks.map((row,i)=>row.map((walk,j)=>{
    const a=stands[i],b=stands[j],drive=a&&b?drives[i][j]:null
    return leg(walk,a?onFoot(a.length,rise(at[i],a.to)):0,drive?.length,b?onFoot(b.length,rise(b.to,at[j])):0)
   }))
   found={codes,lines,legs,stands,drives}
  }
  const {lines,legs,stands,drives}=found
  const order=bestOrder(legs,stays,start,(i,from,to)=>{
   const k=i+'.'+from
   if(!seen.has(k)){const v=stays[i]?visitState(known[i],day,from,to):null;seen.set(k,v?.state==='closed'?150:v?.state==='short'?45:0)}
   return seen.get(k)
  },items.findIndex(i=>i[0]===first))
  const points=[],stops=[]
  for(const [n,i] of order.entries()){
   const last=order[n-1],taxi=n&&legs[last][i].ride,way=!n?null:taxi?{points:[...stands[last].points,...drives[last][i].points.slice(1),...stands[i].points.slice(0,-1).reverse()]}:lines[last][i]
   points.push(...(way?.points.slice(1)??[[at[i].x,at[i].z]]))
   const r=place(items[i][0])
   stops.push({code:items[i][0],index:points.length-1,x:r.x,z:r.z,ride:taxi?{minutes:legs[last][i].minutes,out:stands[last].length,drive:drives[last][i].length,home:stands[i].length}:null})
  }
  const lengths=[0]
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  const route={id,points,lengths,length:lengths.at(-1),stops}
  for(const [i,s] of stops.entries()){
   s.distance=lengths[s.index]
   if(!i)continue
   const metres=s.distance-stops[i-1].distance
   s.minutes=s.ride?s.ride.minutes:metres?walkMinutes(route,stops[i-1].distance,s.distance,height):0
  }
  return built={key,route,stops:order.map(i=>[items[i][1]]),
   title:id==='my'?['Мой день','My day','我的一天','Benim günüm']:['День по ссылке','A shared day','分享的行程','Paylaşılan gün'],
   about:id==='my'?['Порядок подобран так, чтобы меньше ходить и попасть в часы работы.','The order keeps the walking short and fits the opening hours.','顺序兼顾少走路与开放时间。','Sıra, az yürümek ve çalışma saatlerine uymak için seçildi.']
    :['Этот день составил другой гость карты.','Another visitor of the map made this day.','此行程由另一位访客制定。','Bu günü haritanın başka bir ziyaretçisi hazırladı.']}
 }
 const view=id=>isOwn(id)?ownPlan(id):dayPlans[id],routeOf=id=>isOwn(id)?ownPlan(id).route:dayRoute(id)
 const tableOf=(id,from)=>isOwn(id)?schedule(routeOf(id),view(id).stops.map(s=>s[0]),from):timetable(id,from,height)
 const from0=id=>isOwn(id)?360:earliest(id)
 // The route on the map is of the day as it was, take it away when it changes.
 function keep(){storeDay(mine);if(trace?.id==='my')clear()}
 const has=code=>mine.items.some(i=>i[0]===code)
 function toggle(code){
  if(has(code)){
   mine.items=mine.items.filter(i=>i[0]!==code)
   if(mine.first===code)mine.first=null
  }else{
   if(mine.items.length>=ownLimit||!doors(code))return false
   mine.items.push([code,usualStay(code,place(code).k)])
  }
  keep();return true
 }
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
 const control=(label,fn)=>{const b=el('button','',label);b.type='button';b.onclick=fn;return b}
 title.textContent=heading
 icon(button,'day',heading)
 button.hidden=!ids.length
 close.setAttribute('aria-label',t('Закрыть'))

 const places=n=>n+' '+local(n%10===1&&n!==11?'место':n>1&&n<5?'места':'мест',n===1?'place':'places','个地点','yer')
 const picker=placePicker({records:walkable,known:code=>!!place(code),name,has,toggle,length,control,el,icon,
  done:()=>choose('my',ownStart),summary:()=>mine.items.length?local('Показать план','Show the plan','查看行程','Planı göster')+' · '+places(mine.items.length):''})
 function pick(){
  plan='my';picking=true
  title.textContent=local('Что посмотреть','What to see','想看什么','Neler görülsün')
  const back=control('',()=>{mine.items.length?choose('my',ownStart):list();focus()});icon(back,'back',mine.items.length?local('Мой день','My day','我的一天','Benim günüm'):local('Все подборки','All plans','全部行程','Tüm planlar'),true);back.className='dayBack'
  body.replaceChildren(back);picker(body);body.scrollTop=0
 }
 // Take the places of this day into the own one.
 function adopt(){
  if(!mine.items.length)mine.first=days[plan]?.first??null
  for(const [i,s] of routeOf(plan).stops.entries())if(!has(s.code)&&mine.items.length<ownLimit&&doors(s.code))mine.items.push([s.code,view(plan).stops[i][0]])
  keep();choose('my',ownStart)
 }
 function list(){
  plan=null;picking=false
  title.textContent=heading
  const cards=drive=>ids.filter(id=>!!dayPlans[id].drive===drive).map(id=>{
   const table=timetable(id,dayPlans[id].start,height),route=dayRoute(id),count=route.stops.length-(drive?1:0)
   const total=table.at(-1).leave-dayPlans[id].start+(drive?route.back[1]:0),far=drive?route.stops.reduce((n,s)=>n+s.metres,route.back[0]):route.length
   const card=control('',()=>choose(id));card.className='walkCard'
   card.append(el('strong','',dayPlans[id].title[column]),el('span','',dayPlans[id].about[column]),
    el('small','','≈ '+length((total>300?15:5)*round(total/(total>300?15:5)))+' · '+metres(far)+' · '+places(count)))
   return card
  })
  const own=control('',()=>mine.items.length?choose('my',ownStart):pick());own.className='walkCard dayOwn'
  const count=mine.items.length
  own.append(el('strong','',local('Мой день','My day','我的一天','Benim günüm')),el('span','',local('Отметьте, что хочется увидеть. Карта сама составит порядок, время и маршрут.','Tick what you would like to see. The map works out the order, the times and the route.','勾选想看的地方，地图会安排顺序、时间和路线。','Görmek istediklerinizi işaretleyin. Harita sırayı, saatleri ve yolu düzenler.')),
   el('small','',count?places(count):local('Собрать свой день','Make your own day','制定行程','Kendi gününüzü kurun')))
  body.replaceChildren(own,el('h2','',local('Пешком','On foot','步行','Yürüyerek')),...cards(false),el('h2','',local('На машине','By car','驾车','Arabayla')),...cards(true))
  body.scrollTop=0
 }
 const today=()=>shiftDay(moscowClock(),offset)
 function choose(id,from=null){plan=id;picking=false;moved=from!==null;start=from??usualStart(id,today());draw();body.scrollTop=0}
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
  const {title:names,about,stops,drive,sun,note,jeep}=view(plan),day=today(),shown=trace?.id===plan,route=routeOf(plan),table=tableOf(plan,start),editable=plan==='my'
  title.textContent=names[column]
  const back=control('',()=>{list();focus()});icon(back,'back',local('Все подборки','All plans','全部行程','Tüm planlar'),true);back.className='dayBack'
  const when=el('div','dayWhen'),days=el('select'),earlier=control('−',()=>shift(-30)),clock=el('output','',clockText(start)),later=control('+',()=>shift(30))
  days.setAttribute('aria-label',local('День','Day','日期','Gün'))
  for(let i=0;i<7;i++){const o=el('option','',dayLabel(i));o.value=i;days.append(o)}
  days.value=offset
  days.onchange=()=>{offset=Number(days.value);if(!moved&&!isOwn(plan))start=usualStart(plan,today());draw();body.querySelector('select').focus()}
  earlier.setAttribute('aria-label',local('Начать раньше','Start earlier','提前出发','Daha erken başla'))
  later.setAttribute('aria-label',local('Начать позже','Start later','推迟出发','Daha geç başla'))
  earlier.disabled=start<=from0(plan);later.disabled=start>=1200
  when.append(days,earlier,clock,later)
  const rows=el('ol','dayStops')
  for(const [i,row] of table.entries()){
   if(i)rows.append(el('li','dayWalk',row.ride?taxi(row.ride)+' · '+length(row.walk):(drive?local('На машине ','Drive ','驾车 ','Araçla '):local('Пешком ','Walk ','步行 ','Yürüyüş '))+metres(row.metres)+' · '+length(row.walk)))
   const item=el('li'),b=control('',()=>visit(row.code)),head=el('strong','',i+1+'. '+name(row.code))
   b.append(el('time','',clockText(row.at)),head,...(stops[i][1]?[el('span','',stops[i][1+column])]:[]),...(stops[i][0]&&!editable?[el('small','',length(stops[i][0]))]:[]))
   if(sun&&i===1)b.append(el('span','daySun',local('Рассвет около ','Sunrise about ','日出约 ','Gün doğumu yaklaşık ')+clockText(sunrise(day))))
   const line=status(visitState(facts(row.code),day,row.at,row.leave));if(line)b.append(line)
   item.append(b);if(editable)item.append(edit(row.code,stops[i][0]));rows.append(item)
  }
  if(drive)rows.append(el('li','dayWalk',local('Обратно к вокзалу ','Back to the station ','返回火车站 ','Gara dönüş ')+metres(route.back[0])+' · '+length(route.back[1])))
  const show=control('',()=>{if(shown){clear();draw();focus()}else onMap()}),share=control('',()=>{
   const url=new URL(location.href);url.searchParams.delete('embed');url.hash='tour='+(isOwn(plan)?ownLink(days[plan],start):'day.'+plan+'.'+start);copyView(share,url)
  })
  icon(show,shown?'close':'map',shown?local('Убрать с карты','Remove from the map','从地图移除','Haritadan kaldır'):local('Показать на карте','Show on the map','在地图上显示','Haritada göster'),true);show.className='dayShow'
  icon(share,'copy',local('Скопировать ссылку','Copy link','复制链接','Bağlantıyı kopyala'))
  const actions=el('div','guideActions');actions.append(show,share)
  if(jeep){
   const go=control('',()=>{clear();dismiss();ride(jeep)})
   icon(go,'car',local('Проехать на джипе','Drive it by jeep','乘吉普车游览','Ciple gez'),true);go.className='dayRide';actions.append(go)
  }
  if(!editable&&!drive){
   const take=control('',adopt);icon(take,'walk',mine.items.length?local('Добавить в мой день','Add to my day','加入我的行程','Günüme ekle'):local('Изменить под себя','Make it your own','按自己需要修改','Kendinize göre değiştirin'),true);take.className='dayRide';actions.append(take)
  }
  if(editable){
   const more=control('',()=>pick());icon(more,'pin',local('Добавить или убрать места','Add or remove places','增减地点','Yer ekle veya çıkar'),true);more.className='dayRide';actions.append(more)
   const line=el('label','dayFirst'),begin=el('select')
   for(const [value,text] of [['',local('Откуда удобнее','Wherever is best','自动选择','En uygun yerden')],...mine.items.map(([code])=>[code,name(code)])]){const o=el('option','',text);o.value=value;begin.append(o)}
   begin.value=mine.first??'';begin.onchange=()=>{mine.first=begin.value||null;keep();draw();body.querySelector('.dayFirst select').focus()}
   line.append(el('span','',local('Начать','Start','起点','Başlangıç')),begin);actions.append(line)
  }
  body.replaceChildren(back,el('p','',about[column]),...(note?[el('p','dayNote dayCare',note[column])]:[]),when,...(isHoliday(day)?[el('p','dayNote',local('Праздничный день: часы работы могут отличаться.','Public holiday: opening hours may differ.','节假日：开放时间可能有变。','Resmî tatil: çalışma saatleri değişebilir.'))]:[]),
   actions,rows,el('p','dayNote',local('Конец около ','Ends about ','约结束于 ','Yaklaşık bitiş ')+clockText(table.at(-1).leave+(drive?route.back[1]:0))+local('. Время пути примерное.','. Travel times are approximate.','。路程时间为估算。','. Yol süreleri yaklaşıktır.')))
 }
 // Short steps to the kerb are left out.
 function taxi({out,drive,home}){
  const walk=n=>n>=150?[local('пешком ','walk ','步行 ','yürüyüş ')+metres(n)]:[]
  const text=[...walk(out),local('такси ','taxi ','出租车 ','taksi ')+metres(drive),...walk(home)].join(' + ')
  return text[0].toLocaleUpperCase(language)+text.slice(1)
 }
 // Minutes at the place, and a cross to leave it out.
 function edit(code,stay){
  const at=body.scrollTop,line=el('div','dayEdit'),item=mine.items.find(i=>i[0]===code)
  const set=n=>{item[1]=max(0,min(240,stay+n));keep();draw();body.scrollTop=at}
  const less=control('−',()=>set(stay>60?-30:-10)),more=control('+',()=>set(stay>=60?30:10)),off=control('',()=>{toggle(code);if(mine.items.length)draw();else pick();body.scrollTop=at})
  less.disabled=!stay;more.disabled=stay>=240
  less.setAttribute('aria-label',local('Меньше времени','Less time','减少时间','Daha az süre')+': '+name(code));more.setAttribute('aria-label',local('Больше времени','More time','增加时间','Daha çok süre')+': '+name(code))
  icon(off,'close',local('Убрать','Remove','移除','Çıkar')+': '+name(code))
  line.append(less,el('output','',stay?length(stay):'0 '+local('мин','min','分钟','dk')),more,off)
  return line
 }
 function shift(n){
  const at=body.scrollTop
  start=max(from0(plan),min(1200,start+n));moved=true;if(plan==='my')ownStart=start;draw();body.scrollTop=at
  body.querySelector(n<0?'.dayWhen button':'.dayWhen button:last-child').focus()
 }

 // The line and the numbered stops, drawn over the map.
 function onMap(){
  yieldTo()
  clear()
  const route=routeOf(plan),layer=el('div');layer.id='dayTrace'
  layer.innerHTML='<svg><polyline/><polyline/></svg>'
  const pins=route.stops.map((s,i)=>{const b=el('b','',i+1);b.title=name(s.code);layer.append(b);return b})
  document.body.append(layer)
  trace={id:plan,start,route,layer,pins,key:'',samples:route.points.filter((p,i)=>i%ceil(route.points.length/500)===0||i===route.points.length-1)}
  bar.replaceChildren(el('strong','',view(plan).title[column]))
  const back=control(local('Список','List','列表','Liste'),()=>{
   plan=trace.id;start=trace.start;picking=false
   panel.hidden=false;button.setAttribute('aria-expanded','true');draw()
  }),off=control('',()=>{clear();focus()})
  icon(off,'close',local('Убрать с карты','Remove from the map','从地图移除','Haritadan kaldır'))
  bar.append(back,off);bar.hidden=false
  closeMenus()
  // A phone has no room for the list beside the map.
  if(innerWidth<760){panel.hidden=true;button.setAttribute('aria-expanded','false')}
  if(!panel.hidden)draw()
  // A link opens the list before the menu unfolds and moves it aside.
  const side=panel.hidden?0:min(innerWidth*.7,max(panel.getBoundingClientRect().right,panel.offsetWidth+288))
  fit(route.points,bar.offsetHeight+30,view(plan).drive?undefined:120,side)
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
  const project=(x,z)=>{vector.set(x,height(x,z)+1,z).applyMatrix4(cam.matrixWorldInverse);const front=vector.z<0;vector.applyMatrix4(cam.projectionMatrix);return [round((1+vector.x)*innerWidth/2),round((1-vector.y)*innerHeight/2),front]}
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
  list()
  panel.hidden=false
  button.setAttribute('aria-expanded','true')
 }
 function dismiss(){panel.hidden=true;button.setAttribute('aria-expanded','false');focus()}
 button.onclick=()=>panel.hidden?open():dismiss()
 close.onclick=dismiss
 return {draw:drawTrace,clear,dismiss,
  // The button on the card of a place.
  mine:{can:code=>!!place(code),has,toggle(code){
   const done=toggle(code)
   if(done&&!panel.hidden){if(picking)pick();else if(plan==='my')mine.items.length?draw():pick();else if(!plan)list()}
   return done
  }},
  openLink(value){
   const own=readOwn(value)
   if(own){
    own.items=own.items.filter(([code])=>place(code)&&doors(code))
    if(!own.items.length)return false
    const same=JSON.stringify([own.items,own.first])===JSON.stringify([mine.items,mine.first])
    if(!same)days.shared=own
    choose(same?'my':'shared',own.start);panel.hidden=false;button.setAttribute('aria-expanded','true');onMap()
    return true
   }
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
