import { defineConfig } from "@playwright/test";

const PORT = 3200;

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    launchOptions: { executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome" },
  },
  webServer: {
    // Üretim build'i + bellek-içi depo. Önce `npm run build` gerekir.
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    env: { STORE: "memory" },
    timeout: 60_000,
  },
});
