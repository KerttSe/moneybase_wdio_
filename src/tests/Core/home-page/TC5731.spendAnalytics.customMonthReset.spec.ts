import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import spend from '../../../pages/SpendAnalyticsPage'
import { AUTH } from '../../../data/credentials'

// Read-only: only the Analytics period is changed and reset.
describe('[TC5731] Spend Analytics custom month and Reset', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5731] Select Period sets a custom month and Reset returns to This Month', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await spend.verifyCustomMonthAndResetIOS('Feb')
  })
})
