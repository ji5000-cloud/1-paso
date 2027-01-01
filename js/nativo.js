// La app instalada desde el archivo de Android (carpeta movil). En la web todo esto queda apagado.
const C=globalThis.Capacitor;
export const native=!!C?.isNativePlatform?.();
const P=native?C.Plugins:{};
export const permission=async()=>!native||(await P.Paso.permiso()).listo;
// Una sola alarma a la vez: fin del descanso o del contrarreloj. Suena aunque el teléfono esté bloqueado.
let last='';
export function alarmAt(a){
  if(!native) return;
  const k=JSON.stringify(a); if(k===last) return; last=k;
  (a?P.Paso.alarma(a):P.Paso.quitarAlarma()).catch(()=>{last=''});
}
export const daily=list=>P.Paso.diarios({lista:list});
export const notify=(title,body)=>P.Paso.mostrar({title,body});
export const keepAwake=on=>P.Paso.pantalla({on}).catch(()=>{});
export const shareText=text=>P.Share.share({text}).catch(closed);
const closed=x=>{if(!/cancel/i.test(x?.message??''))throw x}; // cerrar el menú de compartir no es un error
export async function shareFile(name,blob){
  const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(r.error);r.readAsDataURL(blob)});
  const {uri}=await P.Filesystem.writeFile({path:name,data,directory:'CACHE'});
  await P.Share.share({title:name,files:[uri]}).catch(closed);
}
export const onBack=()=>{if(native)P.App.addListener('backButton',({canGoBack})=>canGoBack?history.back():P.App.minimizeApp())};
const SITE='https://1-paso.vercel.app/descargas/';
export const DOWNLOAD=SITE+'1-paso.apk';
// 1.9.0 < 1.10.0
export const newer=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++)if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0);return false};
export async function latest(){const r=await fetch(SITE+'version.json',{cache:'no-store'});return r.ok?String((await r.json()).version):null}
