import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// Astro genera HTML estático por página (SEO) y React solo se carga
// en las islas interactivas, como el buscador.
// La URL pública alimenta el sitemap, el RSS y las tarjetas de
// compartir (Open Graph). En Vercel se detecta sola; con dominio
// propio, define PUBLIC_SITE_URL en las variables del proyecto.
const sitio =
  process.env.PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://evidencia-de-ejercicio.example.com');

export default defineConfig({
  site: sitio,
  integrations: [react()],
});
