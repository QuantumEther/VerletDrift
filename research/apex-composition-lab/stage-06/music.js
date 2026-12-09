(() => {
  'use strict';
  // The host owns the clock. This adapter only reports note boundaries.
  class ScoreEvents {
    constructor(on,off,reset){
      this.on=on;this.off=off;this.reset=reset;
      this.active=new Map();this.previous=null;this.cursor=0;
    }
    update(state){
      const prev=this.previous;this.previous=state;
      if(!state.playing||!state.score){
        if(prev?.playing){this.reset();this.active.clear();}
        return;
      }
      const {score,pos}=state;
      if(!prev?.playing||prev.score!==score||prev.revision!==state.revision||pos<prev.pos){
        this.reset();this.active.clear();
        // Resume sustained notes crossing the cursor. Accent/one-shot consumers
        // can ignore these reconstruction events.
        const cursorStart=prev?.score===score&&prev.revision===state.revision&&!prev.playing?prev.pos:pos;
        let i=0;
        for(;i<score.notes.length&&score.notes[i].start<=pos;i++){
          const note=score.notes[i];
          if(note.end>pos)this.start(note,i,state,note.start<cursorStart-.055);
        }
        this.cursor=i;
      }else{
        let limit=192;
        while(limit--&&this.cursor<score.notes.length&&score.notes[this.cursor].start<=pos){
          const index=this.cursor++,note=score.notes[index];
          if(note.end>pos||pos-note.end<.05)this.start(note,index,state,false);
        }
      }
      for(const [index,end] of this.active)if(end<=pos){this.active.delete(index);this.off(index);}
    }
    start(note,index,state,resumed){
      if(this.active.size>=256)return;
      const source=state.score.frames?'recording':'global';
      this.active.set(index,note.end);
      this.on({source,id:index,lowest:lowest(state.score.notes,index),note:note.n,track:note.tr,channel:note.ch,velocity:note.vel/127,
        confidence:note.confidence??1,position:note.start,resumed});
    }
  }
  function interpret(node,event,last){
    const p=node.params;
    if(p.source!=='any'&&p.source!==event.source)return;
    if(event.source==='global'&&p.track>=0&&p.track!==event.track)return;
    if(event.source==='global'&&p.channel>=1&&p.channel!==event.channel+1)return;
    if(event.confidence!==undefined&&event.confidence<p.confidence)return;
    if(event.note<p.noteLow||event.note>p.noteHigh)return;
    if(p.interpretation==='toll'){
      const stamp=event.position??performance.now()/1000;
      if(event.resumed||stamp-last<p.interval||event.velocity<p.accent)return;
      return {...event,stamp};
    }
    if(p.interpretation==='bass'){
      if(event.lowest===false)return;
      // Fold the transposed pitch class into the curated C0–B0 register.
      const pitch=event.note+p.intervalSemitones;
      return {...event,note:12+((pitch%12)+12)%12};
    }
    return event;
  }
  function lowest(notes,index){
    const note=notes[index];
    for(let i=index-1;i>=0&&notes[i].start>=note.start-.027;i--)if(notes[i].n<=note.n)return false;
    for(let i=index+1;i<notes.length&&notes[i].start<=note.start+.027;i++)if(notes[i].n<note.n)return false;
    return true;
  }
  function beat(score,pos){
    if(!score?.tempoMap||score.smpte)return null;
    let a=0,b=score.tempoMap.length;
    while(a+1<b){const mid=(a+b)>>1;if(score.tempoMap[mid].time<=pos)a=mid;else b=mid;}
    const item=score.tempoMap[a];
    return {quarter:1+item.tick/score.division+(pos-item.time)*1000000/item.us,bpm:60000000/item.us};
  }
  window.ApexMusic={ScoreEvents,interpret,beat,lowest};
})();
