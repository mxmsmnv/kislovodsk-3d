// Курортный бульвар, 8. Главный вход со стороны Пятачка, часы слева от арки.
// Снимки фасада и двух горельефов, ноябрь 2024:
// https://www.windoftravel.ru/inkislovodsk/270-oktyabrskie-vanny-v-kislovodske.html
// Исторический вид с площади: https://russiainphoto.ru/photos/119667/
const {sin,cos,PI}=Math
const wall='#d8b568',stone='#e6e3da',white='#fbf7ea',roof='#6c7376'
const frame='#5d302b',glass='#77878b',iron='#332d2d',red='#a33024',bronze='#473d36'

function clock(p){
 // White cube with four dials on an ochre base, as in the street photos.
 p.box(0,9.9,-2.8,5.5,4.2,5.6,wall)
 p.box(0,12.05,-2.8,5.7,.2,5.8,white)
 p.box(0,13.85,-2.8,4.84,3.6,4.84,white)
 p.box(0,15.72,-2.8,5.1,.18,5.1,roof)
 for(let k=0;k<4;k++){
  const a=k*PI/2,f=p.frame(-2.42*sin(a),13.82,-2.8+2.42*cos(a),a)
  f.box(0,0,.03,3.66,3.12,.08,'#d9d5c8')
  f.box(0,0,.09,3.5,2.96,.07,white)
  for(let i=0;i<12;i++){
   const b=i*PI/6
   f.sign(1.36*sin(b),1.16*cos(b),.2,.46,.48,String(i||12),iron,white,true)
  }
  // stationHands распознаёт стрелки по длине и толщине. Начальный угол равен нулю.
  f.rod(0,0,.26,1.38,0,.26,.17,iron)
  f.rod(0,0,.34,1.89,0,.34,.105,iron)
  f.part('cyl',0,0,.38,.21,.12,.21,iron,0,0,0,PI/2)
 }
}

// Domed rotunda of the pump hall rises behind the entrance.
function rotunda(p){
 p.cyl(9.5,10.7,-13,12.6,3.6,wall)
 p.cyl(9.5,12.5,-13,13.1,.28,white)
 p.part('orb',9.5,12.5,-13,12.2,3.3,12.2,'#8597a0')
 for(let i=0;i<12;i++){
  const a=i*PI/6,f=p.frame(9.5-6.25*sin(a),11.2,-13+6.25*cos(a),a)
  f.box(0,0,.05,1.5,1.3,.16,frame)
  f.part('cyl',0,.6,.05,1.5,.16,1.5,frame,0,0,0,PI/2)
  f.box(0,.1,.14,1.2,1.4,.06,glass,0,0,1)
 }
}

function relief(p,side){
 const x=side*6.26
 p.box(x,4.45,.14,3.84,2.97,.31,white)
 p.box(x,6.02,.38,3.98,.45,.88,stone)
 p.box(x,3.16,.37,3.84,.43,.62,'#525250',0,-side*.09)
 // Две группы движутся к центру портала. Силуэты собраны из объёмных деталей.
 for(let j=0;j<6;j++){
  const u=x+side*(1.45-j*.58),v=3.4+(j-2.5)*.052
  const f=p.frame(u,v,.39),lean=side*(j%3===0?.18:.05)
  f.part('orb',0,1.75,.07,.33,.39,.31,bronze)
  f.box(lean,1.17,.05,.38,.77,.31,bronze,0,-lean)
  for(const k of [-1,1]){
   f.rod(lean,.83,.02,k*.24,.13,.12,.18,bronze)
   f.box(k*.24,.07,.12,.28,.13,.26,bronze)
   f.rod(lean+k*.16,1.37,.05,k*.28,j===5&&k===-side?2.08:1.08,.18,.14,bronze)
  }
 }
}

