import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { AUTH } from '../../../data/credentials'

// iOS only (the Recent Activity long-press menu is iOS). Changes "Show up to" and restores the original value.
describe('Lead [TC5696] Recent Activity Show up to', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5696] The Show up to setting limits the number of Recent Activity items', async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.verifyShowUpToLimitsRecentActivityIOS()
  })
})
