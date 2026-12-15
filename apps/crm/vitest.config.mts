import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    // Cada archivo de base de datos levanta su propio Postgres en memoria: con muchos en paralelo, 10 s se queda corto.
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});
