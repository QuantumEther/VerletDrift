/* A controlled signal path for two independent control generators. */
globalThis.ModalRenderer = (() => {
  const reference = ModalLegacy.capture();
  const sampleRate = 48000, step = 1200;
  const choose = (version,x,graph) => version==='reference'
    ? reference.v7(x) : ModalStudy.evaluate(graph,x);
  const normalInputs = {
    ...ModalStudy.defaults,play:'ensemble',rootMode:'quant',pattern:'tanpura',
    expression:true,running:true
  };
  function drive(seconds, settings=normalInputs) {
    const progress = (seconds % 4)/4;
    const throttle = 1-Math.abs(2*progress-1);
    return frame(seconds,{...settings,rpm:930+throttle*5570,throttle});
  }
  function frame(seconds,settings) {
    return {...ModalStudy.defaults,...settings,age:seconds,clock:seconds,patternAge:seconds,dt:.025,sampleRate};
  }
  function render(side, graph, settings=normalInputs, duration=4) {
    const count=Math.round(sampleRate*duration);
    const pcm=new Float32Array(count), phase=new Float64Array(7);
    const gain=new Float64Array(7), frequency=new Float64Array(7).fill(220);
    let envelope, freqAlpha=0;
    const outputScale=.24, gainAlpha=1-Math.exp(-1/(.025*sampleRate));
    for(let i=0;i<count;i++) {
      if(i%step===0){
        envelope=choose(side,drive(i/sampleRate,settings),graph);
        freqAlpha=1-Math.exp(-1/(envelope.glideTau*sampleRate));
      }
      let mix=0;
      for(const [index,voice] of envelope.voices.entries()){
        gain[index]+=(voice.gain-gain[index])*gainAlpha;
        frequency[index]+=(voice.frequency-frequency[index])*freqAlpha;
        phase[index]=(phase[index]+frequency[index]/sampleRate)%1;
        mix+=gain[index]*Math.sin(phase[index]*2*Math.PI);
      }
      pcm[i]=mix*outputScale;
    }
    return pcm;
  }
  function wav(pcm) {
    const bytes=new Uint8Array(44+2*pcm.length), view=new DataView(bytes.buffer);
    function chunk(offset,text){for(let i=0;i<text.length;i++)view.setUint8(offset+i,text.charCodeAt(i));}
    chunk(0,'RIFF');view.setUint32(4,bytes.length-8,true);chunk(8,'WAVE');
    chunk(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
    view.setUint32(24,sampleRate,true);view.setUint32(28,2*sampleRate,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
    chunk(36,'data');view.setUint32(40,2*pcm.length,true);
    pcm.forEach((sample,i)=>view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,sample))*32767),true));
    return bytes;
  }
  return {normalInputs,drive,frame,choose,render,wav,sampleRate};
})();
