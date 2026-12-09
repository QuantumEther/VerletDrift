import {analyze} from './apex-acoustic-analysis.mjs';

self.onmessage = ({data:{pcm,rate,settings}}) => {
 try {
  const field=analyze(pcm,rate,progress=>self.postMessage({progress}),settings);
  self.postMessage({field},[field.frames.buffer,field.metrics.buffer]);
 } catch(error) {
  self.postMessage({error:error.message});
 }
};
