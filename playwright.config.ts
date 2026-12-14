import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  timeout: 75000,
  workers: 2,
  testDir: "tests",
  webServer: {
    command: "npm run preview -- --host 127.0.0.1",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
  use: { baseURL: "http://127.0.0.1:4173" },
  projects: [
    {
      name: "desktop",
      use: {
        browserName: "chromium",
        viewport: { width: 1440, height: 900 },
        launchOptions: { executablePath: process.env.CHROMIUM_BIN },
      },
    },
    {
      name: "iPhone",
      use: {
        ...devices["iPhone 13"],
        browserName: "webkit",
        launchOptions: { executablePath: process.env.WEBKIT_BIN },
      },
    },
    {
      name: "android",
      use: {
        ...devices["Pixel 5"],
        browserName: "chromium",
        launchOptions: { executablePath: process.env.CHROMIUM_BIN },
      },
    },
  ],
});
