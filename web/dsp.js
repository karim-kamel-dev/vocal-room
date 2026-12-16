export const RATE = 48000;
export const TAIL = 2.4;
export const defaults = Object.freeze({low:0, body:0, air:0, comp:25, room:12, delay:0, time:280, tone:0, target:-16, ceiling:-1});
export const db = n => 10 ** (n / 20);
const impulseByRate = new Map();
function impulse(c) {
  if (impulseByRate.has(c.sampleRate)) return impulseByRate.get(c.sampleRate);
  const n = Math.round(c.sampleRate * 1.55), b = c.createBuffer(2,n,c.sampleRate);
  let seed = 331997;
  for(let k=0;k<2;k++) {
    const a = b.getChannelData(k);
    let filtered=0;
    for(let i=Math.round(c.sampleRate*.022);i<n;i++) {
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      filtered=.46*filtered+.54*(seed/2147483648-1);
      a[i]=filtered * (1-i/n)**3.8 * Math.min(1,(i/c.sampleRate-.022)*120);
    }
    for(const [ms,level] of [[27,.34],[36,.23],[51,.18],[73,.12]]) a[Math.round((ms+k*6)*c.sampleRate/1000)]+=level;
  }
  impulseByRate.set(c.sampleRate,b); return b;
}
function eq(c,type,f,q=0.707) {
  const n=c.createBiquadFilter(); n.type=type; n.frequency.value=f; n.Q.value=q; return n;
}
function gain(c,value) { const n=c.createGain(); n.gain.value=value; return n; }
export function makeGraph(c,input,output,p,{masterEQ=false}={}) {
  const hp=eq(c,'highpass',68), low=eq(c,'lowshelf',150), body=eq(c,'peaking',410,1), air=eq(c,'highshelf',4200);
  const comp=c.createDynamicsCompressor(), sum=gain(c,1), wetCtl=gain(c,0), delayed=gain(c,0);
  const delay=c.createDelay(.75), feedback=gain(c,.22), roll=eq(c,'lowpass',3200), thin=eq(c,'highpass',160);
  const verb=c.createConvolver(), preRoom=eq(c,'highpass',160), blend=gain(c,1);
  verb.buffer=impulse(c); delay.delayTime.value=p.time/1000;
  comp.threshold.value=-23; comp.ratio.value=3.5; comp.knee.value=16; comp.attack.value=.008; comp.release.value=.16;
  input.connect(hp).connect(low).connect(body).connect(air);
  air.connect(comp).connect(sum);
  sum.connect(blend);
  sum.connect(thin).connect(delay).connect(roll).connect(delayed).connect(blend);
  roll.connect(feedback).connect(delay);
  sum.connect(preRoom).connect(verb).connect(wetCtl).connect(blend);
  const toneLow=eq(c,'lowshelf',170), toneHigh=eq(c,'highshelf',4200);
  if(masterEQ) blend.connect(toneLow).connect(toneHigh).connect(output); else blend.connect(output);
  function set(next,live=true) {
    const v=(param,val)=>live?(param.cancelScheduledValues(c.currentTime),param.setTargetAtTime(val,c.currentTime,.018)):param.value=val;
    v(low.gain,next.low); v(body.gain,next.body); v(air.gain,next.air);
    const amount=next.comp/100;
    v(comp.threshold,-12-18*amount); v(comp.ratio,1+5*amount); v(sum.gain,db(3*amount));
    v(wetCtl.gain,next.room/100*.78); v(delayed.gain,next.delay/100*.68); v(delay.delayTime,next.time/1000);
    v(toneLow.gain,-.34*next.tone); v(toneHigh.gain,next.tone);
  }
  set(p,false); return {set,dispose(){for(const node of [hp,low,body,air,comp,sum,wetCtl,delayed,delay,feedback,roll,thin,verb,preRoom,blend,toneLow,toneHigh])node.disconnect();}};
}
export async function offlineEQ(take,p) {
  const n = Math.ceil((take.duration+TAIL)*RATE);
  const c = new OfflineAudioContext(2,n,RATE), node=c.createBufferSource(); node.buffer=take;
  makeGraph(c,node,c.destination,p,{masterEQ:true}); node.start();
  return await c.startRendering();
}
export function* wavParts(buffer) {
  const n=buffer.length, ch=buffer.numberOfChannels, size=n*ch*2;
  const h=new Uint8Array(44), v=new DataView(h.buffer);
  const id=(n,s)=>{ for(let i=0;i<s.length;i++)h[n+i]=s.charCodeAt(i); };
  id(0,'RIFF');v.setUint32(4,size+36,true);id(8,'WAVE');id(12,'fmt ');v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,buffer.sampleRate,true);
  v.setUint32(28,buffer.sampleRate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);id(36,'data');v.setUint32(40,size,true);
  yield h;
  const pcm=Array.from({length:ch},(_,i)=>buffer.getChannelData(i));
  for(let at=0;at<n;at+=16384) {
    const end=Math.min(n,at+16384), out=new Uint8Array((end-at)*ch*2), dv=new DataView(out.buffer);let pos=0;
    for(let i=at;i<end;i++) for(let c=0;c<ch;c++) {
      const s=Math.max(-1,Math.min(1,pcm[c][i])); dv.setInt16(pos,Math.round(s<0?s*32768:s*32767),true); pos+=2;
    }
    yield out;
  }
}
