/* Rebuild the experimental graphs and read the factory tables from the pinned checkout. */
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(process.env.APEX_ENTRY || '../stage-07/index.html','utf8');
const table = name => vm.runInNewContext(source.match(new RegExp('const '+name+'=(\\[.*\\]);'))[1]);
const ref = name => ({ref:name});
const op = name => (...args) => ({op:name,args});
const [add,sub,mul,div,pow,abs,floor,min,max,mod,log,exp,sqrt,sin,cos,clamp,
       gt,gte,lt,eq,not,and,or,arr,at,size,concat,reverse,slice,sum,imul,xor,ushr,
       iff,map,flatMap,nearest] =
  ('add subtract multiply divide power absolute floor min max mod log2 exp sqrt sin cos clamp '+
   'gt gte lt equal not and or array at size concat reverse slice sum imul xor unsignedShift if map flatMap nearest').split(' ').map(op);
const output = fields => ({fields});
const group = (bindings,result) => ({op:'group',args:[result],bindings:Object.entries(bindings)});
const choose = (key,cases,def) => ({op:'switch',args:[key,def],cases});
const ratio = cents => pow(2,div(cents,1200));
const modPositive = (x,y) => mod(add(mod(x,y),y),y);
const tau = 2*Math.PI;
const periodPhase = n => modPositive(div(ref('u'),n),1);
const swell = phase => sub(.5,mul(.5,cos(mul(tau,phase))));
const pulse = phase => mul(min(1,div(phase,.12)),exp(mul(-3.5,phase)));
const contrast = shape => add(sub(1,ref('patternDepth')),mul(ref('patternDepth'),shape));
const row = (cents,gain) => arr(cents,gain);
const fifth = ref('fifth'), third = ref('third'), second = ref('second'), last = ref('last');
const step = ref('step'), phase = ref('phase'), item = ref('item'), index = ref('index');
const sequence = (...values) => at(arr(...values),mod(step,values.length));
const hash = k => group({
  x:xor(imul(k,0x9e3779b1),0x6d2b79f5),
  y:imul(xor(ref('x'),ushr(ref('x'),16)),0x21f0aaad),
  z:imul(xor(ref('y'),ushr(ref('y'),15)),0x735a2d97)
},div(ushr(xor(ref('z'),ushr(ref('z'),15)),0),4294967296));
const degree = k => at(ref('scale'),floor(mul(hash(k),size(ref('scale')))));
const closest = target => nearest(ref('scale'),abs(sub(item,target)));
const rpmPosition = clamp(div(sub(ref('rpm'),930),5570),0,1);
const dronePattern = group({
  fifth:iff(eq(closest(700),700),700,closest(500)), third:closest(350),
  second:at(ref('scale'),1), last:at(ref('scale'),sub(size(ref('scale')),1)),
  u:mul(max(0,ref('patternAge')),ref('patternSpeed')),
  step:floor(ref('u')),phase:sub(ref('u'),step),p:mod(mul(ref('u'),add(.7,mul(2.3,rpmPosition))),1),
  k:floor(div(ref('u'),3))
},choose(ref('pattern'),{
  octaves:arr(row(0,.46),row(1200,.34),row(2400,.20)),
  fifth:arr(row(0,.48),row(1200,.30),row(fifth,.22)),
  tanpura:arr(row(0,.30),row(sequence(add(1200,fifth),1200,1200,0),mul(.53,contrast(pulse(phase)))),row(1200,.17)),
  pendulum:arr(row(0,.28),row(iff(eq(mod(step,2),1),1200,0),mul(.57,contrast(pulse(phase)))),row(2400,mul(.15,contrast(swell(periodPhase(2)))))),
  ostinato:arr(row(0,.26),row(sequence(0,fifth,third,second,0,third,fifth,second),mul(.59,contrast(pulse(phase)))),row(1200,.15)),
  bells:arr(row(0,.44),row(1200,mul(.32,contrast(swell(periodPhase(4))))),row(add(1200,fifth),mul(.24,contrast(swell(mod(add(periodPhase(4),.42),1)))))),
  breath:arr(...[0,.33,.66].map((shift,i) => row([0,1200,fifth][i],mul([.50,.32,.18][i],contrast(add(.4,mul(.6,swell(mod(add(periodPhase(5),shift),1))))))))),
  tension:arr(row(0,.38),row(sequence(0,third,fifth,last,last,third,second,0),.48),row(1200,mul(.14,contrast(swell(periodPhase(8)))))),
  traction:arr(row(0,.40),row(1200,mul(.40,contrast(pulse(ref('p'))))),row(fifth,mul(.20,contrast(pulse(mod(add(ref('p'),.5),1)))))),
  evolve:arr(row(0,.4),row(degree(ref('k')),mul(.34,contrast(swell(periodPhase(3))))),row(add(1200,degree(add(ref('k'),1741))),mul(.26,contrast(swell(periodPhase(3))))))
},[[0,1],[0,0],[0,0]]));

