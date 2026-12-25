import numpy as np, subprocess as sp, glob, os, sys
R=48000; B='/home/claude/snd/'; H=B+'fc/addons/fc_weapons/assets/sounds/handling/'; K=glob.glob(B+'kenney/**/laser_small_000.ogg',recursive=True)[0].rsplit('/',1)[0]+'/'; E=B+'red/weapons/'; G=B+'sidekick/gun/'
def load(p,rate=1.0,af='anull'):
    d=sp.run(['ffmpeg','-v','error','-i',p,'-af',f'{af},aresample={R},asetrate={int(R*rate)},aresample={R}','-ac','2','-f','f32le','-'],capture_output=True); assert not d.stderr,d.stderr
    return np.frombuffer(d.stdout,np.float32).reshape(-1,2).copy()
def onset(x,pre=.003):
    a=np.abs(x).max(1); i=np.argmax(a>a.max()*.12); return x[max(0,int(i-pre*R)):]
def fade(x,t,f):  # keep t seconds, the last f fading out
    x=x[:int(t*R)].copy(); n=min(len(x),int(f*R)); x[-n:]*=(np.linspace(1,0,n)**1.6)[:,None]; m=int(.001*R); x[:m]*=np.linspace(0,1,m)[:,None]; return x
def peak(x,p): return x*(p/np.abs(x).max())
def press(x,drive): # soft squeeze: body and tail come up, the crack stays
    return np.tanh(x*drive)/np.tanh(drive)
def add(*l):
    n=max(int(o*R)+len(x) for x,o in l); y=np.zeros((n,2),np.float32)
    for x,o in l: i=int(o*R); y[i:i+len(x)]+=x
    return y
def real(files,t,f,hp=70,drive=2.2,air=None):
    out=[]
    for p in files:
        x=onset(load(G+p,af=f'highpass=f={hp},equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=.8:g=1.5')); out.append(peak(fade(press(peak(x,1),drive),t,f),.9))
    return out
def even(x,fast=.0008,slow=.022,r=.72): # follow the loudness and lift what comes after the crack
    a=np.abs(x).max(1); e=np.zeros_like(a); v=0; kf=np.exp(-1/(fast*R)); ks=np.exp(-1/(slow*R))
    for i,q in enumerate(a): v=q+(v-q)*(kf if q>v else ks); e[i]=v
    return x*((np.maximum(e,.012*e.max())/e.max())**(-r))[:,None]
def body(p,rate,hi,t,g): return peak(fade(even(onset(load(G+p,rate,f'highpass=f=45,lowpass=f={hi}')),r=.45),t,t*.85),g)
from scipy.signal import fftconvolve, butter, sosfilt
def room(x,t,g,lo=180,hi=4200): # a short dense space after the shot, no echo that can be told apart
    rng=np.random.default_rng(4); n=int(t*R); h=rng.standard_normal((n,2))*np.exp(-np.arange(n)/(t*R/5.5))[:,None]; h=sosfilt(butter(2,[lo,hi],'band',fs=R,output='sos'),h,axis=0); w=fftconvolve(x,h,axes=0); return add((x,0),(peak(w,g*np.abs(x).max()).astype(np.float32),.004))
def full(shots,b,t,f,drive=1.6,wet=.34,rt=.3): return [peak(fade(press(peak(add((room(peak(even(s),.8),rt,wet),0),(b,.0)),1),drive),t,f),.9) for s in shots]
def light(shots,ks,rate,g,t,lp=7000):
    out=[]
    for i,s in enumerate(shots):
        k=peak(fade(onset(load(K+ks[i%len(ks)],rate,f'highpass=f=300,lowpass=f={lp}')),t,t*.7),g); out.append(peak(add((s,0),(k,.004)),.9))
    return out
