import * as T from './three.module.min.js'
import {sculpt} from './sculpt.js?v=2721'

const {sin,cos,abs,min,max,exp,PI}=Math
const {smoothstep:smooth,lerp:mix}=T.MathUtils
const wrap=t=>t-Math.floor(t)
export const animals={
 horse:{eye:2.33,follow:5.25,step:6,scale:2},
 dog:{eye:.62,follow:2.05,step:10,scale:1},
 cat:{eye:.29,follow:1.28,step:8,scale:.48},
 squirrel:{eye:.19,follow:.92,step:6,scale:.29}
}

// Local coordinates face -Z. Legs rotate at the shoulder and hock.
// Paint the tabby pattern on the actual flanks so it follows their curvature.
function tabby(k,fur,dark){
 const base=new T.Color(fur),stripe=new T.Color(dark),tone=new T.Color()
 return sculpt({add(parent,g,...args){
  const p=g.attributes.position,rgb=[]
  for(let i=0;i<p.count;i++){
   const x=abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
   const wave=cos(58*(z+.29*x+.013*sin(23*z+13*y)))
   const strength=T.MathUtils.smoothstep(y,-.03,.105)*T.MathUtils.smoothstep(.32-abs(z),0,.09)
   tone.copy(base).lerp(stripe,strength*T.MathUtils.smoothstep(wave,.25-.9*y,.84))
   rgb.push(tone.r,tone.g,tone.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  k.add(parent,g,...args)
 }}).loft
}

export function mammal(k,id){
 const {root,joint,oval,rod}=k,{loft,tube}=sculpt(k)
 const dog=id==='dog',squirrel=id==='squirrel',cat=id==='cat'
 const fur=dog?0xb4703c:squirrel?0xc64e12:0x857669
 const dark=dog?0x513524:squirrel?0x923314:0x413935
 const cream=0xffeed1,black=0x171312
 root.scale.setScalar(animals[id].scale)
 const spine=joint(root,0,.395,0),head=joint(spine,0,squirrel?.21:.18,-.34)
 // Cross sections from breast to rump. A tucked waist for the cat,
 // deep chest for the dog and heavy hindquarters for the squirrel.
 const chest=dog?.192:squirrel?.135:.153,waist=dog?.138:.113
 const barrel=cat?tabby(k,fur,dark):loft
 barrel(spine,fur,[
  [0,.025,-.389,.04,.06],[0,0,-.295,.141,chest],
  [0,0,-.17,.149,chest],[0,.028,.046,waist,waist+.021],
  [0,.026,.227,squirrel?.176:.153,squirrel?.209:.167],[0,.017,.365,.107,.117],
  [0,.022,.408,.019,.026]
 ],24,cat?18:4)
 loft(spine,cream,[[0,.129,-.387,.063,.051],[0,-.018,-.333,.119,.074],
  [0,-chest+.038,-.23,.102,.048],[0,-waist+.039,.016,.063,.026],
  [0,-.089,.145,.01,.01]],16)
 loft(spine,fur,[[0,.018,-.219,.146,.152],[0,.095,-.288,.132,.126],
  [0,squirrel?.207:.178,-.337,.115,.107]])
 loft(head,fur,[[0,.01,.144,.025,.033],[0,.012,.064,.128,.128],
  [0,.005,-.039,cat?.158:.145,.141],[0,-.011,-.113,.112,.099],
  [0,-.031,dog?-.235:-.166,dog?.066:.044,.044]])
 const ears=[],eyes=[]
 const nose=dog?.238:.159
 for(const s of [-1,1]){
  oval(head,cream,s*.04,-.048,-nose*.76,.062,.054,dog?.1:.058)
  const eye=joint(head,s*.087,.019,-.124)
  eyes.push(eye)
  oval(eye,dark,0,0,0,.032,.033,.019)
  oval(eye,cat?0xa5be64:0x995426,0,0,-.006,.027,.028,.018)
  oval(eye,black,0,0,-.017,cat?.009:.021,.023,.013)
  oval(eye,0xffffff,-.007,.011,-.027,.006,.006,.005)
  const ear=joint(head,s*(dog?.122:.087),.088,.012)
  ears.push({ear,s})
  if(dog){
   loft(ear,dark,[[0,0,0,.038,.057],[s*.037,-.041,.006,.047,.089],
    [s*.049,-.143,.031,.031,.071],[s*.04,-.21,.045,.008,.018]],16)
   oval(head,cream,.084*s,.07,-.105,.038,.017,.024)
  }else{
   const h=squirrel?.175:.135
   loft(ear,fur,[[0,0,0,.071,.052],[s*.024,h*.53,.009,.044,.035],
    [s*.052,h,.022,.006,.006]],16)
   loft(ear,0xd58c7a,[[0,.012,-.043,.046,.011],[s*.024,h*.53,-.024,.031,.008],
    [s*.046,h*.88,.003,.002,.002]],12)
   if(squirrel)for(let j=-2;j<=2;j++)rod(ear,dark,[s*.043,h-.028,.016],[s*(.061+j*.012),h+.068-.009*abs(j),.063],.008,.001)
   for(let j=0;j<4;j++)tube(head,cream,[[s*.065,-.045,-.17],[s*.145,-.038-j*.01,-.192],[s*.235,-.018-j*.029,-.16]],.0017,7,5)
  }
  tube(head,dark,[[0,-.062,-nose-.009],[s*.038,-.081,-nose+.002],[s*.084,-.069,-nose+.037]],.004,9)
  if(cat){
   for(let i=0;i<3;i++)tube(head,dark,[[s*(.012+i*.031),.13,.023],[s*(.018+i*.029),.123,-.066],[s*(.022+i*.032),.079,-.114+i*.007]],.008,8)
  }
 }
 oval(head,dog?black:0x774038,0,-.023,-nose,.033,.024,.025)
 if(dog){
  rod(spine,0x33797d,[0,.101,-.29],[0,.142,-.316],.154)
  oval(spine,0xd7b965,0,.054,-.436,.031,.042,.012)
  oval(head,0xd77b73,0,-.106,-.188,.041,.044,.024)
 }
 const legs=[]
 for(const s of [-1,1])for(const end of [-1,1]){
  const hip=joint(spine,s*(squirrel&&end<0?.079:.103),0,end*.237)
  const knee=joint(hip,0,-.214,0),paw=joint(knee,0,-.214,0)
  paw.name=end<0?'forepaw':'hindpaw'
  const width=end>0?(squirrel?.109:.089):squirrel?.054:.068
  loft(hip,fur,[[0,.071,0,width*.63,width*.72],[0,-.039,0,width,width*1.22],
   [0,-.15,0,.052,.064],[0,-.225,0,.037,.041]],14,3)
  loft(knee,fur,[[0,.024,0,.033,.038],[0,-.013,0,.043,.045],
   [0,-.134,end*.025,.03,.032],[0,-.214,0,.027,.029]],12,3)
  oval(paw,cream,0,0,-.026,.043,.037,.075)
  for(let j=-1;j<=1;j++)oval(paw,cream,j*.025,-.011,-.082,.018,.025,.033-.007*abs(j))
  if(squirrel)paw.scale.set(.76,1,end>0?1.16:.76)
  legs.push({hip,knee,paw,end,s})
 }
 const tail=joint(spine,0,.05,.32)
 let plume
 if(squirrel){
  // Loft two poses with matching rings. The GPU interpolates both the
  // surface and the normals of every lock, keeping one draw for the tail.
  const straight=new T.Group()
  loft(straight,fur,[[0,0,0,.05,.06],[0,.074,.21,.083,.084],[0,.094,.439,.121,.12],
   [0,.079,.673,.137,.131],[0,.013,.922,.11,.104],[0,-.065,1.153,.014,.018]])
  pose.afterBake=()=>{
   plume=tail.children[0]
   const target=straight.children[0].geometry
   for(const key of ['position','normal'])plume.geometry.morphAttributes[key]=[target.attributes[key]]
   plume.updateMorphTargets()
  }
  loft(tail,fur,[[0,0,0,.05,.06],[0,.19,.245,.105,.114],[0,.433,.304,.169,.176],
   [0,.684,.164,.163,.152],[0,.762,-.075,.106,.111],[0,.684,-.225,.014,.018]])
  for(let i=0;i<24;i++){
   const x=sin(i*2.4),z=cos(i*2.4),curl=sin(i*3.7)
   loft(straight,fur,[
    [x*.042,.038,.089,.019,.021],[x*.082,.076-z*.085,.244,.032,.028],
    [x*.117+.016*curl,.094-z*.122,.448+.028*curl,.039,.037],
    [x*.133-.013*curl,.079-z*.13,.689+.041*curl,.036,.029],
    [x*.096,.013-z*.101,.924,.024,.024],[x*.046,-.073-z*.058,1.145+.066*curl,.002,.002]
   ],7,3)
   loft(tail,[0xa23913,0xd95613,0xf28937,0xbf471b][i%4],[
    [x*.042,.074,.104,.019,.021],[x*.102,.245,.265+z*.126,.032,.028],
    [x*.16+.023*curl,.451+.057*curl,.285+z*.173,.039,.037],[x*.145-.02*curl,.691+z*.137,.161+z*.064+.048*curl,.036,.029],
    [x*.089,.76+z*.112,-.083,.024,.024],[x*.043,.664+z*.066+.045*curl,-.204-.048*x*x-.038*curl,.002,.002]
   ],7,3)
  }
 }else if(cat){
  const curve=u=>[0,.8*u,.29*sin(3.6*u),.043-.019*u,.043-.019*u]
  for(let i=0;i<10;i++)loft(tail,i%2?dark:fur,[curve(i/10),curve((i+.5)/10),curve((i+1)/10)],14,3)
  oval(tail,dark,...curve(1),.024)
 }else{
  loft(tail,fur,[[0,0,0,.068,.072],[0,.045,.173,.057,.067],
   [0,.166,.371,.044,.058],[0,.312,.476,.026,.031]])
  loft(tail,cream,[[0,.245,.432,.036,.041],[0,.321,.482,.031,.032],[0,.409,.502,.003,.004]])
 }
 let clock=0,run=0,cycle=0,quick=0
 const scale=animals[id].scale
 function pose(dt,turn,phase,slope,travel=0){
  clock+=dt
  const speed=abs(travel)/max(.001,dt)/scale
  run+=(min(1,speed*4)-run)*(1-exp(-dt*18))
  quick+=(smooth(speed,1.1,2.25)-quick)*(1-exp(-dt*9))
  // Measure distance in body units. At a walk each hind paw leads its
  // forepaw by a quarter cycle. At a trot diagonal pairs touch together.
  const length=squirrel?mix(1.23,2.16,quick):mix(.66,cat?1.48:1.26,quick)
  cycle=wrap(cycle+travel/(scale*length))
  const stride=cycle*2*PI
  const leap=squirrel?sin(PI*min(1,max(0,(cycle-.49)/.51)))**2:0
  const nod=squirrel?-.21*sin(stride+.5):.029*sin(stride*2-.3)
  spine.position.y=.395+run*(squirrel?.113*leap-.04:.014*sin(stride*2-1.1)-.012)
  spine.rotation.x=nod*run
  head.rotation.y=turn*.38+sin(clock*1.9)*.11*(1-run)
  head.rotation.x=-slope*.6+.055*sin(clock*3)*(1-run)-spine.rotation.x*.83
  head.position.y=(squirrel?.21:.18)-run*(cat?.076:dog?.025:.013)+.006*sin(clock*3)
  for(const eye of eyes)eye.scale.y=1-.94*max(0,cos(clock*1.75+2))**170
  for(const {ear,s} of ears){
   ear.rotation.x=dog?-.16*run*cos(stride*2-.7):.28*max(0,sin(clock*3+s))**12
   ear.rotation.z=s*(dog?.23*run*abs(sin(stride)):-.1)+turn*.14
  }
  tail.rotation.y=(squirrel?-.15:0)+sin(clock*(dog?8:3))*(dog?.57:.28)-turn*.29
  if(plume)plume.morphTargetInfluences[0]=run*(.69+.31*leap)
  tail.rotation.x=squirrel?.18+run*(-.14+.091*sin(stride-1.1))-spine.rotation.x:cat?.15*sin(clock*3)+run*.97:.14*sin(clock*3+stride)
  const pitch=spine.rotation.x
  for(const {hip,knee,paw,end,s} of legs){
   const front=end<0
   const offset=squirrel?(front?0:.29)+s*.014:(s>0?.5:0)+(front?mix(.25,.5,quick):0)
   const p=wrap(cycle-offset)
   const stance=min(squirrel?.28:.61,(squirrel?.36:.39)/length)
   const swing=max(0,(p-stance)/(1-stance))
   const lift=sin(PI*swing)**2
   // During support the paw travels backwards exactly as fast as the body.
   const step=length*(min(p,stance)-stance*.5-stance*smooth(swing,0,1))
   const extension=leap*smooth(swing,0,.15)*(1-smooth(swing,.91,1))
   const z=mix(step,end*.307,extension)*run+end*.237*(1-cos(pitch))
   const rise=run*(lift*(squirrel?.136:front?.099:.08)+extension*.156)
   const y=spine.position.y-end*.237*sin(pitch)-.037-rise
   // Let the shoulder blade slide a little when the leg reaches forward.
   const reach=Math.hypot(y,z)
   const slide=max(0,reach-.428)/max(.001,reach)
   hip.position.y=(-y*cos(pitch)+z*sin(pitch))*slide
   hip.position.z=end*.237+(z*cos(pitch)+y*sin(pitch))*slide
   const bend=end*Math.acos(min(1,reach/.428))
   hip.rotation.x=-Math.atan2(z,y)+bend-pitch
   knee.rotation.x=-2*bend
   paw.rotation.x=-pitch-hip.rotation.x-knee.rotation.x-.37*lift*run
  }
 }
 pose(0,0,0,0,0)
 return pose
}

// Arched vanes with a raised shaft. Both sides are coloured so the white
// bars stay visible on the upstroke. Bake all vanes into the parent joint.
function vane(add,parent,start,end,width,color,barred=false){
 const [x,y,z]=start,dx=end[0]-x,dz=end[2]-z,length=Math.hypot(dx,dz)
 const points=[],colors=[],indices=[],ink=new T.Color(color),spot=new T.Color(0xfff6df)
 for(let i=0;i<=24;i++){
  const u=i/24,w=width*(.46+.54*sin(Math.PI*u))*(1-u**9)
  for(let j=0;j<5;j++){
   const f=(j-2)*.5
   points.push(x+dx*u-dz/length*f*w,y+(end[1]-y)*u+w*(.21-.29*f*f),z+dz*u+dx/length*f*w)
   const pale=barred&&i>=8&&i<22&&i%5<2&&j!==2
   const c=pale?spot:ink,light=j===2?1.55:1
   colors.push(c.r*light,c.g*light,c.b*light)
   const k=i*5+j
   if(i&&j)indices.push(k-6,k-1,k,k,k-5,k-6)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals();add(parent,g,color,0,0,0)
}

export function woodpecker(k){
 const {root,joint,oval,rod,add}=k,{loft,tube}=sculpt(k)
 const black=0x191c24,white=0xfaf2d8,red=0xdd2818
 loft(root,black,[[0,.014,-.082,.02,.021],[0,0,-.04,.043,.047],
  [0,0,.015,.04,.044],[0,0,.092,.014,.013]])
 oval(root,white,0,-.019,-.019,.039,.035,.067)
 oval(root,red,0,-.024,.055,.029,.025,.043)
 const head=joint(root,0,.034,-.078),tail=joint(root,0,0,.062)
 oval(head,black,0,0,0,.034,.035,.043)
 oval(head,red,0,.018,.024,.024,.013,.017)
 oval(head,white,0,.013,-.032,.024,.013,.012)
 loft(head,0x67676a,[[0,-.004,-.029,.013,.013],[0,-.004,-.051,.01,.009],
  [0,-.006,-.093,.002,.001]],12)
 const wings=[]
 for(const s of [-1,1]){
  oval(head,white,s*.027,-.006,-.008,.01,.021,.029)
  oval(head,0x995328,s*.036,.001,-.017,.005,.006,.006)
  oval(head,black,s*.039,.001,-.017,.004,.005,.005)
  oval(head,white,s*.042,.003,-.019,.001,.001,.001)
  tube(head,black,[[s*.034,-.007,-.008],[s*.035,-.013,.006],[s*.026,-.03,.016]],.004)
  rod(head,black,[s*.011,-.008,-.038],[s*.001,-.007,-.092],.001)
  const wing=joint(root,s*.023,.016,-.025),hand=joint(wing,s*.069,0,.009)
  wings.push({wing,hand,s})
  oval(wing,black,.047*s,0,.024,.064,.011,.04)
  oval(wing,white,.037*s,.007,.023,.036,.006,.029)
  for(let i=0;i<10;i++){
   const u=i/9
   vane(add,hand,[s*.009,.003-.0005*i,.004+.034*u],
    [s*(.121-.066*u*u),-.008,.007+.092*u],.011,i%2?black:0x262834,true)
  }
  for(let i=0;i<6;i++){
   const u=i/5
   vane(add,wing,[s*(.024+.042*u),0,.024],[s*(.033+.085*u),-.006,.107+.007*sin(u*3)],.013,black,true)
  }
  for(let i=0;i<5;i++)vane(add,tail,[s*.002*i,0,0],[s*(.004+.007*i),-.009,.102-.002*i*i],.007,i>=3?white:black)
 }
 return (t,age,bank,beat,phase,climb)=>{
  // Four fast strokes, then sweep both wings back against the body.
  // The little arc belongs to the model only, never to the pilot camera.
  const cycle=wrap(t/.86),stroke=cycle*2*PI*6
  const flap=smooth(cycle,0,.09)*(1-smooth(cycle,.58,.71))
  const fold=1-flap,arc=2*PI*(cycle-.29)
  root.position.y=.047*sin(arc)
  root.rotation.x=climb+.13*cos(arc)
  head.rotation.y=.12*sin(t*4)+bank*.3
  head.rotation.x=-.1*cos(arc)
  tail.rotation.y=-bank*.42
  tail.scale.x=.79+abs(bank)*.7+.34*flap
  tail.rotation.x=.09*sin(stroke-.6)*flap-climb*.25-.14*cos(arc)
  for(const {wing,hand,s} of wings){
   wing.rotation.order='YXZ'
   wing.rotation.y=-s*(1.39*fold+.14*flap*(1+cos(stroke)))
   wing.rotation.z=s*(.14+sin(stroke)*(.72+.27*beat))*flap+bank*.09
   wing.rotation.x=-.21*fold+.19*flap*cos(stroke)
   wing.scale.z=1-.68*fold
   hand.rotation.z=s*.48*flap*sin(stroke-1.1)
   hand.rotation.y=-s*(.23*fold+.26*flap*(1+cos(stroke)))
  }
 }
}
