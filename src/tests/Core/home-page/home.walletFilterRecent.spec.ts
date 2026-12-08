import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { AUTH } from '../../../data/credentials'

// iOS only (the Recent Activity long-press menu is iOS). Toggles Filter recent by wallet twice and leaves it off.
describe('Lead [TC5695] Recent Activity filtered by wallet', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5695] Recent Activity reflects the wallet chosen in Filter recent by wallet', async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.verifyRecentActivityWalletFilterIOS()
  })
})
