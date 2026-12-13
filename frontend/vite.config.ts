import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
const proxy = {
  "/api": { target: process.env.SOC_API || "http://127.0.0.1:8080" },
};
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  server: { proxy },
  preview: { proxy },
});
