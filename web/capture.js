class DryCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();this.b=new Float32Array(2048);this.i=0;this.stopped=false;
    this.startFrame=options.processorOptions?.startFrame??-1;
    this.port.onmessage=e=>{if(e.data==='stop') {this.stopped=true;this.flush();this.port.postMessage(null);}};
  }
  flush() {
    if (!this.i) return;
    const result=this.i===this.b.length?this.b:this.b.slice(0,this.i);
    this.port.postMessage(result,[result.buffer]);this.b=new Float32Array(2048);this.i=0;
  }
  process(inputs,outputs) {
    if(this.stopped)return false;
    const src=inputs[0]?.[0];
    if(this.startFrame<0&&!src)return true;
    const size=src?.length??outputs[0]?.[0]?.length??128;
    const begin=Math.max(0,this.startFrame-currentFrame);
    for(let i=begin;i<size;i++){this.b[this.i++]=src?.[i]??0;if(this.i===this.b.length)this.flush();}
    return true;
  }
}
registerProcessor('dry-capture',DryCapture);
