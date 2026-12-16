import lufs from '@audio/loudness-lufs';
import truePeak from '@audio/loudness-truepeak';
import {limiterLine,latency} from '@audio/dynamics-limiter';

self.onmessage=({data:{channels,fs,target,ceiling}})=>{
  try {
    const start=performance.now(), before=lufs(channels,{fs});
    const gain=before===null?0:Math.min(18,Math.max(-48,target-before));
    const mul=10**(gain/20);
    // Reserve 0.1 dB for quantization and meter interpolation differences.
    const opts={sampleRate:fs,truePeak:true,lookahead:5,release:70,ceiling:ceiling-.1};
    const result=channels.map(a=>new Float32Array(a.length));
    const limit=channels.map(()=>limiterLine(opts,Float64Array.of(10**(opts.ceiling/20),Math.exp(-1/(.070*fs)))));
    const pad=latency(opts), batch=8192, n=channels[0].length, nc=channels.length;
    const block=channels.map(()=>new Float32Array(batch)), out=channels.map(()=>new Float32Array(batch)), levels=channels.map(()=>new Float64Array(batch));
    let outAt=0;
    for(let at=0;at<n+pad;at+=batch) {
      const cnt=Math.min(batch,n+pad-at), live=Math.min(cnt,Math.max(0,n-at));
      const x=block.map(b=>b.subarray(0,cnt));
      for(let j=0;j<nc;j++) {
        for(let i=0;i<live;i++) x[j][i]=channels[j][at+i]*mul;
        x[j].fill(0,live); limit[j].level(x[j],levels[j]);
      }
      const first=levels[0];
      for(let j=1;j<nc;j++) for(let i=0;i<cnt;i++) first[i]=Math.max(levels[j][i],first[i]);
      let wrote=cnt;
      for(let j=0;j<nc;j++) {
        const skip=limit[j].apply(x[j],first,out[j]);
        const span=out[j].subarray(skip,cnt); result[j].set(span,outAt); wrote=span.length;
      }
      outAt+=wrote;
    }
    let peak=truePeak(result,{fs});
    if(peak>ceiling-.07) {
      const trim=10**((ceiling-.1-peak)/20);
      for(const ch of result) for(let i=0;i<ch.length;i++) ch[i]*=trim;
      peak=truePeak(result,{fs});
    }
    const measured=lufs(result,{fs}), ms=performance.now()-start;
    self.postMessage({channels:result,fs,before,measured,peak,ms},result.map(x=>x.buffer));
  } catch(e) {self.postMessage({error:String(e)});}
};
