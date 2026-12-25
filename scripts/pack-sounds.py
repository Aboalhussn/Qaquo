# Builds src/battle/sound/guns.mp3 and guns.js from real recordings. Sources: src/battle/sound/CREDITS.md
import sys; sys.path.insert(0,'/home/claude/snd')
from mix import *
import json
S='sidekick/sword/'; hh=lambda p,rate=1,af='highpass=f=120':onset(load(H+p,rate,af),.002)
def sw(p,rate=1.0,hp=150,lp=9000): return load(B+S+p,rate,f'highpass=f={hp},lowpass=f={lp}')
def loudpart(x,before,t): i=int(np.argmax(np.abs(sosfilt(butter(1,30,'low',fs=R,output='sos'),np.abs(x).max(1))))); return x[max(0,int(i-before*R)):][:int(t*R)].copy()
def swing(p,rate,g,t=.35,before=.12,hp=200,lp=8000):
    x=loudpart(sw(p,rate,hp,lp),before,t); n=len(x); a=int(min(.05,t*.3)*R); x[:a]*=(np.linspace(0,1,a)**1.5)[:,None]; m=int(t*.5*R); x[-m:]*=(np.linspace(1,0,m)[-min(m,n):]**1.4)[:,None]; return peak(x,g)
def ring(p,rate,g,t,hp=1500,lp=11000): return peak(fade(onset(sw(p,rate,hp,lp)),t,t*.85),g)
def seq(l,g=.55): return add(*[(peak(hh(p,r),g*v),max(0,at)) for at,p,v,r in l])
A,P_,O,U,GL='ar15/cue_','pistol/cue_','bolt/cue_bolt_','pump/cue_pump_','../grenade_launcher/cue_'
import os
print(sorted(os.listdir(H+'pump')))
nova='shotgun/nova-near-shot1.flac'; moss='shotgun/mossberg-near-shot1.flac'
def gun(files,n,rate,hi,bt,bg,t,wet,rt,dr=2.0,hp=60,pitch=1.0):
    r=[]
    for p in files: x=onset(load(G+p,pitch,f'highpass=f={hp},equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=.8:g=1.5')); r.append(peak(fade(press(peak(x,1),1.5),t*1.2,t),.9))
    return full(r,body(nova,rate,hi,bt,bg),t,t*.88,dr,wet,rt)
def boom(rate,t,lp,g=.92,extra=1.0):
    a=peak(fade(even(onset(load(G+nova,rate,f'highpass=f=35,lowpass=f={lp}')),r=.55),t,t*.9),1.0); b=peak(fade(even(onset(load(G+'rifle/mosin-nagant-mid-shot1.flac',rate*1.25,f'highpass=f=60,lowpass=f={lp*1.6}')),r=.6),t,t*.9),.55*extra); c=peak(fade(onset(load(G+moss,.8)),.12,.1),.7)
    return peak(fade(press(peak(room(add((a,0),(b,.012),(c,0)),.9,.4,90,2200),1),2.6),t,t*.85),g)
