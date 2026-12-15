import {test, expect} from '@playwright/test';

test('calculator defaults, live calculation, presets and reset', async ({page}) => {
    await page.goto('/');
    await expect(page.locator('#w')).toHaveValue('1024');
    await expect(page.locator('#results')).toContainText('32.16');
    await page.locator('#cameraPreset').selectOption('2');
    await expect(page.locator('#w')).toHaveValue('1920');
    await page.locator('#compressionPreset').selectOption('0');
    await expect(page.locator('#c')).toHaveValue('1');
    await page.getByRole('button', {name:'Reset defaults'}).click();
    await expect(page.locator('#w')).toHaveValue('1024');
    await expect(page.locator('#c')).toHaveValue('3');
    await page.locator('#l').fill('0');
    await expect(page.locator('#results')).toContainText('valid');
});

test('saved configuration survives reload', async ({page}) => {
    await page.goto('/');
    await page.locator('#c').fill('5');
    await page.locator('#navSettings').click();
    await page.locator('#profileName').fill('Browser test');
    await page.locator('#saveProfile').click();
    await expect(page.locator('#profileMessage')).toContainText('Saved');
    await page.reload();
    await page.locator('#navSettings').click();
    await page.locator('#savedProfile').selectOption('Browser test');
    await page.locator('#loadProfile').click();
    await page.locator('#navCalculate').click();
    await expect(page.locator('#c')).toHaveValue('5');
});

test('storage, sensitivity and mobile width', async ({page}) => {
    await page.goto('/');
    await page.locator('#navStorage').click();
    await expect(page.locator('#storageResults')).toContainText('100.66');
    await page.locator('#navAnalysis').click();
    await page.locator('#chartAxis').selectOption('hours');
    await page.locator('#chartMetric').selectOption('storageGB');
    await expect(page.locator('#chartTitle')).toContainText('storage');
    await expect(page.locator('#chart .chart-row').first()).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('offline application opens after cache activation', async ({page, context, browserName}) => {
    test.skip(browserName === 'webkit', 'Playwright service worker inspection is Chromium-only');
    await page.goto('/');
    await page.evaluate(async ()=>{await navigator.serviceWorker.ready;});
    await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('#results')).toContainText('32.16');
    await context.setOffline(false);
});

test('all five tabs navigate and preserve input state', async ({page}) => {
    await page.goto('/');
    await page.locator('#c').fill('5');
    for (const name of ['Storage','Analysis','Compare','Settings','Calculate']) {
        const button = page.locator('#nav'+name);
        await button.click();
        await expect(button).toHaveAttribute('aria-current','page');
        await expect(page.locator('#'+name.toLowerCase()+'Panel')).toBeVisible();
    }
    await expect(page.locator('#c')).toHaveValue('5');
});

test('buffer, comparison and portable config', async ({page}) => {
    await page.goto('/');
    await page.locator('#navStorage').click();
    await expect(page.locator('#bufferStatus')).toContainText('sufficient');
    await page.locator('#capacity').fill('1');
    await expect(page.locator('#bufferStatus')).toContainText('exceeded');
    await page.locator('#navSettings').click();
    const values={w:1024,h:1024,b:16,fps:5,d:10,c:5,t:10,l:10,o:15,cameras:1,hours:8};
    const config={schema:1,values,profiles:[{name:'Imported',values}],buffer:{outage:30,capacity:64}};
    await page.locator('#importConfig').setInputFiles({name:'config.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(config))});
    await expect(page.locator('#exchangeStatus')).toContainText('imported');
    await page.locator('#navCompare').click();
    await page.locator('#compareProfile').selectOption('Imported');
    await expect(page.locator('#compareResults')).toContainText('Saved Clip bandwidth');
    await page.locator('#navCalculate').click();
    await expect(page.locator('#c')).toHaveValue('5');
    const download=page.waitForEvent('download');
    await page.locator('#exportResults').click();
    expect((await download).suggestedFilename()).toBe('imagery-results.csv');
    await page.locator('#navSettings').click();
    const configDownload=page.waitForEvent('download');
    await page.locator('#exportConfig').click();
    expect((await configDownload).suggestedFilename()).toBe('imagery-configurations.json');
});
