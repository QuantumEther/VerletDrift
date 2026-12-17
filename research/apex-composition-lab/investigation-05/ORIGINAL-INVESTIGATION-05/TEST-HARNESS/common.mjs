const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || '/workspace/.verlet-linux/node_modules/playwright/index.mjs');
export const origin=process.env.APEX_URL || 'http://127.0.0.1:3905/research/apex-composition-lab/stage-09/m42/';
export const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--enable-unsafe-swiftshader']});
export async function fresh(){
  const p=await browser.newPage({viewport:{width:1440,height:1000}});
  p.setDefaultTimeout(4500);
  await p.goto(origin);
  return p;
}