const scale = ref('scale');
const octaveWindow = flatMap([-1,0,1],group({octave:add(ref('octave'),item)},map(scale,add(mul(ref('octave'),1200),item))));
const root = group({
  engineHz:max(10,div(mul(mul(ref('rpm'),ref('cylinders')),ref('ratio')),120)),
  rawCents:mul(1200,log(div(ref('engineHz'),ref('fixedHz')))),
  octave:floor(div(ref('rawCents'),1200))
},mul(choose(ref('rootMode'),{
  fixed:ref('fixedHz'),
  quant:mul(ref('fixedHz'),ratio(nearest(octaveWindow,abs(sub(item,ref('rawCents'))))))
},ref('engineHz')),pow(2,ref('register'))));

const play = ref('play');
const note = choose(play,{
  chord:at(ref('cents'),index),
  rpm:iff(eq(index,0),at(scale,floor(mul(clamp(div(sub(ref('rpm'),930),5570),0,.999999),size(scale)))),null)
},
  iff(and(not(eq(play,'ensemble')),gt(index,0)),null,
    group({
      path:iff(eq(play,'scale'),concat(scale,[1200],reverse(slice(scale,1)),[0]),ref('phrase')),
      lag:iff(eq(play,'ensemble'),div(mul(index,ref('spreadMs')),1000),0)
    },at(ref('path'),mod(floor(mul(max(0,sub(ref('age'),ref('lag'))),ref('tempo'))),size(ref('path')))))
));
const v7 = group({
  rootHz:root, drone:dronePattern,
  melody:map([0,1,2,3],note),
  melodicGains:map(ref('melody'),iff(or(ref('droneSolo'),eq(item,null),not(at(ref('enabled'),index))),0,at(ref('gains'),index))),
  droneBudget:iff(at(ref('enabled'),4),mul(at(ref('gains'),4),ref('droneLevel')),0),
  total:max(1,add(sum(ref('melodicGains')),ref('droneBudget'))),
  expressionGain:iff(and(ref('expression'),ref('running')),add(.3,mul(.7,sqrt(clamp(ref('throttle'),0,1)))),1),
  glideTau:max(.005,div(ref('glideMs'),3000)),
  limit:mul(ref('sampleRate'),.35),
  degrees:concat(ref('melody'),map(ref('drone'),add(at(ref('cents'),4),at(item,0)))),
  gainsUsed:concat(ref('melodicGains'),map(ref('drone'),mul(ref('droneBudget'),at(item,1))))
},output({
  rootHz:ref('rootHz'),glideTau:ref('glideTau'),notes:ref('degrees'),
  voices:map(ref('degrees'),group({
    ornament:iff(and(eq(play,'ensemble'),lt(index,4),not(eq(ref('timbre'),'sine'))),
      mul(ref('vibrato'),sin(add(mul(mul(tau,add(ref('vibratoHz'),mul(index,.19))),ref('clock')),mul(index,1.71)))),0),
    target:mul(ref('rootHz'),ratio(add(iff(eq(item,null),0,item),ref('ornament')))),
    amplitude:at(ref('gainsUsed'),index)
  },output({target:ref('target'),frequency:clamp(ref('target'),18,ref('limit')),gain:iff(and(gt(ref('amplitude'),0),gte(ref('target'),18),lt(ref('target'),ref('limit'))),
    mul(mul(div(ref('amplitude'),ref('total')),.85),ref('expressionGain')),0)})))
}));

