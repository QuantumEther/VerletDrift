const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
// Same duration as Stage 07 sound-library.test.cjs. Generated mono 97 Hz fixture.
function folder(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'apex-demo-'));
  const rate=16000,wav=Buffer.alloc(44+2*Math.round(92.1067*rate));
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);
  wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
  for(let i=0;i<(wav.length-44)/2;i++)wav.writeInt16LE(Math.round(4000*Math.sin(i*2*Math.PI*97/rate)),44+i*2);
  fs.writeFileSync(path.join(dir,'base.wav'),wav);
  fs.writeFileSync(path.join(dir,'library.json'),JSON.stringify({schema_version:1,assets:{engine:'base.wav',coasting:'missing.wav'}}));
  return dir;
}
module.exports=async function current(page,shot,check){
  const button=name=>page.getByRole('button',{name,exact:true});
  await shot('startup');
  await page.click('#libraryOverlay');
  const dir=folder();
  try{
    await page.locator('#libraryFolder').setInputFiles(dir);
    await page.waitForFunction(()=>!document.querySelector('#soundStart').disabled);
    await shot('library');
    await page.click('#soundStart');
    await page.waitForFunction(()=>document.querySelector('#statusText').textContent==='RUNNING');
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
  await page.evaluate(()=>window.scrollTo(0,0));
  await shot('cockpit');
  await page.keyboard.press('Digit1');
  await page.keyboard.down('w');
  await page.waitForTimeout(600);
  await shot('drive');
  await page.keyboard.up('w');
  await page.locator('#ebLevelOut').evaluate(el=>el.scrollIntoView({block:'center'}));
  await shot('mix');
  await page.click('#acousticOpen');
  await shot('listener');
  await page.keyboard.press('Escape');
  await page.locator('#specCanvas').evaluate(el=>el.scrollIntoView({block:'center'}));
  await page.locator('#specOn').uncheck();
  await shot('frozen');
  await page.locator('#specOn').check();
  await page.click('#wire19Open');
  await button('Gallery').click();
  await shot('gallery');
  await button('Patch Studio').click();
  await page.click('#wireFit');
  await shot('studio');
  await button('Graph overview').click();
  const overview=page.getByRole('dialog',{name:'Graph overview'});
  await overview.locator('[data-route]').first().click();
  await shot('inspector');
  await button('Acoustic Lab').click();
  await shot('diagnostics');
  await button('Performance').click();
  await shot('resources');
};
