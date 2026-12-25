// Written by `dh accept` on every run: edit the plan, not this file.
export default {
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [['json']],
  outputDir: './results',
  use: { baseURL: process.env.DH_BASE_URL },
  projects: [
    { name: 'journeys', testDir: '.', testMatch: 'journeys.spec.mjs' },
    ...(process.env.DH_FEATURES ? [{ name: 'features', testDir: '../../e2e/features' }] : []),
  ],
};