PU=lambda at,g=.4:[(peak(hh(U+'back_0.ogg'),g),at),(peak(hh(U+'fwd_0.ogg'),g),at+.2)]
three=[f'pistol/1911-45-near-shot{i}.flac' for i in (1,2)]
SH={}
SH['rifle']=r2
SH['smg']=gun([f'automatic/carl-gustav-m45-near-shot{i}.flac' for i in (1,2,3)],0,1.05,480,.1,.8,.3,.3,.2)
SH['shotgun']=[peak(add((x,0),*PU(.24,.42)),.9) for x in gun(['shotgun/nova-near-shot1.flac','shotgun/nova-near-shot2.flac'],0,.72,380,.32,1.1,.9,.45,.7,2.2)]
SH['launcher']=[peak(add((x,0),(peak(hh(GL+'cyl_close_0.ogg',.9),.28),.38)),.9) for x in gun(['shotgun/charles-daly-12ga-near-shot1.flac','shotgun/charles-daly-12ga-near-shot2.flac'],0,.5,300,.4,1.2,.75,.4,.6,2.2,50,.62)]
air=['chop/axe-swing-1.flac','chop/axe-swing-3.flac']
SH['shock']=[peak(add((x,0),(swing(a,.55,.6,.5,.05,120,3500),.0)),.9) for x,a in zip(gun(['rifle/marlin-336-near-shot1.flac','rifle/marlin-336-near-shot2.flac'],0,.45,260,.42,1.3,.6,.4,.5,2.2,45,.58),air)]
SH['frost']=[peak(add((x,0),(ring(a,1.25,.3,.32),.004)),.9) for x,a in zip(gun(['pistol/ruger-mark-iii-near-shot1.flac','pistol/ruger-mark-iii-near-shot2.flac'],0,.95,420,.14,.75,.4,.42,.35),['shing/dagger-draw-fast-1.flac','shing/dagger-draw-fast-2.flac'])]
SH['ricochet']=[peak(add((x,0),(swing(a,1.15,.34,.3,.03,900,10000),.01)),.9) for x,a in zip(gun(['pistol/bersa-near-shot1.flac','pistol/bersa-near-shot2.flac'],0,.9,440,.15,.8,.45,.42,.35),['flyby/crossbow-bolt-pass-1.flac','flyby/crossbow-bolt-pass-2.flac'])]
SH['blade']=[peak(add((peak(hh(U+'fwd_0.ogg',.9),.5),0),(ring(a,.95,.42,.5,900),.01),(swing(b,.9,.9,.5,.16),.0),*[(swing(b,1.05-i*.03,.42-i*.09,.16,.07),.32+i*.13) for i in range(4)]),.85) for a,b in (('shing/katana-draw-fast-1.flac','chop/katana-swing-1.flac'),('shing/katana-draw-fast-2.flac','chop/katana-swing-3.flac'))]
SH['balloon']=[peak(add((peak(hh(P_+'mag_release_0.ogg',1.3),.6),0),(swing('chop/spear-swing-1.flac',.95,.7,.3),.08)),.8)]
def thud(p,rate,lp,g,t=.12): return peak(fade(onset(load(H+p,rate,f'highpass=f=90,lowpass=f={lp}'),.002),t,t*.8),g)
chip=lambda at,g,r=1.5:(peak(fade(hh(A+'dry_0.ogg',r,'highpass=f=1500'),.04,.035),g),at)
SH['hit:pistol']=[add((thud(A+'mag_seat_0.ogg',.8,2600,.85),0),chip(.045,.2),chip(.08,.12,1.8)),add((thud(A+'mag_seat_1.ogg',.85,2600,.85),0),chip(.05,.18,1.7))]
SH['hit:rifle']=[thud(A+'mag_seat_0.ogg',.65,2200,.85),thud(A+'mag_seat_1.ogg',.7,2200,.85)]
SH['hit:smg']=[thud(A+'mag_seat_1.ogg',.95,2800,.8,.09)]; SH['hit:shotgun']=[thud(A+'mag_seat_0.ogg',1.0,3000,.8,.09)]
SH['hit:sniper']=[peak(add((thud(A+'mag_seat_0.ogg',.5,2400,.9,.25),0),(peak(fade(onset(load(G+moss,.8,'highpass=f=80,lowpass=f=1500')),.2,.18),.5),0),chip(.07,.2),chip(.12,.13,1.8)),.9)]
SH['hit:launcher']=[boom(.42,1.5,1500)]; SH['hit:balloon']=[boom(.55,1.15,2100)]
SH['hit:shock']=[peak(add((boom(.6,.7,900,.8,.4),0),(swing('chop/axe-swing-2.flac',.45,.7,.6,.04,90,2600),.0)),.88)]
SH['hit:frost']=[peak(add((peak(fade(onset(load(G+moss,.9,'highpass=f=90,lowpass=f=1800')),.14,.12),.7),0),*[(ring(f'shing/dagger-draw-fast-{1+i%3}.flac',1.5+i*.12,.42-i*.07,.16,2500,14000),.01+i*.045) for i in range(5)]),.85)]
SH['hit:ricochet']=[peak(add((thud(A+'mag_seat_0.ogg',.9,3000,.7),0),(ring('clash/seax-katana-1.flac',1.2,.45,.22),.002)),.85)]
SH['hit:blade']=[peak(fade(onset(sw(f'clash/sabre-katana-{i}.flac',1.0,250,9000)),.45,.4),.85) for i in (1,2)]
SH['bounce']=[ring(f'clash/seax-norse-sword-{i}.flac',1.35,.8,.2) for i in (1,2)]
SH['catch']=[peak(add((swing('chop/sabre-swing-1.flac',1.1,.5,.16,.1),0),(peak(hh(A+'mag_seat_0.ogg'),.85),.09),(ring('shing/seax-draw-fast-1.flac',1.1,.25,.25),.09)),.85)]
SH['slowed']=[peak(add((ring('hero/dagger-draw-slow-1.flac',.8,.8,.55,1200,9000),0)),.7)]
SH['empty']=[peak(hh(P_+'dry_0.ogg'),.8)]; SH['swap']=[peak(add((peak(fade(load(H+P_+'draw_0.ogg'),.3,.2),.35),0),(peak(hh(P_+'rack_fwd_1.ogg',1.1),.6),.09)),.7)]
SH['reload:pistol']=[seq([(.03,P_+'mag_release_0.ogg',.7,1),(.1,P_+'mag_out_0.ogg',.8,1),(.74,P_+'mag_slide_in_0.ogg',.7,1),(.88,P_+'mag_seat_0.ogg',1,1),(1.03,P_+'rack_fwd_0.ogg',1,1)])]
SH['reload:rifle']=[seq([(.16,A+'mag_out_0.ogg',.9,1),(1.1,A+'mag_slide_in_0.ogg',.8,1),(1.28,A+'mag_seat_0.ogg',1,1),(1.54,A+'charge_back_0.ogg',.9,1),(1.76,A+'charge_fwd_0.ogg',1,1)])]
SH['reload:sniper']=[seq([(.18,A+'mag_out_1.ogg',.9,.9),(1.0,A+'mag_slide_in_1.ogg',.8,.9),(1.22,A+'mag_seat_1.ogg',1,.9),(1.48,O+'lift_0.ogg',.8,1),(1.63,O+'back_0.ogg',1,1),(1.93,O+'fwd_0.ogg',1,1),(2.13,O+'down_0.ogg',.9,1)])]
SH['reload:launcher']=[seq([(.12,GL+'cyl_open_0.ogg',1,1),(.74,GL+'shell_load_0.ogg',1,1),(1.04,GL+'shell_load_1.ogg',1,1),(1.5,'revolver/'+[f for f in sorted(os.listdir(H+'revolver')) if f.endswith('.ogg') and ('cyl' in f or 'click' in f)][0],.6,.9),(1.92,GL+'cyl_close_0.ogg',1,1)])]
sg=sorted(f for f in os.listdir(H+'../shotgun') if f.endswith('.ogg') and f.startswith('cue') and ('shell' in f or 'load' in f)); print(sg)
SH['reload:shotgun']=[seq([(.37+i*.2945,'../shotgun/'+sg[i%len(sg)],.85,1) for i in range(4)]+[(1.45,U+'back_0.ogg',1,1),(1.7,U+'fwd_0.ogg',1,1)])]
def cell(a,b,r): return [(.1,A+'mag_out_1.ogg',.9,r),(.98,A+'mag_slide_in_0.ogg',.7,r),(1.18,A+'mag_seat_1.ogg',1,r)]
SH['reload:shock']=[seq(cell(0,0,.75)+[(1.72,GL+'cyl_close_0.ogg',.8,.85)])]
SH['reload:frost']=[add((seq(cell(0,0,1.0)+[(1.74,O+'down_1.ogg',.8,1.1)]),0),(ring('hero/sabre-draw-slow-1.flac',1.0,.14,.4),1.3))]
SH['reload:ricochet']=[seq([(.04,P_+'mag_release_1.ogg',.7,.95),(.2,A+'mag_out_0.ogg',.8,1.15),(1.0,A+'mag_slide_in_1.ogg',.8,1.15),(1.22,A+'mag_seat_0.ogg',1,1.15),(1.6,P_+'rack_fwd_1.ogg',.9,.95)])]
SH['reload:blade']=[add((seq([(.13,O+'lift_1.ogg',.8,1),(.88,A+'mag_slide_in_0.ogg',.7,.9),(1.08,A+'mag_seat_0.ogg',1,.9),(1.68,O+'down_0.ogg',.9,1)]),0),(ring('hero/katana-draw-slow-1.flac',.95,.24,.45),1.3))]
SH['reload:smg']=[seq([(.09,A+'mag_out_1.ogg',.9,1.15),(.8,A+'mag_slide_in_1.ogg',.7,1.15),(.95,A+'mag_seat_1.ogg',1,1.15),(1.2,A+'charge_back_1.ogg',.8,1.15),(1.4,A+'charge_fwd_1.ogg',.95,1.15)])]
# the pistol and the sniper are the player's own pick (number 3): Red Eclipse, CC BY-SA 4.0, so they lie in a file of their own under that licence
mono=lambda f:onset(load(E+f+'.ogg',af='highpass=f=40'),.002)
def bend(x,t): # a reload as long as the one in the game: the pauses between the clicks grow or shrink, the clicks stay as they are
    d=len(x)/R; a=np.abs(x).max(1); e=np.convolve(a,np.ones(960)/960,'same'); q=e<.03*e.max(); idx=np.nonzero(q)[0]; cut=int((d-t)*R)
    if cut>0: drop=idx[np.linspace(0,len(idx)-1,min(cut,len(idx))).astype(int)]; return np.delete(x,np.unique(drop),0)
    at=np.sort(idx[np.linspace(0,len(idx)-1,-cut).astype(int)]); return np.insert(x,at,0,0)
