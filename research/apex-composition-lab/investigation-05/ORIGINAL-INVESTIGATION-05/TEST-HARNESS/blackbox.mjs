const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || '/workspace/.verlet-linux/node_modules/playwright/index.mjs');
const b = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1440,height:1000}});
p.on('pageerror', e=>console.log('PAGE ERROR', e.message));
await p.goto(process.env.APEX_URL || 'http://127.0.0.1:3905/research/apex-composition-lab/stage-09/m42/');
await p.screenshot({path:'EVIDENCE/initial.png'});

const save=async(name)=>{await p.screenshot({path:'EVIDENCE/'+name+'.png'}); console.log(name,await p.locator('body').innerText());};
await p.getByRole('button',{name:'Start engine',exact:true}).click();
await p.keyboard.down('w');
await p.waitForTimeout(1400);
await p.keyboard.up('w');
await save('engine');
await p.getByRole('button',{name:'Build',exact:true}).click();
await save('build');
await p.getByRole('button',{name:'Close',exact:true}).click();
await p.getByRole('button',{name:'Add node',exact:true}).click();
await save('palette');
await b.close();
