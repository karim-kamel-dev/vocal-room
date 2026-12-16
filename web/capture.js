class DryCapture extends AudioWorkletProcessor {
  constructor() {
    super();this.b=new Float32Array(2048);this.i=0;this.stopped=false;
    this.port.onmessage=e=>{if(e.data==='stop') {this.stopped=true;this.flush();this.port.postMessage(null);}};
  }
  flush() {
    if (!this.i) return;
    const result=this.i===this.b.length?this.b:this.b.slice(0,this.i);
    this.port.postMessage(result,[result.buffer]);this.b=new Float32Array(2048);this.i=0;
  }
  process(inputs) {
    if(this.stopped)return false;
    const src=inputs[0]?.[0];
    if(src) for(let i=0;i<src.length;i++){this.b[this.i++]=src[i];if(this.i===this.b.length)this.flush();}
    return true;
  }
}
registerProcessor('dry-capture',DryCapture);
