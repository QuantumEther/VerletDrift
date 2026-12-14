(()=>{
  "use strict";
  const byId=id=>document.getElementById(id);
  function writeTable(id,rows){
    const body=byId(id);
    body.replaceChildren();
    for(const values of rows){
      const row=body.insertRow();
      for(const value of values){
        row.insertCell().textContent=value===null?"—":typeof value==="number"?Number(value.toPrecision(8)):value;
      }
    }
  }
  function rows(id,columns){
    const data=byId(id).value.trim();
    if(!data)return [];
    const ids=new Set();
    return data.split(/\r?\n/).map((line,index)=>{
      const [label,...numbers]=line.split(",").map(token=>token.trim());
      if(!label||ids.has(label)||numbers.length!==columns.length||numbers.some(token=>!token||!Number.isFinite(Number(token))))throw Error("Invalid or duplicate row "+(index+1));
      ids.add(label);
      const row={id:label};
      columns.forEach((name,i)=>row[name]=Number(numbers[i]));
      return row;
    });
  }
  function transform(compare=false){
    const status=byId("tuningStatus");
    try{
      const degrees=byId("degrees").value.trim();
      const fixture={
        rootHz:byId("root").valueAsNumber,degrees:degrees?degrees.split(/[,\s]+/).map(Number):[],
        samples:rows("samples",["hz"]),method:byId("method").value
      };
      const result=ApexIteration.tuning(fixture);
      writeTable("tuningRows",result.rows.map(row=>[row.cents,row.hz,row.sample,row.playbackRate,row.errorCents]));
      status.value=result.rows.length+" pitches · "+result.work+" generic row visits";
      if(compare){
        const left=ApexIteration.tuning({...fixture,method:"linear"});
        const right=ApexIteration.tuning({...fixture,method:"prepared"});
        if(JSON.stringify(left.rows)!==JSON.stringify(right.rows))throw Error("Search paths disagree");
        const count=150;
        function time(method){
          const fn=()=>ApexIteration.tuning({...fixture,method});
          for(let i=0;i<30;i++)fn();
          const start=performance.now();
          for(let i=0;i<count;i++)fn();
          return ((performance.now()-start)*1000/count).toFixed(1);
        }
        status.value="Exact match · scan "+time("linear")+" μs · prepare + lookup "+time("prepared")+" μs";
      }
    }catch(error){status.value=error.message;}
  }

  const scanner=ApexIteration.createScanner();
  let time=0, timer=null;
  const displayPosition=()=>byId("positionRead").value=byId("position").value;
  function step(){
    displayPosition();
    const status=byId("scanStatus");
    try{
      const result=scanner.frame(rows("rods",["left","forward","hz"]), {
        x:byId("position").valueAsNumber,y:0,sigma:byId("radius").valueAsNumber,time:time+.05
      });
      time+=.05;
      writeTable("rodRows",result.rows.map(row=>[row.id,row.hz,row.distance,row.excitation,row.armed?"active":"idle",row.fire?"yes":"—"]));
      status.value=time.toFixed(2)+" s · "+result.events.length+" rising-edge events";
      return true;
    }catch(error){status.value=error.message;return false;}
  }
  function stop(){
    clearInterval(timer);timer=null;byId("scan").textContent="Scan once";
  }
  byId("position").oninput=displayPosition;
  byId("calculate").onclick=()=>transform();
  byId("compare").onclick=()=>transform(true);
  byId("step").onclick=step;
  byId("reset").onclick=()=>{stop();scanner.reset();time=0;byId("scanStatus").value="State reset";writeTable("rodRows",[]);};
  byId("scan").onclick=()=>{
    if(timer!==null){stop();return;}
    byId("position").value=byId("position").min;
    byId("scan").textContent="Stop scan";
    timer=setInterval(()=>{
      if(!step()||byId("position").valueAsNumber>=Number(byId("position").max)){stop();return;}
      byId("position").stepUp();
    },50);
  };
  transform();
  displayPosition();
})();
