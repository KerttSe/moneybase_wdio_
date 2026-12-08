import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { authenticationPage as settings } from '../../../pages/AuthenticationPage'
import { AUTH } from '../../../data/credentials'

// iOS 2.26. Read-only: opens the links and comes back to Moneybase.
describe('Lead [TC5464] Settings links', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  before(async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })

  it('[TC5464] Terms and Conditions and the social links open their pages', async function () {
    await settings.verifySettingsLinksOpenIOS()
  })
})
