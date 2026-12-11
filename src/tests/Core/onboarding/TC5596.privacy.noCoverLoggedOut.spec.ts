import { browser } from '@wdio/globals'
import page from '../../../pages/AppLifecyclePage'

describe('[TC5596] No privacy cover when logged out', function () {
  it('[TC5596] Signed out, the recent-apps preview shows the Welcome screen', async function () {
    // Android 2.28, fresh install, no login.
    if (!browser.isAndroid || process.env.BROWSERSTACK !== 'true') return this.skip()
    await page.verifyNoPrivacyCoverWhenLoggedOutAndroid()
  })
})
