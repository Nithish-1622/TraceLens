import { defineConfig } from "vite";
export default defineConfig({
  server: {
    proxy: {
      "/events": {
        target: process.env.API_URL || "http://localhost:8080",
        ws: true,
      },
      "/api/": process.env.API_URL || "http://localhost:8080",
    },
  },
});
