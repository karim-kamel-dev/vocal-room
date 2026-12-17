// Destructive-looking edits return a fresh PCM buffer so Undo can restore the previous take exactly.
export function removeFrames(pcm,start,end,keepTime,fadeFrames) {
  const length=pcm.length, a=Math.max(0,Math.min(length,start)), b=Math.max(a,Math.min(length,end));
  if(b===a)return pcm.slice();
  if(keepTime){
    const result=pcm.slice();result.fill(0,a,b);
    fadeOut(result,a,fadeFrames);fadeIn(result,b,fadeFrames);
    return result;
  }
  const result=new Float32Array(length-(b-a));
  result.set(pcm.subarray(0,a));result.set(pcm.subarray(b),a);
  fadeOut(result,a,fadeFrames);fadeIn(result,a,fadeFrames);
  return result;
}
function fadeOut(pcm,end,frames){
  const n=Math.min(frames,end);
  for(let i=0;i<n;i++)pcm[end-n+i]*=(n-1-i)/Math.max(1,n-1);
}
function fadeIn(pcm,start,frames){
  const n=Math.min(frames,pcm.length-start);
  for(let i=0;i<n;i++)pcm[start+i]*=i/Math.max(1,n-1);
}
export function joinFrames(first,parts,newLength,fadeFrames){
  const result=new Float32Array((first?.length||0)+newLength);let at=0;
  if(first){result.set(first);at=first.length;}
  for(const part of parts){result.set(part,at);at+=part.length;}
  if(first?.length){fadeOut(result,first.length,fadeFrames);fadeIn(result,first.length,fadeFrames);}
  return result;
}