const v6 = group({
  r:clamp(div(sub(ref('rpm'),ref('idle')),max(1,sub(ref('redline'),ref('idle')))),0,1),
  throttleRatio:clamp(ref('throttle'),0,1),
  engineHz:mul(div(mul(ref('rpm'),ref('cylinders')),120),ref('ratio')),
  foldOctaves:iff(ref('fold'),floor(log(div(ref('engineHz'),196))),0),
  folded:div(ref('engineHz'),pow(2,ref('foldOctaves'))),
  tonic:iff(eq(ref('quantizedMidi'),null),ref('folded'),mul(440,pow(2,div(sub(ref('quantizedMidi'),69),12)))),
  target:iff(ref('sharedHz'),ref('sharedHz'),mul(ref('tonic'),ratio(ref('detune')))),
  rootHz:iff(or(ref('sharedHz'),eq(ref('priorRoot'),null)),ref('target'),
    iff(ref('suspended'),ref('priorRoot'),group({
      delta:log(div(ref('target'),ref('priorRoot'))),
      alpha:sub(1,exp(div(mul(-1,ref('dt')),max(.025,div(ref('resolveMs'),3000)))))
    },iff(and(not(ref('priorHolding')),gt(abs(ref('delta')),.75)),
      ref('target'),mul(ref('priorRoot'),pow(2,mul(ref('delta'),ref('alpha')))))))),
  spreadUsed:iff(and(ref('preserveModal'),ref('isModal')),0,mul(ref('spread'),iff(ref('converge'),sub(1,ref('throttleRatio')),1))),
  weights:arr(1,add(.35,mul(.65,ref('r'))),add(.2,mul(.8,ref('r'))),clamp(div(sub(ref('r'),.15),.65),0,1)),
  raw:map(ref('legacyGains'),iff(at(ref('legacyEnabled'),index),mul(item,iff(ref('dynamic'),at(ref('weights'),index),1)),0)),
  norm:max(1,sum(ref('raw'))),
  expressionGain:iff(ref('expression'),add(.24,mul(.76,sqrt(ref('throttleRatio')))),1)
},output({
  rootHz:ref('rootHz'), holding:ref('suspended'),
  bus:mul(mul(mul(ref('primaryLevel'),ref('expressionGain')),ref('legacyLevel')),.65),
  voices:map(ref('legacyCents'),output({
    frequency:mul(mul(ref('rootHz'),ratio(item)),ratio(mul(at([-1,-.45,.45,1],index),ref('spreadUsed')))),
    gain:div(at(ref('raw'),index),ref('norm'))
  }))
}));
const graphs = {v7:{schema:'modal-study/1',name:'Tuning, voicing, sequence and drone',output:v7},
                v6:{schema:'modal-study/1',name:'Modal register and suspension',output:v6}};
const payload = {graphs, modes:table('EB7_MODES'), offsets:table('EB6_MODES'), patterns:table('EB8_PATTERNS')};
fs.writeFileSync('maqam-graph.json',JSON.stringify(payload,null,2)+'\n');
fs.writeFileSync('maqam-graph.js','globalThis.ModalGraph = '+JSON.stringify(payload)+';\n');

const names = ['eb2Root','eb2Update','eb7Ratio','eb7Snap','eb7RootTarget','eb7Notes','eb7Shared','eb7Update','eb8Support','eb8Hash','eb8Pattern','eb8Frame'];
const original = names.map(name => {
  const start = source.indexOf('function '+name+'(');
  const close = source.indexOf('\n}',start);
  const firstLine = source.slice(start).split('\n')[0];
  if (start < 0) throw Error(name+' missing');
  return firstLine.endsWith('}') ? firstLine : source.slice(start,close+2);
}).join('\n');
const oracle = fs.readFileSync('maqam-oracle.template','utf8').replace('/* ORIGINAL FUNCTIONS */',original);
fs.writeFileSync('maqam-oracle.js',oracle);