def designer(files,t,f): return [peak(fade(onset(load(E+p,af='highpass=f=45')),t,f),.9) for p in files]
def hand(l,g=.5): return add(*[(peak(onset(load(H+p),.002),g*v),o) for p,o,v in l])
HP=hand([('pistol/cue_mag_release_0.ogg',0,.8),('pistol/cue_mag_out_0.ogg',.12,.8),('pistol/cue_mag_slide_in_0.ogg',.52,.8),('pistol/cue_mag_seat_0.ogg',.62,1),('pistol/cue_rack_back_0.ogg',.88,.9),('pistol/cue_rack_fwd_0.ogg',1.02,1)])
HR=hand([('ar15/cue_mag_out_0.ogg',.05,.9),('ar15/cue_mag_slide_in_0.ogg',.78,.8),('ar15/cue_mag_seat_0.ogg',.92,1),('ar15/cue_charge_back_0.ogg',1.42,.9),('ar15/cue_charge_fwd_0.ogg',1.58,1)])
HB=hand([('bolt/cue_bolt_lift_0.ogg',0,.8),('bolt/cue_bolt_back_0.ogg',.17,1),('ar15/cue_mag_out_1.ogg',.55,.8),('ar15/cue_mag_seat_1.ogg',1.1,1),('bolt/cue_bolt_fwd_0.ogg',1.55,1),('bolt/cue_bolt_down_0.ogg',1.78,.9)])
CY=hand([('bolt/cue_bolt_lift_1.ogg',0,.7),('bolt/cue_bolt_back_1.ogg',.14,.9),('bolt/cue_bolt_fwd_1.ogg',.36,.9),('bolt/cue_bolt_down_1.ogg',.54,.8)],.35)
N='shotgun/nova-near-shot1.flac'
p1=full(real([f'pistol/walther-ppq-near-shot{i}.flac' for i in (1,2,3)],.6,.5,drive=1.5),body(N,.95,460,.17,.8),.45,.4)
p2=full(real(['pistol/1911-45-near-shot1.flac','pistol/1911-45-near-shot2.flac'],.6,.5,drive=1.5),body(N,.8,420,.22,.95),.52,.46,2.0,.4,.38)
r1=full(real(['rifle/ar-15-near-shot1.flac','rifle/ar-15-near-shot2.flac'],.5,.4,hp=80,drive=1.5),body(N,1.1,520,.11,.7),.36,.32,1.6,.3,.22)
r2=full(real([f'automatic/ak-47-near-shot{i}.flac' for i in (1,2,3)],.5,.4,hp=70,drive=1.5),body(N,.92,460,.13,.95),.4,.36,2.0,.38,.27)
def big(name,rate,wet,rt): return full(real([f'rifle/{name}-near-shot{i}.flac' for i in (1,2)],1.2,1.1,hp=50,drive=1.6),body(N,rate,400,.42,1.0),1.5,1.35,2.1,wet,rt)
s1,s2=big('tikka',.72,.42,1.0),big('mosin-nagant',.6,.5,1.35)
sets={'pistol-1':(p1,HP),'pistol-2':(p2,HP),'pistol-3':(designer(['pistol/primary.ogg','pistol/primary2.ogg','pistol/primary3.ogg'],.6,.3),peak(load(E+'pistol/reload.ogg'),.45)),
 'rifle-1':(r1,HR),'rifle-2':(r2,HR),'rifle-3':(designer(['smg/primary.ogg','smg/primary2.ogg','smg/primary3.ogg'],.42,.3),peak(load(E+'smg/reload.ogg'),.45)),
 'sniper-1':(s1,HB),'sniper-2':(s2,HB),'sniper-3':(designer(['rifle/primary.ogg','rifle/primary2.ogg','rifle/primary3.ogg'],1.7,.6),peak(load(E+'rifle/reload.ogg'),.45))}
if __name__=='__main__':
  O='/mnt/project-files/racing-game/music/gun-sounds/choices/'
  for n,(s,rl) in sets.items():
    if n[0]=='p': at=[0,.7,1.05,1.4,2.1]
    elif n[0]=='r': at=[i/8.5 for i in range(9)]+[1.7+i/8.5 for i in range(4)]
    else: at=[0,2.4]
    l=[(s[i%len(s)],.1+t) for i,t in enumerate(at)]; end=.1+at[-1]+(.9 if n[0]!='s' else 2.1)
    if n in('sniper-1','sniper-2'): l+=[(CY,.1+t+.5) for t in at]
    l.append((rl,end)); l.append((s[0],end+len(rl)/R+.35)); y=add(*l,(np.zeros((int(.3*R),2),np.float32),end+len(rl)/R+1.6)); y.astype(np.float32).tofile('/tmp/gs/x.f32')
    a=['-f','f32le','-ar',str(R),'-ac','2','-i','/tmp/gs/x.f32']; j=sp.run(['ffmpeg','-hide_banner',*a,'-af','loudnorm=I=-17:TP=-1:LRA=20:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; I=float(j.split('"input_i" : "')[1].split('"')[0])
    sp.run(['ffmpeg','-y','-v','error',*a,'-af',f'volume={-16-I}dB,alimiter=limit=.89:level=0:attack=1:release=60','-b:a','192k','-metadata','title='+n,O+n+'.mp3'],check=True)
    x=s[0].mean(1); f=np.abs(np.fft.rfft(x)); fr=np.fft.rfftfreq(len(x),1/R); c=(f*fr).sum()/f.sum(); a=np.abs(x); t9=np.argmax(np.cumsum(x**2)>.9*(x**2).sum())/R; print(n,'loud',I,'centroid',int(c),'90% energy s',round(t9,3),'low<150 share',round((f[fr<150]**2).sum()/(f**2).sum(),2),'len',round(len(y)/R,1))
