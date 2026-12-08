import { browser } from '@wdio/globals'
import page from '../../../pages/AppLifecyclePage'

// Signed out, fresh install (BrowserStack sessions start clean); no login.
describe('Lead [TC5628] Welcome Trust page', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5628] Trust page shows the three trust badges', async function () {
    // Android 2.28 draws the Welcome pages as images (no text in the UI tree).
    if (!browser.isIOS) return this.skip()
    if (process.env.BROWSERSTACK !== 'true' && process.env.MB_FRESH_INSTALL_WELCOME !== 'true') return this.skip()
    await page.verifyWelcomeTrustBadgesIOS()
  })
})
