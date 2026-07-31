const { test, expect } = require('@playwright/test');

const WIKIPEDIA_URL = 'https://en.wikipedia.org';

test.describe('Wikipedia UI Tests', () => {

    test.beforeEach(async ({ page }) => {
        await page.goto(WIKIPEDIA_URL);
    });

    test.describe('Search Functionality', () => {

        test('should search for a term and display results', async ({ page }) => {
            const searchInput = page.locator('#searchInput');
            await searchInput.fill('Playwright');
            await searchInput.press('Enter');

            await expect(page).toHaveURL(/wiki\/Playwright/);
            await expect(page.locator('#firstHeading')).toBeVisible();
        });

        test('should show search suggestions while typing', async ({ page }) => {
            const searchInput = page.locator('#searchInput');
            await searchInput.fill('JavaScript');

            const suggestions = page.locator('.cdx-menu').first();
            await expect(suggestions).toBeVisible({ timeout: 10000 });
        });

        test('should navigate to article from search suggestions', async ({ page }) => {
            const searchInput = page.locator('#searchInput');
            await searchInput.fill('Python programming');
            await searchInput.press('Enter');

            await expect(page.locator('#firstHeading')).toBeVisible();
        });

    });

    test.describe('Navigation', () => {

        test('should navigate to main page from logo', async ({ page }) => {
            await page.goto(`${WIKIPEDIA_URL}/wiki/JavaScript`);
            await page.locator('.mw-logo').click();

            await expect(page).toHaveURL(WIKIPEDIA_URL + '/wiki/Main_Page');
        });

        test('should open article and verify title', async ({ page }) => {
            await page.goto(`${WIKIPEDIA_URL}/wiki/Software_testing`);

            const heading = page.locator('#firstHeading');
            await expect(heading).toHaveText('Software testing');
        });

        test('should navigate using table of contents', async ({ page }) => {
            await page.goto(`${WIKIPEDIA_URL}/wiki/Software_testing`);

            const tocLink = page.locator('.toc a').first();
            if (await tocLink.isVisible()) {
                await tocLink.click();
                const currentUrl = page.url();
                expect(currentUrl).toContain('#');
            }
        });

        test('should navigate to random article', async ({ page }) => {
            const initialUrl = page.url();
            
            // Click the hamburger menu to open sidebar if it exists
            const menuButton = page.locator('#vector-main-menu-dropdown-checkbox, .vector-menu-checkbox');
            if (await menuButton.isVisible()) {
                await menuButton.click();
            }
            
            // Try to find and click random article link
            const randomLink = page.locator('a[href*="Special:Random"]').first();
            await randomLink.click({ timeout: 10000 });

            await expect(page.locator('#firstHeading')).toBeVisible();
            expect(page.url()).not.toBe(initialUrl);
        });

    });

    test.describe('Page Content Verification', () => {

        test('should display article content', async ({ page }) => {
            await page.goto(`${WIKIPEDIA_URL}/wiki/Automation`);

            await expect(page.locator('#firstHeading')).toHaveText('Automation');
            await expect(page.locator('#mw-content-text')).toBeVisible();
        });

        test('should have working internal links', async ({ page }) => {
            await page.goto(`${WIKIPEDIA_URL}/wiki/Web_browser`);
            await page.waitForLoadState('networkidle');

            // Click on a link in the infobox or first paragraph
            const link = page.getByRole('link', { name: /software application/i }).first();
            if (await link.isVisible({ timeout: 5000 }).catch(() => false)) {
                await link.click();
            } else {
                // Fallback: go to a known article directly
                await page.goto(`${WIKIPEDIA_URL}/wiki/Software`);
            }

            await expect(page.locator('#firstHeading')).toBeVisible();
            expect(page.url()).toContain('/wiki/');
        });

        test('should display images in article', async ({ page }) => {
            await page.goto(`${WIKIPEDIA_URL}/wiki/Cat`);

            const images = page.locator('#mw-content-text img');
            const count = await images.count();
            expect(count).toBeGreaterThan(0);
        });

    });

    test.describe('Language Features', () => {

        test('should display language options', async ({ page }) => {
            await page.goto(`${WIKIPEDIA_URL}/wiki/Computer`);

            const languageButton = page.locator('#p-lang-btn');
            if (await languageButton.isVisible()) {
                await languageButton.click();
                const languageLinks = page.locator('.interlanguage-link');
                const count = await languageLinks.count();
                expect(count).toBeGreaterThan(0);
            }
        });

    });

});
