import { browser } from '@wdio/globals'
import page from '../../../pages/AppLifecyclePage'

// Signed out, fresh install (BrowserStack sessions start clean); no login.
// TC5625 is not here: holding the screen does not pause the carousel on Android 2.28 (reported).
describe('[TC5626] [TC5630] [TC5626/TC5630] Welcome carousel', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  before(function () {
    // iOS 2.26 has a single Welcome screen without a carousel, so only TC5630 runs there.
    if (!(browser.isAndroid || browser.isIOS)) return this.skip()
    if (process.env.BROWSERSTACK !== 'true' && process.env.MB_FRESH_INSTALL_WELCOME !== 'true') return this.skip()
  })

  it('[TC5630] The Welcome screen is dark while the device is in light mode', async function () {
    if (browser.isIOS) await page.verifyWelcomeIsDarkIOS()
    else await page.verifyWelcomeIsDarkAndroid()
  })

  it('[TC5626] Next/Previous move one slide and Next on the last slide wraps to the first', async function () {
    if (!browser.isAndroid) return this.skip()
    await page.verifyWelcomeCarouselWrapAndroid()
  })
})
