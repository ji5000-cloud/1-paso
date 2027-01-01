// Recorrido en Android: botón atrás, instalación y textos. Uso: node test/android.cjs
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert'),root=path.join(__dirname,'..');
// La bienvenida para instalar tiene su propia prueba; en las demás se da por vista.
const sinBienvenida=b=>{const nc=b.newContext.bind(b);b.newContext=async({nueva,...o}={})=>{const c=await nc(o);if(!nueva)await c.addInitScript(()=>{try{localStorage.setItem('gym-instalar-visto','1')}catch{}});return c};return b};
const mime={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml',webmanifest:'application/json',woff2:'font/woff2'};
const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[f.split('.').pop()]||'text/plain'});r.end(f.endsWith('config.js')?"export const CLOUD={url:'',key:''};":d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const url=`http://localhost:${srv.address().port}/`,b=sinBienvenida(await chromium.launch()),errs=[];
  for(const d of ['Pixel 7','Galaxy S9+']){
    const c=await b.newContext({...devices[d],defaultBrowserType:undefined}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));
    const h1=()=>p.textContent('h1'),back=()=>p.goBack().then(()=>p.waitForTimeout(120));
    await p.goto(url);await p.waitForSelector('#cover',{state:'detached'});await p.click('text=Probar con una rutina de ejemplo');
    // atrás cierra lo que está encima en vez de salir de la app
    await p.click('[aria-label=Configuración]');await p.click('[data-v=alarmas]');assert.doesNotMatch(await p.textContent('main'),/iPhone/);await back();assert.equal(await h1(),'Configuración');await back();assert.match(await h1(),/Lunes|Miércoles|Viernes/);
    await p.click('nav [data-v=rutina]');await p.click('[data-act=openDay]');await p.click('text=Agregar ejercicio');await back();assert.ok(!await p.isVisible('#dlg'));assert.ok(await p.isVisible('#day-name'));await back();assert.equal(await h1(),'Rutina');await back();
    await p.click('text=Iniciar');await p.click('#clock');await back();assert.ok(await p.isVisible('text=Continuar'));await p.click('text=Continuar');assert.equal(await p.locator('[data-act=editSet]').count(),1);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,`android-${d[0]}.png`)});await back();
    // botón para instalar, solo cuando el teléfono lo ofrece
    await p.click('[aria-label=Configuración]');await p.click('text=Instalar 1•paso');assert.match(await p.textContent('#dlg'),/Android[^]*⋮/);assert.doesNotMatch(await p.textContent('#dlg'),/Safari/);await p.click('#dlg [data-dlg=close]');
    await p.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.pidio=1};e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)});
    await p.click('text=Instalar 1•paso');assert.equal(await p.evaluate(()=>window.pidio),1);await p.waitForTimeout(100);assert.ok(!await p.isVisible('text=Instalar 1•paso'));
    await p.click('text=Cómo se usa');for(let i=0;i<7;i++)await p.click('[data-dlg=next]');assert.doesNotMatch(await p.textContent('#dlg'),/iPhone|Compartir/);await c.close();
  }
  // en iPhone los textos siguen siendo los suyos
  const c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await c.newPage();await p.goto(url);await p.waitForSelector('#cover',{state:'detached'});await p.click('[aria-label=Configuración]');await p.click('[data-v=sonido]');assert.match(await p.textContent('main'),/iPhone/);
  await p.click('nav [data-v=hoy]');await p.click('text=Probar con una rutina de ejemplo');await p.click('text=Instalar 1•paso');assert.match(await p.textContent('#dlg'),/iPhone[^]*Compartir[^]*Agregar a pantalla de inicio/);if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'inst-ios.png')});await p.click('#dlg [data-dlg=close]');
  await p.click('[aria-label="Ocultar aviso"]');await p.reload();assert.ok(!await p.isVisible('text=Instalar 1•paso'));
  // ya instalada, o en un computador, no se ofrece
  for(const [o,init] of [[devices['iPhone 13'],()=>Object.defineProperty(navigator,'standalone',{value:true})],[devices['Desktop Chrome'],()=>{}]]){const k=await b.newContext({...o,defaultBrowserType:undefined});await k.addInitScript(init);const q=await k.newPage();await q.goto(url);await q.waitForSelector('#cover',{state:'detached'});await q.click('[aria-label=Configuración]');assert.ok(!await q.isVisible('text=Instalar 1•paso'));await k.close()}
  const ip=await b.newContext({...devices['iPad (gen 7)'],userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',defaultBrowserType:undefined});await ip.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{value:5}));const pp=await ip.newPage();await pp.goto(url);await pp.waitForSelector('#cover',{state:'detached'});await pp.click('[aria-label=Configuración]');await pp.click('text=Instalar 1•paso');assert.match(await pp.textContent('#dlg'),/iPad/);
  assert.deepEqual(errs,[]);console.log('android OK');await b.close();srv.close();
})().catch(e=>{console.error(e.message.slice(0,500));process.exit(1)});
