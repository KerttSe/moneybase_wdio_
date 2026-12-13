import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'

// Read-only: logs in on a fresh BrowserStack install, then moves between tabs and through the background.
describe('[TC5714] More menu tip is shown once', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5714] The "More menu moved here" tip does not come back once closed', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.verifyMoreTipShownOnceIOS()
  })
})
