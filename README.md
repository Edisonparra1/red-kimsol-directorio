# Red Kimsol: acceso público

GitHub Pages redirige a la [plataforma completa](https://red-kimsol-plataforma.onrender.com/), alojada en Render. La aplicación NiceGUI usa PostgreSQL de Supabase y conserva el inicio de sesión y los permisos de la plataforma original. Las aprobaciones se guardan en la misma base que consulta la aplicación local.

Las búsquedas, la IA, el correo y las tareas programadas se ejecutan en el PC local mediante una cola de trabajos en PostgreSQL. El PC debe estar encendido para procesar trabajos enviados desde la web.

`directorio.html` y `revisar-anterior.html` conservan las páginas estáticas anteriores como referencia; sus datos son una copia y pueden estar desactualizados.
