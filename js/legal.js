// Textos legales. Si cambian de fondo, sube TERMS: la app pide aceptarlos de nuevo. Borrador sin revisión de un abogado.
export const TERMS='2027-01-01';
// Quién responde por la app. Lo completa el dueño: la ley pide identificarse y dar un contacto.
export const OWNER={name:'Benjamín Enrique Rubio Fuenzalida',mail:'bnja.ji5000@gmail.com'};
const who=()=>[OWNER.name||'su creador',OWNER.mail].filter(Boolean).join(', ');
export const LEGAL={
  terminos:['Términos y condiciones',()=>[
    ['Qué es 1•paso',`Una app para anotar tus entrenamientos, seguir tu rutina y, si quieres, trabajar con un profe. La administra ${who()}, desde Chile. Al crear una cuenta aceptas estas condiciones.`],
    ['Tu cuenta','Usa tu correo y datos reales, y cuida tu contraseña. Debes tener 18 años o más, o contar con la autorización de tu madre, padre o tutor. Puedes eliminar tu cuenta cuando quieras en Configuración → Cuenta.'],
    ['Tu salud primero','1•paso no es un servicio médico. Los consejos, el basal y las metas son generales y pueden no servir para ti. Consulta a un profesional de la salud antes de empezar si tienes una enfermedad, una lesión, estás embarazada o llevas tiempo sin entrenar. Detente si sientes dolor, mareo o falta de aire.'],
    ['Los profes','Son personas independientes, no empleados de 1•paso. "Verificado" significa que revisamos lo que el profe nos declaró; no garantiza la calidad de sus rutinas ni reemplaza que pidas sus certificados. El profe responde por las rutinas y consejos que entrega, y debe usar los datos de sus alumnos solo para entrenarlos.'],
    ['Pagos','Hoy 1•paso es gratis. Si le pagas a un profe con su link, ese pago es entre tú y él, fuera de la app. Si más adelante hay planes pagados, verás el precio y las condiciones antes de aceptar.'],
    ['Uso correcto','No subas contenido ajeno sin permiso, no te hagas pasar por otra persona ni intentes entrar a datos que no son tuyos. Podemos suspender cuentas que lo hagan.'],
    ['Propiedad','El nombre, el logo, los dibujos y el código son de sus creadores. No está permitido copiarlos, venderlos ni publicar versiones de la app sin autorización. Tu rutina, tus fotos y tus registros son tuyos.'],
    ['Disponibilidad','Hacemos lo posible para que funcione siempre, pero puede fallar o cambiar. Guarda copias de tus datos. Nada de esto limita los derechos que te da la ley chilena, incluida la de protección al consumidor.'],
    ['Cambios','Si cambiamos algo importante, te lo mostraremos en la app para que decidas si lo aceptas. Se aplica la ley chilena.'],
  ]],
  privacidad:['Política de privacidad',()=>[
    ['Quién cuida tus datos',`${who()[0].toUpperCase()+who().slice(1)}.${OWNER.mail?` Escribe a ${OWNER.mail} para cualquier consulta.`:''}`],
    ['Qué guardamos','Tu correo y nombre, tu rutina, tus entrenamientos, tu configuración y tus recordatorios. Si los completas, también altura, peso, fecha de nacimiento y sexo. Si pides ser profe, lo que escribas para acreditarte. Si activas el aviso diario, la dirección técnica de tu teléfono para enviártelo, su zona horaria y la hora que elijas. Tu contraseña se guarda cifrada y nadie puede leerla. Si pones una foto de perfil, se guarda en tu cuenta: la ve tu profe si te uniste a uno, y si eres profe, la ven tus alumnos. Puedes quitarla cuando quieras. Las fotos de tus ejercicios no salen de tu teléfono.'],
    ['Para qué','Solo para que la app funcione: mostrar tu progreso, sincronizar tus equipos y conectarte con tu profe. No vendemos tus datos, no mostramos publicidad y no te rastreamos.'],
    ['Datos de salud','Altura, peso y basal son datos sensibles. Son opcionales: los guardamos solo si tú los escribes, y puedes borrarlos dejando los campos vacíos.'],
    ['Quién los ve','En la app, solo tú. Si te unes a un profe, él ve tu rutina, tus entrenamientos y tu foto de perfil; tu altura, peso, edad y basal, solo si lo activas. Puedes dejarlo cuando quieras. Quien administra el servidor puede acceder a la base de datos solo para mantenerla o ayudarte.'],
    ['Dónde están','En Supabase, en servidores de Canadá, y la app se publica con Vercel. Viajan cifrados y se guardan cifrados. El aviso diario pasa por el servicio de notificaciones de Apple, Google o tu navegador, sin tus datos de entrenamiento. Esas empresas registran datos técnicos, como tu dirección IP, para operar y proteger el servicio.'],
    ['Cuánto tiempo','Mientras tengas tu cuenta. Al eliminarla se borran del servidor; pueden quedar un tiempo en copias de seguridad.'],
    ['Tus derechos','Puedes ver y corregir tus datos en la app, llevártelos con Guardar una copia, dejar de compartirlos con tu profe y eliminar tu cuenta, todo desde la misma app. También puedes pedirlo por el contacto de arriba.'],
    ['Menores de edad','Necesitan la autorización de su madre, padre o tutor. Si crees que un menor creó una cuenta sin permiso, avísanos y la eliminamos.'],
  ]],
};