function portal(p){
 const f=p.frame(4.45,0,0)
 f.box(0,5.69,-2.11,17.96,13.37,4.22,wall)
 f.box(0,.72,.12,17.97,1.44,.27,stone)
 f.box(0,12.39,.03,18.3,.21,.44,roof)
 for(const side of [-1,1]){
  f.box(side*7.81,6.68,.14,.39,10.45,.4,stone)
  f.box(side*4.05,3.82,.19,.82,7.64,.53,white)
  f.box(side*4.05,1.15,.28,1.02,2.3,.7,stone)
  f.box(side*4.05,7.14,.32,1.06,.36,.85,white)
  relief(f,side)
 }
 // Арка, внутренний откос и красные литеры над входом.
 f.box(0,4.03,.13,7.48,7.15,.26,'#edd395')
 f.part('cyl',0,7.13,.13,7.51,.26,7.51,'#edd395',0,0,0,PI/2)
 for(const [r,c,w] of [[4.26,white,.43],[3.83,stone,.28],[3.17,'#d1b069',.14]]){
  for(let j=0;j<28;j++){
   const a=PI*j/28,b=PI*(j+1)/28
   f.rod(r*cos(a),7.13+r*sin(a),.32,r*cos(b),7.13+r*sin(b),.32,w,c)
  }
 }
 const label='КУРОРТНАЯ ПОЛИКЛИНИКА'
 for(let i=0;i<label.length;i++){
  const a=(i-10)*.112
  f.sign(3.39*sin(a),7.13+3.39*cos(a),.53,.36,.5,label[i],red,'#edd395',true,-a)
 }
 f.box(0,13.45,-1,10.2,2.4,2.3,wall)
 f.box(0,14.72,-1,10.5,.2,2.6,white)
 f.sign(0,14.1,.2,7.4,.85,'ОКТЯБРЬСКИЕ',red,wall,true)
 f.sign(0,13.15,.2,3.6,.85,'ВАННЫ',red,wall,true)
 f.box(0,3.22,.31,3.41,4.9,.12,iron)
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){
  f.box((j-1.5)*.77,2.63+i*.62,.39,.59,.48,.05,glass,0,0,1)
 }
 f.box(0,3.24,.43,.14,4.9,.14,iron)
 for(const x of [-.27,.27])f.box(x,2.9,.57,.069,.54,.09,'#c9b18d')
 f.box(0,.35,1.6,16,.72,3.1,stone)
 for(let i=0;i<5;i++)f.box(0,.31-.07*i,3.3+i*.47,15.5,.64-.14*i,.48,'#c4b8a2')
}

function bay(p,x,z){
 p.box(x,4.8,z,3.76,6.69,.15,frame)
 for(let i=-2;i<=2;i++)p.box(x+i*.72,4.8,z+.1,.62,6.51,.075,glass,0,0,1)
 for(let i=0;i<7;i++)p.box(x,1.91+i*.94,z+.14,3.76,.098,.09,frame)
 p.box(x+2.07,4.66,z+.18,.54,7.48,.37,white)
}

function veranda(art,height){
 const p=art.place(-266.9,height(-267,-149),-149,-PI/2)
 const tile='#bfa28f',brown='#5b3a2f',dark='#3d2b26'
 art.level('public',1100)
 art.identify('Веранда · Курортный бульвар')
 p.box(0,.02,0,37,1.5,9.1,'#9a6650')
 p.box(0,2.2,-.2,36.6,3.2,8.5,'#4a3a33')
 p.box(0,3.93,.1,38.4,.26,10.9,white)
 p.part('mansard',0,4.62,.1,38.5,1.15,11,tile)
 // Tall windows with a transom between cream posts.
 for(let j=-8;j<=8;j++){
  const x=j*2.15
  if(Math.abs(x-7.5)<2.4)continue
  p.box(x,2.27,4.13,2,2.85,.14,'#586a6c',0,0,2)
  p.box(x,3.05,4.22,2.05,.1,.1,brown)
  p.box(x,2.27,4.22,.08,2.85,.1,brown)
  p.box(x+1.07,2.27,4.24,.16,2.9,.2,brown)
 }
 for(let j=-4;j<=4;j++)for(const d of [-.2,.2]){
  const x=j*4.45+d
  if(Math.abs(x-7.5)<4)continue
  p.box(x,2.15,5.05,.19,3.5,.19,white)
  p.box(x,3.72,5.05,.2,.22,.75,white)
 }
 // Two-tier entrance pavilion with the painted clerestory.
 const q=p.frame(7.5,0,.3)
 q.box(0,3.1,0,10.6,5.6,9.6,brown)
 q.box(0,1.75,4.86,9.7,3.5,.14,dark)
 for(const x of [-3.7,-1.9,1.9,3.7]){
  q.box(x,1.95,4.98,1.6,3,.1,'#586a6c',0,0,2)
  q.box(x,2.8,5.05,1.65,.09,.09,brown)
 }
 for(const x of [-.62,.62]){
  q.box(x,1.6,5,1.14,2.7,.1,'#586a6c',0,0,2)
  q.box(x-.28*Math.sign(x),1.5,5.1,.06,.7,.08,'#d8b877')
 }
 q.box(0,3.7,5.5,12.2,.24,3.2,white)
 q.part('box',0,4.05,5.6,12.2,.14,3.1,tile,0,0,0,.24)
 for(const x of [-5.2,-1.6,1.6,5.2]){
  q.box(x,1.9,6.55,.3,3.5,.3,white)
  q.box(x,.4,6.55,.48,.6,.48,white)
  q.box(x,3.45,6.55,.46,.24,.7,white)
 }
 q.box(0,.1,5.8,11.4,.34,2.2,'#8f6f5c')
 q.box(0,.0,7.1,11.4,.2,.5,'#8f6f5c')
 q.box(0,5.95,0,10.9,.2,9.9,white)
 q.box(0,6.75,0,9.9,1.5,8.9,dark)
 const faces=[[0,4.5,0,9.9],[5,0,-PI/2,8.9],[-5,0,PI/2,8.9],[0,-4.5,PI,9.9]]
 for(const [u,w,a,l] of faces){
  const f=q.frame(u,6.76,w,a),n=Math.round(l/1.45)
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*l/n
   f.box(x,0,.03,1.06,1.16,.1,'#2c6fa6',0,0,2)
   f.box(x,0,.1,.7,.7,.06,'#efbd3a',0,PI/4,2)
   f.box(x,0,.15,.32,.32,.05,i%2?'#c33a2d':'#2f8a63',0,PI/4)
   f.box(x+l/n/2,0,.1,.18,1.5,.24,white)
  }
 }
 q.box(0,7.55,0,13.2,.24,12,white)
 q.part('mansard',0,8.1,0,13.3,.95,12.1,tile)
 q.part('pyr',0,8.95,0,8.6,1.15,7.6,tile)
 q.sign(0,5.05,4.93,6.4,1.05,'Веранда','#ef4a3d',brown,true)
 for(const x of [-14.5,-10,-5.5,-1,14.5]){
  const b=p.frame(x,0,6.4)
  b.box(0,.28,0,2.85,.57,.68,'#8c6a55')
  for(let j=-2;j<=2;j++)b.part('hedge',j*.53,.7,0,.66,.72,.64,j%2?'#c8d3a2':'#557037')
 }
 for(const x of [5.2,9.8]){
  p.part('cup',x,.62,7.6,.8,.9,.8,'#4b4b4d')
  for(let k=0;k<3;k++)p.part('orb',x,1.4+k*.52,7.6,.86-k*.2,.6,.86-k*.2,'#3f6a35')
 }
}

