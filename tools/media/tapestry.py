# Tapestry (Jan 1, 2027): every tray players rolled, woven. One row per turn (the 16 tray slots are the warp threads),
# path dice bright, the rest dark, blanks as holes, a coloured line after each run (gold won, red lost, blue demo done,
# brown unfinished). usage: python3 tools/media/tapestry.py -> docs/release/media/tapestry_full.png, tapestry_cut.png
# (strips only, transparent, for the gallery wall in docs/release/posts/tapestry/wall.html), tapestry_detail.jpg
import json, os, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); OUT=os.path.join(ROOT,'docs','release','media'); os.makedirs(OUT,exist_ok=True)
random.seed(3)
COL={'A':(210,48,56),'V':(255,233,168),'O':(65,122,81),'L':(154,163,171),'G':(212,175,82),'X':(138,95,176)}
BG=(22,15,9)
OUTC={'victory':(255,200,58),'defeat':(200,40,40),'demo':(120,170,220),'in_progress':(140,120,100),'abandoned':(90,80,70)}
items=[]
for r in json.load(open(os.path.join(ROOT,'docs/release/posts/tapestry/runs.json'))):
  for tray,path in r['turns']: items.append(('turn',tray.split(' '),path))
  items.append(('sep',OUTC.get(r['outcome'],(140,120,100))))
CW,CH,SEPH=12,8,5
def h(it): return CH if it[0]=='turn' else SEPH
total=sum(h(i) for i in items); NP=12; per=total/NP
panels=[[]];acc=0
for it in items:
  if acc+h(it)>per*len(panels) and len(panels)<NP: panels.append([])
  panels[-1].append(it); acc+=h(it)
PW=16*CW; GAP=64; M=140; ROD=60
PH=max(sum(h(i) for i in p) for p in panels)
W=M*2+NP*PW+(NP-1)*GAP; H=M+ROD+PH+260+M
im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im)
def mix(c,k,t=BG): return tuple(int(c[j]*(1-k)+t[j]*k) for j in range(3))
def stitch(x,y,w,hh,c,vert):
  # over-under weave: an 'over' cell shows its thread running one way, the 'under' cell the other way, a little darker
  c=c if vert else mix(c,0.16,(0,0,0))
  d.rectangle([x,y,x+w-1,y+hh-1],fill=c)
  lo=mix(c,0.38,(0,0,0)); hi=tuple(min(255,int(v*1.12+14)) for v in c)
  if vert:
    for xx in range(x+1,x+w-1,3): d.line([xx,y,xx,y+hh-1],fill=lo)
    d.line([x+w//2,y,x+w//2,y+hh-1],fill=hi)
  else:
    for yy in range(y+1,y+hh-1,3): d.line([x,yy,x+w-1,yy],fill=lo)
    d.line([x,y+hh//2,x+w-1,y+hh//2],fill=hi)
glow=Image.new('RGB',(W,H),(0,0,0)); gd=ImageDraw.Draw(glow)
for pi,p in enumerate(panels):
  x0=M+pi*(PW+GAP); y=M+ROD
  # hanging rod
  d.rounded_rectangle([x0-22,M+14,x0+PW+22,M+36],radius=11,fill=(92,62,30),outline=(12,7,5),width=4)
  for k in range(16): d.line([x0+k*CW+CW//2,M+36,x0+k*CW+CW//2,M+ROD],fill=(70,50,30),width=2)
  row=0
  for it in p:
    if it[0]=='sep':
      d.rectangle([x0,y+1,x0+PW,y+SEPH-2],fill=mix(it[1],0.25)); y+=SEPH; continue
    tray,path=it[1],it[2]; ps=set(path)
    for k,tok in enumerate(tray):
      x=x0+k*CW; vert=(row+k)%2==0
      if tok=='M': stitch(x,y,CW,CH,(34,28,26),vert); continue
      c,f=tok.split(':')
      base=COL.get(c,(120,110,100))
      if f.startswith('_'): d.rectangle([x+4,y+3,x+CW-4,y+CH-3],fill=(40,30,20)); continue
      if k in ps:
        stitch(x,y,CW,CH,base,vert); gd.rectangle([x,y,x+CW,y+CH],fill=base)
      else: stitch(x,y,CW,CH,mix(base,0.72),vert)
    if path: # the path's first die gets a knot
      s=path[0]; cx=x0+s*CW+CW//2; cy=y+CH//2; d.ellipse([cx-2,cy-2,cx+2,cy+2],fill=(255,248,220))
    y+=CH; row+=1
  # fringe
  for k in range(16):
    fx=x0+k*CW+CW//2; L=60+random.randint(0,70); sway=random.uniform(-6,6)
    d.line([fx,y,fx+sway,y+L],fill=(120,88,48),width=3); 
  d.rectangle([x0,y,x0+PW,y+8],fill=(92,62,30))
raw=im.copy()
glow=glow.filter(ImageFilter.GaussianBlur(9))
from PIL import ImageChops
im=ImageChops.add(im,Image.eval(glow,lambda v:int(v*0.22)))
im.save(os.path.join(OUT,'tapestry_full.png'))
mask=ImageChops.difference(raw,Image.new('RGB',raw.size,BG)).convert('L').point(lambda v:255 if v>4 else 0)
cut=raw.copy(); cut.putalpha(mask); cut.crop(mask.getbbox()).save(os.path.join(OUT,'tapestry_cut.png'))
x=M+4*(PW+GAP)-40; y=700; im.crop((x,y,x+540,y+675)).resize((1080,1350),Image.NEAREST).save(os.path.join(OUT,'tapestry_detail.jpg'),quality=92)
print(im.size,len(panels),[sum(1 for i in p if i[0]=='turn') for p in panels])
