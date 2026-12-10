class ApexProbe extends AudioWorkletProcessor {
  constructor(){
    super();this.frames=0;this.silent=0;this.blocks=0;
  }
  process(inputs,outputs){
    const size=outputs[0][0].length;
    this.frames+=size;
    let active=false;
    for(const channel of inputs[0])for(const sample of channel)if(Math.abs(sample)>1e-9){active=true;break;}
    if(!active)this.silent++;
    if(++this.blocks%Math.max(1,Math.round(sampleRate/size/4))===0)
      this.port.postMessage({frames:this.frames,silent:this.silent,blocks:this.blocks});
    return true;
  }
}
registerProcessor('apex-benchmark-probe',ApexProbe);
