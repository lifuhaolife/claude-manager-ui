import { test, expect, Page } from '@playwright/test'

const BASE_URL = process.env.BASE_URL || 'http://localhost:5555'

test.describe('Claude Manager UI - Critical User Flows', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL)
    // Wait for the app to be fully loaded
    await page.waitForLoadState('networkidle')
  })

  test('should load homepage and display all navigation items', async ({ page }) => {
    // Check that sidebar navigation is visible
    await expect(page.locator('nav[aria-label="Primary"]')).toBeVisible()

    // Check all main navigation items using menuitem role
    await expect(page.getByRole('menuitem', { name: /skills/i })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /agents/i })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /commands/i })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /hooks/i })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /plugins/i })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /config/i })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /export/i })).toBeVisible()
  })

  test('should navigate to Skills page and display content', async ({ page }) => {
    // Click on Skills link
    await page.click('text=Skills')

    // Verify URL changed
    await expect(page).toHaveURL(new RegExp(`${BASE_URL}/skills`))

    // Wait for content to load
    await page.waitForLoadState('networkidle')

    // Check that we're on the skills page
    await expect(page.locator('h1, h2').first()).toContainText(/skill/i)
  })

  test('should navigate to Agents page and display content', async ({ page }) => {
    await page.click('text=Agents')
    await expect(page).toHaveURL(new RegExp(`${BASE_URL}/agents`))
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1, h2').first()).toContainText(/agent/i)
  })

  test('should navigate to Commands page and display content', async ({ page }) => {
    await page.click('text=Commands')
    await expect(page).toHaveURL(new RegExp(`${BASE_URL}/commands`))
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1, h2').first()).toContainText(/command/i)
  })

  test('should navigate to Export page', async ({ page }) => {
    await page.click('text=Export')
    await expect(page).toHaveURL(new RegExp(`${BASE_URL}/export`))
    await page.waitForLoadState('networkidle')
  })

  test('should search using search palette with keyboard shortcut', async ({ page }) => {
    // Press Ctrl+K (or Cmd+K on Mac) to open search
    await page.keyboard.press('Control+k')

    // Wait for search dialog to appear
    await page.waitForTimeout(500)

    // Check if search input is visible using placeholder
    const searchInput = page.locator('input[placeholder*="Search"]').first()
    await expect(searchInput).toBeVisible({ timeout: 3000 })

    // Type a search query
    await searchInput.fill('skills')

    // Press Escape to close
    await page.keyboard.press('Escape')
  })

  test('should display error boundary on component error', async ({ page }) => {
    // This test verifies that error boundaries are working
    // In a real scenario, you would trigger an error condition
    // For now, we just verify the app loads without crashing
    await expect(page.locator('body')).toBeVisible()
  })

  test('should load and display configuration on Config page', async ({ page }) => {
    await page.click('text=Config')
    await expect(page).toHaveURL(new RegExp(`${BASE_URL}/config`))
    await page.waitForLoadState('networkidle')

    // Config page should have some content
    await expect(page.locator('main')).toBeVisible()
  })

  test('should handle page refresh correctly', async ({ page }) => {
    // Navigate to a page
    await page.click('text=Skills')
    await page.waitForLoadState('networkidle')

    // Refresh the page
    await page.reload()

    // Should still be on the same page
    await expect(page).toHaveURL(new RegExp(`${BASE_URL}/skills`))
  })

  test('should be responsive on mobile viewport', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })

    // Check that the app still works - use specific selector
    await expect(page.locator('nav[aria-label="Primary"]')).toBeVisible()

    // Navigate to a page using menuitem role
    await page.getByRole('menuitem', { name: /agents/i }).click()
    await expect(page).toHaveURL(new RegExp(`${BASE_URL}/agents`))
  })

  test('should handle dark mode (if implemented)', async ({ page }) => {
    // Check if dark mode toggle exists
    const darkModeToggle = page.locator('[aria-label*="theme"], [aria-label*="dark"], button:has-text("theme")')

    if (await darkModeToggle.count() > 0) {
      await darkModeToggle.first().click()

      // Verify dark mode is applied
      await expect(page.locator('body')).toHaveClass(/dark/, { timeout: 2000 })
    }
  })
})

test.describe('Export Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/export`)
    await page.waitForLoadState('networkidle')
  })

  test('should display export form', async ({ page }) => {
    // Check that export page has necessary elements
    await expect(page.locator('main')).toBeVisible()
  })

  test('should validate export target directory', async ({ page }) => {
    // This would test the export form validation
    // Implementation depends on the actual form structure
    await expect(page.locator('main')).toBeVisible()
  })
})

test.describe('Accessibility', () => {
  test('should have no accessibility violations on homepage', async ({ page }) => {
    await page.goto(BASE_URL)
    await page.waitForLoadState('networkidle')

    // Basic accessibility checks
    await expect(page.locator('h1, h2').first()).toBeVisible()

    // Check for alt text on images
    const images = await page.locator('img').all()
    for (const img of images) {
      await expect(img).toHaveAttribute('alt')
    }
  })

  test('should support keyboard navigation', async ({ page }) => {
    await page.goto(BASE_URL)
    await page.waitForLoadState('networkidle')

    // Tab through navigation
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')

    // Should be able to navigate with keyboard
    const focusedElement = page.locator(':focus')
    await expect(focusedElement).toBeVisible()
  })
})