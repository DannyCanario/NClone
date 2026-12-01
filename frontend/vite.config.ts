import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// En desarrollo el frontend hace proxy a la API y a los medios locales,
// de modo que no hace falta configurar CORS ni rutas absolutas.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
      "/media": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 4173,
  },
  build: {
    // hls.js es pesado y se carga de forma diferida solo en el reproductor.
    chunkSizeWarningLimit: 700,
  },
});
