import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import page from '../../../pages/AppLifecyclePage'

describe('[TC6071] Screens other than the card can be captured', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC6071] Home can be screenshotted and its recent-apps preview is not black', async function () {
    // iOS 2.26 (Home, Invest, Home after background). Read-only. The Android 2.28 branch (recent-apps preview) is
    // written but not yet green: Android staging login was broken (FRAUDRISK) when it was added.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    if (browser.isAndroid) {
      await home.ensureIndividualAccount()
      await page.verifyHomeCanBeCapturedAndroid()
    } else {
      // Any account's Home will do for a capture check.
      await page.verifyHomeCanBeCapturedIOS()
    }
  })
})
