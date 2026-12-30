import { test, expect } from '@playwright/test'

const referenceUrl = new URL('../portfolio-reference/index.html', import.meta.url).href
const referenceSelectors = ['header', 'h1', '.figure svg', '#work', '#labs', '#about'] as const

for (const width of [1440, 1024, 390, 320]) {
  test(`the approved layout fits ${width}px`, async ({ page, context }) => {
    const viewport = { width, height: 900 }
    await page.setViewportSize(viewport)
    const reference = await context.newPage()
    await reference.setViewportSize(viewport)
    await reference.goto(referenceUrl)
    await page.goto('/')
    await expect(page).toHaveTitle('Prathamesh Mane • DevOps Engineer')
    await expect(page.locator('.avatar')).toHaveText('PM')
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(248, 248, 244)')
    await expect(page.locator('header')).toHaveCSS('position', width > 780 ? 'fixed' : 'sticky')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow).toBe(false)
    for (const selector of referenceSelectors) {
      const actual = await page.locator(selector).boundingBox()
      const approved = await reference.locator(selector).boundingBox()
      expect(actual).not.toBeNull()
      expect(approved).not.toBeNull()
      expect(Math.abs(actual!.x - approved!.x), selector).toBeLessThanOrEqual(2)
      expect(Math.abs(actual!.width - approved!.width), selector).toBeLessThanOrEqual(2)
      expect(Math.abs(actual!.y - approved!.y), selector).toBeLessThanOrEqual(18)
    }
    await reference.close()
  })
}

