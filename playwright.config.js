const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/ui',
  fullyParallel: false,

  reporter: [
    ['list'],
    ['html', {
      outputFolder: 'results/playwright-report',
      open: 'never'
    }]
  ],

  use: {
    baseURL: 'http://127.0.0.1:3000',
    browserName: 'chromium',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },

  timeout: 30000,

  expect: {
    timeout: 10000
  }
});