function square(art,height){
 art.identify('Сквер у Октябрьских ванн')
 art.level('land',880)
 for(const [x,z] of [[-311,-99],[-318,-98],[-281,-100],[-276,-98]]){
  const p=art.place(x,height(x,z),z)
  p.cyl(0,.28,0,1.57,.61,'#a99a88')
  p.part('hedge',0,1.1,0,1.62,1.38,1.67,'#466530')
 }
 for(const x of [-311,-282]){
  const p=art.place(x,height(x,-94),-94)
  p.box(0,.47,0,3.16,.14,.61,'#986441')
  for(const s of [-1,1])p.box(s*1.25,.22,0,.14,.45,.52,iron)
  for(let i=0;i<3;i++)p.box(0,.72+i*.16,-.28,3.13,.12,.1,'#a77550')
  p.seat(0,.54,0)
 }
 art.level('trees',1350)
 const fir=art.place(-286.9,height(-287,-99),-99)
 fir.cyl(0,3.44,0,.69,7,'#634e3e')
 for(let i=0;i<9;i++){
  const r=2.8-.27*i
  fir.part('spire',0,3.55+i*1.48,0,2*r,4.34,2*r,i%2?'#2e5147':'#38594f')
 }
}

export function octBaths(art,height){
 const p=art.place(-297,height(-297,-113),-110)
 art.level('public',3100)
 art.identify('Октябрьские ванны')
 // Разомкнутый внутренний двор по контуру 1586.
 for(const [x,z,w,d] of [[-19,-11,13,42],[18,-23,12,62],[0,-9.5,25,13],[-9,-25,9,17],[1,-48,20,12]]){
  p.box(x,3.35,z,w,12.7,d,wall)
  p.box(x,9.78,z,w+.43,.31,d+.45,roof)
  p.box(x,9.47,z,w+.36,.19,d+.33,white)
 }
 art.level('public',1350)
 for(const x of [-23.4,-19.1,-14.8])bay(p,x,10.06)
 for(const x of [15.2,19.5])bay(p,x,8.06)
 const east=p.frame(24,0,-23,-PI/2)
 for(let j=-6;j<=6;j++)bay(east,j*4.34,.09)
 const west=p.frame(-25.5,0,-11,PI/2)
 for(let j=-4;j<=4;j++)bay(west,j*4.34,.09)
 east.sign(4,8.75,.2,9.5,1.05,'ОКТЯБРЬСКИЕ ВАННЫ',white,wall,true)
 // Stone base course and clipped balls along both wings.
 for(const x of [-23.4,-19.1,-14.8,15.2,19.5]){
  const q=p.frame(x,0,x<0?11.3:9.4)
  q.part('orb',0,.62,0,1.3,1.25,1.3,'#476b38')
 }
 portal(p)
 rotunda(p)
 clock(p.frame(-2.6,0,-.4))
 veranda(art,height)
 square(art,height)
 art.identify(null)
}