RED={'pistol':[peak(fade(mono(f'pistol/{n}'),.6,.3),.9) for n in ('primary','primary2','primary3')],
 'sniper':[peak(fade(mono(f'rifle/{n}'),1.5,.6),.9) for n in ('primary','primary2','primary3')],
 'reload:pistol':[load(E+'pistol/reload.ogg')],'reload:sniper':[load(E+'rifle/reload.ogg')]}
def pack(SH,name,TT,D):
    y=[np.zeros(int(.1*R),np.float32)]; y[0][-int(.05*R)]=.9; GAPN=int(.09*R); y.append(np.zeros(GAPN,np.float32)); pos=sum(map(len,y)); T={}
    for n,l in SH.items():
        T[n]=[]
        for x in l:
            m=x.mean(1); m=m*(.9/np.abs(m).max()); keep=np.nonzero(np.abs(m)>.0012)[0][-1]+1; m=m[:keep].astype(np.float32); T[n].append([round(pos/R,4),round(len(m)/R,4)]); y+=[m,np.zeros(GAPN,np.float32)]; pos+=len(m)+GAPN
    z=np.concatenate(y); z.tofile('/tmp/gs/all.f32'); sp.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','/tmp/gs/all.f32','-c:a','libmp3lame','-b:a','96k',D+name],check=True); print(name,round(len(z)/R,1),'s',os.path.getsize(D+name)//1024,'KB',{k:v[0][1] for k,v in T.items() if ':' in k}); TT.append(T)
if __name__=='__main__':
    D='/home/claude/qaquo/src/battle/sound/'; os.makedirs(D,exist_ok=True); TT=[]; [SH.pop(k,0) for k in RED]; pack(SH,'guns.mp3',TT,D); pack(RED,'pistol-sniper.mp3',TT,D)
    open(D+'guns.js','w').write('// Made by scripts/pack-sounds.py: where each recording lies, [start, length] in seconds, several takes for the shots. First guns.mp3, then pistol-sniper.mp3.\n// A lone tick at 0.05 s tells how much silence the mp3 decoder of this browser puts in front.\nexport const TICK = 0.05;\nexport const PACKS = '+json.dumps(TT,separators=(',',':')).replace('],"','],\n  "')+';\n')
