import { browser } from '@wdio/globals'
import page from '../../../pages/AppLifecyclePage'

describe('[TC5625] Welcome carousel tap and hold', function () {
  it('[TC5625] Tapping right moves to the next slide and tapping left goes back', async function () {
    // Fresh install, no login.
    if (browser.isIOS) return page.verifyWelcomeCarouselTapAndHoldIOS()
    if (!browser.isAndroid) return this.skip()
    await page.verifyWelcomeCarouselTapAndHoldAndroid()
  })
})
