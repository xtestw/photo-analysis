import { defineConfig, devices } from "@playwright/test";
import path from "path";
import { API_URL, PORTS, WEB_URL } from "../../config/ports";

const apiDir = path.join(__dirname, "../api");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  use: {
    baseURL: WEB_URL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: `bash -c 'cd "${apiDir}" && . .venv/bin/activate && DATABASE_URL=sqlite+pysqlite:///:memory: VISION_ADAPTER=mock uvicorn app.main:app --port ${PORTS.api}'`,
      url: `${API_URL}/v1/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: `npm run dev -- -p ${PORTS.web}`,
      url: WEB_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
