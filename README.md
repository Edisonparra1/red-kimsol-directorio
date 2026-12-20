# Acceso público a Red Kimsol

GitHub Pages abre la aplicación NiceGUI completa mediante un túnel Cloudflare. Todas las pestañas, consultas y aprobaciones usan la aplicación y PostgreSQL locales. Para realizar cambios hay que iniciar sesión con una cuenta de la plataforma.

Dirección de entrada: <https://edisonparra1.github.io/red-kimsol-directorio/>.

El túnel rápido `trycloudflare.com` cambia de dirección al reiniciarse. En ese caso hay que actualizar el enlace en `index.html` y publicarlo de nuevo. El acceso deja de funcionar si el computador, Docker o el túnel se apagan.

La copia antigua del directorio (`datos.json`) y la prueba de Supabase (`revisar.html`) quedan como archivos históricos. La entrada principal abre la aplicación completa y no depende de Supabase.
