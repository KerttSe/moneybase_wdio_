import { browser } from '@wdio/globals'
import page from '../../../pages/AppLifecyclePage'

// Signed out, fresh install (BrowserStack sessions start clean); no login.
describe('[TC5627] Welcome carousel in the background', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5627] The carousel does not keep running while the app is in the background', async function () {
    // Android 2.28; iOS 2.26 has a single Welcome screen without a carousel.
    if (!browser.isAndroid) return this.skip()
    await page.verifyWelcomeCarouselPausesInBackgroundAndroid()
  })
})
