import sys,wave,numpy as np
seconds=float(sys.argv[1]); path=sys.argv[2]; fs=48000; rng=np.random.default_rng(71)
with wave.open(path,'wb') as w:
 w.setnchannels(1);w.setsampwidth(2);w.setframerate(fs)
 for offset in range(__import__('math').ceil(seconds)):
  t=offset+np.arange(min(fs,int((seconds-offset)*fs)))/fs
  envelope=(.15+.85*np.sin(np.pi*(t*1.57%1))**1.3)*(np.sin(np.pi*(t*.37%1))**1.5)
  pitch=[176,196,209,220,260,244,223,201][offset%8]
  phase=2*np.pi*(pitch*t-.15*np.cos(2*np.pi*5.3*t));formant1=510+180*np.sin(t*1.045);formant2=1310+480*np.sin(t*.75+1.25)
  audio=0*t
  for h in range(1,27):
   f=pitch*h
   gain=(.33+.6*np.exp(-((f-formant1)/190)**2)+.55*np.exp(-((f-formant2)/350)**2))/h**.70
   audio+=gain*np.sin(h*phase+(h*.52)%3)
  spikes=(t*2.123%1)<.018; audio=(audio*.38+spikes*rng.normal(0,.095,t.size))*envelope*(.45+.55*(np.sin(t*.8)**2));
  w.writeframes((audio.clip(-1,1)*32767).astype('<i2').tobytes())
