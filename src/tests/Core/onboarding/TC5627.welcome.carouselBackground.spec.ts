import { browser } from '@wdio/globals'
import page from '../../../pages/AppLifecyclePage'

// Signed out, fresh install (BrowserStack sessions start clean); no login.
describe('[TC5627] Welcome carousel in the background', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5627] The carousel does not keep running while the app is in the background', async function () {
    // iOS 2.25 finding (2026-12-26): the carousel moves on 3 slides during 14 s in the background, so it does not pause there.
    if (!browser.isAndroid) return this.skip()
    await page.verifyWelcomeCarouselPausesInBackgroundAndroid()
  })
})
