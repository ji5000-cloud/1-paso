// Recorrido completo en tamaño iPhone. Uso: npm run e2e
const {chromium,devices}=require('playwright');
const assert=require('assert'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os'),{execFileSync,spawn}=require('child_process');
// Tres partes a la vez, cada una en su proceso: 0 es el recorrido principal; las demás se reparten los casos.
const TERMS=/TERMS='([^']+)'/.exec(fs.readFileSync(path.join(__dirname,'../js/legal.js'),'utf8'))[1];
const PARTES=3,parte=process.env.PARTE===undefined?null:+process.env.PARTE;
const root=path.join(__dirname,'..'),out=process.env.SHOTS||fs.mkdtempSync(path.join(os.tmpdir(),'gym-'));
const mime={html:'text/html',svg:'image/svg+xml',js:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp',webmanifest:'application/json',woff2:'font/woff2'};
const cab=Object.fromEntries(JSON.parse(fs.readFileSync(path.join(root,'vercel.json'))).headers[0].headers.map(h=>[h.key,h.value.replace(/https:\/\/\w+\.supabase\.co/,'https://demo.supabase.test')]));
let cfg="export const CLOUD={url:'',key:''};",nuevo=''; // simula que se publicó otra versión
const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{...cab,'content-type':mime[f.split('.').pop()]||'text/plain'});r.end(f.endsWith('config.js')?cfg:f.endsWith('sw.js')?d+nuevo:d)})});
// La bienvenida para instalar tiene su propia prueba; en las demás se da por vista.
const sinBienvenida=b=>{const nc=b.newContext.bind(b);b.newContext=async({nueva,...o}={})=>{const c=await nc(o);if(!nueva)await c.addInitScript(()=>{try{localStorage.setItem('gym-instalar-visto','1')}catch{}});return c};return b};
// Errores corregidos: cada caso parte de datos propios en un contexto nuevo.
async function regresiones(b,url,xl){
  const ex=(id,o={})=>({id,name:id,sets:2,reps:10,target:'10',weight:20,rest:90,figure:null,photo:null,...o});
  const day=(id,...exercises)=>({id,name:id,weekday:null,exercises});
  const KEY='gym-registro-v1',saved=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
  const full=p=>p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('lleno')}});
  const setRest=(p,ms)=>p.evaluate(([k,ms])=>{const s=JSON.parse(localStorage.getItem(k));s.session.restEnd=Date.now()+ms;localStorage.setItem(k,JSON.stringify(s))},[KEY,ms]);
  const casos={
    'escribir el descanso mientras corre no lo termina':[[day('A',ex('Remo'))],async p=>{
      await p.click('text=Iniciar');await p.click('#clock');await p.focus('#in-rest');
      await p.keyboard.type('1');await p.waitForTimeout(1300);assert.ok(await p.$('.clock.rest'),'el descanso terminó al escribir 1');
      await p.keyboard.type('80');await p.keyboard.press('Enter');assert.match(await p.textContent('#c-main'),/^02:5\d$/);
      await p.click('[data-k=rest][data-d="1"]');assert.match(await p.textContent('#c-main'),/^03:1\d$/);
    }],
    'cambiar el descanso de otro ejercicio no toca el que corre':[[day('A',ex('Remo'),ex('Curl'))],async p=>{
      await p.click('text=Iniciar');await p.click('#clock');await p.click('text=Siguiente');for(let i=0;i<4;i++)await p.click('[data-k=rest][data-d="-1"]');
      assert.match(await p.textContent('#c-main'),/^01:(30|2\d)$/);
    }],
    'si el descanso termina al escribir y cambia el ejercicio, la pantalla también cambia':[[day('A',ex('Remo',{sets:1}),ex('Curl'))],async p=>{
      await p.click('text=Iniciar');await p.click('#clock');await setRest(p,1500);await p.reload();await p.focus('#in-weight');await p.waitForTimeout(2000);
      assert.equal(await p.textContent('h1'),'Curl');assert.equal(await p.textContent('#c-main'),'1/2');
    }],
    'un toque justo al terminar el descanso no guarda una serie':[[day('A',ex('Remo'))],async p=>{
      await p.click('text=Iniciar');await p.click('#clock');await setRest(p,1000);await p.reload();
      await p.evaluate(()=>new Promise(ok=>{const t=setInterval(()=>{if(!document.querySelector('.clock.rest')){clearInterval(t);document.querySelector('#clock').click();ok()}},5)}));
      assert.equal(await p.locator('[data-act=editSet]').count(),1);await p.waitForTimeout(850);await p.click('#clock');assert.equal(await p.locator('[data-act=editSet]').count(),2);
    }],
    'borrar la rutina no esconde el entrenamiento en curso':[[day('A',ex('Remo')),day('B',ex('Curl'))],async p=>{
      await p.click('.chips >> text=B');await p.click('text=Iniciar');await p.click('#clock');await p.click('text=← Salir');
      await p.reload();await p.click('text=← Salir');assert.equal(await p.textContent('h1'),'B');assert.match(await p.textContent('.exs'),/Curl/);
      for(const d of ['A','B']){await p.click('nav >> text=Rutina');await p.click(`[data-act=openDay] >> text="${d}"`);await p.click('text=Borrar este día');await p.click('#dlg >> text=Borrar día')}
      await p.click('nav >> text=Inicio');await p.click('text=Continuar');assert.equal(await p.textContent('h1'),'Curl');
    }],
    'sin espacio no dice que guardó':[[day('A',ex('Remo',{sets:1}))],async p=>{
      await p.click('text=Iniciar');await p.click('#clock');await full(p);await p.click('text=Guardar entrenamiento');
      assert.ok(await p.isVisible('#toast'));assert.match(await p.textContent('#toast'),/No se pudo guardar/);
      await p.setInputFiles('#f-xlsx',xl);await p.click('text=Agregar a mi rutina');assert.match(await p.textContent('#toast'),/No se pudo guardar/);
    }],
    'el peso cambiado en la rutina se usa al entrenar':[[day('A',ex('Remo',{sets:1}))],async p=>{
      await p.click('text=Iniciar');await p.click('#clock');await p.click('text=Guardar entrenamiento');await p.click('text=¡Vamos!');
      await p.click('nav >> text=Rutina');await p.click('[data-act=openDay]');await p.click('.grow[data-act=editEx]');await p.fill('#ex-weight','35');await p.click('[data-dlg=save]');
      await p.click('nav >> text=Inicio');await p.click('text=Iniciar');assert.equal(await p.inputValue('#in-weight'),'35');
    }],
    'editar con otra pestaña abierta no pierde el cambio':[[day('A',ex('Remo')),day('B',ex('Curl'))],async(p,ctx)=>{
      await p.click('nav >> text=Rutina');await p.click('[data-act=openDay] >> text="A"');await p.click('.grow[data-act=editEx]');await p.fill('#ex-name','Remo nuevo');
      const q=await ctx.newPage();await q.goto(url);await q.click('nav >> text=Rutina');await q.click('text=Agregar día');await p.waitForTimeout(200);
      await p.click('[data-dlg=save]');const s=await saved(p);assert.equal(s.days[0].exercises[0].name,'Remo nuevo');assert.equal(s.days.length,3);
    }],
    'datos ilegibles no borran las fotos':[[day('A',ex('Remo'))],async p=>{
      await p.click('nav >> text=Rutina');await p.click('[data-act=openDay]');await p.click('.grow[data-act=editEx]');await p.setInputFiles('#f-photo',path.join(root,'icons/icon-192.png'));await p.waitForSelector('#ex-pic img');await p.click('[data-dlg=save]');await p.waitForSelector('.exs img');
      await p.evaluate(k=>localStorage.setItem(k,localStorage.getItem(k).slice(0,-5)),KEY);await p.reload();await p.waitForTimeout(400);
      const n=await p.evaluate(()=>new Promise(ok=>{const q=indexedDB.open('gym-registro',1);q.onsuccess=()=>{q.result.transaction('fotos').objectStore('fotos').count().onsuccess=e=>ok(e.target.result)}}));
      assert.equal(n,1);
    }],
    'nombres largos en el historial y dibujos completos en 320 px':[[day('A',ex('Superextraordinarísimoejerciciosinespacios',{sets:1}))],async p=>{
      await p.setViewportSize({width:320,height:568});
      await p.click('nav >> text=Rutina');await p.click('[data-act=openDay]');await p.fill('#day-name','Superextraordinarísimodíasinespacios');await p.click('.grow[data-act=editEx]');await p.click('text=Elegir dibujo');
      assert.deepEqual(await p.$$eval('.figs button',bs=>bs.filter(x=>x.scrollHeight>x.clientHeight+1||x.scrollWidth>x.clientWidth+1).map(x=>x.textContent)),[]);
      await p.click('[data-dlg=close]');await p.click('nav >> text=Inicio');await p.click('text=Iniciar');await p.click('#clock');await p.click('text=Guardar entrenamiento');await p.click('text=¡Vamos!');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'desborde en historial');
    }],
    'plancha contrarreloj: prepara, cuenta, guarda sola y descansa; la imagen se mueve':[[day('A',ex('Plancha',{reps:2,target:'2',weight:0,unit:undefined}),ex('Curl'))],async p=>{
      await p.click('text=Iniciar');assert.match(await p.getAttribute('.hero .clip','src'),/plank\.webp\?/);assert.equal(await p.textContent('#c-main'),'00:02');
      await p.click('#clock');assert.match(await p.textContent('#c-sub'),/Prepárate/);if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'plancha.png')});
      await p.reload();await p.waitForFunction(()=>/Aguanta/.test(document.querySelector('#c-sub').textContent),null,{timeout:7000});
      await p.waitForSelector('.clock.rest');assert.equal(await p.textContent('[data-act=editSet]'),'1. 2 s');assert.match(await p.textContent('#c-main'),/^01:(30|29)$/);
    }],
    'al crear una plancha se elige tiempo solo, y se puede cambiar':[[day('A',ex('Remo'))],async p=>{
      await p.click('nav >> text=Rutina');await p.click('[data-act=openDay]');await p.click('text=Agregar ejercicio');await p.fill('#ex-name','Plancha');
      assert.equal(await p.inputValue('#ex-unit'),'secs');assert.equal(await p.inputValue('#ex-reps'),'30');await p.click('[data-dlg=save]');
      assert.match(await p.textContent('.exs'),/3 × 30 s/);
      await p.click('text=Agregar ejercicio');await p.selectOption('#ex-unit','secs');await p.fill('#ex-name','Remo');assert.equal(await p.inputValue('#ex-unit'),'secs');
    }],
    'la alarma suena fuerte y se calla al tocar el reloj':[[day('A',ex('Remo'))],async p=>{
      const r=await p.evaluate(async()=>{const m=await import('./js/sound.js'),c=new OfflineAudioContext(1,44100*3,44100);m.schedule(c,m.ALARMS.fuerte.notes);const d=(await c.startRendering()).getChannelData(0);
        let e=0,top=0,on=0;for(const x of d){e+=x*x;top=Math.max(top,Math.abs(x));if(Math.abs(x)>.5)on++}return {rms:Math.sqrt(e/d.length),top,s:on/44100}});
      assert.ok(r.top<=1.1&&r.rms>.4&&r.s>1,JSON.stringify(r));
      await p.evaluate(()=>{window.cortes=0;const d=GainNode.prototype.disconnect;GainNode.prototype.disconnect=function(){window.cortes++;return d.call(this)}});
      await p.click('text=Iniciar');await p.click('#clock');
      await p.evaluate(async()=>{const m=await import('./js/sound.js');m.ring(m.ALARMS.fuerte.notes)});await p.waitForTimeout(850);await p.click('#clock');assert.equal(await p.evaluate(()=>window.cortes),1);
      await p.click('text=← Salir');await p.click('[aria-label=Configuración]');await p.click('[data-v=sonido]');await p.click('text=Probar el sonido');
    }],
    'cuenta: valida, calcula el basal y queda guardada; borrar todo pide confirmar':[[day('A',ex('Remo'))],async p=>{
      const cuenta=async()=>{await p.click('[aria-label=Configuración]');await p.click('[data-v=cuenta]')};
      await cuenta();await p.fill('#pf-name','Beni <b>');await p.fill('#pf-height','999');await p.click('text="Guardar"');assert.ok(await p.isVisible('#pf-err'));
      await p.fill('#pf-height','1,75');await p.fill('#pf-weight','80,5');await p.fill('#pf-birth','1990-01-15');await p.selectOption('#pf-sex','hombre');await p.click('text="Guardar"');
      const t=await p.textContent('.facts');assert.match(t,/175 cm/);assert.match(t,/80,5 kg/);assert.match(t,/1\.\d{3}/);
      if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'c-cuenta.png')});
      await p.reload();await cuenta();assert.equal(await p.inputValue('#pf-name'),'Beni <b>');
      await p.click('text=Borrar todos mis datos');await p.click('#dlg [data-dlg=close]');assert.equal((await saved(p)).days.length,1);
      await p.click('text=Borrar todos mis datos');await p.click('#dlg [data-dlg=b0]');assert.ok(await p.isVisible('text=Crear mi rutina'));assert.equal((await saved(p)).profile.name,'');
    }],
    'diseño y alarmas se guardan; nada se desborda con letra muy grande':[[day('A',ex('Remo'),ex('Press inclinado con mancuernas'))],async p=>{
      const shot=n=>process.env.SHOTS&&p.screenshot({path:path.join(process.env.SHOTS,`c-${n}.png`)}),fits=async n=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'desborde en '+n);
      const sub=async v=>{await p.click('[aria-label=Configuración]');await p.click(`[data-v=${v}]`)};
      await p.click('[aria-label=Configuración]');assert.equal(await p.locator('.menu button').count(),6);await shot('menu');await sub('acerca');assert.match(await p.textContent('main'),/Versión \d+\.\d+/);await shot('acerca');
      await sub('alarmas');await p.click('[data-k=restAlarm][data-v=campana]');await shot('alarmas');await sub('sonido');await p.uncheck('#set-sound');await shot('sonido');
      await sub('diseno');await shot('diseno');await p.click('[data-v=verde]');await p.click('[data-v=claro]');await p.click('[data-v=enorme]');await shot('diseno-claro');
      await p.reload();assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(246, 241, 236)');
      const c=(await saved(p)).settings;assert.deepEqual([c.restAlarm,c.workAlarm,c.sound,c.color,c.text],['campana','fuerte',false,'verde','enorme']);
      await p.setViewportSize({width:320,height:568});
      for(const v of ['cuenta','sonido','diseno','alarmas','acerca']){await sub(v);await fits(v)}
      for(const v of ['hoy','rutina','desafios','coach','historial']){await p.click(`nav [data-v=${v}]`);await fits(v)}
      await p.setViewportSize({width:390,height:844});await p.click('nav [data-v=hoy]');await shot('hoy-claro');await p.click('text=Iniciar');await shot('serie-claro');await p.click('#clock');await shot('descanso-claro');await p.setViewportSize({width:320,height:568});await fits('entrenar');
    }],
    'todas las alarmas se oyen y no saturan':[[day('A',ex('Remo'))],async p=>{
      const r=await p.evaluate(async()=>{const m=await import('./js/sound.js'),out={};for(const [k,a] of Object.entries(m.ALARMS)){const c=new OfflineAudioContext(1,44100*3,44100);m.schedule(c,a.notes);const d=(await c.startRendering()).getChannelData(0);let e=0,top=0;for(const x of d){e+=x*x;top=Math.max(top,Math.abs(x))}out[k]=[+Math.sqrt(e/d.length).toFixed(2),+top.toFixed(2)]}return out});
      if(process.env.SHOTS)console.log(JSON.stringify(r));for(const [k,[rms,top]] of Object.entries(r))assert.ok(rms>.12&&top<=1.05,`${k} ${rms} ${top}`);
    }],
    'inicio: logros, avisos y recordatorios propios':[[day('A',ex('Remo')),day('B',ex('Curl'))],async p=>{
      await p.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k)),d=864e5,n=Date.now();s.history=[30,29,25,20,12,6].map(x=>({id:'h'+x,dayId:'A',dayName:'A',start:n-x*d,end:n-x*d+36e5,exercises:[{name:'Remo',done:[{reps:10,weight:20,at:1}]}]}));localStorage.setItem(k,JSON.stringify(s))},KEY);await p.reload();
      const t=await p.textContent('main');assert.match(t,/Llevas 6 días sin entrenar/);assert.match(t,/Guarda una copia/);assert.match(t,/Constancia/);assert.match(t,/Consejo del día./);
      await p.click('text=Agregar recordatorio');await p.fill('#note-text','<b>Codos</b> adentro');await p.click('[data-dlg=save]');await p.reload();assert.match(await p.textContent('.notes'),/<b>Codos<\/b> adentro/);
      if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'inicio.png'),fullPage:true});
      await p.setViewportSize({width:320,height:568});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.click('[aria-label^=Quitar]');assert.equal((await saved(p)).notes.length,0);
      await p.click('.notes .row:has-text("Guarda una copia") >> text=Ver');assert.equal(await p.textContent('h1'),'Cuenta');await Promise.all([p.waitForEvent('download'),p.click('text=Guardar una copia')]);
      await p.click('nav [data-v=hoy]');assert.doesNotMatch(await p.textContent('main'),/Guarda una copia/);await p.click('.wins');assert.equal(await p.textContent('h1'),'Desafíos');
    }],
    'notificaciones: se activan con la cuenta, se elige la hora y el aviso se escribe en el teléfono':[[],async()=>{
      const API='https://demo.supabase.test',old=cfg,cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},calls=[];cfg=`export const CLOUD={url:'${API}',key:'k'};`;
      const ctx=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await ctx.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>mal.push('avisos: '+e.message));
      try{
        await ctx.route(API+'/**',r=>{const q=r.request(),end=new URL(q.url()).pathname.split('/').pop();if(/aviso/.test(end)&&q.method()==='POST')calls.push([end,q.postDataJSON()]);r.fulfill({status:200,contentType:'application/json',headers:cors,body:end==='datos'||end==='por_revisar'||end==='vinculos'||end==='rutinas'?'[]':end==='token'?JSON.stringify({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u',email:'a@x.cl',user_metadata:{terms:TERMS}}}):'null'})});
        const origin=new URL(url).origin;await ctx.grantPermissions(['notifications'],{origin});
        await ctx.addInitScript(()=>{let sub=localStorage.sub?{endpoint:'https://web.push.apple.com/x'}:null;const mk=()=>({endpoint:'https://web.push.apple.com/x',unsubscribe:async()=>{sub=null;localStorage.removeItem('sub')}});if(sub)sub=mk();PushManager.prototype.subscribe=async o=>{window.llave=o.applicationServerKey.length;localStorage.sub=1;return sub=mk()};PushManager.prototype.getSubscription=async()=>sub;Object.defineProperty(Notification,'permission',{get:()=>'granted'});Notification.requestPermission=async()=>'granted'});
        await p.goto(url);await p.waitForSelector('#cover',{state:'detached'});await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>0));
        await p.click('[aria-label="Más opciones"]');await p.click('text=Seguir sin cuenta');await p.click('[aria-label=Configuración]');await p.click('[data-v=alarmas]');assert.match(await p.textContent('main'),/Entra con tu cuenta/);await p.click('text=Entrar o crear cuenta');
        await p.fill('#en-mail','a@x.cl');await p.fill('#en-pass','clave');await p.click('[type=submit]');await p.waitForSelector('text=Tus datos están en tu cuenta');await p.click('text=Crear mi rutina');await p.fill('#day-name','Pierna');await p.click('text=Agregar ejercicio');await p.fill('#ex-name','Sentadilla');await p.click('[data-dlg=save]');
        await p.click('[aria-label=Configuración]');await p.click('[data-v=alarmas]');await p.click('text=Activar notificaciones');await p.waitForSelector('#set-hour');assert.equal(await p.evaluate(()=>window.llave),65);
        const [n,a]=calls.at(-1);assert.equal(n,'guardar_aviso');assert.equal(a.p_endpoint,'https://web.push.apple.com/x');assert.equal(a.p_hora,18);assert.deepEqual(Object.keys(a.p_llave).sort(),['crv','d','kty','x','y']);assert.ok(a.p_tz);
        await p.selectOption('#set-hour','7');await p.waitForSelector('text=cerca de las 7:00');assert.equal(calls.at(-1)[1].p_hora,7);if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'avisos.png')});
        // al volver a abrir se registra solo, con la misma hora
        const before=calls.length;await p.reload();await p.waitForTimeout(500);assert.ok(calls.length>before);assert.equal(calls.at(-1)[1].p_hora,7);
        // Chromium sin ventana niega mostrar notificaciones: se lee lo que sw.js pediría mostrar.
        const sw=ctx.serviceWorkers()[0];assert.deepEqual(await sw.evaluate(()=>new Promise((ok,no)=>{self.registration.showNotification=async(t,o)=>ok([t,o.body]);self.dispatchEvent(new PushEvent('push'));setTimeout(()=>no(new Error('sin aviso')),2000)})),['Recuerda: hoy tienes entrenamiento','Te toca Pierna.']);
        // al dueño, el mismo aviso le cuenta lo que encontró Vigía; a los demás nunca se les pregunta
        const push=()=>sw.evaluate(()=>new Promise((ok,no)=>{self.consultas=0;self.fetch=async u=>{consultas++;return new Response(JSON.stringify({reciente:true,fallas:['La app abre']}))};self.registration.showNotification=async t=>ok([t,consultas]);self.dispatchEvent(new PushEvent('push'));setTimeout(()=>no(new Error('sin aviso')),3000)}));
        assert.deepEqual(await push(),['Recuerda: hoy tienes entrenamiento',0]);await p.evaluate(()=>{localStorage.setItem('gym-dueno','1')});await p.click('[data-v=hoy]');await p.click('text=Agregar recordatorio');await p.fill('#note-text','x');await p.click('[data-dlg=save]');await p.waitForTimeout(200);assert.deepEqual(await push(),['⚠️ 1•paso tiene un problema',1]);
        await p.click('[aria-label=Configuración]');await p.click('[data-v=cuenta]');await p.click('text=Cerrar sesión');await p.click('#dlg [data-dlg=b0]');await p.waitForSelector('h1 >> text=Entrar');assert.equal(calls.at(-1)[0],'quitar_aviso');
      }finally{cfg=old;await ctx.close()}
    }],
    'bicicleta de 20 minutos: se edita, se ve en minutos y se corrige':[[day('A',ex('Bicicleta',{unit:'secs',sets:1,reps:1200,target:'1200',weight:0}),ex('Remo'))],async p=>{
      assert.match(await p.textContent('.exs'),/1 × 20 min/);await p.click('nav [data-v=rutina]');await p.click('[data-act=openDay]');await p.click('.grow[data-act=editEx]');await p.fill('#ex-reps','1800');await p.click('[data-dlg=save]');assert.match(await p.textContent('.exs'),/1 × 30 min/);
      await p.click('nav [data-v=hoy]');await p.click('text=Iniciar');assert.equal(await p.textContent('#c-main'),'30:00');await p.click('[data-k=reps][data-d="-1"]');assert.equal(await p.inputValue('#in-reps'),'1740');
      await p.click('#clock');await p.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));s.session.work.start-=1e7;s.session.work.end-=1e7;localStorage.setItem(k,JSON.stringify(s))},KEY);await p.reload();
      await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).session.exercises[0].done.length===1,KEY);await p.click('text=← Anterior').catch(()=>{});await p.click('[data-act=editSet]');await p.fill('#set-reps','1500');await p.click('[data-dlg=save]');assert.match(await p.textContent('.sets'),/25 min/);
    }],
    'cuentas: crear, sincronizar entre dos teléfonos, borrar, cerrar sesión y profes':[[day('Mia',ex('Remo',{sets:1}))],async(p,ctx)=>{
      const API='https://demo.supabase.test',db={users:{},rows:{}},json=(r,status,b)=>r.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},body:b===undefined?'':JSON.stringify(b)});
      const session=u=>({access_token:'t-'+u.id,refresh_token:'r',expires_in:3600,user:u});let off=false;
      const server=async c=>{await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',headers:cab,body:`export const CLOUD={url:'${API}',key:'k'}`}));
        await c.route(API+'/**',async r=>{const q=r.request(),u=new URL(q.url()),b=q.postDataJSON?.();if(q.method()==='OPTIONS')return json(r,200);if(off)return r.abort();
          if(u.pathname.endsWith('/signup')){if(db.users[b.email])return json(r,422,{error_code:'user_already_exists'});const x=db.users[b.email]={id:'id'+Object.keys(db.users).length,email:b.email,user_metadata:b.data,pass:b.password};return json(r,200,session(x))}
          if(u.pathname.endsWith('/token')){const x=db.users[b.email];return x&&x.pass===b.password?json(r,200,session(x)):json(r,400,{error_code:'invalid_credentials'})}
          if(u.pathname.endsWith('/datos')){const id=q.headers().authorization.slice(9);if(q.method()==='GET')return json(r,200,db.rows[id]?[{estado:db.rows[id]}]:[]);assert.equal(b.user_id,id);db.rows[id]=b.estado;return json(r,201)}
          return json(r,200,{})})};
      const open=async q=>{q.setDefaultTimeout(5000);await q.goto(url);await q.waitForSelector('#cover',{state:'detached'})};
      const c1=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined,serviceWorkers:'block'});await server(c1);const a=await c1.newPage();a.on('pageerror',e=>mal.push('cuentas: '+e.message));await open(a);
      await a.evaluate(([k,d])=>localStorage.setItem(k,JSON.stringify({v:1,days:d,history:[],session:null,editedAt:5})),[KEY,[day('Mia',ex('Remo',{sets:1}))]]);await a.reload();
      assert.equal(await a.textContent('h1'),'Entrar');if(process.env.SHOTS)await a.screenshot({path:path.join(process.env.SHOTS,'ingreso.png')});
      await a.fill('#en-mail','ana@x.cl');await a.fill('#en-pass','nada');await a.click('[type=submit]');await a.waitForSelector('text=no coinciden');
      await a.click('[aria-label="Más opciones"]');if(process.env.SHOTS)await a.screenshot({path:path.join(process.env.SHOTS,'puntitos.png')});await a.click('#dlg [data-dlg=close]');
      await a.click('text=Crear cuenta');await a.fill('#en-name','Ana <i>');await a.fill('#en-mail','ana@x.cl');await a.fill('#en-pass','corta');await a.click('[type=submit]');assert.ok(await a.isVisible('#en-err'));
      await a.fill('#en-pass','claveLarga1');await a.click('[type=submit]');await a.waitForSelector('text=debes aceptar los términos');await a.click('text=Política de privacidad');await a.waitForSelector('text=Quién cuida tus datos');await a.click('[data-dlg=done]');assert.equal(await a.inputValue('#en-mail'),'ana@x.cl');await a.check('#en-terms');if(process.env.SHOTS)await a.screenshot({path:path.join(process.env.SHOTS,'n-crear.png')});await a.click('[type=submit]');await a.waitForSelector('.tour');for(let i=0;i<7;i++)await a.click('[data-dlg=next]');await a.click('text=¡A entrenar!');assert.ok(db.users['ana@x.cl'].user_metadata.terms);assert.equal(db.rows.id0.days[0].name,'Mia');assert.equal(db.rows.id0.profile.name,'Ana <i>');assert.ok(!('session' in db.rows.id0));
      await a.click('text=Iniciar');await a.click('#clock');await a.click('text=Guardar entrenamiento');await a.click('text=¡Vamos!');await a.waitForTimeout(3600);assert.equal(db.rows.id0.history.length,1);
      // segundo teléfono, con una rutina propia hecha sin cuenta
      const c2=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined,serviceWorkers:'block'});await server(c2);const q=await c2.newPage();await open(q);
      await q.click('[aria-label="Más opciones"]');await q.click('text=Seguir sin cuenta');await q.click('text=Probar con una rutina de ejemplo');await q.click('[aria-label=Configuración]');await q.click('[data-v=cuenta]');await q.click('text=Entrar o crear cuenta');
      await q.fill('#en-mail','ANA@x.cl');await q.fill('#en-pass','claveLarga1');await q.click('[type=submit]');await q.waitForSelector('text=Tus datos están en tu cuenta');assert.equal(db.rows.id0.days.length,4);
      await q.click('nav [data-v=historial]');await q.click('summary');await q.click('text=Borrar');await q.click('#dlg [data-dlg=b0]');await q.waitForTimeout(3600);assert.equal(db.rows.id0.history.length,0);
      await a.reload();await a.waitForTimeout(700);assert.equal((await saved(a)).history.length,0);assert.equal((await saved(a)).days.length,4);
      // sin internet avisa antes de perder nada; con internet cierra y limpia el teléfono
      await a.click('[aria-label=Configuración]');await a.click('[data-v=cuenta]');off=true;await a.click('text=Cerrar sesión');await a.waitForSelector('#dlg >> text=No hay conexión');await a.click('#dlg [data-dlg=close]');off=false;
      await a.click('text=Cerrar sesión');await a.waitForSelector('#dlg >> text=guardados en tu cuenta');await a.click('#dlg [data-dlg=b0]');await a.waitForSelector('h1 >> text=Entrar');assert.equal((await saved(a)).days.length,0);assert.equal(db.rows.id0.days.length,4);
      await a.click('[aria-label="Más opciones"]');await a.click('text=Soy profe');assert.ok(await a.isVisible('.badge'));await a.click('text=Crear cuenta');await a.fill('#en-name','Profe');await a.fill('#en-mail','p@x.cl');await a.fill('#en-pass','claveLarga1');await a.check('#en-terms');await a.click('[type=submit]');await a.click('text=Saltar');assert.equal(db.users['p@x.cl'].user_metadata.role,'profe');assert.equal(db.rows.id1.days.length,0);
      await c1.close();await c2.close();
      // sin servidor configurado, nada cambia
      await p.reload();assert.equal(await p.textContent('h1'),'Mia');
    }],
    'coach: datos, WhatsApp con progreso, pago seguro y quitar':[[day('A',ex('Remo',{sets:1}))],async p=>{
      await p.click('nav [data-v=coach]');await p.click('text=Agregar a mi coach');await p.fill('#co-name','Caro <b>');await p.fill('#co-phone','9 1234 5678');await p.fill('#co-price','$30.000 al mes');await p.fill('#co-link','javascript:alert(1)');await p.click('[data-dlg=save]');assert.ok(await p.isVisible('#co-err'));
      await p.fill('#co-link','mpago.la/abc');await p.click('[data-dlg=save]');assert.equal(await p.textContent('h1'),'Caro <b>');assert.equal(await p.getAttribute('a >> text=Pagar','href'),'https://mpago.la/abc');assert.equal(await p.getAttribute('a >> text=Escribirle','href'),'https://wa.me/56912345678');
      await p.click('nav [data-v=hoy]');await p.click('text=Iniciar');await p.click('#clock');await p.click('text=Guardar entrenamiento');await p.click('text=¡Vamos!');await p.click('nav [data-v=coach]');
      assert.match(decodeURIComponent(await p.getAttribute('a >> text=Mandar mi progreso','href')),/Remo: 10 × 20 kg/);if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'coach.png')});
      await p.reload();await p.click('nav [data-v=coach]');await p.click('text=Editar datos');assert.equal(await p.inputValue('#co-phone'),'+56912345678');await p.click('[data-dlg=save]');assert.equal((await saved(p)).coach.phone,'56912345678');
      await p.click('text=Editar datos');await p.click('text=Quitar coach');if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'coach0.png')});assert.ok(await p.isVisible('text=Agregar a mi coach'));
    }],
    'se actualiza sola, pero nunca en pleno entrenamiento':[[day('A',ex('Remo',{sets:1}))],async p=>{
      await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller);await p.reload();
      const mark=()=>p.evaluate(()=>{window.vieja=1}),old=()=>p.evaluate(()=>window.vieja===1),look=()=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
      await mark();await look();await p.waitForTimeout(1500);assert.ok(await old(),'recargó sin haber versión nueva');
      try{
        await p.click('text=Iniciar');nuevo='\n//2';await look();await p.waitForTimeout(2500);assert.ok(await old(),'recargó entrenando');
        await p.click('#clock');await p.click('text=Guardar entrenamiento');await p.waitForTimeout(1500);assert.ok(await old(),'recargó con el aviso abierto');
        await p.click('text=¡Vamos!');await p.waitForFunction(()=>window.vieja===undefined,null,{timeout:20000});assert.equal((await saved(p)).history.length,1);
        await p.evaluate(()=>localStorage.setItem('gym-version','0.1'));await p.reload();await p.waitForSelector('#toast >> text=se actualizó');
      }finally{nuevo=''}
    }],
    'profes: código, unirse, ver al alumno, mandar rutina y dejarlo':[[day('A',ex('Remo'))],async()=>{
      const API='https://demo.supabase.test',cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},db={users:{},datos:{},link:null,rut:null};
      const setup=async c=>{await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',headers:cab,body:`export const CLOUD={url:'${API}',key:'k'}`}));
        await c.route(API+'/**',async r=>{const q=r.request(),u=new URL(q.url()),m=q.method(),end=u.pathname.split('/').pop(),j=(b,st=200)=>r.fulfill({status:st,contentType:'application/json',headers:cors,body:b===undefined?'':JSON.stringify(b)});if(m==='OPTIONS')return j({});
          const b=q.postData()?q.postDataJSON():null,id=(q.headers().authorization??'').slice(9),me=Object.values(db.users).find(x=>x.id===id),ses=x=>({access_token:'t-'+x.id,refresh_token:'r',expires_in:3600,user:x});
          if(end==='signup'){const x=db.users[b.email]={id:'u'+Object.keys(db.users).length,email:b.email,user_metadata:b.data};return j(ses(x))}
          if(end==='user'){Object.assign(me.user_metadata,b.data);return j(me)}
          if(end==='datos'){if(m==='GET')return j(db.datos[id]?[{estado:db.datos[id]}]:[]);db.datos[id]=b.estado;return j(undefined,201)}
          if(end==='pedir_profe'){db.prof={user_id:id,nombre:b.p_nombre,acredita:b.p_acredita,codigo:'ABC234',estado:'pendiente',pedido:String(Math.random())};return j(undefined,204)}
          if(end==='profes')return j(db.prof?.user_id===id?[db.prof]:[]);
          if(end==='por_revisar')return j(me?.email==='d@x.cl'&&db.prof?.estado==='pendiente'?[{id:db.prof.user_id,nombre:db.prof.nombre,acredita:db.prof.acredita,correo:'c@x.cl',pedido:db.prof.pedido}]:[]);
          if(end==='resolver_profe'){if(b.p_pedido!==db.prof.pedido)return j(false);db.prof.estado=b.p_ok?'verificado':'rechazado';return j(true)}
          if(end==='eliminar_cuenta'){delete db.users[me.email];delete db.datos[id];return j(undefined,204)}
          if(end==='unirme'){if(b.p_codigo!=='ABC234'||db.prof?.estado!=='verificado')return j(null);db.link={alumno:id,profe:db.prof.user_id,profe_nombre:db.prof.nombre,alumno_nombre:b.p_nombre,comparte_perfil:b.p_perfil};return j(db.prof.nombre)}
          if(end==='mis_alumnos')return j(db.link?.profe===id?[{alumno:db.link.alumno,nombre:db.link.alumno_nombre,ultimo:db.datos[db.link.alumno]?.history.at(-1)?.end??null}]:[]);
          if(end==='fotos_alumnos')return j(db.link?.profe===id?[{alumno:db.link.alumno,foto:db.datos[db.link.alumno]?.profile?.photo},{alumno:'otro',foto:'x"><script>'}]:[]);if(end==='foto_profe')return j(db.link?.alumno===id?db.datos[db.link.profe]?.profile?.photo??null:null);
          if(end==='ver_alumno'){const d=db.datos[db.link?.alumno]??{};return j(db.link?{nombre:db.link.alumno_nombre,days:d.days??[],history:d.history??[],profile:db.link.comparte_perfil?{height:165,weight:60.5,age:'<b>',basal:1325}:null}:null)}
          if(end==='vinculos'){if(m==='GET')return j(db.link?.alumno===id?[db.link]:[]);if(m==='PATCH')Object.assign(db.link,b);if(m==='DELETE')db.link=db.rut=null;return j(undefined,204)}
          if(end==='rutinas'){if(m==='GET')return j(db.rut?.alumno===id?[db.rut]:[]);if(m==='POST')db.rut=b;if(m==='DELETE')db.rut=null;return j(undefined,201)}
          return j({})})};
      const nuevo1=async(name,mail,profe)=>{const c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined,serviceWorkers:'block'});await setup(c);const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>mal.push('profes: '+e.message));await p.goto(url);await p.waitForSelector('#cover',{state:'detached'});
        if(profe){await p.click('[aria-label="Más opciones"]');await p.click('text=Soy profe')}await p.click('text=Crear cuenta');await p.fill('#en-name',name);await p.fill('#en-mail',mail);await p.fill('#en-pass','claveLarga1');await p.check('#en-terms');await p.click('[type=submit]');await p.click('text=Saltar');return p};
      const shot=(p,n)=>process.env.SHOTS&&p.screenshot({path:path.join(process.env.SHOTS,`p-${n}.png`)}),fits=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const profe=await nuevo1('Caro <i>','c@x.cl',true);await profe.click('nav [data-v=coach]');await profe.click('text=Pedir verificación');await profe.fill('#at-proof','corto');await profe.click('[data-dlg=save]');assert.ok(await profe.isVisible('#at-err'));await profe.fill('#at-proof','Preparadora física <script>, INACAP 2020');await profe.click('[data-dlg=save]');await profe.waitForSelector('text=está en revisión');assert.doesNotMatch(await profe.textContent('main'),/ABC234/);await shot(profe,'revision');
      const dueno=await nuevo1('Dueño','d@x.cl');await dueno.click('text=Probar con una rutina de ejemplo');await dueno.waitForSelector('text=1 profe espera tu aprobación');await dueno.click('text=Revisar');assert.match(await dueno.textContent('main'),/Caro <i>[^]*c@x\.cl[^]*<script>/);await shot(dueno,'aprobar');db.prof.pedido='cambiada';await dueno.click('text="Aprobar"');await dueno.click('#dlg [data-dlg=b0]');await dueno.waitForSelector('text=La solicitud cambió');assert.equal(db.prof.estado,'pendiente');await dueno.waitForTimeout(200);await dueno.click('text="Aprobar"');await dueno.click('#dlg [data-dlg=b0]');await dueno.waitForSelector('text=Profe aprobado');
      await dueno.click('[aria-label=Configuración]');await dueno.click('[data-v=cuenta]');await dueno.click('text=Eliminar mi cuenta');await dueno.click('#dlg [data-dlg=b0]');await dueno.click('text=para siempre');await dueno.waitForSelector('text=Tu cuenta fue eliminada');assert.equal(db.users['d@x.cl'],undefined);assert.equal((await saved(dueno)).days.length,0);assert.equal(await dueno.textContent('h1'),'Entrar');await dueno.context().close();
      await profe.click('nav [data-v=hoy]');await profe.click('nav [data-v=coach]');await profe.waitForSelector('text=ABC234');await shot(profe,'vacio');
      const al=await nuevo1('Ana <b>','a@x.cl');await al.click('text=Probar con una rutina de ejemplo');await al.click('text=Iniciar');await al.click('#clock');await al.click('text=Terminar');await al.click('#dlg >> text=Guardar entrenamiento');await al.click('text=¡Vamos!');
      await al.setInputFiles('#f-face',path.join(root,'icons/icon-512.png'));await profe.setInputFiles('#f-face',path.join(root,'icons/icon-192.png'));await al.waitForSelector('.bar .face img');for(let i=0;i<60&&!db.datos[db.prof.user_id]?.profile?.photo;i++)await al.waitForTimeout(100);
      await al.click('nav [data-v=coach]');await al.click('text=Unirme con un código');assert.match(await al.textContent('#dlg'),/tu foto de perfil/);await al.fill('#jo-code','ZZZ999');await al.click('[data-dlg=save]');await al.waitForSelector('text=No encontré ese código');await al.fill('#jo-code','abc 234');await al.click('[data-dlg=save]');await al.waitForSelector('text=Tu profe en 1•paso');await al.waitForSelector('.panel .face img');assert.equal(await al.getAttribute('.panel .face img','src'),db.datos[db.prof.user_id].profile.photo);await shot(al,'alumno');
      await profe.click('nav [data-v=hoy]');await profe.click('nav [data-v=coach]');await profe.waitForSelector('.menu .face img');assert.equal(await profe.getAttribute('.menu .face img','src'),db.datos[db.link.alumno].profile.photo);await shot(profe,'lista');await profe.click('.menu >> text=Ana <b>');await profe.waitForSelector('text=Prefiere no compartir');assert.ok(await profe.isVisible('.who .face img'));assert.match(await profe.textContent('main'),/Entrenó hoy · 1 entrenamiento/);await shot(profe,'detalle');await fits(profe);
      await al.check('#set-share');await al.waitForTimeout(200);assert.equal(db.link.comparte_perfil,true);
      await profe.click('text=← Mis alumnos');await profe.click('.menu >> text=Ana <b>');await profe.waitForSelector('text=1.325');assert.match(await profe.textContent('.facts'),/60,5 kg/);assert.doesNotMatch(await profe.textContent('.facts'),/Edad/);await profe.click('text=Mandar una rutina');await profe.setInputFiles('#f-send',xl);await profe.waitForSelector('text=Rutina para');await profe.fill('#se-note','Dale <u>suave</u>');await profe.click('[data-dlg=send]');await profe.waitForSelector('text=Rutina enviada');assert.equal(db.rut.dias.length,1);
      await al.click('nav [data-v=hoy]');await al.reload();await al.waitForSelector('text=te mandó una rutina');await shot(al,'inicio');assert.match(await al.textContent('main'),/Dale <u>suave<\/u>/);await al.click('text=Ver la rutina');await al.click('text=Usar esta rutina');await al.waitForTimeout(300);assert.equal(db.rut,null);
      const s=await saved(al);assert.deepEqual(s.days.map(d=>d.name),['Martes <b>']);assert.equal(s.history.length,1);
      // algo raro en la rutina recibida no rompe la app
      db.rut={alumno:db.link.alumno,dias:[{name:5}],nota:'x'};await al.reload();await al.waitForTimeout(400);assert.doesNotMatch(await al.textContent('main'),/te mandó/);
      await al.click('[aria-label=Configuración]');await al.click('[data-v=cuenta]');assert.match(await al.textContent('main'),/Tu profe Caro <i> puede ver/);await al.click('nav [data-v=coach]');await al.click('text=Dejar a este profe');await al.click('#dlg [data-dlg=b0]');await al.waitForSelector('text=Unirme con un código');assert.equal(db.link,null);
      await profe.click('text=← Mis alumnos');await profe.waitForSelector('text=Comparte tu código');await profe.setViewportSize({width:320,height:568});await fits(profe);
      await al.click('[aria-label=Configuración]');await al.click('[data-v=cuenta]');await al.click('text=Soy profe');await al.waitForSelector('text=Ahora eres profe');await al.context().close();await profe.context().close();
    }],
    'dos cuentas en el mismo teléfono: nada de una termina en la otra':[[],async()=>{
      const API='https://demo.supabase.test',cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},st=n=>({v:1,days:[day(n,ex('Remo'))],history:[],editedAt:5}),db={A:st('DeA'),B:st('DeB')},cuenta=(id,until,role='alumno')=>({access:id,refresh:'r'+id,until,user:{id,email:id+'@x.cl',name:id,role,terms:TERMS}});
      let off=false,espera={};
      const abrir=async(me,state)=>{db.A=st('DeA');db.B=st('DeB');espera={};const c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined,serviceWorkers:'block'});await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',headers:cab,body:`export const CLOUD={url:'${API}',key:'k'}`}));
        await c.route(API+'/**',async r=>{const q=r.request(),u=new URL(q.url()),end=u.pathname.split('/').pop(),id=(q.headers().authorization??'').slice(7),j=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',headers:cors,body:x===undefined?'':JSON.stringify(x)}).catch(()=>{});if(q.method()==='OPTIONS')return j({});const d=q.postDataJSON?.();
          if(end==='token'){const n=u.search.includes('refresh')?d.refresh_token[1]:d.email[0].toUpperCase();await espera.token;return j({access_token:n,refresh_token:'r'+n,expires_in:3600,user:{id:n,email:n+'@x.cl',user_metadata:{name:n,role:'alumno',terms:TERMS}}})}
          if(end==='datos'){if(off)return r.abort();if(q.method()==='GET')return j([{estado:db[id]}]);db[d.user_id]=d.estado;return j(undefined,201)}
          if(end==='profes')return j([{codigo:'ABC234',estado:'verificado',nombre:'P',acredita:'x'}]);if(end==='mis_alumnos')return j([{alumno:'uno',nombre:'Uno',ultimo:null},{alumno:'dos',nombre:'Dos',ultimo:null}]);
          if(end==='ver_alumno'){const n=d.p_alumno;await espera[n];return j({nombre:n,days:[],history:[],profile:null})}
          return j(end==='logout'?undefined:[],end==='logout'?204:200)});
        const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>mal.push('dos cuentas: '+e.message));await p.goto(url);await p.evaluate(([k,s,m])=>{localStorage.setItem(k,JSON.stringify(s));if(m)localStorage.setItem('gym-cuenta',JSON.stringify(m));else localStorage.removeItem('gym-cuenta')},[KEY,state,me]);await p.reload();return p};
      const entrar=async(p,mail)=>{await p.fill('#en-mail',mail);await p.fill('#en-pass','claveLarga1');await p.click('[type=submit]')},nombres=x=>x.days.map(d=>d.name).join(),lejos=()=>Date.now()+36e5;
      const cerrar=async p=>{await p.click('[aria-label=Configuración]');await p.click('[data-v=cuenta]');await p.click('text=Cerrar sesión');await p.click('#dlg [data-dlg=b0]')};
      // otra pestaña seguía con la cuenta anterior
      const p1=await abrir(cuenta('A',lejos()),{...st('DeA'),owner:'A'}),p2=await p1.context().newPage();await p2.goto(url);await p2.waitForSelector('h1 >> text=DeA');
      await cerrar(p1);await entrar(p1,'b@x.cl');await p1.waitForSelector('text=Tus datos están en tu cuenta');await p2.evaluate(()=>dispatchEvent(new Event('online')));await p2.waitForTimeout(400);
      assert.equal(nombres(db.A),'DeA','pestaña vieja');assert.equal(nombres(db.B),'DeB','pestaña vieja');assert.equal(nombres(await saved(p1)),'DeB');await p1.context().close();
      // quedó lo de A en el teléfono, entra B sin buena señal y la app se vuelve a abrir
      off=true;const p3=await abrir(null,{...st('DeA'),owner:'A'});await entrar(p3,'b@x.cl');await p3.waitForSelector('text=Sin conexión');off=false;await p3.reload();await p3.waitForTimeout(400);
      assert.equal(nombres(db.B),'DeB','entrar sin señal');assert.equal(nombres(await saved(p3)),'DeB');await p3.context().close();
      // cerrar sesión mientras se renueva no la vuelve a abrir
      let ya;const p4=await abrir(cuenta('A',lejos()),{...st('DeA'),owner:'A'});await p4.waitForSelector('h1 >> text=DeA');espera.token=new Promise(r=>ya=r);
      await p4.evaluate(async()=>{const c=await import('./js/cloud.js'),now=Date.now;Date.now=()=>now()+36e5;c.pull().catch(()=>{});await c.signOut()});ya();await p4.waitForTimeout(300);
      assert.equal(await p4.evaluate(()=>localStorage.getItem('gym-cuenta')),null,'la sesión volvió a abrirse');await p4.context().close();
      // la respuesta atrasada de un alumno no reemplaza al que está en pantalla
      const p5=await abrir(cuenta('A',lejos(),'profe'),{...st('DeA'),owner:'A'});espera.uno=new Promise(r=>ya=r);await p5.click('nav [data-v=coach]');await p5.click('[data-id=uno]');await p5.click('text=← Mis alumnos');await p5.click('[data-id=dos]');await p5.waitForSelector('h1 >> text=dos');ya();await p5.waitForTimeout(300);
      await p5.click('text=Mandar una rutina');assert.match(await p5.textContent('#dlg h2'),/a dos$/);await p5.context().close();
    }],
    'tutorial, términos y enlaces de los correos':[[],async p=>{
      await p.click('text=Ver cómo se usa');await p.setViewportSize({width:320,height:568});for(let i=0;i<8;i++){assert.ok(await p.evaluate(()=>{const d=document.querySelector('#dlg');return d.scrollWidth<=d.clientWidth+1}));if(i===3&&process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'n-tour.png')});await p.click('[data-dlg=next]')}assert.ok(!await p.isVisible('#dlg'));
      await p.click('[aria-label=Configuración]');await p.click('text=Cómo se usa');await p.click('text=Saltar');await p.click('[data-v=acerca]');await p.click('text=Términos y condiciones');assert.match(await p.textContent('#dlg'),/no es un servicio médico/);if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'n-legal.png')});await p.click('[data-dlg=done]');
      const c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined,serviceWorkers:'block'});await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:"export const CLOUD={url:'https://demo.supabase.test',key:'k'}"}));
      for(const [h,t] of [['#access_token=x&type=signup','¡Correo confirmado!'],['#error=access_denied&error_code=otp_expired','El enlace venció'],['#access_token=x&type=recovery','Nueva contraseña']]){const q=await c.newPage();q.setDefaultTimeout(5000);await q.goto(url+h);await q.waitForSelector(`text=${t}`);assert.equal(new URL(q.url()).hash,'');await q.close()}await c.close();
    }],
    'inicio: saludo corto, primeros pasos, dos columnas y noticias del dueño':[[],async()=>{
      const API='https://demo.supabase.test',cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};let list=[{id:'n1',titulo:'Vieja <b>',texto:'Hola <i>todos</i>',creado:'2026-12-30T12:00:00Z'}],dueno=false;
      const c=await b.newContext({viewport:{width:1194,height:834},serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>mal.push('inicio: '+e.message));
      await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',headers:cab,body:`export const CLOUD={url:'${API}',key:'k'}`}));
      await c.route(API+'/**',r=>{const q=r.request(),e=new URL(q.url()).pathname.split('/').pop(),j=x=>r.fulfill({status:200,contentType:'application/json',headers:cors,body:JSON.stringify(x)});if(q.method()==='OPTIONS')return j({});const d=q.postData()?q.postDataJSON():null;
        if(e==='noticias')return j(list);if(e==='soy_dueno')return j(dueno);if(e==='publicar_noticia'){list=[{id:'n2',titulo:d.p_titulo,texto:d.p_texto,creado:new Date().toISOString()},...list];return j(null)}if(e==='borrar_noticia'){list=list.filter(n=>n.id!==d.p_id);return j(null)}
        if(e==='token')return j({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u',email:'a@x.cl',user_metadata:{terms:TERMS,name:'x'}}});return j([])});
      const shot=n=>process.env.SHOTS&&p.screenshot({path:path.join(process.env.SHOTS,`h-${n}.png`)}),side=()=>p.evaluate(()=>{const a=document.querySelector('.first').getBoundingClientRect(),b=document.querySelector('.side').getBoundingClientRect();return b.left>=a.right&&Math.abs(b.top-a.top)<30}),fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.goto(url);await p.waitForSelector('#cover',{state:'detached'});await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({v:1,days:[],history:[],session:null,profile:{name:'benjamin enrique rubio'}})),KEY);await p.reload();
      await p.click('[aria-label="Más opciones"]');await p.click('text=Seguir sin cuenta');await p.waitForSelector('text=Vieja <b>');assert.equal(await p.textContent('h1'),'Hola, Benjamin');assert.ok(await side());assert.match(await p.textContent('.side'),/Consejo del día[^]*Primeros pasos[^]*Crea tu cuenta[^]*Hola <i>todos<\/i>[^]*Nuevo en 1•paso/);assert.ok(!await p.isVisible('text=Publicar una noticia'));await shot('vacio-ipad');
      dueno=true;await p.click('.steps-list >> text=Crea tu cuenta');await p.fill('#en-mail','a@x.cl');await p.fill('#en-pass','clave');await p.click('[type=submit]');await p.click('text=Publicar una noticia');await p.click('[data-dlg=save]');assert.ok(await p.isVisible('#nw-err'));await p.fill('#nw-title','¡Feliz 2027!');await p.fill('#nw-text','A entrenar\ncon todo');await p.click('[data-dlg=save]');await p.waitForSelector('article >> text=¡Feliz 2027!');
      await p.click('.news-list [data-id=n1]');await p.click('#dlg [data-dlg=b0]');await p.waitForSelector('text=Vieja <b>',{state:'detached'});
      await p.click('.steps-list >> text=Completa tus datos');assert.equal(await p.textContent('h1'),'Cuenta');await p.click('nav [data-v=hoy]');await p.click('text=Probar con una rutina de ejemplo');assert.ok(await side());await shot('rutina-ipad');await fits();
      await p.setViewportSize({width:390,height:844});assert.ok(!await side());await fits();if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'h-iphone.png'),fullPage:true});await p.setViewportSize({width:320,height:568});await fits();
      const order=await p.evaluate(()=>['.first','.side','.rest-of'].map(x=>document.querySelector(x).getBoundingClientRect().top));assert.deepEqual(order,[...order].sort((a,b)=>a-b));await c.close();
    }],
    'cuenta activa: marcada sigue abierta; sin marcar pide la clave al volver y no pierde nada':[[],async()=>{
      const API='https://demo.supabase.test',cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};let row=null;
      const c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined,serviceWorkers:'block'});
      await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',headers:cab,body:`export const CLOUD={url:'${API}',key:'k'}`}));
      await c.route(API+'/**',r=>{const q=r.request(),e=new URL(q.url()).pathname.split('/').pop(),j=x=>r.fulfill({status:200,contentType:'application/json',headers:cors,body:JSON.stringify(x)});if(q.method()==='OPTIONS')return j({});
        if(e==='token')return j({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u',email:'a@x.cl',user_metadata:{terms:TERMS}}});if(e==='datos'){if(q.method()==='GET')return j(row?[{estado:row}]:[]);row=q.postDataJSON().estado;return j(null)}return j([])});
      // una pestaña nueva equivale a abrir la app de nuevo: no hereda sessionStorage
      const open=async()=>{const q=await c.newPage();q.setDefaultTimeout(5000);q.on('pageerror',e=>mal.push('activa: '+e.message));await q.goto(url);await q.waitForSelector('#cover',{state:'detached'});return q};
      const enter=async(q,stay)=>{await q.fill('#en-mail','a@x.cl');await q.fill('#en-pass','clave');await q.setChecked('#en-stay',stay);await q.click('[type=submit]');await q.waitForSelector('#en-mail',{state:'detached'})};
      let q=await open();assert.ok(await q.isChecked('#en-stay'));if(process.env.SHOTS)await q.screenshot({path:path.join(process.env.SHOTS,'activa.png'),fullPage:true});
      await enter(q,true);await q.click('text=Probar con una rutina de ejemplo');await q.close();q=await open();assert.ok(!await q.isVisible('#en-mail'),'marcada: sigue abierta');
      await q.click('[aria-label=Configuración]');await q.click('[data-v=cuenta]');await q.click('text=Cerrar sesión');await q.click('#dlg [data-dlg=b0]');await enter(q,false);
      const days=()=>q.evaluate(k=>JSON.parse(localStorage.getItem(k)).days.length,KEY),_=await q.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).days.length>0,KEY),n=await days();assert.ok(n); // los datos bajan un instante después de entrar
      await q.reload();assert.ok(!await q.isVisible('#en-mail'),'recargar no la cierra');assert.equal(await q.evaluate(()=>localStorage.getItem('gym-cuenta')),null);
      await q.click('nav [data-v=hoy]');await q.click('text=Iniciar');await q.close();q=await open();assert.ok(await q.isVisible('#clock'),'en pleno entrenamiento no pide la clave');
      await q.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));s.session=null;localStorage.setItem(k,JSON.stringify(s))},KEY);await q.close();q=await open();
      assert.ok(await q.isVisible('#en-mail'),'pide la clave');assert.ok(!await q.isVisible('nav'));assert.ok(!await q.isChecked('#en-stay'));assert.equal(await days(),n,'no borra nada');
      await enter(q,false);assert.equal(await days(),n);await q.close();q=await open();
      await q.click('[aria-label="Más opciones"]');await q.click('text=Seguir sin cuenta');assert.equal(await days(),n,'antes de borrar pregunta');await q.click('#dlg [data-dlg=b0]');await q.waitForSelector('text=Crear mi rutina');assert.equal(await days(),0);await c.close();
    }],
    'Android instalado: alarma del teléfono, avisos sin cuenta, compartir y atrás':[[],async()=>{
      const c=await b.newContext({...devices['Pixel 7'],defaultBrowserType:undefined,serviceWorkers:'block',bypassCSP:true}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>mal.push('android: '+e.message));
      await c.route('https://1-paso.vercel.app/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"version":"99.0.0"}'}));
      await c.addInitScript(()=>{window.llamadas=[];const P=n=>new Proxy({},{get:(_,m)=>async(a,f)=>{llamadas.push([n+'.'+m,m==='addListener'?a:a&&JSON.parse(JSON.stringify(a))]);if(m==='addListener')window.atras=f;return {listo:true,uri:'file:///x'}}});window.Capacitor={isNativePlatform:()=>true,Plugins:{Paso:P('Paso'),App:P('App'),Share:P('Share'),Filesystem:P('Filesystem')}}});
      const calls=n=>p.evaluate(n=>llamadas.filter(x=>x[0]===n).map(x=>x[1]),n),last=async n=>(await calls(n)).at(-1);
      await p.goto(url);await p.waitForSelector('#cover',{state:'detached'});await p.waitForSelector('text=Hay una versión nueva: 99.0.0');assert.ok(!await p.isVisible('text=Instalar 1•paso'));assert.match(await p.getAttribute('a.link','href'),/descargas\/1-paso\.apk$/);
      await p.click('text=Descargar plantilla');await p.waitForFunction(()=>llamadas.some(x=>x[0]==='Share.share'));const f=await last('Filesystem.writeFile');assert.match(f.path,/xlsx$/);assert.match(f.data,/^UEs/);
      await p.click('text=Probar con una rutina de ejemplo');await p.click('text=Iniciar');assert.deepEqual(await last('Paso.pantalla'),{on:true});assert.ok((await calls('Paso.permiso')).length);
      await p.click('#clock');const a=await last('Paso.alarma'),s=await saved(p);assert.equal(a.at,s.session.restEnd);assert.equal(a.title,'Terminó el descanso');assert.equal(a.sound,'fuerte');
      await p.waitForTimeout(850);await p.click('#clock');await p.waitForFunction(()=>llamadas.some(x=>x[0]==='Paso.quitarAlarma')); // saltó el descanso
      await p.evaluate(()=>atras({canGoBack:true}));await p.waitForSelector('text=Entrenamiento en curso');assert.deepEqual(await last('Paso.pantalla'),{on:false});await p.evaluate(()=>atras({canGoBack:false}));assert.equal((await calls('App.minimizeApp')).length,1);
      await p.click('[aria-label=Configuración]');await p.click('[data-v=alarmas]');await p.click('text=Activar notificaciones');await p.waitForSelector('#set-hour');assert.equal((await last('Paso.diarios')).lista.length,14);
      await p.selectOption('#set-hour','7');await p.waitForFunction(()=>new Date(llamadas.filter(x=>x[0]==='Paso.diarios').at(-1)[1].lista[0].at).getHours()===7);await p.click('text=Probar una notificación');await p.waitForFunction(()=>llamadas.some(x=>x[0]==='Paso.mostrar'));
      await p.click('text=Desactivar');await p.waitForFunction(()=>llamadas.filter(x=>x[0]==='Paso.diarios').at(-1)[1].lista.length===0);await c.close();
    }],
    'confirmar el correo: pantalla clara, se recuerda, reenvía y entra solo al volver':[[],async()=>{
      const API='https://demo.supabase.test',cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};let ok=false,sent=0,taken=false;
      const c=await b.newContext({...devices['Pixel 7'],defaultBrowserType:undefined,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>mal.push('confirmar: '+e.message));
      await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',headers:cab,body:`export const CLOUD={url:'${API}',key:'k'}`}));
      await c.route(API+'/**',r=>{const q=r.request(),e=new URL(q.url()).pathname.split('/').pop(),j=(x,status=200)=>r.fulfill({status,contentType:'application/json',headers:cors,body:JSON.stringify(x)});if(q.method()==='OPTIONS')return j({});
        if(e==='signup')return j({id:'u',email:'ana@x.cl',identities:taken?[]:[{}]});if(e==='resend'){sent++;return j({})}if(e==='token')return ok?j({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u',email:'ana@x.cl',user_metadata:{terms:TERMS,name:'Ana'}}}):j({error_code:'email_not_confirmed'},400);return j([])});
      const create=async()=>{await p.click('text=Crear cuenta');await p.fill('#en-name','Ana');await p.fill('#en-mail','ana@x.cl');await p.fill('#en-pass','clave-larga');await p.check('#en-terms');await p.click('[type=submit]')};
      await p.goto(url);await p.waitForSelector('#cover',{state:'detached'});taken=true;await create();await p.waitForSelector('text=Ese correo ya tiene cuenta');taken=false;await p.click('[type=submit]');
      await p.waitForSelector('h1 >> text=Falta un paso');assert.match(await p.textContent('main'),/ana@x\.cl[^]*Spam/);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'confirmar.png')});
      await p.click('text=Mandar de nuevo');await p.waitForSelector('text=Mensaje enviado de nuevo');assert.equal(sent,1);await p.click('text=Ya confirmé, entrar');await p.waitForSelector('text=Todavía no aparece confirmado');
      assert.ok(!await p.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}).includes('clave-larga')),'no guarda la contraseña');
      await p.reload();await p.waitForSelector('h1 >> text=Falta un paso');await p.click('text=Ya confirmé, entrar');assert.equal(await p.inputValue('#en-mail'),'ana@x.cl');await p.fill('#en-pass','clave-larga');await p.click('[type=submit]');await p.waitForSelector('h1 >> text=Falta un paso');
      ok=true;await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForSelector('.entry',{state:'detached'});assert.equal(await p.evaluate(()=>localStorage.getItem('gym-por-confirmar')),null);await c.close();
    }],
    'foto de perfil: se recorta, se ve arriba, no borra lo escrito y se puede quitar':[[],async p=>{
      await p.click('[aria-label="Mi perfil"]');assert.equal(await p.textContent('h1'),'Cuenta');await p.fill('#pf-name','benja');await p.setInputFiles('#f-face',path.join(root,'icons/icon-512.png'));await p.waitForSelector('#face-box img');
      assert.equal(await p.inputValue('#pf-name'),'benja','no borra lo escrito');const ph=(await saved(p)).profile.photo;assert.match(ph,/^data:image\/jpeg/);assert.ok(ph.length<60000);assert.deepEqual(await p.$eval('.bar .face img',i=>i.decode().then(()=>[i.naturalWidth,i.naturalHeight])),[256,256]);
      if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'perfil.png')});await p.click('[data-act=saveProfile]');assert.equal((await saved(p)).profile.photo,ph,'guardar los datos no pierde la foto');
      await p.reload();assert.ok(await p.isVisible('.bar .face img'));await p.setInputFiles('#f-face',{name:'x.jpg',mimeType:'image/jpeg',buffer:Buffer.from('nada')});await p.waitForSelector('text=No pude leer esa imagen');assert.equal((await saved(p)).profile.photo,ph);
      await p.setViewportSize({width:320,height:568});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.click('[aria-label="Mi perfil"]');await p.click('text=Quitar foto');await p.click('#dlg [data-dlg=b0]');assert.equal((await saved(p)).profile.photo,'');assert.equal(await p.textContent('.bar .face'),'B');
    }],
    'instalar en iPhone: bienvenida antes de entrar, con los pasos de cada navegador':[[],async()=>{
      const S='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ',open=async(ua,o={},init)=>{const c=await b.newContext({...devices['iPhone 13'],userAgent:S+ua,defaultBrowserType:undefined,serviceWorkers:'block',nueva:true,permissions:['clipboard-read','clipboard-write'],...o});if(init)await c.addInitScript(init);const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>mal.push('instalar: '+e.message));await p.goto(url);await p.waitForSelector('#cover',{state:'detached'});return p};
      const shot=(p,n)=>process.env.SHOTS&&p.screenshot({path:path.join(process.env.SHOTS,`i-${n}.png`)}),fits=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)),main=p=>p.textContent('main');
      let p=await open('Version/27.2 Mobile/15E148 Safari/604.1');assert.equal(await p.textContent('h1'),'Instálala en tu iPhone');assert.match(await main(p),/···[^]*Compartir[^]*Agregar a pantalla de inicio[^]*Agregar/);assert.ok(!await p.isVisible('nav'));await shot(p,'nuevo');await p.setViewportSize({width:320,height:568});await fits(p);
      await p.click('text=Ahora no');assert.ok(!await p.isVisible('text=Instálala en tu'));await p.reload();assert.ok(!await p.isVisible('text=Instálala en tu'),'no insiste');await p.context().close();
      p=await open('Version/17.5 Mobile/15E148 Safari/604.1');assert.match(await main(p),/abajo al centro/);assert.doesNotMatch(await main(p),/···/);await p.context().close();
      p=await open('CriOS/140.0 Mobile/15E148 Safari/604.1');assert.match(await main(p),/barra de direcciones o en el menú/);await p.context().close();
      p=await open('Mobile/15E148 Instagram 300.0');assert.match(await main(p),/dentro de otra app[^]*Safari/);await p.click('text=Copiar el enlace');await p.waitForSelector('text=Enlace copiado');assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),url);await shot(p,'otra-app');await p.context().close();
      p=await open('Version/27.2 Mobile/15E148 Safari/604.1',{},()=>Object.defineProperty(navigator,'standalone',{value:true}));assert.ok(!await p.isVisible('text=Instálala en tu'),'ya instalada');await p.context().close();
      p=await open('Version/27.2 Mobile/15E148 Safari/604.1',{},k=>localStorage.setItem('gym-registro-v1',JSON.stringify({v:1,days:[{id:'a',name:'A',weekday:null,exercises:[]}],history:[],session:null})));assert.ok(!await p.isVisible('text=Instálala en tu'),'quien ya la usa no la ve');await p.context().close();
    }],
    'cómo se hace: animación, consejos, guardado para usar sin señal y dibujo si falta':[[day('A',ex('Sentadilla'),ex('Prensa de piernas'),ex('Bicho muerto'),ex('Invento raro'))],async p=>{
      await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller);
      assert.match(await p.getAttribute('.exs .clip','src'),/squat-p\.webp$/);await p.click('[aria-label="Cómo se hace Sentadilla"]');assert.match(await p.textContent('#dlg'),/Trabaja: Cuádriceps y glúteos[^]*pecho arriba[^]*No despegues los talones/);
      await p.waitForFunction(()=>{const i=document.querySelector('#dlg img.clip');return i?.complete&&i.naturalWidth===540&&/squat\.webp\?/.test(i.src)});if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'como.png')});await p.click('text=Entendido');
      await p.click('[aria-label="Cómo se hace Bicho muerto"]');assert.ok(await p.isVisible('#dlg svg.fig'));await p.click('text=Entendido');await p.click('[aria-label="Cómo se hace Invento raro"]');assert.match(await p.textContent('#dlg'),/Pídele a tu profe/);await p.click('text=Entendido');
      await p.waitForFunction(()=>caches.open('anim-1').then(c=>c.keys()).then(k=>k.length===2),null,{timeout:15000}); // la rutina completa queda guardada sola
      await p.click('text=Iniciar');await p.waitForSelector('.train .clip');if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'como-serie.png')});await p.click('text=Cómo se hace');assert.match(await p.textContent('#dlg'),/talones/);await p.click('text=Entendido');
      await p.setViewportSize({width:320,height:568});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.evaluate(()=>{const i=document.querySelector('.train .clip');i.src='anim/no-existe.webp?1'});await p.waitForSelector('.train svg.fig');
    }],
  };
  const mal=[];
  const todos=Object.entries(casos),mios=todos.filter(([n],i)=>process.env.SOLO?new RegExp(process.env.SOLO).test(n):i%(PARTES-1)===parte-1); // SOLO=texto PARTE=1 corre solo esos casos
  for(const [name,[days,fn]] of mios){
    const ctx=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await ctx.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>mal.push(`${name}: ${e.message}`));
    await p.goto(url);await p.evaluate(([k,days])=>localStorage.setItem(k,JSON.stringify({v:1,days,history:[],session:null})),[KEY,days]);await p.reload();
    try{await fn(p,ctx)}catch(e){mal.push(`${name}: ${e.message.split('\n').slice(0,4).join(' ')}`)}
    await ctx.close();
  }
  assert.equal(mal.join('\n'),'');console.log(`parte ${parte} OK · ${mios.length} de ${todos.length} casos`);
}
(async()=>{
  if(parte===null){
    const codes=await Promise.all(Array.from({length:PARTES},(_,i)=>new Promise(ok=>spawn(process.execPath,[__filename],{stdio:'inherit',env:{...process.env,SHOTS:out,PARTE:i}}).on('exit',c=>ok(c??1)))));
    if(codes.some(c=>c)) process.exit(1);
    return console.log('e2e OK · pantallas en',out);
  }
  await new Promise(r=>srv.listen(0,r)); const url=`http://localhost:${srv.address().port}/`;
  const xl=path.join(out,`rutina-${parte}.xlsx`);
  execFileSync('python3',['-c',`
import openpyxl,datetime
w=openpyxl.Workbook();s=w.active;s.title='Mi rutina'
for r in [['Día','Ejercicio','Series','Reps','Peso','Descanso'],['Martes <b>','Sentadilla',2,'8-12',62.5,1],[None,'Curl de bíceps',1,10,'12,5',datetime.time(0,1,30)],['Jueves','Remo',3,datetime.date(2026,8,12),40,60]]: s.append(r)
s.merge_cells('A2:A3');w.save(r'${xl}')`]);
  const b=sinBienvenida(await chromium.launch());
  if(parte){await regresiones(b,url,xl);await b.close();srv.closeAllConnections();srv.close();return}
  const ctx=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined,acceptDownloads:true}),p=await ctx.newPage(),errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  let n=0;const shot=async s=>{assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'desborde en '+s);await p.screenshot({path:path.join(out,`${++n}-${s}.png`)})};
  await p.goto(url);assert.ok(await p.isVisible('#cover svg'));await p.waitForTimeout(500);await shot('portada-inicio');await p.waitForTimeout(1300);await shot('portada');
  await p.waitForSelector('#cover',{state:'detached'});assert.ok(await p.$eval('.logo',i=>i.complete&&i.naturalWidth>0),'el logo no cargó');await p.reload();assert.ok(!await p.isVisible('#cover'));await shot('vacio');
  // crear a mano
  await p.click('text=Crear mi rutina');await p.fill('#day-name','Pecho');await p.click('text=Agregar ejercicio');
  await p.fill('#ex-name','Press de banca');await p.fill('#ex-weight','12,5');await p.fill('#ex-sets','0');await p.click('[data-dlg=save]');
  assert.ok(await p.isVisible('#ex-err'));await p.fill('#ex-sets','2');await shot('ejercicio');
  await p.setInputFiles('#f-photo',path.join(root,'icons/icon-512.png'));await p.waitForSelector('#ex-pic img');await p.click('[data-dlg=save]');
  await p.waitForSelector('.exs img');await shot('dia');
  // excel
  await p.click('text=← Rutina');await p.setInputFiles('#f-xlsx',xl);await p.waitForSelector('text=Así quedó tu rutina');
  const t=await p.textContent('#dlg');assert.match(t,/Fila 4.*fecha/);assert.match(t,/Martes <b>/);assert.match(t,/12,5 kg · descanso 01:30/);await shot('importar');
  await p.click('text=Agregar a mi rutina');await shot('rutina');
  // fórmula sin valor calculado: celda vacía, no cero
  const xf=path.join(out,'formula.xlsx');execFileSync('python3',['-c',`import openpyxl;w=openpyxl.Workbook();s=w.active;s.append(['Ejercicio','Series','Reps','Descanso']);s.append(['Remo',3,10,'=60*2']);w.save(r'${xf}')`]);
  await p.setInputFiles('#f-xlsx',xf);await p.waitForSelector('text=1 día, 1 ejercicio');assert.match(await p.textContent('#dlg'),/descanso 01:30/);await p.click('#dlg [data-dlg=close]');
  // plantilla: se puede volver a importar y openpyxl la abre
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('text=Descargar plantilla')]);const tp=path.join(out,'plantilla.xlsx');await dl.saveAs(tp);
  assert.match(execFileSync('python3',['-c',`import openpyxl;s=openpyxl.load_workbook(r'${tp}').active;print(s.max_row,s['B2'].value)`]).toString(),/11 Press de banca/);
  await p.setInputFiles('#f-xlsx',tp);await p.waitForSelector('text=3 días, 10 ejercicios');await p.click('#dlg [data-dlg=close]');
  // entrenar
  await p.click('nav >> text=Inicio');await p.click('.chips >> text=Martes');await shot('hoy');await p.click('text=Iniciar');
  await p.fill('#in-reps','9');await p.fill('#in-weight','65,5');await shot('serie');await p.click('#clock');await p.click('#clock');
  assert.equal(await p.textContent('.sets button'),'1. 9 × 65,5 kg');assert.equal(await p.locator('[data-act=editSet]').count(),1);
  await p.waitForFunction(()=>document.querySelector('#c-main').textContent==='2/2');
  for(let i=0;i<6;i++)await p.click('[data-k=rest][data-d="1"]');await p.waitForTimeout(850);await p.click('#clock');
  assert.ok(await p.$('.clock.rest'));await shot('descanso');
  await p.reload();const left=await p.textContent('#c-main');assert.match(left,/^01:(2|3)\d$/,left); // retoma el descanso
  await p.waitForTimeout(850);
  await p.click('#clock');assert.match(await p.textContent('h1'),/Curl/);await p.waitForTimeout(850);await p.click('#clock');
  await shot('completo');await p.click('text=Guardar entrenamiento');assert.match(await p.textContent('#dlg'),/Constancia1 entrenamiento(?!s)/);await p.waitForTimeout(800);await shot('medalla');await p.click('text=¡Vamos!');await p.click('nav >> text=Desafíos');assert.match(await p.textContent('main'),/1 de 2/);await shot('desafios');await p.click('nav >> text=Historial');await p.click('summary');assert.match(await p.textContent('main'),/3 series/);await shot('historial');
  // copia
  const [d2]=await Promise.all([p.waitForEvent('download'),p.click('[aria-label=Configuración]').then(()=>p.click('[data-v=cuenta]').then(()=>p.click('text=Guardar una copia')))]);const bk=path.join(out,'copia.json');await d2.saveAs(bk);
  assert.equal(Object.keys(JSON.parse(fs.readFileSync(bk)).photos).length,1);
  await p.evaluate(()=>localStorage.clear());await p.reload();assert.ok(await p.isVisible('text=Crear mi rutina'));
  await p.click('nav >> text=Historial');await p.setInputFiles('#f-backup',bk);await p.click('text=Reemplazar todo');await p.click('.chips >> text=Pecho');await p.waitForSelector('.exs img');
  // sin conexión
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(500);srv.closeAllConnections();srv.close();
  await p.reload();await p.waitForSelector('h1');assert.ok(await p.isVisible('nav'));
  assert.deepEqual(errs,[]);console.log('parte 0 OK ·',n,'pantallas');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
