// Recorre la app instalada en un Android virtual: entrar, entrenar, atrás y alarma con la pantalla bloqueada.
const {_android}=require('playwright-core'),{execSync}=require('child_process'),assert=require('assert'),fs=require('fs');
const PKG='cl.unpaso.app',out=__dirname+'/salida/',sh=c=>execSync('adb shell '+JSON.stringify(c),{encoding:'utf8',maxBuffer:1e8}),wait=ms=>new Promise(r=>setTimeout(r,ms));
let n=0;const shot=s=>fs.writeFileSync(`${out}${++n}-${s}.png`,execSync('adb exec-out screencap -p',{maxBuffer:1e8}));
const until=async(f,ms,msg)=>{const end=Date.now()+ms;for(;;){const v=await f();if(v)return v;if(Date.now()>end)throw new Error(msg);await wait(500)}};
const notes=()=>sh('dumpsys notification --noredact').split('NotificationRecord(').filter(x=>x.includes('pkg='+PKG)||x.startsWith('0x')&&x.includes(PKG));
const ok=t=>console.log('ok',t);
const vida=setTimeout(()=>{console.log('FALLA: pasaron 6 minutos');try{shot('tiempo')}catch{}process.exit(1)},360000);process.on('exit',c=>console.log('fin',c));
(async()=>{
  // La tienda se actualiza sola en un teléfono recién encendido y lo deja lento: se apaga y se espera a que se calme.
  for(const c of ['pm disable-user --user 0 com.android.vending','settings put global hide_error_dialogs 1'])try{sh(c)}catch{}execSync('adb wait-for-device');await wait(25000);
  execSync('adb install -r -g android/app/build/outputs/apk/release/app-release.apk');sh('input keyevent 82');sh(`am start -W -n ${PKG}/.MainActivity`);
  ok('instalada y abierta');await wait(4000);shot('abre');
  const [d]=await _android.devices();ok('teléfono '+d?.model());d.setDefaultTimeout(60000);const wv=await d.webView({pkg:PKG}),p=await wv.page();ok('conectado');p.setDefaultTimeout(20000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
  console.log(sh('dumpsys webviewupdate').match(/Current WebView package.*/)?.[0]);
  await p.waitForSelector('#en-mail',{timeout:60000});await wait(1500);shot('entrar');
  await p.click('[aria-label="Más opciones"]');await p.click('text=Seguir sin cuenta');await p.click('text=Probar con una rutina de ejemplo');await wait(600);shot('inicio');
  assert.ok(!await p.isVisible('text=Instalar 1•paso'));assert.equal(await p.evaluate(()=>Capacitor.isNativePlatform()),true);ok('reconoce que está instalada');
  await p.click('text=Iniciar');await p.waitForSelector('#clock');await p.fill('#in-rest','20');await p.click('h1');
  await until(()=>/KEEP_SCREEN_ON/.test(sh('dumpsys window windows | grep -A12 '+PKG)),8000,'la pantalla no queda encendida');ok('pantalla encendida al entrenar');
  await p.click('#clock');await wait(800);shot('descanso');
  assert.match(sh('dumpsys alarm'),new RegExp('RTC_WAKEUP[^]{0,400}'+PKG));ok('alarma programada');
  sh('input keyevent 26');await wait(1000);assert.match(sh('dumpsys power | grep mWakefulness='),/Asleep|Dozing/);assert.equal(notes().filter(x=>/alarma-/.test(x)).length,0);ok('pantalla bloqueada');
  let audio='';await until(()=>{const a=sh('dumpsys audio');const m=a.match(/.*usage=USAGE_ALARM.*state:started.*|.*state:started.*USAGE_ALARM.*/);if(m)audio=m[0];return notes().some(x=>/alarma-fuerte/.test(x))},40000,'no llegó la alarma');ok('alarma con la pantalla bloqueada');
  for(let i=0;i<4&&!audio;i++){audio=sh('dumpsys audio').match(/.*USAGE_ALARM.*/g)?.slice(-1)[0]??'';await wait(200)}
  console.log('sonido:',audio.trim().slice(0,200)||'no se vio');
  sh('input keyevent 224');sh('wm dismiss-keyguard');await wait(1500);sh('cmd statusbar expand-notifications');await wait(1500);shot('aviso');sh('cmd statusbar collapse');await wait(800);
  sh(`am start -n ${PKG}/.MainActivity`);await p.waitForFunction(()=>!document.querySelector('.clock.rest'));await wait(500);shot('vuelve');ok('al volver sigue en la serie siguiente');
  sh('input keyevent 4');await p.waitForSelector('text=Entrenamiento en curso');ok('atrás no cierra la app');
  await p.click('[aria-label=Configuración]');await p.click('[data-v=alarmas]');await p.click('text=Activar notificaciones');await p.waitForSelector('#set-hour');await until(()=>(sh('dumpsys alarm').match(new RegExp('RTC_WAKEUP #\\d+: Alarm\\{[^}]*'+PKG,'g'))??[]).length>=13,8000,'faltan avisos diarios');ok('avisos diarios programados');
  await p.click('text=Probar una notificación');await until(()=>notes().some(x=>/diario/.test(x)),8000,'no llegó la notificación de prueba');ok('notificación de prueba');shot('alarmas');
  sh('input keyevent 4');sh('input keyevent 4');await wait(500);await p.click('nav [data-v=rutina]');await p.click('text=Descargar plantilla');await wait(3500);shot('compartir');assert.match(sh('dumpsys activity activities | grep -i resumed'),/chooser|resolver|intentresolver/i);ok('compartir archivo');
  sh('input keyevent 4');assert.deepEqual(errs,[]);console.log('TODO BIEN');process.exit(0);
})().catch(e=>{console.log('FALLA',e.stack);const x=c=>{try{return execSync(c,{encoding:'utf8',timeout:60000,shell:'/bin/bash'}).trim()}catch(e){return 'error '+String(e.message).slice(0,120)}};
  // ¿Se cayó la app o el teléfono virtual entero?
  console.log('DIAG emulador:',x('pgrep -c qemu-system || true'),'| memoria libre:',x("free -m | awk 'NR==2{print $7}'"),'| sin memoria:',x('sudo dmesg | grep -ciE "out of memory|oom-kill|segfault" || true'),x('sudo dmesg | grep -iE "out of memory|oom-kill|segfault" | tail -3'));
  console.log('DIAG teléfono:',x('timeout 45 adb wait-for-device && adb shell uptime'),'| app:',x('adb shell pidof cl.unpaso.app || echo no'));
  console.log('DIAG caída:',x('adb logcat -d -b crash | tail -25').slice(0,2500));try{shot('falla')}catch{}try{console.log(sh(`logcat -d | grep -E "AndroidRuntime|Capacitor|${PKG}" | tail -40`))}catch{}process.exit(1)});
