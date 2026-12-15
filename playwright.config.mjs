import {defineConfig, devices} from '@playwright/test';

export default defineConfig({
    testDir: './e2e',
    timeout: 30000,
    retries: 0,
    reporter: [['list'], ['html', {open: 'never'}]],
    use: {baseURL: 'http://127.0.0.1:8000', trace: 'retain-on-failure'},
    projects: [
        {name: 'chromium', use: {...devices['Desktop Chrome']}},
        {name: 'mobile-webkit', use: {...devices['iPhone 13']}}
    ],
    webServer: {
        command: 'python3 -m http.server 8000 --bind 127.0.0.1',
        url: 'http://127.0.0.1:8000', reuseExistingServer: false
    }
});
