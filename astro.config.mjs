import { readdirSync } from 'node:fs';
import { defineConfig, envField, passthroughImageService } from 'astro/config';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

// Fotos de producto: cada archivo de public/img se llama como el id del producto (SKU).
// La lista se calcula al compilar. Para añadir una foto: copia el .webp y vuelve a desplegar.
const fotos = readdirSync(new URL('./public/img', import.meta.url))
  .filter((f) => f.endsWith('.webp'))
  .map((f) => f.slice(0, -5))
  .sort();

export default defineConfig({
  // Todo se sirve desde el servidor: antes de enseñar nada se comprueba la clave del enlace.
  output: 'server',
  adapter: vercel({ maxDuration: 15 }),
  security: { checkOrigin: true },
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  // Las fotos ya están a su tamaño (128 px): no hace falta el optimizador de imágenes.
  image: { service: passthroughImageService() },
  env: {
    schema: {
      // Se leen en el servidor, nunca llegan al navegador.
      SUPABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      SUPABASE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      SUPABASE_SERVICE_ROLE_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  vite: {
    plugins: [tailwindcss()],
    define: { __FOTOS__: JSON.stringify(fotos) },
    build: { assetsInlineLimit: 0 },
  },
});
