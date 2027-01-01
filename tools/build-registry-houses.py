#!/usr/bin/env python3
"""Отделка по реестру: python3 tools/build-registry-houses.py list.json walls.json

walls.json {ссылка: {"Материал несущих стен": "Кирпич", "Количество подъездов": "3", …}}
"""
import json,math,re,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent;DOCS=ROOT/'docs'
# Разбор адресов общий со сборкой этажности.
text=(ROOT/'tools/build-registry-floors.py').read_text()
exec(text[text.index('KINDS='):text.index('rows,cards=')])
rows,walls=(json.loads(Path(p).read_text()) for p in sys.argv[1:3])
city=json.loads((DOCS/'city.json').read_text())['b'];roads=json.loads((DOCS/'map.json').read_text())['r']
names=json.loads((DOCS/'house-addresses.json').read_text())['base']
floors=dict(json.loads((DOCS/'registry-floors.json').read_text()))
taken={int(i) for i in re.findall(r'\[(\d+),-?\d+,\d+,\d+,"\w+"\]',(DOCS/'district-houses.js').read_text())}
# Уличные фасады этих домов уже нарисованы в модулях улиц (ermEdge, velEdge, telBlock и других).
taken|={255,256,1649,2392,2593,2718,2725,3469,17499}
known={}
for name,house,url in rows:
    if url in walls:known.setdefault((street(name),number(house)),[]).append(walls[url])
def kind(card):
    wall=(card.get('Материал несущих стен') or card.get('Тип наружных стен') or '').lower()
    if 'панел' in wall:return 'panel'
    if 'кирпич' in wall or 'камен' in wall or 'блоч' in wall or 'блок' in wall:return 'brick'
def edge(o):
    n=len(o)//2-1;X=sum(o[:-2:2])/n;Z=sum(o[1:-1:2])/n;best=(1e9,0,0)
    for width,name,line in roads:
        if not name:continue
        for j in range(0,len(line)-2,2):
            u,v,p,q=line[j:j+4];k=(p-u)**2+(q-v)**2
            if not k:continue
            s=max(0,min(1,((X-u)*(p-u)+(Z-v)*(q-v))/k));dx=u+s*(p-u)-X;dz=v+s*(q-v)-Z;d=math.hypot(dx,dz)
            if d<best[0]:best=(d,dx,dz)
    D,dx,dz=best;score=[]
    for e in range(n):
        a,b,u,v=o[2*e:2*e+4];side=((a+u)/2-X)*dx+((b+v)/2-Z)*dz
        score.append((math.hypot(u-a,v-b)+(side/D*2 if 0<D<=60 else 0),e))
    return max(score)[1]
groups={}
for id,row in enumerate(city):
    key=split(names[id] or row[4] or '')
    if key in known:groups.setdefault(key,[]).append(id)
out=[]
for key,ids in groups.items():
    cards=known[key];kinds={kind(c) for c in cards}-{None}
    if len(kinds)!=1:continue
    style=kinds.pop();doors=max([int(c['Количество подъездов']) for c in cards if c.get('Количество подъездов','').isdigit()] or [0])
    largest=max(area(city[i][5]) for i in ids)
    for i in ids:
        levels=floors.get(i) or (city[i][2] if city[i][3]!='?' else 0);o=city[i][5]
        x,z=o[0],o[1]
        if i in taken or levels<4 or not 0<doors<13 or area(o)<max(180,largest*.5) or math.hypot(x,z)>6500:continue
        out.append([i,edge(o),doors,style])
out.sort()
lines=[' '+','.join(json.dumps(r,separators=(',',':'),ensure_ascii=False) for r in out[k:k+6]) for k in range(0,len(out),6)]
(DOCS/'registry-houses.js').write_text('''// Многоквартирные дома, у которых по карточкам ГИС ЖКХ известны материал стен
// и число подъездов. Цвет и рисунок окон условные.
// Индекс city.json, грань со стороны улицы, подъезды, отделка.
export const registryHouses=[
'''+',\n'.join(lines)+'''
]
''')
from collections import Counter
print(len(out),Counter(r[3] for r in out))
