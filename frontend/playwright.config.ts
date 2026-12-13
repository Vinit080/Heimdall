import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
process.env.TEST_PASSWORD ||= randomUUID();
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:15179",
    channel: process.env.CI ? undefined : "chrome",
    reducedMotion: "reduce",
  },
  webServer: [
    {
      command:
        (process.env.TEST_PYTHON || "python") + " tests/browser_server.py",
      cwd: "../backend",
      url: "http://127.0.0.1:18081/api/health",
      stdout: "ignore",
    },
    {
      command: "pnpm exec vite --host 127.0.0.1 --port 15179 --strictPort",
      url: "http://127.0.0.1:15179",
      env: { SOC_API: "http://127.0.0.1:18081" },
    },
  ],
});
