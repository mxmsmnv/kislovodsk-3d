#!/usr/bin/env python3
"""Этажность из реестра: python3 tools/build-registry-floors.py list.json cards.json

list.json  [[улица, номер, ссылка], …] всех домов реестра
cards.json {ссылка: {"Наибольшее количество этажей": "5", …}}
"""
import json,re,sys
from pathlib import Path
DOCS=Path(__file__).resolve().parent.parent/'docs'
KINDS={'улица':'ul','ул':'ul','проспект':'pr','пр-кт':'pr','пр':'pr','переулок':'per','пер':'per','проезд':'pz','площадь':'pl','пл':'pl','бульвар':'b','б-р':'b','тупик':'t','туп':'t','шоссе':'sh','ш':'sh','набережная':'nab','наб':'nab','аллея':'al','ал':'al'}
def street(text):
    kind='ul';words=[]
    for word in re.sub(r'[.«»"]',' ',text.lower().replace('ё','е')).split():
        if word in KINDS:kind=KINDS[word]
        else:words.append(re.sub(r'^(\d+)-?(й|я|ая|ый|ой)$',r'\1',word))
    return kind+':'+' '.join(sorted(words))
def number(text):
    text=text.lower().replace('ё','е').replace('корпус','к').replace('корп.','к')
    return re.sub(r'[\s\-"«».,]','',text)
def split(address):
    m=re.match(r'^(.*?)[\s,]+(\d+[^\s]*(?:\s*(?:к|корп\.?|корпус)\s*\S+|\s[А-Яа-я])?)$',address.strip())
    return (street(m[1]),number(m[2])) if m and m[1].strip() else None
# Адрес стоит у постройки во дворе, сам дом нанесён в new-buildings.js.
MISPLACED={3883}
# Здесь уже есть фасад по фотографиям с другой этажностью, высота должна совпадать с ним.
FACADES={179,255,1591,2626,2727,3262,3269,3523,4075,5320,7983,15665,17584}
def area(o):
    return abs(sum(o[i]*o[i+3]-o[i+2]*o[i+1] for i in range(0,len(o)-2,2)))/2
rows,cards=(json.loads(Path(p).read_text()) for p in sys.argv[1:3])
known={}
for name,house,url in rows:
    value=cards.get(url,{}).get('Наибольшее количество этажей','')
    if value.isdigit() and 0<int(value)<20:known.setdefault((street(name),number(house)),set()).add(int(value))
city=json.loads((DOCS/'city.json').read_text())['b']
names=json.loads((DOCS/'house-addresses.json').read_text())['base']
groups={}
for id,name in enumerate(names):
    key=split(name)
    if key in known:groups.setdefault(key,[]).append(id)
out=[]
for key,ids in groups.items():
    if len(known[key])>1:continue
    floors=next(iter(known[key]));largest=max(area(city[i][5]) for i in ids)
    for i in ids:
        size=area(city[i][5])
        # Пристройка с тем же адресом не получает высоту жилого корпуса.
        if city[i][3]!='?' or size<largest*.5 or floors>3 and size<150:continue
        # Высотный дом на участке частной застройки — обычно ошибка адреса.
        if city[i][0]=='private' and floors>6 or i in MISPLACED|FACADES:continue
        out.append([i,floors])
out.sort()
(DOCS/'registry-floors.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
print(len(out),'домов, этажность меняется у',sum(city[i][2]!=f for i,f in out))
