import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: "serve",
  },
  plugins: [react()],
  server: {
    // /api へのリクエストを API に転送する。ブラウザからは同じオリジンに見えるので CORS が要らない
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
});
