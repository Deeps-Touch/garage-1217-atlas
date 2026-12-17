const path=require('path'),fs=require('fs'); module.paths.push(path.join(__dirname,'node_modules'));
const {chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.ATLAS_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11','--enable-webgl','--ignore-gpu-blocklist']});
 for (const file of process.argv.slice(2)) {
  const p=await b.newPage(); await p.goto('http://127.0.0.1:8791/probe-mesh.html?file='+encodeURIComponent(file),{waitUntil:'domcontentloaded'});
  const ok=await p.waitForFunction('window.__qaReady===true',null,{timeout:120000}).catch(()=>false);
  if(!ok){console.log(file,'probe timeout');continue}
  const j=await p.evaluate('window.__qa'); console.log('\n===',file,'box',j.box,'n',j.n);
  for(const m of j.big) console.log(JSON.stringify(m).slice(0,320));
  await p.close();
 }
 await b.close();
})();
