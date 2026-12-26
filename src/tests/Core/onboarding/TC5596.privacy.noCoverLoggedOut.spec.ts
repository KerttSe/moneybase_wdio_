import { browser } from '@wdio/globals'
import page from '../../../pages/AppLifecyclePage'

describe('[TC5596] No privacy cover when logged out', function () {
  it('[TC5596] Signed out, the recent-apps preview shows the Welcome screen', async function () {
    // Fresh install, no login.
    if (process.env.BROWSERSTACK !== 'true') return this.skip()
    if (browser.isIOS) return page.verifyNoPrivacyCoverWhenLoggedOutIOS()
    if (!browser.isAndroid) return this.skip()
    await page.verifyNoPrivacyCoverWhenLoggedOutAndroid()
  })
})
