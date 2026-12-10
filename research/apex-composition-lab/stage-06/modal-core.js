/* Shared by the analysis worker and the synchronous compatibility path. */
(() => {
  'use strict';
  function eb3FFT(x,im){
 const n=x.length;
 for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){let t=x[i];x[i]=x[j];x[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}
 for(let len=2;len<=n;len*=2){
  const w=-2*Math.PI/len,cr=Math.cos(w),ci=Math.sin(w);
  for(let i=0;i<n;i+=len){let wr=1,wi=0;for(let j=0;j<len/2;j++){const a=i+j,b=a+len/2,tr=wr*x[b]-wi*im[b],ti=wr*im[b]+wi*x[b];x[b]=x[a]-tr;im[b]=im[a]-ti;x[a]+=tr;im[a]+=ti;const nr=wr*cr-wi*ci;wi=wr*ci+wi*cr;wr=nr;}}
 }
}

  const size=8192,window=Float64Array.from({length:size},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(size-1)));
  function analyze(windows,rate,fft=eb3FFT){
    const step=rate/size,sum=new Float64Array(size/2),re=new Float64Array(size),im=new Float64Array(size);
    for(const pcm of windows){
      for(let i=0;i<size;i++)re[i]=(pcm[i]||0)*window[i];
      im.fill(0);fft(re,im);
      for(let i=1;i<sum.length;i++)sum[i]+=Math.hypot(re[i],im[i]);
    }
    const peaks=[];
    for(let k=2;k*step<Math.min(9500,rate*.45);k++){
      if(sum[k]>sum[k-1]&&sum[k]>=sum[k+1]&&sum[k]>.0001){
        const shift=.5*(sum[k-1]-sum[k+1])/(sum[k-1]-2*sum[k]+sum[k+1]);
        peaks.push({hz:(k+shift)*step,weight:sum[k]});
      }
    }
    peaks.sort((a,b)=>b.weight-a.weight);
    const found=peaks.slice(0,5).filter(p=>p.weight>=peaks[0].weight*.045);
    const total=found.reduce((s,p)=>s+p.weight,0);
    for(const p of found)p.weight/=total;
    return found;
  }
  globalThis.ApexModalCore={analyze,size};
})();