test('desktop navigation follows scroll and project, diagram, and résumé dialogs return focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 820 })
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Portfolio' })
  await expect(nav.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'location')
  await page.locator('#work').evaluate((section) => section.scrollIntoView())
  await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('aria-current', 'location')

  const dialog = page.getByRole('dialog')
  for (const [trigger, title] of [['Anvayaa Digital', 'Anvayaa Digital'], ['Event management CRM', 'Searching vendor records']]) {
    const card = page.getByRole('button', { name: trigger, exact: true })
    await card.click()
    await expect(dialog.getByRole('heading', { name: title })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(card).toBeFocused()
  }
  for (const [label, title, key] of [
    ['01 SOURCE', 'GitHub', 'Enter'],
    ['02 BUILD', 'Cloudflare Builds', 'Space'],
    ['03 DEPLOY', 'Cloudflare Workers', 'Enter'],
  ]) {
    const layer = page.getByRole('button', { name: new RegExp(label) })
    await layer.focus()
    await page.keyboard.press(key)
    await expect(dialog.getByRole('heading', { name: title })).toBeVisible()
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(layer).toBeFocused()
  }

  await page.getByRole('button', { name: 'Explore the Anvayaa deployment' }).click()
  await expect(dialog.getByRole('heading', { name: 'Anvayaa Digital' })).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(dialog).toBeHidden()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  const buildLayer = page.getByRole('button', { name: /02 BUILD/ })
  await expect(buildLayer).toHaveCSS('transition-duration', '0s')
  await buildLayer.locator('text').click()
  await expect(dialog.getByRole('heading', { name: 'Cloudflare Builds' })).toBeVisible()
  await page.keyboard.press('Escape')

  const resume = nav.getByRole('button', { name: /Résumé/ })
  await resume.click()
  await expect(dialog.getByText(/Delivery — GitLab CI/)).toBeVisible()
  await expect(dialog.getByRole('link')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(resume).toBeFocused()
})

test('mobile menu collapses, returns focus, and navigates to the lab log', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Portfolio' })
  const toggle = page.locator('.menu-toggle')
  await expect(nav).toBeHidden()
  await toggle.click()
  await expect(nav).toBeVisible()
  await nav.getByRole('link', { name: 'Overview' }).focus()
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')

  await toggle.click()
  await nav.getByRole('button', { name: /Résumé/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()

  await toggle.click()
  await nav.getByRole('link', { name: 'Lab log' }).click()
  await expect(nav).toBeHidden()
  await expect(page).toHaveURL(/#labs$/)
  await expect(page.locator('#labs')).toBeFocused()
  await toggle.click()
  await expect(nav.getByRole('link', { name: 'Lab log' })).toHaveAttribute('aria-current', 'location')
  await page.keyboard.press('Escape')

  const progress = page.getByRole('progressbar', { name: '100 Days of AWS' })
  await expect(progress).toHaveAttribute('aria-valuetext', '18% complete')
  const earlier = page.getByRole('button', { name: /Earlier highlights/ })
  await expect(page.getByRole('button', { name: /Day 15/ })).toBeHidden()
  await earlier.click()
  const entry = page.getByRole('button', { name: /Day 15/ })
  await entry.click()
  await expect(dialog.getByRole('heading', { name: 'Snapshot an EBS volume' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Show fewer/ }).click()
  await expect(entry).toBeHidden()
})

test('the 320px form validates, rejects duplicate submission, and retries with the same ID', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `window.turnstile = {
        render(container, options) {
          if (options.action === 'portfolio_contact') options.callback('test-token');
          return 'test-widget';
        },
        remove() {}
      }`,
    }))
  const submitted: string[] = []
  let finishFirst!: () => void
  const waitForPending = new Promise<void>((resolve) => { finishFirst = resolve })
  await page.route('**/api/contact', async (route) => {
    const data = route.request().postDataJSON()
    submitted.push(data.submissionId)
    expect(data.email).toBe('visitor@example.net')
    expect(data.website).toBe('')
    if (submitted.length === 1) {
      await waitForPending
      await route.fulfill({ status: 502, json: { ok: false, error: 'Please try again.' } })
    } else {
      await route.fulfill({ status: 200, json: { ok: true } })
    }
  })

  await page.goto('/')
  await page.getByRole('button', { name: 'Get in touch ↗' }).click()
  const dialog = page.getByRole('dialog')
  const send = dialog.getByRole('button', { name: 'Send message' })
  const name = dialog.getByLabel('Name', { exact: true })
  const email = dialog.getByLabel('Email', { exact: true })
  await send.click()
  await expect(name).toBeFocused()
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await name.fill('Test Visitor')
  await email.fill('invalid')
  await dialog.getByLabel('Message', { exact: true }).fill('Mocked contact test.')
  await send.click()
  await expect(email).toBeFocused()
  await expect(dialog.getByText('Enter a valid email address.')).toBeVisible()
  await email.fill('visitor@example.net')
  await expect(dialog).toBeVisible()
  const horizontalOverflow = await dialog.evaluate((element) => element.scrollWidth > element.clientWidth)
  expect(horizontalOverflow).toBe(false)
  await send.click()
  await expect(dialog.getByRole('button', { name: 'Sending…' })).toBeDisabled()
  await dialog.locator('form').evaluate((form) =>
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })))
  finishFirst()
  await expect(dialog.getByRole('alert')).toHaveText('Please try again.')
  expect(submitted).toHaveLength(1)
  await expect(name).toHaveValue('Test Visitor')
  await send.click()
  await expect(dialog.getByRole('status')).toHaveText('Your message was accepted for delivery. Thank you.')
  expect(submitted).toHaveLength(2)
  expect(submitted[1]).toBe(submitted[0])
})

test('the portrait is rendered as a circular image when supplied', async ({ page }) => {
  await page.route('**/profile.webp', (route) => route.fulfill({
    status: 200,
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="200"><rect width="100" height="200" fill="orange"/></svg>',
  }))
  await page.goto('/')
  await expect(page.locator('.avatar')).toHaveCSS('border-radius', '50%')
  await expect(page.locator('.avatar img')).toHaveCSS('object-fit', 'cover')
  await expect(page.locator('.avatar img')).toHaveJSProperty('naturalWidth', 100)
})
