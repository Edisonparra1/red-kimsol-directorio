# Directorio público

Esta carpeta se publica como **repositorio público separado** en GitHub Pages. El proyecto principal y la carpeta `respaldos` permanecen en tu PC. GitHub Pages muestra el directorio y permite revisar candidatos con una cuenta autorizada. Las búsquedas, Ollama y NiceGUI siguen en el PC. Las decisiones tomadas en la web se aplican localmente en la próxima sincronización.

## Configuración inicial

1. Crea un proyecto gratuito en Supabase. En su editor SQL, ejecuta [supabase.sql](supabase.sql). El directorio contiene únicamente campos públicos. Los candidatos y las decisiones tienen acceso restringido por RLS.
2. En el panel de Supabase, copia la **URL del proyecto** y la **publishable key** en [config.js](config.js). La publishable key es apta para el navegador; nunca pegues aquí la contraseña de PostgreSQL ni una secret key.
3. Copia la cadena de conexión PostgreSQL de Supabase a `.env` del proyecto principal con el nombre `PUBLIC_DATABASE_URL`. Debe quedar solo en el PC. Usa la conexión directa si tu red admite IPv6; si es IPv4, usa el pooler en **session mode**, puerto 5432. La aplicación exige TLS.
4. Reinicia la plataforma local y abre **Ajustes → Directorio público → Sincronizar ahora**. El proceso repetirá la sincronización cada 15 minutos mientras el PC esté encendido. La sincronización carga candidatos, aplica decisiones pendientes y actualiza el directorio.
5. Publica **solo el contenido de esta carpeta** en un repositorio público de GitHub. En **Settings → Pages**, selecciona **Deploy from a branch**, rama `main`, carpeta `/ (root)`.

La dirección final tendrá la forma `https://usuario.github.io/nombre-del-repositorio/`. Si el PC está apagado, los visitantes verán la última versión sincronizada.

Hasta configurar Supabase, la página muestra `datos.json`, una copia estática de los campos públicos preparada al publicar el repositorio. Esa copia no se actualiza sola; cuando se configure Supabase, la web consultará la base en línea.

## Autorizar a quien aprueba

1. En Supabase → **Authentication → URL Configuration**, añade `https://usuario.github.io/nombre-del-repositorio/revisar.html` a las URL de redirección permitidas.
2. Abre `revisar.html`, escribe tu correo y sigue el enlace de acceso enviado por Supabase. Esto crea un usuario en **Authentication → Users**.
3. En el editor SQL de Supabase, ejecuta el `INSERT INTO public.aprobadores ...` que figura al final de [supabase.sql](supabase.sql), sustituyendo el correo de ejemplo por el de esa cuenta.
4. Vuelve a abrir `revisar.html`. Ahora podrás revisar y decidir. La contraseña de PostgreSQL se mantiene en el PC.

La cuenta usada para administrar el panel de Supabase mediante GitHub es distinta de los usuarios de **Supabase Auth** del proyecto. Puedes usar el mismo correo para ambos accesos.

## Comprobación

- En Supabase, comprueba que `directorio_entidades` tenga filas y que ninguna columna contenga correos, teléfonos, persona de contacto o notas.
- Abre la web en una ventana privada y busca por nombre, país y tipo. Comprueba que los enlaces se abran correctamente.
- Cambia una entidad en la aplicación local, sincroniza y verifica el cambio en la web. Repite con una eliminación.
- Comprueba con la publishable key que las peticiones anónimas de escritura reciben un error.
- Comprueba que una persona sin autorización no pueda leer candidatos ni registrar decisiones. Prueba la aprobación de un candidato con duplicado: la web debe pedir confirmación y el PC debe registrar quién decidió.
- Guarda una copia de la tabla pública si necesitas recuperar la última versión durante una interrupción. La base local y sus respaldos siguen siendo la fuente principal.

El plan gratuito de Supabase tiene límites de almacenamiento y puede pausar proyectos con poca actividad. Si eso ocurre, reanuda el proyecto desde Supabase y vuelve a sincronizar desde el PC.
