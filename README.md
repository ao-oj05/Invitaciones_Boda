# Invitación de boda

Aplicación Next.js con invitaciones individuales, confirmación RSVP y un panel privado para administrar invitados y los detalles del evento.

## Puesta en marcha

1. Crea una base PostgreSQL y ejecuta [`database/schema.sql`](./database/schema.sql). El script crea las tablas y agrega una invitación de ejemplo para `Familia García`.
2. Copia `.env.example` como `.env.local` y configura `DATABASE_URL`, `ADMIN_PIN` y `SESSION_SECRET`. El PIN solo se usa en el servidor; usa un secreto aleatorio largo para `SESSION_SECRET`.
3. Instala dependencias y arranca Next:

   ```bash
   npm install
   npm run dev
   ```

4. Abre `/i/familia-garcia` para ver la invitación y `/admin` para gestionar el evento. Al compartir enlaces desde el panel, se recomienda definir `NEXT_PUBLIC_SITE_URL` con la URL pública del sitio.

## Funcionalidad

- La invitación carga su nombre y pases mediante el slug privado, muestra cuenta regresiva, ubicaciones, galería, música opcional y un panel RSVP.
- El RSVP valida el límite de pases en el servidor y actualiza la respuesta en PostgreSQL.
- El panel requiere el PIN configurado, usa una cookie de sesión firmada y permite administrar invitados, copiar enlaces, buscar/filtrar, exportar CSV compatible con Excel y editar la configuración.
- La lista de invitados se vuelve a consultar cada 15 segundos mientras el panel está abierto.

La música y las imágenes de ejemplo requieren conexión a Internet. Para usar música propia, configura `music_url` con una URL accesible a un archivo de audio; la reproducción comienza al abrir la invitación por las restricciones de autoplay del navegador.
