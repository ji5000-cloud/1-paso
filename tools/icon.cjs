// Pasa tools/icon.svg a los tamaños que usa el teléfono (requiere Playwright).
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch(),svg=fs.readFileSync(path.join(__dirname,'icon.svg'),'utf8');
for(const n of [180,192,512]){const p=await b.newPage({viewport:{width:n,height:n}});await p.setContent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${svg}`);await p.screenshot({path:path.join(__dirname,`../icons/icon-${n}.png`)})}
await b.close()})();
