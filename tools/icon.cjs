// Pasa tools/icon.svg a los tamaños que usa el teléfono (requiere Playwright).
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch(),svg=fs.readFileSync(path.join(__dirname,'icon.svg'),'utf8');
for(const n of [180,192,512]){const p=await b.newPage({viewport:{width:n,height:n}});await p.setContent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${svg}`);await p.screenshot({path:path.join(__dirname,`../icons/icon-${n}.png`)})}
// Android recorta el ícono en círculo: esta versión lleva más margen.
const p=await b.newPage({viewport:{width:512,height:512}});await p.setContent(`<style>*{margin:0}svg{display:block;width:512px;height:512px}</style>${svg.replace('viewBox="0 0 256 256"','viewBox="-34 -34 324 324"').replace('<rect width="256" height="256"','<rect x="-40" y="-40" width="336" height="336"')}`);await p.screenshot({path:path.join(__dirname,'../icons/icon-maskable.png')});
await b.close()})();
