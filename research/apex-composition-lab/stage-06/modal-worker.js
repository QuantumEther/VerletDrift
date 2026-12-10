importScripts('./modal-core.js?v=6.3');
self.onmessage=({data:{windows,rate}})=>{
  const start=performance.now();
  self.postMessage({modes:ApexModalCore.analyze(windows,rate),ms:performance.now()-start});
};
